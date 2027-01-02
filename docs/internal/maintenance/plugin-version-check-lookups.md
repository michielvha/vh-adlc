---
issue: https://github.com/michielvha/vh-adlc/issues/444
---

# Maintenance: plugin version check, failed lookups and every manifest

## Definition

Outcome: `check-plugin-version.sh` fails when a Git lookup fails, and refuses a plugin whose manifests hold different versions. This
answers the four findings in the [review of #470](plugin-version-race-444.md#r-1), which merged without the fixes.
`has-product-changes.sh` no longer counts a new version in `.antigravity-plugin/plugin.json` as a product change, so a binary lock causes
no release of its own. v0.77.1 held only the lock commit for 0.77.0.

Preserved contract: a plugin change needs a version above main's, and a branch that is only behind main passes. The lock workflow
and its permissions stay as they are. No file under `plugins/` changes.

Task base: `48a28579e28b088987b1f2a5d5772dfb3e44696f`.

Affected paths:

- `scripts/release/check-plugin-version.sh`
- `scripts/release/lock-binary.sh`
- `scripts/release/has-product-changes.sh`
- `tests/vh-adlc/plugin-version-check.test.ts`
- `tests/vh-adlc/product-version.test.ts`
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
- `has-product-changes.sh` takes its manifests from one list with all three. Any other change in a manifest still counts.

Required checks: the new tests fail on main's scripts and pass with the change; shellcheck passes; CI passes on the exact head.

## Evidence

Observed on 2027-01-02 on macOS, with Bun 1.5.0.

- At `75cb7cf0`, ten of the 20 tests in `plugin-version-check.test.ts` failed on main's scripts. After the review, four new or extended tests
  failed on the scripts of `75cb7cf0`: a failing `git rev-parse`, a base with only one of the other two manifests (two tests), and a
  lock commit as a product change. All 32 tests in that file, `product-version.test.ts` and `pull-request-run.test.ts` pass now.
- The first two files also pass with only the system's own command-line tools plus `jq` and Bun on `PATH`.
- With `.antigravity-plugin/plugin.json` taken out of the script's list, its test fails.
- `check.test.ts`, the workflow tests in `cmd/vh-adlc` and shellcheck pass.
- On real commits: the lock for 0.74.6 against main at that moment is still refused, and the last eight merges that changed
  `plugins/vh-adlc` pass. For `9b16c967`, the lock commit for 0.77.0, main's `has-product-changes.sh` prints `true` and the new one `false`.

Not run: the lock workflow with this change. It runs after a release.

## Reviews

### R-1

Target: `75cb7cf0fb128d29d043ca14bda7e374c7c54c79`.
Model: `gpt-6.2-sol`, self-reported. The workstream orchestrator ran it through the Copilot CLI and reports 20 commands and an
unchanged clone.
Isolation: procedural.

````text
MODEL: gpt-6.2-sol

FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:14`; `tests/vh-adlc/plugin-version-check.test.ts:130–139`  
EVIDENCE: In a scratch repository, `git rev-parse --show-toplevel` printed an error, returned 42, and wrote nothing to stdout. Bash accepted `cd ""`, and the version check exited 0 in both working-tree and explicit-head modes. The test matrix does not inject a `rev-parse` failure.  
PROPOSAL: Resolve the repository root in a standalone assignment before calling `cd`. Add a regression test for this failure in both modes.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:54–59`  
EVIDENCE: With only `plugin.json` at `2.0.0` on the base, a candidate setting all three manifests to `1.0.0` passed in both modes. The script treats the missing Claude manifest as proof that the plugin is new, so it never compares against the already-published version.  
PROPOSAL: Treat a plugin as new only when none of the supported manifest paths exists on the base. Compare against the existing version, or refuse an inconsistent base explicitly.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:25–30,46–51`  
EVIDENCE: With Claude and portable at `1.0.0`, the Antigravity manifest passed in both modes with a decoded version ending in a newline or NUL. It also passed as two JSON documents, one with `1.0.0` and one with an empty version. The shell sees `1.0.0` after capturing raw output, so malformed or unequal manifests pass.  
PROPOSAL: Have `jq` require exactly one JSON object and validate its decoded version string before emitting it to Bash. Cover the malformed inputs in the focused suite.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:32,35–46`  
EVIDENCE: A committed dangling Antigravity manifest symlink passed in working-tree mode because `-e` treated it as absent. A symlink to the valid portable manifest also passed because `cat` followed it. Explicit-head mode rejected both at the same checked-out commit because `git show` returned the link text.  
PROPOSAL: Apply the same manifest file-type rule in both modes. Reject symlinks explicitly rather than skipping or following them in the working tree.

## CHECKS RUN

| Command | Observed result |
|---|---|
| `git rev-parse HEAD refs/review/main`; `git merge-base refs/review/main HEAD`; `git status --porcelain=v1 --branch` | Exact requested head and recorded task base; checkout clean and detached before and after review. |
| `git diff refs/review/main...HEAD`; `git diff --quiet refs/review/main...HEAD -- plugins .github`; `git diff --check refs/review/main...HEAD` | Six declared paths changed; no plugin or workflow changes. Diff check flagged trailing spaces in the archived prior-review quotation. |
| `gtimeout 300 bun test tests/vh-adlc/plugin-version-check.test.ts` | 20 passed at the reviewed commit. The same test file against the base scripts in scratch returned 10 passed and 10 failed; two failures were diagnostic wording only. |
| `gtimeout 300 shellcheck scripts/release/*.sh` | Exit 0. |
| `bash scripts/release/check-plugin-version.sh plugins/vh-adlc ca3c2b98 de67f298` | Exit 1: `0.60.7` was already taken. |
| Scratch repositories: `bash scripts/release/check-plugin-version.sh plugins/demo main [HEAD]` | Reproduced all four findings. Injected `merge-base`, `diff`, `ls-files`, `ls-tree`, `show`, and `jq` failures returned nonzero in the modes that invoked them. Malformed JSON also returned nonzero. |
| `git grep` for `internal/testrepo` imports and `go list -deps ./cmd/vh-adlc` for all four release targets with `CGO_ENABLED=0` | Every direct import was in a Go test file; the helper was absent from all four production dependency graphs. |
| Scratch repository: `bash scripts/release/lock-binary.sh v1.0.1` with a stub `gh` | A change confined to `internal/testrepo/` exited 0 with the expected skip and did not invoke `gh`. |

The live release-triggered lock workflow was not exercised. No other test files were run.
````

After R-1:

- F-01: fixed. The repository root is an assignment of its own, and the test makes `rev-parse`,
  `merge-base`, `diff`, `ls-tree` and `show` fail in both modes. R-1 checked `ls-files` by hand.
- F-02: fixed. A plugin is new only when the base has none of the three manifests. Otherwise the first one found gives the version to beat.
- F-03 and F-04: declined by the orchestrator. Such manifests don't come about by accident here, and a review of the change sees them.

## State

The source and the Definition changed after R-1. The orchestrator decided against a second review round: it reads the diff and merges
when CI passes.
