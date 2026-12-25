---
status: draft
status_description: "Draft from the product improvement review; not yet reviewed or accepted."
issue: null
goal: "A running session stops for a newer installed plugin only when that release says an older session must not write, and otherwise keeps working and is told a newer version exists."
covers:
  - plugins/vh-adlc/session-floor.json
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/orchestrate.md
  - scripts/release/lock-binary.sh
  - scripts/release/set-binary-floor.sh
  - tests/vh-adlc/loop/plugin-version.test.ts
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/session-floor.test.ts
  - docs/internal/releasing.md
  - docs/user-guides/managing-plugins.md
---

# Plan: Plugin session floor

Each plugin release names the oldest plugin and binary versions that may keep writing. A running session below
that floor stops as it does today. A session at or above it continues and reports that it is behind.

## Context

### Owner summary

Today a Claude Code session stops before its next write as soon as the installed plugin's version differs from
the one the session started with. The plugin's version changed 53 times in the last 30 days, so a session that
lives longer than half a day is stopped, and under orchestration it is archived and replaced through a handoff.
The largest adopter's workstream log records at least nine such restarts in eleven days, each for a release
that changed nothing the session used.

This feature adds one small file to the plugin, `session-floor.json`, with two version numbers: the oldest
plugin version and the oldest locked binary version that may keep writing. A pull request raises a floor only
when an older session would write something wrong: a gate or authority fix, a security fix, a change to a
format two sessions share. Every other release leaves the floor alone. The context command reads the floor from
the installed plugin and reports `stale` only for a session below it. A session at or above the floor gets
`behind: true` and keeps working; it picks up the new version the next time it would start fresh anyway.

A mistake in either direction is bounded. A floor raised too often gives today's behaviour. A floor that should
have been raised and was not leaves a session running an older rule until its next restart, which is what
every Codex session does already, because Codex cannot make the comparison at all. A test forces the floor to
rise when files that define authority or shared formats change.

Not included: detecting a newer version in the marketplace that is not installed, any change for hosts other
than Claude Code, and reloading a plugin inside a running session.

Nothing is built yet and the checks in the Test Plan are planned. One question is open for you (Q1). Accepting
this document authorises implementing it on a feature branch; merging and releasing stay separate.

### Background

Harm: sessions are interrupted and replaced for releases that do not affect them. Each replacement costs a
handoff, an archive, a fresh session that re-reads everything, and often an owner turn. The simplest
alternative without machinery is to release less often, by batching. That lowers the count and keeps the rule
that any release stops everyone, and it works against the short path from fix to adopter that the release
workflow was built for (`docs/internal/releasing.md`). The design keeps frequent releases and makes the stop
depend on the release's content.

Measured at `6f671969`:

- `scripts/loop/plugin-version.ts:59-62` returns `stale: true` whenever the install record's version is not
  equal to the running one, with the warning "restart the session to load it before continuing". Nothing
  compares which is newer or what changed.
- The stop is repeated in the skills that read the context: `skills/vh-adlc-spec/SKILL.md:56`,
  `skills/vh-adlc-tasks/SKILL.md:26`, `skills/vh-adlc-implement/SKILL.md:49`, `skills/vh-adlc-review/SKILL.md:27`,
  `skills/vh-adlc-ship/SKILL.md:51`, `skills/vh-adlc-resume/SKILL.md:41`, `skills/vh-adlc-investigate/SKILL.md:47`,
  `skills/vh-adlc-retro/SKILL.md:34` and `skills/vh-adlc-orchestrate/SKILL.md:30`. Orchestration suspends a
  stale sub-session at once (`references/orchestrate.md:311-316`).
- `git log --since=2026-11-25 -p -- plugins/vh-adlc/plugin.json` shows 53 added `"version"` lines. The lock
  workflow alone raises the patch version on every binary change (`scripts/release/lock-binary.sh:49-52`).
- A running session keeps a complete older plugin: the host's plugin cache holds one directory per version (23
  on the measuring host), each with its skills, scripts and `vh-adlc.lock.json`, and the install record names
  the installed version's directory as `installPath` (`scripts/retro/cli.ts:44-54` already reads that field).
- On hosts other than Claude Code the comparison is skipped and `stale` is always false
  (`scripts/loop/plugin-version.ts:49`), so those sessions already continue across every release.
- The largest adopter's workstream log (private) names a stale plugin as the only reason for archiving a
  sub-session on 2026-12-13, twice on 12-14, three times on 12-22 and three times on 12-23.

