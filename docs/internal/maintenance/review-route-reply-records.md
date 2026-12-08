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

With the fix (`1007bfc2`): `review-route.test.ts` and `lenses.test.ts`, 84 pass, 0 fail.
`cli.test.ts`, `review-scope.test.ts` and `owned-process.test.ts`, 38 pass, 0 fail. The full plugin
checker suite was not run locally.

## Reviews

## State

Review pending.
