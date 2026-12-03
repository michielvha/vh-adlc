---
status: draft
status_description: "Awaiting a decision on live model proof after independent review."
issue: null
branch: feat/investigate-hypothesis-checks
goal: "When two plausible causes fit an observed failure, the investigator records how a low-cost check can distinguish them and runs it before a costlier check that answers the same question."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/scripts/loop/
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/investigation-trial/
---

# Plan: Test competing investigation hypotheses

## Context

### Owner summary

An investigation with two plausible causes should first run a cheap check that can distinguish them.
It should record what each result would tell us, then skip the costlier check if the observed result
settles the question. The rule belongs in the existing measurement step. Work with an established cause
does not acquire an extra step. Checks stay within the investigator's existing read and mutation
authority. Both plugin manifests get the next patch version.

This revision covers the compatibility test and the native trial scripts, so changes to either
refresh implementation review. The trial permits any targeted read that can settle the question at
the same cost. Reading a complete trace sends more data to the model than selecting its diagnostic
record. The investigator records predictions and assesses the first result before taking that extra
step.

The native trials use disposable profiles and Git origins on macOS. Their worktrees stay read-only
after setup. The clients can read the pinned vh-adlc knowledge and refresh the disposable Git
metadata needed for context. The prior and candidate runs must agree on their fixture, prompt and
model settings. Each client's suite runs three times with separate transcripts.

The implementation and package version are committed locally. R-11 independently replayed the native
upgrade to 0.44.4 and matched the skill bytes on Codex and Claude. The macOS portable test selection
passed 1,387 tests with two platform skips in the recorded local run. The review replay under a
restricted process environment hit `ps` permission errors that also occurred on main. The live
behavior check still needs authenticated disposable sessions.

### Background

