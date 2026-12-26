---
status: planned
status_description: "Accepted by the owner on 2026-12-25; ready for task planning. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "At its context check, a running session stops for a newer installed plugin only when that release says an older session must not write, and otherwise keeps working and is told a newer version exists."
covers:
  - plugins/vh-adlc/session-floor.json
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/scripts/retro/cli.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/
  - scripts/release/
  - tests/vh-adlc/loop/plugin-version.test.ts
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/session-floor.test.ts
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
for a session below it, and also when the floor cannot be read, the versions cannot be compared or the
installed plugin is older than the running one. A session at or above the floor gets `behind: true`, keeps
working, and says once in its report that a newer version is installed.

A binary fix reaches users through the plugin's lock, so it uses the same floor. The fix's pull request leaves
a marker in the file, and the lock step turns it into a floor at the plugin version that first carries the
fixed binary, so no release ships the fix without its floor.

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
One spec review of record (R-1) has run and its findings are applied: the note now reaches the user through
the skills, the floor follows a renumbered version, the binary fix has no window without a floor, and reload
is weighed below. Accepting this document authorises implementing it on a feature branch; merging
and releasing stay separate.

### Background

Harm: sessions are interrupted and replaced for releases that may not affect them. Each replacement costs a
handoff, an archive, a fresh session that re-reads everything, and often an owner turn. The simplest
alternative without machinery is to release less often, by batching. That lowers the count and keeps the rule
that any release stops everyone, and it works against the short path from fix to adopter that the release
workflow was built for (`docs/internal/releasing.md`). The design keeps frequent releases and makes the stop
depend on what the release declares.

A second alternative is the harness's own plugin reload: a session that reloads runs the installed version and
needs no replacement. The Claude Code documentation says: "To load the new versions in a running session, run
`/reload-plugins`. Otherwise, they load by the next time you start Claude Code." That is a command the user
types in the session. An attended session can use it, and the stale warning now says so.
It does not answer the harm for the sessions that suffer it most: a sub-session under orchestration has no
person at its prompt, the agent has no tool call that reloads, and a reload in the middle of an operation
would swap the procedure under work already begun. For those sessions the choice stays between stopping and
continuing on the old version, which is what the floor decides.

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

- The stop itself. Every skill keeps its sentence about `plugin.stale`, and only what makes it true changes.
  Each of those sentences gains one clause about `plugin.behind`.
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
| Stale | A running session whose plugin differs from the installed one and is below its floor, or whose floor cannot be read, or whose installed plugin is older than the running one, or whose versions cannot be compared; it stops before any write, as today |

### The floor file

`plugins/vh-adlc/session-floor.json` holds two fields, and a third only while a binary fix waits for its lock:

- `floor`: a version `X.Y.Z`. A running plugin older than this is stale.
- `reason`: one sentence saying what an older session would get wrong. It is shown in the warning.
- `pending_binary`: optional, a sentence in the same sense as `reason`, for a fix in the binary that no plugin
  version carries yet.

The file ships with `floor` set to the plugin version in which this feature merges, so every session started
before it is stale once, as today.

### When a pull request raises the floor

A change raises `floor` to the plugin version that pull request ships with when an older session that keeps
writing would do harm. The floor is written in the same commit that sets the pull request's final plugin
version, and a later renumbering moves the floor with it. That is the case when the change:

- fixes a gate, a freshness answer, a review-route check or an authority rule that an older session would
  apply wrongly;
- fixes a security defect in a script or skill;
- changes a format that sessions share, so that an older writer would damage it: the work-ownership
  reservation ref, a journal, the workstream ledger, the rules a moved docs pin brings.

