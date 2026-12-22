# Maintenance: reviewer pages that speak only to the reviewer

## Definition

Outcome: a prompt built from `references/maintenance-review.md` cannot be read as saying that no reviewer is available
([issue #400](https://github.com/michielvha/vh-adlc/issues/400)). The text for the reviewer and the advice for the session
that dispatches a review are in separate pages.

Preserved contract: what the reviewer checks and returns, and what a session does when it has no independent reviewer. It still
leaves `review pending` with the same handoff, reviews nothing itself and starts no other CLI. Only the place of that advice changes.

Task base: `64899672b81a30eda8172da923a62e5aa9542402`, the tip of `main` when the branch was made.

Affected paths: `plugins/vh-adlc/references/maintenance-review.md`, `plugins/vh-adlc/references/audit-review.md`,
`plugins/vh-adlc/references/review-protocol.md`, both plugin manifests, `tests/vh-adlc/maintenance/discovery.test.ts` and
this record.

Verification inputs: `plugins/vh-adlc/references/`, `plugins/vh-adlc/skills/`, `plugins/vh-adlc/agents/` and the test files named below.

Proposed change:

- `maintenance-review.md` says that its reader is the independent reviewer. Its closing section for a session without a
  reviewer, and half a sentence about a missing reviewer, are gone.
- `audit-review.md` had the same mix in its opening paragraph and gets the same treatment.
- Neither page sends the reviewer to `review-protocol.md`, which is for the dispatching session. Both already state the
  `MODEL:` header and the read-only rule themselves.
- `review-protocol.md` takes over the advice, for both kinds of review.
- The plugin version is 0.57.13, the number the workstream orchestrator assigned.

`docs-drift-review.md` and `review-protocol.md` are read by the dispatching session and need no split. The feature reviewer's own
file has no such advice.

Required checks: the new test in `discovery.test.ts` fails on the old pages and passes on the new ones; every test that
reads the changed pages passes; `git diff --check` is clean. CI runs the full plugin checker.

## Evidence

The new test failed on the old pages, first because `maintenance-review.md` did not name its reader. The existing pin of the word
`handoff` in that page contradicted this change and was removed; the new test pins the handoff's content in `review-protocol.md`.

With the change, 15 test files that read these pages gave 240 pass and 0 fail on Bun 1.4.5: the maintenance and audit discovery
tests, `repair-route`, `native-review`, `check`, `criterion-verdict-review`, `direct-operation-compatibility`,
`proportional-review`, `review-convergence`, `settings-references`, `orchestration-goal-no-progress`, the loop's `pages`,
`glossary` and `owner-asks`, and docs-drift's `public-docs`.

The cause in #400 is a likely one, not a proven one: two of nine Codex runs reported that no review had taken place, while
six reviewed with the same prompt and one with an added sentence that named it the reviewer. One run with the new page cannot prove the fix.

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

## Reviews

### R-1

Target: `7f3cbaf0e223902693a51e92ff2338a92851e298`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c20-8d9d-7f43-b3bf-a8c161f3ef62`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)), so this was
an operator run of `codex exec -m gpt-6.2-sol -s workspace-write --json` in a private clone that was clean at the target afterwards.
The prompt was the target's own `maintenance-review.md`, as written, and the dispatch inputs.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Independent review execution
EVIDENCE: A repository-wide search inadvertently returned historical session transcript excerpts, contrary to the dispatch limits. The focused regression and required checks subsequently passed. The repository, index and refs remained unchanged.
PROPOSAL: Repeat the independent review with historical transcript directories excluded. No source correction is indicated by this finding.
```

The finding is about the run and not the change. The dispatch barred real session transcripts without naming the committed
evidence folders that hold some, so a search of the whole repository reached them. R-2 names those folders. As a live check of the new
page, Codex acted as the reviewer: it ran 44 commands and the required checks. That is one observation.

## State

Active: waiting for the independent review.
