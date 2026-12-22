# Maintenance: refuse an acceptance of uncommitted work

## Definition

Outcome: The `accepted` condition fails when the latest acceptance row carries the `+dirty` marker, as
[#393](https://github.com/michielvha/vh-adlc/issues/393) asks. The `planned`, `in-progress` and
`complete` gates and `vh-adlc next` share this condition.

Preserved contract: The
[feature-document standard](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md)
has the owner accept a commit and record the acceptance row at the accepted commit. It reserves `+dirty`
for a diagnostic review of uncommitted work, which never counts as current. An acceptance of a commit
keeps passing. Finding codes, output shape and the rules block stay as they are.

Task base: `81bc8ae22194c1ab60d261db235177db41630f3e`.

Affected paths: `internal/gate/gate.go`, `internal/gate/gate_test.go` and this record.

Verification inputs: `internal/doc`, `internal/rules`, `internal/testrepo`, `go.mod`, `go.sum`,
`.golangci.yml` and the feature documents under `docs/specs/`.

Proposed change: `accepted()` returns false with its own message when the acceptance row is dirty, before
it compares the baseline. The parser already sets that flag.

Required checks: The new test fails on the task base and passes with the repair. `go test ./...`,
`go vet ./...`, `golangci-lint run` and `go mod tidy -diff` run, and any Go test failure is shown to exist
on the task base too. Every feature document in `docs/specs/` gives the same gate result with the binary
built from the task base and the repaired one. An independent maintenance review covers the exact commit.

Not covered: a clean acceptance row that names a review whose own row is `+dirty`.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Go 1.27.4, golangci-lint 2.15.0.

- `go test -count=1 -run TestDirtyAcceptance ./internal/gate` on the task base source failed with
  `gate planned: result "pass", failing []; want ["accepted"]`. With the repair it passes, also ten times
  in a row.
- `+dirty` was added temporarily to the acceptance row of `docs/specs/retro-report-quality.md`, which
  passes the `planned` and `in-progress` gates. The task-base binary still passed both. The repaired
  binary failed both with only `accepted`.
- All 72 documents in `docs/specs/` were gated for `planned`, `in-progress` and `complete` with both
  binaries. The 216 results and failing conditions match, except one `feature_tree_clean` entry caused by
  an uncommitted documentation edit made during the first sweep and since dropped. Re-running the
  task-base binary with that edit present gave the same result as the repaired one. No document has a
  `+dirty` acceptance row.
- `go vet ./...`, `golangci-lint config verify`, `golangci-lint run` and `go mod tidy -diff` are clean.
- `go test -count=1 -timeout 60m ./...` ran on the exact commit `f096ec9f93dabc6659e79aecc2014158eae3ef48`
  and on an export of the task base, both with `TMPDIR=/tmp/vhd393`. The short path keeps Unix sockets
  under the macOS length limit; under the default path `TestComposeRemovesAbandonedProject` and others fail
  on both. Ten packages pass on both, including `gate`, `next`, `doc` and `fresh`. `cmd/vh-adlc` and
  `internal/clean` fail on both with the same 13 names, listed below. Linux CI decides these two packages.

```text
TestCleanAndEnvIgnorePin
TestEnvPointsGoTestAtTheRoot
TestEnvShFailurePrintsNothing
TestGoldenCleanAndEnv
TestGoldenCleanAndEnv/clean-host-settings-invalid
TestGoldenCleanAndEnv/env-manifest-missing
TestSiblingsChanged
TestSiblingsEntries
TestSiblingsFlag
TestSiblingsHeldBeforeUnreadable
TestSiblingsKeep
TestSiblingsUnreadableFile
TestSiblingsUnremovable
```

## Reviews

### R-1

Target: `f096ec9f93dabc6659e79aecc2014158eae3ef48`
Model: gpt-6.2-sol (attested from the Codex session log)
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/dirty-acceptance.md:25-28,49-53
EVIDENCE: The record reports 38 failing tests on the repaired commit and 37 on the task base without supplying the corresponding execution outputs. Independent checks confirmed the regression fix, all 216 gate comparisons, and the socket-path failure on both revisions. The remaining full-suite failures are unverified. The dispatch explicitly excludes rerunning the full suite.
PROPOSAL: Supply the commit-bound full-suite outputs demonstrating equivalent baseline failures, or obtain a passing full-suite run on the exact reviewed commit. Keep maintenance completion pending until this check is verified.
```

Disposition of F-01: applied. The full suite was run on the exact commit and on the task base, and
Evidence lists the failing names.

### R-2

Target: `635fb5e5b2e65b5b967a47308425819dc34459b7`
Model: gpt-6.2-sol (attested from the Codex session log)
Isolation: procedural

```text
NO FINDINGS
```

## State

Locally complete. The required checks ran and R-2 returned no findings on the current source,
verification inputs and Definition.
