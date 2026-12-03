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