When the fix is in the binary, its pull request leaves `floor` alone and adds `pending_binary` with the
reason. A new script, `scripts/release/apply-pending-floor.sh <tag> <plugin version>`, is called by
`scripts/release/lock-binary.sh` after it has bumped the manifests (`scripts/release/lock-binary.sh:51-53`),
with the tag it locks and the plugin version it bumped to. When the file has `pending_binary` and the commit
that added it is an ancestor of that tag, the script sets `floor` to that plugin version, moves the sentence to
`reason` and removes `pending_binary`. Otherwise it changes nothing, so a lock run for an earlier tag does not
consume a marker meant for a later fix. The lock workflow's one commit then carries the lock, the version and
the floor. The comparison ignores `pending_binary`.

Everything else leaves the file alone: wording, including wording in `references/authority.md`; a pin move
that changes no rule; documentation; a new operation; a fix to a helper that an older session runs from its
own copy; a test; a dependency update.

`docs/internal/releasing.md` states this rule, and says that a reviewer of a plugin pull request checks the
floor decision. The package check verifies the file's shape: the fields above and no other, a `floor` of three
numbers that is not higher than the plugin version, and a non-empty `reason`. It also compares `floor` with
the one in the default branch's copy, read with `git show origin/<default branch>:plugins/vh-adlc/session-floor.json`:
a floor that differs from it must equal the tree's plugin version and must not be lower. When that copy cannot
be read, the comparison is reported as skipped and does not fail.

### The comparison

`pluginStatus` keeps its answer for a host other than Claude Code, for a missing, unreadable or malformed
install record, and for equal versions. For a Claude Code session whose installed version differs from the
running one it now:

1. Answers `stale: true` with today's warning, extended by "or reload plugins where the host offers it", when
   the installed version is older than the running one, when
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

It keeps working. Each skill that reads the context, the nine listed in Background, keeps its stop on
`plugin.stale` and gains one clause in the same sentence: when `plugin.behind` is true, continue and include
`plugin.note` once in the operation's report. `references/loop-settings.md` gains the two definitions. The
answer is an observation at the time of the check: it grants no authority and replaces no gate.

In `references/orchestrate.md`, the Plugin upgrades section keeps its rules for stale sessions and gains one
sentence: a behind sub-session keeps its work, the status pass table shows it as behind with the version it
runs, and it is replaced only when it is suspended or finished for another reason. The existing rules for
archiving and handoff are unchanged. `docs/concepts/orchestration.md` and the package check that pins its
wording say the same.

A behind session runs from its own plugin directory, for longer than sessions do today. If the host has
removed that directory, the session's next script call fails. No general rule covers that today, so
`references/loop-settings.md` gains one: when the running plugin's own directory, or a script or file in it, is
missing, the operation stops before any write and reports it, and it never runs a script from another
version's directory.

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
      define stale and behind as the glossary does, say a behind sub-session is not suspended for that reason,
      and say the status pass table shows it as behind with the version it runs.
- [ ] AC-10: Each skill that reads the context tells the agent to continue and to report `plugin.note` once
      when `plugin.behind` is true, in the sentence that holds its stop on `plugin.stale`.
- [ ] AC-11: `references/loop-settings.md` says that an operation stops before any write and reports when the
      running plugin's directory or a file in it is missing, and never runs another version's script.
- [ ] AC-12: The package check fails for a floor that differs from the default branch's and does not equal the
      tree's plugin version, and for one lower than the default branch's.
- [ ] AC-13: `apply-pending-floor.sh` turns a file with `pending_binary` into one whose floor is the given
      plugin version and whose reason is that sentence when the marker's commit is an ancestor of the given
      tag, changes nothing when it is not or when there is no marker, and the lock script calls it with the
      tag and the version it bumped to.
- [ ] AC-08: `docs/internal/releasing.md` states when a pull request raises the floor, that the floor is set
      with the final version, and the marker for a binary fix, and the plugin guide tells a user what `behind`
      means and how to load the newer version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | New cases in `tests/vh-adlc/loop/plugin-version.test.ts`, using its `context` helper with a fake install record whose `installPath` is a temporary directory holding a `session-floor.json`: a floor below, equal to and above the running version, and one case `0.9.0` against `0.10.0` for numeric order. No `vh-adlc` on `PATH` in these cases. Assert the whole `plugin` object and the warning's last sentence |
