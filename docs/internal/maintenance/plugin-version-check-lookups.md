---
issue: https://github.com/michielvha/vh-adlc/issues/444
---

# Maintenance: plugin version check, failed lookups and every manifest

## Definition

Outcome: `check-plugin-version.sh` fails when a Git lookup fails, and refuses a plugin whose manifests hold different versions. This
answers the four findings in the [review of #470](plugin-version-race-444.md#r-1), which merged without the fixes.

Preserved contract: a plugin change needs a version above main's, and a branch that is only behind main passes. The lock workflow
and its permissions stay as they are. No file under `plugins/` changes.

Task base: `48a28579e28b088987b1f2a5d5772dfb3e44696f`.

Affected paths:

- `scripts/release/check-plugin-version.sh`
- `scripts/release/lock-binary.sh`
- `tests/vh-adlc/plugin-version-check.test.ts`
- `docs/internal/releasing.md`
- `docs/internal/maintenance/plugin-version-race-444.md`: the review of #470 and a corrected check of the cleared checkout token
- this record

Proposed change:

- F-01: a Git command that fails ends the check. A new plugin passes only with a readable version of its own.
- F-02: `plugin.json` and `.antigravity-plugin/plugin.json`, where they exist, must hold the same version as
  `.claude-plugin/plugin.json`. The check follows the files, not a list of plugin names.
- F-03: a version with a leading zero is refused, and the release guide states the rule.
- F-04: the lock script leaves out only `*_test.go` and `internal/testrepo/`. A change to another `testdata/` counts, because a program
  could embed it.

Required checks: the new tests fail on main's scripts and pass with the change; shellcheck passes; CI passes on the exact head.

## Evidence

Observed on 2027-01-02 on macOS, with Bun 1.5.0.

- Ten of the 20 tests in `plugin-version-check.test.ts` failed on main's scripts, and all 20 pass with the change. They also pass with
  only the system's own command-line tools plus `jq` and Bun on `PATH`.
- With `.antigravity-plugin/plugin.json` taken out of the script's list, its test fails.
- `check.test.ts`, `product-version.test.ts` and `pull-request-run.test.ts`, the workflow tests in `cmd/vh-adlc` and shellcheck pass.
- On real commits: the lock for 0.74.6 against main at that moment is still refused, and the last eight merges that changed
  `plugins/vh-adlc` pass.

Not run: the lock workflow with this change. It runs after a release.

## Reviews

Pending.

## State

Waiting for CI and the independent review.
