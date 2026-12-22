---
status: in-progress
status_description: "Implement the accepted scratch fallback on top of the merged session-owned cleanup policy."
issue: https://github.com/michielvha/vh-adlc/issues/318
branch: fix/scratch-placement
goal: "Runs in a checkout directly under /tmp have a private scratch directory when the established placement rules fall back to /tmp."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/clean.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/clean-siblings.test.ts
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .github/workflows/sync-website-docs.yml
  - docs/specs/clean-sibling-leftovers.md
---

# Plan: Give direct /tmp checkouts a private scratch fallback

## Context

### Owner summary

When the project's temp root is unavailable and `TMPDIR` cannot be used, a checkout directly under `/tmp` has no path that satisfies the current scratch rule. This draft gives each such run a private scratch directory under `/tmp`. The usual scratch cleanup applies to that directory. The project temp root and eligible `TMPDIR` retain precedence, and cleanup ownership still follows #317.

A disposable patch passed the targeted contract suite and a macOS placement rehearsal. Independent advisory review is complete. The owner accepted the scratch guidance, its checks and the corresponding plugin and website delivery proof. Implementation follows #317.

### Background

The loop sends a run to `/tmp` when `TMPDIR` is unset or points into the checkout's parent, then forbids that parent. In a checkout directly under `/tmp`, those directions identify the same directory. The ambiguity matters when the run has to create a clone, review output or other scratch before it can continue. A normal `mktemp -d` allocation gives the run its own path without requiring a new configuration or cleanup mechanism. See the [loop's scratch paragraph](../../plugins/vh-adlc/references/loop.md#clean-up-when-the-sessions-work-is-done) and the [#281 operation rules](clean-sibling-leftovers.md#operation-rules).

The reproduced case also resolves `/tmp` and `/private/tmp` to the same directory on macOS. A textual path comparison would preserve the ambiguity when the checkout is reached through the alias.

## Scope

Replace the scratch paragraph in `plugins/vh-adlc/references/loop.md`. Align `plugins/vh-adlc/references/clean.md` and `docs/user-guides/workflows.md`, update `tests/vh-adlc/clean-siblings.test.ts`, and increment the patch component in both plugin manifests. The new placement rule supersedes the corresponding sentence in [completed #281](clean-sibling-leftovers.md#operation-rules). Its feature record remains historical.

The existing #317 policy governs ownership and retention. Use its revised guidance and assertions as the integration base for the shared files.

## Design

Use the project's temp root from `vh-adlc env` when available. Otherwise use `TMPDIR` when it resolves to an accessible, writable directory outside the checkout's parent. Fall back to `/tmp` when `TMPDIR` is unset, missing, unusable, or resolves to that parent or one of its descendants. Compare filesystem directory identities for the parent and each ancestor of the resolved candidate. Aliases and casing on a case-insensitive filesystem then compare by directory identity. A sibling that shares a textual prefix still qualifies. Check capacity on the selected filesystem before allocating scratch. An unavailable or insufficient selected filesystem blocks the run.

If the resolved fallback has the checkout parent’s directory identity, allocate one private directory with `mktemp -d /tmp/vh-adlc-run.XXXXXX` and keep that run's scratch inside it. Each run gets its own directory, including concurrent runs. If allocation fails, report the failure before writing scratch. Apply each item's existing cleanup and retention rules on success and failure. Remove the fallback directory only after its contents have been released under those rules. Keep and report the parent of a retained file or registered worktree. A dirty maintenance source worktree and its Git registration survive cleanup when normal worktree removal would refuse it. An explicit keep-for-retry request can retain the run's own directory, and the existing retry and closeout rules govern its later removal. A fresh run allocates a fresh directory. The maintenance report candidate worktree keeps its existing lifecycle. If a run is killed before cleanup, the fallback name alone does not make the directory eligible for broader cleanup. The existing project manifest, age and liveness rules still govern that path. The current vh-adlc repository manifest has no rule for this prefix.

An agent that upgrades can apply the new guidance on the next run. Existing retained directories continue under the instructions for the runs that own them. Reverting the guidance and matching check affects later runs only. It brings back the old ambiguity for a direct checkout under `/tmp`, which can be avoided by configuring a project temp root or setting an eligible external `TMPDIR`. Reverting the plugin and public wording together needs no scratch migration or additional removal.

## Acceptance Criteria

- [ ] AC-01: A run creates one private scratch directory when the fallback has the same directory identity as its checkout parent. A stale or unusable `TMPDIR` leads to a capacity check on the selected fallback filesystem. The loop gives precedence to the project temp root and eligible `TMPDIR`, and the cleanup reference and workflows guide agree with the loop.
- [ ] AC-02: Concurrent fallback directories are distinct. A failed allocation stops before writing, and normal run cleanup removes only that run's released scratch and preserves the checkout, other runs and any retained resources, including a dirty registered worktree.
- [ ] AC-03: Both plugin manifests advertise the same incremented version. Candidate marketplace installs expose the corrected guidance and a build from the website's normal docs input renders the direct-`/tmp` guidance.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Add the three contract assertions first and run `bun test tests/vh-adlc/clean-siblings.test.ts` before and after the guidance change. Check the placement using disposable direct and nested Git checkouts, unset, stale, unusable and inside-parent `TMPDIR`, aliases into and out of the parent, differently cased paths on a case-insensitive volume, and precedence of external and project temp paths. Check the capacity call against the selected filesystem. Run a candidate-plugin maintenance preview on a disposable checkout directly under `/tmp` with local inputs. Compare the operation’s observed writes at base and candidate. Check the historical #281 rule against the one superseding sentence in the loop. |
| AC-02 | Rehearse the guidance in disposable checkouts using the documented `mktemp -d` template. Confirm distinct private directories for two runs and file integrity for the checkout and the other run on success and injected failure. Simulate an allocation failure and confirm scratch writes are skipped. Exercise one explicit keep-for-retry case. Observe the same maintenance preview on success and on a controlled failure that leaves a dirty source worktree. Verify cleanup preserves its files and Git registration. Keep the host engine and session-owned cleanup assertions green. Run `go test -count=1 -run '^TestSiblingDirectory$' ./internal/clean` and `go test -count=1 -run '^TestBuiltinGlobsWithoutManifest$' ./internal/clean` to check the existing binary behavior. |
| AC-03 | Run `bun test tests/vh-adlc/check.test.ts` for manifest agreement and the version check. Install or update both marketplace profiles from the candidate in disposable homes. Build the website from the candidate's docs using its normal `VH_ADLC_DOCS_DIR` input and open the Host cleanup section. |

After merge, confirm that a clean installation of the published marketplace package loads the reviewed guidance. Check the deployed website for the same text and use the product revision in the deploy log to confirm its source contains that guidance. These are delivery checks.

## Tasks

- [ ] T1 `tests/vh-adlc/clean-siblings.test.ts` - Add the three scratch-placement contract assertions after #317 lands. Run the suite against the landed guidance, confirm the new assertions fail for the direct-checkout fallback, and confirm the inherited ownership checks still pass (AC-01, AC-02)
- [ ] T2 `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/references/clean.md`, `docs/user-guides/workflows.md` - Align scratch selection, capacity checks and cleanup with the accepted design. Rerun the contract suite and the targeted Go sibling checks. Rehearse direct and nested checkouts, path aliases, invalid temp paths, filesystem precedence, allocation refusal and two concurrent private directories (AC-01, AC-02)
- [ ] T3 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - Increment both plugin manifests from the landed version. Run the package checker, load candidate marketplace installs in both disposable profiles and verify the site build shows the direct-checkout guidance (AC-03)
- [ ] T4 `docs/specs/scratch-placement.md` - Record the representative maintenance preview at the prior package and candidate. Verify the candidate writes to its own directory, releases only its disposable scratch, and keeps the dirty registered worktree after an injected failure. Retain the operation evidence, passing contract checks and the delivery observations separately (AC-01, AC-02, AC-03)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-15 | R-1 | spec | `4629e64d377787af8e68691377557d5e86e4e829` | gpt-6.2-sol | procedural | Five should-fix findings, incorporated in this draft. |
| 2026-12-16 | R-1 | spec | `b0e69713537e32b4d61cde6e4a1488f5ec60ca06` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, AC-02 and its Test Plan row
EVIDENCE: `plugins/vh-adlc/references/maintenance.md:431-439` puts maintenance worktrees under the loop's scratch location and allows normal removal only for clean, owned worktrees. The draft preserves the report candidate's lifecycle and calls for removing the fallback directory on failure. If a failed run leaves a dirty source worktree inside that directory, recursive removal can discard uncommitted changes even when Git would refuse to remove the worktree. The proposed rehearsal can pass with ordinary scratch files alone.
PROPOSAL: Remove the fallback directory only after its contents have been released under their existing cleanup rules. Add a failure case with a dirty registered worktree and verify that both its files and its Git registration survive.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-03 and its Test Plan row
EVIDENCE: AC-03 requires the published plugin and deployed site, and its proof checks them after merge. The pinned feature standard requires a `met` verdict on the whole criterion, while `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:77-93,156-161` gates completion before the normal merge and reserves an in-progress merge for an owner request. A correct candidate therefore cannot satisfy AC-03 through the normal pre-merge review.
PROPOSAL: Keep candidate marketplace installation, manifest versions and the rendered site build in AC-03. Record the installed public package and live site checks as post-merge delivery proof tied to the published revisions.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 and AC-02 Test Plan rows
EVIDENCE: A standalone rehearsal can show that `mktemp -d` makes two private directories and that a test script can remove them. Both rows could pass without an operation using the revised guidance to choose a directory, put its actual scratch there and clean it up. The Bun assertions in `tests/vh-adlc/clean-siblings.test.ts:21-36` inspect prose and cannot close that gap.
PROPOSAL: Run one representative operation from a disposable checkout directly under `/tmp` using the candidate plugin. Record where the operation actually writes scratch before and after the change, then observe cleanup on success and a controlled failure.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design, AC-01 and its Test Plan row
EVIDENCE: The summary promises a fallback when `TMPDIR` cannot be used, but Design defines only unset and inside-parent values. The earlier capacity check passes raw `${TMPDIR:-/tmp}` to `capacity.sh` (`plugins/vh-adlc/references/loop.md:50-62`). In a disposable direct checkout, a missing `TMPDIR` path returned `capacity: blocked`, while `/tmp` returned `capacity: ok` under the same thresholds.
PROPOSAL: Define how to handle a set `TMPDIR` that cannot be resolved or used. If it should select `/tmp`, have the capacity check examine the selected location and include a stale `TMPDIR` in the rehearsal.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design and the AC-01 Test Plan row
EVIDENCE: Resolving symlinks and comparing complete path components can still miss a descendant on a case-insensitive macOS volume. In a disposable direct checkout, Python's `os.path.realpath` preserved `/PRIVATE/TMP` in the candidate path and a component comparison missed the parent, while `os.path.samefile` confirmed that the parent and `/tmp` were the same directory.
PROPOSAL: Require the comparison to use filesystem directory identity and test a differently cased path on a case-insensitive macOS volume.

## Sources

- [Issue #318](https://github.com/michielvha/vh-adlc/issues/318)
- [The completed #281 rule and AC-07](clean-sibling-leftovers.md#operation-rules)
- [Existing #317 ownership design](session-owned-cleanup.md#design)
- [Current loop guidance](../../plugins/vh-adlc/references/loop.md#clean-up-when-the-sessions-work-is-done) and [maintenance's delegation to it](../../plugins/vh-adlc/references/maintenance.md)
- [Product docs-sync sender](../../.github/workflows/sync-website-docs.yml) and [website build and deploy workflow](https://github.com/vhco-pro/vh-adlc-site/blob/cf4492ec8ba86cd7faa5d068cf4a5fa94cd64fb2/.github/workflows/docs-site.yml)
