# Maintenance: annotations belong to a criterion, and the version key is the top-level one

## Definition

Outcome: Two reading rules of the binary are stated more narrowly.

1. An evidence or residual line is an annotation, left out of the accepted baseline, only when it stands
   directly under a criterion, with the plain wrapped lines below it that start with the same indentation. A blank
   line, a code fence, a list item, a heading, a table row, a quote or a shallower line ends the annotation and is
   text. A line of the annotation's form anywhere else in a normative section is text of the baseline too.
2. For a file declared in `.vh-adlc/fresh.yaml`, the version key is the member of that name at the top level.
   A member of the same name further down is content. The `with` keys are read at any depth, as before. A
   declaration cannot list the version key under `with`, and a file that repeats the version key at the top level
   is never version-only.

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
- This repository's declaration lists `url`, `asset_sha256` and `binary_sha256` for the binary lock. A lock
  change that moves the version together with those values is version-only by that declaration, whatever the
  values are. The lock is checked by the release that writes it and by the installer's checksum, not by review
  freshness. Whether the lock should stay declared this way is the owner's decision.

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
- `TestBaseline` gains six more cases under a criterion's evidence line: a list item, a numbered item, a
  heading, a table row, a quote and a line indented less than the annotation. All fail on the commit before the
  third and pass with it. `TestVersionKeyIsOneMember` covers the `with` entry equal to the version key and the
  repeated top-level key; both fail before the third commit.
- `TestFreshVersionOnly` in `cmd/vh-adlc`, which runs the built binary on this repository's lock and
  declaration, passes.
- Over the 87 feature documents here that hold a review row, 85 of them accepted, none holds an evidence or
  residual line in a normative section away from a criterion, and none changes the comparison of its baseline
  with its accepted commit or with its latest spec and implementation review. The same holds for the 128
  documents, 109 accepted, of one adopter's default branch. Documents on unmerged branches were not read.
- The same two sets hold 729 and 801 annotation lines under criteria, with 31 and 27 lines that continue one.
  Every continuing line is plain wrapped text at the annotation's depth, so the narrower continuation rule
  changes no document either.

## Reviews

One independent security read ran at `6eb6d64a66c966d570660b2e04bc0ff5f184d92b`, the head after the first two
commits, by a separate session with a read-only reviewer of another vendor's model. It ran the new tests against
the task base and the head and probed both rules. It found nothing the two commits introduce and returned four
should-fix items that were present before them:

1. A continuation of an annotation could be a list item, a heading, a table row or a shallower line. The third
   commit narrows it, with its probes as tests.
2. A `with` entry equal to the version key blanked nested members of that name again. The third commit refuses
   such a declaration.
3. A repeated top-level version key was blanked at every occurrence. The third commit refuses such a file.
4. The binary lock's declared `with` keys. Stated above as a limit for the owner.

A short read of the third commit alone, by the same session at `703e1fb8`, ran the tests and its own probes. It
found nothing in the version-key checks and one low item in the continuation rule: depth was counted in
characters, so a tab counted as one space. The fourth commit compares the indentation itself: a continuing line
starts with the annotation's exact leading whitespace.

It also confirmed the limit stated above with examples. Plain wrapped text at the annotation's depth stays part
of the annotation whatever it says, a sentence that reads like a requirement included. No pattern separates
evidence from a requirement by its shape. Closing that would mean making a review stale when annotation text
changes, which is a design decision and not part of this task.

## State

Local branch `fix/baseline-and-version-keys`, not pushed.
