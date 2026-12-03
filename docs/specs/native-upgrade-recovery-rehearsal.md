---
status: in-progress
status_description: "Implementation in progress in the owning local checkout."
issue: null
branch: docs/native-upgrade-recovery-rehearsal
goal: "A maintainer reviewing a risky vh-adlc plugin upgrade can tell which native upgrade and recovery paths were exercised and what evidence is still missing."
covers:
  - docs/internal/releasing.md
  - docs/internal/maintenance/codex-plugin-version.md
  - docs/get-started/installation.md
  - docs/user-guides/managing-plugins.md
  - docs/security/verifying-releases.md
  - release-signing-key.asc
  - .github/workflows/preview.yml
  - .github/workflows/ci.yml
  - .github/workflows/release.yml
  - .github/workflows/lock.yml
  - scripts/release/lock-binary.sh
  - .goreleaser.yml
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
---

# Plan: Review evidence for native upgrade and recovery

## Context

### Owner summary

Add a short checklist to the maintainer release guide for Codex CLI and Claude Code CLI. For a
change to native installation, upgrade or persisted state, it tells the maintainer what to look for in the feature's
own test record. It covers the actual enabled package, the operation on the candidate and any
recovery the change promises. The checklist shows when results from a local Git marketplace
apply and when the hosted marketplace or another client is still untested. Trial isolation has
to be in place before package code runs, including bootstrap.

