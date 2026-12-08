---
issue: https://github.com/michielvha/vh-adlc/issues/184
---

# Maintenance: leave a review reply without records pending

## Definition

Outcome: the command route returns `pending` for a reply whose records, after the `MODEL:` and `TARGET:`
lines, don't open with `FINDING:` or `CRITERION:` and aren't the single line `NO FINDINGS`
([issue #184](https://github.com/michielvha/vh-adlc/issues/184)). The issue proposed "open with `NO
FINDINGS`"; R-1 F-03 showed that this lets "NO FINDINGS because the command failed." through, so the
Definition follows the protocol's single line instead. The workstream orchestrator for
ledger #179 assigned it on 2026-12-08, folded into the #282 work. Under the Codex 0.174.0 launch stall of
#282, the route returned `ready` for a reply that had both header lines and then the prose "Review could
not start", and that prose would have been stored as review records.

Preserved contract: the [review protocol](../../../plugins/vh-adlc/references/review-protocol.md)
(Records section) says the reviewer returns complete finding records or the single `NO FINDINGS` for a
spec review, and one criterion record per criterion for an implementation review, after its `MODEL:`
line. The route's `pending` outcome stores nothing. This change enforces that documented shape at the
route instead of at the next `vh-adlc lint` (`review-records-malformed`). A well-formed reply is still
stored byte for byte. The `PAGE NOT CACHED` stop keeps its own reason. No command interface, stored
format, permission or boundary changes.

Task base: `906ff9b90663c1b95551d9c1810072167ab4217f`.

Affected paths:

- `plugins/vh-adlc/scripts/loop/review-route.ts` (`parseReply`)
- `tests/vh-adlc/loop/review-route.test.ts`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: 0.45.0 to 0.45.1, a
  patch for a `fix`
- this record

Verification inputs: those files, `tests/vh-adlc/loop/lenses.test.ts`, `tests/vh-adlc/loop/cli.test.ts`,
`tests/vh-adlc/loop/review-scope.test.ts` and `tests/vh-adlc/triage/owned-process.test.ts`, which drive
the route with stub replies or share its boundary.

Proposed change: after `parseReply` removes the two header lines and the blank lines after them, it
returns the error "the reply's records are neither FINDING: or CRITERION: records nor a single NO
FINDINGS line" unless the remaining text starts with `FINDING:` or `CRITERION:`, or is `NO FINDINGS`
followed only by whitespace. A separator line of spaces and tabs counts as blank, as it does for the
record checker (`internal/rules/rules.go`), so a reply that was stored before isn't left pending (R-1
F-02). `runReviewRoute` already turns a `parseReply` error into `pending` with that reason and the raw
reply.

Required checks: `bun test tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/loop/lenses.test.ts
tests/vh-adlc/loop/cli.test.ts tests/vh-adlc/loop/review-scope.test.ts
tests/vh-adlc/triage/owned-process.test.ts --timeout 60000` passes on macOS outside any sandbox. The full
plugin checker runs in CI on the pushed commit.

Outside this task: #282 itself. On 2026-12-08 every Homebrew Codex 0.174.0 executable on the owner's Mac
stalled in `_dyld_start` at launch, with or without the route's boundary. The byte-identical copies under
`~/.codex/packages` launched, and through the unchanged route boundary Codex ran a tool call and finished
its turn in 11.5 s. #282 needs a host fix, not a profile change, so the boundary profile and
`.vh-adlc/loop.yaml` are unchanged. The review protocol's sentence on pending replies belongs to the
#270 session; extending it to this case goes through the orchestrator.

## Evidence

Observed 2026-12-08 on the owner's Mac (macOS 26.6.2, arm64, Bun 1.4.5).

Failing first, at the task base with the new tests only: `bun test tests/vh-adlc/loop/review-route.test.ts
-t "records|prose"` failed 2 tests. "prose instead of records after both header lines leaves the review
pending" returned `ready`. The `parseReply` table returned the prose as records.

With the first fix (`1007bfc2`): `review-route.test.ts` and `lenses.test.ts`, 84 pass, 0 fail.
`cli.test.ts`, `review-scope.test.ts` and `owned-process.test.ts`, 38 pass, 0 fail.

R-1 F-02 and F-03, failing first: before the second fix, `parseReply` returned "NO FINDINGS because the
command failed." and "NO FINDINGS" followed by a prose line as records, and refused a reply whose
separator line held a space and a tab, with LF and with CRLF.

At `2d7f07d5f1af8ce675477928eb6428779dc02688`, clean tree, outside any sandbox: the required checks plus
`tests/vh-adlc/check.test.ts` (manifest and version checks), 207 pass, 0 fail, 0 skipped, across 6
files in 67 s. The full plugin checker suite was not run locally; CI runs it on the pushed commit.

## Reviews

### R-1

Target: `5d6448de1f2c0cca79dcda3f79a34a1933501821`. Operator run in a fresh private clone on the owner's
Mac, `codex exec -m gpt-6.2-sol -s workspace-write`, which left the clone clean at that commit. The
Homebrew Codex binary stalled at launch (#282), so the run used the byte-identical Codex CLI 0.174.0
under `~/.codex/packages/app-server-daemon`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/review-route-reply-records.md:43, Required checks
EVIDENCE: `bun test tests/vh-adlc/loop/review-route.test.ts -t "reply bytes" --timeout 60000` passed all 3 tests at the target. In a scratch copy of the task base with the target test file, 2 passed and the new regression failed because the parser returned startup-error prose as records. `git diff --check 906ff9b9..HEAD` passed. I did not run the required five-file macOS suite because the command-route tests need a sandbox boundary that cannot nest here. I did not run the full plugin checker. The recorded unsandboxed results name `1007bfc2`, before the two declared manifest inputs changed.
PROPOSAL: Run the required five-file suite outside the sandbox on the exact candidate commit and retain its output before completing maintenance.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:272
EVIDENCE: A direct Bun comparison showed that `MODEL: m\nTARGET: abcdef1\n \t\nNO FINDINGS\n` returned records at the task base and a parse error at the target. The space-and-tab separator is a blank line under the existing record checker (`internal/rules/rules.go:295`). The new gate therefore leaves a previously valid reply pending.
PROPOSAL: Skip whitespace-only separator lines when locating the first record, preserve the returned bytes for valid replies, and add this case to the parser tests.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:275
EVIDENCE: A direct Bun probe showed that `NO FINDINGS because the command failed.\n` after both headers is returned as records. `runReviewRoute` can then return `ready` with that prose. The review protocol requires a single `NO FINDINGS` line, and the spec record checker rejects the prose.
PROPOSAL: Require the `NO FINDINGS` reply to contain a single nonblank line, with the existing trailing-whitespace tolerance. Add a regression for a failure sentence beginning with those words.
```

Applied in `2d7f07d5`: F-01 by running the required checks on that commit (Evidence); F-02 by skipping
separator lines of spaces and tabs; F-03 by requiring `NO FINDINGS` to be the only line, which also
changes the Definition's Outcome and Proposed change.

## State

Review pending: R-2 on the commit that stores this record.
