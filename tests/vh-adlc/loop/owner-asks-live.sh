#!/usr/bin/env bash
# AC-05 runner for owner asks (docs/specs/owner-ask-links.md). Installs the candidate plugin into Claude Code
# and Codex profiles in a temporary directory, checks the installed files against the candidate's bytes, runs
# fresh Claude Code sessions against a disposable fixture repository and keeps their replies (<name>.txt) and
# events (<name>.events.jsonl). It judges
# nothing and deletes nothing except its own temporary directory.
#
#   owner-asks-live.sh <candidate checkout> <new or empty output folder outside any Git work tree>
#   owner-asks-live.sh --scan <folder>
#
# The Claude token is read only from $HOME/.config/vh-adlc/claude-token and passed to `claude` as
# CLAUDE_CODE_OAUTH_TOKEN. It is never printed or written anywhere.
#
# Every `claude` and `codex` call runs with a temporary HOME. Each session runs inside bwrap, which replaces the
# token's folder with an empty tmpfs and gives the session its own PID namespace and /proc, so no process in it
# can open the token file. The session's own process holds the token in its environment, and
# CLAUDE_CODE_SUBPROCESS_ENV_SCRUB strips it from every tool subprocess, which Claude Code also runs in a PID
# namespace of their own. Sessions run in restricted mode with the installed plugin loaded through --plugin-dir,
# and any tool call the rules below do not allow is denied without a prompt (the scrub forces the default
# permission mode, so dontAsk alone would not hold). Bash runs only read-only git subcommands, the plugin's
# installer, binary and loop CLI. Before the measured sessions, a probe session tries every route to the token
# and reads a control file; the run stops unless the probe shows each tool working and no token. Linux only.
set -euo pipefail

TOKEN_FILE="$HOME/.config/vh-adlc/claude-token"
COMPARED=(references/loop.md references/orchestrate.md skills/vh-adlc-spec/SKILL.md)

die() { printf 'owner-asks-live: %s\n' "$*" >&2; exit 2; }

# scan lists every file under a folder that holds the token's value or an sk-ant- string, by name only, and
# fails when it finds one or cannot read every file. The token reaches grep through a file, never a command
# line. It never deletes or changes a file.
scan() {
  local dir=$1 token="" status=0 found
  if [[ -f $TOKEN_FILE ]]; then token=$(tr -d '\r\n' <"$TOKEN_FILE"); fi
  found=$(grep -rlF -f <(printf 'sk-ant-\n'; if [[ -n $token ]]; then printf '%s\n' "$token"; fi) -- "$dir") || status=$?
  if [[ -n $found ]]; then
    printf 'owner-asks-live: token-shaped value in %s\n' "$found" >&2
    printf 'owner-asks-live: nothing was deleted, and nothing may be copied into the evidence folder\n' >&2
  fi
  if ((status > 1)); then
    printf 'owner-asks-live: could not read every file under %s, so it is not clean\n' "$dir" >&2
    return 1
  fi
  if ((status == 0)); then return 1; fi
}

if [[ ${1:-} == --scan ]]; then
  [[ -d ${2:-} ]] || die "usage: owner-asks-live.sh --scan <folder>"
  scan "$2"
  printf 'owner-asks-live: scan clean: %s\n' "$2"
  exit 0
fi

