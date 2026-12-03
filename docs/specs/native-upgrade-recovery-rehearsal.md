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
| 2026-12-03 | R-1 | spec | `db61c5377b51a487b25a931c6a216a3f40013d93` | gpt-6.2-sol | procedural | Blocking findings |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 55-70, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: Design requires disposable client profile directories and project data but leaves the child environment and filesystem access undefined. A run can satisfy that wording while passing the maintainer's Git or API credentials to candidate code. The installer also resolves its cache from HOME or XDG_CACHE_HOME independently of the client profile at plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-108. The repository's native trial supplies a separate home and an explicit environment at tests/vh-adlc/domain-terminology/run.ts:49-61.
PROPOSAL: Require a disposable execution boundary for install, invocation, recovery and retry, with an explicit child environment, separate home and caches, and no access to the maintainer's credentials or real repositories. Use a fixture service or narrowly scoped trial identity when the selected operation needs authentication.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope, Design lines 55-59 and 67-68, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The draft links to binary previews and records the plugin's locked version, but it never requires observing which binary executed the changed operation. Publishing a preview leaves a candidate's existing lock in place. The bootstrapper accepts a binary only when its digest and reported version match that lock, and its lock parser rejects prerelease version strings. Both criteria can therefore pass for a bootstrap-affecting change while the native workflow still runs the old binary. See docs/internal/releasing.md:43-55 and plugins/vh-adlc/scripts/ensure-vh-adlc.sh:52-54,81-115.
PROPOSAL: Specify how to rehearse each binary-affecting change and verify the actual executable's digest against the expected artifact. If a preview is a separate binary check, record that limit explicitly and require separate authorization for any new preview publication.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 55-59 and 67-68, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: An "exact local plugin catalog" could mean a directory registration. Codex CLI 0.172.0 selects only Git registrations for marketplace upgrades. The normal install commands register the GitHub repository without fixing its revision, and the proof asks for source versions and registry evidence without requiring that the same registration advance in the same profile. The repository already has a Git mirror example at tests/vh-adlc/domain-terminology/run.ts:80-133. [Codex CLI 0.172.0 upgrade source](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/core-plugins/src/marketplace_upgrade.rs#L203-L246)
PROPOSAL: Specify a disposable Git marketplace mirror for the unpublished candidate and use the native update commands against the same registration and profile. Verify the initial installed payload before advancing the mirror, then record the mirror revisions and the resulting installed payload for each host.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 55-65, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: AC-02's proof asks for a native list or registry and an operation on the candidate, but it does not bind that operation to the enabled installation. The maintenance record at docs/internal/maintenance/codex-plugin-version.md:34 explicitly distinguishes successful native package management from direct context invocation on a retained copy. An inventory result and a direct invocation can both pass while the client's next session still resolves different instructions.
PROPOSAL: In each profile, use a fresh native session after upgrade and recovery. Resolve the changed operation through the client's enabled plugin and match its loaded path and relevant bytes to the expected payload before checking its result.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 55-65, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The draft allows state to be seeded and asks for a before-and-after comparison at recovery. The acceptance run can therefore use a package pair with no meaningful state transition, or use state seeded in the candidate's format. It can also pass when recovery preserves the fixture files but leaves the recovered workflow unable to read them. The pinned conventions/testing.md section "Test against the real system" requires representative previous-release state for persistent-data changes.
PROPOSAL: Select one acceptance case with representative state created through the previous package. Name the expected observations after upgrade and after recovery, and require the recovered operation to read the state the contract promises to preserve or restore.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 61-70, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: "One failure stops that rehearsal" leaves two decisions open. A maintainer can restart from the post-upgrade snapshot after an unexpected partial upgrade and lose proof of the original transition. The deliberate recovery mismatch can also end the only run meant to furnish successful recovery evidence.
PROPOSAL: Preserve the failed attempt and restart an unexpected upgrade failure from a clean profile with the original package, source and fixture restored. Run the deliberate mismatch as a separate negative check, and state which expected failure starts a documented recovery exercise.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design lines 55-59 and 67-70, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The procedure records exact commits but gives no rule for deciding whether the evidence still applies when the release candidate or published base changes. The example in Context already shows this failure mode. Main adopted 0.44.2 while the PR was open, and the package needed a new version and another trial. See docs/internal/maintenance/codex-plugin-version.md:68-74 and tests/vh-adlc/check.test.ts:226-234.
PROPOSAL: Before relying on the result, compare the intended published base, candidate catalogs, relevant package bytes and binary lock with the recorded inputs. Repeat the affected trial when a release input changes, including when a version collision requires a new candidate.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Scope, Design lines 55-68, Test Plan AC-01 and AC-02
EVIDENCE: The covered paths omit the documented native update commands in docs/user-guides/managing-plugins.md:5-24, both plugin manifests, the binary lock, the bootstrap installer and the lock workflow and script. Those files determine steps and expected results that the guide will rely on. internal/fresh/fresh.go:165-192 matches changed paths against covers, so a change confined to one of these inputs leaves the review fresh.
PROPOSAL: Add the repository paths that define the native update, package identity, bootstrap and binary lock behavior used by the guide. Include the sources for any additional release procedure the final design relies on.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 55-57 and 69-70, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The summary names Codex and Claude profiles, Design says "each affected native client," and AC-02 exercises only the two CLIs. docs/get-started/installation.md:14-59 and 98-114 describes other native surfaces. The guide could reasonably be read as applying to any affected client even though its commands and proof cover two, and the proof does not explicitly say whether a missing required host leaves AC-02 open.
PROPOSAL: State which clients the guide covers and how maintainers should report other surfaces. Make a missing required client or an unexecuted recovery leave AC-02 open.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background and Sources
EVIDENCE: Context gives one interruption and says there is no measured incident rate, but leaves out whether the failure clears on its own and what users must do to resume. The cited issue describes an investigation that stopped before writing its document while using a checkout. It establishes a false stop, while the maintenance record supplies the separate native package trials. [Issue 227](https://github.com/michielvha/vh-adlc/issues/227)
PROPOSAL: Separate the reported interruption from the later native trials. State who had to intervene, what was needed to resume, and which details about duration or recurrence are unknown.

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