Native feature check: no supported harness reloads an updated plugin inside a running session or reports a
compatibility floor, so there is no native feature to use. If a harness gains in-session plugin reload, a
session that reloads is no longer behind and this comparison answers `stale: false` with no change.

## Scope

In scope:

- `plugins/vh-adlc/session-floor.json` and its rules.
- `pluginStatus` in `scripts/loop/plugin-version.ts` and the `plugin` object the context command prints.
- The lock script, which fills in the binary floor.
- The text that describes staleness in `references/loop-settings.md` and `references/orchestrate.md`, the
  release notes in `docs/internal/releasing.md` and the plugin guide.
- Tests in `tests/vh-adlc/loop/plugin-version.test.ts` and one check in `tests/vh-adlc/check.test.ts`.

Out of scope, by name:

- The stop itself. Every skill keeps its sentence about `plugin.stale`; only what makes it true changes.
- Detecting a release that is published and not installed on the host.
- Codex, Antigravity and other hosts, where the comparison stays unavailable.
- Reloading skills or scripts inside a running session.
- The other plugins in this repository.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Floor | The oldest plugin version and the oldest locked binary version that the installed plugin lets a running session keep writing with |
| Behind | A running session whose plugin differs from the installed one and is at or above the installed plugin's floor |
| Stale | A running session below the installed plugin's floor, or one whose floor cannot be read; it stops before any write, as today |

### The floor file

`plugins/vh-adlc/session-floor.json` holds exactly three fields:

- `plugin`: a version `X.Y.Z`. A running plugin older than this is stale.
- `binary`: a version `X.Y.Z`, or the word `next`. A running session whose own `vh-adlc.lock.json` names an
  older binary is stale. `next` means "the binary the next lock commit locks" and is stale for every session
  whose plugin differs from the installed one until the lock script replaces it.
- `reason`: one sentence saying what an older session would get wrong. It is shown in the warning.

The file ships with `plugin` and `binary` set to the versions current when this feature merges, so every
session started before it is stale once, as today.

### When a pull request raises a floor

A change raises `plugin` to the version that pull request sets when an older session that keeps writing would
do harm. That is the case when the change:

- fixes a gate, a freshness answer, a review-route check or an authority rule that an older session would
  apply wrongly;
- fixes a security defect in a script or skill;
- changes a format that sessions share: the work-ownership reservation ref, a journal, the workstream ledger,
  the docs pin in `knowledge.md`.

A change raises `binary` by writing `next` when the fix is in the binary. A new script,
`scripts/release/set-binary-floor.sh <version>`, replaces `next` with that version and changes nothing when the
field already holds a version. `scripts/release/lock-binary.sh` calls it with the version it locks, right after
it writes the lock and the manifests (`scripts/release/lock-binary.sh:38-52`), so the lock workflow's one commit
carries both. The replacement is its own script because the lock script downloads and verifies a release and
has no test today.

Everything else leaves the file alone: wording, documentation, a new operation, a fix to an operation's own
helper that an older session runs from its own copy, a test, a dependency update.

The pull request's author decides, and the reviewer of that pull request checks the decision like any other
line. One mechanical check backs it: `tests/vh-adlc/check.test.ts` fails when `references/authority.md`,
`knowledge.md` or `scripts/ownership/` differs from the merge base with the default branch and
`session-floor.json`'s `plugin` is not the plugin version of the tree under test. The same test fails when
`plugin` is higher than the plugin version, when `binary` is higher than the locked binary's version, and when
either floor is lower than at the merge base.

### The comparison

`pluginStatus` (`scripts/loop/plugin-version.ts:46-62`) keeps its answer for a host other than Claude Code, for
a missing install record and for equal versions. For a Claude Code session whose installed version differs
from the running one it now:

1. Reads `session-floor.json` from the install record's `installPath` for the entry `installedFor` chose.
2. Answers `stale: true` with today's warning when that path is missing, the file is missing, unreadable or not
   in the shape above, the installed version is older than the running one, or `binary` is `next`.
3. Answers `stale: true` when the running plugin version is lower than `plugin`, or the running plugin's own
   locked binary version is lower than `binary`. The warning ends with the floor's `reason`.
4. Otherwise answers `stale: false`, `behind: true`, with `installed`, `floor` (the two versions) and a `note`:
   "vh-adlc `<installed>` is installed; this session runs `<running>`, which may keep working. Restart when
   convenient to load it."

Versions compare numerically field by field. A version that is not three numbers makes the answer stale.

The file is read from the installed plugin, never from the running one: the newer release is the one that
knows whether older sessions are safe. Two sessions reading it at once only read. An update that lands between
two context calls is seen by the next call, as today.

