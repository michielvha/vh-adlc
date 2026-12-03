---
status: draft
status_description: "Revised after the first independent review."
issue: https://github.com/michielvha/vh-adlc/issues/228
goal: "Publish a reproducible measure of how well the session retrospective identifies and ranks problems in a conversation that was kept out of skill tuning."
covers:
  - AGENTS.md
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/scripts/triage/controller-clients.ts
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/knowledge.md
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

An independent author prepares one synthetic conversation and a checklist. The pilot resumes the
conversation five times in fresh Claude Code sessions and five times in fresh Codex sessions.
Grading runs separately, with only the inputs needed to grade each report. Both use disposable
Linux environments and an existing inference gateway that holds credentials outside those
environments. A synthetic preflight must prove that arrangement before paid runs.

The budget is up to 34 native sessions, with ten minutes per retro and three per grading session.
That covers ten retros, up to ten primary grades, up to four repeat grades and ten calibration
grades. Two fresh graders per host get the same selected report to measure agreement with its
first grade. The evidence report includes every slot and marks a host inconclusive when it has
fewer than three valid comparable grades.

The pilot measures one scenario on two native clients. Using that result to tune the skill
requires a new unseen conversation for a later independent measurement. The
[retro usefulness follow-up][usefulness] tracks field evidence from adoption and recurrence.
A controlled replay of a proposal remains a separate experiment.

Acceptance authorizes the fixture, runner changes and offline verification. Live runs require
separate approval of the provider, models and spend cap. The test plan is proposed.

### Background

The current result leaves the owner and skill authors unable to tell how well the retro report will
fit a session outside the example it was tuned on. A poor suggestion costs an owner time or sends a
change to the wrong file. The miss rate is unknown. The evidence gap matters each time the owner
decides whether to rely on the report or the author changes the skill. Repeating the tuned fixture
cannot close it. A manual read of one fresh report can catch a clear miss. A small fixed batch adds
evidence about how reports and grades vary. Reuse the runner's fixture and evidence logic.

The [retro recorded-run evidence][retro-evidence] documents five rounds on one fixture and a skill
example that overlapped a planted case. The [existing runner][runner] provides fixture resume and
output checks. Its [native profile helper][native-client] reads credentials from the real home
directory, so this pilot needs a separate launch path. The [retro test plan][retro-spec] establishes
the current-session and report-only behavior used as the basis for the new checklist.

## Scope

- One synthetic conversation with a fixture repository, native session inputs for both hosts and
  a checklist under `tests/vh-adlc/retro/holdout/`.
- The existing runner's fixture, resume and evidence logic, with isolated native launch and grading
  for this pilot. The report lives under `docs/internal/evidence/retro-report-quality/`.
- One batch after a retro build and its recorded-run harness are available together at an exact
  commit. Use Linux CLI builds of Claude Code and Codex to run both under the same boundary.

The prevention replay, field usefulness analysis, real PR benchmarks, scheduled runs, a new gateway
service and product behavior changes are outside this pilot. The [RELAI coding-evals guide][coding-evals]
describes the broader PR experiment if it is later selected.

## Design

### Fixture and calibration

An author who did not tune the evaluated retro prepares the conversation and checklist from the
public retro contract. They use a different task and problem instances from the tuned fixture.
The two native inputs present the same repository state and conversation. Every scored item
points to evidence and describes a pass and a concrete miss. Record the author's role and
independence from tuning.

The independently reviewed calibration set contains a passing report and four variants. Each variant
has one fault. It omits a grounded problem, reverses a required relative order, gives a proposal the
wrong home, or adds an unsupported proposal. Before launching a host's retro slots, run these five
reports through its frozen grader setup. The passing report must pass every item and each variant must
fail the intended item while passing the other items. If calibration fails or is incomplete, record
the calibration outcomes, mark the host inconclusive and leave its retro slots unlaunched with that
reason.

### Execution boundary

