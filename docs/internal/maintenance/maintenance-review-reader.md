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

Verification inputs, all that the four required test files read in the repository:

- the four files themselves: `maintenance/discovery.test.ts`, `audit/discovery.test.ts`, `audit/repair-route.test.ts` and
  `native-review.test.ts` under `tests/vh-adlc/`;
- in `tests/vh-adlc/lifecycle/`: `delivery-fixture.ts`, `feature-fixture.ts`, `fixtures.ts`, `maintenance-fixture.ts`,
  `native-review.ts` and `publication.ts`;
- in `plugins/vh-adlc/references/`: `audit.md`, `audit-record.md`, `audit-review.md`, `audit-settings.md`, `authority.md`,
  `lifecycle.md`, `loop.md`, `maintenance.md`, `maintenance-record.md`, `maintenance-review.md`, `maintenance-settings.md` and
  `review-protocol.md`;
- in `plugins/vh-adlc/skills/`: `vh-adlc-audit/SKILL.md`, `vh-adlc-maintenance/SKILL.md` and the names of the folders;
- that `plugins/vh-adlc/scripts/audit/cli.ts` exists.

The two manifests are read for the version check. Bun is 1.4.5.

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

Required checks: the new test in `discovery.test.ts` fails on the old pages and passes on the new ones; the four test
files above pass; both manifests name version 0.57.13; `git diff --check` finds nothing outside the review replies, which are stored as
returned. Every other test is CI's, which runs the full plugin checker.

## Evidence

The new test failed on the old pages, first because `maintenance-review.md` did not name its reader. The existing pin of the word
`handoff` in that page contradicted this change and was removed; the new test pins the handoff's content in `review-protocol.md`.

The four required files give 31 pass and 0 fail. The input list comes from observing them: each ran under a macOS sandbox profile that
reports every file read, child processes included. A folder with only the listed files also gives 31 pass, and taking away any one
page, helper or script fails a test. Bun itself also lists the repository's folders to find the test files.

The rest of the test evidence is extra and not required. With the change, 15 test files that read these pages gave 240 pass and 0 fail on Bun 1.4.5: the maintenance and audit discovery
tests, `repair-route`, `native-review`, `check`, `criterion-verdict-review`, `direct-operation-compatibility`,
`proportional-review`, `review-convergence`, `settings-references`, `orchestration-goal-no-progress`, the loop's `pages`,
`glossary` and `owner-asks`, and docs-drift's `public-docs`. After R-2, 12 more files gave 285 pass and 0 fail: `review-route` and
docs-drift's `authority`, which read `review-protocol.md` and were missed at first, and ten others that read reference pages
(docs-drift's `procedure`, the loop's `context-freshness`, `clean-siblings`, `seo`, `blog`, `issue-labels`, `vocabulary`, the
ownership `adapter`, and the triage and docs-truth discovery tests).

The cause in #400 is a likely one, not a proven one: two of nine Codex runs reported that no review had taken place, while
six reviewed with the same prompt and one with an added sentence that named it the reviewer. With the new page Codex
acted as the reviewer in every round so far, which does not prove the fix.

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

### R-2

Target: `7861cef6f7ea7fcdce0c1a6514bc2acad15525c7`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c23-b734-7141-b35c-dda4f38473ce`).
Isolation: procedural, run as R-1 in a new private clone, with the evidence folders named.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/maintenance-review-reader.md:18
EVIDENCE: Verification inputs omit the plugin binary lock, checker fixtures, and two tests that directly read review-protocol.md: loop/review-route.test.ts and docs-drift/authority.test.ts. Both relevant assertions passed independently.
PROPOSAL: Include these verification inputs in the Definition so subsequent changes correctly invalidate the review.
```

The finding was right. The Definition now names the whole directories, and the missed tests ran and pass. Codex again acted as the
reviewer, with 38 commands.

### R-3

Target: `179438f2550b0273faf129b62fec6b5f3136d08e`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c2c-d801-7e23-b8fe-77292b6a7e44`).
Isolation: procedural, run as R-1 in a private clone. Neither its files nor its Git objects held `tests/vh-adlc/evidence/`,
`docs/internal/evidence/` or a real session transcript. The dispatch said so.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: docs/internal/maintenance/maintenance-review-reader.md:18-19  
EVIDENCE: R-2's named omissions are addressed. All 525 selected target tests passed across independent runs after correcting network and HOME setup failures. The regression failed against the original pages, and `git diff --check` passed. However, the Definition still excludes repository-level verification inputs. `tests/vh-adlc/check.test.ts:199,212,489,532-535` reads marketplace manifests, CI configuration and accepted specifications. `tests/vh-adlc/proportional-review.test.ts:27` reads the root `AGENTS.md`. Changes to these files could invalidate verification without changing the declared inputs.  
PROPOSAL: Include the required checker files and all repository paths they load in the Definition. Renew verification and review against that Definition.
```

The finding was right. The required checks were too broad for their inputs to be listed reliably. They are now the four test files that check this
change directly, with the inputs observed.

### R-4

Target: `df552650a6e2d7f316cf957a8839bcf828e37a57`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c38-ae72-75b0-bdf1-1f35e4545290`).
Isolation: procedural, run as R-3 in a new private clone without the same folders and transcripts.

```text
NO FINDINGS
```

## State

Locally complete. The required checks were observed, and R-4 of `df552650` has no findings. The verification inputs and the
Definition have not changed since that commit; only R-4 and this section were added. CI runs the full plugin checker, and the
workstream orchestrator merges.
