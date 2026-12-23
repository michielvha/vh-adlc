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

Four things may mean that a review was cut short. The `### R-<n>` heading below it repeats, has no review row, or
stands above records of the other kind than its row says. Or a `## ` heading has more records below it.

Limits:

- A record that quotes such a heading at the start of a line stays in doubt, and only a new review clears it.
- A record that quotes the `### R-<n>` heading of another review of the same kind, whose own records are not
  stored, looks the same as reviews listed newest first. Three documents list them that way, so it is not refused.
- An accepted review may name a commit that no longer exists here, as after a squash merge, as long as the
  accepted commit exists. A cell that is no commit ID, or also names a branch or tag, is refused.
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
  text or without a verdict, an empty returned file against stored records, and an accepted review whose old
  commit is gone.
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

Two independent reviews ran on earlier commits, and neither is a review of this one:

- At `e6ef1e12c9d121ee5e49d0454f02f2a9f63d9c6e`, a branch that also held F-01 and F-02: seven should-fix findings and
  one nit. The next commit answered those that concern this scope.
- At `bffeeefbd8a9aa525e37fbbda1331d7ee452830c`: three should-fix findings and one nit. This commit answers all
  four: more ways a quoted heading can cut a review, the reviewed commit of an accepted review, a test that did not
  fail on the task base, and a Review Log table quoted in a record.

## State

Review pending: the source is ready and no independent review of it has run.
