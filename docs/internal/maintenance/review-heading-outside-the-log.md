# Maintenance: a review heading outside the Review Log hides nothing

## Definition

Outcome: A `### R-<n>` heading above the Review Log is ordinary text, and the criteria and tasks below it count again.
This repairs a fault that [#452](https://github.com/michielvha/vh-adlc/pull/452) introduced while repairing F-11 of the
[gate correctness review](../analysis/loop-gate-correctness.md), tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: Reviews stored below the Review Log are read as before, and what they quote still defines nothing.
No finding code, output field or rule changes.

Task base: `c34d26d9d29e872cd23913607ffbffc8a56a718c`.

Affected paths: `internal/doc/doc.go`, `internal/gate/gate_test.go` and this record.

Verification inputs: `internal/rules`, `internal/testrepo`, `go.mod`, `go.sum`, `.golangci.yml` and the feature
documents under `docs/specs/`.

Proposed change: Stored reviews and the review table are both read from the `## Review Log` heading on. The section name
is fixed in the binary, as Open Questions already is.

Limits:

- Below a level-two heading that a stored review quotes, reviews are still found, because the search runs from the
  Review Log to the end of the document.
- A conventions page that gives the section another name is not supported: the reviews of its documents are not found.
  No published page does that.

Required checks: Each new test fails on the task base and passes with the change. `go vet ./...`, `golangci-lint run` and `go mod tidy -diff` are clean. `go test ./...` fails no test that passes
on main. The gate, lint, next and fresh results of every document in `docs/specs/` are the same with both binaries. One
independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, golangci-lint 2.15.0. Results are for the source in the commit that adds this
record.

- With `### R-999` above two open criteria, the binary from before #452 fails `all_met` in `gate complete`. The one with
  #452 does not, because it no longer sees the criteria.
- `TestReviewHeadingOutsideTheLogHidesNothing` puts such a heading in Acceptance Criteria, Tasks and Test Plan. All three
  cases fail on the task base and pass with the change.
- `TestReviewTableAboveTheLogIsNotRead` puts an empty example table with the Review Log's header in an earlier section.
  It fails on the task base and on `dde5151d`: the example was read instead of the real rows.
- Every revision of the conventions page in `vhco-pro/docs` that has a rules block names the section Review Log.
- `go test -count=1 ./...` fails the same 13 `clean` and `env` tests as main. Linux CI decides those.
- `go vet ./...`, `golangci-lint run` and `go mod tidy -diff` are clean.
- All 77 documents in `docs/specs/` give identical results and findings with both binaries in 462 runs of `gate`, `lint`,
  `next` and `fresh`. No `lint` or `next` result changed for 265 documents in six other local checkouts.

## Reviews

An independent review by gpt-6.2-sol ran at `dde5151d04cc257c536409c180c34cda2fc3194d`: two should-fix findings. An
example table with the Review Log's header above the log was read instead of the real rows, and rules that name the
section differently lost their stored reviews. The next commit repairs the first, with a test, and states the second as
a limit. The orchestrating session compares that commit with the two findings; no second review runs.

## State

Reviewed at `dde5151d`; the answer to the two findings awaits that comparison.