The maintainer checks it against the package version transitions reported for Codex and Claude Code
in [PR #263]. The record leaves the marketplace registration and recovery paths unverified.
Live trials belong to the change that can specify the feature's fixture and expected recovery.

### Background

In [issue #227], a Codex session running a checkout read Claude's registry and stopped before
writing its investigation. The maintainer later refreshed and merged [PR #263]. Its
[maintenance record] documents disposable native upgrade trials on Codex and Claude Code and a
version collision that required a new candidate. The original session's resumption, recurrence
and operator time lost are unknown.

The [release guide] describes publishing and previews. The [plugin management guide] gives the
native update commands. Maintainers can read past trials individually. A checklist in the
release guide lets them judge their current evidence without repeating a past trial whose
scope or client differs.

## Scope

Add a checklist to `docs/internal/releasing.md` for maintainers reviewing a risky change to native
plugin installation, upgrade or persisted state on Codex CLI and Claude Code CLI. The change's own
plan defines which of those clients it affects, its trial
and promised recovery. On 2026-12-03 the owner chose the checklist and kept live trials with the
features that need them. The proposed limit to the two CLIs awaits acceptance with this draft.

## Design

Ask the maintainer to review the change's test record for these items:

- Compare the test record with the independently selected baseline and candidate commits, plugin
  versions and expected payload. Record the client version, platform and marketplace. For a local
  Git mirror, record the mirror inputs.
- Record clean native installation, first binary download and native upgrade separately where
  they apply. For download credit, observe the enabled package's bootstrap fetching the locked
  archive and verifying the archive and extracted executable. For upgrade credit, observe both
  payloads in the same profile and registration, with the targeted install scope and project where
  applicable. The client's documented update sequence must
  start with the baseline installed and produce the candidate installation. For an operation,
  match the loaded package path and relevant bytes to the intended payload in the session that ran it. For a binary-dependent
  operation, match its executable version and digest with that package lock. When the change also
  depends on new binary behavior, match that same operation's executable to the independently
  required revision and compare its observed behavior with the feature's expected result.
- A supported recovery and its outcome. Where saved state matters, use representative state
  created with the prior package. Observe any promised preservation or migration in the upgraded
  operation before recovery and compare resulting data to the feature's expected state. Check that the recovered operation reads or restores the state its
  contract promises. Reuse the feature's own recovery instructions.
- Proof that the test environment established isolation before running either package's code,
  including bootstrap. Keep real repositories, credentials and profiles out of the trial.
  Keep exact inputs for any retry and repeat the affected check when they change.
- Pass, fail or untested for each relevant client and path. Record native evidence for a local Git
  marketplace separately from a hosted marketplace. If the feature uses a binary preview, link
  to the verification result for the exact archive used, separate from the native invocation. Use the
  [release verification guide] for release artifact verification.

Keep one compact section in the maintainer guide. Use the existing install, update and release
links for commands. The checklist guides assessment of existing evidence. The feature's own
test plan describes how to produce missing evidence.

### Evidence examples

- For [PR #263], independently fix the intended base at `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30`
  and the tested candidate at `e3dbdb1e0e341cb096e46fcf2dce71f9649a652d`. Credit the reported CLI
  version transitions. Keep marketplace registration and source provenance, clean bootstrap,
  live installed-workflow binding, recovery of prior state and pre-bootstrap isolation untested
  where the record supplies no evidence.
- Construct a complete example that records client version, platform, marketplace registration,
  the enabled baseline, native update result and enabled candidate in the same profile and
  registration, the loaded package path and payload, the same
  invocation's executable and lock match, the pre-bootstrap isolation restrictions, the upgraded
  operation reading representative state created by the prior package, and a recovery that reads
  the same state. Credit the native upgrade, bound operation and recovery. In one variant credit a
  fresh profile install only as a clean install. In another variant the documented update fails
  before a later reinstall succeeds. Credit the reinstall and report the update failure. A successful
  user-scope update passes that scope only. If the intended project-scope installation was observed
  staying on the baseline after an update intended for it, mark that intended transition failed.
  In independent variants, keep the same plugin version but substitute another candidate source,
  run from a checkout with the correct binary, use a mismatched binary digest, show a restart
  without reading the prior state, establish isolation after bootstrap, and put bootstrap in a
  disposable profile that can still access the host. Each variant withholds credit for the changed item.
- Credit the download when the record shows the enabled package's bootstrap fetching and verifying
  the locked archive and extracted executable. Leave the download untested when bootstrap used a
  cached executable or one verified on `PATH`, even if the record includes a separate valid download.
  Report the verified download as failed when bootstrap fetches the matching archive and the
  extracted executable fails its lock verification.
- Credit new binary behavior when the native invocation uses the required revision and gives the
  expected result. The right executable returning the old result fails the behavior check. An old
  locked invocation accompanied by a verified preview of the new binary leaves new behavior untested.
  A record that names a preview without verification of that archive, or links verification for a
  different platform archive, leaves preview verification untested and preserves the native result.
- Credit recovery when the recovered operation reads or restores prior state. If the upgraded
  operation reads prior data but produces a migration result different from the feature's expected
  state, mark the upgrade's state check failed even if
  recovery succeeds. Leave upgrade state handling untested if its observation is absent even when
  recovery was observed.

## Acceptance Criteria

- [ ] AC-01: A maintainer can apply the release checklist to a risky plugin change and identify
      the exercised client, package, upgrade path, workflow and supported recovery from its
      record. Missing or unsupported paths remain visible, including bootstrap isolation and
      relevant saved-state handling.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Link-check the guide and assess the examples in Design. Require the examples' expected pass, fail or untested verdict for each affected path. Give an observed, contradictory result a fail and a missing observation untested. Keep the verdicts for independent steps that the evidence supports, including successful recovery after failed upgrade or reinstall after a failed native update. |

## Tasks

- [ ] T1 `docs/internal/releasing.md` - add the compact CLI evidence checklist. Link-check the guide and apply the accepted evidence cases, including the refreshed PR evidence and the constructed pass, fail, and untested cases (AC-01).

## Open Questions

None.

## Deferred

- D-01: Add a proof example for a project-scope update in a different project. From: R-10 F-01, deferred at acceptance. Verdict: pending.
- D-02: Add a proof example with expected and observed state after a successful migration. From: R-10 F-02, deferred at acceptance. Verdict: pending.
- D-03: Expand the separate proof examples for unobserved saved-state recovery and observed recovery failure. From: R-10 F-03, deferred at acceptance. Verdict: pending.
- D-04: Add exact matching-archive success and failure verdicts to preview proof. From: R-10 F-04, deferred at acceptance. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-03 | R-1 | spec | `db61c5377b51a487b25a931c6a216a3f40013d93` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-2 | spec | `4830fdd912f37548f3cb20e7d4e8cd9aee4aec59` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-3 | spec | `2e6886168672e14970a6a2834c18b327ea40a58e` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-4 | spec | `fc73e76aad58f5d2f88d3536d90bb4157e8048bf` | gpt-6.2-sol | procedural | No blocking findings. Evidence checks to tighten. |
| 2026-12-03 | R-5 | spec | `b1c8bfed1c3b361af6589324ecfe45f8ba28bfa1` | gpt-6.2-sol | procedural | Blocking finding on historical evidence attribution. |
| 2026-12-03 | R-6 | spec | `001d0c08edf40cdaff1914ddb9c3e20471c1e946` | gpt-6.2-sol | procedural | No blocking findings. Proof refinements. |
| 2026-12-03 | R-7 | spec | `13dae9662cfbb693460823d75a908d6762d591ab` | gpt-6.2-sol | procedural | No blocking findings. Evidence boundaries to sharpen. |
| 2026-12-03 | R-8 | spec | `c05edc947a3f2554a968ac5e2bcfaceb7aa5a256` | gpt-6.2-sol | procedural | No blocking findings. Proof refinements. |
| 2026-12-03 | R-9 | spec | `e99ed8d79d2ca5891db85dd21aa0ca0469d7b119` | gpt-6.2-sol | procedural | No blocking findings. Evidence scope clarifications. |
| 2026-12-03 | R-10 | spec | `3328739c64f4d260ee4e966cf114db66453a2ddb` | gpt-6.2-sol | procedural | No blocking findings. Optional additional proof cases for owner decision. |
| 2026-12-03 | R-10 | spec | `3328739c64f4d260ee4e966cf114db66453a2ddb` | n/a | n/a | accepted by owner |
| 2026-12-03 | R-11 | spec | `e6382f1d59d8864be30c99f3574c9a207d475cf7` | gpt-6.2-sol | procedural | No blocking findings after CI dependency drift. Accepted baseline retained. |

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

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design lines 59-65 and 71-73, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The new mismatch exercise changes the candidate identity in a copy of the record but never fixes the expected candidate independently of that record. A checklist can accept a self-consistent record for the wrong candidate. The maintenance record names `e3dbdb1e` for the versioned checks, reports native upgrades to `0.44.3`, and leaves the exact mirror revisions unstated. GitHub identifies `32ee99e` as the later merge commit. The historical record supports the reported upgrades, but it does not supply every identity field that Design asks the maintainer to verify. [Maintenance record](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#version-0443), [PR merge](https://github.com/michielvha/vh-adlc/commit/32ee99e3113100a798e7a61e9fddaba492cd731f)
PROPOSAL: Fix the expected baseline and candidate outside both copies of the record. Keep the candidate version the same in the negative case, change the recorded source or payload, and spell out which identity and mirror inputs the historical case leaves unverified.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design lines 59-65, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised proof checks that the maintainer can leave a live installed workflow untested. It never checks that the guide requires evidence tying a successful workflow to the actual enabled package and, when applicable, the binary invoked by that same operation. The maintenance record distinguishes package-manager results from direct `context` invocations at lines 34 and 74. A listing and a successful command from a checkout can coexist with a client session that loads a different payload. [Maintenance record](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md)
PROPOSAL: Check that the guide requires the loaded plugin path and relevant package bytes to match the candidate in the session that ran the operation. For a binary-dependent operation, check that evidence for another executable or an unmatched lock digest receives no credit for that operation.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 57-65 and 72-78, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revision includes changes to native installation in Scope, but Design asks only for an observed upgrade from the previous package and the proof uses only an upgrade record. A maintainer can follow the checklist without noticing that the first install or first bootstrap was never exercised. The bootstrapper can reuse a verified executable from `PATH` or the cache, skipping the release download at `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:93-118`.
PROPOSAL: Have the checklist distinguish a clean native install from an upgrade when installation or bootstrap is affected. Check that upgrade-only evidence leaves the relevant first-install path open.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 66-68, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised criterion requires missing saved-state evidence to remain visible. Its only proof checks whether recovery was exercised and never checks whether the guide distinguishes a successful restart from recovery that reads or restores representative state created by the prior package. The version `0.44.3` record contains a restart warning and context results without a saved-state observation. A checklist can pass this proof while omitting the state check. [Maintenance record](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#version-0443)
PROPOSAL: Check that the guide leaves saved-state handling open when a recovery record shows the operation restarted but gives no evidence that it read or restored the prior package's state as promised.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 69-71, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: Design now requires isolation before either package runs, including bootstrap. The summary omits that condition, and the proof checks only an incomplete historical record. A checklist that rejects a record with no isolation evidence can still pass while accepting a record whose first isolation check occurred after bootstrap. The repository has an example of that ordering at `tests/vh-adlc/domain-terminology/run.ts:223-264`, where candidate bootstrap precedes creation of the restricted runtime.
PROPOSAL: State the before-bootstrap requirement in the summary and check that the guide leaves isolation unverified when a record shows that the boundary was established only after either package first ran.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design lines 72-78, Test Plan AC-01, Sources / release verification guide
EVIDENCE: The revision reduces the preview proof to checking for a link to signature verification. The verification guide checks the signer and archive checksum at `docs/security/verifying-releases.md:5-28`. It does not check whether the preview tag points to the intended source revision. A valid signed archive from a prior preview can satisfy the link check and still provide no evidence for the binary under review.
PROPOSAL: Require the checklist to tie an existing preview tag to the intended binary revision and the downloaded platform archive to that release's signed checksum manifest. Check that a valid preview of a different revision receives no credit.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Context / Owner summary and Background, Design lines 74-78, Test Plan AC-01, Sources
EVIDENCE: The revision makes `docs/internal/maintenance/codex-plugin-version.md` the acceptance fixture but leaves it outside `covers`. Design also relies on the existing installation instructions and release verification key, defined in `docs/get-started/installation.md:61-88` and `release-signing-key.asc`, which are outside `covers`. Changes confined to those paths leave the review fresh under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Add the historical fixture, installation guide and release signing key to `covers` so changes to the proof or its referenced instructions trigger re-review.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Sources / issue #227 and PR #263
EVIDENCE: The revised harm statement records one interrupted investigation and says recurrence and operator time are unknown. It leaves out whether the stop clears on its own or what is known about resumption. The issue establishes that the checkout-based session stopped before writing, and the PR records a later code fix. Neither source records how the original session resumed. [Issue #227](https://github.com/michielvha/vh-adlc/issues/227), [PR #263](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: State that the original session's resumption is unknown. Keep the later fix separate from any claim about what resolved that interruption.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary lines 30-37 and Background lines 42-46, Scope, Design lines 64-70 and 77-80, Acceptance Criteria AC-01, Test Plan AC-01, Sources / PR #263 and maintenance record
EVIDENCE: The revised proof requires credit for both transitions through a local directory catalog, while the summary describes a local Git marketplace. `docs/internal/maintenance/codex-plugin-version.md:57-64,68-74` reports the two version transitions and refers to a replay script outside the checkout. The record does not establish how either client registered its marketplace. That distinction changes the path being credited. Codex CLI 0.172.0 selects only Git registrations for `marketplace upgrade`. A checklist that leaves the registration type unverified cannot satisfy the proof as written. [Codex CLI 0.172.0 source](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/core-plugins/src/marketplace_upgrade.rs#L215-L245)
PROPOSAL: Credit the reported version transition for each CLI and leave the marketplace registration type and exact provenance unverified unless the record supplies them. Use the same distinction in the summary, checklist and expected assessment.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 28-38, Scope, Design lines 67-77, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised proof adds rejection cases for an unmatched binary and a restart without a saved-state observation. The historical case also leaves the installed workflow and recovery unverified. A checklist can pass every case while leaving both paths unverified even when a record ties the operation to the enabled package and shows it reading the prior package's state. The unmatched-digest case also leaves the loaded plugin path untested. A direct invocation from a checkout could use the right binary.
PROPOSAL: Use a complete example record to check that the checklist credits an operation through the enabled package and a supported recovery that reads or restores representative prior state. Add a copy with the correct binary and an operation invoked from a checkout, and check that it receives no credit as an installed workflow.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 28-33, Scope, Design lines 64-70 and 77, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised Design groups a clean native install and first bootstrap against an upgrade. The proof leaves clean first bootstrap unverified but never checks the case where a clean plugin install succeeds and its first invocation reuses an existing binary. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-118` can return a verified executable from `PATH` or the cache before it reaches the download path. A maintainer can therefore credit the affected download and verification path from an invocation that skipped it.
PROPOSAL: Record clean plugin installation and the bootstrap path exercised as separate observations. For a change to first download, add a case where installation and invocation succeed with a cached executable and the download remains unverified.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 31-33, Design lines 74-76, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised isolation case checks when the boundary was established. It never tests whether the boundary keeps host repositories, credentials and profiles out of the trial. A checklist can reject isolation established after bootstrap and still accept a disposable profile created before bootstrap whose child inherits the host environment. The pinned `conventions/testing.md`, under Isolate tests, calls out child process inheritance, and `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-91` resolves the cache from the host environment independently of the client profile.
PROPOSAL: Add a copied record with a profile created before bootstrap but with host access still available. Check that the guide requires evidence of the restrictions in effect for the bootstrap process before crediting isolation.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 28-33, Scope, Design lines 64-70 and 77-80, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised rule compares the invoked executable with the candidate package's lock. The new negative case changes the digest, so a checklist can pass while crediting a trial that used the old binary for a change that depends on new binary behavior. `docs/internal/releasing.md:43-55` says the plugin version and the binary lock advance separately, and `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:93-108` accepts the older binary when it matches the package lock.
PROPOSAL: When a change depends on new binary behavior, record the intended binary revision independently of the package lock. Check that a successful native operation using the old locked binary earns credit for that installed path and leaves the new binary behavior unverified.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background lines 48-51, Design lines 77-84, Test Plan AC-01, Sources / release verification guide
EVIDENCE: The revised preview case supplies a valid signature and archive for the wrong revision. A guide that checks the tag alone can reject that case and pass the proof while accepting an archive that fails the signed checksum at the intended tag. I verified the release-key signature and macOS arm64 archive checksum for an existing preview, and its annotated tag resolves to `ef3ed99b4a0dbf7e53d5325d7ac0d2161ee3ee75`. The same preview can serve as the matching case or the wrong-revision case by changing the independently expected revision. [Existing signed preview](https://github.com/michielvha/vh-adlc/releases/tag/v0.5.0-feat-portable-auth-refresh.1)
PROPOSAL: Check that the guide credits the existing archive when its tag, signature and platform checksum all match. Keep the wrong-revision case and add a correct-tag case with a mismatched archive or failed signature.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Background lines 48-51, Design lines 77-84, Test Plan AC-01, Sources / release guide and release verification guide
EVIDENCE: The revision adds the release key to `covers` and makes tag resolution and signed archive verification part of the proof. The covered `.github/workflows/preview.yml:21` only dispatches CI. `.github/workflows/ci.yml:197-205` selects the version workflow, `.github/workflows/release.yml:3-15` connects the tag to publication, and `.goreleaser.yml:24-48` defines the archive and signed checksum. A change confined to these paths can invalidate the preview instructions while leaving the review fresh under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Add the tracked version, release and GoReleaser files that define the preview evidence to `covers`.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 66-74 and 81-82, Design / Evidence examples lines 92-105, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The new complete example credits the installed operation and recovery without requiring an observed transition from the intended baseline in the same client profile and marketplace registration. The historical example leaves registration and provenance open. A checklist can pass both cases while accepting a baseline listing from one profile and a clean candidate install in another as a native upgrade. The repository's native fixture checks the enabled prior package, advances the registered mirror, runs the native update and checks the enabled candidate in the same profile at `tests/vh-adlc/domain-terminology/run.ts:80-133`.
PROPOSAL: Add a complete native upgrade record with the client version, platform, registration, observed baseline and candidate payloads, and native update result. Add a variant where the candidate is installed in a fresh profile and check that it earns clean-install credit while the upgrade remains unverified.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 69-74, Design / Evidence examples lines 92-96 and 104-105, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revision separates first download from clean installation, but its only download example reuses a cached executable. The bootstrapper can also return a verified executable from `PATH` before attempting a download at `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:93-118`. A checklist can pass the current example while using an empty cache as proof of download or while withholding credit even when the download and verification succeeded.
PROPOSAL: Require an observed download and verification for first-download credit. Exercise a successful download and an empty-cache run that resolves a verified executable from `PATH`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 71-74 and 81-84, Design / Evidence examples lines 97-108, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The new examples assess the old locked binary and the signed preview separately. They do not test a record that contains both a successful native operation using the old binary and a valid preview of the required revision. A checklist could credit new binary behavior by combining those two observations even though the operation never invoked the preview binary. The release guide confirms that the package version and binary lock advance separately at `docs/internal/releasing.md:43-55`.
PROPOSAL: Require evidence that binds the executable used by the operation to the independently required binary revision. Add a matching invocation and a variant that pairs the old locked invocation with a valid preview of the required revision.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Design lines 81-84, Design / Evidence examples lines 106-108, Test Plan AC-01, Sources / release verification guide and existing signed preview
EVIDENCE: The revised preview examples vary the source revision and archive bytes while keeping signature verification out of the failure cases. A checklist that checks the tag and archive digest but accepts an unauthenticated checksum manifest can pass all three cases. In scratch, I verified the stated preview's macOS arm64 archive and release-key signature, then confirmed that the original archive still passed the checksum check when GnuPG rejected a substituted signature. [Existing signed preview](https://github.com/michielvha/vh-adlc/releases/tag/v0.5.0-feat-portable-auth-refresh.1)
PROPOSAL: Add a case with the intended tag and matching archive checksum but an invalid signature. Require the checklist to withhold archive credit unless the manifest verifies against the pinned release signer.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Context / Background, Design lines 71-74 and 81-88, Design / Evidence examples lines 97-108, Test Plan AC-01, Sources / release guide and release verification guide
EVIDENCE: The revision adds the preview publication workflows to `covers` and makes the required binary revision part of the assessment. `.github/workflows/lock.yml:38-42` passes the published tag to `scripts/release/lock-binary.sh`, whose lines 31-49 verify the signed manifest and populate the archive and executable digests used by the checklist. Neither path is covered. A change confined to those paths leaves the review fresh under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Add `.github/workflows/lock.yml` and `scripts/release/lock-binary.sh` to `covers` so changes in how a release becomes the locked executable trigger re-review.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design / Evidence examples lines 106-108, Sources lines 452-465
EVIDENCE: The revision adds the preview link definition but omits a Sources entry saying what the release supports. The pinned feature-document convention requires Sources to list each external page and the claim it supports.
PROPOSAL: List the preview release in Sources as the fixture for tag, signature and macOS arm64 archive verification.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design lines 74-78 and 85-86, Design / Evidence examples lines 112-117, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised positive example credits new binary behavior when the native operation invokes an executable from the required revision. It gives no expected result for the changed behavior. An operation that uses the right executable and still returns the old result can receive the same credit as a successful run.
PROPOSAL: Require the record to show the expected and observed behavior from the same invocation whose executable was verified. Add a case where the executable matches and the operation returns the old result.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 71-78 and 85-88, Design / Evidence examples lines 112-117, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised download rule and positive example require a download and successful verification without tying either to the installed package's bootstrap. A manual release download alongside a successful invocation using a cached binary can satisfy those observations. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:93-118,162-170` distinguishes reuse from bootstrap download and verifies both the archive and extracted executable against the package lock.
PROPOSAL: Require evidence that the enabled package's bootstrap fetched the locked archive and verified the archive and executable. Add a cached or `PATH` run accompanied by a separately downloaded and verified archive, and leave the bootstrap download untested.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 68-75, Design / Evidence examples lines 101-111, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised example distinguishes a native update from installation in a fresh profile. It does not distinguish an update from an operator uninstalling the baseline and reinstalling the candidate in the same profile and marketplace registration. Both sequences can show the expected enabled payloads before and after. `docs/user-guides/managing-plugins.md:5-15,32-36` documents these as separate Codex paths.
PROPOSAL: Require the record to show that the baseline remained installed when the client's documented update sequence began. Add a same-profile uninstall and reinstall case for a client with a separate native update path.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 71-81, Design / Evidence examples lines 101-111, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised complete example observes the upgrade and reads prior state after recovery. It can pass when recovery restores a backup successfully and the candidate never reads or migrates the state. For a change to persistent data, the pinned `conventions/testing.md` section “Test against the real system” calls for starting with representative previous-release data, upgrading and checking the result.
PROPOSAL: When the change promises to preserve or migrate state on upgrade, require an observation of that state through the upgraded operation before recovery. Include a case where recovery succeeds and the candidate's state handling fails, so each path receives its own verdict.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Design lines 85-88, Design / Evidence examples lines 118-122, Test Plan AC-01, Sources / release verification guide and existing signed preview
EVIDENCE: The revised preview proof accepts an archive when the tag, signature and checksum match. The signed manifest contains the archive name and digest. The Git ref resolves separately. A release carrying a correctly signed archive built from a different commit can pass those checks if its tag resolves to the intended commit. For the cited macOS arm64 archive, I verified the release signature and checksum and independently observed `vcs.revision=ef3ed99b4a0dbf7e53d5325d7ac0d2161ee3ee75` with `go version -m`. [Existing signed preview](https://github.com/michielvha/vh-adlc/releases/tag/v0.5.0-feat-portable-auth-refresh.1)
PROPOSAL: Require build provenance that binds the verified archive to the intended commit. Test a record where the tag and signed checksum pass and the archive reports a different source revision.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design lines 85-88, Design / Evidence examples lines 118-122, Test Plan AC-01, Sources / release verification guide and existing signed preview
EVIDENCE: The new signature failure case can use a damaged signature and still pass with a checklist that accepts any valid signer. In a scratch keyring, the fingerprint lookup shown at `docs/security/verifying-releases.md:18-28` printed the expected release fingerprint, while `gpg --verify` and the checksum check both succeeded on a fixture signed by a different key. `scripts/release/lock-binary.sh:33-38` checks the primary fingerprint from the signature verification itself.
PROPOSAL: Make the negative case use an intact checksum manifest and a valid signature from a different key. Require the checklist to compare the verified signer's primary fingerprint with the pinned fingerprint and record the mismatch as a failure.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design lines 67-75, Design / Evidence examples lines 97-112, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised upgrade rule requires the baseline to be installed when the update sequence starts. The new negative example removes it before the sequence. A record can still show the baseline, a failed native update, and the enabled candidate after an operator uninstalls and reinstalls it in the same profile. The two payload observations then coexist with a native update attempt that failed. `docs/user-guides/managing-plugins.md:5-15,32-36` documents the update and reinstall as separate Codex paths.
PROPOSAL: Require the record to show that the documented native sequence produced the candidate installation. Add a failed update followed by a successful reinstall and assess both outcomes.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 67-75 and 86-89, Design / Evidence examples lines 102-108, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised upgrade rule requires the same marketplace registration for both payloads. Scope lets the feature select any relevant client, and the documented Antigravity update reinstalls directly from the repository URL into a shared staged location without a marketplace registration. A checklist can apply the new rule literally and withhold credit for an observed Antigravity update. See `docs/user-guides/managing-plugins.md:26-30` and `docs/get-started/installation.md:98-106`.
PROPOSAL: Require the same registration for marketplace installs and the same installed location and source for clients that update directly from a repository. Include a direct-source example.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 79-82, Design / Evidence examples lines 102-112 and 119-121, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revision requires observing promised preservation or migration before recovery. The complete example observes prior state only after recovery, and the new state variant covers an observed failure. A checklist that records an upgrade state failure when one is reported can pass these examples while silently accepting a record that omits the upgrade state observation altogether.
PROPOSAL: Have the complete example show the upgraded operation reading or migrating representative prior state. Add a variant that omits only that observation and leaves upgrade state handling untested while retaining recovery credit.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design lines 70-76 and 86-89, Design / Evidence examples lines 97-101 and 113-115, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised download examples distinguish a bootstrap fetch from cache or PATH reuse. They never vary the verification result after a real fetch. A checklist can pass both examples while crediting a fetch whose archive matches but whose extracted executable fails its lock check. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:162-170` checks those digests separately and stops before installing the executable if either check fails.
PROPOSAL: Add a constructed record where bootstrap fetches the archive and its digest matches, but the extracted executable fails verification. Require the checklist to report the verified bootstrap download as failed.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design lines 86-93, Design / Evidence examples lines 97-108 and 116-118, Acceptance Criteria AC-01, Test Plan AC-01, Sources / release verification guide
EVIDENCE: The revision delegates preview verification to the feature's own evidence and removes the dedicated preview examples. The remaining preview example only checks that a verified preview cannot prove native behavior. A checklist can pass it while treating a link to a release as sufficient preview evidence, even when the record gives no verification result for the artifact used.
PROPOSAL: Add a constructed record that names a preview but lacks verification for the artifact used. Check that the guide leaves preview verification untested and preserves the independently supported native result.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Design lines 86-93, Test Plan AC-01, Sources / release verification guide
EVIDENCE: The revision removes `release-signing-key.asc` from `covers` while retaining the instruction to use the release verification guide. That guide imports the tracked key at `docs/security/verifying-releases.md:5-11,18-28`, and the covered lock script imports it before verifying the signed checksums at `scripts/release/lock-binary.sh:31-38`. A key-only change can break either check without triggering a covered-path re-review under `internal/fresh/fresh.go:165-192`.
PROPOSAL: Restore the signing key to `covers` while the checklist directs maintainers to the verification procedure that uses it.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 33-38, Scope lines 59-63
EVIDENCE: This revision adds the Codex CLI and Claude Code CLI limit immediately before “The owner selected this scope on 2026-12-03.” The export records the owner's choice to keep live trials with individual features. I found no record that the owner also selected the new client limit. That distinction matters because `docs/user-guides/managing-plugins.md:17-30` documents native updates for other clients.
PROPOSAL: Cite the owner decision that limits the checklist to the two CLIs, or identify the client limit as part of the draft awaiting acceptance.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 33-38, Scope lines 59-63, Design lines 69-78, Design / Evidence examples lines 99-115, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised upgrade rule requires the update sequence to produce the candidate in the same profile and marketplace registration. Claude Code can have the same plugin installed at user and project scope in that profile. A successful user-scope update can produce the candidate while the intended project-scope installation stays on the baseline. Both payloads and a successful update can appear in the record without proving the intended transition. [Claude Code update scopes](https://code.claude.com/docs/en/plugins/cli-reference#which-scope-the-command-updates)
PROPOSAL: Require the record to identify the installation the update targeted, including its scope and project where applicable. Check that an update in another scope earns credit only for the installation it changed.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 33-38, Scope lines 59-63, Design lines 81-84, Design / Evidence examples lines 104-115 and 126-129, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The new complete example observes a read of representative prior state. A candidate can read that state, write an incorrect migration and still allow recovery from a backup. The complete example and the missing-observation variant leave room for a checklist that treats any successful read as proof of the promised migration.
PROPOSAL: When a change promises migration, have the example compare the resulting state with the feature's expected result. Include a variant where the candidate reads the old data but produces the wrong state and recovery still succeeds.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 35-41, Scope lines 59-63, Design lines 72-80 and 88-91, Design / Evidence examples lines 99-129, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revision adds cases with observed failures and cases with missing observations. The Test Plan's stated pass condition is to withhold credit for the changed item. A checklist can satisfy that condition by marking both a failed update and an unobserved upgrade state check as untested. The examples also alternate between “unverified” and “untested” while Design lists only pass, fail and untested.
PROPOSAL: Have the Test Plan require the expected verdict for each affected path, including a failed update followed by a successful reinstall. Use the same verdict for missing evidence throughout, or define the distinction if both terms are needed.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design lines 88-91, Design / Evidence examples lines 121-125, Test Plan AC-01, Sources / release verification guide
EVIDENCE: The new preview example omits verification evidence altogether. A checklist that accepts any verification link can pass that example and still credit one platform archive using verification for a different archive from the same release. `docs/security/verifying-releases.md:14-23` calls for checking the archive for the platform under review.
PROPOSAL: Require the linked result to identify the exact archive used. Check a record that links valid verification for a different archive and confirm that the selected preview remains unverified while the independent native result keeps its verdict.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 33-38, Scope lines 59-63, Design lines 69-78, Design / Evidence examples lines 105-114, Acceptance Criteria AC-01, Test Plan AC-01, Sources / Claude Code update reference
EVIDENCE: This revision makes the target project part of the upgrade check. The new example varies user and project scope, while the complete example identifies neither the target scope nor the project. A checklist that matches on scope alone passes the examples even if it credits a project-scope update in a different project. Claude Code selects the installation in the context of the current project. [Claude Code update scopes](https://code.claude.com/docs/en/plugins/cli-reference#which-scope-the-command-updates)
PROPOSAL: Make the complete example identify the intended project and show its matching transition. Add a variant where the same plugin updates at project scope in a different project while the intended project remains on the baseline.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 33-42, Scope lines 59-63, Design lines 82-85, Design / Evidence examples lines 105-110 and 129-133, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: This revision requires comparing the upgraded state with the expected state and adds a failed migration example. The complete example still describes a read of prior state and gives no expected migration result or passing state verdict. A checklist can pass the examples while leaving every successful migration untested.
PROPOSAL: Give the complete example a promised migration, the expected and observed resulting state before recovery, and a passing state verdict. Keep the failed migration and missing observation as separate variants.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 33-42, Scope lines 59-63, Design lines 77-92, Design / Evidence examples lines 115-118, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: This revision requires an exact verdict for each affected path, but the six variants at lines 115-118 still say only that each “withholds credit.” A restart record with no saved-state observation leaves recovery untested. An attempted recovery whose operation reports that it cannot read the prior state fails. The restart variant does not say which observation the record contains, so the proof can grade the two outcomes alike.
PROPOSAL: State what each variant records and give its expected verdict. Include a restart with no state observation and a recovery attempt that reports a state-read failure.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background lines 52-55, Design lines 89-92, Design / Evidence examples lines 124-128, Acceptance Criteria AC-01, Test Plan AC-01, Sources / release verification guide
EVIDENCE: This revision requires verification for the exact preview archive and adds a different-platform case. The verified-preview example gives an explicit verdict only for native behavior. A checklist can leave preview verification untested in every example, including when a linked result verifies the exact archive used.
PROPOSAL: Give the matching preview an explicit passing verification verdict while keeping the old native invocation's new behavior untested. Include an exact-archive verification failure so the proof distinguishes a failed check from missing or unrelated evidence.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary lines 40-42, Design lines 89-92, Design / Evidence examples lines 100-104, Test Plan AC-01, Sources / PR #263 and maintenance record
EVIDENCE: The Owner summary points to the PR for the historical transitions and calls missing observations “unverified.” The PR description reports the earlier `0.44.1` to `0.44.2` trial. The trial for the commits named in Design is the `0.44.2` to `0.44.3` transition in `docs/internal/maintenance/codex-plugin-version.md:68-74`. This revision calls the missing observations “untested” in the historical example. [PR #263](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: Link the Owner summary directly to the refreshed trial in the maintenance record and use “untested” there for missing observations.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope lines 59-62, Design lines 67-96, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: AC-01 says missing or unsupported paths remain visible. Scope lets the feature plan define the trial, and Design asks for verdicts on relevant paths without checking that the plan lists them. A bootstrap change whose plan lists only an upgrade using a cached binary can pass the checklist with no verdict for the affected first-download path. The current download example supplies a download record to assess.
PROPOSAL: Have the maintainer identify the affected clients and paths from the change and its accepted contract before reading the test record. Check that an applicable path omitted from the plan still appears as untested and that an unsupported path carries its stated reason.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 40-42 and Background lines 46-49, Design lines 69-77 and 89-92, Design / Evidence examples lines 100-104, Test Plan AC-01, Sources / PR #263 and maintenance record
EVIDENCE: The PR description reports a `0.44.1` to `0.44.2` trial. The named commits describe the refreshed `0.44.2` to `0.44.3` trial in `docs/internal/maintenance/codex-plugin-version.md:68-74`. Design says to credit the reported transitions and leave registration and provenance untested. It gives no verdict for the native upgrade as a whole, which requires evidence of the same registration under the checklist's own rule. [PR #263](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: Link the summary and example directly to the refreshed trial. Preserve the reported version transition for each CLI and mark the registration-bound upgrade verdict untested where the record lacks that evidence.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary lines 35-37, Design lines 69-77 and 89-92, Design / Evidence examples lines 100-118, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The repository's native trial registers an HTTPS marketplace URL and uses Git `insteadOf` to fetch from a local mirror. The registered URL alone cannot establish that the hosted marketplace was reached. The proof never asks for separate local and hosted verdicts for such a record, so a checklist can pass it while crediting the hosted path. See `tests/vh-adlc/domain-terminology/run.ts:17-18,49-57,80-93,129-132`.
PROPOSAL: Make the proof assess a successful upgrade whose registered HTTPS URL resolves to a local mirror. Require a passing verdict for the evidenced local upgrade and an untested verdict for the hosted path.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary lines 35-42, Scope lines 59-62, Design lines 82-85, Design / Evidence examples lines 105-110 and 129-133, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The examples require the upgraded and recovered operations to read the same representative data. A recovered operation can read those values from an untouched baseline copy even if the record never puts recovery in the condition the feature promises to handle. For example, a clean reinstall can read the original fixture while the promised rollback from a partial migration remains untested.
PROPOSAL: Require the record to show that recovery started from the condition named in the feature's recovery instructions. Where those instructions restore a backup, identify the backup and show that the recovered operation read the restored data.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design lines 72-77 and 86-90, Design / Evidence examples lines 110-114, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: Design asks the maintainer to keep exact retry inputs and repeat an affected check when they change. The proof preserves a failed update followed by a reinstall, but it can pass a checklist that drops the failure when a second native update succeeds. The retry can reuse a marketplace cache or other state left by the failed attempt. The pinned `conventions/test-strategy.md` section on flaky tests requires reporting every retry.
PROPOSAL: Keep the verdict and starting state for each attempt. Check that a successful retry preserves the earlier failure and earns credit only for the starting condition the record establishes.

## Sources

- [Google SRE canarying] explains verifying a limited rollout before promotion.
- [Issue #227], [PR #263] and the [maintenance record] distinguish the reported interruption from later native upgrade trials.
- The [release guide], [plugin management guide] and [release verification guide] supply the existing maintainer and native commands.
- The [Claude Code update reference] explains which installed scope a native update selects.

[Google SRE canarying]: https://sre.google/workbook/canarying-releases/
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[maintenance record]: ../internal/maintenance/codex-plugin-version.md#version-0443
[release guide]: ../internal/releasing.md
[plugin management guide]: ../user-guides/managing-plugins.md
[release verification guide]: ../security/verifying-releases.md
[Claude Code update reference]: https://code.claude.com/docs/en/plugins/cli-reference#which-scope-the-command-updates
