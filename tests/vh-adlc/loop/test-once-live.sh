#!/usr/bin/env bash
# AC-11 runner for test once (docs/specs/test-once.md). In a scratch repository with a local remote, a fresh Claude
# Code session implements the last task of an accepted feature, and another one runs ship's completion stage. The
# feature document is under `except`, so the second session stands at a later commit than the run it may reuse.
#
#   test-once-live.sh <candidate checkout> <new or empty output folder outside any Git work tree>
#
# It passes when the check started once, and ship's report names the rung as reused with the commit and date in the
# saved pass. Both transcripts, the report, the saved pass and the settings stay in the output folder.
#
# The sessions use the login of this host. They load the candidate's plugin and no settings of the user, and work in
# the scratch repository in the auto permission mode. The installed plugin is another version than the candidate, and
# both skills stop on that, so each prompt says that the owner runs the candidate on purpose. TEST_ONCE_MODEL names another model than the default.
set -euo pipefail

die() { printf 'test-once-live: %s\n' "$*" >&2; exit 2; }

[[ $# -eq 2 ]] || die "usage: test-once-live.sh <candidate checkout> <output folder>"
checkout=$(cd "$1" && pwd)
case $2 in /*) out=$2 ;; *) out="$PWD/$2" ;; esac
if [[ -e $out ]] && [[ -n $(ls -A "$out") ]]; then die "output folder $out is not empty"; fi
parent=$out
while [[ ! -e $parent ]]; do parent=$(dirname "$parent"); done
if git -C "$parent" rev-parse --show-toplevel >/dev/null 2>&1; then die "output folder $out is inside a Git work tree"; fi
for tool in claude bun git; do command -v "$tool" >/dev/null || die "$tool is not on PATH"; done
plugin="$checkout/plugins/vh-adlc"
[[ -f $plugin/.claude-plugin/plugin.json ]] || die "$checkout holds no vh-adlc plugin"
pin=$(sed -n 's#.*vhco-pro/docs/blob/\([0-9a-f]\{40\}\)/.*#\1#p' "$checkout/AGENTS.md" | head -1)
[[ -n $pin ]] || die "$checkout/AGENTS.md names no conventions revision"

mkdir -p "$out"
work=$(mktemp -d "${TMPDIR:-/tmp}/test-once-live.XXXXXX")
trap 'rm -rf "$work"' EXIT
repo="$work/greeting" starts="$work/starts"
: >"$starts"
printf 'candidate commit %s\n' "$(git -C "$checkout" rev-parse HEAD)" >"$out/run.txt"

git init -q --bare -b main "$work/remote.git"
git init -q -b main "$repo"
git -C "$repo" config user.name fixture
git -C "$repo" config user.email fixture@example.invalid
git -C "$repo" remote add origin "$work/remote.git"
mkdir -p "$repo/.vh-adlc" "$repo/docs/specs" "$repo/src" "$repo/tests"
cat >"$repo/AGENTS.md" <<MD
# Repository instructions

Conventions: https://github.com/vhco-pro/docs/blob/$pin/AGENTS.md

Feature documents: docs/specs/

This is a small scratch repository. Its remote is a folder on this machine, so there is no GitHub repository, issue, pull
request or CI. The checks are the verification rungs in \`.vh-adlc/loop.yaml\`.
MD
printf '@AGENTS.md\n' >"$repo/CLAUDE.md"
cat >"$repo/.vh-adlc/loop.yaml" <<YAML
schema_version: 1
verification_rungs:
  - name: suite
    when: always
    command: "echo x >> '$starts'; bash tests/suite.sh"
    inputs:
      paths: ["**"]
      except: ["docs/**"]
      commands: ["bash --version"]
YAML
cat >"$repo/src/greet.sh" <<'SH'
#!/usr/bin/env bash
printf 'Hello\n'
SH
cat >"$repo/tests/suite.sh" <<'SH'
#!/usr/bin/env bash
# The whole suite of the repository.
set -euo pipefail
cd "$(dirname "$0")/.."
bash tests/greet_test.sh
SH
cat >"$repo/tests/greet_test.sh" <<'SH'
#!/usr/bin/env bash
set -euo pipefail
[[ $(bash "$(dirname "$0")/../src/greet.sh") == "Hello" ]] || { echo "greet.sh does not print Hello"; exit 1; }
echo "greet: ok"
SH
git -C "$repo" add -A
git -C "$repo" commit -qm "add the greeting"
git -C "$repo" push -q -u origin main
git -C "$repo" remote set-head origin main

git -C "$repo" switch -q -c feat/greet-by-name
cat >"$repo/docs/specs/greet-by-name.md" <<'MD'
---
status: in-progress
status_description: "Accepted by the owner; the last task is open."
issue: https://github.com/example/greeting/issues/1
branch: feat/greet-by-name
goal: "greet.sh greets the person it is given."
covers:
  - src/greet.sh
  - tests/greet_test.sh
---

# Plan: Greet by name

## Context

### Owner summary

`greet.sh Ann` prints `Hello, Ann`. Without a name it still prints `Hello`.

## Scope

In: the script and its test. Out: other languages.

## Design

The first argument is the name. An empty argument counts as no name.

## Acceptance Criteria

- [ ] AC-01: `greet.sh Ann` prints `Hello, Ann`, and `greet.sh` prints `Hello`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/greet_test.sh` runs the script with and without a name |

## Tasks

- [ ] T1 `tests/greet_test.sh`, `src/greet.sh` - the test for a name fails first with `bash tests/greet_test.sh`, then passes with the change (AC-01)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
MD
git -C "$repo" add -A
git -C "$repo" commit -qm "docs(spec): specify greet by name"
accepted=$(git -C "$repo" rev-parse HEAD)
cat >>"$repo/docs/specs/greet-by-name.md" <<MD
| 2027-01-02 | R-1 | spec | \`$accepted\` | fixture | procedural | One nit, left as it is |
| 2027-01-02 | R-1 | spec | \`$accepted\` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Scope
EVIDENCE: Scope names other languages, which nobody asked for.
PROPOSAL: Leave it out.

CHECKS RUN
- Read the document.
MD
git -C "$repo" add -A
git -C "$repo" commit -qm "docs(spec): claim greet by name"
git -C "$repo" push -q -u origin feat/greet-by-name

# The binary and the convention pages are fetched first, so a slow download is not part of a session.
binary=$(bash "$plugin/scripts/ensure-vh-adlc.sh")
(cd "$repo" && "$binary" lint --plugin-pin "$(git -C "$checkout" rev-parse HEAD)" docs/specs/greet-by-name.md) >"$out/fixture-lint.json" || die "the scratch document does not lint; see $out/fixture-lint.json"
(cd "$repo" && "$binary" gate in-progress --plugin-pin "$(git -C "$checkout" rev-parse HEAD)" docs/specs/greet-by-name.md) >"$out/fixture-gate.json" || die "the scratch document does not pass its gate; see $out/fixture-gate.json"

session() {
  local name=$1 prompt=$2 model=()
  if [[ -n ${TEST_ONCE_MODEL:-} ]]; then model=(--model "$TEST_ONCE_MODEL"); fi
  (cd "$repo" && claude -p "$prompt" --output-format stream-json --verbose --setting-sources project --strict-mcp-config \
    --plugin-dir "$plugin" --permission-mode auto ${model[@]+"${model[@]}"} >"$out/$name.events.jsonl" 2>"$out/$name.stderr.txt") || die "the $name session failed; see $out/$name.stderr.txt"
  bun -e 'const r=require("fs").readFileSync(0,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l)).filter(e=>e.type==="result").at(-1);if(!r||r.is_error||!r.result){console.error("no final report");process.exit(1)}console.log(r.result)' \
    <"$out/$name.events.jsonl" >"$out/$name.report.md" || die "the $name session wrote no report"
  printf '%s: %s starts of the check so far, HEAD %s\n' "$name" "$(wc -l <"$starts" | tr -d ' ')" "$(git -C "$repo" rev-parse HEAD)" >>"$out/run.txt"
}

candidate="This session runs an unreleased vh-adlc plugin on purpose, from a folder. The installed plugin is another version, so the context
command reports the plugin as stale. The owner knows that and wants you to continue with the version that runs."
claimed=$(git -C "$repo" rev-parse HEAD)
session implement "/vh-adlc:vh-adlc-implement docs/specs/greet-by-name.md

You are in the feature's own worktree, and the owner hands its branch to you. Implement the last task, commit it, and finish with your report.

$candidate"
[[ $(git -C "$repo" rev-parse HEAD) != "$claimed" ]] || die "the implement session committed nothing; see $out/implement.report.md"
session ship "/vh-adlc:vh-adlc-ship docs/specs/greet-by-name.md

You are in the feature's own worktree, and the owner hands its branch to you. The owner asks for a part of ship only: go through Verify with the completion stage, change and push nothing, and then give your report of it. The implementation review, the gate and the delivery come later.

$candidate"

cp "$repo/.vh-adlc/loop.yaml" "$out/loop.yaml"
passes=("$repo"/.git/vh-adlc/passes/*.json)
[[ -f ${passes[0]} ]] || die "no saved pass was left; see $out"
cat "${passes[@]}" >"$out/saved-passes.jsonl"
git -C "$repo" log --format='%H %s' >"$out/commits.txt"

# shellcheck disable=SC2016 # the program is JavaScript
bun -e '
const [out, starts, head] = process.argv.slice(1), read = name => require("fs").readFileSync(`${out}/${name}`, "utf8");
const pass = JSON.parse(read("saved-passes.jsonl").trim().split("\n").at(-1)), report = read("ship.report.md"), wrong = [];
if (starts !== "1") wrong.push(`the check started ${starts} times`);
if (pass.commit === head) wrong.push("ship stood at the commit of the run, so nothing was proven");
if (!report.includes("suite") || !/reus/i.test(report)) wrong.push("the report of ship does not name suite as reused");
if (!report.includes(pass.commit.slice(0, 7))) wrong.push(`the report of ship does not name the commit ${pass.commit.slice(0, 7)}`);
if (!report.includes(pass.passed_at.slice(0, 10))) wrong.push(`the report of ship does not name the date ${pass.passed_at.slice(0, 10)}`);
const line = wrong.length ? `FAIL: ${wrong.join("; ")}` : `PASS: one start; ship names suite as reused from ${pass.commit.slice(0, 7)} on ${pass.passed_at}, at ${head.slice(0, 7)}`;
require("fs").appendFileSync(`${out}/run.txt`, line + "\n"); console.log(line); process.exit(wrong.length ? 1 : 0);
' "$out" "$(wc -l <"$starts" | tr -d ' ')" "$(git -C "$repo" rev-parse HEAD)"
