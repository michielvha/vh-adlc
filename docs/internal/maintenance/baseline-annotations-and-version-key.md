# Maintenance: annotations belong to a criterion, and the version key is the top-level one

## Definition

Outcome: Two reading rules of the binary are stated more narrowly.

1. An evidence or residual line is an annotation, left out of the accepted baseline, only when it stands
   directly under a criterion, with the lines that continue it. A line of that form anywhere else in a normative
   section is text of the baseline.
2. For a file declared in `.vh-adlc/fresh.yaml`, the version key is the member of that name at the top level.
   A member of the same name further down is content. The `with` keys are read at any depth, as before.

Preserved contract: A criterion's tick, evidence and residual stay outside the baseline. A release that moves
only the top-level version, and the declared `with` values, of a declared file leaves a review current,
including this repository's binary lock. No finding code, output field or settings key changes.

Task base: `5b9b4621dcdb80b479f8f5494e498549e75d25fa`.

Affected paths: `internal/doc/baseline.go`, `internal/doc/doc.go`, `internal/doc/doc_test.go`,
`internal/gate/gate_test.go`, `internal/fresh/declaration.go`, `internal/fresh/version_test.go`,
`docs/concepts/feature-documents.md`, `docs/user-guides/configuring-a-repository.md` and this record.

Verification inputs: `internal/rules`, `internal/testrepo`, `cmd/vh-adlc`, `go.mod`, `go.sum`,
`.golangci.yml`, `.vh-adlc/fresh.yaml` and the feature documents under `docs/specs/`.

Proposed change: The parser marks the annotation lines it attaches to a criterion, and the baseline leaves out
exactly those. The version-only comparison blanks the version string at the top level and the `with` strings
wherever they stand.

Limits:

- The text of a criterion's own evidence line is free, by design. The reviewer's record carries the criterion's
  exact accepted text, which is what an implementation review is judged against.
- [The binary's feature document](../../specs/vh-adlc-binary.spec.md) says an annotation is dropped inside
  Acceptance Criteria; the rule here is narrower, under a criterion. [The version-only feature
  document](../../specs/version-only-freshness.md) says every declared key is blanked at any depth; the version
  key is now read at the top level only. Both documents are complete and keep their reviewed text; their next
  revision takes these sentences.
- A `with` key is still read at any depth, so a declaration that lists a key a dependency also uses leaves that
  dependency's value out of the comparison. The declaration is the repository's own choice of keys.

Required checks: Each new test fails on the task base and passes with the change. `go vet ./...`,
`golangci-lint run` and `go mod tidy -diff` are clean. `go test ./internal/... ./cmd/...` passes. No accepted
feature document changes its baseline comparison. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: Linux, Go 1.27, golangci-lint 2.15.0.

- `TestBaseline` gains four cases (an evidence line in Scope, in Design and under the Test Plan table, and a
  residual line in Design) and `TestAnnotationOutsideACriterionIsBaselineText` runs `gate complete` on three of
  them. All fail on the task base and pass with the change. A second line under a criterion's own evidence still
  passes the gate.
- `TestVersionOnlyImplementationReview` gains two cases on a file with a nested member named like the version
  key. The case that changes the nested member fails on the task base and passes with the change; the case that
  moves only the top-level version passes on both.
- `TestFreshVersionOnly` in `cmd/vh-adlc`, which runs the built binary on this repository's lock and
  declaration, passes.
- Over the 87 feature documents here that hold a review row, 85 of them accepted, none holds an evidence or
  residual line in a normative section away from a criterion, and none changes the comparison of its baseline
  with its accepted commit or with its latest spec and implementation review. The same holds for the 128
  documents, 109 accepted, of one adopter's default branch. Documents on unmerged branches were not read.

## Reviews

Pending.

## State

Local branch `fix/baseline-and-version-keys`, not pushed.