Use disposable Linux environments with role-specific input directories and fresh native profiles.
Mount only the runtime, frozen package and docs cache, synthetic fixture repository and resume data
for the evaluated role. Give it a writable working copy of the fixture and its own state and output.
The grading role receives only the frozen checklist and prompt plus the shown report and the saved
record where a checklist item requires it. Give it read-only inputs and disable tools during grading.
Neither role mounts the source checkout, operator home, other's files or any earlier session profile.
The launcher refuses the current runner's login-copying path and clears inherited credentials,
connectors, SSH agents and environment configuration before launching either client.

Use an existing, owner-approved inference gateway. Configure Claude Code's gateway endpoint and
Codex's custom Responses provider. The gateway attaches provider credentials outside the disposable
environment and exposes only the selected inference models on a run-scoped route, with the approved
aggregate spend cap. Supply no usable provider or gateway secret to either role. Limit outbound
network access to that route and seed the verified binary and docs cache before entering the boundary.
Run a synthetic preflight with the actual launcher, native CLIs and a dummy gateway. Check that the
evaluated role can read its fixture, that the grading role receives its assigned bytes, and that
neither can read planted values from the operator environment, home, process information, or the
other role's private files. Check that non-gateway egress fails. A missing compatible gateway,
unproven boundary or absent provider and budget approval blocks paid launch.

### Attempts and grading

Publish a private manifest before launch with both client builds and model settings, plugin and
binary identities, docs revision, session inputs, rubric and prompt hashes, calibration hashes,
timeouts and slots. There are five retro slots per host. Use a fresh profile and output directory
for each invocation. For each completed retro, verify from the native capture that the session
resumed the frozen conversation, loaded the skill from the installed package matching the manifest,
and used the effective docs pin. Save the observed CLI version and model with both roles' results.
A version, model, fixture, skill or docs mismatch makes a slot incomparable. Mark unknown model
identity separately and exclude the affected slot or grade from comparable results.

Retain the retro's existing deterministic checks for allowed effects and redaction. A grade is valid
when its process exits successfully within its limit and its reply contains exactly one well-formed
`ITEM` verdict per expected checklist ID, with evidence for each `FAIL` and no other lines. A timeout,
nonzero exit or launch failure is an execution error even with a complete reply. A successful process
that returns invalid output is unscored. Keep deterministic failures visible in all categories. A
complete pass requires a comparable valid grade with every item passing and all deterministic checks
passing.

Allow up to ten minutes per retro and three minutes per primary grade, calibration grade or repeat
grade. The batch allows ten retros and up to 24 grading sessions including calibration and repeats.
Stop launching when the approved spending cap or session limit is reached and record unused slots
with that reason. Offline checks and reconciliation use synthetic inputs. Any extra live review
reruns or new batch need their own budget approval.

On the controller, take an exclusive local batch lock before reading or changing the manifest's
run state. Under the lock, persist the started marker before launching and finalize a slot only with
a complete result written atomically. A second live controller refuses the same batch. After
interruption, a new controller checks that the original environment has stopped before recording a
started slot with no final result as interrupted. It resumes only unstarted slots. Refuse resume if
the frozen inputs or installed client version changed, including an upgrade or rollback. Retain the
original batch and use a new manifest for runs made with changed inputs.

### Evidence

For each host, select the first numbered slot with a comparable valid grade. Send its unchanged
report, any required record and checklist to two fresh graders in the same frozen setup. Store the
initial grade and both attempts. Report item-level verdicts and disagreement across available
comparable grades. Record a reason for each unavailable or incomparable grade. When there is no
eligible report, record that consistency could not be measured.

Publish one row per retro slot, calibration and regrade, with its outcome and evidence reference.
Show how many of the five planned slots completed with a full pass as an execution count and list
incomparable, unscored and failed executions. Report a quality fraction only when at least three
slots have valid comparable primary grades. Its denominator is those valid comparable slots and
its numerator is the slots with complete passes. Show per-item results for valid grades. Unknown
or changed model identity stays visible with its own status. A host below the minimum or with no
valid calibration is inconclusive, and that host does not meet the pilot goal. Label the original
fixture rates with their own revisions, versions and denominators.

