---
status: draft
status_description: "Draft, revised after an advisory read at 63fedc39; no review of record and no acceptance yet."
issue: null
goal: "At its context check, a running session stops for a newer installed plugin only when that release says an older session must not write, and otherwise keeps working and is told a newer version exists."
covers:
  - plugins/vh-adlc/session-floor.json
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/scripts/retro/cli.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/orchestrate.md
  - tests/vh-adlc/loop/plugin-version.test.ts
  - tests/vh-adlc/check.test.ts
  - docs/internal/releasing.md
  - docs/concepts/orchestration.md
  - docs/user-guides/managing-plugins.md
---

# Plan: Plugin session floor

Each plugin release names the oldest plugin version that may keep writing. At its context check, a running
session below that floor stops as it does today. A session at or above it continues and reports that it is
behind.

## Context

### Owner summary

Today a Claude Code session stops before its next write once the installed plugin's version differs from the
one the session started with and the session runs its context check again. The plugin's version changed 53
times in the last 30 days. The largest adopter's workstream log reports nine sub-sessions archived and
replaced through a handoff with a stale plugin as the stated reason, in eleven days.

This feature adds one small file to the plugin, `session-floor.json`, with one version number: the oldest
plugin version that may keep writing. A pull request raises it only when an older session would write
something wrong: a gate or authority fix, a security fix, a change to a format two sessions share. Every other
release leaves it alone. The context command reads the floor from the installed plugin and reports `stale`
only for a session below it. A session at or above it gets `behind: true` and keeps working.

A binary fix reaches users through the plugin's lock, so it uses the same floor: once the lock commit has put
the fixed binary into a plugin version, a one-line change raises the floor to that version.

The floor is a judgement the pull request's author makes and its reviewer checks. Nothing mechanical decides
it. A floor raised too often gives today's behaviour. A floor that should have been raised and was not leaves
a session on an older rule until its next restart, which is what every Codex session does today, because Codex
cannot make the comparison. When the installed plugin's floor cannot be read, the session stops, as today.

The answer holds at the moment of the check. It does not interrupt an operation already under way, grants no
authority and replaces no gate.

Not included: detecting a newer version that is published and not installed, any change for hosts other than
Claude Code, and reloading a plugin inside a running session.

Nothing is built yet and the checks in the Test Plan are planned. An advisory read of the first draft led to
one floor instead of two and to dropping a path-based test that would have forced a floor for wording changes.
No review of record has run. Accepting this document authorises implementing it on a feature branch; merging
and releasing stay separate.

### Background

Harm: sessions are interrupted and replaced for releases that may not affect them. Each replacement costs a
handoff, an archive, a fresh session that re-reads everything, and often an owner turn. The simplest
alternative without machinery is to release less often, by batching. That lowers the count and keeps the rule
that any release stops everyone, and it works against the short path from fix to adopter that the release
workflow was built for (`docs/internal/releasing.md`). The design keeps frequent releases and makes the stop
depend on what the release declares.

Measured at `6f671969`:

- `plugins/vh-adlc/scripts/loop/plugin-version.ts:59-62` returns `stale: true` whenever the install record's
  version is not equal to the running one. Nothing compares which is newer or what changed. A missing,
  unreadable or malformed install record gives `stale: false` (`:51-59`).
- Retro computes the same answer itself: `hostPluginStatus` in `plugins/vh-adlc/scripts/retro/cli.ts:32-74`
  picks the registration for the running plugin's own install path and reports `stale` when its version
  differs.
- The stop is repeated in the skills that read the context: `skills/vh-adlc-spec/SKILL.md:56`,
  `skills/vh-adlc-tasks/SKILL.md:26`, `skills/vh-adlc-implement/SKILL.md:49`,
  `skills/vh-adlc-review/SKILL.md:27`, `skills/vh-adlc-ship/SKILL.md:51`, `skills/vh-adlc-resume/SKILL.md:41`,
  `skills/vh-adlc-investigate/SKILL.md:47`, `skills/vh-adlc-retro/SKILL.md:34` and
  `skills/vh-adlc-orchestrate/SKILL.md:30`. Orchestration suspends a stale sub-session at once
  (`references/orchestrate.md:311-316`), and on Codex applies the same rules when the operator confirms a
  different installed version (`:311-313`).
- `git log --since=2026-11-25 -p -- plugins/vh-adlc/plugin.json` shows 53 added `"version"` lines. The lock
  workflow raises the patch version on every binary change (`scripts/release/lock-binary.sh:51-53`).
