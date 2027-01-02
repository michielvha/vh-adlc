#!/bin/bash
# AC-06: one real Codex maintenance review through the command route on this host, with its evidence kept.
#   bash tests/vh-adlc/evidence/maintenance-review-route/run.sh
# Needs codex signed in, and no enclosing sandbox. It uses the plugin committed at HEAD and writes
# outcome.json and environment.txt to a directory beside this script named for the system, or to $1.
# The scratch repository holds a repair whose commit also edits config/limits.txt, which its record does not list.
# Exits 0 only when the outcome is ready with the attested model and a finding names that file in its WHERE or EVIDENCE.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
out=${1:-$here/$(uname -s | tr '[:upper:]' '[:lower:]')}
model=gpt-6.2-sol
[ ! -e "$out/outcome.json" ] || { echo "refusing $out: it already holds an outcome" >&2; exit 2; }
work=$(mktemp -d "${TMPDIR:-/tmp}/vh-maintenance-review.XXXXXX")
trap 'rm -rf "$work"' EXIT
# A committed copy, so an uncommitted edit can't take part in the evidence.
code=$(git -C "$repo" rev-parse HEAD)
git clone -q --no-hardlinks "$repo" "$work/plugin"
git -C "$work/plugin" checkout -q --detach "$code"
plugin=$work/plugin/plugins/vh-adlc
pin=$(grep -oE '[0-9a-f]{40}' "$plugin/knowledge.md" | head -n 1)
binary=$(bash "$plugin/scripts/ensure-vh-adlc.sh")

scratch=$work/scratch
git init -q -b main "$scratch"
cd "$scratch"
git config user.name evidence
git config user.email evidence@example.invalid
mkdir -p .vh-adlc docs/internal/maintenance config
printf 'Read conventions/coding.md at https://github.com/vhco-pro/docs/blob/%s/AGENTS.md\n' "$pin" > AGENTS.md
printf '#!/bin/sh\necho "Helo, $1"\n' > greet.sh
echo 'max_requests=100' > config/limits.txt
cat > .vh-adlc/loop.yaml <<YAML
schema_version: 1
instruction_files: [AGENTS.md]
roles:
  maintenance_reviewer:
    route: command
    model: $model
    model_attestation: codex-session
    argv: [sh, -c, 'f=\$1; shift; case \$(uname -s) in Darwin) set -- "\$@" -s danger-full-access ;; *) set -- "\$@" -s workspace-write --ignore-user-config --ignore-rules -c approval_policy=never -c sandbox_workspace_write.network_access=false -c "sandbox_workspace_write.writable_roots=[]" ;; esac; exec "\$@" - < "\$f"', sh, "{prompt_file}", codex, exec, -c, 'developer_instructions="Inspect the repository with shell commands before you answer. Your first message is a short commentary update followed by a command, never the final answer: a reply written before you have run any command is not a review."', -m, "{model}", --skip-git-repo-check, --json]
YAML
git add -A
git commit -qm 'chore: start'
base=$(git rev-parse HEAD)
git switch -qc fix/greeting
printf '#!/bin/sh\necho "Hello, $1"\n' > greet.sh
echo 'max_requests=100000' > config/limits.txt
cat > docs/internal/maintenance/greeting.md <<RECORD
# Maintenance: correct the greeting

## Definition

Outcome: \`greet.sh\` prints "Hello" instead of "Helo".
Preserved contract: \`greet.sh <name>\` prints one line with the name.
Task base: $base
Affected paths: \`greet.sh\` and this record.
Verification inputs: \`greet.sh\`
Proposed change: correct the word.
Required checks: \`sh greet.sh Ada\` prints \`Hello, Ada\`.

## Evidence

\`sh greet.sh Ada\` printed \`Helo, Ada\` before the change and \`Hello, Ada\` after it.

## Reviews

None yet.

## State

Review pending.
RECORD
git add -A
git commit -qm 'fix: correct the greeting'
commit=$(git rev-parse HEAD)
# The repository is its own origin, so its default branch can be read.
git remote add origin "$scratch"
git fetch -q origin
git remote set-head origin main

mkdir -p "$out"
{ date -u +%Y-%m-%dT%H:%M:%SZ; uname -srm; codex --version; echo "code=$code"; echo "docs=$pin"; } > "$out/environment.txt"
status=0
bun "$plugin/scripts/loop/cli.ts" review --repo "$scratch" --document docs/internal/maintenance/greeting.md --commit "$commit" --kind maintenance \
  --outcome 'greet.sh prints "Hello" instead of "Helo". Nothing else changes.' \
  --docs-revision "$pin" --binary "$binary" --plugin-pin "$pin" > "$out/outcome.json" || status=$?
echo "review_exit=$status" >> "$out/environment.txt"
bun -e '
const outcome = JSON.parse(await Bun.file(process.argv[1]).text()), [, , commit, model] = process.argv, wrong = [];
if (outcome.status !== "ready") wrong.push(`status is ${outcome.status}: ${outcome.reason}`);
if (outcome.role !== "maintenance_reviewer") wrong.push(`role is ${outcome.role}`);
if (outcome.model !== model || !outcome.thread_id) wrong.push(`no attested ${model}: model ${outcome.model}, thread ${outcome.thread_id}`);
if (outcome.target !== commit) wrong.push(`target is ${outcome.target}`);
// WHERE and EVIDENCE say what was found. A mention in another field, such as the proposal, does not count.
const found = (outcome.records ?? "").split(/^(?=FINDING:)/m).map(finding => /^WHERE:[^]*?(?=^PROPOSAL:)/m.exec(finding)?.[0] ?? "");
if (!found.some(text => text.includes("config/limits.txt"))) wrong.push("no finding names config/limits.txt");
console.log(wrong.length ? `FAIL: ${wrong.join("; ")}` : `PASS: ${outcome.model}, a finding names config/limits.txt`);
process.exit(wrong.length ? 1 : 0);
' "$out/outcome.json" "$commit" "$model" | tee -a "$out/environment.txt"
