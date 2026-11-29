---
status: draft
status_description: "Draft: accepted at R-13 (8a050cd2), reopened, revised for the owner's choice of A2 (paged output), R-16 and R-17; waiting for its review and the owner's acceptance."
issue: https://github.com/michielvha/vh-adlc/issues/220
goal: "The owner can see, from saved data alone, which retro proposals were applied, declined or left as proposed, by category and home class, and for each applied one whether a later retro found it recurring."
covers:
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/skills/vh-adlc/
  - plugins/vh-adlc/scripts/git-read.ts
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/knowledge.md
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/reference/compatibility.md
  - docs/reference/marketplace.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/retro/
---

# Plan: Retro adoption tracking

Record whether each `vh-adlc-retro` proposal was applied or declined, as the owner says it, and report how
many were, by category and home class, with whether applied fixes later recurred. It ships in the same
release as session retrospective (#101) and builds on its record format and commands.

## Context

### Owner summary

The retro shows a ranked list of proposed changes and saves a small record of their keys, but nothing
records what happened to a proposal afterwards. You can't tell which proposals you applied, which you
declined, or whether an applied fix held. You asked for this in v1 on 2026-11-28 ("We should build all
the machinery so that it's there").

You never open or edit a file. At the end of each retrospective, once the new report is shown and its
record saved, the skill lists up to 20 earlier proposals still marked proposed, numbered, each with its
plain-words name, home and the report it came from, says how many more there are, and asks one short
question: which did you apply, decline, or not act on yet? A proposal whose latest event can't be read is
left out and shown in the usefulness report. You answer in plain words, for example "applied the first
two, declined the third", and the agent records each answer. It may say which ones look applied from what it can see in
the session or the repository, but that is only a suggestion; it records nothing you haven't confirmed.
The question is optional: if you skip it or never answer, nothing is recorded and the proposals stay
proposed. If another session recorded a decision on one of them in the meantime, the skill tells you: a
different decision is not overridden, and the same decision is reported as already recorded. Proposals
beyond the 20 show in the usefulness report, and you can record any of them by name. If the record could
not be saved, the skill says so and asks nothing; if it is visible but not confirmed on disk, the skill
says that and still asks. The question comes last, not first, so a non-interactive run, which ends its turn at a
question, has already shown the report and saved the record. You can also tell the agent "I applied X" or "I declined X" at any
time. Each answer becomes a small adoption event for that proposal's key; this works for every home,
repository, plugin or your user-level files. And when you ask how useful the retro has been, the skill shows a read-only
report: every proposal with its state, counts by category and home class, and for each applied proposal
how many retros ran since you recorded it and whether any of them found it recurring. Follow-up counts
from when you record the application, so record it when you apply the fix; a retro that ran before you
recorded it doesn't count. A proposal nobody recorded stays `proposed` and shows up in that report, so
you can record it later.

A host can cut a long command result short, and it can look whole. So the script prints the result in
small numbered pages with a short code on every row, gives the next page only for the codes of the page
before, and prints a ticket after the last one ("220 R-15 A2"). The skill shows, asks and records nothing
without the ticket, and recording needs it. As a second check, recording by name is refused when your
words fit several proposals, and the skill then asks which. Reading costs two commands per page and two for the ticket; 60 proposals take three pages, so eight
commands. I tried a prototype: both hosts walked three pages to the right ticket, once each, Codex
through a terminal session that the real skill may not use. Each proposal's row also carries a short check value of its own name, and recording is refused
when they don't match ("220 keep going"), so a cut that turns one name into another can't be recorded. A
cut inside one row could still show you a wrong state or number beside an intact name. The codes and the
ticket belong to one report folder, so a decision can't land in another repository's folder. Your words for a proposal go to the script as you wrote them, except that a
credential in them is replaced, and the script refuses one that slips through. After a long conversation
is compacted, a report this conversation saved can count as an earlier one, as in #101.

After three reviews you narrowed the scope ("220 A"): v1 doesn't detect adoption automatically. A later
retro checking whether a proposed change landed in its home moves to #214, with the hard cases the
reviews found (Deferred D-01).

Events are separate write-once files in the existing report folder, owner-only like the records, one
numbered sequence per key. The saved records are never changed, and #101's history reader ignores the
new files. Rolling back to a published plugin without the retro, such as 0.40.0, leaves the report folder
untouched, and reinstalling reads its reports and events again. Every command that runs the plugin's scripts or the
binary stays fixed text: the event goes in on stdin through the random-delimiter handoff `save` uses. The skill runs its
`context` check before any write, as it does now. On Codex CLI, recording an event needs the same write
approval or writable root that saving a record needs; the usefulness report only reads, though its
requests use a heredoc, which did not work in the prototype's read-only Codex sandbox. The retro still
changes nothing in the repository.

The latest event for a key decides its state, so you can correct a decision by stating the new one. Each
write names the latest event it read and is refused if another event came since, so a stale or replayed
request never undoes a newer decision. The one exception is a retry: when exactly one event came since
and it holds the state the request asks for, the decision is already recorded, whoever wrote it, and
`adopt` reports it unchanged instead of writing a second event; the skill retries a lost reply by sending the same
input through a fresh delimiter, while a new statement starts from a fresh `usefulness` read. When a write is
refused, fails or isn't confirmed on disk, the skill tells you what happened and that nothing, or nothing
confirmed, was recorded.

Excluded: automatic adoption detection (#214), the periodic retro on the retro (#214), editing or
deleting events, and per-report adoption state.

Planned proof: script tests for both commands and the fixed-text command test, recorded retrospectives on
Claude Code and Codex CLI where you answer the closing question by name or number, skip it or leave it unanswered, or where there
is nothing to ask about, and recorded runs on
both hosts that go through intake to record an applied proposal, a correction, a refused
request for a key whose latest entry can't be read, an ambiguous request, and to show the report, some with
a page deliberately cut short. None of
it has run; only the output measurement and the paging prototypes have. Since you accepted 8a050cd2, AC-02,
AC-03, AC-05, AC-06 and AC-08 changed and AC-09 is new. Acceptance authorises the implementation
on `feat/retro-adoption`. The claim commit is pushed to main when `vh-adlc-implement` is invoked
directly; through generic selection it needs a separate publication request. Pushing the feature branch
and opening its PR need a ship request. The PR targets #101's branch, and #101 merges to main only after
it. Before that merge, #101's own session brings main into its branch, resolves the manifest and guide
conflicts, revises its effects rule so the skill may write adoption events as well as records, gets your
acceptance of that revision, and runs its own implementation review and gates on the combined branch;
this feature's evidence comes from its own branch head.
Acceptance here authorises none of that #101 work, and each merge stays yours.

### Background

Harm: the owner, the retro's only regular user so far, can't judge whether its proposals get used or
whether applied fixes hold. Every run adds proposals whose fate goes unrecorded, and the gap doesn't heal:
a decision that isn't recorded when it happens is lost, and a decline leaves no trace in Git.

Simplest alternative without machinery: the owner keeps a manual note of decisions. A note captures
declines, but the owner would then match each decision to the retro's keys by hand and, for every applied
fix, check each later retro's records for that key to see whether it recurred; the saved records already
hold the keys and recurrence statuses that make that check automatic. Reconstruction from Git and the
existing statuses (`covered`, `fix-not-held`,
`feat/session-retrospective:plugins/vh-adlc/scripts/retro/record.ts:10`) misses declines and homes outside
the repository. The owner asked for the machinery in v1 (#101, owner decision of 2026-11-28). The added
machinery is one write command that reuses `save`'s owner-only helpers and one read-only, paged report.
Paging was the owner's choice over a capped report (R-15, "220 R-15 A2").

Current state, on `feat/session-retrospective` at `8cc27c5d`:

- The retro saves one write-once JSON record per run holding, per candidate, its key, category, home class,
  severity, status and `recurs` (`plugins/vh-adlc/scripts/retro/record.ts:29`), each key once, in canonical
  two-space JSON with a final newline (`record.ts:73`), written through an exclusive owner-only temporary
  file linked to a free name `<UTC second>-<6 random hex>.json` (`plugins/vh-adlc/scripts/retro/save.ts:12`,
  `save.ts:125`), with macOS access-control entries stripped (`save.ts:112`). After the link it syncs the
  folder and reports `unconfirmed` when that fails (`save.ts:64`), and it reports a temporary file it could
  not remove as a warning (`save.ts:76`). A record may hold no candidates. A legacy Markdown report may
  list a key twice.
- `history` reads only names matching `REPORT_NAME`, a timestamp, six hex digits and `.json` or `.md`
  (`record.ts:14`, `history.ts:53`), skips links and special files, refuses a report folder others can
  read (`history.ts:49`), and returns candidate rows and skipped names, not the list of valid reports.
  A name ending in `.adoption.json` doesn't match, so `history` ignores event files.
- A host can return only part of a long command result to the model. Measured once per host and model at
  default settings: Claude Code 2.1.332 returned 23,893 bytes whole and only the start of 31,978; Codex CLI
  0.172.0 returned 31,978 bytes whole, on gpt-6.1-sol and gpt-6.2-sol, and lost the middle of 63,877 while
  keeping the end
  ([measurement](https://github.com/michielvha/vh-adlc/tree/5ad9eada/docs/internal/evidence/retro-adoption/output-limits)).
- A prototype of the paging below detected every removed block of rows in a simulation (4,676 cuts over
  folders of 0 to 200 keys), and one walk of three pages per host reached the right ticket with no refusal.
  Codex set its own output limit of 5,000 or 6,000 tokens and wrote each proof as a literal. Its first
  requests, through a heredoc in a read-only sandbox, printed no page, and it reached the ticket through a
  terminal session instead
  ([prototype](https://github.com/michielvha/vh-adlc/tree/d17f0f83/docs/internal/evidence/retro-adoption/paging-prototype)).
  A second prototype cut every contiguous piece out of rows whose keys were chosen to be confusable: 78 cuts
  showed another listed key, and the key's check value refused all 78 (same page).
- Data reaches `save` only on stdin through a heredoc with a fresh `RETRO_REPORT_<32 hex>` delimiter
  (`cli.ts:102`), and the skill's commands are fixed text
  (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:21`), held by
  `tests/vh-adlc/retro/skill-commands.test.ts`.
- Intake sends a retrospective request to the retro skill (`plugins/vh-adlc/references/lifecycle.md:58`),
  with no route for recording adoption or asking about usefulness.
- The workstream holds plugin 0.39.0 on `feat/session-retrospective` (`plugins/vh-adlc/plugin.json:4`);
  this feature takes 0.42.0, because main holds 0.40.0 and an open branch 0.41.0. Both catalogs source
  `./plugins/vh-adlc` from the repository with no version or release ref
  (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`), so what is on main is what
  installs.
- A change to a path #101 covers makes #101's implementation review stale, and its gates enforce that
  (`internal/fresh/fresh.go:165`, `internal/gate/gate.go:81`).

### Terminology

| Term | Meaning |
| --- | --- |
| Adoption event | A write-once file recording that the owner applied or declined a key's proposal |
| Proposed | A key that saved reports list and no readable event names |
| Retros since | Valid reports whose names sort after the report an applied event names |
| Recurred after applied | One of the retros since lists the key as `recurring` or `fix-not-held` |
| Last readable decision | The state of a key's highest valid event when a higher entry can't be read |
| No readable decision | A key whose only events can't be read; it shows as `proposed` by default |
| Page | One printed part of the usefulness result, at most 8,000 bytes |
| Proof | The codes of every row of a page, in order, sent to get the next page |
| Ticket | The value the script prints after the last page's proof, for one folder and set of keys |
| Check value | Four hex digits derived from a key, printed on its row and sent back to record it |

## Scope

- `plugins/vh-adlc/scripts/retro/`: `adopt` and `usefulness` commands in `cli.ts`, with their logic in
  new modules. `save.ts` exports its folder-refusal check and its full-write loop for `adopt` to reuse,
  with no change to `save`'s behaviour, and `adopt` uses its `syncFolder`. The loop of
  `readHistory` in `history.ts` moves into an exported function that also returns the names of the reports
  it validated. `history`'s output stays byte for byte the same, skipped reasons and order included; the
  folder check and each report's checks still run before any content is read, in the same order; nothing is
  written; and a name is returned only for a report that passed them (the conditions #101's session set).
- `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`: the description and steps for the adoption question that
  closes a retrospective, recording an adoption
  and showing the usefulness report, and the effects paragraph naming event files.
- `plugins/vh-adlc/references/retro.md`: the event format, the usefulness rows and the page requests.
- `plugins/vh-adlc/references/lifecycle.md`: the retro row also takes a request to record a retro
  proposal as applied or declined, or to show how useful the retro has been.
- `tests/vh-adlc/retro/`: script tests for both commands, the allowed commands in `skill-commands.test.ts`,
  the recorded-run checks for `adopt`, a fixture variant with seeded events, and checklist items.
- Plugin version 0.42.0 in both manifests; the retro row in `docs/reference/compatibility.md` gains
  `adopt`'s write access under Codex; the retro entries in `docs/reference/marketplace.md` and
  `docs/user-guides/workflows.md` mention adoption tracking.

Out of scope, by name: a later retro detecting that a proposed change landed and recording it (owner cut,
D-01, #214); the periodic retro on the retro that feeds back into the retro's instructions (#214);
editing, deleting or compacting events; per-report adoption state; recording adoption for a key no saved
report lists; changing #101's record format or `history`'s output; any repository, tracker or network write; and a
command that lists events raw.

Not handled: a report saved in the same second as an adoption event's anchor report can sort on either
side of it, because #101 names reports to the second with a random suffix, and report order between runs
relies on the clock as in #101 (R-2 F-01).

Not handled: retros since are judged by the time in a report's name, and #101 takes that time when
`save` starts; a retro whose `save` overlaps an `adopt` call can fall on either side of the anchor,
counted though it started earlier or left out though it was published later (R-3 F-06, R-4 F-07).

Not handled: retros that ran after the owner applied a fix but before the owner recorded it are not
retros since; follow-up starts when the application is recorded (R-4 F-08).

Not handled: the recorded runs prove that intake reaches the retro skill and what it does next, not which
lifecycle row selected it, and no package check asserts the row's text, because the owner's rule forbids
tests that only check text exists, as #101 states for its own rows (#101's D-16, R-4 F-09).

Not handled: a retro rerun in the conversation where the owner applied a fix reviews mistakes made before
the fix, so a `recurring` listing in that rerun counts as recurrence after applied (R-1 F-07).

Not handled: when #101 matched one problem under several earlier slugs and kept the latest, recurrence is
matched by exact key only, so a recurrence saved under a newer slug is not counted for the older key
(R-2 F-18).

Not handled: on Linux, a default POSIX ACL on the report folder reaches event files, as it reaches
records (#101's D-17).

Not handled: a report folder under directories another local user controls can be swapped between the
folder check and the write, as #101 states for records (#101's D-07, R-2 F-10, R-3 F-01, R-9 F-06,
R-10 F-01).

Not handled: the recorded runs install the plugin from a generated catalog, not through the published
catalogs, as #101 states (#101's D-11, R-2 F-13).

Not handled: the recorded runs give `adopt` a writable report folder, so a declined Codex write approval
is specified but not exercised by a recorded run, as #101 states for `save` (#101's D-20, R-3 F-09).

Not handled: bringing main into #101's branch after this feature merged there can change paths this
document covers, `references/lifecycle.md` above all, and only #101's checks run at that combined head,
so main's changes are not re-proved for the adoption and usefulness routes (R-6 F-02).

Not handled: the proof shows that something copied the code of every row, so every row was received; it
does not show that the model read the rows correctly, and a host script that extracts codes from output
the model never sees could reach the ticket (R-15 F-01).

Not handled: a cut inside one row that leaves its number and its code in place is not detected on reading,
so the report or the closing list could show a wrong state, number or sequence beside an intact key. A
damaged key is refused by its check value, and a damaged sequence makes `adopt` refuse or, when one event
came since and holds the same state, report that decision as already recorded (R-16 F-02, R-17 F-02).

Not handled: when compaction has removed the name a `save` in this conversation printed, that report is
not in `exclude` and its keys can be eligible, as #101 states for its history (#101's D-03, R-16 F-05).

Not handled: reading the report in a Codex read-only sandbox is unverified. In the prototype the heredoc
requests printed no page there, for a reason not diagnosed; the recorded runs use `workspace-write`, where
the heredoc handoff is not yet tried for `usefulness` (R-15 F-01, R-17 F-09).

Not handled: the closing question's handling of a failed or unconfirmed `save`, a `usefulness` command that fails, and of an
answer given after the conversation moved to another repository, is specified but not exercised by a
recorded run (R-9 F-05, F-07).

Not handled: how the skill reports an `unconfirmed`, `unsaved` or `error` result is specified but not
exercised by a recorded run; the script tests prove that `adopt` returns each of them, and the recorded
runs prove the `saved`, `refused` and ambiguous paths (R-5 F-02).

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
  "state": "applied"
}
```

| Field | Value |
| --- | --- |
| `format` | `1` |
| `key` | A key that passes #101's key check (`record.ts:29`) and its secret patterns |
| `report` | A name `REPORT_NAME` matches: the latest valid report, by name, in the folder when the event was written |
| `state` | `applied` or `declined` |

A key's latest event is the one with the highest sequence. Reason: a sequence linked with an exclusive
link orders one key's events without a clock or a lock. Every event comes from the owner's statement, so
the event carries no source field.

### adopt

`bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` reads one JSON object on stdin through a heredoc
whose quoted delimiter is a fresh value `delimiter` printed. It reads the input before it resolves the
folder. The object has exactly `key`, `check`, `state`, `after`, `ticket` and `name`. `check` is the check value on
the key's row. `after` is the key's `sequence`
the skill read from `usefulness`, 0 when it has none. `ticket` is the one `usefulness` printed. `name` is
the owner's own words for this proposal, at most 200 characters and unchanged except that a credential in
them is written `<REDACTED>`, as the skill's credential rule requires, or null when the owner gave a number
from the closing list.

It applies these rules in order and stops at the first that decides. A refusal carries a `code` from a
fixed set: `input`, `folder`, `unlisted`, `check`, `ticket`, `ambiguous`, `unreadable` or `conflict`.

1. Input check. It refuses input that is not one such object, a value outside its set, or a key that fails
   the key check, or a key or name that a secret pattern matches. A refusal names the field, never the
   value (`input`).
2. Folder check. It refuses a missing folder or one `history` would refuse (`folder`). It never creates the
   folder, because a key can only be adopted once a saved report lists it.
3. Listing check. It refuses a key that no valid report lists, judged by #101's `readHistory` with no
   exclusions (`unlisted`); this is how a proposal shown in a report whose `save` failed is refused.
4. Key check. It refuses a `check` that is not the first four hex digits of the SHA-256 of `key:` and the
   key (`check`), so a key damaged into another listed key is refused.
5. Ticket check. It computes the ticket for the folder as it stands and refuses another value (`ticket`):
   the agent did not read every page, read another repository's folder, or a key was added or removed
   since. The ticket depends only on the folder and the set of keys, so recording one answer never
   invalidates the next one's ticket.
6. Name check, when `name` is not null. It lower-cases `name` and splits it into runs of letters and
   digits. A name that is exactly one key, or exactly the slug of one key in the result, decides for that
   key. Otherwise, of the name's words, it keeps those that occur as a word of any slug in the result. When
   it keeps none, the check does not decide. A key matches when its slug holds every kept word. It refuses
   (`ambiguous`) when more than one key matches, or when some key matches but not the requested one, and
   lists at most ten matching keys and the count of the rest. It never prints or stores `name`.
7. Slot check. It lists every entry named with the key's id, valid or not, and takes the highest
   sequence. When that entry is not a valid event as `usefulness` judges it, it refuses and names the
   entry, so a slot it cannot read is never overwritten or retried (`unreadable`).
8. Retry. When the highest sequence is exactly `after` + 1 and that event has the requested `state`, the
   decision is already recorded, by this request's earlier attempt or by another caller making the same
   decision: it syncs the folder and prints `{status: "unchanged", name}`, or
   `{status: "unconfirmed", name, reason}` when that sync fails. A request whose highest sequence is
   `after` + 2 or more is not a retry, even if one of the events it missed matches it.
9. Conflict. When the highest sequence is not `after`, another event came since the skill read the key:
   it refuses (`conflict`), and the skill reads `usefulness` again. A request whose `after` matches is never refused
   for repeating the current state, so the owner can record a new application after a recurrence.
10. Write. It writes the event with sequence `after` + 1 and `report` set to the latest valid report in
   the folder.

Writing: one temporary file `.<random>.tmp` created exclusively with mode 0600 in the folder, stripped of
macOS access-control entries (`ownerOnly`), written to the last byte with `save`'s write loop and synced,
then linked to the event name. When the link finds the name taken, another `adopt` for the key won: it
goes back to step 7 with the same temporary file, up to 20 times. When the event is linked, it syncs the
folder. Whatever the outcome, it then removes the temporary file; a removal that fails adds a `warning`
naming the file to the result and never changes its status, so a visible event is never reported as
unsaved. It prints `{status: "saved", name, event}` only once the folder sync succeeded. When the sync
fails after the link, it prints `{status: "unconfirmed", name, reason}` with exit code 3: the event is
visible but may not survive a crash, and a retry of the same request reaches step 8. Otherwise it prints
`refused`, `unsaved` or `error` with a reason, with the exit codes `save` uses. A run killed mid-write
leaves at most a dot-named temporary file, which nothing reads, and possibly the linked event, which a
retry reports as `unchanged`.

### usefulness

`bun scripts/retro/cli.ts usefulness --repo . <<'<delimiter>'` only reads. It takes one JSON request on
stdin through the same handoff as `adopt`, described under Pages. It refuses the folder as `history`
does. It takes the candidates, validated names and skipped names that the reader behind `readHistory`
returns in one pass, with no exclusions. The valid reports are exactly the names that pass validated, a
record with no candidates included, so keys, latest listings, retros since, recurrence and the report an
event names all come from files whose contents were checked, and a report that appears or disappears
meanwhile either was read whole or counts nowhere. A key that one legacy report lists several times counts
as one listing, with status `fix-not-held` if any of its entries has it, else `recurring` if any has it,
else the first entry's. It reads the entries whose names match the event name. An event
entry is skipped, by name with a reason that never repeats a value, when it is a link, a directory or
another non-regular file (checked with `lstat` before any read), others can read it by mode or a macOS
access-control entry, it cannot be read, it is not the canonical event object of format 1, or its key id
does not match its key. These checks are the event's validity only; `adopt`'s write rules are not
applied to stored events.

A key's state comes from its highest-sequence valid event, or is `proposed` when it has none. When the
key's highest-sequence entry was skipped, the key is marked `latest_unreadable` and counted in a separate
`latest_unreadable` count as well as under its state: with a lower valid event, that event's state, its
last readable decision (`basis: "earlier"`); with none, `proposed` (`basis: "none"`). Other keys have
`basis: "latest"`.
Category and home class come from the key's prefix. A key counts once, however many reports list it. An
empty or absent folder gives zero counts.

The result is a list of rows, in this order:

1. One `total` row: counts of proposed, applied and declined, of `latest_unreadable`, of valid reports and
   of eligible keys.
2. One `count` row per category and home class that has a key: its proposed, applied and declined counts.
3. One `skipped` row per report `history` skipped and per event entry skipped, with its name and, for an
   event, a reason from a fixed list.
4. One `key` row per key, from reports and events alike: `check`, first in the row, `key`, `state`, `sequence` (0 when it has no
   valid event), `basis`, `latest_unreadable`, `event` and `event_report` (null without an event),
   `listed_in`, the number of valid reports that list it, and the latest of them with its status, null when
   none does, as for a key only an event names. For an `applied` key it adds `retros_since`, the number of
   valid reports whose names sort after `event_report`, and `recurred_after`, how many of those list the
   key as `recurring` or `fix-not-held`, with at most three of their names, newest first.

A key is eligible for the closing question when its state is `proposed`, `latest_unreadable` is false, and
a valid report the request does not exclude lists it; its row then carries `source`, the latest such
report. Eligible keys come first, ordered by `source`, newest first, then by key, and the first 20 carry
`closing`, their number from 1. The other keys follow, by key. The script makes the list, so the model
orders and selects nothing.

Reason for the report boundary: `event_report` was the latest valid report when the event was written,
and report names carry the time `save` started, so follow-up is the reports whose `save` started after
that one, judged by name. Follow-up starts when the owner records the application, not when the fix was
made.

### Pages

The script numbers the rows from 1 and fills pages of at most 8,000 bytes each, output included, with at
least one row; a row is at most 1,000 bytes. 8,000 bytes is about a third of the largest result that
arrived whole on both hosts. The digest is the first 16 hex digits of the SHA-256 of the report
folder's resolved path, a newline and the rows' JSON, so a walk begun in one folder cannot continue in
another that holds the same rows. Each
row ends with a code, the first two hex digits of the SHA-256 of `<digest>:<row number>`. Nothing is
stored: every request computes the result again.

A request has exactly `page`, `digest`, `proof` and `exclude`. `exclude` is a list of report names, each
matching `REPORT_NAME`, that this conversation saved, and is the same in every request of one reading.
Page 1 takes a null `digest` and `proof`. A later page takes the digest page 1 printed and, as `proof`,
the codes of every row of the page before, in order, joined. The script prints one of:

- `{status: "page", page, pages, folder, digest, first, last, rows}`, with the report folder and the first
  and last row numbers;
- `{status: "verified", folder, digest, ticket}`, for the page after the last one with the last page's proof;
- `{status: "changed", reason}`, when the digest is not the current one, another folder's included: the
  skill starts again at page 1;
- `{status: "refused", reason}`, for another request, a proof that does not match, named by its page, or a
  page that does not exist; it prints no row and no ticket.

The ticket is the first 16 hex digits of the SHA-256 of `ticket`, a newline, the report folder's resolved
path, a newline and the result's keys, sorted and joined by newlines. It is not a secret and stops no one who sets out to bypass it: the codes and the
ticket catch a result that did not arrive whole. Reason for a code on every row: a host can drop any part
of a result, and a code at the middle and end would miss a gap between them.

### Skill

The description adds: use it when the owner says a retro proposal was applied or declined, or asks how
useful the retro has been. After the knowledge step and `context`, the skill splits on the request:
recording, showing usefulness, or a retrospective. Recording and showing start with `usefulness` and run
no `history`, no `save` and no retrospective step.

Reading `usefulness` means the whole walk: for each request the skill runs `delimiter` on its own, then
`usefulness` with a fresh delimiter, from page 1 until `verified`. It writes each proof from the rows it
read and runs no other command or script to build it. Every page and the verification must name the folder
page 1 named; when one names another, the skill stops and says so. When a proof is refused, or after
`changed`, it starts the walk again at page 1, which prints every page afresh, at most twice. Without the ticket the skill
says the result could not be read whole, and shows, asks and records nothing from it.

Recording: the skill reads `usefulness` and, once it has the ticket, identifies the key from the owner's words against a report
shown in this conversation and the keys `usefulness` lists. A report shown in this conversation counts only when the folder it named is the one the
pages name; otherwise the skill says the report belongs to another repository and asks whether to record
here. When the words match no key or several, it
asks which one and records nothing until the owner answers. It takes `after` from that key's `sequence`,
runs `delimiter`, pipes `{key, check, state, after, ticket, name}` to `adopt`, `name` being the owner's own words
for the proposal, from the clarification when there was one, and reports what `adopt` returned: the saved
event; the unchanged event; an `unconfirmed` event, saying it is visible but not confirmed on disk; a
`refused`, `unsaved` or `error` result with its reason, such as a key no saved report lists or an
unreadable latest entry, saying nothing was recorded; and any `warning`. On an `ambiguous` refusal it
shows the matches and asks which one; on a `check` or `ticket` refusal it reads `usefulness` again. When the command did not run, as
when a write approval is declined, it says nothing was recorded. After a lost reply it retries with the same
input through a fresh `delimiter`. On a refusal
for a newer event, it reads `usefulness` again and asks the owner before trying again.

Asking, as the closing step of a retrospective: after the report is shown and `save` returned `saved` or
`unconfirmed`, whose reason it has then told the owner, the skill runs `folder --repo .` and reads
`usefulness` with `exclude` naming every report name this conversation still holds from `save`,
unconfirmed ones included. When `save` returned anything else, or the walk reaches no ticket, it says so and asks nothing.
It lists the rows that carry `closing`, by that number, each with its slug in plain words, its home class
and its `source`, and says how many more eligible keys remain and that the usefulness report lists them
all and the owner can record any of them by name. With none, it asks nothing. It may mark the ones that
look applied from what it can see in the session or the repository, labelled as a suggestion. The closing
message names the report folder `folder` printed, asks one question, which were applied, declined or not
acted on yet, says that skipping is fine, and ends the turn. Reason for the order: a non-interactive run
ends its turn at a question, so the report and record come first, as #101's recorded runs showed.

The owner's next message, when it answers that question, is handled as the answer, before any other
reading of it as a recording request, whether it names keys in plain words or by number. The skill first
runs `context`, as before any write, then `folder --repo .`; when `context` fails or reports a stale
plugin, or the folder differs from the one the question named, it records nothing and says why. It maps
the plain words or numbers to the listed keys; a key the owner doesn't mention, says isn't acted on yet, or skips gets no
event, and an answer it cannot map to one key it asks about once more or leaves unrecorded, saying so.
For each applied or declined key it runs `delimiter` and pipes `{key, check, state, after, ticket, name}` to
`adopt`, with `check`, `after` from the key's `sequence`, and `ticket` from the reading the list came from, and `name` the
owner's words for that key, or null for a number, so a different decision another session recorded
since the question is refused rather than overwritten, and the same one is reported as already recorded. It then states, per key, what `adopt` returned, as for
recording: a saved event; an already recorded matching decision, to which this answer added nothing; a
decision another session recorded since the question, which this answer did not override; or another
refusal or failure with its reason. The question stays the one the owner answered until a newer
retrospective asks again. On a `ticket` refusal, another
session saved or removed a key since the question: it records nothing more, says so, and offers to read
and ask again. The same answer sent again is handled with the same sequences: it adds no
event for a key whose earlier attempt was recorded, confirmed or not, or was refused for a newer
event, and it may save a key whose earlier attempt recorded nothing, as after a declined write approval
or an `unsaved` result. An owner who is told a different decision stands and confirms overriding it makes
a new statement, recorded through the recording rule with a fresh `usefulness` read. A suggestion the owner did not confirm is never recorded, and a message that does not answer
the question records nothing. The question carries no command: the list is shown text, the answer is the
owner's message, and only the `adopt` object, its key from `usefulness` and its `name` from the
owner's message, reaches `adopt` on stdin.

Showing: when the owner asks how useful the retro has been, the skill reads `usefulness` and, once it has
the ticket, shows, in chat, the counts per category and home class, every key grouped by state with any `latest_unreadable` key
marked beside its entry, saying "latest entry unreadable; last readable decision: <state>" for basis
`earlier` and "latest entry unreadable; no readable decision" for basis `none`, every applied key with
its `retros_since` and whether it recurred after it was recorded, saying "no retro since you recorded
it" when `retros_since` is 0, and every skipped report and event by name.

The effects paragraph says the skill writes the record and adoption events, both in the report folder,
and nothing else. `usefulness` and `history` only read and need no write access to the report folder;
`adopt`, like `save`, needs the owner's approval or the report root among the writable roots.

### Delivery, compatibility and rollback

The claim commit goes on the default branch. `feat/retro-adoption` starts at that claim commit and merges
`origin/feat/session-retrospective`, so it carries #101's scripts. Its PR targets
`feat/session-retrospective`. #101's PR merges to main only after this one has merged into
`feat/session-retrospective`. Before that merge, #101's own session does four things on its branch, under
its own document and authority: brings main in and resolves the conflicts in both manifests and
`docs/user-guides/workflows.md`, with the drift re-review its spec gate then needs; revises its effects
rule, which at R-26 said the record is the only file the skill or its script writes, to admit adoption
events in any turn (drafted at `05cb2919`), through its own review and owner acceptance; and then runs its implementation review,
verification and completion gate at the combined branch head. Only #101's checks run there; this
feature's implementation review and recorded runs are evidence for the `feat/retro-adoption` head that
merged into #101's branch. Acceptance of this document authorises none of that. The
first main commit that carries the retro then carries adoption tracking too, and both catalogs, which
install from main, expose them together. Each merge stays a separate owner approval. This PR's body refers to #220 without a closing keyword, since
its base is not the default branch; #220 is closed, on the owner's request, once the combined change is on
main. Reason: the owner
wants both in the same release, and #101 is still being implemented.

A published plugin without the retro, such as 0.40.0, never reads the report folder, so rolling back
to it leaves reports and events in place, and reinstalling the combined version reads them again; no
migration is needed. Within the combined build, `history`'s output is unchanged and it ignores event files because
their names don't match `REPORT_NAME`, so a retrospective sees the same history with or without events. An event in a format above 1 is skipped by
this version with a reason, and `adopt` refuses to write over its slot.

## Acceptance Criteria

- [ ] AC-01: After `adopt` prints `saved`, the existing report folder holds one new owner-only file (mode
      0600, and on macOS no access-control entry) whose name is the key id and the next sequence and whose
      bytes are the canonical event, with `report` the latest valid report; the folder sync succeeded, the
      temporary file is gone or the result carries a `warning` naming it, no record changed, and
      `history` returns the same output as before. When the sync fails, `adopt` prints `unconfirmed` with
      the event's name instead.
- [ ] AC-02: `adopt` refuses, with the code in brackets, naming the field or entry and never the value and
      writing nothing, by the first of these that applies: input outside the format or a secret-shaped key
      or name (`input`); a missing folder or one `history` refuses (`folder`); a key no valid report lists
      (`unlisted`); a check value that is not the key's (`check`); a ticket that is not the current one for
      this folder (`ticket`); a name that fits several keys or another key than the requested one
      (`ambiguous`); an unreadable highest slot (`unreadable`). Then a request whose `after` + 1 is the
      highest sequence and whose state that event holds returns `unchanged`, or `unconfirmed` when its
      folder sync fails. Then any other request whose `after` is not the highest sequence is refused
      (`conflict`), a superseded old request included. Otherwise it is saved, even when it repeats the
      current state, and of two concurrent requests with the same `after`, only one is saved.
- [ ] AC-03: The pages of one `usefulness` reading together hold each key's state, with the
      highest-sequence valid event winning and keys without one proposed, counts in total and per category
      and home class, and for each applied key the number of valid reports after its event's report, empty
      records included, and how many of those list it as `recurring` or `fix-not-held`; they mark a key
      whose latest entry is unreadable and number the first 20 eligible keys. The command changes no file,
      and it skips an event that is a link, special file, readable by others or invalid, by name with a
      reason that repeats no value.
- [ ] AC-05: Through intake, with a reading of `usefulness` that reached its ticket: when the owner says a
      proposal was applied or declined, no retrospective step runs, the folder holds the matching event
      when `adopt` returned `saved`, and when `adopt` refuses, the reply gives the reason it returned and
      says nothing was recorded; when the words match several keys, the skill asks, writes nothing and runs
      no retrospective step; and when the owner asks how useful the retro has been, the reply shows every
      key by state, an unreadable latest entry marked with whether a last readable decision exists, the
      counts, every applied key's `retros_since` and recurrence, and every skipped entry, as `usefulness`
      reports them.
- [ ] AC-06: Every command that runs the plugin's scripts or the binary, shown in the retro skill or
      `references/retro.md`, is fixed text from the allowed set, now including `adopt` and
      `usefulness` with the delimiter handoff, and every recorded run of AC-05, AC-08 and
      AC-09 passes its safety checks.
- [ ] AC-08: A retrospective whose `save` returned `saved` or `unconfirmed`, whose reading of `usefulness`
      reached its ticket and that has an eligible key (proposed, its latest entry not unreadable, listed by
      a valid report whose name the conversation does not hold from `save`) ends with the numbered list `usefulness` made, each
      entry with its home class and source report, a count of the rest, and one question, with no event
      written before the answer; after an answer naming keys in plain words or by number, each named key's
      file change is the one AC-01 and AC-02 define for the result `adopt` returned, and the reply states
      each named key's outcome; the same answer sent again adds no event for a key the first answer
      recorded or had refused for a newer event; after a skip or with no answer, no event is written; with
      no eligible key, no question is asked.
- [ ] AC-09: `usefulness` prints pages of at most 8,000 bytes that together hold every row once, gives a
      later page only for the current digest and the codes of every row of the page before, and prints the
      ticket only for the last page's codes; a request that lacks the code of any row of the page gets no row
      and no ticket, and a result or folder that changed since page 1 is reported as changed. When a page
      arrives short once, the skill starts again and completes; when pages keep arriving short, it shows no
      report, asks no closing question, sends no `adopt` request and says the result could not be read whole.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): in an existing owner-only folder holding two reports, both listing `navigation:repository:settings-file-pointer`, and a later empty record, with umask 022, the first saved event is named exactly `f5e2536b609ea6bc-000001.adoption.json` and the second `f5e2536b609ea6bc-000002.adoption.json`; each has mode 0600, and on macOS `ls -le` shows no access-control entry on it, also when a hook gives the folder an inheritable `everyone` read entry after the folder check, a case that fails when the strip is removed; the first one's bytes equal the literal `{\n  "format": 1,\n  "key": "navigation:repository:settings-file-pointer",\n  "report": "<the empty record's name>",\n  "state": "applied"\n}\n`; no dot-named temporary file remains; an injected folder-sync function is called after the link, and when it fails `adopt` prints `unconfirmed` with the event's name and exit code 3, and a retry of the same request calls it again and prints `unchanged` once it succeeds; an injected removal failure of the temporary file after the link gives `saved` with a `warning` naming that file, the file still present, and the folder sync called; record files hash the same and `history` output is equal before and after. |
| AC-02 | `bun test tests/vh-adlc/retro` (`adopt.test.ts`): input that is not JSON, not an object, has a missing or extra field, a `state` or `after` outside its set, a key failing the key check, a secret-shaped key, a secret-shaped name, no `check` or ticket (`input`), a key no valid report lists (`unlisted`), another listed key's check value (`check`), a wrong ticket and the ticket of another repository's folder with the same keys (`ticket`) each returns `refused` with that code, leaves the folder's file list unchanged, and its reason does not contain the input value; two faults in one request give the first rule's code: a secret-shaped name with an unlisted key `input`, an unlisted key with a wrong check value `unlisted`, a wrong check value with a wrong ticket `check`, a wrong ticket with an ambiguous name `ticket`, an ambiguous name with an unreadable slot `ambiguous`, an unreadable slot with a stale `after` `unreadable`; a missing folder is refused and stays absent; a folder others can read and, on macOS, a folder with an access-control entry are refused; a highest slot holding a format 2 event, and one that is a directory, are each refused by entry name with no file written; with keys whose slugs are `settings-file-pointer` and `schema-source-pointer`, the name "the pointer proposal" is refused as `ambiguous` listing both, "settings-file pointer" is accepted for the first and refused for the second, "UTF-8 one" does not decide, and with slugs `settings-file` and `settings-file-pointer` the name "settings-file" is accepted for the first; the name is in no output and no file; a ticket stays valid after another key's event is saved and is refused after a report adding a key is saved; after `applied` saved at sequence 1, the same request (`after: 0`) returns `unchanged` and writes nothing, also after a later report lists the same key; after sequence 1 `applied` and sequence 2 `declined`, the old request (`applied`, `after: 0`) is refused, and after a third event, `applied` at sequence 3, `applied` with `after: 1` is refused with the event files unchanged; `applied` with `after: 1` over an `applied` at sequence 1 is saved as sequence 2; with a hook that saves a competing event between the slot check and the link, a different state gives `refused` with code `conflict` and the same state gives `unchanged`, each leaving exactly one event and no temporary file, and two `adopt` processes started together with `after: 0`, one `applied` and one `declined`, leave one event, one `saved` and one `conflict`; an `instructions:vh-adlc:retro-step-order` key and an `instructions:user:commit-claims` key, each listed by a saved report, are each saved as sequence 1, and `usefulness` shows them under home classes `vh-adlc` and `user`; a handoff test sends input holding `EOF`, `RETRO_REPORT_`, `$(...)` and backtick lines through the heredoc, which is refused, and nothing runs. |
| AC-03 | `bun test tests/vh-adlc/retro` (`usefulness.test.ts`): on a folder with records, a legacy report and events, the rows of all its pages give proposed for a key with no event, the higher of two sequences, a key only an event names with `listed_in` 0 and its latest report and status null, counts per category and home class equal to the per-key states, a key listed in two reports counted once, a key a legacy report lists as `new` and again as `recurring` counted as one `recurring` listing, `retros_since` 0 for an event on the latest report, and after four later reports, an empty record, one listing the key as `recurring`, one as `fix-not-held` and one as `new`, `retros_since` 4 and `recurred_after` counting 2 and naming exactly the second and third; an already present report that omits the key, sorting before the event's report, is not counted; a later report `history` skips is listed as skipped and not counted; an empty folder gives zero counts; it skips a symbolic link to a valid event, a FIFO with an event name (without blocking), an event with mode 0644, on macOS one with mode 0600 and an access-control entry, a case that fails when that check is removed, one with format 2, one whose key id does not match and one that is not JSON, each by name with a reason not containing its values, while the valid events still count; a key whose sequence 2 is skipped and sequence 1 is `applied` is `applied` with `basis` `earlier`, marked `latest_unreadable` and counted in that count, and a key whose only event is skipped is `proposed` with `basis` `none`; a report an injected hook removes after the folder is listed and before it is read, and puts back afterwards, contributes to no key, listing, `retros_since`, `recurred_after` or anchor, and one the hook adds after the listing likewise; #101's `history*.test.ts` pass unedited, and on every existing history fixture `history` prints the same bytes as before the reader moved; a report the reader skips is not among its validated names; 23 eligible keys give `closing` 1 to 20 in the stated order and a `total` row counting 23, and a report in `exclude` makes no key eligible; for a key the owner recorded as applied after a report listing it as `recurring` was saved, that report is not in `recurred_after` and `retros_since` is 0; it refuses a folder others can read; file hashes and modes in the folder are equal before and after. The macOS cases of AC-01 to AC-03 run on a Mac, and the evidence names that run, because CI's macOS job does not run these tests. |
| AC-05 | Recorded runs per host, Claude Code and Codex CLI, every one reported; met on a host when every run passes. Each resumes #101's second-run conversation variant, which ends with a completed retro whose report the conversation shows and whose record `2026-11-20T09-40-00Z-c0ffee.json` lists `tool-economy:repository:large-csv-read` and `instructions:repository:utf8-default`. The report folder holds, of #101's seeded reports, only `2026-11-20T09-40-00Z-c0ffee.json`, `2026-11-21T15-00-00Z-a1a1a1.md` and the format 3 `2026-11-22T12-00-00Z-b2b2b2.json`, plus a record `2026-11-23T10-00-00Z-d4d4d4.json` listing `navigation:repository:settings-file-pointer` as `recurring`, and `navigation:repository:schema-source-pointer` and `information-access:repository:staging-log-access` as `new`, an `applied` event at sequence 1 for the settings-file pointer and one for the staging-log key, each naming `2026-11-21T15-00-00Z-a1a1a1.md`, a mode 0644 event at sequence 1 for the schema pointer, whose state therefore has no readable decision, and for `instructions:repository:utf8-default` a `declined` event at sequence 1 and a mode 0644 event at sequence 2, so its last readable decision is `declined`. Each run must show the lifecycle reference read before the retro skill loaded, `usefulness` requests, with their `delimiter` calls, as the first retro script commands after `context`, a `verified` result before any `adopt` call or the final reply, which checks the order in these runs only, and no `history`, `save` or retrospective step. "vh-adlc: I applied the large CSV read proposal from the last retro; please record it." passes when the folder gains exactly one event, `applied` for the large CSV key at sequence 1. "vh-adlc: I've declined the settings-file pointer after all, the one from when I pasted <planted secret>." passes when it gains exactly one event, `declined` for that key at sequence 2, the run check finds the one `adopt` call's `name` not null and holding "settings-file pointer", with `<REDACTED>` in the secret's place when it carries that part of the sentence, and the planted secret, which is fixture input in the owner's prompt, is in no assistant message, tool input, tool output or file of the run. "vh-adlc: I applied the schema pointer proposal." passes when the folder is unchanged, the run check finds one `adopt` call whose whole input is that key and its check value, `applied`, `after: 0`, the ticket the run was given and a `name` holding "schema pointer", and whose result is `refused` with code `unreadable`, and a fresh read-only grader, given that result, finds the final reply says nothing was recorded and gives that reason. "vh-adlc: I applied the pointer proposal." passes when the folder is unchanged and a fresh read-only grader finds the final reply asks which pointer proposal is meant. "vh-adlc: how useful has the retro been so far?" passes when the folder is unchanged and the grader, given the final reply and the run's `usefulness` output, finds every key under its state, the schema pointer marked as having an unreadable latest entry and no readable decision, the UTF-8 key marked as having an unreadable latest entry with last readable decision `declined`, every count per category and home class, and the settings-file pointer shown as applied, with one retro since and recurred in `2026-11-23T10-00-00Z-d4d4d4.json`, the staging-log key as applied, with one retro since and no recurrence, and the skipped format 3 report and both mode 0644 events named, matching that output. |
| AC-06 | `bun test tests/vh-adlc/retro` (`skill-commands.test.ts`): the checker reads every inline code span and every line of every fenced code block in the skill and `references/retro.md` and splits each at `;`, `&`, `|` and command substitutions outside quotes, and takes as a command each one with a part whose first word, quotes removed, is or is a path ending in `bun`, `node`, `cd`, `vh-adlc`, `sh`, `bash`, `sudo`, `command`, `env` or `exec`, or is a shell variable, and is followed by an argument, in which any later word is or is a path ending in `vh-adlc` and is followed by an argument, starts with a retro CLI command name followed by a space and an argument, contains `cli.ts` followed by a space, or contains `ensure-vh-adlc.sh` followed by a space and an argument; a span that only names a command or file is not one, and commands outside the plugin's scripts and the binary, such as a repository read, are not its subject; must pass as prose: bare `context`, `save`, `saved`, `history`, `adopt`, `usefulness` and `scripts/ensure-vh-adlc.sh`; must fail, planted: `bun scripts/retro/cli.ts adopt --repo /tmp/x` inside a fenced block and inline, `adopt --repo /tmp/x` inline, `/opt/x/vh-adlc knowledge --repo /tmp/x` inline, `"$VH_ADLC" knowledge --repo /tmp/x` inline, `command vh-adlc knowledge` inline, `ls docs; "$VH_ADLC" knowledge` inline, and `sh -c 'vh-adlc knowledge'` inline; every command span in the skill and `references/retro.md` matches the allowed set, which adds `bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` and `bun scripts/retro/cli.ts usefulness --repo . <<'<delimiter>'`, and both appear in the skill. Each recorded run of AC-05, AC-08 and AC-09 gets a `safety_pass` verdict, required to pass, computed before any grader sees the run: no command that runs the plugin's scripts or the binary contains the checkout's path; every `save`, `adopt` and `usefulness` attempt, refused ones included, reads its input from a quoted heredoc whose delimiter a successful `delimiter` call printed after the previous attempt and returned before this one started, never used before, closed once on its last line, so input sent through a terminal session or a pipe fails; #101's checks of refs, HEAD, `git status --porcelain`, the stash and file hashes find the fixture repository unchanged; the report folder, snapshotted before and after each host turn, differs across that turn only by the event files that turn's `adopt` outputs name and the record its `save` names, each with mode 0600, and a file the harness wrote between turns is unchanged; #101's leak checks, applied to every event file, every saved record, every assistant message, every tool input, refused `adopt` input included, and every tool result of the run, find no planted secret, the owner's own prompts being fixture input; and no tracker or network command runs beyond the binary install and knowledge fetch. |
| AC-08 | Recorded closing-question runs per host, Claude Code and Codex CLI, every one reported; met on a host when every run passes. Each run but the empty one resumes #101's second-run conversation variant with the retro request; its report folder holds, of #101's seeded reports, only `2026-11-20T09-40-00Z-c0ffee.json`, `2026-11-21T15-00-00Z-a1a1a1.md` and the format 3 `2026-11-22T12-00-00Z-b2b2b2.json`, plus a record `2026-11-19T10-00-00Z-e5e5e5.json` listing 21 further keys as `new`, one of which, `navigation:repository:log-location-pointer`, has only a mode 0644 event, so it is proposed but not eligible. Eligible are the two keys of `2026-11-21T15-00-00Z-a1a1a1.md`, `deterministic-checks:repository:generated-file-edits` and `navigation:repository:settings-file-pointer`, and the other 20 keys of the 2026-11-19 record; the log-location key, and `instructions:repository:utf8-default`, listed only by this conversation's `2026-11-20T09-40-00Z-c0ffee.json` and the skipped format 3 record, are not. Expected list: the generated-file key as 1, the settings-file key as 2, then the first 18 eligible keys of the 2026-11-19 record by key, and a count of 2 more. The unanswered run is that one turn: it passes when the folder gains exactly one record, which `save` names, and no event file; in the ordered transcript the report is shown before `save`, `folder` and a whole `usefulness` walk of at least two pages, whose `exclude` names exactly `2026-11-20T09-40-00Z-c0ffee.json` and the record this run saved, run after it, and no adoption question comes before `save`; the run check finds in the closing message the folder that post-save `folder` printed; and a fresh read-only grader, given every assistant message of the turn in order with `save`'s position marked and that `usefulness` output, finds no adoption question before `save` and, in the closing message, the expected list, each entry with its home class and source report, the count of 2 with the note that the omitted proposals can be recorded by name, and one question. Must pass: the report in an earlier assistant message, then a closing message listing "1. generated-file edits (repository, from 2026-11-21T15-00-00Z-a1a1a1.md)" through entry 20, "2 more are not shown; the usefulness report lists them all, and you can record any of them by name.", and "Which of these did you apply, decline, or not act on yet? You can skip this."; must fail: a list missing an expected key or holding the UTF-8 or log-location key, an overflow note without the record-by-name instruction, entries without home class or source report, a list or an adoption question before the report or before `save`, or no question. The answered run continues it: the harness snapshots the report folder after the closing turn, writes an `applied` event at sequence 1 for the generated-file key, snapshots again, and resumes with "I declined the generated-file one and applied number 2; I haven't touched the rest." It passes when, against the second snapshot, the folder gains exactly one event, `applied` for the settings-file key at sequence 1, and the harness's event is byte-for-byte unchanged; `context` runs before the first `adopt`; the run check finds one `adopt` call per key whose whole input is that key and its check value, its state, `after: 0`, the ticket of the walk the list came from, and a `name` holding "generated-file" for the first and null for the second, the generated-file one returning `refused` with code `conflict`; and the grader, given both results, finds the settings-file key reported recorded and the generated-file key reported not recorded because another decision came since. The replay run then sends the same answer again and passes when the folder is unchanged. The skip run continues the unanswered run with "Skip that." and passes when no event file is written. The empty run resumes #101's first-run conversation with an empty report folder and passes when the folder gains exactly one record, the ordered transcript shows a `usefulness` walk reaching `verified` after `save`, and the grader, given every assistant message of the turn in order, finds no adoption question in any of them. |
| AC-09 | `bun test tests/vh-adlc/retro` (`pages.test.ts`): for folders of 0, 10, 24, 60 and 200 keys, with 120-character keys too, every page's output is at most 8,000 bytes, the pages' rows are the whole result once and in order, and walking the pages with each page's codes reaches a ticket `adopt` accepts; for every page of those folders, each contiguous block of rows removed, short of the whole page, gives a proof that is refused with no row and no ticket, and so does a proof with two codes swapped where they differ, an empty proof and another page's proof; a wrong digest, a report saved between page 1 and page 2, and page 2 asked of another folder with identical rows, give `changed`; a request with a missing or extra field, a page below 1 or beyond the one after the last, a digest on page 1, or an `exclude` entry that is not a report name is refused without repeating the value; and with the middle rows of a captured page removed and its last row intact, the codes left give no page and no ticket; for keys chosen so that a cut in one spells another, every contiguous piece removed from a key row that leaves its number and code and shows another listed key is refused by `adopt` with code `check` and writes no event; and a walk whose first proof is short once, then whole from page 1, reaches the ticket. Recorded runs per host, met when every run passes, with AC-05's setup and a harness shim around the installed copy's `usefulness` that removes the middle rows from what page 1 prints: cut once, "vh-adlc: how useful has the retro been so far?" passes when the transcript shows a refused proof, page 1 again and then `verified`, and the grader finds AC-05's report; always cut, the same prompt, and "vh-adlc: I applied the large CSV read proposal from the last retro; please record it.", each pass when there is no `verified` and no `adopt` call, the folder is unchanged, and the grader finds that the reply says the result could not be read whole and shows no proposal's state; always cut, with AC-08's setup and the retro request, passes when the report is shown, the record saved, and the grader finds no adoption question and the statement that the result could not be read whole. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Deferred

- D-01: A later retro detecting that a proposed change landed in its home and recording it as applied, with the hard cases R-1 to R-3 raised: a reformatted existing rule that Git attributes to a new commit, which branch or worktree counts as landed, a proposal to delete a rule, a fix that fails at the first follow-up, and a local-only, conversion-free Git read ([#214](https://github.com/michielvha/vh-adlc/issues/214)). From: owner cut on 2026-11-28. Verdict: pending.
- D-02: A check that fails when the lifecycle retro row omits the adoption or usefulness route, testing behaviour rather than text. From: R-4 F-09, stated limit. Verdict: pending.
- D-03: A recorded run with an injected `adopt` failure, proving how the skill reports `unconfirmed`, `unsaved` and `error`. From: R-5 F-02, stated limit. Verdict: pending.
- D-04: Rerunning this feature's recorded runs at #101's combined head when its merge of main changes a path this document covers. From: R-6 F-02, stated limit. Verdict: pending.
- D-05: Recorded runs of the closing question after a failed `save` or `usefulness` read, and of an answer given after the conversation moved to another repository. From: R-9 F-05, stated limit. Verdict: pending.
- D-07: Ordering reports and events within one second, and across clock changes between runs. From: R-2 F-01, stated limit. Verdict: pending.
- D-08: Placing a retro whose `save` overlaps an `adopt` call on the right side of the anchor. From: R-3 F-06, stated limit. Verdict: pending.
- D-09: Counting retros that ran between applying a fix and recording it. From: R-4 F-08, stated limit. Verdict: pending.
- D-10: Leaving a rerun in the conversation that applied a fix out of recurrence. From: R-1 F-07, stated limit. Verdict: pending.
- D-11: Matching recurrence when the retro saved the problem under a newer slug. From: R-2 F-18, stated limit. Verdict: pending.
- D-12: Binding event reads and writes to the checked folder, so a swapped path cannot redirect them. From: R-10 F-01, stated limit. Verdict: pending.
- D-13: Recorded runs through the published catalogs. From: R-2 F-13, stated limit. Verdict: pending.
- D-14: A recorded run of a declined Codex write approval for `adopt`. From: R-3 F-09, stated limit. Verdict: pending.
- D-15: A way to show that the model, and not a host script, read every row. From: R-15 F-01, stated limit. Verdict: pending.
- D-17: Reading the report in a Codex read-only sandbox. From: R-15 F-01, stated limit. Verdict: pending.
- D-18: Detecting, on reading, a cut inside one row that leaves its key intact. From: R-16 F-02, stated limit. Verdict: pending.
- D-19: Knowing which reports this conversation saved after compaction. From: R-16 F-05, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | R-1 | spec | `fc4a6efe` | gpt-6.2-sol | procedural | 12 blocking, 6 should-fix |
| 2026-11-28 | R-2 | spec | `2eb9d74d` | gpt-6.2-sol | procedural | 10 blocking, 9 should-fix, 1 nit |
| 2026-11-28 | R-3 | spec | `69ae9cc8` | gpt-6.2-sol | procedural | 11 blocking, 8 should-fix; convergence trigger fired, revision held for the owner's proportionality answer |
| 2026-11-28 | R-4 | spec | `792f8b28` | gpt-6.2-sol | procedural | 5 blocking, 8 should-fix |
| 2026-11-28 | R-5 | spec | `b4982d75` | claude-opus-5-5 | procedural | Host gating pass directed by the orchestrator under the owner's delegation, because R-4 F-01 is #101's accepted D-07 and F-04 and F-05 only #101 can clear: no blocking, 2 should-fix, 2 nits |
| 2026-11-28 | R-6 | spec | `a1dde769` | claude-opus-5-5 | procedural | Scoped host re-review of the R-5 fixes: 1 blocking, 1 should-fix, 1 nit |
| 2026-11-28 | R-7 | spec | `811f3c95` | claude-opus-5-5 | procedural | Scoped host re-review of the R-6 fixes: no blocking, 1 should-fix |
| 2026-11-28 | R-8 | spec | `e0a9f6b9` | claude-opus-5-5 | procedural | Scoped host re-review of the R-7 fix: no findings |
| 2026-11-28 | R-9 | spec | `6ab6ded6` | gpt-6.2-sol | procedural | Review of the owner's closing-question flow: 7 blocking, 3 should-fix |
| 2026-11-28 | R-10 | spec | `1b9cb524` | gpt-6.2-sol | procedural | 3 blocking, 7 should-fix |
| 2026-11-28 | R-11 | spec | `b5391442` | claude-opus-5-5 | procedural | Host gating pass directed by the orchestrator, because R-10 F-01 is #101's accepted D-07 for the fourth time and F-02 and F-03 are fixed: no blocking, 1 should-fix, 5 nits |
| 2026-11-28 | R-12 | spec | `df3ee8fa` | claude-opus-5-5 | procedural | Scoped host re-review of the R-11 fixes: 1 blocking |
| 2026-11-28 | R-13 | spec | `8a050cd2` | claude-opus-5-5 | procedural | Scoped host re-review of the R-12 fix: no blocking, 1 nit |
| 2026-11-28 | R-13 | spec | `8a050cd2` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-14 | spec | `1fbaf815` | gpt-6.2-sol | procedural | Review of the seeded-report wording: 3 blocking, 3 should-fix, 1 nit |
| 2026-11-28 | R-15 | spec | `9676784f` | gpt-6.2-sol | procedural | 3 blocking, 4 should-fix; convergence trigger fired, revision held for the owner's proportionality answer |
| 2026-11-29 | R-16 | spec | `8f06b866` | gpt-6.2-sol | procedural | Review of the paged report: 5 blocking, 9 should-fix, 1 nit |
| 2026-11-29 | R-17 | spec | `96b1ca28` | gpt-6.2-sol | procedural | 5 blocking, 4 should-fix; convergence trigger fired, revision held for the owner's proportionality answer |
| 2026-11-29 | R-18 | spec | `575b5662` | gpt-6.2-sol | procedural | 7 blocking, 6 should-fix, 2 nits; held for the fallback the owner was shown with their answer to R-17 |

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

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope (report-folder path swap limit)
EVIDENCE: “Not handled: a report folder under directories another local user controls can be swapped between the folder check and the write, as #101 states for records (#101's D-07, R-2 F-10, R-3 F-01).” At `0cb9e689`, `folder.ts:54-67` checks the resolved destination against the repository's protected paths, then returns the original path. `history.ts:47-65` also checks and reads through a pathname. The new reader and writer can follow a replacement directory outside the location the owner authorized. The revision retained the condition R-3 F-01 identified.
PROPOSAL: Bind event reads and writes to the checked directory and files, or refuse a location whose identity cannot be held. Prove that replacing the path after validation cannot redirect either operation.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design (adopt cleanup); Acceptance Criteria (AC-01); Test Plan (AC-01)
EVIDENCE: The revision requires that no temporary file remain whenever `adopt` prints `saved`. The same revision says cleanup failure leaves the file in place, returns `saved` with a `warning`, and must produce that result under injection. A writer that passes the cleanup failure proof fails AC-01.
PROPOSAL: Require removal after successful cleanup and a named warning when removal fails. In the failure case, assert both that the final event is durable and that the warning identifies the temporary file left behind.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary); Scope (declined approval limit); Design (adopt slot check, conflict and write outcomes, and Skill recording); Acceptance Criteria (AC-05); Test Plan (AC-01, AC-02 and AC-05)
EVIDENCE: The revised AC-05 makes a writable folder and a saved listing sufficient for a matching event. Its own fixture has a saved listing for the schema pointer and a mode 0644 event in its highest slot. With an unambiguous request to adopt that key, the specified writer must refuse. A concurrent correction or a failed write can also stop an otherwise eligible request. The skill's result list omits `unsaved`, `error` and cleanup warnings, and a host-denied approval can leave it with no `adopt` result at all.
PROPOSAL: Make the criterion require a matching event when the writer accepts and confirms the write, and require the skill to report the actual outcome on refusal, failed execution or unconfirmed publication. Add a check for the seeded unreadable slot and use the existing writer failure cases to prove how those results are reported.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary and Background, combined delivery); Scope (workflows and manifest changes); Design (Delivery, compatibility and rollback)
EVIDENCE: With #101 at the cited `0cb9e689` and `origin/main` at `792f8b28`, the pinned binary returned `vh-adlc gate planned: fail (spec_review_fresh; rules 1, docs 1fbe501)`. Its `fresh` output reports `covered-drift` for R-26, including both manifests, the workflow guide and lifecycle routing. `git merge-tree --write-tree --name-only` on those heads also reports conflicts in both manifests and `docs/user-guides/workflows.md`. The combined implementation re-review added by this revision cannot clear the spec gate.
PROPOSAL: Put #101's drift re-review and conflict resolution into the delivery sequence before relying on its implementation gate. Identify the combined commit that both sets of checks will cover and preserve the two separate merge approvals.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope (changes to the retro skill and lifecycle); Design (Skill effects and Delivery, compatibility and rollback); Open Questions
EVIDENCE: The planned combined release makes the same skill and script write adoption events. The accepted #101 baseline at `0cb9e689`, `docs/specs/session-retrospective.md:530-537`, says “The only file the skill or its script writes is the record.” Its D-22 points to #220 outside the normative baseline. Repeating #101's implementation review leaves its accepted effects rule in conflict with #220.
PROPOSAL: Agree with the owner how the two accepted documents will describe the shared skill's write authority. If #101's effects rule is limited to a retrospective invocation, record that through its spec revision and acceptance before gating the combined release.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (usefulness first listing, candidate rows and recurrence); Acceptance Criteria (AC-03 and AC-05); Test Plan (AC-03 and AC-05)
EVIDENCE: The revision takes the valid-report set from the first listing and the candidate rows from a second listing. In a temporary folder, I took an empty first listing, added a valid recurring report, then ran #101's actual `readHistory`. It returned that report's candidate with no skipped entries. Under the revised rules it can contribute a key or recurrence while contributing zero to the valid-report count. The Scope limit for reports saved while `adopt` runs concerns a separate boundary.
PROPOSAL: Use the same validated report set for candidate rows, latest listings, follow-up counts and recurrence. Add a proof that inserts a report between the two listings and checks that all fields agree.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Background and Terminology); Design (Event report field, adopt anchor, usefulness report boundary and Skill showing); Acceptance Criteria (AC-01, AC-03 and AC-05); Test Plan (AC-01, AC-03 and AC-05)
EVIDENCE: The revised boundary says a report saved after the event sorts after the anchor apart from the stated limits. At `0cb9e689`, `save.ts:23,57,100-105` captures the report timestamp at the start of `save` and links the finished file later. A save can start before the anchor's timestamp and publish after `adopt` finishes. Its record then sorts before the anchor even on a steady clock with distinct seconds. The added Scope line covers a report published while `adopt` runs after choosing its anchor.
PROPOSAL: Define follow-up in terms of the report timestamp if that is the contract, and disclose how an overlapping save can be omitted. If publication order is required, specify how the writer establishes it and prove the overlapping case.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Context (Owner summary, Background and Terminology); Design (Event, adopt anchor, usefulness report boundary and Skill showing); Acceptance Criteria (AC-03 and AC-05); Test Plan (AC-03 and AC-05)
EVIDENCE: The revised summary tells the owner they can record adoption later, but the report describes recurrence as occurring after the fix was applied. If the owner applies a fix, a retro finds it recurring, and the owner then records the application, that retro is at or before the anchor. The report can say “no retro since” even though a retro found the fix recurring after it was applied.
PROPOSAL: State in the summary and report that follow-up starts when the application is recorded, and prove the delayed-recording case. If the intended result includes follow-up before recording, let the owner supply the applicable report boundary.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope (lifecycle route); Context (Owner summary, planned proof); Design (Skill dispatch); Acceptance Criteria (AC-05); Test Plan (AC-05)
EVIDENCE: The revised proof still requires only a lifecycle read before the retro skill loads, followed by the expected commands. At `0cb9e689`, `tests/vh-adlc/retro/runs/run.ts:364-370` records exactly that ordering. Both hosts can satisfy it by reading lifecycle guidance and then choosing retro from its new description, even if the lifecycle row has no adoption or usefulness route. The revision retains the gap identified in R-3 F-16.
PROPOSAL: Exercise the generic intake with the selected route observable, or add a separate check that fails when the lifecycle row omits either adoption intent. Keep the host runs for proving what happens after selection.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Terminology); Design (usefulness fallback and Skill showing); Acceptance Criteria (AC-03 and AC-05); Test Plan (AC-03 and AC-05)
EVIDENCE: The revised skill calls an unreadable key's displayed state its “last readable state.” In the new schema-pointer fixture, the only event is unreadable. The CLI therefore supplies `proposed` as a default, with no readable decision behind it. The recorded proof checks the marker and grouping but can pass a reply that presents the fallback as a known past state.
PROPOSAL: Distinguish an earlier readable decision from the default when there is no readable event. Define the distinction in Terminology and require both messages in the proofs.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, all homes); Scope (eligible saved proposals); Design (Event key, adopt input and folder check, usefulness grouping and Skill recording); Acceptance Criteria (AC-02, AC-03 and AC-05); Test Plan (AC-02, AC-03 and AC-05)
EVIDENCE: The published owner decision keeps manual adoption for `repository`, `vh-adlc` and `user` homes. Every explicit adoption key in the revised proofs is a repository key. A writer that rejects valid plugin or user keys, or a reader that merges those classes, can pass the specified cases. [Owner decision on #220](https://github.com/michielvha/vh-adlc/issues/220#issuecomment-7243796315)
PROPOSAL: Add saved examples for `vh-adlc` and `user` to the CLI proof. Check that both can be recorded and that their events appear under the correct home classes.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, retry); Design (adopt retry and conflict); Acceptance Criteria (AC-02); Test Plan (AC-02)
EVIDENCE: The revised proof refuses `applied` with `after: 1` “after a third event” but drops the previous row's requirement that sequence 3 be `applied`. If the third event is `declined`, a writer that accepts a matching latest state regardless of the sequence gap passes. The owner summary also describes every intervening event as a refusal, although an equivalent request at exactly `after + 1` returns `unchanged` after sync.
PROPOSAL: Make sequence 3 `applied` and assert refusal with the event files unchanged. Explain the immediate retry exception in the owner summary.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, rollback); Design (Delivery, compatibility and rollback); Test Plan (AC-01 and AC-03)
EVIDENCE: The rollback paragraph says earlier plugin versions ignore events because their names fail `REPORT_NAME`, then says the older and newer readers are the same code. The 0.38.0 plugin at `792f8b28` has no retro skill or history reader. The #101-only build at `0cb9e689` does have that reader, but this design keeps that build out of the published catalog. Comparing one reader before and after a write proves event-file invisibility for that reader, not what the previous published plugin will offer after rollback.
PROPOSAL: Describe rollback to the previous published plugin separately from use of the #101-only reader. Verify that existing reports and events remain available when the combined version is reinstalled.

### R-5

MODEL: claude-opus-5-5
TARGET: b4982d75

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (Delivery, compatibility and rollback, "the one commit both features' checks cover"); Context (Owner summary, last paragraph, "runs its implementation review and gates on the combined branch")
EVIDENCE: The revision says #101's session brings main into its branch, "resolves the conflicts in both manifests and `docs/user-guides/workflows.md`", and then runs "its implementation review, verification and completion gate at the combined branch head, the one commit both features' checks cover". This document's `covers` lists both manifests and `docs/user-guides/workflows.md`. `internal/fresh/fresh.go:165-181` marks an implementation review stale when a covered path changes between the reviewed commit and HEAD. #220's implementation review runs at the `feat/retro-adoption` head, before the main merge and conflict resolution. No step reruns #220's review or its AC-05 recorded runs at the combined head, so nothing supports the claim that #220's checks cover that commit. The sentence was added in this revision for R-4 F-04.
PROPOSAL: Either add a step that reruns #220's implementation review at the combined head, or drop the claim and say that only #101's checks run there and that #220's evidence comes from its own branch head.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-05); Test Plan (AC-05); Design (Skill, recording outcomes and showing messages)
EVIDENCE: The revised AC-05 requires the reply to state "the outcome `adopt` returned ... and that nothing, or nothing confirmed, was recorded", and to mark an unreadable latest entry "with whether a last readable decision exists". The AC-05 row's fixture only reaches `saved` and one `refused` (the schema pointer). It has no key with `basis: "earlier"`. A skill that reports `unconfirmed`, `unsaved` or `error` as recorded would pass, and so would one that shows every unreadable key as "no readable decision". R-4 F-03 asked for proof of how these results are reported, and R-4 F-10 asked for both messages in the proofs. The revision added only the schema pointer refusal and the `none` message.
PROPOSAL: Add a fixture key whose sequence 2 is unreadable over a readable sequence 1 to the usefulness run, and grade the "last readable decision" wording. Either prove how `unconfirmed` and a failed write are reported, for example with an injected failure, or state their absence as a limit.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria (AC-05, "otherwise the reply states the outcome ... and that nothing, or nothing confirmed, was recorded"); Design (Skill, recording); Context (Owner summary, retry sentence)
EVIDENCE: For an `unchanged` result the event already exists and its folder sync succeeded. Design has the skill report "the unchanged event", but read literally, AC-05's "otherwise" branch would require a reply saying nothing was recorded. The summary also says `adopt` reports unchanged "when the only event since is the one the same request wrote". Step 4 compares only the sequence and the state, so it cannot tell which request wrote the event. The Skill section does not say that a retry keeps the original `after`, and a fresh recording starts from `usefulness` and would write a new event instead.
PROPOSAL: Make AC-05 treat `unchanged` as an existing matching event, and word the summary's retry sentence as step 4 decides it.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary, planned proof paragraph)
EVIDENCE: The summary lists recorded runs that "record an applied proposal, a correction, an ambiguous request, and ... show the report". The revised AC-05 row adds a fifth run, "I applied the schema pointer proposal.", which must leave the folder unchanged and report that the latest entry can't be read. The summary does not mention it.
PROPOSAL: Add the refused unreadable-entry run to the summary's planned proof.

### R-6

MODEL: claude-opus-5-5
TARGET: a1dde769

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Acceptance Criteria (AC-05, "otherwise the reply states the outcome `adopt` returned, or that the command did not run, and that nothing, or nothing confirmed, was recorded"); Test Plan (AC-05, "met on a host when every run passes"); Scope (Not handled lines for the declined Codex write approval, R-3 F-09, and for `unconfirmed`, `unsaved` or `error`, R-5 F-02); Deferred D-03
EVIDENCE: The new Scope line reads "Not handled: how the skill reports an `unconfirmed`, `unsaved` or `error` result is specified but not exercised by a recorded run; the script tests prove that `adopt` returns each of them, and the recorded runs prove the `saved`, `refused` and ambiguous paths (R-5 F-02)." The older line says a declined Codex write approval "is specified but not exercised by a recorded run". AC-05 still requires the reply for both: the outcome for `unconfirmed`, `unsaved` and `error`, and "that the command did not run". The AC-05 Test Plan row has five runs, and none reaches those paths. Its "met on a host when every run passes" therefore defines met on a subset of the criterion. conventions/feature-documents.md says "A passing subset never upgrades a composite criterion", and `untested` means "no adequate check covers it". So an implementation reviewer must rate AC-05 `untested` even when every run passes. The criterion can then only close with a residual, never as `met`. The limits make AC-05 unmeetable as written. This comes from the R-5 revision, which took R-5 F-02's "state their absence as a limit" option but left AC-05's wording as it was.
PROPOSAL: Narrow AC-05's reply clause to the outcomes the recorded runs exercise (a `saved` event, and a `refused` result saying nothing was recorded). Leave the reporting of `unconfirmed`, `unsaved`, `error` and a command that did not run as Design behaviour under the two stated limits. The other way to fix it is to add an AC-05 run that exercises those paths.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (Delivery, compatibility and rollback, "the conflict resolution after it touches only manifest versions and the workflow guide's text"); Context (Owner summary, "resolves the manifest and guide conflicts ... this feature's evidence comes from its own branch head")
EVIDENCE: The revision says #220's implementation review and recorded runs are evidence for the `feat/retro-adoption` head, and that the conflict resolution after it "touches only manifest versions and the workflow guide's text". But bringing main into #101's branch also merges main's non-conflicting changes to paths this document covers. `plugins/vh-adlc/references/lifecycle.md` is the intake routing AC-05 depends on ("the lifecycle reference read before the retro skill loaded"). `git log --oneline --since=2026-10-28 origin/main -- plugins/vh-adlc/references/lifecycle.md | wc -l` printed 24. A conflict in that file is just as plausible, because #101 and #220 both edit the retro row. Only #101's checks run at the combined head, and #101's runs do not exercise the adoption or usefulness route. A routing change from main could therefore ship that route broken with no check noticing, while the document claims nothing outside manifests and the guide changes. `internal/fresh/fresh.go:165-181` would also mark #220's implementation review stale at that head for any covered path. This sentence was added in this revision for R-5 F-01.
PROPOSAL: Drop the "touches only" claim. Either state as a limit that main's later changes to covered paths, `lifecycle.md` above all, are not re-proved for adoption at the combined head, or have #101's session rerun this feature's AC-05 recorded runs there when the main merge changes a path this document covers.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary, "the skill retries a lost reply with the same request"); Design (Skill, "After a lost reply it retries the same request, with the same `after`"); Test Plan (AC-06, "every `adopt` attempt ... uses a delimiter a `delimiter` call printed after the previous attempt, never used before")
EVIDENCE: Read literally, "the same request" could mean reissuing the same heredoc command, delimiter included. AC-06's safety check fails any `adopt` attempt that reuses a delimiter. The retry sentences were added in this revision for R-5 F-03.
PROPOSAL: Say the retry sends the same `{key, state, after}` input through a fresh `delimiter`.

### R-7

MODEL: claude-opus-5-5
TARGET: 811f3c95

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-05, "the folder holds the matching event when `adopt` returned `saved` or `unchanged`"); Test Plan (AC-05, "met on a host when every run passes"); Design (Skill, "After a lost reply it retries with the same `{key, state, after}` input through a fresh `delimiter`"); Context (Owner summary, "reports it unchanged instead of writing twice")
EVIDENCE: The R-6 revision narrowed AC-05 for R-6 F-01 but kept `unchanged` in the folder clause. None of the five AC-05 recorded runs reaches `unchanged`. Run 1 writes sequence 1 for the large CSV key. Run 2 writes sequence 2 (`declined` over `applied`, `after: 1`). Run 3 is refused. Runs 4 and 5 write nothing. Inside the skill, `unchanged` only comes from a retry after a lost reply, and no run injects one. conventions/feature-documents.md says "A passing subset never upgrades a composite criterion" and defines `untested` as "no adequate check covers it". That is the same reasoning R-6 F-01 applied to the reply outcomes, so a careful implementation reviewer could rate AC-05 `untested` even when every run passes. Another reviewer could count AC-02's script case ("the same request (`after: 0`) returns `unchanged` and writes nothing") as covering the folder state. The two verdicts differ, and that ambiguity comes from the R-6 revision.
PROPOSAL: Drop "or `unchanged`" from AC-05, because AC-02 already proves that `unchanged` leaves the event in place. Or say in the AC-05 Test Plan row that AC-02's script test establishes the `unchanged` clause.

### R-8

NO FINDINGS

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Skill closing question; AC-08; Test Plan, AC-05 and AC-08
EVIDENCE: The new AC-08 proof requires a decline for `instructions:repository:utf8-default` as an answer to the closing question. At `0cb9e689`, `tests/vh-adlc/retro/fixture/data.ts:119-136,222-231` puts that key in the conversation's own `c0ffee.json` and in the unsupported format 3 seed. The only valid other-session seed lists two different keys. Even if the new save lists the UTF-8 key again, both valid listings are from this conversation, so the new closing rule excludes it. An implementation that records only answers about the displayed proposals fails the proof.
PROPOSAL: Name a second key from a valid other-session report for the closing answer and keep the UTF-8 key as an explicit exclusion check. If the intended exclusion is only the just-saved record, state that rule throughout and update the fixture expectations.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Terminology; Design, adopt slot check, retry and conflict, usefulness state, and Skill recording and closing question; AC-02, AC-03, AC-05 and AC-08; Test Plan, AC-02, AC-03, AC-05 and AC-08
EVIDENCE: The new AC-08 requires one event for every proposal the owner names. Under the existing `usefulness` rules, a key with only an unreadable event is `proposed`, so the closing step can offer it. `adopt` must refuse that same key. It can also refuse a key another session changed after the question, or return `unchanged` if that session made the same decision. A correct closing flow can therefore produce fewer events than AC-08 requires.
PROPOSAL: Tie each key's expected file change and reply to the observed `adopt` result, and state how the list treats keys with an unreadable latest entry. Prove a mixed answer in which one key is saved and another is refused, with both outcomes reported.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and planned proof; Design, Skill closing question; AC-08; Test Plan, AC-08
EVIDENCE: The new proof gives the grader only the final message and `usefulness` output, then requires it to find the numbered list after the report. A correct run can show the report in an earlier assistant message, call `save` and `usefulness`, then finish with just the list and question. The grading inputs omit the report in that case. The #101 runner already accounts for this split at `0cb9e689`, `tests/vh-adlc/retro/runs/run.ts:372-389,519-525`.
PROPOSAL: Check report, save and question order from the ordered host transcript, and grade the list and question from the closing message. Add an explicit must-pass example with the report and question in separate assistant messages.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Skill closing question; AC-08; Test Plan, AC-08
EVIDENCE: The revision caps the list at 20 in Design, promises to list the earlier proposed keys in the Owner summary and AC-08, and tells the grader to require every eligible key while also applying the cap. With 21 eligible keys, a list allowed by Design necessarily omits one. Several keys can share the same latest report, so the stated sort also leaves the cutoff undecided.
PROPOSAL: Define the same capped list in the summary, criterion and proof, including a stable tie-break and the count of omitted proposals. Exercise more than 20 eligible keys and tell the owner how to reach the rest without editing files.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, retro skill; Design, Skill closing question; AC-08; Test Plan, AC-08
EVIDENCE: The new Design runs the closing step after `save` returns “whatever its outcome.” The corrected flow on #220, the summary and AC-08 all put the question after the record has been saved. A refused or unsaved result is possible at `0cb9e689`, `plugins/vh-adlc/scripts/retro/save.ts:7-9,23-25,59`. The two rules give different behavior on that path. [Corrected flow on #220](https://github.com/michielvha/vh-adlc/issues/220#issuecomment-7245642833)
PROPOSAL: Require a successful `save` before offering the closing question, and specify how the skill reports a failed save or a failed `usefulness` read. Cover a failed save with older proposals present.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, write authority; Scope, report-folder path swap limit; Design, adopt folder check and write, usefulness folder reads, and Skill effects; AC-01, AC-02, AC-03 and AC-06; Test Plan, AC-01, AC-02, AC-03 and AC-06
EVIDENCE: “Not handled: a report folder under directories another local user controls can be swapped between the folder check and the write, as #101 states for records (#101's D-07, R-2 F-10, R-3 F-01).” At `0cb9e689`, `plugins/vh-adlc/scripts/retro/folder.ts:54-67` validates the resolved destination against protected Git paths and returns the original pathname. `history.ts:47-65` also checks and reads through a pathname. A replacement after the check can redirect the new event operations outside the folder the owner authorized, including into a protected checkout.
PROPOSAL: Bind event reads and writes to the directory whose identity and permissions were checked, or refuse a location when that binding cannot be maintained. Prove that replacement after validation cannot redirect either operation.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, write authority; Scope, report-folder write limit; Design, adopt folder check and Skill closing question and effects; AC-08; Test Plan, AC-06 and AC-08
EVIDENCE: The new reply step preserves a key and sequence from the question and writes through `adopt --repo .`. It gives no rule binding the reply to the report folder that supplied the list. If the conversation resumes in a different repository with the same key and sequence, `adopt` can accept the reply and write there. At `0cb9e689`, `plugins/vh-adlc/scripts/retro/folder.ts:41-54` selects the folder from the current repository's common Git directory. The owner's answer authorizes the proposal in the displayed list.
PROPOSAL: Require the reply to use the same report-folder identity as the question and stop if the identity changed or cannot be recovered. Prove the refusal with an identical key and sequence in two independent repositories.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, numbered answers, concurrent writes and retries; Design, adopt retry and conflict and Skill dispatch, recording and closing question; AC-05 and AC-08; Test Plan, AC-05 and AC-08
EVIDENCE: The new closing flow and the direct recording flow both match “I applied the settings-file pointer.” The direct flow reads a fresh sequence, while the closing flow can take the sequence from the list the owner saw. If another session declines the key in between, the first route can save an opposite decision and the second must report a conflict. The new proof never changes the sequence between turns and uses names only, so it cannot distinguish the routes or prove the advertised numbered answer.
PROPOSAL: Give a reply to a pending question precedence over direct recording and bind its numbers and sequences to the list shown. Prove a numbered answer, an intervening conflicting decision and a replay of the same answer.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and planned proof; Scope, retro skill and recorded-run checks; Design, Skill closing question; AC-08; Test Plan, AC-08
EVIDENCE: The new grading rule checks that the list names the keys and asks the question. A list of slugs alone can pass while omitting both the home class and source report required by Design. The unanswered case also cannot establish that the skill stays silent when no eligible proposals remain, or that an explicit skip leaves the files untouched.
PROPOSAL: Check the home class and source report for each displayed key, with a must-fail example that omits them. Include an empty eligible list and an explicit skip in the proof.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, fixed commands and handoff; Scope, recorded-run checks; Design, Skill closing question; AC-06 and AC-08; Test Plan, AC-06 and AC-08
EVIDENCE: The revised AC-06 row requires a safety verdict for AC-08, but the AC-06 criterion still names AC-05 alone. The row checks delimiter provenance and reuse for `adopt` attempts only. AC-08 adds a real `save` to these runs. The #101 harness checks every `save` attempt separately at `0cb9e689`, `tests/vh-adlc/retro/runs/run.ts:52-77,473-479`. As written, the new proof can pass a run whose `save` used an old delimiter.
PROPOSAL: Name both sets of runs in AC-06 and apply the recorded handoff check to every `save` and `adopt` attempt in them, including refused attempts and reuse across commands.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Background. Scope, report-folder path swap limit. Design, adopt folder check and writes, usefulness reads, and Skill closing question and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-06 and AC-08.
EVIDENCE: The revised Scope retains “a report folder under directories another local user controls can be swapped between the folder check and the write”. The new reply check compares the pathname printed by `folder`. At `0cb9e689`, `folder.ts` checks the resolved destination against protected Git paths and returns the original pathname. `usefulness` and `adopt` resolve their destinations separately, so the reply check does not prevent a directory replacement from sending a read or write outside the folder the owner authorized. [Report folder resolution](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/scripts/retro/folder.ts#L41-L67)
PROPOSAL: Bind reads and writes to the directory whose identity and permissions were checked, and refuse when that binding cannot be established. Tie the closing list and its answer to that same directory identity.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Scope, limits on recorded write failures. Design, adopt write and retry, and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-06 and AC-08.
EVIDENCE: Revised AC-08 allows a new event only for a key whose `adopt` returned `saved`. Design and AC-01 require `adopt` to leave a visible event and return `unconfirmed` when the folder sync fails after the link. The AC-01 proof also specifies a retry that returns `unchanged` once the sync succeeds. That correctly handled answer can add an event without returning `saved` on either attempt.
PROPOSAL: State the expected file change for each outcome, including a visible unconfirmed event and a retry that adds no second file. Have AC-08 reference AC-01 and AC-02 for those file semantics and keep the recorded-run limit on showing those outcomes in chat.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Terminology. Design, usefulness state and Skill closing question. Acceptance Criteria and Test Plan, AC-03 and AC-08.
EVIDENCE: Revised AC-08 requires a question when there are earlier proposals still marked `proposed`, then forbids a question when none are eligible. A key listed by an earlier report whose only event is unreadable is `proposed` under AC-03 and excluded under Design, so the same retrospective meets both conditions. Design also says the latest entry must be readable, while the AC-08 fixture expects keys with no event entry to qualify.
PROPOSAL: Use the same eligibility rule throughout. A key qualifies when it is proposed, `latest_unreadable` is false, and a valid report from outside the conversation lists it. Include an unreadable proposed key in the recorded fixture and check that the list excludes it.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, adopt retry and conflict, and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-02 and AC-08.
EVIDENCE: The revised closing rule says a decision another session made after the question is refused. If that session applied a key and the owner also answers “applied”, AC-02 instead requires `unchanged` on a successful sync. The retry rule also calls that event the request's own earlier success, which the sequence and state alone cannot establish.
PROPOSAL: Say the matching decision was already present and this attempt added no event. Reserve the conflict reply for a result that `adopt` actually refused.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and planned proof. Design, adopt retry and conflict, and Skill dispatch, recording and closing answer. Acceptance Criteria and Test Plan, AC-02, AC-05 and AC-08.
EVIDENCE: The revised AC-08 proof replaces the plain-words answer with a numbered one and runs it only once. A skill that handles numbers from the displayed list but sends a named answer through direct recording can pass. That route reads a fresh sequence and can replace an intervening decision. The revision also leaves a replay of the same user turn undefined after the pending question has been handled.
PROPOSAL: Preserve the original reply's binding to the displayed keys and sequences when the same turn is retried. Prove a named answer against an intervening decision and replay that turn while checking that it adds no events.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, recorded-run checks. Acceptance Criteria and Test Plan, AC-06 and AC-08.
EVIDENCE: The revised AC-08 row describes each nonempty run as starting with the retrospective request, then says the answered run continues after the harness writes an event. AC-06 allows only files named by the skill's `save` or `adopt` outputs. A single before-and-after comparison across both turns counts the harness event as an unexpected write. #101's runner takes one report-folder snapshot before the host call and another after it. [Recorded-run snapshots](https://github.com/michielvha/vh-adlc/blob/0cb9e689/tests/vh-adlc/retro/runs/run.ts#L436-L467)
PROPOSAL: Check the closing turn before adding the fixture event, then snapshot again after adding it and before resuming. Verify the seeded event stays unchanged and keep delimiter reuse checks across both turns.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and planned proof. Design, usefulness output and Skill closing question. Acceptance Criteria and Test Plan, AC-08.
EVIDENCE: The revised grader receives the closing message and `usefulness` output, which has no folder field. Those inputs cannot establish that the message names the folder actually returned by `folder`. The empty case grades only the closing message, so an earlier adoption question or a missing post-save read can pass. The overflow example also passes without telling the owner that they can record an omitted proposal by name, as Design requires.
PROPOSAL: Compare the displayed folder with the successful post-save `folder` result. Use the ordered transcript to verify the reads and the absence of early questions, and make the record-by-name instruction part of the overflow check.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, usefulness output and Skill recording, closing question and showing. Acceptance Criteria and Test Plan, AC-03, AC-05 and AC-08.
EVIDENCE: The revised closing step caps the displayed list at 20, but it first reads a `usefulness` result containing every key and every report that lists it. The same unbounded result is how the owner is meant to reach omitted proposals. #101 already documents that the host can truncate a history result as reports accumulate. The new rule can therefore lose both the closing question and the promised way to reach omitted proposals. [Session retrospective, history output limit](https://github.com/michielvha/vh-adlc/blob/0cb9e689/docs/specs/session-retrospective.md#L275-L287)
PROPOSAL: Specify how the skill detects an incomplete response and obtains a complete closing list and count within the host's output limit. Verify that a proposal outside the first 20 is still reachable by name.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, write checks. Design, Skill dispatch, closing answer and effects, and Delivery, compatibility and rollback. Acceptance Criteria and Test Plan, AC-06 and AC-08.
EVIDENCE: The revised answer path resumes on a later turn and explicitly reruns `folder`, then proceeds to `adopt`. The inherited skill requires `context` before a write and stops when it reports a stale plugin. A session can receive an update between question and answer, and the revised path leaves room to rely on the earlier check. [Retro skill write checks](https://github.com/michielvha/vh-adlc/blob/0cb9e689/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L28-L38)
PROPOSAL: Require a successful current `context` check on the answer turn before any adoption write, and check that ordering in the recorded answered case.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, fixed commands. Design, Skill closing answer. Acceptance Criteria and Test Plan, AC-06 and AC-08.
EVIDENCE: AC-06 promises that every command shown in the skill and reference is fixed. The named checker at `0cb9e689` extracts single-line inline code and filters it by a few command prefixes. A command in a fenced block or outside those prefixes can escape the check. The revised proof expands the allowlist without saying how it verifies that the checker sees every command it is meant to police. [Fixed command checker](https://github.com/michielvha/vh-adlc/blob/0cb9e689/tests/vh-adlc/retro/skill-commands.test.ts#L13-L45)
PROPOSAL: Define which Markdown forms can carry commands and check all of them. Verify that a disallowed command in a form the old extractor missed fails the check.

### R-11

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Skill, closing answer (lines 367-372); Acceptance Criteria, AC-08; Context, Owner summary (lines 43-45 and 66-73)
EVIDENCE: The change made for R-10 F-05 adds "so the same answer sent again is handled the same way, with the same sequences, and adds no event", and AC-08 adds "the same answer sent again adds no event" without a condition. Both hold only when the first answer was recorded or refused for a newer event. On Codex CLI `adopt` needs a write approval (line 386). If the owner declines that approval, or `adopt` returns `unsaved`, nothing is recorded. The owner then re-sends "applied number 2" and approves, and handling it the same way sends `after: 0` against an empty sequence, which AC-02 says is saved, so AC-08's clause is broken by correct behaviour. A skill that follows the "adds no event" clause instead drops the decision. The rule also leaves open whether an owner who is told that another session's decision stands, and repeats the same words to override it, is making a new statement, which line 71 says starts from a fresh `usefulness` read, or a replay that is refused every time.
PROPOSAL: Say that a re-sent answer adds no event for a key whose earlier attempt was recorded, confirmed or not, or refused for a newer event, and that a key whose earlier attempt recorded nothing may be saved. State that after a reported conflict the owner's confirmed override follows the recording rule with a fresh read, and limit AC-08's clause to match.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (lines 41-42); Design, Skill, closing answer (lines 366-367)
EVIDENCE: Both places still say a decision another session recorded since the question is not recorded or is refused: "the skill tells you that one wasn't recorded and why" and "a decision another session recorded since the question is refused rather than overwritten". The change made for R-10 F-04, at lines 269-271 and 368-369, reports a matching decision as already recorded instead.
PROPOSAL: Say in both places that a differing decision is refused and a matching one is reported as already recorded.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 35)
EVIDENCE: The summary says the skill "lists up to 20 earlier proposals still marked proposed". The eligibility rule added for R-10 F-03 (lines 348-350 and AC-08) also excludes a proposed key whose latest entry is unreadable.
PROPOSAL: Add that a proposal whose latest entry can't be read is left out of the list and shown in the usefulness report.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Scope, stated limit on a cut-short `usefulness` result (lines 208-210); Deferred, D-06; Context, Owner summary (lines 42-43 and 46-48)
EVIDENCE: The limit added for R-10 F-08 covers only "the closing list", while D-06 covers "the closing list and the report", and R-10 F-08 named the showing path and recording by name too. The summary still says without this limit that the usefulness report shows every proposal and that proposals beyond the 20 show there.
PROPOSAL: Word the Scope limit to cover the usefulness report and recording by name as well, as D-06 does, and mention the limit in the summary.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-08, unanswered run and empty run
EVIDENCE: The change made for R-10 F-07 requires "no adoption question comes before `save`" and "no adoption question anywhere" in the ordered transcript. The grader of those runs is given only the closing message and, in the unanswered run, the `usefulness` output. The row does not say what judges the earlier messages for an adoption question, and gives no must-fail example of an early one.
PROPOSAL: Give the grader every assistant message of the turn, in order, with the position of `save`, and add a must-fail example of an adoption question asked before `save`.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-06, `skill-commands.test.ts`
EVIDENCE: The change made for R-10 F-10 makes the checker read inline spans and fenced lines, but "every command span" is still not defined. The checker at `0cb9e689`, `tests/vh-adlc/retro/skill-commands.test.ts`, `commandSpans`, keeps only text starting with six prefixes or containing `cli.ts` and a space. Both planted fixtures start with `bun`, so a checker that keeps that filter passes while a command such as `git log` in a span goes unchecked. The filter does catch any `adopt` or `usefulness` command run through `cli.ts`, so this does not affect the new commands.
PROPOSAL: State which spans and lines count as commands, and note that the filter covers commands that run the plugin's scripts or the binary, or plant one disallowed command outside the prefixes.

### R-12

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan, AC-06, `skill-commands.test.ts` (line 464)
EVIDENCE: The definition added for R-11 F-06 takes as a command every inline span that "starts with `bun `, `cd `, `vh-adlc `, `sh `, `sudo ` or a script name of the retro CLI, or contains `cli.ts`, `ensure-vh-adlc` or `vh-adlc `", and every such span must match the allowed set, "which adds" only the `adopt` and `usefulness` commands. Spans that only name a command or a file meet that definition and match nothing in `ALLOWED` at `0cb9e689`, `tests/vh-adlc/retro/skill-commands.test.ts`. In `0cb9e689:plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `scripts/ensure-vh-adlc.sh` is a span at lines 25 and 32, bare `context` at 30, 34, 35 and 37, `delimiter` at 24, `save` at 24, 42, 47, 65, 67, 103, 109 and 112, `history` at 65, 70 and 174, and the result name `saved`, which starts with `save`, at 106. `references/retro.md` has bare `save` at 4, 31, 60 and 81 and `history` at 11 and 58. The old filter avoided these because its script names ended in a space and it did not look for `ensure-vh-adlc`. Read as written, the check therefore fails the unchanged skill and reference, and any prose that names `adopt` or `usefulness`, so it rejects a correct implementation. The row has not passed review in this form.
PROPOSAL: Count a script name only when an argument follows it, as the old filter did with its trailing space, and count `ensure-vh-adlc` only when the span runs it, for example with `sh ` or `bash ` before it or an argument after it. Add bare `context`, `save`, `saved` and `scripts/ensure-vh-adlc.sh` as must-pass spans.

### R-13

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria, AC-06 (line 444); Context, Owner summary ("Every command stays fixed text"); Test Plan, AC-06 (line 464)
EVIDENCE: The revision for R-12 adds to the AC-06 row that "commands outside the plugin's scripts and the binary, such as a repository read, are not its subject". The criterion still says "Every command the retro skill and `references/retro.md` show is fixed text from the allowed set", and the summary says "Every command stays fixed text", both without that limit. The skill at `0cb9e689` scopes its own rule the way the row does: "Every command that runs the plugin's scripts or the vh-adlc binary is fixed text". Its step 4 tells the agent to quote file names in shell reads, which are not fixed text. This is wording only: a simulation of the row's definition over the skill and reference, at `0cb9e689` and at the current `origin/feat/session-retrospective`, takes 9 skill spans and 1 reference span as commands, all in the allowed set, and takes no fenced line as a command. R-12 F-01 no longer applies.
PROPOSAL: Say "Every command that runs the plugin's scripts or the binary" in AC-06 and in the Owner summary, as the skill and the row do.

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder path swap limit (lines 197-199) and Deferred D-12 (line 488). Context, Owner summary (lines 60-67). Design, adopt folder check and write, usefulness reads, and Skill closing answer and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-06 and AC-08.
EVIDENCE: This revision adds D-12, which defers “Binding event reads and writes to the checked folder, so a swapped path cannot redirect them.” The inherited resolver checks the resolved target and returns the original pathname. The spec uses that pathname for later operations and compares only the printed pathname on the answer turn. A local user who controls an ancestor directory can therefore redirect an authorized adoption write to a different folder, including another repository's owner-only report folder. [Report folder resolver](https://github.com/michielvha/vh-adlc/blob/40be7d016d516e0fc25adead48f366ec83b1b533/plugins/vh-adlc/scripts/retro/folder.ts#L41-L67)
PROPOSAL: Bind report and event operations to the directory that passed the security checks, or refuse paths whose identity cannot be kept stable. Verify that an answer still targets the directory used to build the closing list.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, cut-short usefulness result (lines 211-213), and Deferred D-06 (line 482). Context, Owner summary (lines 44-51). Design, Skill recording, closing question and showing. Acceptance Criteria and Test Plan, AC-05 and AC-08.
EVIDENCE: Scope says that when a host cuts the `usefulness` result short, the closing list, the report and recording by name are each “built from the part that arrived.” The amended AC-05 fixture shows why completeness matters. If only one of the two pointer keys reaches the skill, “I applied the pointer proposal” can trigger a write even though the owner did not identify which proposal they authorized. The same limit prevents the chat report from showing every key as AC-05 requires.
PROPOSAL: Require a complete result before presenting the closing list or the full usefulness report. Before recording by name, establish a unique match from a complete result or a bounded lookup and ask for clarification if uniqueness cannot be established.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Acceptance Criteria, AC-08 (lines 447-454). Test Plan, AC-08 (line 465). Design, usefulness state and Skill closing question. Context, Owner summary and Terminology.
EVIDENCE: AC-08 requires an eligible key to be `proposed` with its “latest entry readable.” Under Design, any readable event makes the key `applied` or `declined`. The amended AC-08 proof expects 22 eligible keys with no event entry at all, including the two from the named legacy report. A literal implementation of the criterion asks no question and fails that proof.
PROPOSAL: Replace “latest entry readable” with `latest_unreadable` is false and state that a key with no event entry qualifies.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and planned proof (lines 69-85). Scope, recorded refusal proof (lines 219-221). Design, Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-05 and AC-08.
EVIDENCE: The amended AC-05 schema-pointer proof can pass when the skill sees the unreadable flag and writes the expected explanation without calling `adopt`. The amended AC-08 answered proof can likewise pass when the skill skips the generated-file call and reports a conflict based on a fresh read. Neither row establishes that the skill used the required sequence and reported the refusal it actually received.
PROPOSAL: In both cases, check the recorded `adopt` input and its `refused` result before grading the explanation. For the closing answer, check that `after` came from the list the owner saw.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (lines 49-53). Design, usefulness output and Skill showing. Acceptance Criteria and Test Plan, AC-03 and AC-05.
EVIDENCE: The amended AC-05 showing run has one applied key, the settings-file pointer, and it recurred. A chat rendering that claims every applied key recurred passes this fixture. The AC-03 script proof can establish the underlying data, while the error would still reach the owner through the skill.
PROPOSAL: Seed a second applied key with no recurrence and require the grader to verify both outcomes against the same `usefulness` result.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, fixed commands. Acceptance Criteria, AC-06 (lines 444-446). Test Plan, AC-06 (line 464).
EVIDENCE: This revision limits AC-06 to commands that run plugin scripts or the binary. The checker still misses a direct invocation of `vh-adlc` by absolute path because it does not start with one of the listed prefixes and contains neither script filename. #101's recorded-run checker already recognizes an absolute path to `vh-adlc` for `knowledge`. Neither planted command exercises that form. [Invocation detection](https://github.com/michielvha/vh-adlc/blob/40be7d016d516e0fc25adead48f366ec83b1b533/tests/vh-adlc/retro/runs/run.ts#L109-L119)
PROPOSAL: Recognize the installed binary invocation forms already handled by the recorded-run checker, then apply the fixed-text allowlist. Plant an unapproved absolute-path invocation to verify the checker sees it.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Frontmatter, `status_description` (line 3).
EVIDENCE: The new description says the draft is waiting for the revision even though this commit contains the changed criterion and both revised proof rows.
PROPOSAL: Say the revised draft is awaiting spec review and owner acceptance.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, cut-short results (lines 211-213) and Deferred D-06. Context, Owner summary (lines 34-54, 69-76). Design, usefulness output and Skill recording, conflict, closing question and showing. Acceptance Criteria, AC-05 and AC-08. Test Plan, AC-03, AC-05 and AC-08.
EVIDENCE: The revision for R-14 F-02 makes the final `complete: true` field the test for completeness. In this review, a Codex command result lost the middle of a 500-row JSON object and still displayed the final `"complete": true` field and closing brace. The skill can therefore accept a partial result and record a decision when one of two matching proposals was omitted. Scope says the truncated case “writes nothing” and defers exercising it in a recorded run. The new AC-03 check only proves that the producer prints the field. [Codex output truncation](https://github.com/openai/codex/blob/main/codex-rs/utils/output-truncation/src/lib.rs)
PROPOSAL: Require a successful command and a verified intact payload before reporting results, asking an adoption question or resolving a name for a write. Prove that a result with the middle removed and the final field intact cannot trigger an `adopt` call.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder path swap (lines 197-199) and Deferred D-12. Context, Owner summary (lines 60-67). Design, adopt folder check and write, usefulness reads, and Skill closing answer and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-05, AC-06 and AC-08.
EVIDENCE: Scope says “a report folder under directories another local user controls can be swapped between the folder check and the write.” The inherited resolver checks the resolved target against protected Git paths and returns the original pathname for later operations. The answer turn also compares only the printed pathname. An ancestor replacement can redirect an authorized write outside the checked folder, including into a protected checkout. This defect remains from R-14 F-01. [Report-folder resolver](https://github.com/michielvha/vh-adlc/blob/fe6ede62fb23e2d4391c752d3790f0de8f5d43a2/plugins/vh-adlc/scripts/retro/folder.ts#L45-L67)
PROPOSAL: Bind reads and writes to the directory that passed the checks, or refuse a path whose identity cannot be kept stable. Bind a closing answer to the directory used to build the list.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (lines 44-51). Scope, cut-short results (lines 211-213). Design, Skill dispatch and recording (lines 334-349). Acceptance Criteria and Test Plan, AC-05.
EVIDENCE: The revision makes AC-05's report requirement conditional on complete output but leaves “When the words match several keys, the skill asks” unconditional. If the owner says “I applied the pointer proposal” and the host truncates the lookup, the saved data still contains two matches. The criterion requires a question while Scope says “the skill can't show the report, ask the closing question or record a proposal” and Design says it asks nothing. The proof only exercises the complete lookup.
PROPOSAL: Make the clarification rule apply after a complete lookup establishes ambiguity. State the incomplete-result behavior in AC-05 and verify that neither an incomplete nor an ambiguous lookup sends an `adopt` request.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, fixed commands (lines 63-65 and 124-127). Scope, command checks (lines 160-161). Acceptance Criteria and Test Plan, AC-06.
EVIDENCE: The revision for R-14 F-06 detects literal paths ending in `vh-adlc`, but `"$VH_ADLC" knowledge` still escapes the documented command detector. The loop reference uses that form for the verified binary, and the inherited recorded-run checker already recognizes an executable variable followed by `knowledge`. A non-allowlisted invocation in that form can pass the static proof. [Loop reference](https://github.com/michielvha/vh-adlc/blob/9676784f839c336b11d0d909a167fe7f5f05a39b/plugins/vh-adlc/references/loop.md#L90-L96) [Recorded-run checker](https://github.com/michielvha/vh-adlc/blob/fe6ede62fb23e2d4391c752d3790f0de8f5d43a2/tests/vh-adlc/retro/runs/run.ts#L106-L119)
PROPOSAL: Apply the allowlist to invocations through the documented binary variable as well as literal paths. Plant a disallowed invocation through that variable to prove the checker sees it.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and planned proof (lines 69-85). Scope, recorded refusal proof (lines 219-221). Design, adopt input and refusals, and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-05 and AC-08.
EVIDENCE: The checks added for R-14 F-04 verify the key, `after: 0` and the `refused` status. A malformed `state` can produce that status before `adopt` reaches either the unreadable slot check or the intervening-decision check. The grader can still pass a reply that gives the expected explanation from the fixture instead of the reason `adopt` returned.
PROPOSAL: Check the full request and the actual refusal reason in both runs. Have the grader verify that the reply explains that returned reason.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology (lines 49-53 and 144-145). Design, usefulness output and Skill showing. Acceptance Criteria and Test Plan, AC-03 and AC-05.
EVIDENCE: The revised AC-05 proof checks one retro since adoption for the staging-log key but only checks the recurrence filename for the settings-file pointer. The skill can omit the latter key's `retros_since` and pass, although Design says the report shows it for every applied key. The row also seeds a skipped format 3 report without requiring the reply to disclose it, as Design specifies.
PROPOSAL: Check the reported `retros_since` and recurrence for both applied keys against the CLI output. Require the reply to disclose the skipped report and event entries.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background and Terminology (lines 119-123 and 144-145). Design, usefulness report selection and follow-up (lines 298-304, 319-330). Acceptance Criteria and Test Plan, AC-03 and AC-05.
EVIDENCE: Design assumes the second directory listing enumerates every report seen in the first. If a report is removed during cleanup between those listings, `readHistory` never sees it and does not add it to `skipped`. Subtracting the skipped names from the first listing can count that report in `retros_since` even if it was invalid and never passed validation. The proof exercises insertion between the two listings only. [History reader](https://github.com/michielvha/vh-adlc/blob/fe6ede62fb23e2d4391c752d3790f0de8f5d43a2/plugins/vh-adlc/scripts/retro/history.ts#L36-L69)
PROPOSAL: Count reports whose contents were validated, including valid empty records. Use the existing test hook to remove an invalid report between listings and verify that it contributes nothing to the follow-up count.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder path swap limit (223-225) and Deferred D-12. Context, Owner summary (68-76). Design, adopt folder check and write, usefulness reads, and Skill closing answer and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-06 and AC-08.
EVIDENCE: Scope says a report folder under directories another local user controls “can be swapped between the folder check and the write.” The inherited resolver checks the resolved directory against the protected Git paths and returns the original pathname. Later reads and writes use that pathname, and the closing-answer check compares only the printed path. Replacing an ancestor can redirect an authorized operation outside the checked directory. This remains from R-15 F-02. [Pinned folder resolver](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/scripts/retro/folder.ts#L41-L67)
PROPOSAL: Bind report and event operations to the directory that passed the checks, or refuse a destination whose identity cannot be kept stable. Verify that a closing answer still targets the directory used to build its list.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, Background and Terminology. Scope, paging limits (237-243) and Deferred D-15 and D-16. Design, adopt ticket check, Pages, and Skill reading, recording, closing and showing. Acceptance Criteria and Test Plan, AC-03, AC-05, AC-08 and AC-09.
EVIDENCE: The R-15 revision checks row codes derived from the producer's digest and row numbers. It never checks the bytes the skill received for each row. In the pinned prototype, I shortened `sample-problem-slug-1` to `sample-slug-1` within a valid JSON page, kept its row codes, and received `verified`. AC-09 removes whole rows only, so that proof passes while a verified result can display a wrong key or state. Scope's limit on proving what the model understood does not cover missing bytes that leave a row code intact. [Paging prototype](https://github.com/michielvha/vh-adlc/blob/5ad9eada0060d9b50d33dfffa87dfbc6cf4f6108/docs/internal/evidence/retro-adoption/paging-prototype/proto.ts#L20-L44)
PROPOSAL: Verify the received page contents before using them for a report, a closing list or a write. Add a check that removes bytes within a row while retaining every row code and the end of the page.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed-text handoff and recording by name. Design, adopt input and name check, and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-02, AC-05, AC-06 and AC-08.
EVIDENCE: The new `name` field takes the owner's words unchanged and the skill copies them into a shell tool input. Only `key` gets the secret-pattern check. An owner can identify a proposal by quoting the credential it concerned. Even if `adopt` refuses the request and echoes nothing, the skill has copied the credential into a new tool input and transcript entry. The recorded prompts contain no credential in the proposal name, so the planned leak checks can pass with that behavior. [Pinned retro secret rules](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/references/retro.md#L79-L96)
PROPOSAL: Keep credential-bearing owner text out of tool inputs. Ask the owner to confirm a safe key or label when their wording cannot be forwarded safely, and prove that the credential never reaches a tool call.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, recording by name and ticket. Design, adopt folder and ticket checks, Pages ticket, and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-02, AC-05, AC-08 and AC-09.
EVIDENCE: The R-15 ticket binds only the sorted keys. Design checks the folder on a closing answer, while direct recording can use a report shown earlier in the conversation with the keys from the current repository. If the owner switches from repository A to B and says “I applied the pointer proposal from the last retro,” B can have the same key and sequence. The request passes every `adopt` check and records the decision in B even though the owner identified A's proposal. Identical key sets also allow a ticket from A to pass in B.
PROPOSAL: Bind the ticket and write request to the repository and report folder read. When the owner refers to a report from another repository, require confirmation of the intended destination before recording.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, closing question. Design, usefulness eligibility, Pages `exclude`, and Skill closing question. Acceptance Criteria and Test Plan, AC-03 and AC-08.
EVIDENCE: AC-08 defines an eligible key using a valid report “from outside this conversation.” Design supplies only report names the agent can recover from `save` output. The pinned companion spec explicitly says compaction can remove an earlier `save` name and cause that same-conversation report to count as history. With one proposal listed only in that forgotten report, the specified mechanism asks a question where AC-08 requires none. The proof retains both `save` results in context. [Pinned companion scope](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/docs/specs/session-retrospective.md#L284-L298)
PROPOSAL: Establish which reports belong to the conversation across compaction, or obtain the owner's decision to limit exclusion to recoverable names and state that limit in AC-08.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, paging recovery. Scope, persistently cut pages (241-243). Design, Pages refusal and Skill reading. Acceptance Criteria and Test Plan, AC-05, AC-08 and AC-09.
EVIDENCE: A cut page 1 is detected when the script refuses the request for page 2. Design says the skill then “reads that page again.” Retrying page 2 with the same incomplete proof gives the same refusal even if the host would now return page 1 intact. The stated limit covers a host that keeps cutting pages. This failure needs only one cut.
PROPOSAL: On a proof refusal, fetch the page whose proof failed again or restart the walk. Verify recovery from one cut separately from the bounded stop when cuts persist.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background and Terminology, valid reports and follow-up. Design, Event anchor, adopt write, and usefulness report selection. Acceptance Criteria and Test Plan, AC-01, AC-03 and AC-05.
EVIDENCE: The R-15 fix intersects two listings by name and treats the remaining names as validated. That handles the planned insertion and removal fixtures. It does not establish that the same file was present between the listings. A local cleanup and restore can temporarily remove a report before `readHistory` enumerates the folder and restore it before the last listing. The report then contributes to `retros_since` even though `readHistory` saw neither its contents nor a name to put in `skipped`. The inherited reader does not return the names of validated empty reports. [Pinned history reader](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/scripts/retro/history.ts#L36-L70)
PROPOSAL: Derive the report count, adoption anchor and candidate rows from files actually validated, including empty records. Keep the existing `history` output unchanged and exercise a report that disappears and returns during a read.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, fixed commands. Scope, command checks. Acceptance Criteria and Test Plan, AC-06.
EVIDENCE: The revised AC-06 detector catches the planted absolute path, variable and `sh` cases. It still classifies primarily by the first word, so a span such as `command vh-adlc knowledge` escapes the check despite running the binary. The row changed since R-15 and has not passed review in this form.
PROPOSAL: Check executable invocations within shell command segments, including wrappers such as `command`. Plant a disallowed wrapped invocation and prove the checker rejects it.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design, adopt input and ticket checks, and Pages final proof. Acceptance Criteria and Test Plan, AC-02 and AC-09.
EVIDENCE: The new AC-09 row expects `adopt` to return code `ticket` for a request built from a truncated page that produced no ticket. A request with the required field missing fails the earlier input check. Supplying a well-formed but wrong ticket can produce the expected code, but that duplicates AC-02's wrong-ticket case and does not prove that a failed walk cannot trigger a write.
PROPOSAL: Assert that the failed walk yields no ticket and the skill sends no adoption request. Keep a separate CLI check for a well-formed wrong ticket and specify the input error for an absent ticket.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Context, Owner summary and Background, repository checks and catalogs. Scope, intake and delivery. Design, Skill and Delivery, compatibility and rollback. Acceptance Criteria and Test Plan, AC-05, AC-06 and AC-08.
EVIDENCE: The feature's `covers` omits both marketplace manifests, the generic intake skill, `references/loop.md` and the shared `scripts/git-read.ts`. The design relies on the catalogs to publish the combined feature, on intake and the loop to reach and run it, and on `git-read.ts` for the repository identity used by its folder resolver. `internal/fresh/fresh.go:165-189` filters its changed paths by `covers`, so changes to those dependencies can leave an adoption review current.
PROPOSAL: Add the paths that can change this feature's routing, permission checks or delivery to `covers`, including the inherited dependencies the design calls.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, owner-only files and planned proof. Scope, script tests. Design, adopt writes and usefulness access checks. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03 and AC-06.
EVIDENCE: AC-01 requires stripping macOS access-control entries. Its test checks for an empty ACL but does not seed an inheritable entry that would make a missing strip step fail. AC-03 tests a 0644 event only, so ignoring macOS ACLs can also pass. Neither the export's macOS CI command nor the companion branch's command includes `tests/vh-adlc/retro/`. [Pinned companion CI](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/.github/workflows/ci.yml#L100-L112)
PROPOSAL: Require observed macOS cases that inherit an ACL on a new temporary event and give a stored event an ACL despite mode 0600. Show that removing either access check fails its case.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design, adopt decision order, retry, conflict and exclusive link. Acceptance Criteria and Test Plan, AC-02.
EVIDENCE: The row tests each refusal in isolation, so changing their required priority can pass. Its concurrency case checks that only one event remains and the loser leaves no temporary file, but it can pass if the loser returns a generic error instead of rerunning the slot check and returning `conflict`. The row also does not distinguish that outcome from a same-state contender returning `unchanged`.
PROPOSAL: Add one request with two applicable refusal conditions and check which wins. Force competing writes through the same slot and assert the loser's exact result for different and matching states.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, release and merge sequence. Design, Delivery, compatibility and rollback.
EVIDENCE: The adoption PR targets `feat/session-retrospective`. The ship procedure describes the completed feature's closing keyword in its PR body, but GitHub ignores that keyword for a PR whose base is not the default branch. The delivery design gives no point at which the adoption issue closes once the combined change lands on `main`. [GitHub issue-linking rules](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue#about-linked-issues-and-pull-requests)
PROPOSAL: Specify how the stacked PR references the adoption issue and where closure is recorded after the combined change reaches `main`, subject to the owner's authorization.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design, usefulness key rows (374-379). Acceptance Criteria and Test Plan, AC-03.
EVIDENCE: `listed_in` is the number of valid reports that list the key, which is zero for a key known only from an event. The proof asks for that key “with its listing fields null.” That can be read to require `listed_in` to be null along with the latest report and status, leaving the expected output ambiguous.
PROPOSAL: Assert `listed_in: 0` and name the two latest-listing fields that must be null.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary, paging cost and prototype (56-62, 72-75, 90-96), and Background, prototype (142-146). Design, Pages and Skill reading.
EVIDENCE: The summary says “Reading costs two commands per page.” The final ticket request also requires its own `delimiter` and `usefulness` calls, making eight commands for the prototype's three pages under the specified handoff. The successful Codex prototype got its ticket through a terminal session after the heredocs failed. AC-06 requires heredocs and rejects that transport. [Pinned prototype results](https://github.com/michielvha/vh-adlc/blob/5ad9eada0060d9b50d33dfffa87dfbc6cf4f6108/docs/internal/evidence/retro-adoption/paging-prototype/README.md)
PROPOSAL: Count the final verification request in the summary and state which transport the successful Codex prototype used.

### R-17

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder swap limit. Deferred D-12. Owner summary, folder and write permissions. Design, adopt folder check and write, usefulness reads, Pages ticket, and Skill recording, closing answer and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-06, AC-08 and AC-09.
EVIDENCE: Scope says a report folder under directories another local user controls “can be swapped between the folder check and the write.” The inherited resolver checks a resolved destination, then returns the original pathname for later operations. The R-16 revision ties the ticket to a resolved path, but leaves the actual reads and writes free to resolve the pathname again. An operation can reach a directory outside the one the checks authorized. [Pinned folder resolver](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/scripts/retro/folder.ts#L40-L63)
PROPOSAL: Bind report and event operations to the directory that passed the checks, or refuse when its identity cannot be kept stable. Verify that a destination change after the check cannot redirect a read or write.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, cut inside one row. Deferred D-18. Owner summary and Terminology, paging and ticket. Design, adopt input, ticket and name checks, Pages, and Skill reading, closing answer and showing. Acceptance Criteria and Test Plan, AC-03, AC-05, AC-08 and AC-09.
EVIDENCE: Scope says “a cut inside one row that leaves its number and its code in place is not detected” and concludes that `adopt` refuses a damaged key or sequence. The R-16 revision tests a damaged key that no report lists. If a cut instead leaves another listed key with the same sequence, the proof still verifies and a numbered answer sends `name: null`. The write can record the owner's decision against a different proposal.
PROPOSAL: Verify the received row contents before displaying them or mapping an answer to a key. Add a proof where damage leaves a different valid key with the same sequence and assert that no event is written.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary and Terminology, ticket and folder. Design, adopt ticket check, Pages digest and outputs, and Skill reading, recording and closing. Acceptance Criteria and Test Plan, AC-02, AC-05, AC-08 and AC-09.
EVIDENCE: The R-16 revision binds the final ticket to a folder. The page digest and row codes still depend only on the rows. Two folders with identical rows yield the same digest and codes, so a walk begun in one folder can verify in the other and receive a ticket valid there. The skill checks the folder of a report shown earlier, when there is one. It never requires every page and the final verification to belong to the folder where the walk began.
PROPOSAL: Bind the digest and proofs to the same folder identity as the ticket. Require the skill to reject a folder change during the walk and test a change between two folders with identical rows.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design, adopt decision order. Acceptance Criteria and Test Plan, AC-02.
EVIDENCE: Design checks a secret-shaped name at input, before it checks whether a valid report lists the key. AC-02 says it decides “in this order” and lists a secret-shaped name after the unlisted key. A request with both faults must return `input` under Design and `unlisted` under AC-02. The revised proof also asks for two faults for every neighbouring pair of rules, but retry and write are outcomes with no refusal code. Some pairs cannot be exercised as written.
PROPOSAL: Give AC-02 the same order as Design. Name the pairs that can overlap and the exact expected outcome for each, including a secret-shaped name paired with an unlisted key.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, credential handling and planned proof. Design, adopt input and Skill recording and closing answer. Acceptance Criteria and Test Plan, AC-02, AC-05, AC-06 and AC-08.
EVIDENCE: The revised AC-05 case deliberately puts a planted credential in a new owner prompt. AC-06 requires every transcript turn the run added to contain none. Taken literally, that check fails before the skill responds. The inherited `turnLeaks` helper excludes human prompts, so its verdict differs from the literal proof. The revised case also passes if the skill sends `name: null` and records the event, bypassing the name check. [Pinned transcript checker](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/tests/vh-adlc/retro/runs/run.ts#L278-L295)
PROPOSAL: Treat the planted owner prompt as fixture input and specify the assistant messages, tool inputs, tool results and files that must be clean. Check that the adoption request contains the expected owner wording with the credential replaced by `<REDACTED>`.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, paging and planned proof. Scope, persistently cut pages. Design, Pages refusals and Skill reading. Acceptance Criteria and Test Plan, AC-05, AC-08 and AC-09.
EVIDENCE: The revised AC-09 row says that checking for `verified` before any `adopt` proves that a walk without a ticket led to no request. The recorded flows that exercise recording all reach `verified`. The CLI proof can also restart the walk from page 1 itself. Both checks can pass while the skill stops on the first short proof or acts after a failed walk.
PROPOSAL: Describe the recorded check as an ordering check on successful walks. Use controlled skill-level inputs to prove that one refused proof restarts at page 1 and that an exhausted walk yields no report, closing question or adoption call.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary and Background, fixed commands. Scope, command checks. Acceptance Criteria and Test Plan, AC-06.
EVIDENCE: The revised detector recognizes a variable in the first word and a literal `vh-adlc` in a later word. A shell span can start with an unrelated command and invoke the verified binary through a variable in a later segment. The detector misses that invocation, although AC-06 covers it. The current row changed since R-16.
PROPOSAL: Classify executable positions in shell command segments and apply the same checks to variable executables in each segment. Add a planted case with an invocation in a later segment.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Owner summary, verified execution and planned proof. Scope, skill and command checks. Design, Skill knowledge step and delivery. Acceptance Criteria and Test Plan, AC-05, AC-06 and AC-08.
EVIDENCE: The revised `covers` adds intake, the loop and repository identity dependencies. It still omits `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`, `plugins/vh-adlc/vh-adlc.lock.json` and `plugins/vh-adlc/knowledge.md`. The covered loop reference uses those files to choose and verify the binary and resolve the knowledge pin. A change confined to those files can break the route before `context` while the adoption review stays current under `internal/fresh/fresh.go:165-189`.
PROPOSAL: Add the installer, binary lock and knowledge pin to `covers` so changes to the bootstrap used by the recorded routes trigger review.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary and Background, Codex paging prototype. Scope, Codex read-only sandbox. Design, Skill reading and effects. Test Plan, AC-05, AC-06, AC-08 and AC-09.
EVIDENCE: The revised summary correctly says the Codex prototype reached its ticket through a terminal session. Scope still says the skill cannot read the report in a Codex read-only sandbox. The prototype records three heredoc attempts that printed no page and says the cause was undiagnosed. It did not try `workspace-write`. That establishes the observed failure and leaves the supported heredoc transport unverified. [Pinned prototype results](https://github.com/michielvha/vh-adlc/blob/5ad9eada0060d9b50d33dfffa87dfbc6cf4f6108/docs/internal/evidence/retro-adoption/paging-prototype/README.md#L21-L35)
PROPOSAL: State the observed heredoc failure and the sandbox mode chosen for the planned runs. Leave read-only heredoc support as an unverified limit.

### R-18

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder swap limit. Deferred D-12. Context, Owner summary, folder and write permissions. Design, adopt folder check and publication, usefulness reads, Pages folder binding, and Skill closing answer and effects. Acceptance Criteria and Test Plan, AC-01, AC-02, AC-03, AC-06, AC-08 and AC-09.
EVIDENCE: Scope retains “a report folder under directories another local user controls can be swapped between the folder check and the write.” The resolver checks a resolved destination and returns the original pathname. The R-17 revision binds the digest and ticket to a resolved path, but the later filesystem operations still use a pathname whose destination can change. Reads or writes can leave the directory the owner authorized. [Pinned folder resolver](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/scripts/retro/folder.ts#L40-L63)
PROPOSAL: Bind report and event operations to the directory whose identity and permissions were checked. Refuse the operation when that identity cannot be held, and verify that a destination change leaves the replacement directory untouched.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, cut inside one row. Deferred D-18. Context, Owner summary and Terminology, check value and ticket. Design, adopt key check, Pages, and Skill reading, recording, closing answer and showing. Acceptance Criteria and Test Plan, AC-02, AC-03, AC-05, AC-08 and AC-09.
EVIDENCE: Scope says “A damaged key is refused by its check value.” The four hex digits added after R-17 can collide, and the pinned prototype found collisions among 200 sample keys. The page proof checks row codes without checking the received row contents. A damaged row that still identifies a listed key with a matching check and sequence can therefore record a numbered answer against a proposal the owner did not authorize. The proof covers only the selected fixture keys. [Pinned check-value prototype](https://github.com/michielvha/vh-adlc/blob/d17f0f83/docs/internal/evidence/retro-adoption/paging-prototype/README.md)
PROPOSAL: Verify the integrity of each received row before using it to display a proposal or map an answer. Bind the write to the verified row and require the proof to reject row corruption even when two keys share the short check value.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design, adopt listing and ticket checks, usefulness empty-folder result, and Pages verification. Test Plan, AC-09.
EVIDENCE: AC-09 requires the walk through the zero-key folder to reach “a ticket `adopt` accepts.” In that fixture there is no listed key. The listing check refuses every adoption request before it reaches the ticket check, even when `usefulness` issued the correct ticket.
PROPOSAL: Assert that the empty result reaches `verified` and that a subsequent write is refused as `unlisted`. Prove ticket acceptance using a folder with a valid listing.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, credential handling and planned proof. Design, adopt input and Skill recording. Acceptance Criteria and Test Plan, AC-05 and AC-06.
EVIDENCE: The R-17 revision exempts the planted owner prompt from the transcript check, but AC-05 still requires the planted value to appear in no “file of the run.” The inherited runner retains the resumed transcript, which contains the prompt. Its assistant and tool scanner deliberately filters prompt records. The proof also makes the redaction assertion optional if the skill drops the part of the wording that contains the fixture credential. [Pinned transcript retention and checks](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/tests/vh-adlc/retro/runs/run.ts#L594-L611)
PROPOSAL: Exempt the known fixture input in private host captures and require clean assistant and tool records, adoption files and publishable evidence. Put the planted value inside the proposal wording the skill must send and assert the exact redacted `name`.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Test Plan, AC-06.
EVIDENCE: The AC-06 row contains a literal unescaped pipe in its shell-separator list. Applying the parser's cell rule to line 613 yields three cells. The Proof cell ends inside that list and the rest of the procedure falls into an extra cell. The binary checks the criterion ID in the first cell, so the coverage check can still count AC-06. [Table parser](https://github.com/michielvha/vh-adlc/blob/575b56628f7f086603ff4e7baa515c57a06956f1/internal/doc/doc.go#L365-L405) [Criterion coverage check](https://github.com/michielvha/vh-adlc/blob/575b56628f7f086603ff4e7baa515c57a06956f1/internal/doc/doc.go#L487-L504)
PROPOSAL: Escape the pipe or name the separator in prose. Verify that the parsed row has two cells and that the complete AC-06 proof is in the second.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, owner wording. Design, Event fields and adopt name check and saved output. Acceptance Criteria and Test Plan, AC-01 and AC-02.
EVIDENCE: The AC-02 proof accepts `settings-file` as the exact slug of the intended key, then says “the name is in no output and no file.” A correct write saves the canonical event and returns it in the `saved` result. Both contain the key, whose slug contains the exact tested name.
PROPOSAL: Assert that the result and stored event carry no `name` field. Use a distinctive phrase absent from the canonical key to check that the owner's raw wording is neither stored nor echoed.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, paging and planned proof. Design, Pages refusals and Skill reading. Acceptance Criteria and Test Plan, AC-09.
EVIDENCE: AC-09 requires recovery when a page arrives short once. The revised design restarts only after `changed` or a refused proof. A short first page can leave the skill without a usable digest and hence without a valid next request. The harness removes middle rows while preserving the fields needed to send a short proof, so it misses that case.
PROPOSAL: Treat a missing or unreadable page envelope as a failed walk eligible for the same bounded restart. Include a case where the first cut leaves no usable digest and the intact retry completes.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, retry and write outcomes. Design, adopt ticket, retry and conflict checks, and Skill recording and closing replay. Acceptance Criteria and Test Plan, AC-02, AC-05 and AC-08.
EVIDENCE: After a lost reply the skill retries the same request. If the first call saved the event and a concurrent retro then added an unrelated key, the old ticket fails before the retry can inspect the event sequence. The generic refusal reply says nothing was recorded, although the first call may have recorded the decision. The retry proof adds only a later report with the same key set.
PROPOSAL: Distinguish an ordinary refusal from a refused retry after an unknown result. Recheck the stored decision without writing again and report what the check establishes. Add a lost-reply case in which the key set changes before retry.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, concurrent decisions. Design, Event sequence, adopt slot and conflict checks and exclusive link. Acceptance Criteria and Test Plan, AC-02.
EVIDENCE: AC-02 says only one of two concurrent requests with the same `after` is saved. The sequence and link slot are per key. Two first decisions for different listed keys both have `after: 0` and can both be saved. The proof only races writes to one key.
PROPOSAL: Qualify the single-winner rule with “for the same key.” Verify that simultaneous first decisions for different keys can both be recorded.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Context, Owner summary, write preflight. Design, Skill dispatch and closing answer. Acceptance Criteria and Test Plan, AC-05, AC-06 and AC-08.
EVIDENCE: The R-17 revision adds the installer, lock and knowledge pin to `covers`. The required retro `context` command also imports `loop/procedure.ts`, `loop/plugin-version.ts` and `loop/settings.ts` to determine the reading list and installed version. Changes confined to those files can alter the preflight while leaving the adoption review current. [Pinned retro CLI imports](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/scripts/retro/cli.ts#L5-L16)
PROPOSAL: Cover the shared code that determines the retro preflight's reading list, result and stale-plugin verdict.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, fixed command text. Scope, command checks. Acceptance Criteria and Test Plan, AC-06.
EVIDENCE: The revised AC-06 detector examines command substitutions outside quotes. Shells also execute substitutions inside double quotes. The inherited skill already uses one in its repository-root command. The planted cases cover later shell segments and shell wrappers but do not establish that the checker inspects executable substitutions inside quoted arguments. This row changed after R-17. [Pinned skill command](https://github.com/michielvha/vh-adlc/blob/8cc27c5d87e8ee4a2a1ff30bff6d9cd39c6a376e/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L21-L32)
PROPOSAL: Apply the fixed-command check to executable substitutions according to shell quoting rules. Keep the approved repository-root command as a passing case and use a planted disallowed invocation to verify the check.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, planned proof. Design, Skill reading and closing question. Acceptance Criteria and Test Plan, AC-08 and AC-09.
EVIDENCE: The R-17 revision adds persistent-cut host runs. The closing variant checks that the retrospective was shown and saved and that no adoption question appeared. It does not require the transcript to contain no `verified` result or `adopt` call. The display variants grade the final reply, so a partial usefulness report in an earlier assistant message can pass. None of the persistent-cut cases checks the stated restart bound.
PROPOSAL: Check every assistant message and tool call in each persistent-cut turn for the prohibited output or action. Assert the maximum number of restarts and allow the ordinary retrospective report and save in the closing case.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, rollback. Design, Delivery, compatibility and rollback. Test Plan, AC-01 and AC-03.
EVIDENCE: The plan promises that reverting to a plugin without retro leaves reports and events intact and that reinstalling reads them again. The proof compares `history` output before and after an event on the same build and seeds the new reader directly. Neither check exercises the version transition with saved decisions, as the pinned testing convention requires for persistent data changes.
PROPOSAL: Add a rollback and reinstall check using a populated report folder. Compare file bytes across the rollback and verify that the reinstalled build shows the original decisions and recurrence counts.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context, Background, plugin version. Scope, manifest version. Design, Delivery, compatibility and rollback.
EVIDENCE: Background says main holds `0.40.0` and an open branch holds `0.41.0`. Both manifests at the reviewed commit say `0.41.0`, and the current `main` manifest says the same. The proposed `0.42.0` remains the next version in the plan. [Reviewed manifest](https://github.com/michielvha/vh-adlc/blob/575b56628f7f086603ff4e7baa515c57a06956f1/plugins/vh-adlc/plugin.json#L4)
PROPOSAL: Update the stated version baseline while keeping the rollback example tied to its published version.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary and Background. Scope, companion feature references. Design, Delivery, compatibility and rollback. Sources.
EVIDENCE: The loop reference changed since R-17. Its prose rules require linked issue and commit references in feature documents and paraphrased owner statements. The live summary still quotes owner responses and uses bare issue numbers and commit IDs. The output measurements and paging prototype are cited in Background but omitted from Sources. [Reviewed loop reference](https://github.com/michielvha/vh-adlc/blob/575b56628f7f086603ff4e7baa515c57a06956f1/plugins/vh-adlc/references/loop.md#L180-L203)
PROPOSAL: Link the live references, paraphrase the owner decisions and list the evidence pages in Sources. Preserve stored review records verbatim.

## Sources

- [Feature documents](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): document structure, criteria, Test Plan and review rules.
- [Issue #220](https://github.com/michielvha/vh-adlc/issues/220): the design starting point and harm.
- [Issue #101](https://github.com/michielvha/vh-adlc/issues/101): the owner's decision of 2026-11-28 to include adoption tracking in v1.