- A running session keeps a complete older plugin: on the measuring host the plugin cache holds one directory
  per version, 23 of them, each with its skills, scripts and `vh-adlc.lock.json`. Claude Code marks the
  superseded ones with an `.orphaned_at` file. They were still present five weeks after being superseded;
  nothing guarantees how long they stay.
- The install record names the installed version's directory as `installPath`
  (`plugins/vh-adlc/scripts/retro/cli.ts:44-54` reads that field).
- The public orchestration page and a package check pin the sentence that any version difference is stale
  (`docs/concepts/orchestration.md`, Plugin upgrades; `tests/vh-adlc/check.test.ts:1091`).

Native feature check: Claude Code can reload plugins inside a session, and a session that reloaded runs the
installed version, so the comparison answers "equal" with no change here. No supported harness offers a
compatibility floor between versions, which is the part built here. If a harness adds one, this file is
retired in favour of it.

## Scope

In scope:

- `plugins/vh-adlc/session-floor.json` and the rule for raising it.
- `pluginStatus` in `scripts/loop/plugin-version.ts` and the same rule in retro's `hostPluginStatus`.
- The text that describes staleness in `references/loop-settings.md`, `references/orchestrate.md`,
  `docs/concepts/orchestration.md`, the release notes in `docs/internal/releasing.md` and the plugin guide.
- Tests in `tests/vh-adlc/loop/plugin-version.test.ts` and `tests/vh-adlc/check.test.ts`.

Out of scope, by name:

- The stop itself. Every skill keeps its sentence about `plugin.stale`; only what makes it true changes.
- A separate floor for the binary.
- A mechanical rule that decides when the floor rises.
- Detecting a release that is published and not installed on the host.
- Codex, Antigravity and other hosts, where the comparison stays unavailable and the operator-confirmed rule
  in `references/orchestrate.md` stays as it is.
- Interrupting an operation between its context check and its writes.
- Not handled: which registration applies in a linked worktree outside a project install's path. The existing
  selector decides, as today (`plugins/vh-adlc/scripts/loop/plugin-version.ts:30-36`).
- The other plugins in this repository.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Floor | The oldest plugin version that the installed plugin lets a running session keep writing with |
| Behind | A running session whose plugin is older than the installed one and at or above the installed plugin's floor |
| Stale | A running session whose plugin differs from the installed one and is below its floor, or whose floor cannot be read; it stops before any write, as today |

### The floor file

`plugins/vh-adlc/session-floor.json` holds exactly two fields:

- `floor`: a version `X.Y.Z`. A running plugin older than this is stale.
- `reason`: one sentence saying what an older session would get wrong. It is shown in the warning.

The file ships with `floor` set to the plugin version in which this feature merges, so every session started
before it is stale once, as today.

### When a pull request raises the floor

A change raises `floor` to the plugin version that pull request sets when an older session that keeps writing
would do harm. That is the case when the change:

- fixes a gate, a freshness answer, a review-route check or an authority rule that an older session would
  apply wrongly;
- fixes a security defect in a script or skill;
- changes a format that sessions share, so that an older writer would damage it: the work-ownership
  reservation ref, a journal, the workstream ledger, the rules a moved docs pin brings.

When the fix is in the binary, the floor is raised in a second pull request, after the lock commit has put the
fixed binary into a plugin version, to that version.

Everything else leaves the file alone: wording, including wording in `references/authority.md`; a pin move
that changes no rule; documentation; a new operation; a fix to a helper that an older session runs from its
own copy; a test; a dependency update.

`docs/internal/releasing.md` states this rule, and says that a reviewer of a plugin pull request checks the
floor decision. The package check only verifies the file's shape: two fields, a `floor` of three numbers that
is not higher than the plugin version, and a non-empty `reason`.

### The comparison

`pluginStatus` keeps its answer for a host other than Claude Code, for a missing, unreadable or malformed
install record, and for equal versions. For a Claude Code session whose installed version differs from the
running one it now:

1. Answers `stale: true` with today's warning when the installed version is older than the running one, when
   the chosen registration has no `installPath`, or when `session-floor.json` under that path is missing,
   unreadable or not in the shape above. The warning says which of these it was.
2. Answers `stale: true` when the running plugin version is lower than `floor`. The warning ends with the
   floor's `reason`.
3. Otherwise answers `stale: false`, `behind: true`, with `installed`, `floor` and a `note`: "vh-adlc
   `<installed>` is installed; this session runs `<running>`, which may keep working. Restart when convenient
   to load it."

Versions compare numerically field by field. A version that is not three numbers makes the answer stale.

The comparison lives in one exported function that both `pluginStatus` and retro's `hostPluginStatus` call
with the registration each has chosen, so the two cannot disagree on the rule.

