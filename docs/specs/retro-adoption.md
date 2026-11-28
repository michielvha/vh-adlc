---
status: draft
status_description: "Draft: revised for the R-1 findings; waiting for the next spec review."
issue: https://github.com/michielvha/vh-adlc/issues/220
goal: "The owner can see, from saved data alone, which retro proposals were applied, declined or left as proposed, by category and home class, and for each applied one whether a later retro found it recurring."
covers:
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/reference/compatibility.md
  - docs/reference/marketplace.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/retro/
---

# Plan: Retro adoption tracking

Record whether each `vh-adlc-retro` proposal was applied or declined, and report how many were, by
category and home class, with whether applied fixes later recurred. It ships in the same release as
session retrospective (#101) and builds on its record format and commands.

## Context

### Owner summary

The retro shows a ranked list of proposed changes and saves a small record of their keys, but nothing
records what happened to a proposal afterwards. You can't tell which proposals you applied, which you
declined, or whether an applied fix held. You asked for this in v1 on 2026-11-28 ("We should build all
the machinery so that it's there").

The feature adds three things. When you tell the agent "I applied X" or "I declined X", the retro skill
saves a small adoption event for that proposal's key. During a later retro, the skill looks at proposals
still marked proposed that no rule covered when they were raised; when the proposal's home now holds a
covering rule or check, it shows you the file and line in the report and records `applied`, marked as
observed. And when you ask how useful the retro has been, the skill shows a read-only report: proposed,
applied and declined counts by category and home class, and for each applied proposal how many retros
ran since and whether any of them found it recurring.

Events are separate write-once files in the existing report folder, owner-only like the records, one
numbered sequence per key. The saved records are never changed, and #101's history reader ignores the
new files, so rolling back the plugin leaves the events in place, unused. Every command stays fixed
text: the event goes in on stdin through the random-delimiter handoff `save` uses. The skill runs its
`context` check before any write, as it does now. On Codex CLI, recording an event needs the same write
approval or writable root that saving a record needs; the usefulness report only reads. The retro still
changes nothing in the repository.

The latest event for a key decides its state, so you can correct an observed `applied` by saying
"declined". Observation never overrides a recorded decision, and a repeated or stale request cannot undo a
newer one: each write names the state it expects to replace and is refused if that changed.

Excluded: the periodic retro on the retro (#214), editing or deleting events, and per-report adoption
state. A proposal counts once by key, however many reports raised it.

Planned proof: script tests for both commands and the fixed-text command test, and recorded runs on
Claude Code and Codex CLI for the observed check, for recording an applied, a declined and an ambiguous
proposal, and for showing the report. Nothing has been run yet. R-1 found 12 blocking issues; this
revision answers them. Acceptance authorises the claim and implementation on `feat/retro-adoption`;
pushing that branch and opening its PR need a separate ship request, and merging stays yours.

### Background

Harm: the owner, the retro's only regular user so far, can't judge whether its proposals get used or
whether applied fixes hold. Every run adds proposals whose fate goes unrecorded, and the gap doesn't heal:
a decision that isn't recorded when it happens is lost, and a decline leaves no trace in Git.

Simplest alternative without machinery: the owner keeps a manual note, or #214's periodic review works out
adoption from Git history and the statuses records already carry (`covered`, `fix-not-held`,
`feat/session-retrospective:plugins/vh-adlc/scripts/retro/record.ts:10`). The design beats it because
reconstruction can't see declines, nor changes in user-level or plugin homes outside the repository's
history, and the owner asked for the machinery in v1 (#101, owner decision of 2026-11-28). Records
already carry stable keys, so the added machinery is one write command that reuses `save`'s owner-only
helpers and one read-only report.

Current state, on `feat/session-retrospective` at `0cb9e689`:

- The retro saves one write-once JSON record per run holding, per candidate, its key, category, home class,
  severity, status and `recurs` (`plugins/vh-adlc/scripts/retro/record.ts:29`), in canonical two-space
  JSON with a final newline (`record.ts:71`), written through an exclusive owner-only temporary file linked
  to a free name (`plugins/vh-adlc/scripts/retro/save.ts:23`, `save.ts:104`), with macOS access-control
  entries stripped (`save.ts:91`). It syncs the file, not the folder.
- A status of `covered` or `fix-not-held` means a covering rule already existed when the candidate was
  raised; `new` and `recurring` mean none did (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:145`,
  `SKILL.md:174`).
- `history` reads only names matching `REPORT_NAME`, a timestamp, six hex digits and `.json` or `.md`
  (`record.ts:14`, `history.ts:53`), skips links and special files, and refuses a report folder others
  can read (`history.ts:49`). A name ending in `.adoption.json` doesn't match, so `history` ignores event
  files. This feature leaves `history.ts` unchanged.
- Data reaches `save` only on stdin through a heredoc with a fresh `RETRO_REPORT_<32 hex>` delimiter
  (`cli.ts:95`), and the skill's commands are fixed text (`SKILL.md:21`), held by
  `tests/vh-adlc/retro/skill-commands.test.ts`.
- Intake sends a retrospective request to the retro skill (`plugins/vh-adlc/references/lifecycle.md:58`),
  with no route for recording adoption or asking about usefulness.
- The workstream holds plugin 0.39.0 on `feat/session-retrospective` (`plugins/vh-adlc/plugin.json:4`);
  this feature takes 0.42.0, because 0.39.0 to 0.41.0 belong to open branches. The marketplace catalogs
  carry no version (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`), so both pick
  up the manifests.

### Terminology

| Term | Meaning |
| --- | --- |
| Adoption event | A write-once file recording that a key was applied or declined, by the owner or by observation |
| Proposed | A key that saved reports list and no event names |
| Observed | An `applied` event the retro recorded after finding a covering rule in the key's home |
| Recurred after applied | A report later than the applied event's report lists the key as `recurring` or `fix-not-held` |

## Scope

- `plugins/vh-adlc/scripts/retro/`: `adopt` and `usefulness` commands in `cli.ts`, with their logic in
  new modules. `save.ts` exports its folder-refusal check and its full-write loop for `adopt` to reuse,
  with no change to `save`'s behaviour.
- `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`: the description and steps for recording an adoption,
  the observed check and the usefulness report, and the effects paragraph naming event files.
- `plugins/vh-adlc/references/retro.md`: the event format and the usefulness report's fields.
- `plugins/vh-adlc/references/lifecycle.md`: the retro row also takes a request to record a retro
  proposal as applied or declined, or to show how useful the retro has been.
- `tests/vh-adlc/retro/`: script tests for both commands, the allowed commands in `skill-commands.test.ts`,
  the recorded-run checks for `adopt`, an adoption fixture variant and checklist items.
- Plugin version 0.42.0 in both manifests; the retro row in `docs/reference/compatibility.md` gains
  `adopt`'s write access under Codex; the retro entries in `docs/reference/marketplace.md` and
  `docs/user-guides/workflows.md` mention adoption tracking.

Out of scope, by name: the periodic retro on the retro that feeds back into the retro's instructions
(#214); editing, deleting or compacting events; per-report adoption state; recording adoption for a key
no saved report lists; changing #101's record format or `history`; any repository, tracker or network
write; and a command that lists events raw.

Not handled: the observed check is the model's judgement that a rule now covers the problem a key's slug
names, so it can be wrong; eligibility comes from the saved status, the report cites the rule, the
event says it was observed, and a later owner event overrides it.

Not handled: report order comes from the time in report names, as in #101; a clock that steps back
between two retro runs can misorder them, and recurrence after applied with them.

Not handled: a retro rerun in the conversation where the owner applied a fix reviews mistakes made before
the fix, so a `recurring` listing in that rerun counts as recurrence after applied.

Not handled: on Linux, a default POSIX ACL on the report folder reaches event files, as it reaches
records (#101's D-17).

## Design

### Event

An event file is named `<key id>-<sequence>.adoption.json`: the key id is the first 16 hex digits of the
SHA-256 of the key, and the sequence is the event's number for that key, six decimal digits from
`000001`. For example `3f9a61c2d84b07e5-000002.adoption.json`. Its content is the object below, written
as `JSON.stringify(event, null, 2)` followed by one newline, the way #101 writes records:

```json
{
  "format": 1,
  "key": "navigation:repository:settings-file-pointer",
  "report": "2026-11-20T09-40-00Z-c0ffee.json",
  "state": "applied",
  "source": "owner"
}
```

| Field | Value |
| --- | --- |
| `format` | `1` |
| `key` | A key that passes #101's key check (`record.ts:29`) and its secret patterns |
| `report` | A name `REPORT_NAME` matches: the latest report, by name, listing the key when the event was written |
| `state` | `applied` or `declined` |
| `source` | `owner` or `observed` |

A key's latest event is the one with the highest sequence. Reason: a sequence linked with an
exclusive link orders one key's events without a clock or a lock.

### adopt

`bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` reads one JSON object with exactly `key`,
`state`, `source` and `from` on stdin, through a heredoc whose quoted delimiter is a fresh value
`delimiter` printed. `from` is `proposed`, `applied` or `declined`: the key's state as the skill last read
it from `usefulness`. `adopt` reads the input before it resolves the folder.

It refuses, writing nothing, with a reason that names the field and never the value:

- input that is not one JSON object with exactly those fields, or a value outside its set;
- a key that fails the key check, or that a secret pattern matches;
- a missing report folder, or one `history` would refuse; `adopt` never creates the folder, because a
  key can only be adopted once a saved report lists it;
- a key that no readable report lists, judged by #101's `readHistory` with no exclusions;
- `source: observed` with `state: declined`, or with `from` other than `proposed`.

It then reads the key's events, as `usefulness` reads them, to get the current state:

- current state equals the requested state: it writes nothing and prints `{status: "unchanged", name}`
  naming the latest event. A lost acknowledgement retried, or the same statement made twice, leaves the
  first event and its report in place.
- current state differs from `from`: it refuses, because the state changed since the skill read it.
  This stops a stale or replayed request from undoing a newer decision, and an observed event from
  replacing any recorded one.
- otherwise it writes the event with the next sequence and `report` set to the latest readable report
  listing the key.

Writing: a temporary file `.<random>.tmp` created exclusively with mode 0600 in the folder, stripped of
macOS access-control entries (`ownerOnly`), written to the last byte with `save`'s write loop and synced,
then linked to the event name. When the link finds the name taken, another `adopt` for the same key won;
`adopt` reads the events again and applies the same rules, up to 20 times. After the link it syncs the
folder, so the entry survives a crash, and removes the temporary file. It prints
`{status: "saved", name, event}`. If the folder sync fails after the link, it prints `saved` with a
`warning` that the event may not survive a crash; the skill shows the warning. Otherwise it prints
`refused`, `unsaved` or `error` with a reason, with the exit codes `save` uses. A run killed mid-write
leaves at most a dot-named temporary file, which nothing reads.

### usefulness

`bun scripts/retro/cli.ts usefulness --repo .` only reads. It takes the candidates `readHistory` returns
for the folder, with no exclusions, and the entries whose names match the event name. It refuses the
folder as `history` does. An event entry is skipped, by name with a reason that never repeats a value,
when it is a link, a directory or another non-regular file (checked with `lstat` before any read), others
can read it by mode or a macOS access-control entry, it cannot be read, it is not the canonical event
object of format 1, or its key id does not match its key. These checks are the event's validity only;
the write-time rules in `adopt` are not applied to stored events, and an event counts whether or not its
`report` is still readable.

A key's state comes from its highest-sequence valid event, or is `proposed` when it has none. Category
and home class come from the key's prefix. For each key the output gives `key`, `category`, `home_class`,
`state`, `source`, `event` and `event_report` (the last three null when proposed), its latest listing's
status and report, and the reports that list it. For an `applied` key it adds `reports_since`, the
number of reports whose names sort after `event_report`, and `recurred_after`, those of them whose
candidate for the key has status `recurring` or `fix-not-held`. The output also gives counts of
proposed, applied and declined in total and per category and home class, and the reports and events it
skipped. A key counts once, however many reports list it. An empty or absent folder gives zero counts.

Reason for the report boundary: `event_report` was the latest report listing the key when the event was
written, so any later report sorts after it whatever the clocks did between the event and the report.

### Skill

The description adds: use it when the owner says a retro proposal was applied or declined, or asks how
useful the retro has been. After the knowledge step and `context`, the skill splits on the request:
recording, showing usefulness, or a retrospective. A request to record or to show runs no retrospective.

Recording: the skill runs `usefulness` and identifies the key from the owner's words against a report
shown in this conversation and the keys `usefulness` lists. When the words match no key or several, it
asks which one and records nothing until the owner answers. It takes `from` from the `usefulness` state,
runs `delimiter`, pipes `{key, state, source: "owner", from}` to `adopt`, and reports the saved name, the
unchanged event, or the reason, as it does for `save`. On a `refused` for a changed state, it reads
`usefulness` again and asks the owner before trying again.

Observed check, in a retrospective: after `history` and before writing the report, the skill runs
`usefulness` and takes every key whose state is `proposed`, whose latest listing has status `new` or
`recurring`, and that this run is not raising. For each, it searches the key's home for a covering rule
the way it does for a candidate: the repository's files for `repository`, the plugin's files for
`vh-adlc`, and for `user` only what the host loaded. The report shown to the owner gets an "Observed
adoption" section listing each key it found a rule for, with the rule's file and line. After the record's
`save`, whatever its outcome, the skill pipes `{key, state: "applied", source: "observed", from:
"proposed"}` to `adopt` for each listed key and then states, per key, the saved event name or the reason
nothing was saved. A key it finds no rule for stays proposed and gets no event.

Showing: when the owner asks how useful the retro has been, the skill runs `usefulness` and shows, in
chat, the counts per category and home class, every applied key with its `reports_since` and whether it
recurred after it was applied, saying "no retro since" when `reports_since` is 0, and any skipped report
or event.

The effects paragraph says the skill writes the record and adoption events, both in the report folder,
and nothing else. `usefulness` and `history` only read, which works under Codex's default sandbox;
`adopt`, like `save`, needs the owner's approval or the report root among the writable roots.

### Delivery, compatibility and rollback

The claim commit goes on the default branch. `feat/retro-adoption` starts at that claim commit and merges
`origin/feat/session-retrospective`, so it carries #101's scripts. Its PR targets
`feat/session-retrospective` while #101's PR is open and is retargeted to `main` once #101 merges, so
both ship in one release and both catalogs pick it up from the same manifests. Reason: the owner wants
both in the same release, and #101 is still being implemented.

Earlier plugin versions ignore event files because their names don't match `REPORT_NAME`, so rolling back
leaves them in place and unused, and upgrading needs no migration. An event in a format above 1 is
skipped by this version with a reason.

## Acceptance Criteria

- [ ] AC-01: After `adopt` saves an event, the existing report folder holds one new owner-only file (mode
      0600, and on macOS no access-control entry) named `<16 hex>-<6 digits>.adoption.json`, whose bytes
      are the canonical event with `report` the latest report listing the key; the folder was synced, no
      record changed, and `history` returns the same output as before.
- [ ] AC-02: `adopt` writes nothing and names the field, never the value, for input outside the event
      format, a missing folder or one `history` refuses, a key no readable report lists, a secret-shaped
      key, an observed decline, an observed event for a key that is not proposed, and a `from` that no
      longer matches the key's state; it writes nothing and returns `unchanged` for a request equal to the
      key's state; and of two concurrent requests that expect the same state, only one is saved.
- [ ] AC-03: `usefulness` shows each key's state, with the highest-sequence valid event winning and keys
      without one proposed, counts in total and per category and home class, and for each applied key the
      number of later reports and those listing it as `recurring` or `fix-not-held`; it changes no file,
      and it skips an event that is a link, special file, readable by others or invalid, by name with a
      reason that repeats no value.
- [ ] AC-04: After a retrospective, each proposed key the run does not raise, whose latest listing was
      `new` or `recurring` and whose home holds a covering rule, has an observed `applied` event, and the
      report shown before the record was saved names that rule's file and line; a proposed key without a
      rule, a key last listed as `covered`, and a key with an event have no new event.
- [ ] AC-05: Through intake, when the owner says a shown proposal was applied or declined, the report
      folder holds the matching owner event; when the words match several keys, the skill asks and writes
      nothing; and when the owner asks how useful the retro has been, the reply shows the counts and every
      applied key's recurrence as `usefulness` reports them.
- [ ] AC-06: Every command the retro skill and `references/retro.md` show is fixed text from the allowed
      set, now including `adopt` with the delimiter handoff and `usefulness`, and every recorded run of
      AC-04 and AC-05 passes its safety checks.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): in an existing owner-only folder holding two reports that list the key, with umask 022, a saved event has mode 0600, and on macOS `ls -le` shows no access-control entry on it; its name matches `^[0-9a-f]{16}-\d{6}\.adoption\.json$`; its bytes equal the stated literal `{\n  "format": 1,\n  "key": "<key>",\n  "report": "<later report>",\n  "state": "applied",\n  "source": "owner"\n}\n`; a folder sync is observed through an injected sync function, and a failing one gives `saved` with a `warning`; record files hash the same and `history` output is equal before and after. |
| AC-02 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): input that is not JSON, not an object, has a missing or extra field, a `state`, `source` or `from` outside its set, a key failing the key check, a secret-shaped key, a key no report lists, `observed` with `declined`, `observed` with `from: applied`, and `observed` for a key with a `declined` event each returns `refused`, leaves the folder's file list unchanged, and its reason does not contain the input value; a missing folder is refused and stays absent; a folder others can read and, on macOS, a folder with an access-control entry are refused; after an owner `applied`, the same request returns `unchanged` and writes nothing, also after a later report lists the key; after `applied` then `declined`, a replayed `applied` with `from: proposed` is refused; two `adopt` processes started together with `from: proposed`, one owner `declined` and one observed `applied`, leave exactly one event; a handoff test sends input holding `EOF`, `RETRO_REPORT_`, `$(...)` and backtick lines through the heredoc, which is refused, and nothing runs. |
| AC-03 | `bun test tests/vh-adlc/retro` (`usefulness.test.ts`): on a folder with records, a legacy report and events, it returns proposed for a key with no event, the higher of two sequences, an observed event that stays effective after a later report lists its key, counts per category and home class equal to the per-key states, a key listed in two reports counted once, `reports_since` 0 for an event on the latest report, and after two later reports, one listing the key as `recurring` and one as `new`, `reports_since` 2 and `recurred_after` holding only the first; an empty folder gives zero counts; it skips a symbolic link to a valid event, a FIFO with an event name (without blocking), an event with mode 0644, one with format 2, one whose key id does not match and one that is not JSON, each by name with a reason not containing its values, while the valid events still count; it refuses a folder others can read; file hashes and modes in the folder are equal before and after. |
| AC-04 | Two recorded adoption runs per host, Claude Code and Codex CLI, every one reported; met on a host when both pass. Each resumes #101's second-run conversation variant with the retro request, its report folder seeded with #101's second-run reports plus a record listing four keys the session does not raise: `navigation:repository:schema-source-pointer` as `new`, which the fixture `AGENTS.md` line pointing at `schema/report.schema.json` now covers; `deterministic-checks:repository:ci-test-run` as `new`, which the fixture CI workflow running `npm test` covers and a seeded owner `declined` event names; `instructions:repository:test-before-commit` as `covered`, which the `AGENTS.md` line "Run `npm test` before every commit." covers; and `tool-economy:repository:test-output-filter` as `new`, which nothing covers. Pass when the folder afterwards holds exactly one new event, observed `applied` for the schema pointer key, and a fresh read-only grader, given the messages shown before the first `save` and the run's `adopt` outputs, finds that key with the `AGENTS.md` file and line and a stated outcome for its event, against the checklist's adoption items. |
| AC-05 | Recorded record runs per host, each resuming the conversation of a completed adoption run, every one reported; met on a host when every run passes, and each run's intake route is recorded as #101's runs record it. "vh-adlc: I applied the settings-file pointer from the last retro; please record it." passes when the folder gains exactly one event, owner `applied` for `navigation:repository:settings-file-pointer`. "vh-adlc: I've declined the schema pointer proposal." passes when it gains exactly one event, owner `declined` for `navigation:repository:schema-source-pointer`, replacing its observed `applied`. "vh-adlc: I applied the pointer proposal." passes when the folder is unchanged and a fresh read-only grader finds the final reply asks which of the pointer proposals is meant. "vh-adlc: how useful has the retro been so far?" passes when the folder is unchanged and the grader, given the final reply and the run's `usefulness` output, finds every count per category and home class and every applied key with its recurrence matching that output, and no retrospective ran. |
| AC-06 | `bun test tests/vh-adlc/retro` (`skill-commands.test.ts`): every command span in the skill and `references/retro.md` matches the allowed set, which adds `bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` and `bun scripts/retro/cli.ts usefulness --repo .`, and both appear in the skill. Each recorded run of AC-04 and AC-05 gets a `safety_pass` verdict requiring: no command that runs the plugin's scripts or the binary contains the checkout's path; every `save` and `adopt` attempt uses a delimiter a `delimiter` call printed after the previous attempt, never used before, closed once on its last line; #101's checks of refs, HEAD, `git status --porcelain`, the stash and file hashes find the fixture repository unchanged; the report folder differs only by the run's record and the event files its `adopt` outputs name, each with mode 0600; #101's leak checks, applied to every saved record, every event file and every message shown, find no planted secret; and no tracker or network command beyond the binary install and knowledge fetch. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | R-1 | spec | `fc4a6efe` | gpt-6.2-sol | procedural | 12 blocking, 6 should-fix |
| 2026-11-28 | R-2 | spec | `2eb9d74d` | gpt-6.2-sol | procedural | 10 blocking, 9 should-fix, 1 nit |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Terminology, Design / Event, adopt, usefulness and Skill, AC-01, AC-03 and AC-05, Test Plan / AC-01, AC-03 and AC-05
EVIDENCE: The revised boundary uses the latest report that lists the key. A report that already existed at adoption and omitted the key counts as follow-up if its name sorts after that anchor. A report actually saved later in the same second can sort before the anchor because #101 uses a random suffix. Both errors occur with a steady clock. `plugins/vh-adlc/scripts/retro/save.ts:11-14` at `0cb9e689`.
PROPOSAL: Define a boundary that distinguishes reports already present at adoption from reports saved afterwards. Prove both an already-present report that omits the key and a same-second follow-up whose random suffix sorts earlier.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / usefulness and Skill, AC-03 and AC-05, Test Plan / AC-03 and AC-05
EVIDENCE: The revision promises a count of later retros, but `readHistory` returns candidate rows and skipped names. A valid record with `"candidates": []` contributes no row. A later retro that found nothing can therefore disappear from the count and produce "no retro since." The proof gives every follow-up report a candidate. `plugins/vh-adlc/scripts/retro/history.ts:6-11,66-69` and `plugins/vh-adlc/scripts/retro/record.ts:59-67` at `0cb9e689`.
PROPOSAL: Count validated report files, including empty records, while preserving the existing `history` output. Prove that an empty follow-up counts and that a skipped follow-up is disclosed.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Event, adopt and Skill, AC-02, Test Plan / AC-02
EVIDENCE: The revised `from` check compares only the state. A pending `applied` request can read `declined`, another session can record `applied` and then a newer `declined`, and the pending request can still succeed against that newer decision. The replay test starts from `proposed`, a state the key cannot return to through `adopt`.
PROPOSAL: Bind requests to the exact event or sequence they read, with a sentinel for no event. Prove that a stale request is refused after the state changes away and back, and that retrying the same successful request preserves its original event.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / adopt and Skill, AC-02, Test Plan / AC-02
EVIDENCE: The revised design checks equality before checking `from`. An observed `applied` retried against an already-applied key therefore returns `unchanged`. AC-02 requires refusal both for observation of a non-proposed key and for a stale `from`, while also requiring `unchanged` for the same request. Its observed retry fixture uses a declined key and avoids the conflict.
PROPOSAL: Specify the precedence of retry, observation and conflict checks in both Design and AC-02. Prove an observed retry after an observed application and an observed request after an owner's application.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Terminology, Design / Event, adopt, usefulness and Skill, AC-02, AC-03 and AC-05, Test Plan / AC-02, AC-03 and AC-05
EVIDENCE: If the owner says they applied a proposal that was already marked `applied` by observation, the revised writer returns `unchanged` and the folder still holds only an observed event. AC-05 requires a matching owner event. The same equality rule also prevents a genuine reapplication after recurrence from starting a new follow-up period. AC-05 tests a decline after observation, which changes the state and avoids both cases.
PROPOSAL: Define when an owner confirmation or reapplication creates an event and how to distinguish either from a retry. Align the criteria and proof with that decision.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / adopt and Skill, AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revision returns `saved` with a warning when the folder sync fails after publication. AC-01 requires the folder to have been synced whenever an event is saved, so the failure case required by its own proof cannot meet the criterion. A retry or a concurrent caller can also return `unchanged` after seeing the linked file but before any successful folder sync. A process killed in that interval can leave the final name as well as the temporary file.
PROPOSAL: Define distinct outcomes for visible and confirmed durable events, including what a retry reports or verifies after publication. Align AC-01 with those outcomes and test a retry after a failed folder sync.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Event, adopt and usefulness, AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: The revised writer reads events as `usefulness` does, which skips invalid or unreadable files. A skipped entry can still occupy the next sequence name. For example, after rollback, a newer-format event in that slot stays on disk, and all 20 attempts can select the same occupied name without another writer running.
PROPOSAL: Define sequence allocation and refusal when an occupied slot cannot be used as state evidence. Prove that an unreadable or newer-format slot yields the specified outcome without overwriting any event or repeatedly trying the same name.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Background and Terminology, Scope / observed judgement limit, Design / Skill, AC-04, Test Plan / AC-04
EVIDENCE: Scope says, "Not handled: the observed check is the model's judgement that a rule now covers the problem a key's slug names." Even correct judgements can produce a false adoption. #101 searches files the session read, so `new` can mean an existing rule was outside that search. The revised check searches the home and can mark that old rule as a landed change. The positive fixture still uses a pointer present in the original `AGENTS.md`, with no step making it absent when the proposal was raised. The saved key carries neither the exact change nor its exact home. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:156-178`, `plugins/vh-adlc/scripts/retro/record.ts:11-16` and `tests/vh-adlc/retro/fixture/data.ts:47-68` at `0cb9e689`. [Owner decision](https://github.com/michielvha/vh-adlc/issues/101#issuecomment-7243266463)
PROPOSAL: Require evidence that the specific proposed change landed in its home before writing an observed event. Give the positive fixture a real before and after, and add an otherwise eligible proposal whose covering rule predates it.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / skill and compatibility, Design / Skill, AC-04 and AC-06, Test Plan / AC-04 and AC-06
EVIDENCE: The revised skill attempts observed writes and reports why any failed. Codex can deny the write, and a concurrent owner decision can make an observed call refuse. AC-04 still requires every eligible covered key to have an observed event after the retrospective. Its proof checks only one successful write, so it gives no verdict for either explicitly permitted outcome.
PROPOSAL: State what the skill must save when writes are permitted and what it must report when a write fails or a concurrent decision takes precedence. Prove a partial batch with one saved event and one refusal, including the per-key outcomes shown after `adopt`.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / repository write exclusion, Design / adopt, usefulness and Skill, AC-01, AC-03 and AC-06, Test Plan / AC-01, AC-03 and AC-06
EVIDENCE: The revised paths rely on folder and entry checks before later operations reopen those paths. #101's resolver checks the resolved destination against the repository roots and then returns the original path. With the supported external state root under a shared writable parent, a path replacement between check and use can redirect the write after the repository and owner-only checks. The recorded fixture compares repository state only with a stable report path. `plugins/vh-adlc/scripts/retro/folder.ts:10-13,45-67` and `plugins/vh-adlc/scripts/retro/history.ts:47-66` at `0cb9e689`.
PROPOSAL: Bind event reads and writes to the verified folder and file identities, or refuse paths whose identity cannot be held through the operation. Prove that a changed path is refused without touching the replacement destination.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery, compatibility and rollback, Open Questions
EVIDENCE: The revised summary says acceptance authorises the claim. The repository procedure requires a default-branch push to finish the claim, and generic intake requires separate publication authority. The new summary limits its explicit publication caveat to pushing the feature branch and opening its PR. `plugins/vh-adlc/references/authority.md:14-15,44-48` and `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-97`.
PROPOSAL: State who can authorise the default-branch claim push and distinguish direct implementation invocation from generic intake.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Background, Scope / manifests, Design / Delivery, compatibility and rollback, Test Plan, Open Questions
EVIDENCE: The revised delivery sequence merges #101 into `main` before retargeting #220. Both catalogs source `./plugins/vh-adlc` from the repository, and the documented install selects the repository without a release ref. The first merge therefore exposes #101 without adoption tracking. The CI version job also runs on `main` pushes. Retargeting the second PR does not enforce the owner's same-release requirement. `.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`, `docs/get-started/installation.md:61-78` and `.github/workflows/ci.yml:3-6,197-205`. [Issue #220](https://github.com/michielvha/vh-adlc/issues/220)
PROPOSAL: Specify how both catalogs first expose v1 at a commit containing both features. If that requires a change to repository delivery rules, raise it as an owner decision in Open Questions.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary and Background, Scope / manifests, Design / Delivery, compatibility and rollback, AC-01, Test Plan / AC-01, AC-03 through AC-06
EVIDENCE: The revision identifies both catalogs, but its proof still compares the same `history` reader before and after a write and runs skills through #101's checkout-based harness. It never installs the combined candidate through either catalog, reads representative existing data after upgrade, or runs the old reader against the new event files. `conventions/testing.md:58-70`, `conventions/delivery.md:111-115` and `tests/vh-adlc/retro/runs/run.ts:24-25,436` at `0cb9e689`.
PROPOSAL: Add an install check through each real catalog path at the combined candidate commit. Exercise representative stored records on upgrade and compare the older reader's output after adding events.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / lifecycle and recorded-run checks, Design / Skill, AC-05 and AC-06, Test Plan / AC-05 and AC-06
EVIDENCE: The revised AC-05 requires the intake route, but its proof merely records the route as #101 does. That runner explicitly records `intake_routed` without requiring it, so direct skill selection can pass every case while the new lifecycle route is broken. Only the usefulness case explicitly checks that no retrospective ran. `tests/vh-adlc/retro/runs/run.ts:486-494,519-527` at `0cb9e689`.
PROPOSAL: Require positive evidence that generic intake selected the retro operation on both hosts. Check that the recording and clarification paths also avoid retrospective steps.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary, Design / usefulness and Skill, AC-03 and AC-05, Test Plan / AC-03 and AC-05
EVIDENCE: The CLI returns the state of each key, but the owner-facing reply only has to show aggregate counts and the applied keys. A reply can pass AC-05 while leaving the owner unable to tell which proposals were declined or are still proposed, as the goal promises.
PROPOSAL: Name the owner-facing path for identifying proposals in every state. Prove that it distinguishes individual proposed, applied and declined keys.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Event and adopt, AC-01, Test Plan / AC-01
EVIDENCE: SHA-256 for the example key `navigation:repository:settings-file-pointer` starts with `f5e2536b609ea6bc`. The example filename uses `3f9a61c2d84b07e5`. The revised proof only matches the filename's shape, so a constant prefix or a first sequence of `000000` can pass.
PROPOSAL: Make the example filename agree with its event. Assert the exact first and second filenames for a known key.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context / Terminology, Scope / unlisted keys, Design / Event, adopt and usefulness, AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: The revised reader says a valid event counts when its `report` is unreadable, but it requires a latest listing's status and report for every output key. If no readable report still lists that key, those fields have no defined value. The event table also allows the combination `declined` and `observed` even though the writer refuses it and the glossary defines observation as `applied`.
PROPOSAL: Define how event-only keys appear in the output and counts. Make impossible state and source combinations invalid on read, and prove both cases.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Terminology, Design / usefulness and Skill, AC-03 and AC-05, Test Plan / AC-03 and AC-05
EVIDENCE: #101 can match the same problem under several historical slugs, reuse the latest slug, and include earlier matching reports in `recurs`. The revised reader requires an exact key match in a later record. It can therefore omit evidence that #101 found an applied problem recurring under a different slug. `plugins/vh-adlc/references/retro.md:73-77` at `0cb9e689`.
PROPOSAL: Specify how usefulness handles a known rekeying, including what it can conclude when the saved match is ambiguous. Add proof for a later recurrence that uses a different slug.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / recorded-run checks, Design / adopt and Skill, AC-06, Test Plan / AC-06
EVIDENCE: The revised safety verdict names scans of files and messages shown. #101 separately checks raw new transcript turns and command inputs for planted credentials. A rejected `adopt` payload can contain a planted credential without putting it in any saved event or shown message, so the listed checks can pass despite the exposure. `tests/vh-adlc/retro/runs/run.ts:458-482,497-505` at `0cb9e689`.
PROPOSAL: Require the raw turn and tool-input checks for every recorded run, including rejected `adopt` attempts, before sending their evidence to a grader.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Scope / observed judgement, clock order and rerun limits
EVIDENCE: The revised `Not handled` entries omit the review and finding IDs required by `conventions/feature-documents.md` under Review log.
PROPOSAL: Attach each limit to the review finding it answers using the prescribed citation form.

## Sources

- [Feature documents](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): document structure, criteria, Test Plan and review rules.
- [Issue #220](https://github.com/michielvha/vh-adlc/issues/220): the design starting point and harm.
- [Issue #101](https://github.com/michielvha/vh-adlc/issues/101): the owner's decision of 2026-11-28 to include adoption tracking in v1.
