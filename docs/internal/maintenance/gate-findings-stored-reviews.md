# Maintenance: gate findings in stored reviews and accepted text

## Definition

Outcome: Six findings of the [gate correctness review](../analysis/loop-gate-correctness.md) are repaired in
the binary: F-03, F-05, F-06, F-11, F-12 and F-17, tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438). F-01 and F-02 change what the gates promise. They need
an owner decision and are not part of this change.

Preserved contract: The rules block and the Conditions table at
[the pinned revision](https://github.com/vhco-pro/docs/blob/6be2e0614b4d69c778986319dc45a211855e3800/conventions/feature-documents.md)
stay as they are. No finding code, output field or section name is added, and `lint` keeps its result and exit
code for each code. A document in the standard's form keeps its results. Stored review records stay byte for
byte.

Task base: `f6b26cd2f3b987a5ba83e2d7062f730954416691`.

Affected paths: `internal/doc/doc.go`, `internal/doc/lint.go`, `internal/fresh/fresh.go`,
`internal/gate/gate.go`, `internal/review/review.go`, `internal/rules/rules.go`, the tests beside them,
`docs/concepts/statuses-and-gates.md` and this record.

Verification inputs: `internal/next`, `internal/testrepo`, `go.mod`, `go.sum`, `.golangci.yml` and the feature
documents under `docs/specs/`.

Proposed change, with the test for each finding:

| Finding | Change | Test |
| --- | --- | --- |
| F-03 | A Commit cell counts only when it is the commit's own ID. The message tells a branch or tag name, an ambiguous short ID and a missing commit apart. A Git failure is an error. | `TestSymbolicCommitCellIsNeverCurrent`, `TestAcceptedReviewNamesACommit`, `TestResolveCommitNamesTheProblem` |
| F-05 | A repeated section that the rules name, or a level-one heading after the first section, makes the document malformed with the existing code `section-order`. | `TestShape`, `TestRepeatedUnnamedSection` |
| F-06 | A stored review ends only at the next `### R-<n>` or `## ` heading. When a quoted heading may have cut it short, the review does not count as clean, and the reason names the line. | `TestBlockingFindingBelowAQuotedHeading`, `TestCheck`, `TestLintCodes` |
| F-11 | A criterion, task, table or heading quoted in a stored review defines nothing. | `TestRecordsDefineNothing`, `TestRepeatedUnnamedSection`, `TestReviewLogQuotedInARecord` |
| F-12 | A record's criterion text may wrap like the criterion. | `TestImplReviewClean` |
| F-17 | `review check` reads CRLF as LF and fails on a returned file without a record. | `TestCheck` |

The latest acceptance is now the one of the review with the highest number. Until now it was the last row, so an
older acceptance could hide a newer one above it. `TestNewerAcceptanceDecides` covers this.

Three things may mean that a review was cut short. The `### R-<n>` heading below it repeats or has no review row, or
a `## ` heading has more records below it.

Limits:

- A record that quotes such a heading at the start of a line stays in doubt, and only a new review clears it.
- A record that quotes the `### R-<n>` heading of another review, whose own records are not stored, is not found.
  It looks the same as a stored review, and three documents list reviews newest first, so order does not tell them
  apart. A finding below such a heading can still be lost.
- An accepted review may name a commit that no longer exists here, as after a squash merge, as long as the
  accepted commit exists. A cell that is no commit ID is
  refused, and so is one that is also the name of a branch, remote branch or tag, whatever that points to.
- When one review was accepted more than once, the last of those rows counts.
- The latest review of a kind is still the last row, which is F-02. Fences are read as before.

Required checks: Each regression test fails on the task base and passes with the change. `go vet ./...`,
`golangci-lint run` and `go mod tidy -diff` are clean. `go test ./...` fails no test that passes on the task
base. The gate, lint, next and fresh results of every document in `docs/specs/` are compared between the
two binaries, and each difference is explained below. CI passes and one independent review covers the exact
commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, golangci-lint 2.15.0. Results are for the source in the commit that
adds this record.

- The new tests were run against the task base source. Every regression case fails there and passes with the
  change. `TestResolveCommitNamesTheProblem` tests a new function and was not run there. These cases must hold on
  both and do: a section after the reviews, a repeated section the rules do not name, a wrapped record with other
  text or without a verdict, an empty returned file against stored records, an accepted review whose old
  commit is gone, and a branch below the name of a commit.
- The tag on a blob, the branch named after its own commit and the remote branch in
  `TestAcceptedReviewNamesACommit` also fail on `5f2d4b504731fadf32283c1d9482e412e32810c6`, the commit of the third
  review.
- `go test -count=1 ./...` fails the same 13 `clean` and `env` tests on the task base and with the change.
  Linux CI decides those.
- `go vet ./...`, `golangci-lint config verify`, `golangci-lint run` and `go mod tidy -diff` are clean.
- All 77 documents in `docs/specs/` were run through `gate` for `planned`, `in-progress` and `complete`,
  `lint`, `next` and `fresh` with both binaries, 462 results in all. No result, exit code, failing condition or
  next step changed. One message changed for `remote-gui-reusable-profiles.md` and
  `unattended-workstream-dispatch.md`: `accepted` failed before and still does, and now says the accepted commit
  does not exist here instead of saying the baseline changed. A clone that lacks other old commits shows the
  same message for more documents.
- `lint` and `next` were also compared, read only, on 265 feature documents in six other local checkouts. No
  result changed.

## Reviews

Three independent reviews ran on earlier commits:

- At `e6ef1e12c9d121ee5e49d0454f02f2a9f63d9c6e`, a branch that also held F-01 and F-02: seven should-fix findings and
  one nit. The next commit answered those that concern this scope.
- At `bffeeefbd8a9aa525e37fbbda1331d7ee452830c`: three should-fix findings and one nit. This commit answers all
  four: more ways a quoted heading can cut a review, the reviewed commit of an accepted review, a test that did not
  fail on the task base, and a Review Log table quoted in a record.

- At `5f2d4b504731fadf32283c1d9482e412e32810c6`, the reply under R-3 below: two should-fix findings, the rest resolved.
  F-01 came from a check of the record kind that the second round had added. This commit removes that check and
  states the case in Limits. F-02 is answered by asking Git for a ref of that name before resolving the commit.

After three rounds with findings there is no fourth. The maintainer's session checks the difference from that commit
and runs the reviewer's fixtures on it.

### R-3

Target: `5f2d4b504731fadf32283c1d9482e412e32810c6`
Model: gpt-6.2-sol
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: internal/doc/doc.go:554-567
EVIDENCE: The new kind check stops at the first record-shaped line, even inside a fence. With the pinned rules, a clean accepted R-1 followed by an older spec review whose prose quotes a fenced `CRITERION:` / `VERDICT:` example passed `lint` and `gate planned` at `bffeeefb`; both fail at `5f2d4b50`, which marks R-1 as cut short. The pinned convention permits older reviews to remain as history. Conversely, when R-1 quotes the heading of a subsection-less implementation row, a fenced criterion example before the real trailing spec finding masks the kind mismatch: head returned exit 0 for both `lint` and `gate planned` despite the trailing blocking finding. This is not the accepted same-kind limit.
PROPOSAL: Ignore fenced lines when identifying the kind after a review heading, and add regressions for both a valid historical subsection and a cross-kind boundary preceded by a fenced example.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: internal/fresh/fresh.go:165-186, internal/gate/gate.go:177-182, docs/internal/maintenance/gate-findings-stored-reviews.md:47-48
EVIDENCE: Head rejects `HEAD`, but an all-hex branch or tag can still pass in the accepted review’s Commit cell. A branch named `611f214` initially pointed to commit `611f2148f4595158ea86302371bde2f031a67ee9`; `gate planned` passed with `611f214` in the review row and the full SHA in the acceptance row. Moving the branch to a different commit made the same document fail. A tag named `abcdef1` pointing to a blob also passed: `fresh` reported it as a missing commit, which `accepted()` explicitly tolerates. Neither case meets the record’s promise to refuse a cell that also names a branch or tag.
PROPOSAL: Check for matching refs independently of commit resolution and distinguish a genuinely absent commit from a ref that points to a non-commit. Add regression cases for a same-prefix branch and a hex tag pointing to a blob.

CHECKS RUN

- `git status --porcelain=v1 -b`, `git rev-parse HEAD refs/review/main bffeeefb`, and both requested `git diff` ranges: verified the exact detached head, task base and prior review commit. `git diff --check` passed; the checkout stayed unchanged.
- `go test -count=1 ./internal/{doc,fresh,gate,review,rules}`: four packages passed; `fresh` failed only because `TestMergeLeavesNoTrace/read-only_objects` observed an `xcrun_db` file. `go test -count=1 ./internal/fresh -run '^TestResolveCommitNamesTheProblem$'` passed.
- `go test -count=1 ./...`: base and head exited 1 with identical failure sets: 39 top-level failures in the macOS sandbox, including the same `fresh` scratch-file failure. No head-only failure.
- `go test -count=1 -v ./internal/{doc,gate,review} -run 'Test(ReviewLogQuotedInARecord|BlockingFindingBelowAQuotedHeading|AcceptedReviewNamesACommit|Check)$'` with the head tests overlaid on the task base: the implementation-review test failed on the new reason assertion (`AC-02 has 0 records`), and the empty-returned-file compatibility case passed. Previous F-03 is resolved.
- `go vet ./...`, `golangci-lint config verify`, `golangci-lint run`, and `go mod tidy -diff`: passed; lint reported 0 issues.
- `go build -o <scratch-binary> ./cmd/vh-adlc`: passed at the task base, prior review commit and head. Ran `lint`, `fresh`, `next`, and `gate` for `planned`, `in-progress` and `complete` with `--offline --plugin-pin 6be2e0614b4d69c778986319dc45a211855e3800`. Across 462 base/head command pairs on all 77 unchanged specs, no result, exit code, failing condition or next action changed. Ten responses changed only the missing-accepted-commit diagnostic, across `remote-gui-reusable-profiles.md`, `retro-report-quality.md` and `unattended-workstream-dispatch.md`.
- Offline fixture runs confirmed that the original mixed `NO FINDINGS`, acceptance-only heading and plain cross-kind cases are fixed; previous F-01 remains open for fenced examples. Previous F-02 is fixed for `HEAD` but not for the refs above. Previous F-04 is resolved: a quoted Review Log table now returns `malformed` with `review-log-header`.
- Not checked: Linux CI, the six out-of-scope checkouts cited in the record, or a full replay of every task-base regression.
```

## State

Locally complete. The required checks ran, and the third review's two findings are answered in this commit. No
independent reviewer has read the final difference; the check of it is described under Reviews.
