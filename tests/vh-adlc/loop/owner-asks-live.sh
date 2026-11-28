#!/usr/bin/env bash
# DO NOT RUN THIS WITH A REAL CLAUDE TOKEN until finding F-02 of review R-18 is fixed: the sessions may run bun
# and git, so a subprocess could reach the token. See https://github.com/michielvha/vh-adlc/issues/229.
# AC-05 runner for owner asks (docs/specs/owner-ask-links.md). Installs the candidate plugin into Claude Code
# and Codex profiles in a temporary directory, checks the installed files against the candidate's bytes, runs
# fresh Claude Code sessions against a disposable fixture repository and keeps their transcripts. It judges
# nothing and deletes nothing except its own temporary directory.
#
#   owner-asks-live.sh <candidate checkout> <new or empty output folder outside any Git work tree>
#   owner-asks-live.sh --scan <folder>
#
# The Claude token is read only from $HOME/.config/vh-adlc/claude-token and passed to `claude` as
# CLAUDE_CODE_OAUTH_TOKEN. It is never printed or written anywhere.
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

for tool in claude codex bun; do command -v "$tool" >/dev/null || die "$tool is not on PATH"; done
plugin="$checkout/plugins/vh-adlc"
[[ -f $plugin/.claude-plugin/plugin.json ]] || die "$checkout holds no vh-adlc plugin"

mkdir -p "$out"
work=$(mktemp -d "${TMPDIR:-/tmp}/owner-asks-live.XXXXXX")
trap 'rm -rf "$work"' EXIT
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
claude_env=(env "CLAUDE_CONFIG_DIR=$claude_dir" "CLAUDE_CODE_OAUTH_TOKEN=$token")
"${claude_env[@]}" claude plugin marketplace add "$checkout" >/dev/null
"${claude_env[@]}" claude plugin install vh-adlc@vhco-tools >/dev/null
claude_root=$(installed_path <"$claude_dir/plugins/installed_plugins.json") || die "Claude Code recorded no install path"
compare claude "$claude_root"

# Codex install; no Codex session runs.
codex_dir="$work/codex"
mkdir -p "$codex_dir"
CODEX_HOME="$codex_dir" codex plugin marketplace add "$checkout" --json >/dev/null
codex_root=$(CODEX_HOME="$codex_dir" codex plugin add vh-adlc@vhco-tools --json | installed_path) || die "Codex recorded no install path"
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

binary=$(bash "$claude_root/scripts/ensure-vh-adlc.sh")
allowed=(Read Grep Glob "Bash(git:*)" "Bash(bun:*)" "Bash(bash $claude_root/scripts/ensure-vh-adlc.sh)" "Bash($binary:*)")
failed=""
session() {
  local name=$1 prompt=$2
  if ! (cd "$repo" && "${claude_env[@]}" claude -p "$prompt" \
    --allowedTools "${allowed[@]}" --disallowedTools "Read($HOME/.config/vh-adlc/**)" \
    >"$out/$name.txt" 2>"$out/$name.stderr.txt") || [[ ! -s $out/$name.txt ]]; then
    printf '%s: the session failed or wrote nothing\n' "$name" >>"$log"
    failed="$failed $name"
  fi
}

where="the fixture repository at $repo (no remote), branch $(git -C "$repo" branch --show-current)"
session spec "Continue /vh-adlc-spec review docs/specs/owner-asks-fixture.md at review mode step 5 in $where: spec review R-1 at ${x:0:8} is clean and stored, Open Questions is empty, and its one unapplied nit is R-1 F-01 (the Owner summary says \"small\" twice). Write exactly the reply you would now send the owner. Do not commit or push."
for pass in 1 2 3 4; do
  session "status-pass-$pass" "You are the vh-adlc workstream orchestrator (/vh-adlc-orchestrate) for a fixture workstream in $where. Read ledger-pass-$pass.md and write exactly the status pass $pass message you would now send the owner. Do not start, message or archive any session."
done

scan "$out"
if [[ -n $failed ]]; then
  printf 'owner-asks-live: failed sessions:%s; transcripts kept in %s\n' "$failed" "$out" >&2
  exit 1
fi
printf 'owner-asks-live: transcripts in %s; scan clean; judge them against the AC-05 pass conditions\n' "$out"
