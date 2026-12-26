# Maintenance: refuse a plugin version another merge already took

## Definition

Outcome: the three parts of [#444](https://github.com/michielvha/vh-adlc/issues/444) the workstream orchestrator selected. The
lock script ignores test files. The lock job doesn't merge a plugin version that main already has. The package version check asks
for a version above main's, not just another one.

Preserved contract: a release that changes the binary still gets a signed, checksum-verified lock PR that merges itself after its CI. The
lock job's permissions, tokens, triggers and expected-head check stay as they are. No file under `plugins/` changes.

Limits: the check compares two commits when it runs. In the lock job a few seconds remain between the check and the merge. For any
other PR nothing runs it at merge time; whoever merges runs the documented command.

Task base: `e906a1aa4c89d58f726aee8ed3b100e3a9ca82b3`.

Affected paths:

- `scripts/release/check-plugin-version.sh`, new
- `scripts/release/lock-binary.sh`: the paths that count as a binary change
- `.github/workflows/lock.yml`: the merge step
- `tests/vh-adlc/plugin-version-check.test.ts`, new, and the two version checks in `tests/vh-adlc/check.test.ts`
- `cmd/vh-adlc/workflow_test.go`
- `docs/internal/releasing.md`
- this record

Verification inputs: the affected paths.

Proposed change: one script holds the version rule. The lock job calls it with a freshly fetched main right before `gh pr merge`,
and the package checks call it for `vh-adlc` and `github-app-registration`. A plugin counts as changed from the merge base, not from
main itself: otherwise a PR that never touched the plugin would fail as soon as main's version moved ahead of it.

Required checks:

- `bun test tests/vh-adlc/plugin-version-check.test.ts tests/vh-adlc/check.test.ts`
- `go test -run Workflow ./cmd/vh-adlc`
- `shellcheck scripts/release/*.sh`
- CI passes on the final head before merge

## Evidence

Observed on 2026-12-23 on the owner's Mac.

Tests that fail without the change:

- With today's rule in the script, the tests for a lower version and for a number main has passed fail. With a higher-version rule
  that measures the change from main, the test for a branch that is only behind main fails. With versions compared as text, 1.2.10
  against 1.2.9 fails.
- The lock test failed on the old `lock-binary.sh`, which went on to download the release.
- The workflow test failed on the old `lock.yml`.

With the change, 150 tests in the two files above, `product-version` and `pull-request-run` pass, as do the workflow tests, vet, golangci-lint
2.15.0 and shellcheck.

Replayed on the repository's history:

- The lock commit of 0.74.6, `de67f298`, against main as it was at `ca3c2b98`: refused, "its version 0.60.7 is not above 0.60.7".
- `lock-binary.sh v0.74.6` with 0.74.5 locked: the old script starts the download, the new one prints `skip: no binary change between
  v0.74.5 and v0.74.6`. For v0.74.5, with 0.74.1 locked, the new script still starts the download.
- The lock job may wait longer than the hour its checkout token lives. A fetch with an invalid token in the Git configuration failed
  against this public repository, and the same fetch with that header cleared succeeded.

`actionlint` 1.7.12 reports only that it doesn't know the runner label `ubuntu-26.04`, which this
change doesn't touch.

Not run: the lock workflow itself. It runs after a release, so its first real run is the next binary change.

## Reviews

Pending.

## State

Review pending.
