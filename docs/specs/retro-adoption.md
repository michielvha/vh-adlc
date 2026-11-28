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
| 2026-11-28 | R-1 | spec | `fc4a6efe` | gpt-6.2-sol | procedural | 12 blocking, 6 should-fix |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, lines 55-57
EVIDENCE: The summary says acceptance authorises a PR. `plugins/vh-adlc/references/authority.md:15,27` grants implementation under accepted scope and requires an explicit ship request to push the feature branch or create or update its PR. Following the summary would allow publication beyond the authority acceptance grants.
PROPOSAL: State that acceptance authorises implementation and that opening the PR requires a separate ship request.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Introduction, lines 20-22; Context, Owner summary, lines 55-57; Context, Background, lines 73-89; Open Questions
EVIDENCE: The draft starts the feature branch from `feat/session-retrospective` and targets that branch with its PR. Pinned `conventions/delivery.md:96-105` starts a feature branch at its claim commit on the default branch. The dependency at `0cb9e689` and the reviewed default-branch commit have diverged. [GitHub comparison](https://github.com/michielvha/vh-adlc/compare/fc4a6efe...0cb9e689)
PROPOSAL: Specify a delivery sequence that starts at the default-branch claim and brings in #101 while preserving both reviews. If the stacked base requires an exception to the recorded rule, raise that decision in Open Questions.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary and Terminology; Scope, observed judgement limit; Design, Event and Skill; AC-04; Test Plan, AC-04
EVIDENCE: Scope says, “Not handled: the observed check is the model's judgement of whether a rule covers the problem a key's slug names.” Even a correct judgement of coverage can falsely record adoption. #101 already saves `covered` and `fix-not-held` for proposals whose rule existed when the problem was reported. Its machine records contain neither the exact proposed change nor its home path. AC-04's positive fixture uses a pointer that is already present in the fixture's initial `AGENTS.md`, so it rewards the same false positive. The owner's decision calls for checking whether the proposed change landed in its home. [#101 owner decision](https://github.com/michielvha/vh-adlc/issues/101#issuecomment-7243266463) [#101 record fields](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/scripts/retro/record.ts#L6-L16) [Fixture](https://github.com/michielvha/vh-adlc/blob/0cb9e689/tests/vh-adlc/retro/fixture/data.ts#L47-L79)
PROPOSAL: Define what evidence shows that the specific proposed change landed and leave the key proposed when that evidence is missing. Prove both a change made after the proposal and a rule that was already present.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, lines 34-36 and 46-48; Design, Skill, lines 203-210; AC-04; Test Plan, AC-04
EVIDENCE: AC-04 requires an event for each covered proposed key. The design omits keys raised in the current run and checks at most 20 others. A covered key ranked 21st fails the criterion even when the implementation follows the design. Older keys can also remain unchecked indefinitely if the same 20 newer keys stay proposed.
PROPOSAL: State the eligibility rules and cap in AC-04. Define how older proposals get a turn and add a proof with more than 20 eligible keys across successive runs.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, lines 34-36 and 53-55; Design, Skill, lines 203-218; AC-04; Test Plan, AC-04
EVIDENCE: The skill first selects and inspects candidates after it shows and saves the report, yet the same paragraph requires the report to name each selected key and its evidence before saving. The grader checks only that the evidence appeared before the first `adopt`, so a post-save message can pass. The design also leaves the outcome unclear when the record save fails or only some event writes succeed.
PROPOSAL: Specify when the skill selects candidates, shows evidence, saves the record and attempts the events. Grade the stated message order and require the skill to report which events actually saved when a write fails.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Introduction, lines 20-21; Context, Owner summary and Terminology; Design, Event, usefulness and Skill; AC-03 and AC-05; Test Plan, AC-03 and AC-05
EVIDENCE: An event at `17:45:42.123Z` followed by a report saved at `17:45:42.456Z` produces a report name stamped `17:45:42Z`. Comparing it with the event time truncated to the second drops that later report. A clock step back can also make a later report sort before the event because only event names compensate for clock changes. [#101 report naming](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/scripts/retro/save.ts#L11-L14)
PROPOSAL: Define a report boundary that can distinguish both sides of an adoption, including when writes share a second or the clock moves back. Make those cases part of the recurrence proof.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Introduction, lines 20-21; Context, Owner summary and Terminology; Design, usefulness and Skill; AC-03 and AC-05; Test Plan, AC-03 and AC-05
EVIDENCE: The design treats any later listing as recurrence. #220 calls for a later record that lists the key as recurring, and #101 excludes earlier records from the same conversation so reruns do not manufacture recurrence. A rerun can save the same key as `new` or `covered`, which `usefulness` would count anyway. An empty recurrence list also gives the chat report no way to distinguish a fix with no follow-up from a fix that went unraised in later retros. [Issue #220](https://github.com/michielvha/vh-adlc/issues/220) [#101 history rules](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/scripts/retro/history.ts#L30-L35)
PROPOSAL: Define recurrence using the saved recurrence evidence and preserve the distinction between no follow-up and no recurrence seen in later reports. Test a same-conversation rerun and a later record that genuinely marks the key as recurring.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Terminology; Design, Event, adopt and usefulness; AC-03 and AC-05; Test Plan, AC-03 and AC-05
EVIDENCE: The draft says retrying a saved owner event “changes no result.” If the first `applied` write succeeds, a later report raises the key and the owner retries the original request after losing the acknowledgement, the duplicate becomes the latest event and removes the intervening report from `recurred_after`. Replaying an old `applied` request after a newer `declined` also changes the effective decision.
PROPOSAL: Define how a replay keeps the original result and how the owner records a genuinely new application or correction. Prove a lost acknowledgement followed by a later report and a replay after a correction.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Scope, simultaneous calls limit; Context, Owner summary, lines 46-48; Design, Event, adopt and usefulness; AC-02 and AC-03; Test Plan, AC-02 and AC-03
EVIDENCE: Scope says, “Not handled: two `adopt` calls for the same key that run at the same moment can be ordered either way.” An observed call can see no event, an owner call can finish saving `declined`, and the observed call can then publish a later-sorting `applied`. Linking to a free filename keeps both files but does not enforce AC-02's refusal or the summary's promise that observation never overrides an existing decision.
PROPOSAL: Make the observed eligibility check and publication enforce the same rule under concurrency. Limit arbitrary ordering to cases where either order preserves the owner's decision authority, and prove the owner-versus-observed interleaving.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Background, lines 61-63; Scope, shared writer; Design, adopt, lines 165-175; AC-01; Test Plan, AC-01
EVIDENCE: The specified writer syncs the temporary file, links the final name and reports `saved`. Syncing the file does not ensure its final directory entry survives a crash. On Linux a crash after acknowledgement can lose the only saved copy of the owner's decision. [Linux `fsync(2)` manual](https://man7.org/linux/man-pages/man2/fsync.2.html#DESCRIPTION)
PROPOSAL: Specify the durability step for the published directory entry before `adopt` reports success. Define what the caller sees if publication succeeds but that step fails, and test that failure path.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Scope, shared writer and unlisted keys; Design, adopt, lines 156-168; AC-01 and AC-02; Test Plan, AC-01 and AC-02
EVIDENCE: AC-01's proof demands that `adopt` successfully save into a new folder and create it with the required mode and ACL handling. `adopt` must refuse unless a readable report in that same folder already lists the key. A correct implementation therefore refuses the new-folder fixture.
PROPOSAL: Prove event permissions against an existing owner-only folder seeded with a readable report. Exercise folder creation and inherited ACL removal through `save` or the shared writer, and prove that `adopt` leaves a missing folder absent.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Design, Event, adopt and usefulness; AC-02 and AC-03; Test Plan, AC-02 and AC-03
EVIDENCE: `usefulness` skips an event that “fails `adopt`'s checks.” One of those checks rejects an observed event when the key already has an event. Applied literally on read, the stored event itself satisfies that rejection. The draft also leaves open whether the saved `report` must contain the key now and whether a newer report can invalidate an older event. AC-03's proof never requires a saved `observed` event to survive a read.
PROPOSAL: Separate event-file validation from write-time eligibility. Define how the reader treats the stored report reference and prove that an observed event remains effective after a later report lists the same key.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, usefulness; AC-03; Test Plan, AC-03
EVIDENCE: #101's owner-only mode and ACL check is separate from its `lstat` and regular-file check. The draft copies the owner-only check and tests an overly permissive regular file, but never requires a matching symlink or special file to be skipped. A reader that follows links or blocks on a FIFO could pass the listed proof. [#101 history reader](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/scripts/retro/history.ts#L49-L66)
PROPOSAL: Require event entries to be regular files and skip links and special files before reading. Add a proof that a matching linked event is skipped while valid events still count.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, lines 33-38 and 46-48; Design, Skill, lines 197-214; AC-05; Test Plan, AC-05
EVIDENCE: The only owner prompt tested combines an unambiguous `applied` with a report request. The grader checks for the presence of counts and recurrence for one key. An implementation that ignores declines, writes on an ambiguous match, or invents counts and omits other applied keys can pass.
PROPOSAL: Include owner decline, correction and ambiguity in AC-05 and prove the expected writes or absence of writes. Compare a standalone usefulness reply with the actual CLI result, including every fixture applied key and any skipped entries.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, lines 40-44 and 53-55; Scope, skill and recorded-run checks; Design, Skill, lines 192-218; AC-05; Test Plan, AC-05
EVIDENCE: The draft changes the skill description and then tests a generic `vh-adlc:` request. The existing entry point sends generic requests through `references/lifecycle.md`, whose retro route covers reviewing a session and proposing changes, with no adoption or usefulness route. The proof can pass through direct skill selection and miss what happens through intake. The owner summary also omits the existing write preflight and the Codex writable-root or approval requirement. [#101 skill entry and preflight](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L8-L38) [Lifecycle routes](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/references/lifecycle.md#L50-L60)
PROPOSAL: Define intake and the early split between recording, showing usefulness and running a retro. Prove generic intake on both hosts and state the write preflight and Codex permission boundary in the owner summary.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Scope, recorded-run checks; Design, Skill effects; AC-06; Test Plan, AC-04 through AC-06
EVIDENCE: #101's runner recognises only `save` in its delimiter checker, checks the saved record and shown text against leak patterns, and expects exactly one added record on its normal path. Adoption introduces runs with a record plus an event and runs with only an event. The new proof names delimiter and folder checks but leaves event-file pattern scans and Git ref and stash checks implicit. A run can pass the listed file-hash and status comparisons after changing a ref. [#101 recorded-run checker](https://github.com/michielvha/vh-adlc/blob/0cb9e689/tests/vh-adlc/retro/runs/run.ts#L458-L502)
PROPOSAL: Specify the safety checks for each new run type, including event bytes, per-attempt delimiter provenance and the Git state checks already used by #101. Require the safety checks to pass for every recorded run.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, same-release promise; Context, Owner summary, lines 40-44 and 53-57; Scope, manifest and documentation changes; Design, Compatibility and rollback; AC-01; Test Plan, AC-01 and AC-03
EVIDENCE: The plan increments the manifests and compares `history` before and after writing an event with the same reader. It never runs an older plugin against a folder containing events, or installs the combined source package through its delivery path. Pinned `conventions/testing.md` calls for upgrade proof from representative previous state, and `conventions/delivery.md:111-117` calls for proof through the real artifact path. The package is distributed through two repository catalogs. [Marketplace sources](https://github.com/michielvha/vh-adlc/blob/fc4a6efe/docs/reference/marketplace.md#L13-L22)
PROPOSAL: Name how both catalogs receive one release containing #101 and #220. Prove that the resulting package reads representative existing records and that the earlier reader returns the same history after events have been added.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design, Event; AC-01; Test Plan, AC-01
EVIDENCE: The event design specifies field order, while the proof requires exact canonical bytes. Compact JSON, indented JSON and a trailing newline are all compatible with the stated field order and produce different bytes.
PROPOSAL: Give the canonical byte representation, including whitespace and the final newline, and make the proof compare against an independently stated expected value.

## Sources

- [Feature documents](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): document structure, criteria, Test Plan and review rules.
- [Issue #220](https://github.com/michielvha/vh-adlc/issues/220): the design starting point and harm.
- [Issue #101](https://github.com/michielvha/vh-adlc/issues/101): the owner's decision of 2026-11-28 to include adoption tracking in v1.
