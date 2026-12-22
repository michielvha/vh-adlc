# Maintenance: refuse an acceptance whose review read uncommitted work

## Definition

Outcome: The `accepted` condition fails when the spec review that the latest acceptance row names has a
`+dirty` row, as [#399](https://github.com/michielvha/vh-adlc/issues/399) asks. The message names the
review and its commit cell, and says to review and accept a commit. The `planned`, `in-progress` and
`complete` gates and `vh-adlc next` share this condition.

Preserved contract: The
[feature-document standard](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md)
runs the spec review at a commit before acceptance and calls a `+dirty` review diagnostic. An acceptance
of a committed review keeps passing, also when an older review is `+dirty`. Finding codes, output shape
and the rules block stay as they are.

Task base: `4791ece9b071bbb96849443c4664dfe471306be0`.

Affected paths: `internal/gate/gate.go`, `internal/gate/gate_test.go` and this record.

Verification inputs: `internal/doc`, `internal/rules`, `internal/testrepo`, `go.mod`, `go.sum`,
`.golangci.yml` and the feature documents under `docs/specs/`.

Proposed change: `accepted()` returns false with its own message when the named review is dirty, after the
existing check that it is a clean spec review.

Required checks: The new test fails without the repair and passes with it. `go vet ./...`,
`golangci-lint run` and `go mod tidy -diff` are clean. `go test ./...` fails no test that passes on the
task base. Every feature document in `docs/specs/` gives the same gate result with the binary built from
the task base and the repaired one. An independent maintenance review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Go 1.27.4, golangci-lint 2.15.0. Results are for the source at
`336fb34db009085a308b07098796f4af2289cb35` unless stated.

- `go test -count=1 -run TestAcceptanceOfDirtyReview ./internal/gate` without the repair failed with
  `gate planned: result "pass", failing []; want ["accepted"]`. That run used the same `gate.go` as the
  task base. With the repair it passes, also ten times in a row. Its second part accepts a clean review
  that follows the older `+dirty` one. `TestPlannedGate` covers the plain clean acceptance.
- `+dirty` was added temporarily to the R-18 review row of `docs/specs/retro-report-quality.md`, which its
  acceptance names. The task-base binary passed the `planned` and `in-progress` gates. The repaired binary
  failed both with only `accepted`.
- All 77 documents in `docs/specs/` were gated for `planned`, `in-progress` and `complete` with both
  binaries. The 231 results and their failing conditions are identical.
- `go vet ./...`, `golangci-lint config verify`, `golangci-lint run` and `go mod tidy -diff` are clean.
- `go test -count=1 -timeout 60m ./...` ran on this source and on an export of the task base, both with
  `TMPDIR=/tmp/vhd393`, which keeps Unix sockets under the macOS path limit. Ten packages pass on both,
  including `gate`, `next`, `doc` and `fresh`. `cmd/vh-adlc` and `internal/clean` fail on both with the
  same 13 names, the ones listed in the [record for #393](dirty-acceptance.md). Linux CI decides these
  two packages.

## Reviews

### R-1

Target: `cb4ee4bfa6e49377eb8a8ace000ad6c7d0dab8e8`
Model: gpt-6.2-sol (attested from the Codex session log)
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Independent verification
EVIDENCE: The source, maintenance Definition and required checks remain unverified in this review.
PROPOSAL: Keep the review pending until an independent reviewer completes verification at the specified commit.
```

This run does not count as a review. Its session log shows a reply after four seconds without any tool
call. The next dispatch told the reviewer to do the checks itself before replying and suggested no result.

### R-2

Target: `cb4ee4bfa6e49377eb8a8ace000ad6c7d0dab8e8`
Model: gpt-6.2-sol (attested from the Codex session log)
Isolation: procedural

```text
NO FINDINGS
```

The session log shows 19 tool calls, including the reviewer's own test and gate runs.

## State

Locally complete. The required checks ran and R-2 returned no findings on the current source,
verification inputs and Definition.
