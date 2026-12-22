# Maintenance: Batch of review route fixes

## Definition

- Outcome: combine four finished changes to the Codex review route into one branch, so they share one CI run and one review.
- Task base: `92779f3a`. Main was merged again before the final checks; `git diff origin/main...HEAD` shows the batch alone.
- Merged heads, in order, each with a merge commit:
  1. [#402](https://github.com/michielvha/vh-adlc/pull/402) at `0234a88e903e722d2bd68822c597c336c31759b1`: keep advice for a missing reviewer out of the reviewer's pages ([record](maintenance-review-reader.md)).
  2. [#405](https://github.com/michielvha/vh-adlc/pull/405) at `6c8b10e90dae80dfe86ac67cf00cd7342f875182`: leave a Codex review pending when the reviewer read nothing ([record](review-no-command-guard.md)).
  3. [#398](https://github.com/michielvha/vh-adlc/issues/398) at `0bdf18dd3133867547ef27377e02517f28fa63e3`: attest a Codex review when Codex's approval helper ran ([record](codex-review-attestation.md)). It also stores the last review of #395.
  4. `fix/macos-review-boundary` at `495cd4fb9d65317779d99120ddcf1ce52646c3bc`: fail closed in the macOS review boundary and process cleanup, for [#186](https://github.com/michielvha/vh-adlc/issues/186), [#194](https://github.com/michielvha/vh-adlc/issues/194) and [#201](https://github.com/michielvha/vh-adlc/issues/201) ([record](macos-review-boundary-fail-closed.md)).
- Preserved contract: each change keeps the outcome, limits and exclusions in its own record. The batch adds one rule, the order of checks in `runReviewRoute`: the served model, then whether the reviewer read anything, then its reply. Every failed check still leaves the review pending.
- Affected paths: the files the four changes touch and this record. The plugin version is 0.57.16 in both manifests.
- Verification inputs: the affected paths and the tests that read them.
- Required checks: every line each change adds or removes is carried over except the edits under Conflicts; the focused tests pass on macOS outside any sandbox; PR CI passes; one independent review of the batch has no open findings at the final source.
- Landing: with a merge commit, after the owner approves it.

## Not reviewed on their own

The batch review must cover these fixes, because no stored review does:

- `94963b63` (#398): the exemption for Codex's approval helper compares both type fields. It answers R-2 F-01 in the #398 record.
- `c039f7c4`, `b998e776` and `6a4a97c8` (macOS): the fixes after that record's R-1. A second run read `c039f7c4` but ended pending, so it is not a review. The points to attack are in the macOS record.
- The merged `codexSession` and `runReviewRoute`, described next.

## Conflicts

- Both plugin manifests conflicted on the version in every merge. They keep main's content with version 0.57.16.
- `codexSession` in `review-route.ts` was changed by #405, #398 and the macOS branch. The merged function returns `read` on every path (#405), takes the model from the parsed records (#398), and keeps the refusal of a failed log search, the single-log rule and `thread` on success (macOS).
- `runReviewRoute` checked the served model after parsing the reply. That check now comes first. The process cleanup and `protectedLinkCheck` merged without a conflict and equal the macOS branch.
- `review-protocol.md` had one sentence changed by both #405 and the macOS branch; both statements are kept.
- The session that wrote the macOS branch read the merged `codexSession` and `runReviewRoute` and asked for no change. That is a check by an author, not an independent review.

## Evidence

- A per-file comparison of each change's diff with the batch found every added line present and no removed line back, apart from the edits above.
- New test: three replies that each also fail the later checks. With the model check, the "read nothing" check or the reply check taken out, one at a time, exactly the matching case failed.

## Reviews

## State

Review pending: the final checks and PR CI come first.
