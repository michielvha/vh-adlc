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
  - .goreleaser.yml
  - scripts/release/lock-binary.sh
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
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
records which plugin and locked binary ran. An isolated Git marketplace mirror exercises a native
plugin upgrade. The planned acceptance run uses the recorded `0.44.2` and `0.44.3` stale-warning
case and the documented recovery of starting a fresh session on the installed version.

### Background

In [issue #227], a Codex session running a checkout read Claude's registry and stopped before
writing its investigation. Resolving the false stop required a maintainer to refresh and merge
[PR #263]. The [maintenance record] separately documents disposable native upgrade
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
needs inference or a remote, use a fixture service or narrowly scoped trial identity. Use the clean
Linux runtime and restricted mounts in the [native trial] as the reference setup. Before each trial
environment runs candidate code, check that it cannot read a synthetic host file outside the mounted
inputs or an inherited environment marker. Use the same preflight for a fresh recovery or retry host.

For unpublished plugin sources, register a disposable Git marketplace mirror at the exact base and
install through the native client. Check the enabled path and installed payload against the base,
create representative state through that release, and retain its snapshot. Advance the same mirror
to the candidate, then run the native marketplace and plugin update in the same profile. Record the
mirror revisions. In a fresh native session use the enabled plugin to run the affected workflow.
Verify its loaded path and payload against the candidate. When it calls the vh-adlc binary, record
the executable actually invoked and compare its version and SHA-256 with that package's lock.

Choose the supported recovery from the feature's contract. A documented downgrade exercises the prior
package on the trial state. For the version-detection fixture, recovery follows the documented [stale
session procedure] and starts a fresh session on the installed candidate. Reuse the pre-upgrade
fixture state and record whether it was preserved in place or restored. Store the failed attempt and
restart after an unexpected partial upgrade from the original package, a fresh profile and the original
fixture state. Use a separate negative run to exercise the stop condition.

In the version-detection fixture, run the base's installed `vh-adlc-resume` in a matching-version
Claude session against a disposable repo with a lint-valid draft spec. Use a distinctive goal in
that spec and snapshot its blob. The recovered operation must read that same goal from the same
blob. In Codex, hold an applicable, different-version Claude fixture registry entry fixed across
the trial. The old Codex path reports the false stale warning. A fresh Codex session on the
candidate omits both the warning and `installed` and reaches the fixture. In Claude, check a
retained old session sees the real native upgrade's new version and reports the restart warning.
Those flagged sessions stop before writes under the existing rules. A fresh Claude session on the
candidate reports matching versions and reaches the fixture. Capture the lock-verified executable
actually invoked by `vh-adlc-resume` and its version and digest. A separate `context` check can
confirm the registry fields.

Record each client's version, platform and architecture, and each path as passed, failed or untested.
Repeat the affected trial if the published base, candidate catalog, verified package bytes, fixture,
binary lock, client version or target platform changes. A Git mirror trial establishes native CLI
behavior for that payload. Record the hosted marketplace as a separate path. If an already authorized
binary preview exists, record its tag, source commit and verified digest in a separate check. This
guide does not request preview publication. A plugin using the old lock still runs the old binary.
Leave native evidence for a new binary unverified until a candidate locks that artifact and the trial
observes its version and digest.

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
| AC-01 | Read the rendered guide against the checked-out workflows, catalogs, bootstrap script, stale-session procedure and native commands. Confirm it names the isolation preflight, exact identity and state checks, retry conditions and boundaries of the preview and hosted marketplace claims. Confirm an observed old locked binary cannot pass as a new binary preview. |
| AC-02 | Use published base `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30` and package candidate `32ee99e3113100a798e7a61e9fddaba492cd731f`. Verify file and environment canaries are inaccessible. Exercise the version-detection fixture in Design through the same Git mirror registration on each native CLI, checking the enabled payload, loaded path, exact client and platform, and invoked binary. Capture the old Codex and retained Claude warnings and verify that the fixture remains unchanged. Restart into the installed candidate, verify each CLI reaches the fixture, and compare the reported distinctive goal and blob with the base's snapshot. Report whether state was retained or restored. In a separate negative attempt, provide the wrong installed package and verify the procedure stops at identity verification. An unrun isolation check, required client or recovery leaves this criterion open. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-03 | R-1 | spec | `db61c5377b51a487b25a931c6a216a3f40013d93` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-2 | spec | `4830fdd912f37548f3cb20e7d4e8cd9aee4aec59` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-3 | spec | `2e6886168672e14970a6a2834c18b327ea40a58e` | gpt-6.2-sol | procedural | Blocking findings |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 78-85, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02, Sources
EVIDENCE: The revision requires recovery to follow the selected feature's contract, but AC-02 specifically requires reinstalling `0.44.2`. The version-detection case documents restarting into the installed release after a confirmed mismatch. The native trial at `docs/internal/maintenance/codex-plugin-version.md:68-74` records an upgrade and retained-copy checks. Neither it nor `docs/user-guides/managing-plugins.md:32-51` establishes a supported downgrade to `0.44.2` on either client. A guide that follows the documented recovery would fail AC-02.
PROPOSAL: Make AC-02 exercise the documented recovery for the selected case, or select a case with a supported downgrade on both clients. If an exact-version mirror rollback is part of the fixture, document its commands and limit the result to that mirror.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design lines 70-85, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: The revised fixture specifies host markers but leaves the applicable Claude registry entry and its version unspecified. At the pinned base, a missing entry produces `stale: false` without `installed`, and an entry matching `0.44.2` produces no warning. A missing record can therefore make the Codex check pass on the broken code, and a matching record cannot exercise Claude's warning path. The row also ends the behavior check at `context` output, while the reported interruption occurred when the installed workflow acted on that output. [`0.44.2` version check](https://github.com/michielvha/vh-adlc/blob/bf24856634d17fa1d7ed4ec246b790f7ed4dbb30/plugins/vh-adlc/scripts/loop/plugin-version.ts#L42-L56), [Issue #227](https://github.com/michielvha/vh-adlc/issues/227)
PROPOSAL: Keep an applicable, different-version Claude record fixed across the Codex baseline, upgrade and recovery, and require the expected old and new results. Specify Claude's matching and mismatched observations, then check whether the installed workflow proceeds or stops as expected on the disposable project.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 70-85, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revised Design names the enabled registration and an already inspected Git repository as representative state. Native reinstall can recreate the registration, and running `context` again against the same pinned checkout can return the same result even if the recovery discarded everything the base session created. The comparisons in AC-02 do not identify a pre-upgrade value that the recovered operation must consume.
PROPOSAL: Name a fixture setting or state value established through the base release and require a recovered operation whose output depends on that value. Record whether recovery preserved it in place or restored it from the saved snapshot.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 74-76 and 87-93, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revised acceptance run can pass without exercising the guide's executable identity check. `context` calls `pluginStatus`, which may hash a PATH entry and report the lock's version but does not execute that entry. Both pinned packages also have byte-identical locks. The focused plugin-version suite passed in a scratch copy and explicitly checks that a matching PATH executable is not run. See `plugins/vh-adlc/scripts/loop/procedure.ts:16-28`, `plugins/vh-adlc/scripts/loop/plugin-version.ts:11-27` and `tests/vh-adlc/loop/plugin-version.test.ts:87-93`.
PROPOSAL: Exercise one installed operation that invokes the lock-verified binary and capture the process path, version and digest for that invocation. Keep the `context` result as evidence of plugin version detection.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design lines 87-93, Test Plan AC-01
EVIDENCE: The new preview paragraph leaves it open whether the rehearsal consumes an existing preview or asks the maintainer to publish one. For a preview with binary changes, the release completion can also start the lock workflow. That workflow checks out `main`, passes the release tag to a script with no prerelease exclusion, and can push a lock branch and open a PR with the release App. The lock checker requires a stable version string. See `.github/workflows/release.yml:3-14`, `.github/workflows/lock.yml:5-18,33-58`, `scripts/release/lock-binary.sh:20-29,40-54` and `tests/vh-adlc/check.test.ts:438-452`.
PROPOSAL: Define the rehearsal check against an already authorized preview artifact and bind it to its tag, source commit and verified digest. If the owner wants the guide to request publication, describe the lock workflow side effects and the authorization that covers them.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 64-74 and 81-82, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02, Sources
EVIDENCE: The revised Design requires a filesystem and credential boundary, but AC-01 can pass a guide that gives no way to verify that boundary before running candidate code. The cited runner supplies more than a separate home and profile. It clears the environment, restricts mounts and checks for access to host canaries. Those checks are absent from both proof rows. See `tests/vh-adlc/domain-terminology/run.ts:230-259,287-293`.
PROPOSAL: Have the guide name a usable isolation setup and verify denied access to a synthetic host file and inherited environment marker before installing the candidate. Apply the same preflight to each recovery or retry environment.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 64-76 and 87-93, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revision adds a repeat rule and removes the explicit requirement to capture client versions from AC-02's proof. The new rule also omits client version, platform and architecture. The same package bytes and lock can lead to different native package-manager behavior or a different locked executable. The reference trial identifies both client versions at `docs/internal/maintenance/codex-plugin-version.md:74`, and the bootstrapper selects the executable by operating system and architecture at `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:40-71`.
PROPOSAL: Record the exact client versions and platform for each result. Require a fresh affected trial before applying the result to a changed client or target platform.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Background, Design lines 64-93, Test Plan AC-01 and AC-02, Sources
EVIDENCE: The revised `covers` includes the manifests and installer but omits sources that now determine the proof. `plugins/vh-adlc/scripts/loop/plugin-version.ts` defines the expected registry observations, `plugins/vh-adlc/references/orchestrate.md:172-185` defines stale-session recovery, and `.goreleaser.yml:24-48` defines the preview asset and checksum layout. A change confined to any of these paths leaves the review fresh under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Cover the tracked sources that define the chosen operation, recovery and preview artifact checks. Cite their relevant lines where Design relies on them.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context / Background lines 43-47, Sources
EVIDENCE: The revised Background says the same issue stopped this spec until PR #263 merged. The issue establishes a stop in a different investigation, and the PR establishes the merge. Neither records this spec's interruption or what let it resume. [Issue #227](https://github.com/michielvha/vh-adlc/issues/227), [PR #263](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: Cite the record of this spec's interruption and resumption, or keep the harm statement to the recorded investigation and native trials.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design lines 69-84 and 86-91, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02, Sources / native trial
EVIDENCE: The revision cites the native trial as the isolation reference. At `tests/vh-adlc/domain-terminology/run.ts:223-225`, that runner executes the candidate catalog's `ensure-vh-adlc.sh` on the host before creating the restricted runtime at lines 245-264. Copying that setup can expose host files to candidate code even if the later file and environment canaries pass. The proof rows do not require evidence from the bootstrap launch.
PROPOSAL: Require the guide and both proofs to establish the boundary before the first execution of either package, including bootstrap. Use trusted host-side staging that executes neither package, or run the package bootstrap inside the preflighted boundary.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 78-103, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02, Sources / stale session procedure
EVIDENCE: The revised Codex proof can capture the false warning before the upgrade, then pass on an ordinary fresh candidate session. It never has to confirm that the old session actually differs from the version installed in its own Codex profile after the upgrade, which is the prerequisite in `plugins/vh-adlc/references/orchestrate.md:174-177`. In Claude, the previous evidence used a retained package copy for the version check, which does not establish that a retained native session can still run the old package after the update. See `docs/internal/maintenance/codex-plugin-version.md:34,74`.
PROPOSAL: Separate the Codex false-warning baseline from the post-upgrade recovery trigger and record the actual running and installed identities for both. In Claude, observe the old native session across the update and leave that part open if it can no longer invoke the old payload.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 93-103, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: The revised proof captures warnings and compares the fixture before and after. On the draft fixture, `vh-adlc-resume` could report the warning and continue through its read-only lifecycle steps while leaving the fixture unchanged. Conversely, `context` fetches the default branch before it reports `plugin.stale`, so a literal comparison of all Git metadata can fail on the intended stop. See `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:18-29,33-41`, `plugins/vh-adlc/scripts/loop/procedure.ts:16-28` and `plugins/vh-adlc/scripts/loop/freshness.ts:31-52`.
PROPOSAL: Require the installed operation's trace to show that the stale result stops further lifecycle actions. Define the feature state that must remain unchanged, account for the freshness fetch, and capture the raw `context` fields from the actual invocation so the Claude version comparison and Codex field omission are observable.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 78-80 and 86-103, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revised fixture starts with a lint-valid draft and runs the base's read-only resume operation against it. It does not show how the draft state is created through the base release as Design requires. In a scratch repository, two lint-valid drafts that differed only in `goal` had distinct blob IDs and produced the same `fresh` review state and `next` result of `spec review` with locked binary `0.49.0`. Neither command reported the goal. A separate blob hash and a goal supplied in the session prompt could satisfy the revised comparison without the recovered operation reading the saved draft.
PROPOSAL: Specify how the base workflow establishes the draft and record its path, commit and blob before upgrade. Keep the distinctive goal out of the recovery prompt and capture the installed operation reading the saved file and returning that goal on each client.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 78-84 and 93-112, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02, Sources / native trial
EVIDENCE: Design places verification of the loaded path and payload after the affected workflow runs. The revised negative proof says to stop at identity verification but does not require the wrong payload to be rejected before that workflow starts. The pinned packages also have byte-identical resume skills and binary locks, while their `plugin-version.ts` bytes differ. The cited runner fingerprints the selected skill and rejects identical prior and candidate skill bytes at `tests/vh-adlc/domain-terminology/run.ts:67-78,108-115`. That identity test would reject the specified pair if reused for resume. [Pinned package diff](https://github.com/michielvha/vh-adlc/commit/32ee99e3113100a798e7a61e9fddaba492cd731f)
PROPOSAL: Verify the enabled package and changed helper before invoking the workflow, then trace which path the session uses. Require the negative proof to show that a wrong package never reaches the workflow.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 78-95 and 105-108, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revision preserves a clean restart for an unexpected partial upgrade but leaves a partial install or recovery undefined. It also removes the general instruction to verify the recovered state in a fresh session. The version-detection fixture still supplies that check, so both proof rows could pass a guide that gives no equivalent check for a documented downgrade or a recovery interrupted after fixture state has changed. The same-mirror rule also leaves it open whether concurrent clients or retries can advance a shared mirror while another attempt is still verifying the base.
PROPOSAL: Require each attempt to own its mutable profile, fixture and mirror, or serialize access to a shared mirror. Define how to preserve a failed install, upgrade or recovery and restart from the recorded inputs, then verify every supported recovery in a fresh session against the state its contract promises.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design lines 105-112, Acceptance Criteria AC-01, Test Plan AC-01, Sources / release guide
EVIDENCE: The revised preview check records a tag, source commit and verified digest, but never requires the tag to resolve to the intended binary revision or the digest to come from the signed checksum manifest for that release. AC-01 checks only that the old locked binary cannot stand in for a new preview. An unrelated preview or a locally computed digest could pass that check. The release guide points to signature and archive checks at `docs/security/verifying-releases.md:5-28`.
PROPOSAL: Have AC-01 require the guide to resolve an existing preview tag to the intended revision, verify the release signature and platform asset, and report a missing or mismatched preview as untested or failed as appropriate. Restore the summary's distinction between the native mirror result and separate hosted marketplace and preview evidence.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design lines 69-76, 86-103 and 105-112, Test Plan AC-01 and AC-02, Sources
EVIDENCE: The revised `covers` adds the runner and several operation files but omits dependencies that define the new checks. `tests/vh-adlc/domain-terminology/boundary.ts:33-49` and `boundary-exec.sh:1-6` implement the referenced launch preflight. `plugins/vh-adlc/references/loop-settings.md:125-135` defines the expected registry fields, and `docs/security/verifying-releases.md:5-28` and `release-signing-key.asc` define preview verification. A change confined to any of these can leave the review fresh under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Cover the files that define the preflight, registry contract and signed preview check. Cite the applicable source lines beside the steps they govern.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context / Background lines 48-52, Sources / issue #227 and PR #263
EVIDENCE: The revised Background says resolving the reported stop required refreshing and merging PR #263. The issue establishes the checkout session's interruption and the PR establishes delivery of the fix. Neither records what let that interrupted investigation resume. [Issue #227](https://github.com/michielvha/vh-adlc/issues/227), [PR #263](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: State that the investigation stopped and that the maintainer refreshed and merged the fix. Attribute resumption to the merge only if a record establishes it.

## Sources

- [Google SRE canarying] explains verifying a limited rollout before promotion.
- [Issue #227], [PR #263] and the [maintenance record] document the native regression and upgrade proof.
- The [release guide] and [compatibility matrix] establish the current preview and prior native trials.
- The [native trial] shows native Git marketplace registration, upgrade and installed payload checks.
- The [stale session procedure] documents starting a new session on the installed plugin after a confirmed stale install.
- The [retro adoption plan] explicitly leaves its rollback and reinstall trial for later.

[Google SRE canarying]: https://sre.google/workbook/canarying-releases/
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[maintenance record]: ../internal/maintenance/codex-plugin-version.md
[release guide]: ../internal/releasing.md
[compatibility matrix]: ../reference/compatibility.md
[native trial]: ../../tests/vh-adlc/domain-terminology/run.ts
[stale session procedure]: ../../plugins/vh-adlc/references/orchestrate.md#plugin-upgrades
[retro adoption plan]: ./retro-adoption.md#deferred
