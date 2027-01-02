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

The lock job may wait longer than the hour its checkout token lives. The pinned `actions/checkout` stores that token as
`http.https://github.com/.extraheader` in an included configuration file, the key the merge step clears. Against a local stub server,
Git sent a header stored in the local configuration or in an included file, and sent none once the key was cleared on the command
line. That check used an empty `HOME`, no global or system Git configuration and an empty `credential.helper`, because Git deletes a
stored login when a server rejects it.

`actionlint` 1.7.12 reports only that it doesn't know the runner label `ubuntu-26.04`, which this
change doesn't touch.

Not run: the lock workflow itself. It runs after a release, so its first real run is the next binary change.

## Reviews

### R-1

Target: `6b97de5467d3768b14de0daf60e60a3faa84b6dd`.
Model: `gpt-6.2-sol`, self-reported. The workstream orchestrator ran it through the Copilot CLI and reports 28 commands and an
unchanged clone.
Isolation: procedural.

````text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `scripts/release/check-plugin-version.sh:21–22`  
EVIDENCE: When `git ls-tree` failed with exit 42 and no stdout, the guard exited 0. The condition treats a failed lookup as proof that the plugin is new. A changed plugin with no manifest on either ref also passed. The lock workflow checks the exit status, so it would proceed to merge after this failure.  
PROPOSAL: Check the Git command’s status separately from its output. When the base manifest is absent, require a valid head manifest before accepting the plugin as new.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:13,30–34`; `docs/internal/releasing.md:50–58`  
EVIDENCE: The standalone guard accepted a change from `0.9.0` to Claude `0.10.0` with portable `0.8.0`. Package CI separately checks that the `vh-adlc` manifests agree, but the documented manual check and the merge-time guard read only the Claude manifest.  
PROPOSAL: For `vh-adlc`, require both manifests to exist and agree at the base and head. Keep Claude-only checking for `github-app-registration`.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/check-plugin-version.sh:24–34`; `docs/internal/releasing.md:50–53`  
EVIDENCE: The guard accepted `0.1.0` as higher than `0.01.0`, although the numeric components are equal. It correctly accepted `0.10.0` over `0.9.0` and refused `0.10.0-rc.1`, but the release guide does not state that only stable three-part versions are accepted.  
PROPOSAL: Require canonical numeric components with no leading zeroes, and document the stable-only rule.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: `scripts/release/lock-binary.sh:29–32`; `docs/internal/releasing.md:60–64`  
EVIDENCE: A temporary Go program embedded `cmd/demo/testdata/payload`. Changing only that file changed the program’s output to `second`, but the lock script exited 0 with `skip: no binary change`. No production build currently uses that directory pattern in this checkout; the only embed under `cmd/` or `internal/` is in the test helper.  
PROPOSAL: Limit exclusions to known test-only fixture paths, or derive them from production build inputs. Document the narrower rule.

## CHECKS RUN

| Command | Observed result |
|---|---|
| `git rev-parse HEAD refs/review/main`; `git diff --check refs/review/main HEAD`; `git status --short --branch` | Exact requested commit and base; clean detached checkout before and after review. |
| `gtimeout 300 bun test tests/vh-adlc/plugin-version-check.test.ts` | 9 passed. |
| `gtimeout 300 bun test tests/vh-adlc/check.test.ts` | 132 passed in a disposable local clone at the exact commit, using the pinned docs cache. |
| `gtimeout 300 go test -count=1 -run Workflow ./cmd/vh-adlc` | Passed offline. |
| `gtimeout 300 shellcheck scripts/release/*.sh` | Exit 0. |
| `bash scripts/release/check-plugin-version.sh plugins/vh-adlc ca3c2b98 de67f298` | Exit 1: the historical lock proposed `0.60.7`, which main already had. |
| Temporary Git repositories: `bash scripts/release/check-plugin-version.sh …` | A behind, untouched branch passed. A version revert and a behind branch that changed the plugin failed. An invalid base ref and a missing or malformed head manifest for an existing plugin failed. The unexpected passes are recorded above. |
| Local remote and stub `gh`: `bash -e -c` with the exact merge step from `lock.yml` | Fresh main was fetched. An untaken version reached `gh pr merge` with the exact `--match-head-commit`; a taken version and a fetch failure exited nonzero without invoking `gh`. |
| Temporary Go repository: `go run ./cmd/demo`; `bash scripts/release/lock-binary.sh v1.0.1` | The program read the changed embedded asset; the lock script skipped it. |

No GitHub contact or credentials were used. Live App-token behavior and the actual GitHub PR state after refusal were not checked.
````

## State

Merged as `b40265c2` at the reviewed head, before the findings of R-1 were answered.
[Plugin version check: failed lookups and every manifest](plugin-version-check-lookups.md) answers them.
