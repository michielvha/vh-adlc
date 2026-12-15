---
status: draft
status_description: "Drafted locally. Awaiting independent spec review and owner acceptance."
issue: https://github.com/michielvha/vh-adlc/issues/318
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

A disposable patch passed the targeted contract suite and a macOS placement rehearsal. The formal feature still needs independent spec review and owner acceptance. Acceptance covers the scratch guidance, its checks and the corresponding plugin and website delivery proof.

### Background

The loop sends a run to `/tmp` when `TMPDIR` is unset or points into the checkout's parent, then forbids that parent. In a checkout directly under `/tmp`, those directions identify the same directory. The ambiguity matters when the run has to create a clone, review output or other scratch before it can continue. A normal `mktemp -d` allocation gives the run its own path without requiring a new configuration or cleanup mechanism. See the [loop's scratch paragraph](../../plugins/vh-adlc/references/loop.md#clean-up-when-the-sessions-work-is-done) and the [#281 operation rules](clean-sibling-leftovers.md#operation-rules).

The reproduced case also resolves `/tmp` and `/private/tmp` to the same directory on macOS. A textual path comparison would preserve the ambiguity when the checkout is reached through the alias.

## Scope

Replace the scratch paragraph in `plugins/vh-adlc/references/loop.md`. Align `plugins/vh-adlc/references/clean.md` and `docs/user-guides/workflows.md`, update `tests/vh-adlc/clean-siblings.test.ts`, and increment the patch component in both plugin manifests. The new placement rule supersedes the corresponding sentence in [completed #281](clean-sibling-leftovers.md#operation-rules). Its feature record remains historical.

The existing #317 policy governs ownership and retention. Use its revised guidance and assertions as the integration base for the shared files.

## Design

Use the project's temp root from `vh-adlc env` when available. Resolve symlinks before comparing filesystem locations. Otherwise use `TMPDIR` when set and its resolved directory is outside the checkout's resolved parent. Fall back to `/tmp` when `TMPDIR` is unset or resolves to that parent or one of its descendants. Use complete paths for ancestry comparisons so a sibling name that shares the parent's textual prefix still qualifies.

If the resolved fallback is the checkout's parent, allocate one private directory with `mktemp -d /tmp/vh-adlc-run.XXXXXX` and keep that run's scratch inside it. Each run gets its own directory, including concurrent runs. If allocation fails, report the failure before writing scratch. Apply the existing run cleanup on success and failure. An explicit keep-for-retry request can retain the run's own directory, and the existing retry and closeout rules govern its later removal. A fresh run allocates a fresh directory. The maintenance report candidate worktree keeps its existing lifecycle. If a run is killed before cleanup, the fallback name alone does not make the directory eligible for broader cleanup. The existing project manifest, age and liveness rules still govern that path. The current vh-adlc repository manifest has no rule for this prefix.

An agent that upgrades can apply the new guidance on the next run. Existing retained directories continue under the instructions for the runs that own them. Reverting the guidance and matching check affects later runs only. It brings back the old ambiguity for a direct checkout under `/tmp`, which can be avoided by configuring a project temp root or setting an eligible external `TMPDIR`. Reverting the plugin and public wording together needs no scratch migration or additional removal.

## Acceptance Criteria

- [ ] AC-01: A run creates one private scratch directory when its resolved fallback is its checkout's parent. The loop gives precedence to the project temp root and eligible `TMPDIR`, and the cleanup reference and workflows guide agree with the loop.
- [ ] AC-02: Concurrent fallback directories are distinct. A failed allocation stops before writing, and normal run cleanup removes only that run's directory and preserves the checkout, other runs and resources retained for open work.
- [ ] AC-03: Both plugin manifests advertise the same incremented version. A build from the website's normal docs input renders the direct-`/tmp` guidance, and the published plugin and website carry that guidance once the changes are released.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Add the three contract assertions first and run `bun test tests/vh-adlc/clean-siblings.test.ts` before and after the guidance change. Check the placement using disposable direct and nested Git checkouts, unset and inside-parent `TMPDIR`, an alias into and out of the parent, and precedence of external and project temp paths. Check the historical #281 rule against the one superseding sentence in the loop. |
| AC-02 | Rehearse the guidance in disposable checkouts using the documented `mktemp -d` template. Confirm distinct private directories for two runs and file integrity for the checkout and the other run on success and injected failure. Simulate an allocation failure and confirm scratch writes are skipped. Exercise one explicit keep-for-retry case and verify the host engine and session-owned cleanup assertions stay green. Run `go test -count=1 -run '^TestSiblingDirectory$' ./internal/clean` and `go test -count=1 -run '^TestBuiltinGlobsWithoutManifest$' ./internal/clean` to check the existing binary behavior. |
| AC-03 | Run `bun test tests/vh-adlc/check.test.ts` for manifest agreement and the version check. Install or update both marketplace profiles from the candidate in disposable homes. Build the website from the candidate's docs using its normal `VH_ADLC_DOCS_DIR` input and open the Host cleanup section. After merge, check the installed marketplace package and deployed website for the same guidance, and use the product revision in the deploy log to verify the site built from a revision that contains the reviewed guidance. |

## Tasks

None yet. Write the task list once the feature is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Issue #318](https://github.com/michielvha/vh-adlc/issues/318)
- [The completed #281 rule and AC-07](clean-sibling-leftovers.md#operation-rules)
- [Existing #317 ownership design](session-owned-cleanup.md#design)
- [Current loop guidance](../../plugins/vh-adlc/references/loop.md#clean-up-when-the-sessions-work-is-done) and [maintenance's delegation to it](../../plugins/vh-adlc/references/maintenance.md)
- [Product docs-sync sender](../../.github/workflows/sync-website-docs.yml) and [website build and deploy workflow](https://github.com/vhco-pro/vh-adlc-site/blob/cf4492ec8ba86cd7faa5d068cf4a5fa94cd64fb2/.github/workflows/docs-site.yml)