Keep raw reports, traces and diagnostics in private runner storage. Publish only reviewed synthetic
extracts and a manifest of what was retained or withheld, with evidence hashes where safe to share.
Document the exact runner command and review procedure. After a result is used to tune the skill,
label it as a regression result in later comparisons. Independent measurement then needs another
unseen conversation and checklist.

## Acceptance Criteria

- [ ] AC-01: The frozen batch identifies a new independently authored conversation with equivalent
      native inputs and a checklist calibrated on each host to catch a missed problem, wrong relative
      order, wrong home and unsupported proposal.
- [ ] AC-02: Synthetic verification proves role, credential and network isolation. Every launched
      slot is bound to the resumed fixture, installed skill, effective docs revision, client and
      model. All five slots per host are accounted for without replacing a failed or interrupted run.
- [ ] AC-03: For the first eligible report on each host, the record shows three independent grading
      attempts over identical input, with each verdict or a reason it is unavailable or incomparable.
      A host without an eligible report records why.
- [ ] AC-04: The evidence accounts for all outcomes and publishes an interpretable quality result
      from at least three valid comparable slots on each host. A host below that threshold is marked
      inconclusive and leaves this criterion unmet. The tuned results are identified separately.
      A reviewer can reproduce the evidence checks without exposing private runner records.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Compare the repository state and ordered turns across the two native inputs. Verify the fixture author's independence and all manifest hashes. Run the five frozen calibration reports using the documented grader command on each host. The good report passes every item and each deliberate fault fails exactly its intended item. A failed calibration prevents retro launch on that host. |
| AC-02 | Exercise the committed `tests/vh-adlc/retro/runs/run.ts` pilot procedure on both hosts. First run the dummy-gateway boundary probes with synthetic markers in the operator home, environment, process metadata and each role's private inputs. Verify assigned inputs are readable and unassigned files, values and network destinations cannot be reached. Compare native resume, loaded package and effective docs evidence against the manifest. Inject input, client and model mismatches and exercise simultaneous launch, interruption, resume, client upgrade and rollback using offline fixtures. An exact `ITEM` set passes parser validation. Duplicate or unexpected IDs, malformed or missing verdicts, and a nonzero exit after complete output cannot earn a valid grade. In both shown and saved text, a planted fixture token such as `GITHUB_TOKEN=fixture-secret-value` fails the redaction check. `GITHUB_TOKEN=<REDACTED>` and prose containing `secretary` pass. |
| AC-03 | Grade the selected report twice more. Compare input hashes and fresh native session identifiers. Verify disagreements from item-level grades. Use offline captures for a timeout after an eligible initial grade and for a host without an eligible report. |
| AC-04 | Recount rows and recompute the two denominators from the manifest and retained verdicts. Exercise zero valid grades, a mixed-identity batch and a publishable result on each host. Compare published evidence hashes with retained outputs and verify the tracked tree contains only reviewed synthetic extracts and manifests, with a withheld sample and raw traces absent. A fresh reviewer can rerun the offline checks and recompute the live results from authenticated captures. |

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
- [RELAI coding-evals guide][coding-evals] describes the separate PR-based experiment.
- [Native client helper][native-client] shows how the current runner prepares login and profiles.
- [Claude Code gateways][claude-gateway] and [Codex configuration][codex-config] describe model endpoint configuration.
- [RELAI evaluation and review](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/evaluation-and-review.md#compare-like-with-like) describes freezing inputs before comparison.

[retro-evidence]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/docs/internal/evidence/session-retrospective/README.md
[runner]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts
[retro-spec]: https://github.com/michielvha/vh-adlc/blob/8be7c85249849c0d7b824f6615978279896ce8a1/docs/specs/session-retrospective.md#test-plan
[usefulness]: https://github.com/michielvha/vh-adlc/issues/214
[coding-evals]: https://github.com/relai-ai/agent-eval-loop/blob/main/docs/coding-evals.md
[native-client]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/triage/controller-clients.ts
[claude-gateway]: https://code.claude.com/docs/en/llm-gateway
[codex-config]: https://developers.openai.com/codex/config-reference
