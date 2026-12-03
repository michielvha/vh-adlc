---
status: draft
status_description: "Independent spec review pending."
issue: null
goal: "A vh-adlc maintainer can rehearse a risky plugin upgrade and its supported recovery path in disposable native profiles before publishing."
covers:
  - docs/internal/releasing.md
  - docs/get-started/installation.md
  - docs/reference/compatibility.md
  - .github/workflows/ci.yml
  - .github/workflows/preview.yml
  - .github/workflows/release.yml
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
---

# Plan: Rehearse native upgrade and recovery

## Context

### Owner summary

Add a short rehearsal to the maintainer release guide for plugin discovery, bootstrap, version
detection and saved-state changes. A maintainer starts from the previous published package and
tries the candidate in disposable Codex and Claude profiles. The maintainer runs the changed
workflow and verifies the supported way back with representative state when the change affects it.
The result records the exact package sources, client versions and what was exercised.

This is a manual procedure. It uses the existing preview path when a binary prerelease is useful
and uses an exact plugin candidate for the native package trial. Acceptance covers writing and
rehearsing the guide in disposable profiles. It does not publish a preview or a release.

### Background

Users can lose access to a workflow after a native plugin upgrade even when the binary and unit tests
pass. In [issue #227], Codex compared itself to Claude's registry and falsely stopped work. The
[maintenance record] shows actual native upgrade tests found the distinction between the two hosts.
Main also acquired the original PR's plugin version while the fix waited for merge. The refreshed
candidate needed a distinct patch version before its native upgrade could be verified again.

The [release guide] describes binary prereleases. The [compatibility matrix] records individual
marketplace upgrades and recoveries. A maintainer could repeat past examples by hand. A short
procedure in the release guide gives the next maintainer one place to find the start versions,
profile boundary and recovery evidence to capture. There is no measured incident rate that warrants
a new runner or release gate. The [retro adoption plan] has its own deferred recovery trial.

## Scope

Add the procedure to the existing maintainer release guide. Limit it to changes that can affect
install or upgrade, or state the plugin must read after a version change. Keep the existing workflow
configuration, release permissions and compatibility claims as the sources for their respective behavior.

## Design

Resolve the exact previously published plugin commit and the candidate commit. Record the two
manifest versions and locked binary version. Use isolated native profile directories with synthetic
or disposable project data. Install the previous plugin with each affected native client, seed or
verify the state the change needs, then upgrade to the exact candidate and verify the installed
version and the affected operation. Preserve enough evidence to identify which installed package ran.

Choose the supported recovery from the feature's own contract. If downgrade is supported, reinstall
the prior plugin on the trial state and check the promised outcome. If an earlier package cannot read
the new state, rehearse the documented recovery, such as reinstalling the candidate with the saved
state preserved or restoring a fixture backup. Preserve the pre-upgrade and post-upgrade snapshots
so retries start from known state. Report each host and path as passed, failed or untested.

Link to the current branch preview instructions where a binary prerelease is needed. Distinguish a
trial using an exact local plugin catalog from verification of delivery through the GitHub marketplace.
Keep the rehearsal evidence with the applicable change. One failure stops that rehearsal and names
the failed step for a fresh retry. A missing client or unsupported recovery is recorded explicitly.

## Acceptance Criteria

- [ ] AC-01: The maintainer release guide gives a maintainer the inputs, isolated native procedure,
      observable checks and evidence needed to rehearse one risky upgrade and its supported recovery.
- [ ] AC-02: A disposable Codex CLI and Claude Code CLI rehearsal following the guide records an
      actual installation, upgrade and recovery for one selected plugin pair. It identifies exactly
      which local or hosted marketplace path was exercised and the state that survived recovery.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Read the rendered guide and follow its links against the checked-out workflow, catalogs and install instructions. Confirm a reader can identify exact versions, boundaries, pass and stop conditions, and can distinguish a local plugin catalog from the binary preview and published plugin path. |
| AC-02 | Rehearse the same published-base and candidate pair in fresh CLI profiles with a synthetic project and state. Capture exact source and client versions, native list or registry evidence, the operation on the candidate and the recovery outcome. Compare the representative state before and after the documented recovery. Include one deliberate recovery mismatch to show the procedure reports a failure. Record any path not run and keep the case's compatibility claim scoped to the exercised path. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Google SRE canarying] explains verifying a limited rollout before promotion.
- [Issue #227], [PR #263] and the [maintenance record] document the native regression and upgrade proof.
- The [release guide] and [compatibility matrix] establish the current preview and prior native trials.
- The [retro adoption plan] explicitly leaves its rollback and reinstall trial for later.

[Google SRE canarying]: https://sre.google/workbook/canarying-releases/
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[maintenance record]: ../internal/maintenance/codex-plugin-version.md
[release guide]: ../internal/releasing.md
[compatibility matrix]: ../reference/compatibility.md
[retro adoption plan]: ./retro-adoption.md#deferred
