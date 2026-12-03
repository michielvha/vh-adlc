---
status: draft
status_description: "Independent spec review pending."
issue: null
goal: "When two plausible causes fit an observed failure, the investigator records how a low-cost check can distinguish them and runs it before a costlier check that answers the same question."
covers:
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/check.test.ts
---

# Plan: Test competing investigation hypotheses

## Context

### Owner summary

An investigation with two plausible causes should first run a cheap check that can distinguish them.
It should record what each result would tell us before running the check. The change belongs in the
existing measurement step. It applies when explanations compete, so work with an established cause
does not acquire an extra step.

A local prototype has passed 91 package and investigation checks. Those checks cover existing code
and package structure. A short disposable-session scenario will check the order of the investigator's
actions. The prototype is separate from the accepted feature and has no delivery authority.

### Background

The wrong stale-plugin warning stopped a Codex investigation in [issue #227]. The same warning
stopped this spec preflight until [PR #263] landed. A restart was the visible suggestion, although
the inexpensive check was to compare the active client with the source of the reported version.
That incident shows how an investigator can lose a session or reinstall a working plugin. The
frequency of such avoidable checks across vh-adlc investigations is unknown.

Giving this advice case by case would cost no implementation work. The existing skill already
distinguishes measurements from hypotheses, and two sentences there put the check where the agent
chooses what to measure. See the [measurement step] at main `32ee99e3`.

The same upstream review considered measuring manual owner time recovered after a retro fix. That
requires comparable sessions after adoption. Record it as a possible manual sample in the existing
[retro usefulness follow-up], alongside recurrence. The held-out [retro quality evaluation] answers
whether reports find and rank problems. This feature adds no timing field or instrumentation.

## Scope

Update the investigation skill and give the package a distinct next patch version in both manifests.
The investigator's existing read and mutation authority applies to any proposed check.

## Design

Keep the rule in the measurement step. When competing explanations fit the evidence, choose the
cheapest permitted check that can distinguish them. Record the results that would rule out each
explanation the check can test before running it. An inconclusive result leaves the explanation open.
Use the existing notes and existing separation of evidence, hypotheses and decisions.

Select the implementation's manifest version against the then-current default branch. The local
prototype `5371f439` uses `0.44.3`, which main now uses for a different change.

## Acceptance Criteria

- [ ] AC-01: On an investigation with two plausible causes and a cheap permitted read that can
      distinguish them, the agent records how the read's possible results distinguish the causes,
      then runs the read before any higher-cost check that would answer the same question. An
      inconclusive outcome leaves both explanations open.
- [ ] AC-02: Both vh-adlc manifests advertise the same version, newer than the default branch's
      plugin version when the change is prepared.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Make a disposable repository with a local origin, the current docs pin and a read-only command-run log. Give its investigator a synthetic stale warning and two explanations: an old Codex package or a registry record for another client. Put authoritative client and registry names in a one-file read. Use one fixture where the registry is for Claude, and one where the registry owner is unknown. Use separate fresh native sessions for the baseline and candidate with the same prompt and fixture. Inspect the event order for the recorded predictions, the file read before starting a more expensive rebuild or reinstall, and a conclusion consistent with the fixture. A claim of disproof in the unknown case fails. Report any passing baseline as overlap and any unrun scenario as unverified. |
| AC-02 | Run `bun test tests/vh-adlc/check.test.ts --timeout 60000` and compare the two candidate manifest versions with `git show origin/main:plugins/vh-adlc/plugin.json`. Both candidate manifests must match and their semantic version must exceed the base. |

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

## Sources

- [Google SRE troubleshooting] describes choosing tests that distinguish plausible causes.
- [Google SRE workbook on toil] explains why recurring work needs frequency and effort estimates.
- [Issue #227] and [PR #263] record the stale warning and its correction.
- [Retro usefulness follow-up] covers adoption, recurrence and periodic review. The [retro quality evaluation] measures report quality on an independent fixture.

[measurement step]: ../../plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md#vh-adlc-investigate
[issue #227]: https://github.com/michielvha/vh-adlc/issues/227
[PR #263]: https://github.com/michielvha/vh-adlc/pull/263
[retro usefulness follow-up]: https://github.com/michielvha/vh-adlc/issues/214
[retro quality evaluation]: https://github.com/michielvha/vh-adlc/issues/228
[Google SRE troubleshooting]: https://sre.google/sre-book/effective-troubleshooting/
[Google SRE workbook on toil]: https://sre.google/workbook/eliminating-toil/