### What a behind session does

Nothing changes for it. Every skill acts on `plugin.stale` only. `references/loop-settings.md` gains the two
definitions and says that an operation reports `plugin.note` once in its report. In
`references/orchestrate.md`, the Plugin upgrades section keeps its rules for stale sessions and gains one
sentence: a behind sub-session keeps its work, the status pass records it as behind with the version it runs,
and it is replaced only when it is suspended or finished for another reason.

### Upgrade and rollback

A session started before this feature runs the old comparison and is stale once after the update, as today.
After that, sessions follow the floor. Rolling the plugin back to a version without the file makes every
session with a different version stale, by step 2, which is today's behaviour. No stored state is migrated.

## Acceptance Criteria

- [ ] AC-01: In a Claude Code session whose installed plugin is newer and whose running plugin and locked
      binary are at or above the installed plugin's floors, the context command reports `stale: false`,
      `behind: true`, the installed version, both floors and the note.
- [ ] AC-02: In the same session with the running plugin below the installed plugin's `plugin` floor, the
      context command reports `stale: true` and a warning that ends with the floor's reason.
- [ ] AC-03: In the same session with the running plugin's locked binary below the installed plugin's `binary`
      floor, the context command reports `stale: true`.
- [ ] AC-04: With the installed plugin's floor file missing, unreadable, malformed, holding `binary: next`, or
      with the installed version older than the running one, the context command reports `stale: true`.
- [ ] AC-05: On a host that is not Claude Code, and with equal versions, the `plugin` object is the same as
      before this change.
- [ ] AC-06: `set-binary-floor.sh 1.2.3` turns a floor file with `binary: next` into one with `binary: 1.2.3`,
      leaves a file that already names a version byte for byte the same, and the lock script calls it with the
      version it locks.
- [ ] AC-07: The package check fails for a tree that changes `references/authority.md`, `knowledge.md` or a
      file under `scripts/ownership/` against its merge base without setting the `plugin` floor to its own
      plugin version, and for a tree whose floor is above its version or below the merge base's floor.
- [ ] AC-08: `references/loop-settings.md` and `references/orchestrate.md` define stale and behind as the
      glossary does, and the orchestration reference says a behind sub-session is not suspended for that
      reason.
- [ ] AC-09: `docs/internal/releasing.md` states when a pull request raises each floor, and the plugin guide
      tells a user what `behind` means and how to load the newer version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | New cases in `tests/vh-adlc/loop/plugin-version.test.ts`, using its existing `context` helper with a fake install record whose `installPath` is a temporary directory holding a `session-floor.json`: floors below, equal to and above the running versions |
| AC-04 | The same file, one case per condition: no `installPath`, no file, a file that is not JSON, a file missing a field, `binary: next`, and an installed version lower than the running one. Each expects `stale: true` |
| AC-05 | The existing cases of `tests/vh-adlc/loop/plugin-version.test.ts` for Codex and Antigravity markers, no install record and equal versions pass with unchanged expectations |
| AC-06 | A new test `tests/vh-adlc/session-floor.test.ts` runs `scripts/release/set-binary-floor.sh 1.2.3` in two temporary trees, one with `binary: next` and one with `binary: 1.0.0`, and compares the files. The same test requires `scripts/release/lock-binary.sh` to contain a call to `set-binary-floor.sh "$version"` after the line that writes the lock |
| AC-07 | Cases in `tests/vh-adlc/check.test.ts` on temporary copies of the plugin with a scratch Git history: each listed path changed with and without the floor raised, a floor above the version, and a floor below the base's |
| AC-08 | A test that requires both definitions in `references/loop-settings.md` and the behind sentence in `references/orchestrate.md`, and fails on the text at `6f671969` |
| AC-09 | Reading the two pages against the Design section: each rule of "When a pull request raises a floor" appears in `docs/internal/releasing.md`, and the guide names `plugin.behind` and the restart |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: Should a behind session stop when it starts a new operation, or keep working until it ends for another reason?

**Recommendation:** A. A release that needs older sessions to stop says so by raising the floor, so a second
stop rule would only bring back restarts for releases that did not ask for one.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Keep working** | No restart unless the release raised a floor. One rule to reason about | A long-lived session can run rules several releases old when nobody raised a floor that should have been raised |
| **B. Stop at the next operation start** | A session never begins a new spec, implement or ship step on an older plugin | A session that runs several operations in a row is still restarted by most releases, which is most of today's cost under orchestration |

**Why this is yours:** it sets how much risk of an outdated rule you accept in exchange for fewer interrupted
sessions.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
