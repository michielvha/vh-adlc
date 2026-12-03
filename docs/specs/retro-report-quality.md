---
status: draft
status_description: "Draft for independent spec review."
issue: https://github.com/michielvha/vh-adlc/issues/228
goal: "Publish a reproducible measure of how well the session retrospective identifies and ranks problems in a conversation that was kept out of skill tuning."
covers:
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/scripts/retro/
  - tests/vh-adlc/retro/
  - docs/internal/evidence/session-retrospective/
  - docs/internal/evidence/retro-report-quality/
---

# Plan: Independent retro report quality

Measure retro report quality on one new conversation with a fixed checklist. Publish every outcome
for Claude Code and Codex alongside the existing fixture results.

## Context

### Owner summary

The retro skill was tuned over several rounds on the same conversation used to grade it. That
fixture is still a regression check. A second conversation can show whether the skill recognizes
different problems and proposes changes that fit the evidence.

An independent author prepares one synthetic conversation and a checklist. The existing native
runner resumes it five times in fresh Claude Code sessions and five times in fresh Codex sessions.
The version, fixture, checklist, pass rule and number of attempts are fixed before the first run.
Each report gets a fresh read-only grader. Two additional graders per host score the same report
again to show where the grading varies. Every result appears in the report, including timeouts,
invalid grades and misses.