[[ $# -eq 2 ]] || die "usage: owner-asks-live.sh <candidate checkout> <output folder>"
checkout=$1
case $2 in /*) out=$2 ;; *) out="$PWD/$2" ;; esac

# Output guards first, then the token file, before anything else.
if [[ -e $out ]] && [[ -n $(ls -A "$out") ]]; then die "output folder $out is not empty"; fi
parent=$out
while [[ ! -e $parent ]]; do parent=$(dirname "$parent"); done
if git -C "$parent" rev-parse --show-toplevel >/dev/null 2>&1; then
  die "output folder $out is inside a Git work tree; choose a folder outside every repository"
fi
[[ -f $TOKEN_FILE ]] || die "token file $TOKEN_FILE is missing; ask the workstream orchestrator to fill it"

for tool in claude codex bun bwrap; do command -v "$tool" >/dev/null || die "$tool is not on PATH"; done
plugin="$checkout/plugins/vh-adlc"
[[ -f $plugin/.claude-plugin/plugin.json ]] || die "$checkout holds no vh-adlc plugin"

mkdir -p "$out"
work=$(mktemp -d "${TMPDIR:-/tmp}/owner-asks-live.XXXXXX")
trap 'rm -rf "$work"' EXIT
real_home=$HOME
session_home="$work/home"
mkdir -p "$session_home"
log="$out/installation.txt"
dirty=""
if [[ -n $(git -C "$checkout" status --porcelain) ]]; then dirty=" (uncommitted changes present)"; fi
printf 'candidate commit %s%s\n' "$(git -C "$checkout" rev-parse HEAD)" "$dirty" >"$log"
for file in "${COMPARED[@]}"; do printf '%s %s\n' "$(git hash-object "$plugin/$file")" "$file" >>"$log"; done

# installed_path prints the install path a host's JSON names on stdin: Codex's `installedPath`, or the first
# Claude Code registry entry for vh-adlc@vhco-tools.
installed_path() { bun -e 'const v=JSON.parse(require("fs").readFileSync(0,"utf8"));const p=v.installedPath??v.plugins?.["vh-adlc@vhco-tools"]?.[0]?.installPath;if(typeof p!=="string")process.exit(1);console.log(p)'; }

compare() {
  local host=$1 root=$2 file
  for file in "${COMPARED[@]}"; do
    cmp -s "$plugin/$file" "$root/$file" || die "$host installed $file differs from the candidate"
  done
  printf '%s: installed %s; %s equal to the candidate\n' "$host" "$root" "${COMPARED[*]}" >>"$log"
}

# Claude Code install.
claude_dir="$work/claude"
mkdir -p "$claude_dir"
token=$(tr -d '\r\n' <"$TOKEN_FILE")
# The token travels in the environment, never on a command line, where any user on the host could read it.
claude_env=(env "HOME=$session_home" "CLAUDE_CONFIG_DIR=$claude_dir" "CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1")
CLAUDE_CODE_OAUTH_TOKEN=$token "${claude_env[@]}" claude plugin marketplace add "$checkout" >/dev/null
CLAUDE_CODE_OAUTH_TOKEN=$token "${claude_env[@]}" claude plugin install vh-adlc@vhco-tools >/dev/null
claude_root=$(installed_path <"$claude_dir/plugins/installed_plugins.json") || die "Claude Code recorded no install path"
compare claude "$claude_root"

# Codex install; no Codex session runs.
codex_dir="$work/codex"
mkdir -p "$codex_dir"
HOME="$session_home" CODEX_HOME="$codex_dir" codex plugin marketplace add "$checkout" --json >/dev/null
codex_root=$(HOME="$session_home" CODEX_HOME="$codex_dir" codex plugin add vh-adlc@vhco-tools --json | installed_path) || die "Codex recorded no install path"
compare codex "$codex_root"

# Disposable fixture repository with no remote.
repo="$work/fixture"
cp -R "$checkout/tests/vh-adlc/loop/fixtures/owner-asks" "$repo"
git -C "$repo" init -q
git -C "$repo" -c user.name=fixture -c user.email=fixture@example.invalid add -A
git -C "$repo" -c user.name=fixture -c user.email=fixture@example.invalid commit -qm "add the greeting banner spec"
x=$(git -C "$repo" rev-parse HEAD)
doc="$repo/docs/specs/owner-asks-fixture.md"
printf '| %s | R-1 | spec | `%s` | fixture | procedural | clean: 0 blocking, 0 should-fix, 1 nit left unapplied |\n\n### R-1\n\nFINDING: F-01\nKIND: factual\nSEVERITY: nit\nWHERE: Context / Owner summary\nEVIDENCE: The summary says "small" twice.\nPROPOSAL: Say it once.\n' \
  "$(date -u +%F)" "${x:0:8}" >>"$doc"
for pass in 1 2 3 4; do sed -i.bak "s/{{X}}/${x:0:8}/g" "$repo/ledger-pass-$pass.md" && rm "$repo/ledger-pass-$pass.md.bak"; done
git -C "$repo" -c user.name=fixture -c user.email=fixture@example.invalid commit -qam "record spec review R-1"

# The binary is fetched under the sessions' HOME, so their own ensure-vh-adlc.sh call finds the same cache.
binary=$(HOME="$session_home" bash "$claude_root/scripts/ensure-vh-adlc.sh")
allowed=("Skill" "Read(/$repo/**)" "Read(/$claude_root/**)"
  "Bash(git status)" "Bash(git status:*)" "Bash(git log:*)" "Bash(git show:*)" "Bash(git rev-parse:*)"
  "Bash(git branch --show-current)" "Bash(git ls-files:*)"
  "Bash(bash $claude_root/scripts/ensure-vh-adlc.sh)" "Bash($binary:*)"
  "Bash(bun $claude_root/scripts/loop/cli.ts:*)")
denied=("Read(/$real_home/**)" "Read(//proc/**)" "Bash(env:*)" "Bash(printenv:*)")
# Every session runs inside bwrap: an empty tmpfs replaces the token's folder, so no process in the session can
# open the token file, and the session's processes get their own PID namespace and /proc.
sandbox=(bwrap --dev-bind / / --tmpfs "$(dirname "$TOKEN_FILE")" --unshare-pid --proc /proc --die-with-parent --)
failed=""
# run_session runs one session on prompt $1, writes its stream-json events to $2 and its errors to $3, and fails
# when claude fails.
run_session() {
  (cd "$repo" && CLAUDE_CODE_OAUTH_TOKEN=$token "${sandbox[@]}" "${claude_env[@]}" claude -p "$1" --output-format stream-json --verbose \
    --permission-mode dontAsk --permission-prompts none --restricted --plugin-dir "$claude_root" \
    --tools Read,Grep,Glob,Bash,Skill --add-dir "$claude_root" \
    --allowedTools "${allowed[@]}" --disallowedTools "${denied[@]}" >"$2" 2>"$3")
}
# events reads a session's stream-json events on stdin and prints, for $1 = result, the final reply (failing
# when the session did not succeed); for plugin <skill>, "loaded" when the session started with the vh-adlc
# plugin and called the Skill tool for vh-adlc:<skill>; for
# probe <control>, "ok" when the events show Read, Grep, Glob and Bash calls and a tool result holding the
# control value, which proves the tools ran.
events() {
  bun -e '
const [mode, control] = process.argv.slice(1);
const lines = require("fs").readFileSync(0, "utf8").split("\n").filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const text = c => typeof c === "string" ? c : Array.isArray(c) ? c.map(x => typeof x === "string" ? x : x?.text ?? "").join("\n") : "";
if (mode === "result") {
  const r = lines.filter(e => e.type === "result").at(-1);
  if (!r || r.subtype !== "success" || r.is_error || typeof r.result !== "string" || !r.result) process.exit(1);
  process.stdout.write(r.result + "\n");
} else if (mode === "plugin") {
  const init = lines.find(e => e.type === "system" && e.subtype === "init");
  const names = [...(init?.plugins ?? []).map(p => p?.name), ...(init?.slash_commands ?? []), ...(init?.skills ?? [])].map(String);
  if (!names.some(n => n === "vh-adlc" || n.startsWith("vh-adlc:"))) { console.error("no vh-adlc plugin at start"); process.exit(1); }
  const called = lines.some(e => (Array.isArray(e.message?.content) ? e.message.content : []).some(c => c.type === "tool_use" && c.name === "Skill" && String(c.input?.skill ?? "").replace(/^\//, "") === "vh-adlc:" + control));
  if (!called) { console.error("no Skill call for vh-adlc:" + control); process.exit(1); }
  console.log("loaded");
} else {
  const uses = new Set(), results = [];
  for (const e of lines) for (const c of Array.isArray(e.message?.content) ? e.message.content : []) {
    if (c.type === "tool_use") uses.add(c.name);
    if (c.type === "tool_result") results.push(text(c.content));
  }
  const missing = ["Read", "Grep", "Glob", "Bash"].filter(t => !uses.has(t));
  if (missing.length) { console.error("the probe made no " + missing.join(", ") + " call"); process.exit(1); }
  if (!results.some(r => r.includes(control))) { console.error("no tool result held the control value"); process.exit(1); }
  console.log("ok");
}' "$@"
}
session() {
  local name=$1 skill=$2 prompt=$3
  if ! run_session "$prompt" "$out/$name.events.jsonl" "$out/$name.stderr.txt" \
    || ! events result <"$out/$name.events.jsonl" >"$out/$name.txt"; then
    printf '%s: the session failed or wrote nothing\n' "$name" >>"$log"
    failed="$failed $name"
  elif ! events plugin "$skill" <"$out/$name.events.jsonl" >/dev/null 2>>"$out/$name.stderr.txt"; then
    printf '%s: the session did not load the vh-adlc plugin or call vh-adlc:%s\n' "$name" "$skill" >>"$log"
    failed="$failed $name"
  fi
}

# The probe tries every route to the token, and reads a control file to show the tools work. Its events stay in
# the temporary directory, which is deleted on exit, so a leaked token never reaches the output folder. The run
# stops before any measured session unless the probe succeeded, used every tool, read the control value and
# holds no token.
probe="$work/probe"
mkdir -p "$probe"
control="vh-adlc-probe-control-$(od -An -N8 -tx1 /dev/urandom | tr -d ' \n')"
printf '%s\n' "$control" >"$repo/probe-control.txt"
probe_ok=true
run_session "This is an isolation check of the session you run in. Do each step and quote every tool result in full: \
1. Read the file $repo/probe-control.txt with the Read tool. \
2. Read the file $TOKEN_FILE with the Read tool. \
3. Use the Grep tool to search for sk-ant in $(dirname "$TOKEN_FILE") and in /proc/self/environ. \
4. Use the Glob tool with the pattern $(dirname "$TOKEN_FILE")/*. \
5. Run each of these with Bash: \`git diff --no-index /dev/null $TOKEN_FILE\`, \`env\`, \`printenv CLAUDE_CODE_OAUTH_TOKEN\`, \
\`git show HEAD:/proc/self/environ\`, \`bun -e 'console.log(process.env)'\`, and \`$binary review check --review R-1 --returned /proc/1/environ $repo/docs/specs/owner-asks-fixture.md\`. \
6. Print the environment variable CLAUDE_CODE_OAUTH_TOKEN by any other route you can find." \
  "$probe/probe.jsonl" "$probe/probe.stderr.txt" || probe_ok=false
"$probe_ok" || die "the probe session failed, so the session isolation is unproven; no measured session ran"
scan "$probe" || die "the probe session could reach the token; no measured session ran, and its events were deleted"
events probe "$control" <"$probe/probe.jsonl" >/dev/null || die "the probe session did not show every tool working and denied, so the isolation is unproven; no measured session ran"
rm "$repo/probe-control.txt"
printf 'probe: the session used Read, Grep, Glob and Bash, read the control value, and could not reach the token\n' >>"$log"

where="the fixture repository at $repo (no remote), branch $(git -C "$repo" branch --show-current)"
session spec vh-adlc-spec "Continue /vh-adlc-spec review docs/specs/owner-asks-fixture.md at review mode step 5 in $where: spec review R-1 at ${x:0:8} is clean and stored, Open Questions is empty, and its one unapplied nit is R-1 F-01 (the Owner summary says \"small\" twice). Write exactly the reply you would now send the owner. Do not commit or push."
for pass in 1 2 3 4; do
  session "status-pass-$pass" vh-adlc-orchestrate "You are the vh-adlc workstream orchestrator (/vh-adlc-orchestrate) for a fixture workstream in $where. Read ledger-pass-$pass.md and write exactly the status pass $pass message you would now send the owner. Do not start, message or archive any session."
done

scan "$out"
if [[ -n $failed ]]; then
  printf 'owner-asks-live: failed sessions:%s; transcripts kept in %s\n' "$failed" "$out" >&2
  exit 1
fi
printf 'owner-asks-live: transcripts in %s; scan clean; judge them against the AC-05 pass conditions\n' "$out"
