---
status: draft
status_description: "Independent spec review pending."
issue: null
goal: "A vh-adlc maintainer can rehearse a risky plugin upgrade and its supported recovery path in disposable native profiles before publishing."
covers:
  - docs/internal/releasing.md
  - docs/get-started/installation.md
  - docs/user-guides/managing-plugins.md
  - docs/reference/compatibility.md
  - .github/workflows/ci.yml
  - .github/workflows/preview.yml
  - .github/workflows/release.yml
  - .github/workflows/lock.yml
  - scripts/release/lock-binary.sh
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - tests/vh-adlc/domain-terminology/run.ts
---

# Plan: Rehearse native upgrade and recovery

## Context

### Owner summary

Add a short rehearsal to the maintainer release guide for plugin discovery, version detection and
saved-state changes on Codex CLI and Claude Code CLI. Start from the previous published package
and upgrade to the exact candidate through the same disposable marketplace registration. Check
what each fresh session loads and whether the supported recovery preserves the representative state.

The trial runs in an isolated environment with disposable profiles and fixture state. The guide
records which plugin and locked binary ran. An isolated Git marketplace mirror proves a native
plugin upgrade, and the existing binary preview has its own check. The planned acceptance run
uses the recorded `0.44.2` and `0.44.3` Codex stale-warning case as its fixture.

### Background

In [issue #227], a Codex session running a checkout read Claude's registry and stopped before
writing its investigation. The same interruption stopped this spec until a maintainer refreshed
and merged [PR #263]. The [maintenance record] separately documents disposable native upgrade
trials on both CLIs and a version collision that required a new candidate. Recurrence, operator
time and the number of users who would hit the failure after marketplace upgrades are unknown.

The [release guide] describes binary prereleases. The [compatibility matrix] records individual
marketplace upgrades and recoveries. A maintainer could repeat past examples by hand. A short
procedure in the release guide gives the next maintainer one place to find the start versions,
profile boundary and recovery evidence to capture. There is no measured incident rate that warrants
a new runner or release gate. The [retro adoption plan] has its own deferred recovery trial.

## Scope

Add the procedure to the existing maintainer release guide for Codex CLI and Claude Code CLI plugin
upgrades and recovery. Report other clients as untested by this procedure. The guide uses the
normal lock-verified binary. Validating development or prerelease binaries through a temporary lock
or a preload is outside this feature. Existing workflow configuration and release permissions apply.

## Design

Resolve the exact published base and candidate commits and record the plugin versions. Use an
isolated execution environment for install, invocation, recovery and retry, with an explicit child
environment, separate home, caches and client profiles, and access confined to fixture repositories
and state. Keep maintainer credentials and personal repositories outside the boundary. If the fixture
needs inference or a remote, use a fixture service or narrowly scoped trial identity.

For unpublished plugin sources, register a disposable Git marketplace mirror at the exact base and
install through the native client. Check the enabled path and installed payload against the base,
create representative state through that release, and retain its snapshot. Advance the same mirror
to the candidate, then run the native marketplace and plugin update in the same profile. Record the
mirror revisions. In a fresh native session use the enabled plugin to run the affected workflow.
Verify its loaded path and payload against the candidate. When it calls the vh-adlc binary, record
the executable actually invoked and compare its version and SHA-256 with that package's lock.

Choose the supported recovery from the feature's contract. A documented downgrade exercises the prior
package on the trial state. When an older package cannot read the new state, exercise its documented
recovery instead. Verify in another fresh native session that the recovered operation reads or restores
the state the contract promises. Preserve failed attempts. Restart after an unexpected partial upgrade
from the original package, a fresh profile and the original fixture state. Use a separate negative run
to exercise the stop condition. For the planned version-detection case, the state is the enabled client
registration from `0.44.2` and a pinned disposable repository it has already inspected. The known
older Codex warning is an expected baseline observation during that recovery, not an upgrade failure.

Record each host and path as passed, failed or untested. Repeat the affected trial if the published
base, candidate catalog, verified package bytes, fixture or binary lock changes. A Git mirror trial
establishes native CLI behavior for that payload. Record the hosted marketplace as a separate path.
If the change affects the binary and a preview is authorized, check the exact preview artifact
separately. A plugin using the old lock still runs the old binary. Leave native evidence for a new
binary unverified until the candidate locks that artifact in the supported delivery path and the
trial observes its version and digest.

## Acceptance Criteria

- [ ] AC-01: The maintainer release guide gives a maintainer the inputs, isolated native procedure,
      executable and state checks, and retry conditions needed to rehearse one risky upgrade and
      its supported recovery on Codex CLI and Claude Code CLI.
- [ ] AC-02: A disposable Codex CLI and Claude Code CLI rehearsal following the guide records an
      actual installation, upgrade and recovery for both clients using the selected plugin pair.
      It binds the loaded plugin and any invoked binary to the expected artifacts and shows that
      the recovered operation uses the representative state created before upgrade.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Read the rendered guide against the checked-out workflows, catalogs, bootstrap script and native commands. Confirm the procedure states which input changes require repeating the trial, an unexpected failure stops that attempt, and an observed old locked binary cannot pass as a new binary preview. Confirm the guide tells a maintainer what to record when an affected surface is unavailable. |
| AC-02 | Use published base `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30` and package candidate `32ee99e3113100a798e7a61e9fddaba492cd731f` from the version-detection case. In the isolated environment install the base through a Git mirror, capture the installed and enabled state, and run context through the installed operation on a pinned disposable repository with fixture host markers. In the same profile upgrade through the same mirror, start a new native session and confirm context resolves the expected installed script. Reinstall the prior package from its exact mirror state using native package management and run context in a new session on the same fixture repo. Compare the native registration, repo state, payload hashes and any invoked binary with the saved expectations. The candidate must omit Claude's registry fields in Codex and preserve Claude's version detection. Recovery must restore the prior installed behavior on the preserved fixture. In a separate negative attempt, provide the wrong installed package and verify the procedure stops at identity verification. A missing required client or unrun recovery leaves this criterion open. |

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
- The [native trial] shows native Git marketplace registration, upgrade and installed payload checks.
- The [retro adoption plan] explicitly leaves its rollback and reinstall trial for later.

[Google SRE canarying]: https://sre.google/workbook/canarying-releases/
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[maintenance record]: ../internal/maintenance/codex-plugin-version.md
[release guide]: ../internal/releasing.md
[compatibility matrix]: ../reference/compatibility.md
[native trial]: ../../tests/vh-adlc/domain-terminology/run.ts
[retro adoption plan]: ./retro-adoption.md#deferred