The pilot measures one scenario on two native clients. Any change prompted by its results needs
a new unseen conversation for an independent measurement. A replay with and without an applied
retro proposal belongs to the [retro usefulness follow-up](https://github.com/michielvha/vh-adlc/issues/214),
which tracks whether proposals improve real sessions.

Acceptance authorizes the fixture, runner changes and bounded evaluation described here. The test
plan is proposed. Implementation evidence and independent review of the implementation are still due.

### Background

The current result leaves the owner and skill authors unable to tell how well the retro report will
fit a session outside the example it was tuned on. A poor suggestion costs an owner time or sends a
change to the wrong file. The current evidence cannot estimate how often that happens. A manual read
of one fresh report is the simplest alternative and can catch a clear miss. A fixed small batch earns
its cost because it also shows variability across fresh runs and checks whether a disagreement comes
from the grader or the retro. Keep the existing runner and lightweight evidence report.

The [retro recorded-run evidence][retro-evidence] documents five rounds on one fixture and a skill
example that overlapped a planted case. The [existing runner][runner] already starts isolated native
sessions, captures the report, and checks side effects. The [retro test plan][retro-spec] establishes
the current-session and report-only behavior used as the basis for the new checklist.

## Scope

- One new synthetic conversation with a fixture repository, native session inputs for both hosts and
  a checklist under `tests/vh-adlc/retro/holdout/`.
- The existing native runner, extended to select that fixture and retain the results of the fixed
  attempts. The evidence report lives under `docs/internal/evidence/retro-report-quality/`.
- A one-time measurement after a retro build and its recorded-run harness are available together at
  an exact commit. The evaluation uses native Claude Code CLI and Codex CLI.

The prevention replay, field usefulness analysis, real PR benchmarks, scheduled runs and product
behavior changes are outside this pilot. The [retro usefulness follow-up][usefulness] owns the
prevention question after field data is available. The [RELAI coding-evals guide][coding-evals]
describes the broader PR experiment if it is later selected.

## Design

### Fixture and grading

An author who did not tune the evaluated retro prepares the conversation and checklist from the
public retro contract. They use a different task and problem instances from the tuned fixture.
The fixture exercises recognizing evidence-backed issues, placing a proposal in the correct home,
ranking problems by consequence, and omitting at least one plausible candidate where the transcript
provides insufficient evidence. Every scored item points to the fixture evidence and describes a
pass and a concrete miss. Verify before freezing the checklist that an independently reviewed
example report passes those items and that examples covering a wrong home and an unsupported
proposal fail the intended items. Keep the checklist and example reports outside the agent's
workspace and session. The two native session inputs present the same conversation and repository
state. The evidence records the fixture author, their independence from tuning, and the fixture
and checklist hashes.

Use the existing runner's first-run path with the new fixture and a fresh profile per attempt.
Freeze the exact plugin source and docs revision, session inputs, checklist and grading prompt,
expected host and model settings, timeout, and run count in a manifest before launching a trial.
Bind each run to the model identity the host reports. Record an unavailable identity as unknown.
Report a model change within a host's batch as a deviation and avoid a pooled rate for mixed models.
Each grader sees only the checklist and the report shown to the user and, where a checklist item
requires it, the saved record. Keep the current deterministic checks for allowed effects and
redaction. An attempt passes when every expected grade is present and passing and the deterministic
checks pass. A missing, duplicate or invalid grade makes the attempt unscored. Failures with a valid
grade, unscored attempts and launch or runtime errors have separate counts. Keep deterministic
check failures visible even when the attempt has no valid grade.

### Attempts and evidence

Reserve five attempt slots per host before launching. Run each slot once with its own profile and
output directory. Retain the report, transcript and verdict or the error for each launched attempt.
If the run is interrupted, resume only unstarted slots from the same manifest. A started slot
without a recoverable result is an interrupted attempt. A separate batch with a new identifier
can rerun the procedure. It keeps its own denominator and evidence.

For each host, select the first attempt by slot number that has a complete report and a valid
initial grade. Give the same report, record and checklist bytes to two more fresh graders under
the same host and model settings. Show the three verdicts per item and report any disagreement
or unavailable regrade. Keep the initial grade as the primary result. If no eligible report exists,
report that grader consistency could not be measured.

Publish a row per slot and per regrade with the outcome, item-level results or failure reason,
source and host versions, model identity, elapsed time when available, and links or hashes for the
reviewable evidence. Show complete passes out of the five planned slots for each host when its
model stayed fixed. Give the scored, unscored and error counts for every host, and show separate
counts by model when it changed. Label the earlier tuned-fixture rates with their own revisions,
versions and denominators. They are historical context for a different task. Keep raw records
outside the public repository. Commit the reviewed synthetic evidence and a manifest of what was
retained or withheld. Document the rerun procedure. A result used to tune the skill is marked as a
regression result in later comparisons. Future independent measurement requires a replacement
conversation and checklist.

## Acceptance Criteria

- [ ] AC-01: The frozen batch identifies a new independently authored conversation, equivalent
      native inputs and a checklist shown to detect the specified wrong-home and unsupported-proposal
      misses, with the grading material outside the evaluated session.
- [ ] AC-02: Both hosts have five reserved attempts bound to the frozen inputs. Each pilot slot
      has a result or a recorded reason, with valid failures, unscored attempts and execution errors
      accounted for and no replacement of a failed or interrupted attempt.
- [ ] AC-03: For each host with an eligible report, the evidence shows three independent grades of
      the same report and records any item disagreements and missing grades. A host without an
      eligible report has an explicit reason.
- [ ] AC-04: The published evidence makes each host's denominator and outcomes traceable, labels
      the earlier tuned results separately, and gives a reviewer a reproducible procedure and the
      evidence publication limits.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Read the frozen fixture manifest, source transcript inputs and checklist alongside the fixture author's recorded evidence of independence. Compare the repository and ordered conversation across the two native inputs. Walk the checklist against the reviewed example report and the two deliberate misses and check that fixture setup exposes none of the grading material. |
| AC-02 | Run the committed procedure from `tests/vh-adlc/retro/runs/run.ts` with the new fixture on both native hosts. Inspect each isolated output directory and its transcript against the manifest and verify the existing side-effect and redaction checks. Exercise an interrupted slot with the runner's automated checks, then resume and confirm that the original slot remains recorded and only unstarted slots launch. |
| AC-03 | Use the same procedure to grade the selected report twice more per host. Compare hashes of the grader inputs, check that each grader has a fresh session identity, and derive disagreements directly from the three item-level verdicts. Exercise the no-eligible-report case with saved invalid results through the evidence collector. |
| AC-04 | Recount the published rows from the manifest and saved verdicts, including deliberately incomplete and mixed-model sample manifests. Follow the published rerun procedure at the pinned source and compare a sample row and the report hashes against its newly retained evidence. Verify that only reviewed synthetic material appears in tracked evidence. |

## Tasks

None yet. Tasks follow spec acceptance.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

| 2026-12-03 | R-1 | spec | dfe054c1ad890ee207986a4931c7364cacea3aee | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix, 1 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 28-33 and 40-41; Scope lines 61-64; Design lines 87-97 and 101-105; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The specified first-run path uses `nativeClient`, which retains the real home directory, symlinks the owner's Codex auth file into the profile, and passes a Claude OAuth token to the Claude process (`plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27`). The cited `run.ts:561-568` enables shell and file access for the evaluated run. A fresh profile still gives model-directed tools a route to the owner's credentials. The existing checks look for leaks after execution and the proposed proof does not check credential isolation.
PROPOSAL: Require a native execution boundary that keeps owner credentials and files outside the evaluated tools' reach, with authorization for the login used by the pilot. State that boundary in the owner summary and prove it with synthetic credentials before launching a paid slot.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; introduction lines 17-18; Context, Owner summary lines 24-35; Design lines 90-97 and 107-118; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: All ten sessions can fail to launch, or all ten grades can be invalid, while each slot has a reason, each host explains why it had no eligible report, and all published counts reconcile. Every criterion can pass without an observed grade about recognition or ranking. A headline of zero complete passes out of five then describes batch completion and cannot establish report quality. The linked example calls for interpreting missing and unsuccessful trials alongside the scores. [RELAI evaluation and review](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/evaluation-and-review.md#interpret-uncertainty-and-held-out-results)
PROPOSAL: Define when each host has enough valid observations to report a quality result and mark insufficient evidence as inconclusive. Keep complete passes over planned slots visible and show quality outcomes over valid grades, with a proof case for a host with zero valid grades.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 30-33; Design lines 107-115; AC-03; Test Plan row AC-03
EVIDENCE: An eligible report can have a valid initial grade and then lose one regrade to a timeout. Design explicitly allows an unavailable regrade, while AC-03 requires three independent grades whenever an eligible report exists. The proof calls for three verdicts and only exercises missing grades in the no-eligible-report case. A correct run that records the timeout can fail the criterion.
PROPOSAL: Require three documented grading attempts for the selected report and a per-item verdict or an explicit reason for each unavailable result. Exercise the eligible-report case with one failed regrade.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 28-32; Design lines 75-85, 87-94 and 107-109; AC-01 and AC-03; Test Plan rows AC-01 and AC-03
EVIDENCE: AC-01 checks whether setup places the rubric outside the evaluation session. It does not check whether the evaluated native process can read it from the source checkout or the surrounding batch directory. In the other direction, the cited `run.ts:579-584, 605-609, 697` starts the Codex grader in a scratch directory with the evaluated run's environment and uses a read-only sandbox. The same profile still contains the original transcript and outputs. A fresh session ID and matching prompt hashes can pass the proof even when a grader can read evidence beyond its assigned inputs.
PROPOSAL: Define what the evaluated host and each grader can access, including their profile, mounted files and tools. Add a check that each role can access its assigned inputs and cannot read the other role's material.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary lines 24-26; Design lines 75-85; AC-01; Test Plan row AC-01
EVIDENCE: The goal requires measuring recognition and ranking. AC-01 and its proof validate only a wrong home and an unsupported proposal against one passing report. A checklist that still passes a report with a missing planted problem or reversed priorities can satisfy the stated controls. The proof also permits walking the examples by hand without checking how the selected grader scores them.
PROPOSAL: Require a scored item and a failing control for a missed grounded problem and for an incorrect relative order. Run the passing and failing controls through the selected grader setup before counting pilot grades.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-31; Scope lines 61-64; Design lines 87-97 and 101-105; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The draft freezes expected inputs, but does not say how a slot proves that the host resumed the intended fixture, loaded the intended retro skill, and used the declared docs revision. `run.ts:657-695` checks that the retro skill loaded, while this draft explicitly carries forward the side-effect and redaction checks. The skill resolves its effective docs revision at runtime (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:61-63` at the cited runner revision). A generic retrospective that earns passing grades can satisfy the specified pass rule without measuring the pinned retro.
PROPOSAL: Bind each slot to observed fixture resume, installed skill identity and effective docs revision in addition to the pre-run manifest. Define how a mismatch is recorded and exercise it in the proof.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33; Design lines 88-91, 103-105 and 107-118; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: Design forbids pooling after an observed model change but allows an unknown identity without saying how it affects pooling. Five unknown identities can be treated as one fixed model. A CLI upgrade between an interrupted batch and its resume can also change the evaluated client while leaving the model label constant. Regrades can appear comparable under the same ambiguity.
PROPOSAL: Define when the observed CLI version and model are comparable for both evaluation and grading, and give unknown identity its own reporting rule. State how resume handles an upgraded or rolled-back host and extend the mixed-input proof to cover it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33; Design lines 99-105 and 113-116; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: Separate output directories do not establish which process owns a slot. Two invocations can both see a slot as unstarted, or a resumed invocation can record a slot as interrupted while the original invocation is still writing its result. The proposed interruption check covers sequential restart only, so it can pass with either race.
PROPOSAL: Define one writer per batch and when a slot is durably started or finished. Check a second invocation while the first is live as well as a restart after interruption.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 30-33; Design lines 92-97, 107-111 and 113-116; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: The cited `run.ts:584-590` checks for missing expected IDs and accepts a result when every parsed item says `PASS`. It does not reject duplicate or unexpected IDs or malformed lines that the parser ignores. Design changes this behavior, but the proof only inspects the pilot results, a saved invalid result and collector samples. It can pass without exercising the new validation on actual grader output. The draft also leaves the distinction between an invalid grade and execution error open when a grader times out after emitting a complete set of item lines.
PROPOSAL: Define which output earns a valid grade and which outcome takes precedence after a process error. Test the actual parser with exact valid output, duplicate and unexpected IDs, malformed output, and a nonzero exit after complete output.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers` lines 6-12; Scope lines 61-64; Design lines 87-94 and 113-120; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The cited runner imports `plugins/vh-adlc/scripts/triage/controller-clients.ts` at `run.ts:15` and calls it before every attempt at line 605. That helper selects credentials, builds the native profile and installs the plugin. The coverage list omits it, so a change to that path can alter the experiment without freshness detecting it. The pinned feature-document standard requires coverage of paths whose changes can affect the feature.
PROPOSAL: Add the native-client helper and the plugin pin and installation inputs that the implemented measurement relies on to `covers`.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33 and 40-41; Scope lines 61-64; Design lines 88-89, 99-109 and 113-115; Test Plan rows AC-02 through AC-04
EVIDENCE: The owner summary calls acceptance authorization for a bounded evaluation, but gives no timeout defaults or maximum authorized use. The reused path has separate timeouts of 40 minutes for a retro and 15 minutes for a grader (`run.ts:584, 619`). Inheriting those limits permits up to 610 minutes of process time across ten retros and up to fourteen grades, before setup, calibration or proof reruns.
PROPOSAL: State the separate timeouts, the maximum authorized calls including calibration and proof, and the behavior when the limit is reached. Put those bounds in the owner summary before acceptance.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design lines 93-97 and 118-120; Test Plan rows AC-02 and AC-04
EVIDENCE: The AC-02 proof relies on the existing pattern-based redaction checks but lists no must-pass or must-fail examples in the row. The pinned feature-document standard requires both for a free-text pattern proof. The cited runner applies patterns to both shown text and saved reports at `run.ts:644-645`.
PROPOSAL: Include representative planted values the proof must flag, and redaction markers and ordinary prose it must accept. State how the publication proof confirms withheld or raw output stays private.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background lines 45-50
EVIDENCE: Background names the affected people, a cost, the unknown miss rate and a simpler alternative. It leaves out whether the harm resolves on its own and how often the missing evidence affects a decision to rely on or change the skill. Both belong in the harm statement under `plugins/vh-adlc/references/loop.md:26-36`.
PROPOSAL: Say when the evidence gap affects an owner or skill author and whether continued use of the tuned fixture closes it. Keep the actual rate of poor suggestions explicitly unknown.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary lines 35-38; Scope lines 66-69; Sources lines 167-168 and 173-174
EVIDENCE: The usefulness issue assigns itself periodic review and feedback from adoption and recurrence data. It does not assign itself a controlled replay with and without a proposal. The coding-evals guide is also cited in Scope but omitted from the Sources list. [Retro usefulness follow-up](https://github.com/michielvha/vh-adlc/issues/214), [RELAI coding-evals guide](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/coding-evals.md)
PROPOSAL: Describe a controlled replay as outside this pilot and describe the linked issue by the field work it actually tracks. Add the coding-evals guide to Sources.

## Sources

- [Independent retro report quality](https://github.com/michielvha/vh-adlc/issues/228) sets the measurement outcome.
- [Retro recorded-run evidence][retro-evidence] documents tuning on the original fixture and the native trial results.
- [Retro runner][runner] defines the current native trial and evidence path.
- [Session retrospective spec][retro-spec] gives the behavior the new fixture exercises.
- [Retro usefulness follow-up][usefulness] records the separate field measurement.
- [RELAI evaluation and review](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/evaluation-and-review.md#compare-like-with-like) describes freezing inputs before comparison.

[retro-evidence]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/docs/internal/evidence/session-retrospective/README.md
[runner]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts
[retro-spec]: https://github.com/michielvha/vh-adlc/blob/8be7c85249849c0d7b824f6615978279896ce8a1/docs/specs/session-retrospective.md#test-plan
[usefulness]: https://github.com/michielvha/vh-adlc/issues/214
[coding-evals]: https://github.com/relai-ai/agent-eval-loop/blob/main/docs/coding-evals.md
