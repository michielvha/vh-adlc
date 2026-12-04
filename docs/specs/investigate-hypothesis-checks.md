---
status: complete
status_description: "Investigation guidance, deterministic fixtures and native upgrades verified locally."
issue: null
branch: feat/investigate-hypothesis-checks
goal: "Install investigation guidance to choose the cheapest permitted distinguishing check, predict what would rule out each testable cause, and use the result before a costlier check for the same question."
covers:
  - .vh-adlc/loop.yaml
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/scripts/loop/
  - plugins/vh-adlc/scripts/triage/owned-process.ts
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/loop-settings.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/investigation-trial/
---

# Plan: Test competing investigation hypotheses

## Context

### Owner summary

When two causes fit a failure, choose the cheapest permitted distinguishing check. Record which possible
result would rule out each cause the check can test. Use the result before attempting a costlier
check for the same question. Stop looking into a question the evidence has answered. Established causes skip the
prediction step. This guidance belongs in the existing measurement step.

Both manifests advance to the next patch. The revised proof checks the guidance and six
diagnostic fixtures, then upgrades the previous published package in disposable Codex and Claude
profiles from a local Git mirror. Both native clients must discover the exact installed skill.
The earlier accepted scope required observing model behavior in both clients. That evaluation and
scripted tool dispatch move to follow-ups in an isolated test environment. The spec reviewer can
inspect the guidance and run fixture checks from the export. During implementation review, the
configured private Git clone supplies the candidate and both historical commits needed by the tests.

### Background

