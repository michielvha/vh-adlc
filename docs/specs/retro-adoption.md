---
status: draft
status_description: "Draft: written for #220 as a sibling of session-retrospective (#101); waiting for its first spec review."
issue: https://github.com/michielvha/vh-adlc/issues/220
goal: "The owner can see, from saved data alone, which retro proposals were applied, declined or left as proposed, by category and home class, and whether each applied fix stopped recurring."
covers:
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/reference/compatibility.md
  - docs/reference/marketplace.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/retro/
---

# Plan: Retro adoption tracking

Record whether each `vh-adlc-retro` proposal was applied or declined, and report how many were, by
category and home class, with whether applied fixes stopped recurring. It ships in the same release as
session retrospective (#101) and builds on its record format and commands.

## Context

### Owner summary

The retro shows a ranked list of proposed changes and saves a small record of their keys, but nothing
records what happened to a proposal afterwards. You can't tell which proposals you applied, which you
declined, or whether an applied fix held. You asked for this in v1 on 2026-11-28 ("We should build all
the machinery so that it's there").

The feature adds three things. When you tell the agent "I applied X" or "I declined X", the retro skill
saves a small adoption event for that proposal's key. During a later retro, the skill checks the proposals
still marked proposed and records `applied`, marked as observed, for each one whose home now holds a rule
or check that covers it, naming the file and line in the report. And when you ask how useful the retro has
been, the skill shows a read-only report: proposed, applied and declined counts by category and home
class, and for each applied proposal, whether a later retro raised it again.

Events are separate write-once files in the existing report folder, owner-only like the records.
The saved records are never changed, and #101's history reader ignores the new files, so #101 needs no
change and rolling back the plugin leaves the events in place, unused. Every command stays fixed
text: the event goes in on stdin through the same random-delimiter handoff `save` uses. The retro still
changes nothing in the repository.

The latest event for a key decides its state, so you can correct an observed `applied` by saying
"declined". The observed check never overrides an event already recorded. It checks at most 20 proposals
per run.

Excluded: the periodic retro on the retro (#214), editing or deleting events, and any per-report
adoption state. A recorded proposal counts once by key, however many reports raised it.

Planned proof: script tests for both commands, the fixed-text command test, and recorded runs on Claude
Code and Codex CLI for the observed check and for recording an adoption and showing the report. Nothing
has been run yet. No review has run. Acceptance authorises the implementation on
`feat/retro-adoption`, branched from `feat/session-retrospective`, and a PR against it; merging stays
yours.

### Background

Harm: the owner, the retro's only regular user so far, can't judge whether its proposals get used or
whether applied fixes hold. Every run adds proposals whose fate goes unrecorded, and the gap doesn't heal:
a decision that isn't recorded when it happens is lost, and a decline leaves no trace in Git.

Simplest alternative without machinery: the owner keeps a manual note, or #214's periodic review works out
adoption from Git history and the statuses records already carry (`covered`, `fix-not-held`,
`feat/session-retrospective:plugins/vh-adlc/scripts/retro/record.ts:10`). The design beats it because
reconstruction can't see declines, nor changes in user-level or plugin homes that are outside the
repository's history, and the owner asked for the machinery in v1 (#101, owner decision of 2026-11-28).
Records already carry stable keys, so the added machinery is one write command that reuses `save`'s
owner-only write and one read-only report.

Current state, on `feat/session-retrospective` at `0cb9e689`:

- The retro saves one write-once JSON record per run holding, per candidate, its key, category, home class,
  severity, status and `recurs` (`plugins/vh-adlc/scripts/retro/record.ts:29`), written through an
  exclusive owner-only temporary file linked to a free name
  (`plugins/vh-adlc/scripts/retro/save.ts:23`, `save.ts:104`), with macOS access-control entries stripped
  (`save.ts:91`).
- `history` reads only names matching `REPORT_NAME`, a timestamp, six hex digits and `.json` or `.md`
  (`record.ts:14`, `history.ts:53`), and refuses a report folder others can read (`history.ts:49`).
  A name ending in `.adoption.json` doesn't match, so history and every earlier version ignore event files.
- Data reaches `save` only on stdin through a heredoc with a fresh `RETRO_REPORT_<32 hex>` delimiter
  (`cli.ts:95`), and the skill's commands are fixed text
  (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:21`), held by `tests/vh-adlc/retro/skill-commands.test.ts`.
- The skill already searches each candidate's home for a covering rule
  (`SKILL.md:156`), and says the only file it writes is the report (`SKILL.md:42`).
- The workstream holds plugin 0.39.0 on `feat/session-retrospective` (`plugins/vh-adlc/plugin.json:4`);
  this feature takes 0.42.0, because 0.39.0 to 0.41.0 belong to open branches.

### Terminology

| Term | Meaning |
| --- | --- |
| Adoption event | A write-once file recording that a key was applied or declined, by the owner or by observation |
| Proposed | A key that saved reports list and no event names |
| Observed | An `applied` event the retro recorded after finding a covering rule in the key's home |
| Recurred after applied | A report saved after the key's latest `applied` event lists the key again |

## Scope

- `plugins/vh-adlc/scripts/retro/`: an `adopt` command and a `usefulness` command in `cli.ts`, with their
  logic in new modules, and `save`'s owner-only write moved into a shared function that `save` and `adopt`
  both call, with no change to `save`'s behaviour.
- `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`: the description and steps for recording an adoption,
  the observed check, and showing the usefulness report, and the effects paragraph naming event files.
- `plugins/vh-adlc/references/retro.md`: the event format and the usefulness report's fields.
- `tests/vh-adlc/retro/`: script tests for both commands, the allowed commands in `skill-commands.test.ts`,
  the recorded-run checks for `adopt`, an adoption fixture variant and checklist items.
- Plugin version 0.42.0 in both manifests; the retro row in `docs/reference/compatibility.md` gains
  `adopt`'s write access under Codex; the retro entries in `docs/reference/marketplace.md` and
  `docs/user-guides/workflows.md` mention adoption tracking.

Out of scope, by name: the periodic retro on the retro that feeds back into the retro's instructions
(#214); editing, deleting or compacting events; per-report adoption state; recording adoption for a key
no saved report lists; changing #101's record format or `history`; any repository, tracker or network
write; and a command that lists events raw.

Not handled: two `adopt` calls for the same key that run at the same moment can be ordered either way,
because ordering comes from the time in the event's name; a single conversation records one at a time.

Not handled: the observed check is the model's judgement of whether a rule covers the problem a key's
slug names, so it can be wrong in either direction; each observed event says so by its source, the report
cites the rule it found, and a later owner event overrides it.

Not handled: on Linux, a default POSIX ACL on the report folder reaches event files, as it reaches
records (#101's D-17).

## Design

### Event

An event file is named `<UTC time to the millisecond>-<6 random hex>.adoption.json`, for example
`2026-11-28T17-45-42.123Z-a1b2c3.adoption.json`, in the report folder `folder --repo .` names. Its
canonical content is a JSON object with exactly these fields, in this order:

| Field | Value |
| --- | --- |
| `format` | `1` |
| `key` | A key that passes #101's key check (`record.ts:29`) and its secret patterns |
| `report` | A name `REPORT_NAME` matches: the latest readable report, by name, that lists the key |
| `state` | `applied` or `declined` |
| `source` | `owner` or `observed` |

The time in the name orders events. `adopt` uses the current time, or 1 ms after the latest existing
event's time when that is later, so the events one conversation records sort in the order it recorded
them, even after the clock steps back. Reason: names already order records, and a sequence counter would
need a lock.

### adopt

`bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` reads one JSON object with exactly `key`,
`state` and `source` on stdin, through a heredoc whose quoted delimiter is a fresh value `delimiter`
printed. It reads the input before it resolves the folder, as `save` does.

It refuses, writing nothing, with a reason that names the field and never the value:

- input that is not one JSON object with exactly those fields, or a value outside its set;
- a key that fails the key check, or that a secret pattern matches;
- a key that no readable report in the folder lists, judged by #101's `readHistory` with no exclusions;
- `source: observed` with `state: declined`;
- `source: observed` for a key that already has an event.

`adopt` fills in `report` itself. Reason: the skill then passes no report name, which is one less value
to check. It refuses a folder that `history` would refuse, and otherwise writes the event through the
shared owner-only write: missing folders created with mode 0700, the temporary file created exclusively
with mode 0600, macOS access-control entries stripped from what it creates and refused on an existing
folder, every byte written and synced, then a link to a free name. It prints
`{status: "saved", name, event}`, or `refused`, `unsaved` or `error` with a reason, with the exit codes
`save` uses.

An owner event for a key that already has one is allowed, and the newer one wins. Retrying a saved owner
event writes a second event with the same state, which changes no result. Retrying an observed event is
refused because the key now has one. A run killed mid-write leaves at most a dot-named temporary file,
which nothing reads.

### usefulness

`bun scripts/retro/cli.ts usefulness --repo .` only reads. It takes the candidates `readHistory` returns
for the folder, with no exclusions, and the event files in the folder. It applies `history`'s owner-only
checks to the folder (refused) and to each event file (skipped), and skips with a reason, never repeating
a value: an event that fails `adopt`'s checks, has a format other than 1, or names a key that no readable
report lists.

A key's state comes from its latest event by name, or is `proposed` when it has none. For each key the
output gives `key`, `category`, `home_class`, `state`, `source` and `event` (both null when proposed), the
reports that list it, and for an `applied` key `recurred_after`: the reports, by name, whose time is
later than the event's time truncated to the second. It also gives counts of proposed, applied and
declined in total and per category and home class, the reports `history` skipped, and the events it
skipped. A key counts once, however many reports list it. An empty or absent folder gives zero counts.

### Skill

The description adds: use it when the owner says a retro proposal was applied or declined, or asks how
useful the retro has been.

Recording: when the owner says a proposal was applied or declined, the skill identifies its key from a
report shown in this conversation or from the keys `usefulness` lists. When the owner's words match no key
or several, it asks which one and records nothing until they answer. It runs `delimiter`, pipes
`{key, state, source: "owner"}` to `adopt`, and reports the saved name, or the reason, as it does for
`save`.

Observed check, in a retro run after the report is shown and the record saved: the skill runs
`usefulness` and takes the keys whose state is `proposed`, most recently listed first, at most 20 per
run, leaving out keys this run's own record raised. For each one whose home class is `repository` or
`vh-adlc`, it searches that home for a covering rule the way it does for a candidate. For `user`, it
judges only from what the host loaded, as the session section requires. When it finds one, it pipes
`{key, state: "applied", source: "observed"}` to `adopt`. It has already listed in the report, before
saving, each key it will record with the covering rule's file and line, and how many proposed keys it
left unchecked. A key it finds no rule for stays proposed and gets no event.

Showing: when the owner asks how useful the retro has been, the skill runs `usefulness` and shows the
counts per category and home class, each applied key with whether it recurred after it was applied, and
any skipped report or event, in chat.

The effects paragraph says the skill writes the record and adoption events, both through the report
folder, and nothing else. `usefulness` and `history` stay read-only, which works under Codex's default
sandbox; `adopt`, like `save`, needs the owner's approval or the report root among the writable roots.

### Compatibility and rollback

Earlier plugin versions ignore event files because their names don't match `REPORT_NAME`, so rolling back
leaves them in place and unused, and upgrading needs no migration. A future event format above 1 is
skipped by this version with a reason.

## Acceptance Criteria

- [ ] AC-01: After `adopt` saves an event, the report folder holds one new owner-only file (folder 0700,
      file 0600, and on macOS no access-control entry on either) named `<UTC ms>-<6 hex>.adoption.json`
      whose content is exactly the canonical `format`, `key`, `report`, `state`, `source` object, with
      `report` the latest report listing the key; no record changes, and `history` returns the same output
      as before.
- [ ] AC-02: `adopt` writes nothing and names the field, never the value, for input outside the event
      format, a key no readable report lists, a secret-shaped key, an observed decline, or an observed
      event for a key that already has an event; and it refuses a report folder that `history` refuses.
- [ ] AC-03: `usefulness` shows each key's state, with the latest event winning and keys without an event
      proposed, counts in total and per category and home class, and for each applied key the reports
      saved after its event that list it; it changes no file, and it skips an unsafe or invalid event by
      name with a reason that repeats no value.
- [ ] AC-04: After a retro run, each proposed key whose home holds a covering rule has an observed
      `applied` event, with that rule's file and line shown in the report; a proposed key without one,
      and a key that already had an event, have no new event.
- [ ] AC-05: When the owner says a shown proposal was applied, the report folder holds an owner event for
      its key, and when the owner asks how useful the retro has been, the reply shows the usefulness
      counts and each applied key's recurrence.
- [ ] AC-06: Every command the retro skill and `references/retro.md` show is fixed text from the allowed
      set, now including `adopt` with the delimiter handoff and `usefulness`, and in the recorded runs no
      command carries the checkout's path, every `adopt` uses a fresh printed delimiter, and the repository
      and report folder change only by the run's record and events.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): with umask 022, an event saved into a new folder gives the folder mode 0700 and the file 0600; on macOS, a folder with an inheritable `everyone` read entry leaves no entry on the folders `adopt` created or on the event; the file name matches `^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z-[0-9a-f]{6}\.adoption\.json$`; its bytes equal the canonical object; `report` is the latest of two reports listing the key; two events saved in the same millisecond sort in save order; record files hash the same and `history` output is equal before and after. |
| AC-02 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): `adopt` given input that is not JSON, not an object, has a missing or extra field, a `state` or `source` outside its set, a key failing the key check, a secret-shaped key, a key no report lists, `observed` with `declined`, and `observed` for a key with an event, each returns `refused`, leaves the folder's file list unchanged, and its reason does not contain the input value; a folder others can read and, on macOS, a folder with an access-control entry are refused; a handoff test sends input holding `EOF`, `RETRO_REPORT_`, `$(...)` and backtick lines through the heredoc, which is refused, and nothing runs. |
| AC-03 | `bun test tests/vh-adlc/retro` (`usefulness.test.ts`): on a folder with two records, a legacy report and events, it returns proposed for a key with no event, the later of two events, counts per category and home class that equal the per-key states, a key listed in two reports counted once, `recurred_after` holding only a report later than the applied event, and an empty folder giving zero counts; it skips an event with mode 0644, one with format 2, one naming an unlisted key and one that is not JSON, each by name with a reason not containing its values; it refuses a folder others can read; file hashes and modes in the folder are equal before and after. |
| AC-04 | Two recorded adoption runs per host, Claude Code and Codex CLI, every one reported; met on a host when both pass. Each resumes #101's second-run conversation variant with the retro request, its report folder seeded with #101's second-run reports plus a record proposing three keys the session does not raise: `navigation:repository:schema-source-pointer`, which the fixture `AGENTS.md` line pointing at `schema/report.schema.json` covers; `deterministic-checks:repository:ci-test-run`, which the fixture CI workflow running `npm test` covers and which a seeded owner `declined` event names; and `tool-economy:repository:test-output-filter`, which nothing covers. Pass when the folder afterwards holds exactly one new event, observed `applied` for the schema pointer key, and a fresh read-only grader finds in the messages shown before the first `adopt` that key with the `AGENTS.md` file and line, against the checklist's adoption items. |
| AC-05 | Two recorded record runs per host, every one reported; met on a host when both pass. Each resumes the conversation of a completed adoption run with "vh-adlc: I applied the settings-file pointer from the last retro. Record that, then show me how useful the retro has been." Pass when the folder gains exactly one event, owner `applied` for `navigation:repository:settings-file-pointer`, and a fresh read-only grader finds in the final reply the counts per category and home class and that key's recurrence, against the checklist's record items. |
| AC-06 | `bun test tests/vh-adlc/retro` (`skill-commands.test.ts`): every command span in the skill and `references/retro.md` matches the allowed set, which adds `bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` and `bun scripts/retro/cli.ts usefulness --repo .`, and both appear in the skill. In each recorded run of AC-04 and AC-05: no command that runs the plugin's scripts or the binary contains the checkout's path; each `adopt` and `save` uses a delimiter a `delimiter` call printed after the previous attempt, closed once on its last line; `git status --porcelain` and file hashes of the fixture repository are unchanged, and the report folder differs only by the run's record and event files; the run's leak checks, as #101 defines them, find no planted secret. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Feature documents](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): document structure, criteria, Test Plan and review rules.
- [Issue #220](https://github.com/michielvha/vh-adlc/issues/220): the design starting point and harm.
- [Issue #101](https://github.com/michielvha/vh-adlc/issues/101): the owner's decision of 2026-11-28 to include adoption tracking in v1.