| AC-03 | The same file, one case per cause: no `installPath`, no file, a file with mode 000, a file that is not JSON, a file missing `reason`, a floor `1.2`, and an installed version lower than the running one. Each expects `stale: true` and the cause in the warning. One more case writes a malformed file, then a valid one, and expects stale then behind |
| AC-04 | The existing cases of that file for Codex and Antigravity markers, no install record and equal versions pass with unchanged expectations, plus one new case with an install record that is not JSON, expecting `stale: false` |
| AC-05 | A test that runs retro's context and the loop's context against the same fake install record for the three outcomes equal, behind and stale, and compares `stale` and `behind` |
| AC-06 | Cases in `tests/vh-adlc/check.test.ts` on temporary copies of the plugin, one per defect, one valid file, and one valid file with `pending_binary` |
| AC-07 | The existing orchestration wording check in `tests/vh-adlc/check.test.ts` is updated to the new sentences, the status-table sentence included, and fails on the text at `6f671969`; a test requires both definitions in `references/loop-settings.md` |
| AC-10 | A case in `tests/vh-adlc/check.test.ts` over the nine skill files. Must pass: a context sentence that holds both "`plugin.stale` is true, stop before any write" and "`plugin.behind` is true, continue and include `plugin.note` once in the report". Must fail: the sentence at `6f671969`; a skill that names `plugin.behind` outside that sentence; a sentence that tells the agent to stop when behind |
| AC-11 | A case in the same file that requires the rule's sentence in `references/loop-settings.md`. Must fail: the text at `6f671969`, and a sentence that allows running the installed version's script |
| AC-12 | Cases in `tests/vh-adlc/check.test.ts` on a scratch Git history with an `origin` ref for the default branch: floor unchanged; floor raised to the tree's plugin version; floor raised to a lower version than the tree's; floor lowered; and no readable default-branch copy, expecting pass, pass, fail, fail and a reported skip |
| AC-13 | `tests/vh-adlc/session-floor.test.ts` runs `scripts/release/apply-pending-floor.sh` in scratch repositories: a marker commit before the tag, a marker commit after the tag, and no marker, and compares the files. A case requires `scripts/release/lock-binary.sh` to hold an uncommented call `apply-pending-floor.sh "$tag" "$next"` on a line after the one that rewrites the manifests; that case checks the call's presence and place, not a full lock run, which needs a signed release |
| AC-08 | Reading the two pages against "When a pull request raises the floor": each rule and each exclusion appears in `docs/internal/releasing.md`, and the guide names `plugin.behind` and the restart |

Not proven by these tests: what a live Claude Code session loads after an update. The fake install record
proves the comparison. One manual run, recorded as evidence when the feature is implemented, installs a newer
plugin with an unchanged floor under a running session and confirms that its next operation continues and
shows the note.

## Tasks