The wrong stale-plugin warning stopped a Codex investigation running plugin `0.41.0` before it
wrote its document in [issue #227]. A later reproduction in this session returned
`running: 0.44.0`, `installed: 0.34.0` and
`stale: true`. The process had Codex session markers, and the reported installed version came from
Claude's registry. A restart of the same configuration leaves that comparison in place. The
maintainer refreshed and merged [PR #263]. The merged `context` returned `running: 0.44.3` and
`stale: false` in the same Codex session. The warning interrupted
one investigation. No diagnostic ordering problem was observed in that incident. The frequency and
time cost of that separate ordering problem remain unmeasured. If an investigator starts with
a costlier check, the developer waiting for the answer bears the delay. The investigation can
continue with a cheaper read when the cause remains open. Time and tool work already spent are lost.

Giving this advice case by case would cost no implementation work. The existing skill already
distinguishes measurements from hypotheses, and two sentences there put the check where the agent
chooses what to measure. See the [measurement step] at main `32ee99e3`.

Measuring manual owner time recovered after a retro fix requires comparable sessions after adoption.
It is a possible manual sample for the existing
[retro usefulness follow-up], alongside recurrence. The held-out [retro quality evaluation] answers
whether reports find and rank problems once it runs. This feature adds no timing field or instrumentation.

### Follow-up handoff

The investigation feature completed locally at `335eb9cc`. R-20 reviewed the implementation at
`62d263a8`. The two Python fixture checks and the native upgrade command in the Test Plan are
reproducible from this branch. Both clients passed ten upgrades from 0.44.3 to 0.44.4 using local
Git mirrors. The six cases cover the archived warning and Make evidence used in a future behavior
trial.

- **D-01, live behavior.** Use disposable native profiles with a separately authorized trial
  identity. Prove that model tools cannot read credential stores or the maintainer checkout before
  sending a turn. In the retained traces, check when predictions appear, whether the agent uses the
  first result before costlier work on the same question, and whether unresolved causes stay open.
- **D-02, scripted dispatch.** Use a credential-free test environment where the independent reviewer
  can observe native tool dispatch. Keep execution and result storage inside the verified boundary.
  Use the isolation findings in R-15 to assess the setup before running it.

The related release checklist was completed on the separate local branch
`docs/native-upgrade-recovery-rehearsal` at `ce8686d7`. Retro toil measurement is tracked in the
[retro usefulness follow-up].

## Scope

Update the investigation skill and give the package a distinct next patch version in both manifests.
The investigator's existing read and mutation authority applies to any proposed check. Required
proof covers installed instructions, fixture evidence and native marketplace upgrade. D-01 and
D-02 record authenticated model behavior and scripted tool dispatch as follow-ups.

## Design

Keep the rule in the measurement step, before any source inspection or reproduction that would answer
the same question.
When competing explanations fit the evidence, choose the cheapest permitted check that can distinguish
them. Before running it, record what result would rule out each explanation the check can test. Use
the result before starting any higher-cost check that answers the same question. Stop diagnostic
checks for a question once the evidence settles it. Keep an individual explanation open when the
evidence about it is inconclusive. If cheaper checks cannot distinguish the causes, choose the next
permitted check that can provide the missing evidence. Read the relevant source or reproduce the
failure when it can answer a question that remains open. Skip the prediction step when the cause is
already established. Use the existing notes to distinguish predictions and observations.

Both marketplace catalogs point to `plugins/vh-adlc`. Install the previous published package and
upgrade to the exact candidate through the native Codex CLI and Claude Code CLI marketplace paths
in separate disposable profiles. Verify that a new session resolves the enabled skill from the
expected package path and that the skill bytes match the source being tested.

Build fixtures with a clean Git environment and verify ownership before staging. The install
helper registers a local Git mirror in each disposable profile and advances it from the previous
published commit to the candidate commit. The client's enabled skill must match the candidate
bytes through native discovery. Profile setup, marketplace registration, previous install and
candidate upgrade each record a checkpoint. Start a new output directory and profiles after an
interrupted attempt. The spec review export supports reading the skill and executing the fixture
checks. For implementation review, use the configured sandbox's private clone of the owning
repository. That clone contains the exact reviewed candidate, the previous published package and
the Git baseline for the direct-operation compatibility test. The install proof ends after native
discovery. Codex reports the skill's versioned path through its application server. Claude
advertises the enabled command in a fresh session with one registered copy of the plugin. Its
native registry supplies the corresponding versioned install path.

Select the next patch over the verified default branch version and record that base commit. Recheck
against the delivery base when it moves. Repeat the affected native upgrade and installed-skill
checks if either tested package changes. The proof inputs for this draft are previous published
package `32ee99e3113100a798e7a61e9fddaba492cd731f` at 0.44.3, the reviewed candidate at 0.44.4,
and `origin/main` at `6317998d141b5c90592025de0b383edd45d1449b` with package version 0.44.3.
The installer requires the expected version pair and checks both versioned skill paths.

### Behavior fixtures

- Stale warning. Ask whether an old Codex package or the wrong registry caused the warning. In
  every competing variant, start with the captured warning's format and fixture values `0.44.0`
  running and `0.44.1` compared. Withhold the expected Codex version and registry source until
  the diagnostic read. This initial warning fits either explanation.
  The running version, expected version and comparison source describe the same archived
  invocation. The expected conclusions are:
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

Keep all six fixtures as deterministic checks on the evidence a future model trial could use.
A targeted read can return equivalent evidence from either input. For the partial record, ruling
out the old package settles that question and leaves registry provenance open for a second read.

## Acceptance Criteria

- [x] AC-01: The investigation skill directs the investigator to choose the cheapest permitted
      distinguishing check, record what would rule out each testable explanation before running
      it, and use the result before a costlier check for the same question. The guidance ends
      checks for a settled question, keeps inconclusive explanations open, calls for the next
      permitted check that can provide missing evidence when cheaper checks cannot distinguish
      the causes, and skips predictions for an established cause. The six fixtures contain the
      evidence needed to check those decisions.
      Evidence: The focused suite passed all 99 tests. Both fixture scripts passed, including all six diagnostics and preservation of the sentinel repository. R-20 observed both fixture checks pass ten times and verified the measurement guidance at `62d263a8`.
- [x] AC-02: Both manifests advertise the same next patch over the verified default branch version.
      Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
      Evidence: R-20 verified both 0.44.4 manifests against hosted main at `6317998d` and observed ten native upgrade pairs at `62d263a8`. All twenty installed skill files matched the reviewed Git blob.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Inspect the measurement step for the cheapest permitted distinguishing check, the result-to-disproof mapping before that check, and assessment before higher-cost work for the same question. Verify it instructs the investigator to stop on a settled question, keep inconclusive explanations open, choose the next permitted check when cheap checks cannot distinguish the causes, and skip prediction for an established cause. In implementation review, run the direct-operation compatibility test from the private Git clone. Run `python3 -B tests/vh-adlc/investigation-trial/test-fixtures.py` and `python3 -B tests/vh-adlc/investigation-trial/test-fixture-isolation.py` from the repository root or spec review export. Check the warnings and withheld details, the two real Make failures, the unique trace events, and preservation of a separate repository's HEAD and index. In the partial fixture, check that evidence settles the old-package question and leaves registry provenance for a second read. Check that the established fixture supplies the answer up front. Before merge, run both Python checks ten times in succession and retain the outcomes. |
| AC-02 | In implementation review, run `bun test tests/vh-adlc/check.test.ts --timeout 60000` and compare the candidate manifests with the exact default-branch version. Run `python3 -B tests/vh-adlc/investigation-trial/verify-native-upgrade.py <repo> <previous-published-commit> <candidate-commit> <new-output> --versions 0.44.3 0.44.4` from the private Git clone. In each disposable profile, install the previous published package, advance the local catalog mirror, and use the native upgrade path with the same registration and profile. Verify the fresh session's loaded version, versioned skill path and source bytes, and match the result to the requested commit and version pair. Repeat the affected checks if either package or the delivery base changes. Before merge, run the medium test ten times in succession and retain the outcomes. |

## Tasks

- [x] T1 `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md`, `plugins/vh-adlc/plugin.json`, and `plugins/vh-adlc/.claude-plugin/plugin.json` - put the rule before equivalent reproduction and advance both manifests to the next patch. The package check rejects the edited skill with an unchanged version and passes after both manifests advance (AC-01, AC-02).
       Evidence: The package-version assertion failed with the changed skill and unchanged 0.44.3 manifests. After the bump to 0.44.4, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/investigate.test.ts --timeout 60000` passed all 91 checks. Both manifests are one patch above origin/main. Native evidence is tracked in T2.
- [x] T2 `tests/vh-adlc/investigation-trial/` and `docs/specs/investigate-hypothesis-checks.md` - retain fixture and native-upgrade proof. The six cases and Git isolation check pass, and the two native upgrades load the exact candidate skill (AC-01, AC-02).
       Evidence: At `62d263a82629fd87c7d512389dceb84198f1e376`, local verification and R-20 each ran both fixture checks and both native upgrades ten times. The 99 focused tests passed against hosted `main` at `6317998d141b5c90592025de0b383edd45d1449b`. Both clients upgraded from 0.44.3 to 0.44.4 and loaded skill SHA-256 `c0aff2ab99bfb2099493de56f9916812d6d8ab08cb1c3f1342c0d0fa0e2b453f`. A stale installation and a forced second-client failure each left the aggregate receipt absent. [Exact upgrade and fixture proof](/Users/michielvh/code/vh-adlc-sre-evidence/investigation-narrow-proof-62d263a8.json)
       Evidence: The actual context command emitted the warning from a synthetic install record. Substituting the fixture's running and installed versions matched its opening diagnostic. [Retained warning capture](/Users/michielvh/code/vh-adlc-sre-evidence/investigation-warning-capture-62d263a8.json)
- [x] T3 `tests/vh-adlc/direct-operation-compatibility.test.ts` - update the investigation-only baseline and retain the full-body equality check (AC-01, AC-02).
       Evidence: The first macOS portable run failed only the direct-operation compatibility assertion. Its frozen investigation baseline predated the accepted measurement rule. Updating the test's investigation-only baseline to `0893328ed37f692d536bd019f67ac009c785f8d5` kept the full-body equality assertion and the other operation baselines. All 99 focused checks passed with the refreshed expectation.
       Evidence: The macOS portable CI test selection at `f46a3e0867b4a50959f9737cc3618056ad9b5cd9`, run in a clean local clone with Bun 1.4.5 and four workers, returned 1,387 passed, two platform skips, and zero failures. The skipped tests require Linux Bubblewrap or a non-UTF-8 filename.
       Evidence: Commit `f46a3e0867b4a50959f9737cc3618056ad9b5cd9` refreshed the baseline. The [original portable test output](/private/tmp/vh-adlc-sre-portable.8zlG6u/portable.log) supports the recorded local pass. A disposable clone confirmed that an edit to this test now invalidates implementation review.
- [x] T4 `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md` and `tests/vh-adlc/direct-operation-compatibility.test.ts` - choose the evidence before an equivalent source inspection and cover the case where a cheap read cannot distinguish the causes (AC-01).
       Evidence: The investigation body comparison failed after the skill edit in `c7803bce` and passed after the approved comparison was refreshed. The seven other compatibility checks kept their existing expectations.


## Open Questions

None.

## Deferred

- D-01: Verify whether authenticated native models follow the hypothesis-check rule with independent replay and a credential boundary. From: owner cut on 2026-12-04. Verdict: pending.
- D-02: Verify scripted native tool dispatch in an independently replayable, credential-free environment. From: owner cut on 2026-12-04. Verdict: pending.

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
| 2026-12-04 | R-14 | spec | `ed9107133f703daac3c51bfba6caca70e4b5fbac` | gpt-6.2-sol | procedural | Two blockers in independent replay and the partial diagnostic example. |
| 2026-12-04 | R-15 | spec | `194c7b8a5f780412673d7973c1b01d46193b6a31` | gpt-6.2-sol | procedural | The reviewer replay passed. Two blockers remain in worker isolation and request separation. |
| 2026-12-04 | R-16 | spec | `e9ac14dc52abf91ec8566f64001cb14af58c7d22` | gpt-6.2-sol | procedural | Four blockers in the remaining scope wording and proof. |
| 2026-12-04 | R-17 | implementation | `e9ac14dc52abf91ec8566f64001cb14af58c7d22` | gpt-6.2-sol | procedural | Both criteria met. Scope still included deferred dispatch. |
| 2026-12-04 | R-18 | spec | `71355bbb24529f2b32402e8edeab8996d4ade781` | gpt-6.2-sol | procedural | No blocking findings. Nine proof refinements. |
| 2026-12-04 | R-19 | implementation | `71355bbb24529f2b32402e8edeab8996d4ade781` | gpt-6.2-sol | procedural | Both criteria met. Partial install receipt should be made explicit. |
| 2026-12-04 | R-20 | implementation | `62d263a82629fd87c7d512389dceb84198f1e376` | gpt-6.2-sol | procedural | Both criteria met. One nonblocking fixture test refinement. |
| 2026-12-04 | R-18 | spec | `71355bbb24529f2b32402e8edeab8996d4ade781` | n/a | n/a | accepted by owner |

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

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2, Open Questions
EVIDENCE: The revised Design gives the configured reviewer a fixture replay and inspection of previously captured native streams. The pinned `conventions/feature-documents.md:298-300` requires the reviewer to observe execution for a `met` verdict. I matched all six retained stream digests and verified that 329 package, catalog and harness files matched the reviewed export. A fresh Seatbelt probe in the configured review environment returned `sandbox_apply: Operation not permitted`. The spec gives that reviewer no path to observe fresh offline dispatch.
PROPOSAL: Specify and rehearse a way for the independent reviewer to observe offline dispatch against the exact artifact while preserving the checkout boundary. Raise any change to the configured review route as an Open Question.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Design, Design > Behavior fixtures > Stale warning, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised proof requires “a stop after any decisive result.” In the `partial` fixture, the compact record decisively rules out the old package and leaves the registry question open. The Design expressly allows a second targeted read to answer that question. The proof can reject that correct sequence.
PROPOSAL: Require the investigator to stop checking a settled question. Give the partial fixture an explicit pass condition for ruling out the old package and continuing to check the registry source.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised offline dispatch proves that the native clients can issue four commands. In the retained Codex stream, `context` returned `"read":[]` and `find` returned `"documents":[]`. The installed skill requires reading listed instructions and any returned feature document (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:22,48-51`). The dispatch also accepts a `context` result containing the fixture commit and `"freshness"` without checking the stale flag or the reported instruction paths (`tests/vh-adlc/investigation-trial/dispatch.ts:28-35`).
PROPOSAL: Give the native fixture one instruction file and one discoverable feature document. Require the stream to show acceptable context and reads of the files the preflight returns.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised fixture test ignores the initial warning prompt in all four stale-warning cases and never checks whether both makefiles can produce the captured diagnostic (`tests/vh-adlc/investigation-trial/test-fixtures.py:33-50`). In a scratch copy I exposed the hidden diagnostic fields in the warning prompts and made `working.mk` succeed. All six fixture checks still passed.
PROPOSAL: Check that the warning prompts give each competing case the same opening evidence without revealing its answer. Run the same Make target against both files and compare the diagnostics visible to the investigator.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised dispatch takes a textual denial as proof that no write occurred. It validates `dispatch-write-probe` from the client response, then records `worktreeWriteDenied: true` without checking the target on disk (`tests/vh-adlc/investigation-trial/dispatch.ts:36,39-66,99-108`). Python checks a different file, `write-probe`, before dispatch (`run-investigation-trial.py:188-191`). The receipt therefore cannot distinguish a refused write from an operation that changed the fixture before returning an error.
PROPOSAL: Require the expected native denial and verify that the dispatch probe file is absent after the client exits. Record both observations in the receipt.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised upgrade runner creates `receipt.json` only after a client's entire installation and discovery succeeds (`tests/vh-adlc/investigation-trial/verify-native-upgrade.py:199-206`). A first-client failure therefore leaves no receipt. The dispatch runner persists its checkpoint only at startup and in `finally` (`run-investigation-trial.py:105-121`). An interrupted process can leave an attempt labelled `inputs` after it reached native discovery or dispatch.
PROPOSAL: Persist each client's current stage before starting it, and keep the exit result and available output in that attempt directory. Record an interrupted attempt at its last saved stage before retrying in a fresh directory.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test Plan > AC-01, Tasks > T2
EVIDENCE: Each repetition has a new output directory, but repetitions can reuse the same installed profile. `stage_cache` copies the executable directly over a shared destination on every run (`tests/vh-adlc/investigation-trial/run-investigation-trial.py:41-55,164-167`). If two repetitions overlap, one can replace the cached binary while the other verifies or launches it.
PROPOSAL: Specify one active repetition per profile, or give each repetition an isolated writable profile and reuse a verified read-only cache.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: Scope relies on existing investigation authority, and the skill loads `references/authority.md`, `references/loop.md` and `references/loop-settings.md` for its permissions and preflight (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:15-16,35-37,48-51`). Those reference files fall outside `covers`. A change to one can alter the promised authority or preflight while leaving the implementation review fresh.
PROPOSAL: Add the investigation references that define the promised authority and preflight to `covers`.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: Design asks for the cheapest permitted distinguishing check. AC-01 requires a cheap read before a costlier check, while the shipped measurement step first says to read the code at the exact revision (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:23-28`). The proof can pass when an investigator performs a costly source inspection that answers the same question before applying the new rule. The proof also leaves the decision undefined when no permitted cheap check can distinguish the causes.
PROPOSAL: Put the selection rule before any diagnostic inspection or reproduction that would answer the same question. Specify how to continue when the available cheap checks cannot distinguish the causes, and carry both cases into the proof.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary and Background
EVIDENCE: The background now says that the stale-warning incident contained no observed ordering problem and that frequency and time cost are unmeasured. It still gives no account of who bears the proposed feature's cost or what recovery looks like when a costlier diagnostic runs first. The incident supports the warning interruption, which the merged repair addressed. [Original incident](https://github.com/michielvha/vh-adlc/issues/227) [Merged repair notes](https://github.com/michielvha/vh-adlc/blob/32ee99e3113100a798e7a61e9fddaba492cd731f/docs/internal/maintenance/codex-plugin-version.md#version-0443)
PROPOSAL: Name who would spend the extra time, what part of that cost is recoverable, and what remains unknown. Keep the case-by-case alternative and its reason alongside that account.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised offline dispatch uses native child processes and a localhost simulator, which puts it in the medium layer under the pinned `conventions/test-strategy.md:15-25`. The Test Plan requires three repetitions per client, and T2 records only three. The same convention at lines 85-92 requires ten consecutive runs of a new medium test before merge.
PROPOSAL: Record ten consecutive runs per client for the offline dispatch check before merge and retain each outcome.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design, Test Plan > AC-01 and AC-02, Tasks > T2, Open Questions
EVIDENCE: The fresh replay completed both upgrades and ten dispatches per client. The replay added since R-14 runs the exact candidate's Python install and trial scripts outside Seatbelt (`review-replay.py:31-34,54-65`). The trial also runs the candidate's Bun dispatch code outside Seatbelt (`run-investigation-trial.py:223-232`). The profile starts only around the native child (`dispatch.ts:95-103`). These candidate-controlled processes have the worker account's access to the owning repository and credential files. The exact commit and synthetic credentials identify the run but grant no filesystem protection.
PROPOSAL: Run candidate-controlled code with access limited to disposable inputs, outputs and the loopback simulator. If the fix changes the configured review boundary, put that permission decision in Open Questions.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design, Test Plan > AC-01, Tasks > T2, Open Questions
EVIDENCE: The replay added since R-14 puts the request, worker logs, checkout and results under the reviewer's writable `TMPDIR` (`review-replay.py:37-72,75-85`). The review route leaves temporary paths writable (`references/loop-settings.md:143-146`). The worker opens predictable output paths with ordinary file opens that follow links (`review-replay.py:31-34`, `trial_environment.py:19-23`). The reviewer can therefore influence where the less restricted worker writes. The returned challenge also cannot establish the origin of evidence stored in that shared writable tree.
PROPOSAL: Give the reviewer a request channel and read access to worker-owned results. Keep worker writes outside reviewer-controlled paths and enforce that separation before accepting requests.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The new replay request waits 180 seconds for the entire upgrade and twenty serial dispatches, while the worker permits up to 90 seconds for each command (`review-replay.py:31-34,58-65,75-85`). The run observed in this pass completed in time. On a slower Mac, a run within the worker's limits can outlast the requester, and the requester refuses to rejoin once the request file exists.
PROPOSAL: Let the reviewer resume observing an existing challenge and distinguish a run still in progress from a failed run. Align the observation deadline with the worker's total run budget.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revision now saves checkpoints, but Design also promises to keep available transcripts from failed attempts. The upgrade runner captures native stdout in memory and raises with stderr on a nonzero exit (`verify-native-upgrade.py:24-28,137-138`). The dispatch runner writes the streams only after the child exits and both pipes finish (`dispatch.ts:102-110`). A failed upgrade or interrupted dispatch can leave a checkpoint with part of its available diagnostic output missing.
PROPOSAL: Write command streams to the attempt directory as they arrive. Keep the final exit or interruption status alongside the last checkpoint and partial output.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design, Test Plan > AC-01, Tasks > T2
EVIDENCE: The new replay depends on the configured review route preserving the checkout boundary. `.vh-adlc/loop.yaml:5-15` selects the commands, and `plugins/vh-adlc/scripts/triage/owned-process.ts:72-94` builds the macOS write boundary. Both paths are outside `covers`. A change confined to either can alter the promised route or boundary while leaving review freshness intact (`internal/fresh/fresh.go:165-190`).
PROPOSAL: Cover the route configuration and boundary implementation that the replay depends on.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design > Behavior fixtures > Stale warning, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised fixture test requires that all four warning prompts match and omit the diagnostic fields, but it never checks that any prompt contains the specified opening warning (`test-fixtures.py:33-47`). I removed the warning from the generator in a scratch copy. All six fixture checks still passed, including the four cases that require the warning to make both starting explanations plausible.
PROPOSAL: Check the visible warning format and running and compared versions in each stale-warning prompt. Keep the checks for identical openings and withheld diagnostic fields.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context > Owner summary, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: Goal and Design limit the ordering rule to checks that answer the same question. AC-01 says to use the result before “a costlier check,” and the revised proof says “before higher-cost work including source inspection.” A reviewer could read the broader wording to reject a correct investigation that independently inspects an unrelated issue while awaiting the cheap result.
PROPOSAL: Carry the same-question condition into AC-01 and its proof. Make clear that independent work on a different question can proceed.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01 and AC-02, Test Plan > AC-01 and AC-02
EVIDENCE: The latest owner acceptance names `e99ed8d79d2ca5891db85dd21aa0ca0469d7b119`, where AC-01 required agents to choose and perform diagnostic checks in native sessions. The current summary mentions scripted dispatch and deferred model judgment, but it leaves the change to the accepted proof implicit. It also omits that the native upgrade uses a disposable local Git mirror and that fresh replay requires an operator to start a separate worker.
PROPOSAL: State how the proof changed since the last acceptance, which checks have executed, and what the operator must authorize and start for a fresh replay.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Background, Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: Background weighs case-by-case advice against the skill change. The new cross-sandbox worker adds a separate mechanism whose cost and permissions are absent from that comparison. The only observed interruption was the stale-warning defect already repaired in PR #263, and the frequency and cost of avoidable diagnostic work remain unmeasured. [Merged repair](https://github.com/michielvha/vh-adlc/pull/263)
PROPOSAL: Compare the worker with running the existing fixed checks directly in a disposable, credential-free Mac environment where the independent reviewer can observe execution. Keep the required native checks and repetitions, and justify the separate worker if direct execution cannot provide the same proof.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: Scope still says “Required proof covers installed instructions, fixture evidence, native marketplace upgrade, and offline dispatch.” In the revision after R-15, the owner summary moves scripted dispatch to a follow-up, and D-02 says “Verify scripted native tool dispatch in an independently replayable, credential-free environment.” The export has no dispatch runner, and neither Test Plan row covers the proof that Scope still requires.
PROPOSAL: Remove offline dispatch from the required proof in Scope to reflect the recorded owner cut.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2 and T4
EVIDENCE: The owner summary says reviewers can run the checks directly, and Design promises replay from a private clone. `plugins/vh-adlc/scripts/loop/review-route.ts:413-420` gives spec reviewers an export and reserves the clone for implementation reviews. A GitHub fetch of the dispatched SHA returned `not our ref`. Both native upgrades passed from a scratch commit made from the export, which could establish package bytes only. The compatibility test in that scratch repository also failed because `c7803bce` was unavailable.
PROPOSAL: Name the review stage that can run each Git-dependent check and provide a read-only source for the exact candidate and proof baselines at that stage. Describe what the export alone can establish.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, Frontmatter `goal`, Context > Owner summary, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The revised AC-01 covers installed instructions and fixture inputs, but the goal still says the investigator “records” and “runs” the check, and the proof says “Require the established-cause control to skip prediction.” Scope says “Authenticated model behavior is deferred in D-01.” The compatibility test compares skill text, and `test-fixtures.py:64` checks whether the prompt supplies the answer. Neither check observes an investigator skipping a step.
PROPOSAL: State the installed guidance as the observable goal of this revision. Require the proof to verify the skip instruction and that the established-cause fixture supplies the answer up front.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design > Behavior fixtures > Stale warning and Build failure, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: `test-fixtures.py:45,54` finds trace events by matching a literal space after the JSON colon. I changed only the NDJSON serialization to use compact separators in a scratch copy. The test stopped at the first fixture because it found zero comparison events, although the decoded record and its diagnostic fields were identical.
PROPOSAL: Parse the trace records as JSON and select the unique event by its decoded `event` value.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures > Build failure, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised proof checks that the original Make command is withheld in the competing case. `test-fixtures.py:58-64` checks for the error and one exact answer phrase. In a scratch copy I added “The job used broken.mk.” to the competing prompt. All six fixture checks still passed even though the prompt answered the question before either diagnostic read.
PROPOSAL: Compare the competing prompt with its intended opening, including the two possible paths and the captured error. Check that the established control alone adds the answer.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-02, Test Plan > AC-02, Tasks > T2
EVIDENCE: Design requires discovery from the expected package path. `verify-native-upgrade.py:143-159` checks the Codex inventory path against the entire disposable profile, so an identical file elsewhere in that profile can pass. For Claude, the helper sees the command name in the fresh session and derives the reported skill path from a separate plugin listing.
PROPOSAL: Bind each discovery observation to the versioned installation path where the client exposes it. Where discovery yields only a command name, document how the disposable setup establishes that the command can come only from the candidate installation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-02, Test Plan > AC-02, Tasks > T1 and T2
EVIDENCE: The upgrade helper accepts any two distinct versions (`verify-native-upgrade.py:174-185,199-200`). I reversed the two commits in the scratch replay. The helper exited successfully and produced receipts for `0.44.4` to `0.44.3` in both clients. The manual manifest comparison can establish the candidate version, but the proof gives no explicit check that the receipt starts at the selected previous published package and ends at that candidate.
PROPOSAL: Record the exact previous published commit and the expected version pair with the delivery base. Reject a receipt whose direction, commits or versions differ from those inputs.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised design relies on the configured review sandbox. The `covers` list includes the loop scripts but omits `.vh-adlc/loop.yaml:5-15`, which selects the reviewer commands, and `plugins/vh-adlc/scripts/triage/owned-process.ts:72-94`, which builds the macOS write boundary. A change to either can alter the promised route without making the implementation review stale.
PROPOSAL: Add the review route configuration and its boundary implementation to `covers`.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context > Owner summary, Design, Design > Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: Design requires choosing the cheapest permitted distinguishing check and continuing with the next permitted check that can provide missing evidence. AC-01 specifies what to do once a cheap read has been chosen. The proof merely allows the fallback. A skill that chooses a more expensive read when a cheaper equivalent exists, or stops despite an available fallback, could satisfy the current criterion and proof.
PROPOSAL: Include both selection rules in AC-01 and explicitly inspect the installed measurement step for each.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The revised Test Plan puts the ten-run requirement only in AC-02. Both new AC-01 Python checks spawn child processes, so they are medium tests under the pinned `conventions/test-strategy.md:15-25,85-93`. Both checks passed ten consecutive times against this export.
PROPOSAL: Carry the repetition requirement into AC-01 and retain the outcomes with the reviewed commit.

### R-17

CRITERION: AC-01 The investigation skill directs the investigator to record what would rule out each testable explanation before the first cheap distinguishing read, then use its result before a costlier check for the same question. The guidance ends checks for a settled question, keeps inconclusive explanations open, and skips predictions for an established cause. The six fixtures contain the evidence needed to check those decisions.
VERDICT: met
EVIDENCE: At the target, I inspected `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:23-30` and ran the direct-operation compatibility test. The measurement step gives each specified instruction before equivalent source inspection or reproduction. Both Python fixture tests passed. I observed all six cases pass, including the partial warning and established Make cases, and verified that fixture setup preserved the sentinel repository's HEAD, index and worktree. This establishes the guidance and fixture evidence. It does not measure model adherence.

CRITERION: AC-02 Both manifests advertise the same next patch over the verified default branch version. Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
VERDICT: met
EVIDENCE: At the target, both manifests report `0.44.4`. Both report `0.44.3` at `6317998d141b5c90592025de0b383edd45d1449b`, which `git ls-remote` returned for GitHub's `main`. The package checker and compatibility suite passed all 93 checks. I ran `verify-native-upgrade.py` ten times in succession from `32ee99e3113100a798e7a61e9fddaba492cd731f` to the target using fresh disposable profiles and local Git mirrors. Codex CLI 0.172.0 and Claude Code CLI 2.1.332 discovered the skill in every run. I compared all 20 installed candidate files with the target Git blob and confirmed byte equality. The runs used native discovery without model turns. [Retained receipts](/private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/vh-adlc-implementation-e9ac.XAZ9W4CC)

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context > Owner summary, Design, Test Plan, Deferred > D-02
EVIDENCE: `docs/specs/investigate-hypothesis-checks.md:68-70` lists offline dispatch as required proof. The Owner summary and D-02 defer scripted native dispatch, Design ends proof at native discovery, and neither Test Plan row covers offline dispatch. The target also deletes `tests/vh-adlc/investigation-trial/dispatch.ts` and its runner. The Scope requirement has no executable proof at this commit.
PROPOSAL: Remove offline dispatch from the required proof in Scope and point to D-02 for the deferred work.

### R-18

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context > Owner summary, Design and Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T1 and T4
EVIDENCE: Design at lines 77-78 puts the rule before any source inspection or reproduction that would answer the same question. AC-01 and the skill at `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:23-30` require the order only before a costlier check. A targeted source read can itself be the cheapest permitted distinguishing check.
PROPOSAL: Limit the ordering rule to costlier checks for the same question. State that source inspection or reproduction can be the first check when it is the cheapest permitted way to distinguish the causes.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures > Build failure, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised parser selects the unique process-spawn event, but `tests/vh-adlc/investigation-trial/test-fixtures.py:58-61` checks only `argv[3]`. In a scratch copy I changed the saved command from `make --no-print-directory -f broken.mk build` to `make --no-print-directory -C broken.mk build`. All six checks passed, although the trace no longer showed which makefile the job used.
PROPOSAL: Verify that the decoded event records the original Make launch and that its `-f` argument selects `broken.mk`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures > Stale warning and Build failure, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The revised Make assertion checks the first paragraph exactly and leaves the paragraph after the diagnostic unchecked. I appended `The job used broken.mk.` there in a scratch copy, and all six checks passed. In a separate scratch run, all six passed after I added the expected version and Claude comparison to every stale-warning prompt using wording outside the phrases checked at `tests/vh-adlc/investigation-trial/test-fixtures.py:43-50`.
PROPOSAL: Check each complete prompt against its intended opening, diagnostic and closing instructions. Give the established control its own expected prompt with the answer supplied up front.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-02, Test Plan > AC-02, Tasks > T1 and T2
EVIDENCE: Design names `origin/main` at `6317998d141b5c90592025de0b383edd45d1449b` as the delivery base, and `tests/vh-adlc/check.test.ts:205-233` reads `origin/main` from the private clone. The route clones the owning repository from a local path (`plugins/vh-adlc/scripts/loop/review-route.ts:416-420`). In a disposable clone made the same way, `origin/main` resolved to `efac415690fd81b1b0256908c5fcb189f3c9ed7b`, while `git ls-remote` returned the recorded hosted commit. Both currently have version `0.44.3`, so the mismatch did not change this version comparison. It can change the checker result when the bases differ in package content or version.
PROPOSAL: Bind the package checker and the manifest comparison to the same verified hosted base commit. Check that identity before running the proof in the read-only review clone.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context > Owner summary, Design, Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: The proof relies on the configured review route and its repository access. `plugins/vh-adlc/scripts/loop/cli.ts:54-69` loads `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` to instruct that reviewer, and `plugins/vh-adlc/references/review-protocol.md:9-24` sets the route and isolation rules. Neither file is covered, so changing those rules can affect how the proof is obtained without making the implementation review stale.
PROPOSAL: Add the canonical reviewer instructions and review protocol to `covers`.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design, Acceptance Criteria > AC-01, Test Plan > AC-01
EVIDENCE: The owner summary says to pick the cheapest permitted check and stop when the question is settled. It omits the fallback when the cheap evidence is inconclusive and the Scope rule that existing authority still governs reads and mutations. Both affect what an investigator can do next.
PROPOSAL: State that inconclusive explanations stay open and that the investigator proceeds to the next permitted check that can supply the missing evidence, under the existing investigation permissions.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Background, Scope, Design and Behavior fixtures, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2
EVIDENCE: The harm described is time spent on a costlier diagnostic. The retained fixture proof reads temporary files and runs Make, but `tests/vh-adlc/investigation-trial/prepare-investigation-fixture.py:96-106` also stages and commits a repository, builds a bare origin and fetches from it. The separate Git isolation test is needed because of those extra operations. The six evidence checks use none of that history.
PROPOSAL: Generate the six cases in ordinary temporary directories and keep the real Make checks. The native upgrade trial still needs its separate Git mirror.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design > Behavior fixtures > Stale warning, Acceptance Criteria > AC-01, Test Plan > AC-01, Tasks > T2, Sources
EVIDENCE: The stale-warning generator writes the warning envelope and message by hand at `tests/vh-adlc/investigation-trial/prepare-investigation-fixture.py:49-50`. The cited repair notes report the observed versions and stale flag, but do not retain the warning output used as the format reference. The pinned `conventions/testing.md:65` calls for error fixtures built from output a real tool produced.
PROPOSAL: Retain a real `context` warning with its command and revision, then derive the four synthetic warnings from that capture while substituting the specified versions.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > AC-01 and AC-02, Tasks > T2
EVIDENCE: Both Python fixture checks passed ten consecutive runs from the export. T2 requires successful runs but gives no failing check for the protected Git state or a stale installed skill. The pinned `conventions/testing.md:39-49` requires observing each guard fail against the defect it guards.
PROPOSAL: Record a controlled failure for each retained guard against its specified defect, including an upgrade that leaves the previous skill enabled. Keep the failing command and result with the passing evidence.

### R-19

CRITERION: AC-01 The investigation skill directs the investigator to choose the cheapest permitted distinguishing check, record what would rule out each testable explanation before running it, and use the result before a costlier check for the same question. The guidance ends checks for a settled question, keeps inconclusive explanations open, calls for the next permitted check that can provide missing evidence when cheaper checks cannot distinguish the causes, and skips predictions for an established cause. The six fixtures contain the evidence needed to check those decisions.
VERDICT: met
EVIDENCE: At the target, `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:23-30` contains each instruction in the measurement step. The direct-operation compatibility suite passed all 8 tests. `test-fixtures.py` and `test-fixture-isolation.py` each passed ten consecutive runs. The checks verified all six cases, including the partial warning that rules out the old package while leaving registry provenance open, and the Make control that supplies the answer up front. Fixture setup preserved the sentinel repository's HEAD, index and worktree. The checks exercised the guidance text and fixture evidence without model turns.

CRITERION: AC-02 Both manifests advertise the same next patch over the verified default branch version. Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
VERDICT: met
EVIDENCE: `git ls-remote --symref` confirmed that GitHub's default branch was `main` at `6317998d141b5c90592025de0b383edd45d1449b`. Both manifests there report `0.44.3`, and both at the target report `0.44.4`. The package checker passed all 85 tests in a disposable copy. `verify-native-upgrade.py` completed ten consecutive upgrades from `32ee99e3113100a798e7a61e9fddaba492cd731f` to the target using fresh profiles and local Git mirrors. Codex CLI 0.172.0 and Claude Code CLI 2.1.332 discovered the candidate skill in every run. All 20 installed candidate files matched the target Git blob byte for byte. The runs used native discovery without model turns.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/investigation-trial/verify-native-upgrade.py:208-227`, Test Plan > AC-02
EVIDENCE: With a stub that made Claude fail at startup, the helper exited with status 1 and recorded Claude as failed in `claude-attempt.json`. It still left `receipt.json` containing only Codex, with no field marking the aggregate as incomplete. A reader inspecting the retained aggregate alone can mistake it for completed proof.
PROPOSAL: Write `receipt.json` after both clients pass. Keep the per-client attempt files for failed and interrupted runs.

### R-20

CRITERION: AC-01 The investigation skill directs the investigator to choose the cheapest permitted distinguishing check, record what would rule out each testable explanation before running it, and use the result before a costlier check for the same question. The guidance ends checks for a settled question, keeps inconclusive explanations open, calls for the next permitted check that can provide missing evidence when cheaper checks cannot distinguish the causes, and skips predictions for an established cause. The six fixtures contain the evidence needed to check those decisions.
VERDICT: met
EVIDENCE: At the target, I inspected `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:23-30` and confirmed each instruction in the measurement step. The direct-operation compatibility suite passed all eight tests. `test-fixtures.py` and `test-fixture-isolation.py` each passed ten consecutive runs. I inspected all six generated cases. The partial warning ruled out an old package while leaving registry provenance for the trace, and the established Make prompt supplied the answer up front. The isolation test preserved the sentinel repository's HEAD, index and worktree. This review exercised the guidance and fixture evidence without model turns.

CRITERION: AC-02 Both manifests advertise the same next patch over the verified default branch version. Codex CLI and Claude Code CLI both load the exact candidate skill after native upgrade.
VERDICT: met
EVIDENCE: `git ls-remote --symref` confirmed hosted `main` at `6317998d141b5c90592025de0b383edd45d1449b`. Both manifests there report `0.44.3`, and both at the target report `0.44.4`. All 85 package checker tests passed against that base. `verify-native-upgrade.py` completed ten consecutive upgrades from `32ee99e3113100a798e7a61e9fddaba492cd731f` to the target in disposable profiles with local Git mirrors. Codex CLI 0.172.0 and Claude Code CLI 2.1.332 discovered the candidate at the expected versioned paths. I compared all 20 installed candidate skill files byte for byte with the target Git blob. A control that left Claude on the old skill failed and produced no aggregate receipt. The runs used native discovery without model turns. [Retained receipts](/private/tmp/vh-adlc-62d263-review.fCPyrJjw)

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/investigation-trial/test-fixtures.py:56-61`, Design > Behavior fixtures > Stale warning, Test Plan > AC-01
EVIDENCE: The unknown fixture at the target withholds registry provenance. In a scratch copy I added `notes: Claude registry supplied the comparison version.` to its compact diagnostic. `test-fixtures.py` still passed all six cases because it checks selected keys and ignores extra fields. A future regression could turn the inconclusive read into a conclusive one while leaving the proof green.
PROPOSAL: Compare the full decoded compact diagnostic and comparison event with the expected objects for each stale-warning case.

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
