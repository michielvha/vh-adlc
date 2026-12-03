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
