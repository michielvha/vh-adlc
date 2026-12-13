# Report malformed freshness settings before the first review

## Definition

Outcome: `vh-adlc fresh`, `vh-adlc gate complete`, and `vh-adlc next` each report one
`fresh-settings-invalid` finding for a malformed declaration at the feature branch HEAD
before its first implementation review. This covers the remaining case in
[issue #312](https://github.com/michielvha/vh-adlc/issues/312).

Preserved contract: findings give the declaration path and the offending commit. The warning
leaves command exit codes, results, freshness conclusions, and version-only comparisons intact.

Task base: `e8a2b209e43e7da3d877f152c31f47a23ceea18b`.

Affected paths: `internal/fresh/fresh.go`, `cmd/vh-adlc/fresh_version_test.go`, and this record.

Verification inputs: `go.mod`, `go.sum`, the CLI test harness, the pinned feature-document
fixture under `internal/testrepo`, and tests in `internal/fresh`, `internal/gate`, and `internal/next`.

Proposed change: check the HEAD declaration through the existing per-commit cache after computing
the review states. If a review comparison already read that declaration, the cached result
prevents a duplicate finding. Exercise all three commands with open tasks and a valid declaration
on the default branch.

Required checks: observe the new CLI regression fail on the task base and pass with the fix, run
the existing version-only CLI test and the freshness, gate and next package suites, and vet the
four affected or directly dependent packages. Rerun the disposable CLI matrix for malformed and
valid declarations to guard against duplicate findings and changes to version-only behavior.

## Evidence

- Before the fix, `go test -count=1 -v ./cmd/vh-adlc -run '^TestFreshInvalidDeclarationBeforeImplementationReview$'`
  failed because all three commands returned zero findings for the malformed feature-branch HEAD.
  Exit codes, results, and JSON data matched the valid baseline.
- With the fix, `go test -count=1 -v ./cmd/vh-adlc -run '^(TestFreshInvalidDeclarationBeforeImplementationReview|TestFreshVersionOnly)$'`
  passed. The commands reported identical findings and kept the baseline exit codes, results, and data.
- `go test -count=1 ./internal/fresh ./internal/gate ./internal/next`,
  `go vet ./cmd/vh-adlc ./internal/fresh ./internal/gate ./internal/next`, and `git diff --check` passed.
- The disposable `TestIssue312IndependentBinaryProbe` matrix passed all 14 cases with the fix.
  It checked six malformed declarations with open and checked tasks, a valid version-only control,
  and the pre-review branch case. Each malformed case produced one matching warning per command.
  The existing valid exemption and each gate and next result passed their assertions.

## Reviews

Independent review at `5b8cb917621a2ea00e56764d0a1b9040dcca5297`, 2026-12-13.
The reviewer independently ran the red and green CLI regressions, affected package tests, vet,
and the 14-case matrix against an exact candidate archive.

```text
MODEL: unknown

NO FINDINGS
```

## State

Local implementation, verification, and independent review are complete.