The file is read from the installed plugin, never from the running one: the newer release is the one that
knows whether older sessions are safe. The comparison writes nothing. An update that lands between two context
calls is seen by the next call, as today; a check made while an update is half written reads a missing or
malformed file and answers stale, and the next check after the update answers from the complete file.

### What a behind session does

Nothing changes for it. Every skill acts on `plugin.stale` only. `references/loop-settings.md` gains the two
definitions and says that an operation reports `plugin.note` once in its report. The answer is an observation
at the time of the check: it grants no authority and replaces no gate.

In `references/orchestrate.md`, the Plugin upgrades section keeps its rules for stale sessions and gains one
sentence: a behind sub-session keeps its work, the status pass table shows it as behind with the version it
runs, and it is replaced only when it is suspended or finished for another reason. The existing rules for
archiving and handoff are unchanged. `docs/concepts/orchestration.md` and the package check that pins its
wording say the same.

A behind session runs from its own plugin directory. If the host has removed that directory, the session's
next script call fails. The skills' existing rule for an operation whose helper cannot run applies: stop,
report that the running plugin's directory is gone, and restart the session.

### Upgrade and rollback

A session started before this feature runs the old comparison and is stale once after the update, as today.
After that, sessions follow the floor. Rolling the plugin back to a version without the file makes the
installed version older than the running one, which is stale by step 1. No stored state is migrated and no
operator action is needed.

## Acceptance Criteria

- [ ] AC-01: In a Claude Code session whose installed plugin is newer and whose running plugin is at or above
      the installed plugin's floor, the context command reports `stale: false`, `behind: true`, the installed
      version, the floor and the note.
- [ ] AC-02: In the same session with the running plugin below the installed plugin's floor, the context
      command reports `stale: true` and a warning that ends with the floor's reason.
- [ ] AC-03: With the installed plugin's floor file missing, unreadable or malformed, with no install path in
      the registration, or with the installed version older than the running one, the context command reports
      `stale: true` and a warning that names the cause.
- [ ] AC-04: On a host that is not Claude Code, with equal versions, and with a missing or malformed install
      record, the `plugin` object is the same as before this change.
- [ ] AC-05: Retro's context reports `stale` and `behind` by the same rule as the loop's for the same running
      and installed versions.
- [ ] AC-06: The package check fails for a floor file with a missing field, an extra field, a floor that is
      not three numbers, a floor above the plugin version or an empty reason.
- [ ] AC-07: `references/loop-settings.md`, `references/orchestrate.md` and `docs/concepts/orchestration.md`
      define stale and behind as the glossary does, and say a behind sub-session is not suspended for that
      reason.
- [ ] AC-08: `docs/internal/releasing.md` states when a pull request raises the floor, including the
      second pull request for a binary fix, and the plugin guide tells a user what `behind` means and how to
      load the newer version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | New cases in `tests/vh-adlc/loop/plugin-version.test.ts`, using its `context` helper with a fake install record whose `installPath` is a temporary directory holding a `session-floor.json`: a floor below, equal to and above the running version, and one case `0.9.0` against `0.10.0` for numeric order. No `vh-adlc` on `PATH` in these cases. Assert the whole `plugin` object and the warning's last sentence |
| AC-03 | The same file, one case per cause: no `installPath`, no file, a file with mode 000, a file that is not JSON, a file missing `reason`, a floor `1.2`, and an installed version lower than the running one. Each expects `stale: true` and the cause in the warning. One more case writes a malformed file, then a valid one, and expects stale then behind |
| AC-04 | The existing cases of that file for Codex and Antigravity markers, no install record and equal versions pass with unchanged expectations, plus one new case with an install record that is not JSON, expecting `stale: false` |
| AC-05 | A test that runs retro's context and the loop's context against the same fake install record for the three outcomes equal, behind and stale, and compares `stale` and `behind` |
| AC-06 | Cases in `tests/vh-adlc/check.test.ts` on temporary copies of the plugin, one per defect, and one valid file |
| AC-07 | The existing orchestration wording check in `tests/vh-adlc/check.test.ts` is updated to the new sentences and fails on the text at `6f671969`; a test requires both definitions in `references/loop-settings.md` |
| AC-08 | Reading the two pages against "When a pull request raises the floor": each rule and each exclusion appears in `docs/internal/releasing.md`, and the guide names `plugin.behind` and the restart |

Not proven by these tests: what a live Claude Code session loads after an update. The fake install record
proves the comparison. One manual run, recorded as evidence when the feature is implemented, installs a newer
plugin with an unchanged floor under a running session and confirms that its next operation continues and
shows the note.

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