- [ ] T1 `tests/vh-adlc/loop/plugin-version.test.ts` - failing cases for behind, stale below the floor, numeric order and each unreadable-floor cause; fail because `behind` does not exist (AC-01, AC-02, AC-03)
- [ ] T2 `plugins/vh-adlc/session-floor.json`, `plugins/vh-adlc/scripts/loop/plugin-version.ts` - the floor file and the comparison as one exported function; T1 passes and the existing cases pass unchanged (AC-01, AC-02, AC-03, AC-04)
- [ ] T3 `tests/vh-adlc/loop/plugin-version.test.ts` - a case with an install record that is not JSON expects `stale: false` (AC-04)
- [ ] T4 `tests/vh-adlc/retro/` - a failing test that compares retro's context with the loop's for equal, behind and stale (AC-05)
- [ ] T5 `plugins/vh-adlc/scripts/retro/cli.ts` - `hostPluginStatus` calls the shared comparison; T4 passes (AC-05)
- [ ] T6 `tests/vh-adlc/check.test.ts` - failing cases for the floor file's shape and for a floor that differs from the default branch's without equalling the plugin version, or is lower (AC-06, AC-12)
- [ ] T7 `tests/vh-adlc/check.test.ts` - the package check for the floor file; T6 passes (AC-06, AC-12)
- [ ] T8 `tests/vh-adlc/session-floor.test.ts` - failing tests for `apply-pending-floor.sh` with a marker before the tag, after the tag and absent, and for the call in the lock script (AC-13)
- [ ] T9 `scripts/release/apply-pending-floor.sh`, `scripts/release/lock-binary.sh` - the script and its call after the manifest bump; T8 passes (AC-13)
- [ ] T10 `tests/vh-adlc/check.test.ts` - failing text checks for the two definitions and the missing-directory rule in `references/loop-settings.md`, the behind sentences in `references/orchestrate.md` and `docs/concepts/orchestration.md`, and the `plugin.behind` clause in the nine skills (AC-07, AC-10, AC-11)
- [ ] T11 `plugins/vh-adlc/references/loop-settings.md` - stale, behind and the rule for a missing plugin directory; its part of T10 passes (AC-07, AC-11)
- [ ] T12 `plugins/vh-adlc/references/orchestrate.md`, `docs/concepts/orchestration.md` - a behind sub-session is not suspended and shows in the status table; their part of T10 passes (AC-07)
- [ ] T13 `plugins/vh-adlc/skills/` - the `plugin.behind` clause in the context sentence of the nine skills; the rest of T10 passes (AC-10)
- [ ] T14 `docs/internal/releasing.md`, `docs/user-guides/managing-plugins.md` - when a pull request raises the floor, the marker for a binary fix, and what behind means for a user; read against Design (AC-08)
- [ ] T15 `docs/internal/evidence/` - the record of one manual run: a newer plugin with an unchanged floor installed under a running session, whose next operation continues and shows the note (AC-01)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `f2feb82` | claude-opus-5-5 | procedural | Advisory pass on the host reviewer, because the configured Codex route was unavailable: 5 should-fix, 1 nit. |
| 2026-12-25 | R-1 | spec | `247cdbc7` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria, Test Plan; Design, What a behind session does; frontmatter goal
EVIDENCE: The goal says a behind session "keeps working and is told a newer version exists". The only telling path is "`references/loop-settings.md` ... says that an operation reports `plugin.note` once in its report", and Scope keeps every skill's sentence unchanged ("Every skill keeps its sentence about `plugin.stale`"). At f2feb825 every skill's context line reacts only to `plugin.stale` and `plugin.binary_warning` (for example `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:56`), and none tells the agent to read loop-settings.md beyond its Instruction freshness section. AC-07 checks only that loop-settings.md holds the two definitions. No criterion requires that an operation report `plugin.note`, and the AC-07 row ("a test requires both definitions in `references/loop-settings.md`") passes when no skill ever surfaces it. The orchestrator's "status pass table shows it as behind" is in Design but in no criterion either. The manual run that "shows the note" is tied to no criterion.
PROPOSAL: Add a criterion and a package-check row that each context-reading skill (the nine cited) reports `plugin.note` when `plugin.behind` is true, or move that instruction into the skills, which means Scope's "every skill keeps its sentence" changes; and cover the orchestrator's status-table entry for a behind sub-session in AC-07.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, When a pull request raises the floor; Design, The floor file; AC-06
EVIDENCE: The rule raises `floor` "to the plugin version that pull request sets", and the package check only requires the floor to be "not higher than the plugin version". In this repository a branch does not know its final version while it works: c343a29c "use a placeholder version the package checks accept" sets 0.999.0, and the real version is set in a late commit (217923db "set plugin version 0.60.8 ..."); parallel branches merge main repeatedly (157c377c, 275e7c19, 4e2d4bc5). If a fix branch writes floor 0.61.0 and another release takes 0.61.0 first, renumbering the fix to 0.62.0 while leaving the floor at 0.61.0 passes the package check, and a session on 0.61.0, which lacks the fix, is behind and keeps writing. That is the exact failure the goal exists to prevent, and nothing mechanical or written catches it.
PROPOSAL: State in the rule and in `docs/internal/releasing.md` that the floor is set in the same commit that sets the final plugin version, and that any later renumbering moves a floor equal to the old version with it; consider making the package check require, when `session-floor.json` changed in the diff against main, that `floor` equals the plugin version.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, What a behind session does
EVIDENCE: "If the host has removed that directory, the session's next script call fails. The skills' existing rule for an operation whose helper cannot run applies: stop, report that the running plugin's directory is gone, and restart the session." At f2feb825 no such general rule exists: `git grep -i "helper cannot run|cannot run|script.*fails|helper.*missing"` over `plugins/vh-adlc/skills` and `references/loop.md`, `loop-settings.md`, `authority.md` finds only operation-specific cases (clean.md "When the binary cannot run", retro's unreadable folder, implement/ship's "unreadable policy"). Behind sessions now live longer than today, so reaching a removed directory becomes more likely, and an agent without a rule may improvise, for example by running the installed newer plugin's script, which mixes versions mid-operation.
PROPOSAL: Either add that rule (stop and report when the running plugin's own directory or a helper in it is missing, never substitute another version's script) to `references/loop-settings.md` with a criterion and a check, or drop the claim and state the case as a limit.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Background (harm statement and Native feature check); Context, Owner summary (Not included)
EVIDENCE: The harm is the replacement cost: "a handoff, an archive, a fresh session that re-reads everything, and often an owner turn". The only rejected alternative is releasing less often. The document itself says "Claude Code can reload plugins inside a session, and a session that reloaded runs the installed version", and `AGENTS.md` (Native harness features) says "When a supported harness provides a native feature for something vh-adlc needs, use it." Changing the stale warning and the orchestrator's rule to reload in place, instead of suspend, archive and replace, would remove most of that cost without a floor file. The document lists reload under "Not included" but never says why it does not answer the harm, for example that an agent cannot trigger it itself or that it does not reach sub-sessions.
PROPOSAL: In Background, weigh native reload as the simplest alternative: state what it cannot do for unattended sub-sessions and orchestrators, and why the floor is still needed, or adopt reload as the stale remedy and keep the floor only for the part reload cannot cover.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design, When a pull request raises the floor (binary fix); Context, Owner summary
EVIDENCE: "When the fix is in the binary, the floor is raised in a second pull request, after the lock commit has put the fixed binary into a plugin version, to that version." `docs/internal/releasing.md:50-57` says the lock workflow opens and auto-merges the `chore` PR once CI passes, so the release with the fixed binary ships with the old floor, and the floor only follows after a manual PR and another release. A user who installs in that window gets a plugin whose release does not stop sessions still running the defective binary, for a gate, authority or security fix, and those sessions keep writing until the user installs again. Today any version change stops them.
PROPOSAL: Have the lock step apply the floor itself when the binary change asks for one (for example a marker the fix PR leaves that `lock-binary.sh` turns into `floor` = the version it bumps to), or state this window as a limit with its consequence.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design, Glossary (Stale); Context, Owner summary; AC-07
EVIDENCE: The Glossary defines stale as "differs from the installed one and is below its floor, or whose floor cannot be read", and the Owner summary says the command "reports `stale` only for a session below it". The Comparison's step 1 also makes an installed version older than the running one stale, and so does a version that is not three numbers. AC-07 requires the three pages to define stale "as the glossary does", so they would leave out the rollback case.
PROPOSAL: Add "or whose installed plugin is older than the running one, or whose versions cannot be compared" to the Glossary's Stale entry and to the Owner summary sentence.

## Sources

- [Discover and install plugins, Keep plugins updated](https://code.claude.com/docs/en/plugins/install#keep-plugins-updated):
  a running session loads an updated plugin when the user runs `/reload-plugins`, and otherwise at the next
  start.