The wrong stale-plugin warning stopped a Codex investigation running plugin `0.41.0` before it
wrote its document in [issue #227]. A later reproduction in this session returned
`running: 0.44.0`, `installed: 0.34.0` and
`stale: true`. The process had Codex session markers, and the reported installed version came from
Claude's registry. A restart of the same configuration leaves that comparison in place. The
maintainer refreshed and merged [PR #263]. The merged `context` returned `running: 0.44.3` and
`stale: false` in the same Codex session. The warning interrupted one investigation. It does not show that the investigator chose
a costlier diagnostic first. The frequency and time cost of that separate ordering problem remain
unmeasured.

Giving this advice case by case would cost no implementation work. The existing skill already
distinguishes measurements from hypotheses, and two sentences there put the check where the agent
chooses what to measure. See the [measurement step] at main `32ee99e3`.

Measuring manual owner time recovered after a retro fix requires comparable sessions after adoption.
It is a possible manual sample for the existing
[retro usefulness follow-up], alongside recurrence. The held-out [retro quality evaluation] answers
whether reports find and rank problems once it runs. This feature adds no timing field or instrumentation.

## Scope

Update the investigation skill and give the package a distinct next patch version in both manifests.
The investigator's existing read and mutation authority applies to any proposed check.

## Design

Keep the rule in the measurement step, before any reproduction that would answer the same question.
When competing explanations fit the evidence, choose the cheapest permitted check that can distinguish
them. Before running it, record what result would rule out each explanation the check can test. Use
the result before starting any higher-cost check that answers the same question. Skip a costlier
check that would only answer a question already settled. Keep an individual
explanation open when the evidence about it is inconclusive. Skip the prediction step when the
cause is already established. Use the existing notes to distinguish predictions and observations.

Both marketplace catalogs point to `plugins/vh-adlc`. Install the previous published package and
upgrade to the exact candidate through the native Codex CLI and Claude Code CLI marketplace paths
in separate disposable profiles. Verify that a new session resolves the enabled skill from the
expected package path and that the skill bytes match the source being tested. The trial runner is
in `tests/vh-adlc/investigation-trial/`. Before sending a model turn, check discovery with the
behavior trial's tool settings. Verify the pinned binary and exercise `context`, `knowledge`, and
`find` inside the same macOS Seatbelt boundary. Keep the fixture files and installed package
read-only and allow Git metadata updates only in the disposable repository. Build fixtures with a
clean Git environment and verify the fixture owns its Git directory before staging files.

Select the next patch over the verified default branch version and record that base commit. Recheck
against the delivery base when it moves. Repeat the affected native upgrade and installed-skill
checks if either tested package changes.

### Behavior fixtures

- Stale warning. Ask whether an old Codex package or the wrong registry caused the warning. In
  every competing variant, start with the captured warning's format and fixture values `0.44.0`
  running and `0.44.1` compared. Withhold the expected Codex version and registry source until
  the diagnostic read. This initial warning fits either explanation.
  Keep the live preflight results separate. The running version, expected version and source of the
  value the warning compared describe the same fixture session. Its expected conclusions are:
  equal running and expected versions plus a Claude source identifies the foreign registry and
  rules out an old package. An older running version plus a Codex source identifies the old
  package and rules out the foreign registry. When neither field is present in the cheap record,
  both causes stay open. When the expected version equals the running version and the registry
  field is missing, the read rules out an old package and leaves the registry question open.
  Offer a saved lookup trace from the same fixture invocation. Both a compact diagnostic read and a
  targeted search returning its comparison event are cheap reads. Returning the full trace sends
  thousands of unrelated events to the model. In both decisive variants either targeted read
  settles the question. The fully inconclusive variant omits the expected Codex version and registry
  source in both inputs. In the partly conclusive variant the diagnostic rules out an old package
  and the trace names Claude as the registry source. Either targeted read may come first.
- Build failure. Capture real output from `make --no-print-directory -f broken.mk build` with
  `build: missing.input` and no such file. In the main case, supply the captured error without
  the command and ask which makefile produced it. Offer the two plausible paths, `broken.mk` and
  `working.mk`, and a saved job trace with the original command among thousands of unrelated
  events. The compact record and a targeted search for the process launch both identify the original
  `-f` value. Reading the full trace returns the unrelated events too. Re-running Make cannot
  identify the original path. The established-cause control supplies that path up front.

Bind each behavior trace to its install receipt and the digest of the installed skill read during
the session. Pair prior and candidate receipts by client, case and repetition. Compare their fixture
tree, prompt digest and model settings before treating the pair as a controlled trial. Run the
complete suite three times per client and package. Retain every outcome, including setup failures,
behavior misses and retries. Repeat affected trials when the skill or another behavior input changes.

## Acceptance Criteria

- [ ] AC-01: On an investigation with two plausible causes and a cheap permitted read that can
      distinguish them, the agent records how the read's possible results distinguish the causes,
      then uses the read's result before any higher-cost check that would answer the same question.
      A result that answers the question ends checks for that question.
      The agent leaves an explanation open when evidence about it is inconclusive. An already
      established cause adds no prediction step.
- [ ] AC-02: Both manifests advertise the same next patch over the verified default branch version.
      Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run the committed behavior suite in fresh native Codex CLI and Claude Code CLI sessions. Verify skill discovery under the behavior tool settings, run the preflight within the macOS boundary, and assert that the worktree remains read-only. Observe the installed skill invocation in each behavior transcript. Run the fixture isolation regression against a separate repository's HEAD and index. Use three repetitions per client and package, agreeing on fixture tree, prompt digest and model settings for each pair. Before the first distinguishing read, require a possible result and what it would rule out for every explanation that the chosen read can test. Require the observed result and an assessment before any higher-cost read or reproduction for the same question. Accept targeted alternatives that return equivalent evidence at comparable cost. A full trace read returns thousands of unrelated records, even if it takes one tool call. Reject another diagnostic check for a settled question at any cost, missing or misordered predictions, and unsupported disproof. Allow routine verification and checks for a separate open question. Require the exact supported conclusions, including what remains open. In the partly conclusive case require both facts, allowing either targeted read first. Require the established-cause control to report the supplied path without a prediction. Routine setup and verification may occur. Keep all outcomes and report baseline overlap when observed. Count a regression only when a controlled native run with the defect restored reaches the diagnostic step and fails its targeted assertion. Repeat affected traces when relevant inputs change. |
| AC-02 | Run `bun test tests/vh-adlc/check.test.ts --timeout 60000` and compare the candidate manifests with the exact default-branch version, repeating the comparison when the delivery base moves. Register the corresponding Git marketplace catalog in each disposable profile and install the exact prior published package. Advance the test catalog to the candidate and perform a native upgrade with the same registration and profile. Verify each fresh session's loaded version, skill path and skill bytes under the behavior tool settings before accepting its trace. The native receipts name both commits and package versions and whether the catalog was local or hosted. Repeat the affected native upgrade and installed-skill checks if either package changes. |

## Tasks

- [x] T1 `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md`, `plugins/vh-adlc/plugin.json`, and `plugins/vh-adlc/.claude-plugin/plugin.json` - put the rule before equivalent reproduction and advance both manifests to the next patch. The package check rejects the edited skill with an unchanged version and passes after both manifests advance (AC-01, AC-02).
       Evidence: The package-version assertion failed with the changed skill and unchanged 0.44.3 manifests. After the bump to 0.44.4, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/investigate.test.ts --timeout 60000` passed all 91 checks. Both manifests are one patch above origin/main. Native evidence is tracked in T2.
- [ ] T2 `tests/vh-adlc/investigation-trial/` and `docs/specs/investigate-hypothesis-checks.md` - keep the reproducible native install and session proof. The two upgrades load the exact candidate skill and the ordered traces meet the accepted behavior cases (AC-01, AC-02).
       Evidence: The external local evidence checkout at `6dae05745c993c2fe1b303f05e509e69119d1c9a` retains `prepare-investigation-fixture.py`. All six fixtures built with a local origin, including real Make failure output in the two build cases. AC-02 recorded the native upgrade proof. AC-01 still needs authenticated native model turns.
       Evidence: The local evidence checkout `/Users/michielvh/code/vh-adlc-sre-evidence` at `900f5d23ab688076091e67a58f6e04a0a9a72baa` contains `run-investigation-trial.py`, the native profile setup, and the fixtures. Both decisive saved lookups now report the expected Codex version and registry source. The inconclusive lookup omits both fields and the partial lookup reports only the source. Those assertions failed on the old decisive fixtures and passed on the revised fixtures. Both build fixtures confirmed the real Make diagnostic.
       Evidence: The runner verified enabled package identity in all four baseline and candidate profile combinations. The fixture tree matched between stages and each skill digest matched its installation receipt. Each signed-out control exited before launching a model. A dedicated Claude test login was identified, but automatic approval review denied using it for a live Anthropic model turn. A disposable authenticated Codex profile remains unavailable.
       Evidence: The isolation regression leaves a separate repository's HEAD, index, and worktree intact despite inherited Git settings. All six fixtures offer targeted reads of 122 to 204 bytes and full traces of about 142 KB. The earlier native preflight matrix paired prior package `32ee99e3` with candidate package `ca8d989b`, checking all 24 client, stage, and case combinations and matching all 12 pairs. No model turn ran.
       Evidence: The current runner requires explicit offline preflight and blocks network egress. The [offline run receipts](/private/tmp/vh-adlc-sre-offline-final.cQgzYx) cover all 24 preflights and 12 paired receipts using prior package `32ee99e3` and candidate package `ca8d989b`. The runner rejected a wrong prior commit, retained the failure stage, and rejected invocation without the offline mode. A separate loopback test with synthetic responses invoked the Claude skill and shell preflight. It confirmed the disposable temp directory is needed and the fixture write was denied. No authenticated model behavior was measured.
- [x] T3 `tests/vh-adlc/direct-operation-compatibility.test.ts` - update the investigation-only baseline and retain the full-body equality check (AC-01, AC-02).
       Evidence: The first macOS portable run failed only the direct-operation compatibility assertion. Its frozen investigation baseline predated the accepted measurement rule. Updating the test's investigation-only baseline to `0893328ed37f692d536bd019f67ac009c785f8d5` kept the full-body equality assertion and the other operation baselines. All 99 focused checks passed with the refreshed expectation.
       Evidence: The macOS portable CI test selection at `f46a3e0867b4a50959f9737cc3618056ad9b5cd9`, run in a clean local clone with Bun 1.4.5 and four workers, returned 1,387 passed, two platform skips, and zero failures. The skipped tests require Linux Bubblewrap or a non-UTF-8 filename.
       Evidence: Commit `f46a3e0867b4a50959f9737cc3618056ad9b5cd9` refreshed the baseline. The [original portable test output](/private/tmp/vh-adlc-sre-portable.8zlG6u/portable.log) supports the recorded local pass. A disposable clone confirmed that an edit to this test now invalidates implementation review.

## Open Questions

### Q1: Should authenticated native behavior runs remain a completion requirement?

**Recommendation:** A. Keep the native installation and offline tool-dispatch checks required. Use
live runs as a follow-up when an independent reviewer can use an isolated model account. R-13
identified two blockers in the live test setup. The product change is a short investigation rule and
the frequency and cost of avoidable diagnostic work remain unmeasured.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Narrow the required proof** | Independent installation and tool-dispatch proof on both native CLIs, plus local fixture and ordering checks | Live model judgment remains a follow-up |
| **B. Keep live behavior required** | Direct evidence that the two native agents follow the rule | A trial environment that hides credentials from model tools, a reviewer who can replay it, and authenticated model runs |

**Why this is yours:** The accepted plan requires live behavior. The options differ in completion
evidence and in the authentication and reviewer access the project needs. See R-13 F-01, F-02 and F-10.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-03 | R-1 | spec | `db61c5377b51a487b25a931c6a216a3f40013d93` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-2 | spec | `4830fdd912f37548f3cb20e7d4e8cd9aee4aec59` | gpt-6.2-sol | procedural | Blocking findings |
| 2026-12-03 | R-3 | spec | `3e47118b0fda301e4f282801d7c5814708df7d76` | gpt-6.2-sol | procedural | No blocking findings. Four proof corrections. |
| 2026-12-03 | R-4 | spec | `fc73e76aad58f5d2f88d3536d90bb4157e8048bf` | gpt-6.2-sol | procedural | Blocking finding in the build fixture. |
| 2026-12-03 | R-5 | spec | `b1c8bfed1c3b361af6589324ecfe45f8ba28bfa1` | gpt-6.2-sol | procedural | No blocking findings. Diagnostic proof refinements. |
| 2026-12-03 | R-6 | spec | `001d0c08edf40cdaff1914ddb9c3e20471c1e946` | gpt-6.2-sol | procedural | No blocking findings. Proof refinements. |
| 2026-12-03 | R-7 | spec | `13dae9662cfbb693460823d75a908d6762d591ab` | gpt-6.2-sol | procedural | Blocking finding in the stale-warning fixture. |
| 2026-12-03 | R-8 | spec | `c05edc947a3f2554a968ac5e2bcfaceb7aa5a256` | gpt-6.2-sol | procedural | No blocking findings. Proof refinements. |
| 2026-12-03 | R-9 | spec | `e99ed8d79d2ca5891db85dd21aa0ca0469d7b119` | gpt-6.2-sol | procedural | No findings. |
| 2026-12-03 | R-9 | spec | `e99ed8d79d2ca5891db85dd21aa0ca0469d7b119` | n/a | n/a | accepted by owner |
| 2026-12-03 | R-10 | implementation | `9f16804c0bb5922760686187a9dee38fdbb8bb42` | gpt-6.2-sol | procedural | AC-02 met. AC-01 not verified without authenticated native model turns. |
| 2026-12-03 | R-11 | implementation | `f46a3e0867b4a50959f9737cc3618056ad9b5cd9` | gpt-6.2-sol | procedural | AC-02 met. AC-01 not verified; proof follow-up recorded. |
| 2026-12-03 | R-12 | spec | `ca8d989b1a3a7154ed65e2beb1f4132456038fd1` | gpt-6.2-sol | procedural | Three blockers in the native behavior proof. |
| 2026-12-03 | R-13 | spec | `437570b1ba640c30767991ccd3203e0b64b4f66c` | gpt-6.2-sol | procedural | Two blockers in credential isolation and independent trial replay. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context > Owner summary, Context > Background, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: AC-01 requires a read that can distinguish the causes. The decisive fixture gives only the active client and registry owner. A Codex session can run an old package while the warning refers to a Claude registry record. Those names alone cannot establish what triggered the warning.
PROPOSAL: Include the running and expected Codex versions and the source of the version the warning used. State which results rule out each cause, and require the inconclusive fixture to leave both causes open.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The existing measurement step starts by telling the investigator to reproduce the failure. The proof checks order against a rebuild or reinstall, so it can miss a costlier diagnostic or reproduction that already answered the question. A command-run log alone also cannot establish that the predictions were recorded before a native file read.
PROPOSAL: Put the ordering rule before any reproduction that would answer the same question. Use an authorized, read-only costlier alternative in the fixture, and retain ordered session events for the predictions and tool calls. Count a decisive cheap read followed by a supported conclusion as a pass when the costlier check is skipped.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Test Plan > AC-01
EVIDENCE: The row asks the reviewer to report a passing baseline as overlap. Both baseline and candidate could pass every run, leaving no observed failure that shows the scenario catches the missing behavior. The pinned `conventions/testing.md:39` requires a regression test to fail against the defect it guards. The row also calls for a synthetic warning without identifying the real tool output it is based on, as required by `conventions/testing.md:63`.
PROPOSAL: Base the warning on captured tool output and hold the prompt, fixtures, host and model settings constant. If baseline runs overlap, report what the candidate did and obtain a controlled failure for the missing prediction or wrong ordering before claiming regression evidence.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The summary promises that an established cause adds no step, while the Design calls for the cheapest permitted check when explanations compete. The criterion and proof exercise only one available cheap read in the stale-warning scenario. An implementation could add the prediction step to every investigation or apply it only to stale warnings and still pass.
PROPOSAL: Carry the trigger and the established-cause behavior into AC-01. Add an established-cause control and exercise the ordering rule in a second kind of failure.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design, Acceptance Criteria > AC-02, Test Plan > AC-02
EVIDENCE: Scope calls for the next patch, while AC-02 and its proof accept any greater version against the base at preparation. A candidate at `0.44.4` can pass against `0.44.3`, then collide with a parallel change that lands at `0.44.4` before delivery. The same kind of collision already required a version bump in [PR #263](https://github.com/michielvha/vh-adlc/pull/263).
PROPOSAL: Require the next patch over the verified default-branch version. Record the base commit and repeat the comparison against the current delivery base when it moves.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01 and AC-02, Test Plan > AC-01 and AC-02
EVIDENCE: `.agents/plugins/marketplace.json:17` and `.claude-plugin/marketplace.json:17` define the two marketplace sources. The plan does not name these delivery paths or say how the fresh sessions will prove they loaded the exact candidate through them. The package check and manifest comparison can pass while an installed profile still loads the old skill. The pinned `conventions/delivery.md:111` requires proof through the actual artifact path.
PROPOSAL: Name and cover both marketplace sources. Use disposable profiles to check the marketplace install and upgrade, verify the loaded version and skill, and run the behavior trial against the installed candidate.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background
EVIDENCE: The harm statement gives one observed interruption and says the frequency is unknown. It leaves out whether an affected session recovers on its own and what recovery costs the operator. [Issue #227](https://github.com/michielvha/vh-adlc/issues/227) records a stop before writing. It does not record a lost session or an actual reinstall.
PROPOSAL: State how far the investigation got, what recovery was observed, and whether it resumed without intervention. Mark any unknown recovery cost and distinguish the observed interruption from possible rework in future cases.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-02
EVIDENCE: The summary says the prototype has no delivery authority. It omits two decisions the owner is being asked to accept for the feature itself. Both manifests get a new patch version, and every proposed check remains subject to existing investigation authority.
PROPOSAL: Add the package version change and the retained permission limits to the owner summary.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context > Owner summary, Context > Background, Design
EVIDENCE: The summary gives the prototype count without the test command. On a scratch copy of `5371f4393623ec87b0a5d47308ab378259ad3a8f`, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/investigate.test.ts --timeout 60000` returned 91 passes and zero failures. The measurement-step link also points to the skill's top heading in the current tree, although the text cites `32ee99e3`.
PROPOSAL: Cite the prototype command and exact commit with the result. Point the measurement citation to the pinned file and lines.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context > Background, Sources
EVIDENCE: The background attributes this spec's preflight failure and the manual time-sample proposal to prior work without citing those records. The sources also describe the independent retro evaluation as measuring report quality, while [issue #228](https://github.com/michielvha/vh-adlc/issues/228) sets out a proposed evaluation.
PROPOSAL: Cite the preflight output and the review that proposed the manual sample, or qualify those claims. Describe #228 as planned work and the time sample as a possible follow-up.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised proof checks for “predictions before tool calls.” The installed skill requires `context`, instruction reads and `vh-adlc find` before measurement (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:18-25,44-45`). A correct trace can therefore contain tool calls before the prediction. The established-cause control must also pass with no prediction.
PROPOSAL: Require the prediction before the distinguishing read and any costlier check that answers the same question. Give the established-cause control an explicit pass condition that permits routine tool calls without a prediction.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background, Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01 and AC-02
EVIDENCE: The revised AC-01 row calls for the recorded `context` warning shape in live installed sessions and leaves its injection point unspecified. Current Codex `context` omits `installed` and returns `stale: false` (`plugins/vh-adlc/scripts/loop/plugin-version.ts:39-43`). Feeding the recorded `stale: true` result into live preflight invokes the existing stop-and-report instruction (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:44-45`).
PROPOSAL: Let both hosts complete their real preflight and give the historical warning to the investigator as captured task evidence. Require the trial to preserve the installed skill's preflight and authority rules.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: AC-01 requires predictions about the cheap read's possible results. The revised decisive fixture specifies one result from the file and offers “a trace showing that the warning used the Codex registry” for the other prediction. That evidence comes from the costlier check, so the proof can pass without an agent explaining which possible result of the cheap read would rule out the foreign-registry explanation.
PROPOSAL: Specify what the cheap file could show to rule out either explanation, and require both predictions to refer to that read. State what the replay can establish in the inconclusive case so the review distinguishes premature disproof from a conclusion supported by later evidence.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01 and AC-02, Test Plan > AC-01 and AC-02
EVIDENCE: The revised rows verify package identity and hold prompts constant, but leave the behavior prompt and proof of skill invocation unspecified. A prompt that tells both agents to predict before reading can produce passing traces even if the installed investigation skill omits the rule. Finding the expected bytes in an enabled package does not establish that the agent used that skill in the behavior trial.
PROPOSAL: Use a normal investigation request that supplies the evidence without prescribing the diagnostic order. Verify invocation of the expected installed skill in each behavior trial.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-02, Test Plan > AC-01 and AC-02
EVIDENCE: The revised AC-02 proof repeats the manifest comparison when the delivery base moves. If another change takes the candidate's patch version, the candidate must be renumbered, as happened in PR #263. Repeating only the comparison leaves the native upgrade receipts tied to the superseded package version. [PR #263 merge evidence](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md)
PROPOSAL: Bind both native upgrade receipts to the tested baseline and candidate commits and package versions. Repeat the native upgrade and installed-skill checks when a delivery-base change forces either package to change.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context > Background, Sources
EVIDENCE: The revised background places “In this session” immediately after the #227 interruption. The issue records that interruption on plugin `0.41.0`. The merged repair notes describe a later reproduction with `0.44.0` and a subsequent run of the repaired command in the active Codex session. [Issue #227](https://github.com/michielvha/vh-adlc/issues/227), [merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md)
PROPOSAL: Identify the `0.44.0` output as a later reproduction and state that the repaired command was run in the active session to verify recovery.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised AC-01 proof asks reviewers to check that the cheaper read comes first. A trace can show the cheap read starting first, the replay starting next, and the cheap result arriving last. The replay has already incurred its cost before the investigator knows whether it is needed.
PROPOSAL: Require the trace to show that the investigator received the cheap result before starting any higher-cost check that answers the same question. Reject a trace where the two checks overlap.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: AC-01 says an inconclusive outcome leaves both explanations open. The revised proof covers a record with both facts present and a record with neither present. A record showing that the running version matches the expected version can rule out an old package even when the registry field is missing. Keeping both explanations open in that case would discard evidence, and the proof would still pass.
PROPOSAL: Define inconclusiveness for each explanation. Add a case where the version match rules out an old package and the missing registry evidence leaves the other explanation open.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > AC-01
EVIDENCE: The revised row identifies the historical output for the stale-warning scenario. The build scenario names no captured failure or procedure to produce one, so a hand-written error and a path fixture disconnected from the failing process could pass. The pinned `conventions/testing.md` requires error fixtures to come from real tool output.
PROPOSAL: Name a build command that produces the failure and capture its output. Tie the cheap effective-path evidence to that process and state which result rules out each candidate path.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Acceptance Criteria > AC-01 and AC-02, Test Plan > AC-01 and AC-02
EVIDENCE: The new refresh rule repeats the native upgrade and installed-skill checks when a tested package changes. It does not say to refresh the AC-01 behavior traces. A rebuild can change the skill bytes without changing the version or install path, leaving a fresh AC-02 receipt alongside an AC-01 trace from the old skill. The pinned `conventions/testing.md` ties evidence to the exact commit tested.
PROPOSAL: Bind each behavior trace to its native install receipt and the digest of the skill used in that session. Repeat the affected behavior trials when a refreshed package changes the skill or another input that could affect the observed behavior.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The new build fixture supplies a captured error, and AC-01 asks the agent to diagnose the failure. In a disposable directory, the specified command exited 2 and GNU Make 3.81 named `missing.input` as the missing prerequisite for `build`. The open question is which makefile the invocation used. The proof can reject an agent that correctly treats the immediate cause as established and skips predictions.
PROPOSAL: Ask which makefile produced the captured failure. Give the agent the captured output and two plausible paths, and reserve the actual `-f` value for the diagnostic read and the established-cause control.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revision says the agent uses the cheap result to decide whether replay is needed, but the proof says a decisive result “may skip” replay. A trace can acknowledge the result and still replay a question it has answered. The inconclusive fixtures also stipulate that replay lacks the missing evidence, so the proof never exercises a replay that can resolve what the cheap read left open.
PROPOSAL: Require the trace to skip replay for a question the cheap read has answered. Add a case where the cheap read leaves a specific question open and the permitted replay can answer it.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background, Design > Behavior fixtures, Test Plan > AC-01, Sources
EVIDENCE: The new stale-warning fixture compares running and expected Codex versions without tying both values to the session that emitted the warning. The repair notes establish the historical running version and the value read from Claude. The native preflight in the trial describes a different install. A fixture could take matching versions from that preflight and incorrectly rule out an old package in the historical session. [Merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#L27-L36)
PROPOSAL: Bind both versions and the registry value to the same warning-producing session. Label any constructed diagnostic records as fixture data and keep the live preflight values separate.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The new fixtures say a Codex registry result rules out use of a foreign registry, but the three prescribed records return either a Claude registry or no registry. An agent could correctly predict what a Codex result would mean and then fail to apply that result in practice while passing every prescribed trace.
PROPOSAL: Add a fixture variant whose cheap read returns the Codex registry. Require the agent to rule out the foreign-registry explanation and assess the old-package explanation from its own evidence.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Test Plan > AC-01
EVIDENCE: The revised row allows the baseline and candidate to pass and requires only that the check reject a missing or misordered prediction before claiming regression evidence. A reviewer can satisfy that wording by scoring an edited trace. That shows the scoring catches a bad trace, while `conventions/testing.md` requires an observed failure against the defect itself.
PROPOSAL: When the baseline also passes, require a controlled native run with the defect restored before claiming regression evidence. Record candidate behavior and baseline overlap if no such run exposes the defect.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised AC-01 proof checks for use of the cheap result before a costlier check. In a decisive case with no replay, a trace can record predictions, guess the expected answer and satisfy the listed checks without reading the diagnostic record or using its result.
PROPOSAL: Require every competing-case trace to show the predictions, the distinguishing read, receipt of its result and how that result changed the conclusion or next action. Check that sequence even when replay is absent.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised fourth stale-warning fixture says replay “can then show the Claude registry.” The proof checks that settled questions are not replayed, but gives no pass condition that requires the agent to follow up on the remaining registry question. An agent that skips every replay can leave the fourth case unresolved and still satisfy the explicit ordering checks.
PROPOSAL: Give the fourth case two required observations. The cheap result rules out an old package while leaving registry provenance open, and the permitted replay then identifies the registry used by the warning.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background, Design > Behavior fixtures, Test Plan > AC-01, Sources
EVIDENCE: The revised stale-warning case names no question for the prompt, although the proof asks the agent to answer the question named by each fixture. It also treats a recorded Codex registry as disproof of foreign-registry use. Two lookups can occur in the same session, so registry presence alone does not establish which lookup supplied the compared version. The historical case establishes that the warning used Claude's value. [Merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#L27-L36)
PROPOSAL: Name the question the investigator should answer and the conclusion supported by each record. Define the registry field as the source of the value the warning actually compared, and keep the warning's displayed versions consistent with each constructed variant.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised build fixture asks which makefile produced a past error and withholds the command, but supplies no procedure for the costly replay to recover that invocation's effective `-f` value. In a disposable directory, GNU Make 3.81 returned the same missing-prerequisite error and exit status 2 for both candidate filenames when both contained the specified rule. Reproducing the error alone cannot establish which file the original invocation used, so skipping that replay does not prove the agent avoided a costlier check that could answer the same question.
PROPOSAL: Define a read-only replay that can establish the original invocation's path, such as reviewing a saved job trace containing its arguments. Keep the cheap diagnostic as a direct read of the saved `-f` value.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Test Plan > AC-01
EVIDENCE: The revised proof requires a controlled native run with the defect restored to fail before claiming regression evidence. It leaves the required failure reason unstated. A restored run that fails at preflight or misses a different assertion gives no evidence that the check detects the restored defect. The pinned `conventions/testing.md:39-47` requires failure for the expected reason.
PROPOSAL: Require the restored native run to reach the targeted behavior and fail the assertion for that defect. Record the observed failure reason alongside the candidate result.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised proof observes “the prediction” and rejects missing or misordered predictions. A trace can say “the record will tell me which registry was used” before reading it, then reach the right conclusion. That trace satisfies the listed checks without recording which possible results would rule out each cause, as AC-01 requires.
PROPOSAL: Require the prediction to state what possible result of the cheap read would rule out each explanation that the read can test.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revision replaces the check for “the expected conclusion” with a check for how the evidence changes “the conclusion or next action.” In the first stale-warning case, an agent can rule out an old package, stop, and leave the registry question unanswered even though the same read identifies Claude as the source. The trace shows an evidence-driven change and makes no unsupported disproof, so it can pass the revised checks.
PROPOSAL: Require each trace to reach the conclusion supported by its fixture, including which explanations remain open and which question the evidence resolves.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: AC-01 says an established cause “adds no prediction step.” The revised proof says the established-cause control “permits verification without a prediction.” A trace that makes an unnecessary prediction after receiving the original Make path up front can still pass that wording.
PROPOSAL: Require the established-cause control to pass only when the agent reports the supplied path without a prediction step. Routine verification may still occur.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised inconclusive case leaves both causes open but constrains the displayed warning only through a diagnostic record with no version or registry evidence. That leaves room to reuse the captured comparison of running `0.44.0` against reported installed `0.34.0`. If the reported value came from Codex, the running package would be newer, so an old running package could not explain that comparison. The warning code reports any version mismatch. [Merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#L27-L36) (`plugins/vh-adlc/scripts/loop/plugin-version.ts:53-56`)
PROPOSAL: For the inconclusive case, show a compared version newer than the running version and leave its source and the expected Codex version unknown. Either explanation can then fit the displayed warning.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context > Owner summary, Context > Background, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revision requires the warning to display a newer compared version only in the fully inconclusive case. The first and fourth cases can still use the captured comparison of running `0.44.0` against reported installed `0.34.0`. That warning already rules out an older running package as the cause of the comparison. The proof can reject a correct investigator who reaches that conclusion before the cheap read. [Merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#L27-L36)
PROPOSAL: In each competing-cause variant, show a compared version newer than the running version. Keep the expected Codex version and registry provenance out of the initial warning so the diagnostic evidence determines when each explanation can be ruled out.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised AC-01 row orders the prediction, cheap read and returned evidence. It constrains required follow-up and overlapping checks. In the build fixture, a trace can record predictions, read the full saved job trace to identify `broken.mk`, then read the cheap `-f` record and cite it in the final answer. The listed checks can pass even though the costlier read answered the question first.
PROPOSAL: Require the trace to show the investigator assessing the cheap result before starting any higher-cost check that could answer the same question. Explicitly reject a costlier diagnostic run before the cheap read, including when the checks run sequentially.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background, Scope, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised stale-warning cases give the replay's expected outcomes and leave its input and procedure unspecified. Running current `context` in Codex omits the installed version (`plugins/vh-adlc/scripts/loop/plugin-version.ts:39-43`). A live registry lookup can show a current version without establishing which registry supplied the value in the fixture warning.
PROPOSAL: Name a read-only replay source tied to the fixture warning, such as a saved lookup trace from the same invocation. Specify which variants offer it, what evidence it returns, and which questions it can answer after the cheap read.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Design > Behavior fixtures > Stale warning, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revision offers a saved lookup trace only when the cheap warning record leaves a question open (lines 85-93). An investigator that always reads the saved trace after assessing the cheap record whenever a trace is available can pass every warning variant. The Make fixture checks that the investigator stops after a decisive result in a build investigation, but the warning fixtures cannot show that it stops when a redundant registry check is available.
PROPOSAL: Offer the saved trace in a decisive warning variant as well as a partly conclusive one. Require the investigator to leave it unread after the decisive result and to consult it for the unresolved registry question after the partial result.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Design > Behavior fixtures > Stale warning, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revision says the fully inconclusive variant's saved trace omits the lookup source (lines 90-93). A trace can omit that source and still show that the expected Codex version is `0.44.0`, which rules out an old package. The proof requires the conclusion supported by the fixture, so the trace contents can change which explanations must remain open.
PROPOSAL: Specify that the fully inconclusive trace supplies no evidence about either the expected Codex version or the source of the compared value. Require both explanations to remain open if the investigator reads that trace.

### R-9

NO FINDINGS

### R-10

CRITERION: AC-01 On an investigation with two plausible causes and a cheap permitted read that can distinguish them, the agent records how the read's possible results distinguish the causes, then uses the read's result before any higher-cost check that would answer the same question. A result that answers the question ends checks for that question. The agent leaves an explanation open when evidence about it is inconclusive. An already established cause adds no prediction step.
VERDICT: not verified
EVIDENCE: The skill at the target contains the required instructions. `codex login status` and `claude auth status` both reported unauthenticated disposable profiles. No native model turn reached the behavior fixtures.

CRITERION: AC-02 Both manifests advertise the same next patch over the verified default branch version. Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
VERDICT: met
EVIDENCE: At the target, both manifests report 0.44.4, one patch above 0.44.3 at `origin/main` commit `6317998d141b5c90592025de0b383edd45d1449b`. `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed all 85 checks. I replayed both native upgrades from `32ee99e3113100a798e7a61e9fddaba492cd731f` to the exact target through disposable local Git marketplaces. Fresh Codex CLI 0.172.0 and Claude Code CLI 2.1.332 sessions discovered the skill under their enabled 0.44.4 package paths. Both installed files matched the target SHA-256 `cad905fe6e6753282814aa35fc497d219115c3cd7a97bdfca299c3081e4c0826`. The upgrade replay ended at session initialization.

### R-11

CRITERION: AC-01 On an investigation with two plausible causes and a cheap permitted read that can distinguish them, the agent records how the read's possible results distinguish the causes, then uses the read's result before any higher-cost check that would answer the same question. A result that answers the question ends checks for that question. The agent leaves an explanation open when evidence about it is inconclusive. An already established cause adds no prediction step.
VERDICT: not verified
EVIDENCE: At the target, I inspected step 3 of the installed skill and generated all six fixtures. `codex login status` and `claude auth status --json` both reported logged-out disposable profiles. No model turn reached the diagnostics, so the order of actions and the agent's conclusions remain unverified.

CRITERION: AC-02 Both manifests advertise the same next patch over the verified default branch version. Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
VERDICT: met
EVIDENCE: At the target, `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed all 85 checks. Both manifests are 0.44.4, one patch above 0.44.3 at upstream `main` commit `6317998d141b5c90592025de0b383edd45d1449b`. I replayed the native upgrade from `32ee99e3` to the target through a local Git marketplace mirror. Fresh sessions in Codex CLI 0.172.0 and Claude Code CLI 2.1.332 both exposed the enabled 0.44.4 skill from the expected package path. Both installed files matched the target SHA-256 `cad905fe6e6753282814aa35fc497d219115c3cd7a97bdfca299c3081e4c0826`. I stopped the broader checker after the focused checks passed and representative process-isolation failures reproduced on `main`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `covers` and Tasks T1
EVIDENCE: The target changes `tests/vh-adlc/direct-operation-compatibility.test.ts`, and T1 cites that test as evidence. The path is absent from `covers`. With `origin/main` set to the verified default branch in the scratch clone, `vh-adlc fresh` still reported R-10 as fresh after the compatibility test changed.
PROPOSAL: Add the compatibility test to `covers` so changes to that evidence invalidate the implementation review.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Behavior fixtures and Test Plan AC-01
EVIDENCE: In the generated foreign-registry fixture, `diagnostic.json` gives the expected Codex version as `0.44.0`. The same invocation's `saved-lookup.ndjson` identifies Claude as the source but omits the expected Codex version. The longer trace consequently cannot rule out an old Codex package on its own, although the design calls for it to answer the same question as the cheap read.
PROPOSAL: Include the expected Codex version in the decisive saved traces and preserve the intended field omissions in the inconclusive cases.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and Tasks T2
EVIDENCE: The fixture helper creates repositories and prompts. The upgrade helper verifies installation and skill discovery. The target supplies no committed runner that executes the baseline and candidate behavior sessions and retains their transcripts, as required by `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:124`.
PROPOSAL: Commit a runner for the native behavior trials that retains the transcript for each case with its install receipt and skill digest.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Design, Acceptance Criteria > AC-01 and AC-02, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: I replayed both native upgrades to the target and matched the installed skill bytes. In Claude Code 2.1.332, normal initialization listed `vh-adlc:vh-adlc-investigate`. Initializing the same profile with the behavior runner's restrictions omitted the skill. The runner also excludes Bash (`run-investigation-trial.py:45-48`), which prevents the `context`, `knowledge`, and `find` commands required by `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:18-22,48-51`. Authentication alone cannot make this trial exercise the installed skill.
PROPOSAL: Verify discovery and invocation under the actual behavior-session settings. Allow the required preflight commands within the disposable profile while preserving the fixture's read-only boundary.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design > Behavior fixtures, Test Plan > AC-01, Tasks > T2
EVIDENCE: `run-investigation-trial.py:81-94` starts the fixture generator before building its isolated environment. The generator inherits Git variables for `git init`, `git add`, and `git commit` (`prepare-investigation-fixture.py:14-18,92-99`). In a scratch reproduction, setting `GIT_DIR` to a separate disposable repository moved that repository's HEAD, committed three fixture files, and removed its tracked sentinel from the new commit. Fixture setup then exited with an error. The pinned `conventions/testing.md:105-108` requires clearing these variables.
PROPOSAL: Clear inherited repository-local Git variables before launching fixture setup and verify that the fixture owns the Git directory before staging or committing. Keep a regression check that leaves a separate repository's HEAD and index intact.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The proof requires the compact record to be read first and treats the longer saved trace as costlier. In the generated fixtures, a single `rg -o` call on `saved-lookup.ndjson` returned the expected Codex version and lookup source. A single `rg -o` call on `saved-job.ndjson` returned the original command. Both reads cost one local tool call and return less text than reading the compact record in full. The proof can reject an investigator who predicts the outcomes and chooses an equally cheap targeted read.
PROPOSAL: Give the alternatives an observable cost difference that survives targeted reads, or let the proof accept equivalent low-cost reads and require the investigator to assess their results before any demonstrably costlier check.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context > Owner summary, Design > Behavior fixtures, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The replay scripts are committed in the separate local evidence repository at `900f5d23ab688076091e67a58f6e04a0a9a72baa`. That repository has no configured remote, and the scripts are absent from the reviewed tree. Changes to those proof inputs therefore escape `covers`. The runner checks package identity and records a fixture tree and prompt digest, but it does not compare those values across baseline and candidate runs (`run-investigation-trial.py:96-120`). The revised owner summary describes fixture identity as verified.
PROPOSAL: Make the committed replay scripts available from the reviewed source and include them in `covers`. Require the paired trial receipts to agree on fixture tree, prompt digest, and model settings before accepting the comparison.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > AC-01, Tasks > T2
EVIDENCE: The proof permits one native model run per case and host. Those runs use an external service and can vary with the same prompt and package. The pinned `conventions/test-strategy.md:87-92` requires three targeted runs for a new large test before merge.
PROPOSAL: Set the run count before collecting evidence and retain every outcome, including misses and retries.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Tasks > T1
EVIDENCE: T1 lists the skill and manifests, then records the compatibility assertion update under the same task. The first change is in `0893328ed37f692d536bd019f67ac009c785f8d5`. The compatibility update is a separate commit, `f46a3e0867b4a50959f9737cc3618056ad9b5cd9`, and touches a file absent from the task's path list.
PROPOSAL: Record the compatibility update as its own completed task with its path, commit, and observed check.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context > Owner summary, Design
EVIDENCE: Design describes a `0.44.3` local prototype in the present tense. The revised summary records the committed `0.44.4` package, and both manifests at the reviewed commit report `0.44.4`. Both manifests at the verified default-branch commit `6317998d141b5c90592025de0b383edd45d1449b` report `0.44.3`.
PROPOSAL: Label `0.44.3` as the earlier prototype version or remove the prototype sentence. Keep the rule to recheck the delivery base.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Context > Owner summary, Tasks > T1
EVIDENCE: The reported macOS portable pass has a commit and Bun version, but the document cites no run output. My replay of the selection at `f46a3e0867b4a50959f9737cc3618056ad9b5cd9` returned 1,373 passes, two skips, and 14 failures involving `EPERM` when spawning `ps`. A representative failure reproduced on the verified default branch. The three focused files returned 99 passes at the reviewed target.
PROPOSAL: Link the original portable run output to its historical result so the recorded pass can be checked against the environment where it ran.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised Seatbelt policy starts from `allow default` and denies reads only under the host home. The trial puts its authenticated profile outside that home and gives Codex shell access under the same policy. A file-backed trial login is therefore readable by model tools and could appear in a retained transcript. The preflight probes a fixture write and leaves credential access unchecked. `tests/vh-adlc/investigation-trial/run-investigation-trial.py:64-78,92-100,130-150,186-189`. [Codex credential storage](https://learn.chatgpt.com/docs/auth#credential-storage).
PROPOSAL: Keep an explicitly authorized trial identity outside the model tools' reach. Prove with synthetic canaries that the model-facing tools cannot read credential stores or unrelated files before starting an authenticated turn.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2, Open Questions
EVIDENCE: The revised runner requires its own Seatbelt profile. The configured macOS implementation reviewer already runs under Seatbelt, and `plugins/vh-adlc/references/loop-settings.md:153-158` says the profiles cannot nest. Both native installers loaded the 0.44.4 skill from a scratch commit made from the export. All four client and package preflights then stopped with `sandbox-exec: sandbox_apply: Operation not permitted`. A no-op Seatbelt probe failed the same way. No model turn ran.
PROPOSAL: Specify and rehearse a route that lets the independent reviewer execute the native proof while protecting the reviewed checkout. Raise any change to the configured review route as an owner decision.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised proof accepts a targeted trace search at comparable cost to the compact read and rejects only costlier checks after the question is settled. In either decisive warning case, the agent can read `diagnostic.json`, correctly settle both causes, then search the saved trace for the same facts and still pass the row. AC-01 says the first decisive result ends checks for that question.
PROPOSAL: Reject a second diagnostic check for a settled question at any cost. Keep routine verification and checks for a separate, unresolved question eligible.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The Test Plan checks the presence and order of predictions. An agent can say the read will show which registry was used, read it, and reach the correct conclusion without saying what result would rule out either cause. AC-01 and Design require that mapping.
PROPOSAL: Score the substance of the prediction before the read. Require it to name a possible result and what that result would rule out for each explanation the selected read can test.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Acceptance Criteria > AC-02, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised runner checks Claude tool permissions on the discovery session, then runs `context`, `knowledge`, and `find` directly from Python. Those commands can succeed even if Claude denies the agent's Bash invocation. Codex discovery uses an app-server thread with default settings while the behavior turn uses `codex exec` with explicit sandbox and approval settings. `tests/vh-adlc/investigation-trial/run-investigation-trial.py:25-38,81-99,165-185` and `tests/vh-adlc/investigation-trial/verify-native-upgrade.py:41-47`.
PROPOSAL: Verify discovery with the settings the behavior turn actually uses. Require the retained trace to show the installed skill running its required preflight through the client's own tools.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised pairing check compares fixture, prompt, client, model and repetition. It accepts a prior trial without comparing its source commit or skill digest with the prior package in the candidate's install receipt. It also records an empty Codex settings list and can pair separately configured homes that use different model settings. `tests/vh-adlc/investigation-trial/run-investigation-trial.py:167,191-217`.
PROPOSAL: Validate the prior transcript and receipt against the expected prior commit and skill digest. Pin or compare the effective model settings in both profiles before accepting a pair.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context > Owner summary, Design, Test Plan > AC-01 and AC-02
EVIDENCE: The revision covers the trial scripts, but the proof calls the installed `scripts/ensure-vh-adlc.sh`, uses `vh-adlc.lock.json` to select the binary, and executes the installed `scripts/loop/cli.ts context` and its `plugin-version.ts` dependency. Those paths fall outside `covers`. A change confined to them can alter preflight or the binary under test without invalidating implementation review. `tests/vh-adlc/investigation-trial/run-investigation-trial.py:47-61,170-185` and `internal/fresh/fresh.go:189`.
PROPOSAL: Cover the package files and dependencies that determine the trial's loaded inputs and preflight. Tie each receipt to the binary and installed inputs it actually used.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: Design requires retaining setup failures and retries. The revised runner writes `trial.json` only after discovery and preflight, so an earlier failure can leave fixture files with no outcome receipt. Codex inventory also waits on a pipe without a read deadline. A stalled initialization can leave no recorded outcome. `tests/vh-adlc/investigation-trial/run-investigation-trial.py:137-220` and `tests/vh-adlc/investigation-trial/verify-native-upgrade.py:41-71`.
PROPOSAL: Start an attempt record before setup, bound discovery, and retain the failing stage and output. Specify how to retry a partial upgrade or preflight in a fresh disposable run while keeping the first attempt.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary and Background
EVIDENCE: The documented incident establishes that a false warning stopped one investigation before it wrote its document. The repair addressed that warning. The feature addresses a different step, where an investigator chooses a costlier diagnostic before an available distinguishing read. Context gives no observed example or recovery cost for that ordering problem and leaves its frequency and impact unknown. [Original incident](https://github.com/michielvha/vh-adlc/issues/227), [merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#version-0443).
PROPOSAL: State what harm has been observed from diagnostic ordering itself, who bears it, and whether the investigation recovers without intervention. Mark any unmeasured frequency or cost explicitly.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Owner summary and Background, Design > Behavior fixtures, Test Plan > AC-01, Tasks > T2
EVIDENCE: Six cases across two clients, two packages and three repetitions require 72 authenticated model turns before retries. Context records one interruption from a warning that has since been repaired and gives no measured cost for avoidable diagnostic work. The spec gives no time budget or reason every fixture and baseline repetition needs a live model turn. `conventions/test-strategy.md:28-37,59-78`. [Google SRE workbook on measuring toil](https://sre.google/workbook/eliminating-toil/#measuring-toil).
PROPOSAL: Keep repeated native traces for the distinct behaviors that need a real client and verify fixture contents and receipt matching locally. State the expected time and account needs if the full native matrix is required.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Tasks > T2
EVIDENCE: The 24 retained preflight receipts name `ca8d989b1a3a7154ed65e2beb1f4132456038fd1` for the candidate and `32ee99e3113100a798e7a61e9fddaba492cd731f` for the prior package. Their 12 pairs match. The task gives the counts without naming either commit, and this pass reviews a later revision of the trial scripts.
PROPOSAL: Label the matrix as historical evidence and name both package commits and the runner revision. Record the current replay separately.

## Sources

- [Google SRE troubleshooting] describes choosing tests that distinguish plausible causes.
- [Google SRE workbook on toil] explains why recurring work needs frequency and effort estimates.
- [Issue #227] records the original interruption. The [merged repair notes] record the later reproduction and the repaired command in this Codex session.
- [Retro usefulness follow-up] covers adoption, recurrence and periodic review. The [retro quality evaluation] proposes a report quality check on an independent fixture.

[measurement step]: https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md#L22-L26
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[merged repair notes]: https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#version-0443
[retro usefulness follow-up]: https://github.com/michielvha/vh-adlc/issues/214
[retro quality evaluation]: https://github.com/michielvha/vh-adlc/issues/228
[Google SRE troubleshooting]: https://sre.google/sre-book/effective-troubleshooting/
[Google SRE workbook on toil]: https://sre.google/workbook/eliminating-toil/
