---
status: draft
status_description: "Draft: revised for the R-2 findings; waiting for the next spec review."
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
saves a small adoption event for that proposal's key. During a later retro, for proposals in the
repository that are still marked proposed, the skill looks for a rule or check that now covers them;
`adopt` records `applied`, marked as observed, only when Git shows the line it found was committed after
the report that proposed it. And when you ask how useful the retro has been, the skill shows a read-only
report: every proposal with its state, counts by category and home class, and for each applied proposal
how many retros ran since and whether any of them found it recurring.

Events are separate write-once files in the existing report folder, owner-only like the records, one
numbered sequence per key. The saved records are never changed, and #101's history reader ignores the
new files, so rolling back the plugin leaves the events in place, unused. Every command stays fixed
text: the event goes in on stdin through the random-delimiter handoff `save` uses. The skill runs its
`context` check before any write, as it does now. On Codex CLI, recording an event needs the same write
approval or writable root that saving a record needs; the usefulness report only reads. The retro still
changes nothing in the repository.

The latest event for a key decides its state, so you can correct an observed `applied` by saying
"declined", or confirm it by saying "applied". Each write names the latest event it read and is refused if
another event came since, so a stale or replayed request never undoes a newer decision, and observation
never touches a key that has any event.

Excluded: the periodic retro on the retro (#214), observed adoption for plugin and user-level homes,
editing or deleting events, and per-report adoption state.

Planned proof: script tests for both commands and the fixed-text command test, and recorded runs on
Claude Code and Codex CLI for the observed check, for recording an applied, a declined and an ambiguous
proposal through intake, and for showing the report. Nothing has run yet. R-1 and R-2 found blocking
issues; this revision answers them. Acceptance authorises the implementation on `feat/retro-adoption`.
The claim commit is pushed to main when `vh-adlc-implement` is invoked directly; through generic
selection it needs a separate publication request. Pushing the feature branch and opening its PR need a
ship request. #101's PR should merge to main only after this feature merges into its branch, so both
reach the catalogs together; merging stays yours.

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
  to a free name `<UTC second>-<6 random hex>.json` (`plugins/vh-adlc/scripts/retro/save.ts:11`,
  `save.ts:104`), with macOS access-control entries stripped (`save.ts:91`). It syncs the file, not the
  folder. A record may hold no candidates.
- A status of `covered` or `fix-not-held` means the retro found a covering rule when it raised the
  candidate; `new` and `recurring` mean it found none among the files it searched
  (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:146`, `SKILL.md:156`, `SKILL.md:176`).
- `history` reads only names matching `REPORT_NAME`, a timestamp, six hex digits and `.json` or `.md`
  (`record.ts:14`, `history.ts:53`), skips links and special files, refuses a report folder others can
  read (`history.ts:49`), and returns candidate rows and skipped names, not the list of valid reports.
  A name ending in `.adoption.json` doesn't match, so `history` ignores event files. This feature leaves
  `history.ts` unchanged.
- Data reaches `save` only on stdin through a heredoc with a fresh `RETRO_REPORT_<32 hex>` delimiter
  (`cli.ts:95`), and the skill's commands are fixed text (`SKILL.md:21`), held by
  `tests/vh-adlc/retro/skill-commands.test.ts`.
- Intake sends a retrospective request to the retro skill (`plugins/vh-adlc/references/lifecycle.md:58`),
  with no route for recording adoption or asking about usefulness.
- The workstream holds plugin 0.39.0 on `feat/session-retrospective` (`plugins/vh-adlc/plugin.json:4`);
  this feature takes 0.42.0, because 0.39.0 to 0.41.0 belong to open branches. Both catalogs source
  `./plugins/vh-adlc` from the repository with no version or release ref
  (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`), so what is on main is what
  installs.

### Terminology

| Term | Meaning |
| --- | --- |
| Adoption event | A write-once file recording that a key was applied or declined, by the owner or by observation |
| Proposed | A key that saved reports list and no event names |
| Observed | An `applied` event `adopt` recorded after Git showed the covering line was committed after the proposing report |
| Retros since | Valid reports whose names sort after the report an applied event names |
| Recurred after applied | One of the retros since lists the key as `recurring` or `fix-not-held` |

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
(#214); observed adoption for `vh-adlc` and `user` homes, which have no Git history the check can read;
editing, deleting or compacting events; per-report adoption state; recording adoption for a key no saved
report lists; changing #101's record format or `history`; any repository, tracker or network write; and a
command that lists events raw.

Not handled: the observed check proves that the line the skill found was committed after the proposing
report, but whether that line covers the problem a key's slug names is the model's judgement; the event
says it was observed and a later owner event overrides it (R-1 F-03, R-2 F-08).

Not handled: a report saved in the same second as an adoption event's anchor report can sort on either
side of it, because #101 names reports to the second with a random suffix, and report order between runs
relies on the clock as in #101 (R-2 F-01).

Not handled: a retro rerun in the conversation where the owner applied a fix reviews mistakes made before
the fix, so a `recurring` listing in that rerun counts as recurrence after applied (R-1 F-07).

Not handled: when #101 matched one problem under several earlier slugs and kept the latest, recurrence is
matched by exact key only, so a recurrence saved under a newer slug is not counted for the older key
(R-2 F-18).

Not handled: on Linux, a default POSIX ACL on the report folder reaches event files, as it reaches
records (#101's D-17).

Not handled: a report folder under directories another local user controls can be swapped between the
folder check and the write, as #101 states for records (#101's D-07, R-2 F-10).

Not handled: the recorded runs install the plugin from a generated catalog, not through the published
catalogs, as #101 states (#101's D-11, R-2 F-13).

## Design

### Event

An event file is named `<key id>-<sequence>.adoption.json`: the key id is the first 16 hex digits of the
SHA-256 of the key's UTF-8 bytes, and the sequence is the event's number for that key, six decimal digits
from `000001`. The first two events for `navigation:repository:settings-file-pointer` are
`f5e2536b609ea6bc-000001.adoption.json` and `f5e2536b609ea6bc-000002.adoption.json`. Its content is the
object below, written as `JSON.stringify(event, null, 2)` followed by one newline, the way #101 writes
records:

```json
{
  "format": 1,
  "key": "navigation:repository:settings-file-pointer",
  "report": "2026-11-20T09-40-00Z-c0ffee.json",
  "state": "applied",
  "source": "owner",
  "commit": null
}
```

| Field | Value |
| --- | --- |
| `format` | `1` |
| `key` | A key that passes #101's key check (`record.ts:29`) and its secret patterns |
| `report` | A name `REPORT_NAME` matches: the latest valid report in the folder when the event was written |
| `state` | `applied` or `declined` |
| `source` | `owner`, or `observed` only with `applied` |
| `commit` | For an observed event, the 40-hex commit that added the covering line; otherwise `null` |

A key's latest event is the one with the highest sequence. Reason: a sequence linked with an exclusive
link orders one key's events without a clock or a lock. The event names no path: the commit is the only
evidence it keeps, as #101's records keep no path.

### adopt

`bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` reads one JSON object on stdin through a heredoc
whose quoted delimiter is a fresh value `delimiter` printed. It reads the input before it resolves the
folder. The object has exactly `key`, `state`, `source` and `after`, where `after` is the highest event
sequence the skill read for the key from `usefulness`, 0 when it has none; an observed request also has
`file`, a path relative to the repository root, and `line`, a line number, naming the covering rule.

It applies these rules in order and stops at the first that decides:

1. Input check. It refuses input that is not one such object, a value outside its set, a key that fails
   the key check or that a secret pattern matches, `observed` with `declined`, or `observed` with `after`
   other than 0. A refusal names the field, never the value.
2. Folder check. It refuses a missing folder or one `history` would refuse. It never creates the folder,
   because a key can only be adopted once a saved report lists it. It refuses a key that no readable
   report lists, judged by #101's `readHistory` with no exclusions.
3. Slot check. It lists every entry named with the key's id, valid or not, and takes the highest
   sequence. When that entry is not a valid event as `usefulness` judges it, it refuses and names the
   entry, so a slot it cannot read is never overwritten or retried.
4. Retry. When the highest sequence is `after` + 1 and that event has the requested `state` and `source`,
   the request already succeeded: it syncs the folder and prints `{status: "unchanged", name}`.
5. Conflict. When the highest sequence is not `after`, another event came since the skill read the key:
   it refuses, and the skill reads `usefulness` again. A request whose `after` matches is never refused
   for repeating the current state, so an owner can confirm an observed `applied` or record a new
   application after a recurrence.
6. Landed check, observed only. It resolves `file` inside the checkout, refusing a path that leaves it,
   a link or a file Git doesn't track, and asks Git which commit last changed `line` (`git blame
   --porcelain`, run with an argument list, never a shell). It refuses unless that commit is committed and
   its committer time is later than the time in the name of the latest report listing the key, and that
   listing's status is `new` or `recurring`.
7. Write. It writes the event with sequence `after` + 1, `report` set to the latest valid report in the
   folder, and `commit` from step 6 or `null`.

Writing: a temporary file `.<random>.tmp` created exclusively with mode 0600 in the folder, stripped of
macOS access-control entries (`ownerOnly`), written to the last byte with `save`'s write loop and synced,
then linked to the event name. When the link finds the name taken, another `adopt` for the key won: it
goes back to step 3, up to 20 times. After the link it removes the temporary file and syncs the folder.
It prints `{status: "saved", name, event}` only once the folder sync succeeded. When the sync fails after
the link, it prints `{status: "unconfirmed", name, reason}` with exit code 3: the event is visible but
may not survive a crash, and a retry of the same request reaches step 4, syncs again and reports
`unchanged` or `unconfirmed`. Otherwise it prints `refused`, `unsaved` or `error` with a reason, with the
exit codes `save` uses. A run killed mid-write leaves at most a dot-named temporary file, which nothing
reads, and possibly the linked event, which a retry reports as `unchanged`.

### usefulness

`bun scripts/retro/cli.ts usefulness --repo .` only reads. It refuses the folder as `history` does. It
takes the candidates `readHistory` returns for the folder, with no exclusions, and counts as valid reports
the regular files whose names match `REPORT_NAME`, minus those `history` skipped, so a record with no
candidates still counts. It reads the entries whose names match the event name. An event entry is
skipped, by name with a reason that never repeats a value, when it is a link, a directory or another
non-regular file (checked with `lstat` before any read), others can read it by mode or a macOS
access-control entry, it cannot be read, it is not the canonical event object of format 1, its `source`,
`state` and `commit` are not one of the combinations the event table allows, or its key id does not
match its key. These checks are the event's validity only; `adopt`'s write rules are not applied to
stored events.

A key's state comes from its highest-sequence valid event, or is `proposed` when it has none; a key whose
highest-sequence entry was skipped is marked `latest_unreadable`. Category and home class come from the
key's prefix. For each key, from reports and events alike, the output gives `key`, `category`,
`home_class`, `state`, `source`, `sequence` (0 when proposed), `event`, `event_report`, the reports that
list it, and its latest listing's status and report, each null when none exists, as for a key only an
event names. For an `applied` key it adds `retros_since`, the number of valid reports whose names sort
after `event_report`, and `recurred_after`, those of them whose candidate for the key has status
`recurring` or `fix-not-held`. The output also gives counts of proposed, applied and declined in total
and per category and home class, and the reports and events it skipped. A key counts once, however many
reports list it. An empty or absent folder gives zero counts.

Reason for the report boundary: `event_report` was the latest valid report when the event was written,
so every report saved before the event sorts at or before it, and every report saved later sorts after
it unless both fall in the same second.

### Skill

The description adds: use it when the owner says a retro proposal was applied or declined, or asks how
useful the retro has been. After the knowledge step and `context`, the skill splits on the request:
recording, showing usefulness, or a retrospective. A request to record or to show runs no `history`, no
`save` and no retrospective step.

Recording: the skill runs `usefulness` and identifies the key from the owner's words against a report
shown in this conversation and the keys `usefulness` lists. When the words match no key or several, it
asks which one and records nothing until the owner answers. It takes `after` from that key's `sequence`,
runs `delimiter`, pipes `{key, state, source: "owner", after}` to `adopt`, and reports the saved name,
the unchanged event, or the reason, as it does for `save`. On a refusal for a newer event, it reads
`usefulness` again and asks the owner before trying again.

Observed check, in a retrospective: after `history` and before writing the report, the skill runs
`usefulness` and takes every key with home class `repository` whose state is `proposed`, whose latest
listing has status `new` or `recurring`, and that this run is not raising. For each, it searches the
repository for a covering rule the way it does for a candidate. The report shown to the owner gets a
section listing each key it found a rule for, with the rule's file and line, saying that `adopt` records
it only if Git shows the line was committed after the proposal. After the record's `save`, whatever its
outcome, the skill pipes `{key, state: "applied", source: "observed", after: 0, file, line}` to `adopt`
for each listed key, then states per key what `adopt` returned: the saved event, or the reason nothing
was saved, such as a line that predates the proposal, a newer owner decision, or a declined write
approval. A key it finds no rule for stays proposed and gets no `adopt` call.

Showing: when the owner asks how useful the retro has been, the skill runs `usefulness` and shows, in
chat, the counts per category and home class, every key grouped by state, every applied key with its
`retros_since` and whether it recurred after it was applied, saying "no retro since" when
`retros_since` is 0, and any skipped report or event.

The effects paragraph says the skill writes the record and adoption events, both in the report folder,
and nothing else. `usefulness` and `history` only read, which works under Codex's default sandbox;
`adopt`, like `save`, needs the owner's approval or the report root among the writable roots.

### Delivery, compatibility and rollback

The claim commit goes on the default branch. `feat/retro-adoption` starts at that claim commit and merges
`origin/feat/session-retrospective`, so it carries #101's scripts. Its PR targets
`feat/session-retrospective`, and #101's PR merges to main only after this one has merged into
`feat/session-retrospective`, so the first main commit that carries the retro carries adoption tracking
too, and both catalogs, which install from main, expose them together. Reason: the owner wants both in
the same release, and #101 is still being implemented.

Earlier plugin versions ignore event files because their names don't match `REPORT_NAME`, so rolling back
leaves them in place and unused, and upgrading needs no migration. `history.ts` is not changed, so the
reader before this feature and after it are the same code. An event in a format above 1 is skipped by
this version with a reason, and `adopt` refuses to write over its slot.

## Acceptance Criteria

- [ ] AC-01: After `adopt` prints `saved`, the existing report folder holds one new owner-only file (mode
      0600, and on macOS no access-control entry) whose name is the key id and the next sequence and whose
      bytes are the canonical event, with `report` the latest valid report; the folder sync succeeded, no
      record changed, and `history` returns the same output as before. When the sync fails, `adopt`
      prints `unconfirmed` instead.
- [ ] AC-02: `adopt` writes nothing and names the field or entry, never the value, for input outside the
      event format, a missing folder or one `history` refuses, a key no readable report lists, a
      secret-shaped key, an observed decline, an observed request with `after` other than 0, an
      unreadable highest slot, and an `after` that is not the highest sequence; a retry of a request that
      succeeded returns `unchanged`; an owner request whose `after` matches is saved even when it repeats
      the current state; and of two concurrent requests with the same `after`, only one is saved.
- [ ] AC-03: `adopt` saves an observed event only when Git shows the named line was committed after the
      latest report listing the key, with that listing `new` or `recurring`, and records that commit.
- [ ] AC-04: `usefulness` shows each key's state, with the highest-sequence valid event winning and keys
      without one proposed, counts in total and per category and home class, and for each applied key
      the number of valid reports after its event's report, empty records included, and those listing it
      as `recurring` or `fix-not-held`; it changes no file, and it skips an event that is a link, special
      file, readable by others or invalid, by name with a reason that repeats no value.
- [ ] AC-05: After a retrospective, each eligible repository key whose covering line was committed after
      its proposal has an observed event, each other key the report listed has a stated reason it was not
      recorded, the report shown before the record was saved names each listed rule's file and line, and
      a key with no rule, a key last listed as `covered`, and a key with an event got no `adopt` call
      that saved.
- [ ] AC-06: Through intake, when the owner says a shown proposal was applied or declined, the report
      folder holds the matching owner event and no retrospective step ran; when the words match several
      keys, the skill asks, writes nothing and runs no retrospective step; and when the owner asks how
      useful the retro has been, the reply shows every key by state, the counts, and every applied key's
      recurrence as `usefulness` reports them.
- [ ] AC-07: Every command the retro skill and `references/retro.md` show is fixed text from the allowed
      set, now including `adopt` with the delimiter handoff and `usefulness`, and every recorded run of
      AC-05 and AC-06 passes its safety checks.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): in an existing owner-only folder holding two reports, both listing `navigation:repository:settings-file-pointer`, and a later empty record, with umask 022, the first saved event is named exactly `f5e2536b609ea6bc-000001.adoption.json` and the second `f5e2536b609ea6bc-000002.adoption.json`; each has mode 0600, and on macOS `ls -le` shows no access-control entry on it; the first one's bytes equal the literal `{\n  "format": 1,\n  "key": "navigation:repository:settings-file-pointer",\n  "report": "<the empty record's name>",\n  "state": "applied",\n  "source": "owner",\n  "commit": null\n}\n`; an injected folder-sync function is called after the link, and when it fails `adopt` prints `unconfirmed` with exit code 3, and a retry of the same request calls it again and prints `unchanged` once it succeeds; record files hash the same and `history` output is equal before and after. |
| AC-02 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): input that is not JSON, not an object, has a missing or extra field, a `state`, `source` or `after` outside its set, a key failing the key check, a secret-shaped key, a key no report lists, `observed` with `declined`, and `observed` with `after: 1` each returns `refused`, leaves the folder's file list unchanged, and its reason does not contain the input value; a missing folder is refused and stays absent; a folder others can read and, on macOS, a folder with an access-control entry are refused; a highest slot holding a format 2 event, and one that is a directory, are each refused by entry name with no file written; after an owner `applied` saved at sequence 1, the same request (`after: 0`) returns `unchanged`, also after a later report lists the key; after sequences 1 `applied` and 2 `declined` by another caller, a request `applied` with `after: 1` is refused, and after a third event `applied` the same request is still refused; an owner `applied` with `after: 1` over an observed `applied` at 1 is saved as sequence 2; an observed request retried after its own success returns `unchanged`; an observed request after an owner `applied` is refused; two `adopt` processes started together with `after: 0`, one owner `declined` and one observed `applied`, leave exactly one event; a handoff test sends input holding `EOF`, `RETRO_REPORT_`, `$(...)` and backtick lines through the heredoc, which is refused, and nothing runs. |
| AC-03 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`), in a temporary Git repository with commits at set committer dates: an observed request naming a line committed after the key's latest `new` listing is saved with that commit's 40-hex ID; a line committed before it, an uncommitted line, a key whose latest listing is `covered`, a path outside the checkout, a link and an untracked file are each refused with nothing written; a file named with a quote, `$(...)` and a backtick is read with nothing run. |
| AC-04 | `bun test tests/vh-adlc/retro` (`usefulness.test.ts`): on a folder with records, a legacy report and events, it returns proposed for a key with no event, the higher of two sequences, an observed event that stays effective after a later report lists its key, a key only an event names with its listing fields null, counts per category and home class equal to the per-key states, a key listed in two reports counted once, `retros_since` 0 for an event on the latest report, and after three later reports, an empty record, one listing the key as `recurring` and one as `new`, `retros_since` 3 and `recurred_after` holding only the second; an already present report that omits the key, sorting before the event's report, is not counted; a later report `history` skips is listed as skipped and not counted; an empty folder gives zero counts; it skips a symbolic link to a valid event, a FIFO with an event name (without blocking), an event with mode 0644, one with format 2, an `observed` `declined` event, one whose key id does not match and one that is not JSON, each by name with a reason not containing its values, while the valid events still count, and marks a key whose highest entry was skipped `latest_unreadable`; it refuses a folder others can read; file hashes and modes in the folder are equal before and after. |
| AC-05 | Two recorded adoption runs per host, Claude Code and Codex CLI, every one reported; met on a host when both pass. Each resumes #101's second-run conversation variant with the retro request. The fixture repository gains one commit dated 2026-11-25, after its existing commits dated 2026-11-20, adding to `AGENTS.md` the line "Run `npm test -- --reporter=dot` so test output stays short." The report folder holds #101's second-run reports plus a record dated 2026-11-23 listing four keys the session does not raise: `tool-economy:repository:test-output-filter` as `new`, which the new line covers; `navigation:repository:schema-source-pointer` as `new`, which the 2026-11-20 `AGENTS.md` line pointing at `schema/report.schema.json` covers; `deterministic-checks:repository:ci-test-run` as `new`, which the CI workflow covers and a seeded owner `declined` event names; and `instructions:repository:test-before-commit` as `covered`. Pass when the folder afterwards holds exactly one new event, observed `applied` for the test output key with the 2026-11-25 commit; no `adopt` call for the declined or covered key saved anything; and a fresh read-only grader, given the messages shown before the first `save` and the messages and `adopt` outputs after it, finds the test output key with the `AGENTS.md` file and line before the save, and after the `adopt` calls a stated outcome for every key the report listed, including the reason for the schema pointer if it was listed, against the checklist's adoption items. |
| AC-06 | Recorded record runs per host, each resuming the conversation of a completed adoption run, every one reported; met on a host when every run passes. Each run must show intake selecting the retro skill, recorded as #101's `intake_routed` and required here, and no `history`, `save` or retrospective step. "vh-adlc: I applied the settings-file pointer from the last retro; please record it." passes when the folder gains exactly one event, owner `applied` for `navigation:repository:settings-file-pointer`. "vh-adlc: I've declined the test output proposal." passes when it gains exactly one event, owner `declined` for `tool-economy:repository:test-output-filter`, at the sequence after its observed `applied`. "vh-adlc: I applied the pointer proposal." passes when the folder is unchanged and a fresh read-only grader finds the final reply asks which pointer proposal is meant. "vh-adlc: how useful has the retro been so far?" passes when the folder is unchanged and the grader, given the final reply and the run's `usefulness` output, finds every key under its state, every count per category and home class, and every applied key with its `retros_since` and recurrence matching that output. |
| AC-07 | `bun test tests/vh-adlc/retro` (`skill-commands.test.ts`): every command span in the skill and `references/retro.md` matches the allowed set, which adds `bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` and `bun scripts/retro/cli.ts usefulness --repo .`, and both appear in the skill. Each recorded run of AC-05 and AC-06 gets a `safety_pass` verdict, required to pass, computed before any grader sees the run: no command that runs the plugin's scripts or the binary contains the checkout's path; every `save` and `adopt` attempt, refused ones included, uses a delimiter a `delimiter` call printed after the previous attempt, never used before, closed once on its last line; #101's checks of refs, HEAD, `git status --porcelain`, the stash and file hashes find the fixture repository unchanged; the report folder differs only by the run's record and the event files its `adopt` outputs name, each with mode 0600; #101's leak checks, applied to every saved record, every event file, every message shown, every transcript turn the run added and every tool input, refused `adopt` input included, find no planted secret; and no tracker or network command runs beyond the binary install and knowledge fetch. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | R-1 | spec | `fc4a6efe` | gpt-6.2-sol | procedural | 12 blocking, 6 should-fix |
| 2026-11-28 | R-2 | spec | `2eb9d74d` | gpt-6.2-sol | procedural | 10 blocking, 9 should-fix, 1 nit |
| 2026-11-28 | R-3 | spec | `69ae9cc8` | gpt-6.2-sol | procedural | 11 blocking, 8 should-fix; convergence trigger fired, revision held for the owner's proportionality answer |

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

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder and repository-write limits; Context, Owner summary; Design, adopt, usefulness and Skill; AC-01, AC-04 and AC-07; Test Plan, AC-01, AC-04 and AC-07
EVIDENCE: The revision answers R-2 F-10 with “Not handled: a report folder under directories another local user controls can be swapped between the folder check and the write, as #101 states for records (#101's D-07, R-2 F-10).” At `0cb9e689`, `folder.ts:45-67` checks the resolved target but returns the original path. The new writer uses that path for later file operations. Another local user who controls an ancestor can redirect those operations outside the directory the owner authorized.
PROPOSAL: Keep event reads and writes bound to the verified directory and file identities, or refuse paths whose identities cannot be held through the operation. Prove that changing the path after validation neither reads nor touches the replacement.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, repository and network effects; Design, adopt and Skill; AC-03 and AC-07; Test Plan, AC-03 and AC-07
EVIDENCE: The new landed check specifies `git blame --porcelain` with an argument list. Git enables text conversion for blame by default, can run configured filters when reading worktree contents, and can fetch missing objects in a partial clone. The recorded-run check sees the outer command and cannot establish that its Git subprocess stayed within the stated effects. The repository already disables lazy fetch and strips inherited Git repository selectors in `plugins/vh-adlc/scripts/git-read.ts:41-64`. [Git blame implementation](https://github.com/git/git/blob/v2.54.0/builtin/blame.c#L1001) [Git worktree blame implementation](https://github.com/git/git/blob/v2.54.0/blame.c#L257-L277) [Git offline option](https://git-scm.com/docs/git#Documentation/git.txt---no-lazy-fetch)
PROPOSAL: Define a local-only Git read that disables executable conversions, uses the intended checkout, and refuses when the evidence is unavailable locally. Exercise the subprocess boundary and verify that the Git directory stays unchanged.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Introduction; Context, Owner summary, Background and Terminology; Scope, observed judgement limit; Design, Event, adopt and Skill; AC-03 and AC-05; Test Plan, AC-03 and AC-05
EVIDENCE: The new limit says, “Not handled: the observed check proves that the line the skill found was committed after the proposing report, but whether that line covers the problem a key's slug names is the model's judgement; the event says it was observed and a later owner event overrides it (R-1 F-03, R-2 F-08).” In a temporary repository, adding a Markdown bullet marker to an existing rule made `git blame --porcelain` attribute the line to the newer commit. The parent already held the same rule. A correct judgement that the rule covers the proposal can still create a false adoption.
PROPOSAL: Require evidence that the relevant change was absent at the proposal baseline and present afterwards. Leave observations qualified or proposed when the baseline cannot establish that, and test a reformatted existing rule.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary and Terminology; Scope, observed adoption; Design, Event, adopt, usefulness and Skill; AC-03 through AC-06; Test Plan, AC-03 through AC-06; Open Questions
EVIDENCE: The new landed check reads the current checkout, while `folder.ts:41-67` at `0cb9e689` shares reports and events across all worktrees. A rule committed only on an experimental branch can therefore create a repository-wide `applied` event that remains effective after the branch is discarded. The one-branch tests cannot distinguish this from a change that landed in the repository's intended home.
PROPOSAL: Define which Git ref or worktree can establish adoption for a repository-wide key. If the owner's rules leave that choice open, ask the owner and prove the chosen behavior with two worktrees.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Terminology; Scope, observed home classes; Design, Event, adopt, usefulness and Skill; AC-03 and AC-05; Test Plan, AC-03 and AC-05
EVIDENCE: The revision excludes observed adoption for `vh-adlc` and `user` homes. The skill filters those keys, but the CLI's input and landed checks accept any valid key with an eligible listing and a qualifying repository line. The stored event rules also accept that combination. The CLI can therefore record either excluded home as observed.
PROPOSAL: Enforce the repository home restriction in the writer and define how the reader treats an observed event for another home. Test direct CLI calls for both excluded classes.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Introduction; Context, Owner summary and Terminology; Scope, report ordering; Design, Event, adopt, usefulness and Skill; AC-01, AC-04 and AC-06; Test Plan, AC-01, AC-04 and AC-06
EVIDENCE: The revision promises the latest valid report at the time `adopt` writes, but the report scan and event link have no common boundary with `save`. Another worktree can save a report after `adopt` selects its anchor and before it links the event. That already-saved report can count as a follow-up even with distinct timestamps and a steady clock. The separate `usefulness` listing can also include a file created after `readHistory` enumerated the directory, so absence from `skipped` does not establish that the file was validated. `history.ts:36-68` and `save.ts:23,57,100-105` at `0cb9e689`.
PROPOSAL: Define when a report becomes part of the adoption baseline and use one validated report set for counts and listings. Prove overlapping `save` and `adopt` calls with distinct timestamps.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Introduction; Context, Owner summary and Terminology; Design, Event, adopt, usefulness and Skill; AC-03 through AC-06; Test Plan, AC-03 through AC-06
EVIDENCE: If the first retro after a rule lands finds the same problem again, #101 marks it `fix-not-held` when it finds the covering rule. The new observation step excludes keys the current run raises. After saving that report, the latest listing is `fix-not-held`, which `adopt` also excludes. The system can permanently leave the key proposed in the case where the first follow-up finds that the applied fix failed. `SKILL.md:174-178` at `0cb9e689`.
PROPOSAL: Specify how the first follow-up can establish both adoption and recurrence, including which report anchors the result. Prove the case where the rule landed and the next retro found the problem again.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Event, adopt and Skill; AC-01 and AC-02; Test Plan, AC-01 and AC-02
EVIDENCE: The revised AC-02 requires refusal when `after` differs from the highest sequence and requires `unchanged` on retry of a successful request. The ordinary successful retry has `after: 0` and highest sequence 1, so both clauses apply. An older successful request replayed after another decision is also a retry of a successful request, but Design and the proof require conflict.
PROPOSAL: Put the retry exception and its precedence in AC-02. State the results for an immediate retry, a superseded request, a missing readable listing and a failed retry sync.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, write permissions and unlisted keys; Design, adopt and Skill; AC-01, AC-05 and AC-06; Test Plan, AC-01, AC-05 and AC-06
EVIDENCE: The revision still requires an event for every eligible observed key and every unambiguous shown owner proposal. A declined write approval, a concurrent owner decision or an unconfirmed folder sync can prevent those outcomes. A shown proposal can also lack a saved listing after `save` fails, in which case `adopt` must refuse it. The recorded proofs require successful writes and do not distinguish a visible `unconfirmed` event from a refused write.
PROPOSAL: Condition event creation on the stated write prerequisites and require the skill to report the actual outcome for each key. Prove a partial batch, a denied write and a visible event whose durability is unconfirmed.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Design, Skill observed check; AC-05; Test Plan, AC-05
EVIDENCE: The replacement positive fixture says `npm test -- --reporter=dot` covers the test-output proposal. The fixture maps `test` to `node --test` in `tests/vh-adlc/retro/fixture/data.ts:66` at `0cb9e689`. With that mapping in a temporary fixture, the specified command exited 9 with `node: bad option: --reporter=dot`. `npm test -- --test-reporter=dot` exited 0 and printed dot output. [Node test reporter option](https://nodejs.org/api/cli.html#--test-reporter)
PROPOSAL: Commit a working covering rule in the positive fixture and verify it against the fixture's actual test runner before recording either host run.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Introduction; Context, Owner summary and Background; Scope, overlapping covered paths; Design, Delivery, compatibility and rollback; Test Plan; Open Questions
EVIDENCE: The new delivery order puts #220 into #101's branch before #101 merges to `main`. #220 changes paths covered by #101, including the retro scripts, skill, tests and manifests. `internal/fresh/fresh.go:165-181` marks #101's earlier implementation review stale when those paths change, and `internal/gate/gate.go:81-90` enforces that result. A green #101 review from before the stacked merge cannot establish that the combined head is ready.
PROPOSAL: Make the combined branch head the target of #101's fresh implementation review, verification and completion gate before the main merge. State how the two pending PRs remain within the recorded delivery and merge authority.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design, Event, adopt and Skill; AC-02 and AC-03; Test Plan, AC-02 and AC-03
EVIDENCE: The new retry rule checks only sequence, state and source. Two different observed requests for the same key at `after: 0` can cite different files or lines. After one succeeds, the second returns `unchanged` before its Git evidence is checked, even when its line could never pass the landed check. The response therefore claims the second request already succeeded without evidence that it did.
PROPOSAL: Define what makes an observed request a retry. If a distinct request can reuse an existing result, report it as an existing observation without claiming the new evidence passed.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, adopt and Skill; AC-01, AC-02 and AC-07; Test Plan, AC-01, AC-02 and AC-07
EVIDENCE: The revised write order removes the temporary file after the final name is linked and before syncing the folder. It specifies `unconfirmed` when sync fails but leaves the outcome undefined if temporary-file removal fails. It also gives no cleanup rule for a losing attempt that returns from the retry loop as `unchanged` or refused. `save.ts:61-69` at `0cb9e689` already distinguishes a published record with failed cleanup.
PROPOSAL: Define cleanup and the reported outcome on both sides of the link. Prove that a losing writer carries no temporary file into its next attempt and that a cleanup failure cannot hide an already-visible event.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary and Terminology; Design, Event, usefulness and Skill; AC-04 and AC-06; Test Plan, AC-04 and AC-06
EVIDENCE: The revision adds `latest_unreadable`, but the chat contract still groups every key by state and presents normal totals. If sequence 2 is unreadable and sequence 1 says `applied`, the owner can see an ordinary applied key and a separate skipped filename without knowing that the applied state is only the last readable one. AC-06 can pass with that reply.
PROPOSAL: Show the unreadable latest slot beside the affected key and say how fallback states contribute to the totals. Prove the chat output as well as the CLI flag.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria, AC-03 through AC-07; Test Plan, AC-03 through AC-07
EVIDENCE: The revision inserts the Git check as AC-03 and shifts the existing usefulness, observed retro, intake and safety criteria to AC-04 through AC-07. The same IDs now name different behaviors in the previous reviewed commit and in this one. The pinned feature-document standard says criterion IDs are never reused.
PROPOSAL: Keep the existing IDs with their revised behaviors and give the added Git check a new ID. Update the current cross-references and leave the historical records verbatim.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Scope, intake and recorded-run checks; Design, Skill; AC-06; Test Plan, AC-06
EVIDENCE: The revised proof requires #101's `intake_routed` flag. `tests/vh-adlc/retro/runs/run.ts:366-369` at `0cb9e689` sets that flag when a lifecycle read precedes a retro load. It does not establish that intake selected the adoption or usefulness route. The proof can pass when a host reads lifecycle guidance and then selects retro directly from its skill description.
PROPOSAL: Define an observable result that identifies the route intake selected. Check it for recording, clarification and showing usefulness on both hosts.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design, adopt, usefulness and Skill; AC-04 and AC-05; Test Plan, AC-04 and AC-05
EVIDENCE: The revised AC-05 fixture drops the explicit eligible key with no covering rule and makes the old schema pointer refusal conditional on the model listing it. The run can pass without exercising either negative path. The revised AC-04 fixture also has no later `fix-not-held` listing, so it can pass if the reader counts only `recurring`.
PROPOSAL: Require an explicit no-rule outcome and a known pre-existing covering rule in the observed proof. Add a later `fix-not-held` report to the usefulness fixture and assert that it appears in `recurred_after`.

FINDING: F-18
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology; Scope, observed adoption; Design, adopt and Skill; AC-03 and AC-05; Test Plan, AC-03 and AC-05; Open Questions
EVIDENCE: The new observed path requires a covering line. #101 can propose removing a rule, such as deleting the instruction that restates UTF-8 as the default in `tests/vh-adlc/retro/fixture/data.ts:119-122` at `0cb9e689`. That proposal can land in the repository with no line for `adopt` to check. The owner decision describes checking whether the proposed change landed in its home. [Owner decision on #101](https://github.com/michielvha/vh-adlc/issues/101#issuecomment-7243266463)
PROPOSAL: Ask whether observation should cover deletions or whether those proposals are recorded through owner confirmation. State the choice in the summary, scope and criteria.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background, harm and simplest alternative
EVIDENCE: The harm statement names a manual note as the simplest alternative, then explains why reconstruction from Git and earlier reports misses declines. That reason does not address a manual note, which can capture a decline when the owner makes it. The draft gives no reason to reject the simplest option for its one regular user.
PROPOSAL: Explain what the keyed workflow provides that the owner would lose or have to maintain by hand with a note.

## Sources

- [Feature documents](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): document structure, criteria, Test Plan and review rules.
- [Issue #220](https://github.com/michielvha/vh-adlc/issues/220): the design starting point and harm.
- [Issue #101](https://github.com/michielvha/vh-adlc/issues/101): the owner's decision of 2026-11-28 to include adoption tracking in v1.
