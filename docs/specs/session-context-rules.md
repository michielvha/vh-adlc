---
status: in-progress
status_description: "Built; R-9 returned all seven criteria as met at f805ab4a. Being shipped on the owner's request of 2026-12-29."
issue: null
branch: feat/session-context-rules
goal: "A session run through the loop does one bounded job and then ends, hands off before a long idle wait instead of resuming later, and anyone can measure on their own host what sessions carried."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - docs/concepts/how-the-loop-works.md
  - docs/concepts/orchestration.md
  - docs/user-guides/orchestrating-sessions.md
  - docs/user-guides/configuring-a-repository.md
  - docs/internal/evidence/session-usage/measure.py
  - tests/vh-adlc/session-usage.test.ts
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
---

# Plan: Session context rules

One section of three rules in the loop reference, two replaced sentences in the orchestration reference, a
resume that runs one step, a guide section on the host's own ceiling, and the measurement script with a test. No
command, no gate and no loop setting changes.

## Context

### Owner summary

Several sessions stopped at a usage limit in the week of 22 December. The measurement in
[where sessions spend their tokens](../internal/analysis/session-usage-2026-12-25.md) looked at where the
tokens of 61 sessions on one host went. It cannot say what made a particular session hit its limit. It does
show what the sessions were made of: 97 percent of all tokens are the conversation read again from the
cache on a later call, which is 68 percent of the usage when each token class is weighted by its published
price ratio. Sessions that reached twenty calls held 196,000 tokens there at the median; half of all
sessions peaked above 386,000 and a tenth above 958,000. The sessions that stayed open for more than four
hours are 88 percent of the weighted usage.

This feature writes three rules into the loop reference. Do one bounded job per session and start the next
job in a fresh one. Before a wait you know will be long, hand off through the path that already exists
instead of leaving the session open. While working, wait in one call and keep output short. Two
sentences of the orchestration reference are replaced: a sub-session that has finished its one operation is
suspended at once so that the next step starts fresh, and an owner question follows the same suspension rule as
every other wait. A sub-session reports a long wait at once, and is suspended when that rule says so.

Saying "continue" changes most for you. Today resume runs one step after another in the same session until it
needs you. From now on it runs one step, ends, and gives you the exact command for the next one, which you
start in a fresh session. Under an orchestrator you start nothing: it closes the finished session at once and
starts the next step in a fresh one, unless that step needs your answer, your acceptance or your request to ship.

Nothing enforces the rules. The host has its own setting that compacts a conversation at a chosen size; the
guide says where that setting is and gives a pilot value of 400,000 tokens. A session
cannot read its own size, so the rules are written around jobs and waits, which a session can see, and the
host setting holds the size.

The numbers that argue for this are a model on one week of one host, not a trial: handing over whenever a
call was above 400,000 would have meant 57 handovers and about 36 percent less weighted usage. The rules
here do less than that model, because they hand over between jobs only.

The script that printed the numbers is kept and tested. Running it again in two weeks shows whether
sessions got smaller. It cannot show whether a rule was followed; a look at a few handoff notes or ledger
entries can. Both are planned and neither is a criterion.

Excluded: a handover in the middle of a job, any command that reads a session's size, any change to the
orchestrator's own life, Codex measurement, and what a session holds at its first call.

Acceptance authorises implementing this document on a feature branch. It does not authorise changing any
host's settings, pushing or merging.

### Background

Harm. The owner and any adopter who runs long sessions: sessions ended at a usage limit in the middle of
their work, several in one week. Nothing in the procedure ends a session or keeps it small.

The simplest alternative without machinery is this document: rules, and a pointer to a host setting. It
leaves unsolved a single job that is itself too long, and a rule that is read and not followed.

Native feature check. The Claude Code documentation, read by the author on 2026-12-25 (Sources), describes
an auto-compact window that a user can set, with a default it calls `auto`. The independent review did not
read those pages. Codex was not checked for an equivalent setting; its rollout files on the measured host
record a context window, which is not the same thing. So the guide names the Claude Code setting only after
the implementer has seen it take effect, and says for any other host that no setting was verified.

What the measurement supports (61 Claude Code transcript files with three or more calls, 8,634 calls, 22 to
25 December, one host; a resumed session is one file, and a subagent's own usage is not counted):

- Cache reads are 97.1 percent of all tokens and 67.6 percent of weighted usage.
- Among the 53 sessions that reached call 20, the context there is 196,136 at the median. Peaks are 386,186
  at the median and 958,724 at the 90th percentile.
- The 32 sessions of 80 calls or fewer are 8.8 percent of weighted usage; the 28 that span more than 4 hours
  are 87.9 percent; the 15 with more than 8 owner or peer messages are 55.9 percent.
- 142 calls followed a gap of more than 60 minutes between recorded calls. The cache those calls wrote is
  15.0 percent of weighted usage. The 133 calls that wrote more than half of their context again came after
  a gap of 98 minutes at the median. That is an association with the gap, not a measured cache lifetime.
- Calls that waited or polled are 563 of 8,634 and 6.3 percent of weighted usage. Tool results over 20,000
  characters are 38.8 percent of all tool-result characters.
- Paths that match vh-adlc's procedures and conventions pages are 1.7 percent of the tool-result characters
  the estimate carries forward. It is a pattern on paths and ignores compaction.

Today's text:

- `plugins/vh-adlc/references/loop.md` has no rule about session length. Its capacity section
  (`loop.md:55`) checks disk, memory and load.
- `plugins/vh-adlc/references/orchestrate.md:264` (S-73) suspends a sub-session after two status passes
  without runnable work or 24 hours, or as the project's `Suspend after` sets.
- `plugins/vh-adlc/references/orchestrate.md:278` (S-79) suspends a sub-session on every owner question at
  once, which disagrees with S-73 (finding 4 of the
  [core review](../internal/analysis/loop-core-review-2026-12-25.md)).

## Scope

In scope:

- A section `Keep a session to one job` in the loop reference with the three rules in Design.
- S-73 and S-79 of the orchestration reference replaced.
- `vh-adlc-resume` runs one step and ends, where it ran step after step until it needed the owner.
- The capacity section of the loop reference sends a long wait to the new rules.
- A section in the configuration guide on the host's compaction ceiling.
- The measurement script at `docs/internal/evidence/session-usage/measure.py`, with a test.

Out of scope:

- Handing unfinished, runnable work to another session because of its size. The orchestration reference
  suspends only a session without runnable work, and the authority reference lets a fresh session take a
  feature over without the owner only after such a suspension.
- Replacing an orchestrator because of its size.
- A command, hook or setting of the plugin that reads a session's size or stops a session.
- Measuring Codex sessions.

Not handled: a job that is itself longer than the host's ceiling; the host compacts it.

Not handled: suspending an orchestrated sub-session at the start of a known long wait. It reports the wait at
once, and S-73 decides when it is suspended, so with the default it can stay open through a 90-minute wait
(R-2 F-01).

Not handled: a project procedure that hands one operation straight to the next, as Stackweaver's hands
implement to ship. A project's own rule applies beside these, and changing it is that project's decision.

Not handled: a rule that is read and not followed; the second measurement and a sample of handoffs are how
the owner finds out.

## Design

### The loop reference

A new section, `## Keep a session to one job`, stands after `## Check host capacity before any fan-out`.
It opens with the reason in two sentences: every model call sends the whole conversation again, so each call
costs more the longer a session has run. Then three rules, each exactly these sentences:

1. `Do one bounded job in a session: one operation on one work item, or one investigation, review or batch. When the job is reported, the session's work is over; the next job starts in a fresh session that reads the feature document, the ledger or the handoff note.`
2. `Before a wait you know will last more than an hour, for an owner's answer, a merge, a release or a long job, do not keep the session open for it: a standalone session reports where the work stands and ends, and an orchestrated sub-session reports the wait to its orchestrator, which suspends it under its own rules.`
3. `While a job runs, wait for it in one call that returns when it finishes or when your next required check is due, and ask commands for the part you need, the failing lines, a count or a summary, instead of their whole output.`

A closing sentence: `None of this is a new authority: a fresh session passes the feature writer entry and the handoff rule like any other, and a job that is not finished is not handed over because of its size.`

A job is finished at the operation's own report. Within implement that is the end of the operation, not each
task: the tasks of one feature are one job, and the host's ceiling bounds it. A check that an operation's own
procedure asks for is part of that operation: when ship finds the implementation review stale, the new review it
obtains is part of ship, and ship goes on in the same session.

The capacity section before it says to report each blocked line to the owner `and wait for them to free space or
load`. Those words become `. Work goes on once they have freed space or load; a long wait follows [Keep a session to one job](#keep-a-session-to-one-job)`.

### The resume skill

In `skills/vh-adlc-resume/SKILL.md`, the sentence that starts `Carry on step by step` is replaced by this text:

```text
Run that one step, then end the session's work: run `next` once more and report what it names. When it names
an operation that needs nothing from the owner first, give the exact command that starts it in a fresh
session. For an owner decision, an owner acceptance or `ship`, say what the owner has to do and give no
command that presumes it. For `none`, say that nothing is left. An orchestrated sub-session sends the same
report to its orchestrator.
```

Reading where the feature stands and running that one step count as one job. The table above the sentence keeps
its stops for the owner. Fresh sessions cost a restart: in the measurement a session holds 76,000 tokens at its
first call and about 196,000 once it has read its working set, and the next step needs that set anyway.

`docs/reference/operations.md` (`vh-adlc-resume`) says under `It stops` that it stops after one step, and
`docs/concepts/how-the-loop-works.md` says that resume runs the next step and names the one after it.

### Telling operators

This breaks a habit: one "continue" no longer carries a feature through several steps. The commit that changes
resume has the subject `feat(vh-adlc): resume runs one step; start each next step in a fresh session`, because the
release changelog is built from commit subjects. `docs/reference/compatibility.md` gains a short section for plugin
0.66.0 that states the change and the action: start each next step in a fresh session with the command resume prints.

### The orchestration reference

### Required sentences

S-73 and S-79 replace the sentences with those IDs. Each is stated exactly in the reference, on one line, under
the section its heading names.

**Suspending** (`## Suspending`):

- S-73: Suspend a sub-session as soon as it has reported its one operation finished and its work item has a next step that needs nothing from the owner first, and any other once it has had no runnable work at two status passes in a row or for 24 hours, whichever comes first, unless the project procedure sets another `Suspend after`; waiting on another work item's merge, an owner answer, an exclusive resource's turn or a plugin release all count.
- S-79: An owner question joins the batched owner questions and the status pass table at once, and its sub-session is suspended like any other session without runnable work, under the rule above.

"The rule above" is S-73 with the project's `Suspend after`. The first half of S-73 is new. Without it a
sub-session that finished `tasks`, with `implement` ready to run, would not count as idle, and a fresh session
could not take the feature over without the owner. Suspending it first makes the existing orchestration handover
apply, with every check that handover already has, so no authority changes. The glossary row `Runnable work` gains
the sentence `A sub-session that has reported its one operation finished has none.` Nothing else in the reference
changes: no new ID, no change to Close-out, and nothing about the orchestrator's own session.

`docs/concepts/orchestration.md`, `docs/user-guides/orchestrating-sessions.md` and the configuration guide say in
their own words that a sub-session is also suspended as soon as its one operation is finished.
[Orchestration relay and stop rules](orchestration-relay-and-stop-rules.md) adds sentences to the same section
without touching S-73 or S-79. This feature is implemented first, because that document rewrites S-20, S-71 and S-84,
which the [work item lifecycle](work-item-lifecycle.md) has since retired, and it needs a revision before
anyone can build it. That revision then starts from the wording above.

### The guide

`docs/user-guides/configuring-a-repository.md`, under Orchestration, gains a section `Hold a ceiling on
session size`. It says in three sentences what the measurement found and links the analysis and the
script with its command. For Claude Code it names the setting that the implementer has set and seen take
effect on a supported host, with a pilot value of 400,000 tokens, and records the client version it was
seen on. In the model that value keeps most of the saving of 300,000 with fewer than half the handovers.
"Take effect" means that the same client and model compacts at another size than it does without the setting,
or that the host reports the value as the one in use; compaction near 400,000 alone proves nothing, because
that is also the documented default on some models.
For every other host it says that no equivalent setting was verified. If the implementer cannot make the
setting take effect, the section says so and names no setting.

### The measurement

`docs/internal/evidence/session-usage/measure.py` needs Python 3 and nothing else. It reads
`~/.claude/projects` or the directory given with `--root` and prints totals only. `--since YYYY-MM-DD` keeps
the sessions whose first counted call is on or after that day in UTC. Its header states what a session is,
how calls are counted and what the handover table assumes. On an input with no session of 20 calls it
prints the totals and says which figures are not available, and exits 0.

Running it on another host shows the method. It does not reproduce the numbers above, which come from
transcripts that are not in the repository.

### Upgrade and rollback

Text only. A session on an older plugin reads the older reference. Rolling back means reverting the loop
section and S-79 together; a host setting an owner changed is reverted by that owner. The plugin version
moves by one minor in all three manifests: portable, Claude and Antigravity.

## Acceptance Criteria

- [x] AC-01: The loop reference has the section `Keep a session to one job` after the capacity section, with
      the three rules and the closing sentence in the words Design gives, and nothing in the reference
      exempts an operation from them.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-02: The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their
      earlier wording is gone, no sentence there says that an owner question always suspends its sub-session,
      and the two orchestration guides and the configuration guide agree with S-73.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-03: The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting
      only together with the client version it was seen to take effect on and the value 400,000, or says
      that none was verified, and links the analysis and the script.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-04: Run on a fixture of three small transcripts, the measurement script exits 0 and prints the
      fixture's session count, call count, four token classes and count of calls after a gap of more than 60
      minutes, and prints no text taken from the fixture's tool inputs or tool results.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-05: The three plugin manifests carry the same version, one minor above the version on the default
      branch where the feature branch left it.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-06: `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the
      command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to
      a further operation, and the operations reference and the loop concept page say the same.
      Evidence: R-9 returned `met` at `f805ab4a`.
- [x] AC-07: The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and
      what to do instead, and the commit that makes the change has the subject Design gives.
      Evidence: R-9 returned `met` at `f805ab4a`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Two parts. `tests/vh-adlc/check.test.ts`: the heading stands once in `references/loop.md` after `## Check host capacity before any fan-out`, and each of the three rule texts and the closing sentence stands once inside that section; it fails on the reference at `ef792b46` and on a section with one rule reworded. A written read-through by the implementation reviewer of `references/loop.md`, whose capacity section must send a long wait to these rules, and of the spec, tasks, implement, review and ship skills, where the stale review ship obtains counts as part of ship: no sentence tells an operation to continue with another job in the same session or to keep a session open for a long wait; a sentence such as "implement continues with the next feature in the same session" fails it. |
| AC-02 | `tests/vh-adlc/check.test.ts`: this document is added to the list `requiredSentences` reads, after the session-hygiene document; the parsed IDs of this document are exactly S-73 and S-79; the active wording of each is this one and stands under `## Suspending`; the former wording of each is in the superseded list and absent from the reference; the existing exact-line checks are updated. It fails on the reference at `ef792b46`. A read-through by the implementation reviewer of `## Suspending`, the handover in `references/authority.md` and the three guides: no other sentence says an owner question suspends at once, and in the case where an orchestrated sub-session has finished `tasks` on a claimed feature and `implement` is next, the texts lead to suspension, archive and a fresh session without an owner question, while a next step of owner acceptance or `ship` leads to an owner question. |
| AC-03 | `tests/vh-adlc/check.test.ts`: the heading stands once under Orchestration and the section links `session-usage-2026-12-25.md` and `measure.py`. A written manual procedure, recorded in the criterion's evidence: on a supported Claude Code version, set the documented setting to 200,000 and see a session compact near that size, where the same client and model without the setting does not, or read the value in use from the host; then set 400,000, and name the setting and that version in the guide; when it cannot be observed, the guide says none was verified. A read-through fails a guide that names a setting without a version. |
| AC-04 | `tests/vh-adlc/session-usage.test.ts`: writes three JSON Lines transcripts (one repeats a request ID, one has a 90-minute gap, each tool input holds the marker `MARK-IN` and each tool result `MARK-OUT`), runs `python3 -I` on the script with `--root`, and asserts exit 0, `sessions: 3`, the call count with the repeated request counted once, the four class totals, `calls after more than 60 minutes idle: 1`, and that neither marker is in the output. `python3` is required: the test fails when it is missing. |
| AC-05 | The existing parity case in `tests/vh-adlc/check.test.ts` holds the three manifests equal. A recorded one-time check compares `plugins/vh-adlc/plugin.json` at the head with the same file at the merge base with `origin/main`: the minor is one above and the patch is zero, and an unreadable base fails it. It is no permanent case, because on `main` it would compare the version with itself. |
| AC-06 | `tests/vh-adlc/check.test.ts`: the new resume text stands once under `## Continue` of the skill and `Carry on step by step` is gone; it fails on the skill at `3806d8a8`. A read-through by the implementation reviewer of the resume skill, the operations reference and the concept page: a sentence such as "then run the step after it" fails it. The reviewer also applies the text to five results of `next`: `implement` gives a command, and `owner decision`, `owner acceptance`, `ship` and `none` give none. The rule's effect on a live session is not tested. |
| AC-07 | `tests/vh-adlc/check.test.ts`: the compatibility reference has one section that names plugin 0.66.0 and `vh-adlc-resume`, and the implementation reviewer confirms that it tells operators to start each next step in a fresh session. A recorded `git log --format=%s` of the feature branch shows the subject on the commit that changes the skill. |

## Tasks

- [x] T1 `tests/vh-adlc/session-usage.test.ts`, `docs/internal/evidence/session-usage/measure.py` - the fixture test of the Test Plan, seen failing once with the idle count or a marker check broken on purpose, because the script may already meet it; the script changes only where the test shows a gap; `bun test tests/vh-adlc/session-usage.test.ts` passes (AC-04)
      Evidence: `bun test tests/vh-adlc/session-usage.test.ts` passes (1 case) on the unchanged script, which met the
      fixture already. It failed with the idle threshold changed to ten hours (`idle: 0`), and again with the script
      made to print tool inputs (`MARK-IN` found) and tool results (`MARK-OUT` found); the script was restored after each.
- [x] T2 `tests/vh-adlc/check.test.ts` - the loop section case: heading once and after the capacity section, three rules and the closing sentence once inside it; fails on the current reference and on a copy with one rule reworded (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts -t "session context"` failed on the reference at the claim commit with
      `the heading does not stand once`. The case holds its own copy with one rule reworded, which T3 lets it reach.
- [x] T3 `plugins/vh-adlc/references/loop.md` - the section `Keep a session to one job` in the words of Design; T2 passes (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts` gives 125 pass, 1 fail; the session case passes, with its reworded copy
      failing as it should. The failure is the version check, which T8 satisfies.
- [x] T4 `tests/vh-adlc/check.test.ts` - this document added to the list `requiredSentences` reads after the session-hygiene document, its IDs exactly S-79, the former S-79 superseded and the exact-line check moved to the new line; fails on the current reference (AC-02)
      Evidence: `bun test tests/vh-adlc/check.test.ts` on the unchanged reference fails the new case and nine other sentence
      cases, which all report S-79 as missing. The exact-line check for S-79 needed no edit: the session hygiene case reads
      the latest wording of each ID, so it moved to the new line by itself.
- [x] T5 `plugins/vh-adlc/references/orchestrate.md` - S-79 replaced under Suspending; T4 passes (AC-02)
      Evidence: `bun test tests/vh-adlc/check.test.ts` gives 127 pass, 1 fail; every sentence case passes. The failure is the
      version check, which T8 satisfies. `docs/concepts/orchestration.md` and the orchestration guide already describe
      suspension by the two-pass or 24-hour rule and needed no change.
- [x] T6 `tests/vh-adlc/check.test.ts` - the guide section case: heading once under Orchestration, with links to the analysis and the script; fails on the current guide (AC-03)
      Evidence: `bun test tests/vh-adlc/check.test.ts -t "ceiling section"` failed on the guide at the claim commit with
      `the heading does not stand once`.
- [x] T7 `docs/user-guides/configuring-a-repository.md` - the section `Hold a ceiling on session size`, written after the manual procedure of the Test Plan has run, with the client version it was seen on or the sentence that none was verified; T6 passes and the procedure's result is recorded as evidence (AC-03)
      Evidence: the manual procedure ran on 2026-12-29 with Claude Code 2.1.358 and `claude-opus-4-8`, from an empty
      directory, as `claude -p "/autocompact" --setting-sources project,local --settings <json> --output-format json`
      (no model call, cost 0). The host reported `auto (400k tokens)` for `{}`, `200k tokens (from settings)` for
      `{"autoCompactWindow":200000}` and `400k tokens (from settings)` for `{"autoCompactWindow":400000}`. With
      `--setting-sources user` it reported the owner's existing 400000 `(from settings)`; `~/.claude/settings.json`
      had the same hash before and after. So the value is verified as the one in use; no session was filled to watch
      compaction. The guide has no Orchestration heading of its own, only the one inside its fenced example, so the
      section stands after that example, and the T6 case, which had assumed such a heading, was corrected to say so.
      `bun test tests/vh-adlc/check.test.ts` then gives 128 pass, 1 fail, the version check that T8 satisfies.
- [x] T8 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - all three one minor above the merge base with patch zero; the one-time comparison is recorded as evidence and `bun test tests/vh-adlc --parallel --timeout 60000` passes, apart from failures shown to exist on the base (AC-05)
      Evidence: on 2026-12-29 all three manifests went from 0.65.1 at the merge base `3806d8a8` to 0.66.0.
      `bun test tests/vh-adlc --parallel --timeout 60000` on this tree gave 5869 pass, 11 skip, 203 fail, 36 errors on a
      Mac under load from a virtual machine. None of the failures is in `check.test.ts` or `session-usage.test.ts`. The 29
      failing files were run at `3806d8a8` (163 fail). Names that failed only on this tree were rerun with the bump
      committed, and the 18 that still differed all passed when run one at a time. `scout/moved.test.ts` fails on the base
      too; main has its fix.
- [x] T10 `tests/vh-adlc/check.test.ts` - the resume case, the compatibility case and the case that holds this document's IDs at S-73 and S-79; all fail on the current files (AC-02, AC-06, AC-07)
      Evidence: `bun test tests/vh-adlc/check.test.ts` on 2026-12-29 gives 120 pass, 12 fail, all on the unchanged files.
      The resume case reports that the one-step text is missing and that the skill still carries on step by step, the
      compatibility case finds no section, and the S-73 and S-79 case and the sentence cases report S-73 as missing.
- [x] T11 `plugins/vh-adlc/references/loop.md` - the capacity section sends a long wait to the new rules; `bun test tests/vh-adlc/check.test.ts` shows no failure except the cases of T10 (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/host-capacity.test.ts` on 2026-12-29 shows the same
      12 failures as T10 and no others.
- [x] T12 `plugins/vh-adlc/references/orchestrate.md`, `docs/concepts/orchestration.md`, `docs/user-guides/orchestrating-sessions.md`, `docs/user-guides/configuring-a-repository.md`, `tests/vh-adlc/check.test.ts` - S-73 replaced, the glossary sentence added, the three guides in agreement and the guide's pinned text updated; the sentence cases pass (AC-02)
      Evidence: the session hygiene glossary case, changed first to expect the added sentence, failed on the unchanged
      reference. `bun test tests/vh-adlc/check.test.ts` on 2026-12-29 then gives 130 pass, 2 fail: the resume and
      compatibility cases that T13 satisfies.
- [x] T13 `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `docs/reference/operations.md`, `docs/concepts/how-the-loop-works.md`, `docs/reference/compatibility.md` - resume runs one step, and the three pages say so, in one commit with the subject Design gives; the other cases of T10 pass and `git log --format=%s` is recorded (AC-06, AC-07)
      Evidence: `bun test tests/vh-adlc/check.test.ts` on 2026-12-29 gives 132 pass, 0 fail. `git log --format=%s` on the
      feature branch shows `feat(vh-adlc): resume runs one step; start each next step in a fresh session` on the commit
      that changes the skill. `docs/get-started/first-feature.md` said that resume continues from the next step; it
      changed in the same commit.
- [x] T14 `docs/specs/session-context-rules.md` - merge `origin/main`, repeat the version comparison of AC-05 against the new merge base, and run `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/session-usage.test.ts tests/vh-adlc/scout/moved.test.ts` with no failure (AC-01 to AC-07)
      Evidence: on 2026-12-29 `origin/main` at `5977871f` was merged in `62e5cc2f`; it is the new merge base, and all three
      manifests read 0.65.1 there and 0.66.0 at the head. The three files give 136 pass, 0 fail. A serial run of these and
      the other test files that read the changed references (25 files) gave 534 pass, 9 fail, all in
      `loop/owner-asks-live.test.ts`, which this branch does not change and which fails the same nine cases at `5977871f`.
      With `TMPDIR` set to its resolved path, 27 pass and 1 fails on both, on a `SHLVL` variable the case does not allow.
      The full suite was not run here; CI runs it on the pull request.

## Open Questions

None.

## Deferred

- D-01: Suspend an orchestrated sub-session at the start of a known long wait. From: R-2 F-01, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `ef792b46` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI, read-only and without network: 13 should-fix, 1 nit. The reviewer did not read the three documentation pages in Sources and did not run the measurement script. |
| 2026-12-29 | R-1 | spec | `8aae83f1` | n/a | n/a | accepted by owner |
| 2026-12-29 | R-2 | spec | `82e3157f` | gpt-6.2-sol | procedural | Advisory scoped pass on the build order, run by hand through the Copilot CLI because the Codex allowance was used up; the event log names the model in every call: 4 should-fix. |
| 2026-12-29 | R-2 | spec | `30bf6a09` | n/a | n/a | accepted by owner |
| 2026-12-29 | R-3 | implementation | `25e74aef` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI because the Codex allowance was used up, in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call: AC-01 not met, AC-02 to AC-05 met, 1 should-fix. |
| 2026-12-29 | R-4 | spec | `e00e9bb8` | gpt-6.2-sol | procedural | Advisory scoped pass after R-3, run by hand through the Copilot CLI because the Codex allowance was used up; the event log names the model in every call: 4 should-fix. |
| 2026-12-29 | R-4 | spec | `972985de` | n/a | n/a | accepted by owner |
| 2026-12-29 | R-5 | implementation | `6c8c4fe4` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI because the Codex allowance was used up, in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call: AC-01 to AC-07 met, 1 should-fix. |
| 2026-12-29 | R-6 | implementation | `e41eadfd` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI. The dispatch did not permit the test runs, so AC-05 is met and six criteria are not verified; no finding. |
| 2026-12-29 | R-7 | implementation | `e41eadfd` | gpt-6.2-sol | procedural | Rerun of R-6 with the tests permitted: five met, AC-02 not met, AC-03 not verified. |
| 2026-12-29 | R-8 | implementation | `f805ab4a` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI after the correction for R-7: six met; AC-03 not verified, because the dispatch did not permit reading the host setting; no finding. |
| 2026-12-29 | R-9 | implementation | `f805ab4a` | gpt-6.2-sol | procedural | Rerun of R-8 with that reading permitted: all seven met, no finding. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, The orchestration reference; AC-02 and its Test Plan row
EVIDENCE: Adding this draft to `requiredSentences()` as written throws before any reference check runs. `tests/vh-adlc/check.test.ts:565-625` requires `### Required sentences`, section labels in a specific format, and exactly two digits in an ID. This draft has none of those three prerequisites for S-100 through S-102. Also, the sentence AC-02 removes is already active as S-79 in `orchestration-session-hygiene.md:189`; keeping it fails AC-02, and deleting it without amending that ID fails the existing required-sentence and exact-line checks at `check.test.ts:716-726,844-850`. The planned relay-and-stop feature adds S-95 in the same section but does not replace S-79; landing it first does not resolve either failure.
PROPOSAL: Declare S-79 as a replacement under the parser's supported heading and section labels. If genuinely new sentences remain, use free supported IDs or explicitly extend and test the parser alongside them; assert the expected parsed IDs, exact active lines and rejection of superseded S-79.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 and its Test Plan row; Design, The loop reference
EVIDENCE: Design gives seven rule sentences, not eight: two each for rules 1 and 2, and one each for rules 3 through 5. The report sentence is separate. A reference with all seven in the new section and the report sentence under `## 5. Report` meets AC-01 but cannot satisfy the row as written. Conversely, all the strings could be present while a later paragraph exempts implementation from handover entirely.
PROPOSAL: Name the seven rule sentences and the separate report sentence, and check each in its own section. Keep the exact-text guard if exact wording is the contract, but add a bounded read of the surrounding instructions for contradictory exemptions, not another string pin.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, The measurement; AC-04 and its Test Plan row
EVIDENCE: The retained script cannot complete the proposed small-input proof as specified. `measure.py:131-154` drops files with fewer than three deduplicated calls and calls `statistics.median` on an empty list if no file reaches call 20. Even with 20 calls, `:161-164` raises if no session crosses any one of the three thresholds. A valid small dataset can print the four totals and then exit before the requested idle count. Skipping when Python is missing permits a green suite without evidence; the pinned testing convention explicitly rejects that pattern. The proposed result marker also would not catch a script that dumps tool inputs but not results.
PROPOSAL: Define successful small-input output, marking unavailable statistics as such, and require zero exit status plus the stated totals on a fixture below call 20 and the thresholds. Run the proof with Python available and independently mark tool input and result so a leak from either fails.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary; Design, The loop reference rules 1-3 and report step; The orchestration reference
EVIDENCE: At a task commit with more work immediately runnable, rule 2 can say to hand over, but orchestration defines suspension as a worker without runnable work and normally starts its replacement only after a blocker clears (`orchestrate.md:25-27,264-276`). The planned S-20/S-83/S-84 preserve the distinction between a live worker continuing in its slot and a suspended one going through admission. Neither design says how a context-only handover of runnable work enters that path, and `authority.md:276-294` permits the no-new-owner-approval writer transfer only for a verified suspension by the same orchestrator. Standalone implementation also says to take each unchecked task through Finish; the report's “direct continuation” exception does not say whether that overrides a context handover.
PROPOSAL: Name the exact checkpoint where the operation yields and which instruction wins there, distinguishing a next job from unfinished work. For runnable workers, specify an authorized replacement path and its admission, preservation and writer checks, or explicitly limit the worker rule to the existing suspension and owner-directed handoff paths and align the promised outcome.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Today's text; Design, rules 3-4 and S-100/S-101; AC-02
EVIDENCE: S-101's “otherwise after two status passes” does not preserve S-73's “two passes or 24 hours, whichever comes first,” or the project's `Suspend after` override. Status passes default to at least every two hours while coordination is active; the interval is configurable, not a guarantee of a pass or a minimum time to suspension (`orchestrate.md:150,264,395`). S-100 also promises immediate suspension, although Close-out can require leaving a worker open, and planned S-94 keeps a stopped worker's slot until the cause clears. Planned S-95 already owns how a permitted worker keeps its handoff current. Finally, planned S-97 requires acceptance of a claimed feature in its owning session: archiving that session until the acceptance arrives gives the owner nowhere to supply the answer under the stated rules.
PROPOSAL: Put the timing and precedence in one suspension rule: what qualifies for immediate initiation, what uses the existing configurable fallback, and when Close-out or the stopped-session rule prevents completion. Reuse S-95 rather than restating note maintenance, and say where an owner can answer before archiving any session that must receive the answer itself.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The orchestration reference, S-102
EVIDENCE: “Stops steering once the owner has started it” permits a replacement to begin admissions before the outgoing orchestrator stops, and permits the old orchestrator to keep growing while the owner is away. The reference permits one active orchestrator per host by default and says a persistent Goal resumes the old session (`orchestrate.md:32,111-113,224-253`). The planned relay-and-stop S-96 can also wake the old orchestrator. The stale-orchestrator analogy omits the existing branch for hosts where the replacement cannot message the original workers (`orchestrate.md:322-324`). A ledger update alone neither transfers those workers nor extends same-orchestrator writer authority.
PROPOSAL: Define an observable cutover: snapshot live workers and pending actions, stop old steering and arrange that old Goal turns or wake-ups cannot resume it, then have the owner start the replacement and the replacement reconcile before admitting or messaging. Reuse the host-scoped worker procedure and retain its approval and writer checks; if the replacement never starts, leave the workstream visibly paused.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Design, The loop reference rationale and rules 2-3; Open Questions, Q1
EVIDENCE: `measure.py:89-135,147-164,176-218` counts assistant `message.usage` once per file per `requestId` (falling back to message ID), taking `input_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens` and `output_tokens` separately and weighting them 1, 1.25, 0.1 and 5. It treats each `ROOT/*/*.jsonl` file with at least three counted requests as a session, combines resumptions in the same file, does not stitch files or traverse nested worker logs, and classifies an Agent or Task invocation rather than attributing its child's usage. It uses reported input counts without identifying compaction and estimates carried characters by replaying non-meta tool results across all later calls, even after compaction. The cited sample counts, context percentiles, usage buckets and rounded handover table agree with the analysis, but 196,136 is a median among sessions reaching call 20, not a measured requirement; 97.1% is the raw token share, not subscription usage (67.6% under the script's weights). The 1.7% is a regex-classified share of estimated carried tool-result characters, not all context; 38.8% is the share of raw tool-result characters above the size threshold. The 6.3% is weighted usage for the wait-or-poll class, not its call share (563 of 8,634). The 142 gaps are gaps between recorded calls, and 15% is cache writes on those calls, not evidence that each rewrote its whole context. Neither the script nor the analysis supplies the claimed 3,700 tokens per call.
PROPOSAL: Correct the denominators and describe the cohort and counting limits where the owner makes the decision. Drop the unsupported growth rate and the 55-call inference, qualify the one-hour gap as an association, and distinguish observed usage-limit stops from an inference about what caused them.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Design, rules 2-3 and The measurement; Open Questions, Q1
EVIDENCE: The 57/133 handovers, 35.7%/40.4% savings and 8/16 break-even calls are modeled, not observed. `measure.py:178,220-234` triggers on a request already over the limit, charges a fixed rebuild plus a 2,500-output-token note, and carries the modeled context reduction forward even when the recorded input shrinks after compaction; it credits avoided input at the cache-read rate and does not identify natural breaks, repeated work or subscription-limit behavior. The analysis infers a working floor and prescribes a policy from associations in one host's four-day workload. The ceiling and one-hour boundary are choices evaluated or assumed by the model, and five tasks is an unmeasured guess. A second run of the script can compare usage distributions, but cannot tell whether the rules held: it does not identify handoffs, job boundaries or why separate files started.
PROPOSAL: Present the thresholds as pilot choices, not defaults established for every adopter, and qualify the savings with the actual simulation assumptions. For the two-week follow-up, compare aggregates with the script and use a small manual sample of handoff or ledger records if the owner wants adherence evidence.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Native feature check and Owner summary; Design, rule 2 and The guides; AC-01, AC-03 and Q1
EVIDENCE: The Claude Code auto-compact window, the conditional 400K default, the setting, command and environment variable rest on unverified external sources in this review. If the default differs, Q1 loses its default-alignment argument; if the override has a different name, range or semantics, AC-03 can require incorrect guidance even when the handover policy still makes sense. The Codex value of 475,000 is cited only to private rollout files; even if accurate, a reported model window does not establish an equivalent configurable compaction ceiling. AC-01 and AC-03 also hard-code 400,000 while Q1 offers 300,000.
PROPOSAL: Separate the chosen handover target from a verified native compaction threshold. Make the guide proof rehearse the effective setting on a supported host/model, or document that there is no equivalent verified setting there; when the owner answers Q1, carry that value through the summary, rules, guide, criteria and proofs together.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The loop reference, rules 2, 4 and 5; Context, Background
EVIDENCE: Two agents seeing 395,000 tokens at an ordinary break can both read the budget and make opposite choices about starting the next task; rule 2 supplies neither a decision bound nor an action when the first observed reading is already over. This does not require the excluded case of one long, indivisible investigation. Rule 4 has no branch for a finite wait timing out, no blocking primitive, or an earlier status-pass deadline; `orchestrate.md:150,236-242` still requires timely status passes and treats a timeout as unknown. Rule 5 says to use “the scratch directory,” but the orchestration scratch field is conditional and specific to handoffs, not a generic location for every loop operation (`orchestrate.md:270,396`). Exact wording does not make these actions checkable.
PROPOSAL: Give each instruction a trigger and observable end state: make the handover decision before starting the next bounded unit, name what to do on an over-limit or unreadable observation, wait only until completion or the next required deadline using the host's available mechanism, and prefer tool-side output bounds with a permitted private scratch location only when needed.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-02 and AC-03
EVIDENCE: Even with the parser fixed, `requiredSentences()` only builds the ID list; `missingSentences()` checks normalized substrings under headings, and `sentenceViolations()` detects superseded text, not a contrary paraphrase (`check.test.ts:129-135,581-663`). A reference could retain all the required lines and still say elsewhere that a worker waiting for an owner is never suspended. AC-03 similarly passes a guide saying “do not hand over” and listing `400,000` alongside an inoperative setting, and rejects a correct workflows guide using “start a fresh session” without the literal `hand over`.
PROPOSAL: Separate the structural guards from a bounded read-through of the operative reference and guide sections. Name a compliant paraphrase that passes the guide check and concrete contradictions that fail the read-through; neither check should be described as evidence that an agent obeys the rules.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: AC-05 and its Test Plan row; Design, Upgrade and rollback
EVIDENCE: The parity test establishes matching metadata and the change test establishes at most a different version (`check.test.ts:176-190,232-239`). Identical patch bumps in both manifests pass those checks but fail the required minor bump. The change test also returns without comparison when there is no package diff or when it cannot read the base, neither of which proves a new minor.
PROPOSAL: Compare both versions against the readable integration base immediately preceding this feature, and assert the specified minor increment as well as parity. Treat an unreadable base as missing proof, not a pass.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Background; Scope; Design, The loop reference and The orchestration reference
EVIDENCE: The stated harm is that several sessions hit usage limits mid-work in one week. The smallest response is one canonical loop instruction to finish a bounded job and hand off before a known long idle wait, using the existing owner/workstream handoff paths and the adopter's native compaction control where verified. The core review's finding 4 separately proposes a one-sentence change to the existing owner-question rule. The draft instead adds exact prose in multiple places, a universal numeric trigger, a five-task proxy, and a separate owner-mediated orchestrator cutover. The evidence does not distinguish the savings of those additions from the simpler rule. Retaining the local script serves the separate measurement goal and does not enforce session behavior.
PROPOSAL: Start with one canonical loop rule, amend S-79 in place, and point to existing handoff and host controls rather than restating them. Keep the reusable measurement separately; retain additional policy only where the document identifies a concrete case the simpler rule leaves unsolved.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context, Background; Design, The measurement and Upgrade and rollback
EVIDENCE: The cited capacity, report, suspension, owner-question and portable-handoff locations lead to the intended text. The small mismatches are in the surrounding descriptions: `--since` filters on the first counted request's UTC timestamp, not the session's independently recorded start, and the supplied reproduction command has no date filter. Removing only the new loop section also leaves the separately changed report sentence and orchestration rules in effect.
PROPOSAL: Describe `--since` by the timestamp it actually uses and distinguish running the method from reproducing the private cohort. Describe rollback as reverting the related reference edits together, with any adopter setting reverted separately by its owner.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, The loop reference rule 2 and The orchestration reference; Test Plan, AC-01 and AC-02
EVIDENCE: Rule 2 says an orchestrated worker does not stay open for a known wait over an hour, but defers suspension to S-73. At `plugins/vh-adlc/references/orchestrate.md:189-197`, S-73 waits for two status passes without runnable work or 24 hours, whichever comes first, unless the project overrides it. A worker can report a known 90-minute wait and remain open through the entire wait without violating S-73. The exact-text checks and read-throughs can still pass.
PROPOSAL: State which rule controls suspension for a known long wait. If S-73 still controls, narrow the promised outcome to reporting the wait promptly and suspending when S-73 permits it. Add the 90-minute case to the proof.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Upgrade and rollback; AC-05; Test Plan, AC-05; Tasks, T8 and T9
EVIDENCE: The plan bumps only the portable and Claude manifests. `tests/vh-adlc/check.test.ts:259-284` requires matching versions across those two and `.antigravity-plugin/plugin.json`. An implementation that makes exactly the two planned edits fails the full suite required by T9.
PROPOSAL: Bump all three manifests together and verify their version parity.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-05; Tasks, T8 and T9
EVIDENCE: The proposed permanent test compares the checked-out version with the merge base of the default branch. The checker also runs on pushes to `main` (`.github/workflows/ci.yml:5-9,38-44,89-93`). Once `main` contains the feature and the default-branch ref points to that checkout, the test compares the version with itself and rejects the correct bump.
PROPOSAL: Verify the exact minor bump once against the recorded feature fork commit. Keep the existing branch-aware version gate and manifest parity check in the permanent suite.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, The guide; AC-03 and its Test Plan row; Tasks, T7
EVIDENCE: Observing compaction after setting the pilot value to 400,000 does not show that the setting took effect. The cited analysis at `docs/internal/analysis/session-usage-2026-12-25.md:127-130` identifies a supported model configuration that reportedly compacts at 400,000 by default. On that configuration, an ignored setting could pass the rehearsal and be published as verified.
PROPOSAL: Observe a change from the same client and model's default using a distinct setting value, or inspect a host-reported effective override. If neither establishes that the setting works, keep the existing unverified outcome.

### R-3

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: not met
EVIDENCE: At `25e74aef`, the Bun case passed for the heading, all three rules and the closing sentence, and rejected the old reference and a reworded rule. I read `references/loop.md` and the spec, tasks, implement, review and ship skills. Those five skills do not direct a session to start another job after reporting. The capacity section at `references/loop.md:68-70`, however, tells the session to report blocked capacity and wait for the owner, with no exception for a known long wait. I also read `vh-adlc-resume/SKILL.md:45-61`, which tells the same session to run successive operations after reporting, contrary to the new rule.

CRITERION: AC-02 The orchestration reference states S-79 as Design gives it under Suspending, the earlier S-79 wording is gone, and no sentence there says that an owner question always suspends its sub-session.
VERDICT: met
EVIDENCE: At `25e74aef`, the Bun case passed for the active S-79, its placement and the absence of the former wording. It failed with the reference from `ef792b46`. I read `references/orchestrate.md:189-215`: the question enters the status table at once, but suspension follows the idle threshold or the project's `Suspend after`. No other sentence in the section makes the question an immediate suspension trigger.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: met
EVIDENCE: At `25e74aef`, the Bun heading and link check passed. I read the guide section and checked both link targets. The section names `autoCompactWindow`, Claude Code 2.1.358 and the 400,000-token pilot value. In an isolated directory, `/autocompact` on that client with Opus 4.8 reported `auto (400k tokens)` without the key, then `200k tokens (from settings)` and `400k tokens (from settings)` with the two overrides. This verified the active setting without making a model call or observing compaction itself.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: met
EVIDENCE: At `25e74aef`, `bun test tests/vh-adlc/session-usage.test.ts` passed. The Python process exited 0 and reported 3 sessions, 9 distinct calls, token totals of 45 uncached input, 450 cache write, 4,500 cache read and 45,000 output, and one call after more than 60 minutes idle. Neither tool marker appeared in stdout or stderr. In scratch copies, changing the idle threshold or printing either kind of tool content failed the corresponding assertion.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: The manifest parity case passed at `25e74aef`. `git merge-base HEAD origin/main` returned `3806d8a857eeb15c2caebdd798c4825e5bff57a7`. I read all three manifests with `git show` at both commits: each moved from 0.65.1 to 0.66.0.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Plugin 0.66.0 release notes
EVIDENCE: The new loop rule changes the operator workflow: after an operation reports, starting the next operation in the same session is no longer supported. The reviewed changes contain no release-note text that tells operators what to do instead.
PROPOSAL: Add release-note text telling operators to start the next operation in a fresh session and use the feature document, ledger or handoff note to pick it up.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, The resume skill and The orchestration reference; AC-06; Test Plan, AC-06; Tasks, T12
EVIDENCE: After an orchestrated resume finishes `tasks`, it can report `implement` as immediately runnable. Reporting it does not make the worker eligible for suspension under `plugins/vh-adlc/references/orchestrate.md:25-28,189-215`. The owner-free writer handover applies only to a worker the same orchestrator suspended and archived (`plugins/vh-adlc/references/authority.md:271-297`). The planned edit can pass AC-06's proof while the new worker still needs an owner handoff before its first write, contrary to the summary.
PROPOSAL: State when the orchestrator can start the next writer without the owner and when it must stop for a handoff. Add a proof scenario for an immediately runnable next operation on a claimed feature.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, The resume skill; AC-06; Test Plan, AC-06; Tasks, T10 and T12
EVIDENCE: The replacement requires an exact command for whatever `next` returns, but the pinned convention's `next` rules return `owner decision`, `owner acceptance` and `none`, and the existing resume table also stops before `ship` without an explicit request (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:45-58`). The exact-text check can pass even if resume invents a command for `none` or presents `ship` as authorized. The replacement also contains literal `+` and quote characters around the inline `next` token.
PROPOSAL: Give unambiguous replacement text that prints an invocation only for a runnable operation and otherwise reports the existing stop or required owner action. Check a runnable result and the owner-decision, acceptance, ship and none results.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, The loop reference; Test Plan, AC-01; Tasks, T11
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:81-86` directs ship to obtain a stale implementation review using the review skill, then continue shipping in the same session. That skill has its own record, commit and next-step report (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:66-82`). T11's capacity edit leaves this path unchanged, and Design does not say whether that review is a check within ship or a separate job that ends the session.
PROPOSAL: Define the stale-review path explicitly: either keep it as a check within ship without entering a second operation, or hand it off and resume ship in a fresh session. Name that path in the AC-01 read-through.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Telling operators; AC-07; Test Plan, AC-07; Tasks, T10 and T12
EVIDENCE: `.goreleaser.yml:53-65` confirms that the proposed `feat` subject qualifies for the generated changelog. But that subject only describes resume naming the next step; it does not explicitly tell operators to start the next loop operation in a fresh session, as R-3 F-01 requested. The fuller action is planned only for the compatibility page, and AC-07's proof would accept a page that mentions the three required terms but tells operators to continue in the same session.
PROPOSAL: Put the required operator action in the generated release-note text itself. Verify that the qualifying subject belongs to the commit carrying the change and that the compatibility page gives the same instruction.

### R-5

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun AC-01 check passed for placement and exact wording and rejected a reworded rule. I read `references/loop.md` and the spec, tasks, implement, review and ship skills. The capacity section sends long waits to the new rules, and the reference exempts no operation. None of those skills instructs a session to start another job or stay open for a known long wait. Implement's tasks are one job, and a stale review obtained by ship is a check within ship.

CRITERION: AC-02 The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their earlier wording is gone, no sentence there says that an owner question always suspends its sub-session, and the two orchestration guides and the configuration guide agree with S-73.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun AC-02 check passed for both exact sentences under Suspending and rejected the former wording. I read Suspending, the handoff in `references/authority.md`, the orchestration concept and user guide, and the configuration guide. A claimed feature whose `tasks` operation ends with `implement` ready is suspended and archived, then resumes in a fresh session without another owner handoff once the ledger and archive checks pass. Owner acceptance and `ship` go to the owner; the question is recorded at once, but it does not itself trigger immediate suspension.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun AC-03 check passed. I read the section and checked both link targets. It names `autoCompactWindow`, Claude Code 2.1.358 and the 400,000-token pilot. In disposable settings, `claude -p /autocompact` on 2.1.358 with Opus 4.8 reported `1m tokens (default for this model)` without the key, `200k tokens (from settings)` at 200,000 and `400k tokens (from settings)` at 400,000. This verifies the active setting, not a live compaction. The default differed from the guide's observation.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, `bun test tests/vh-adlc/session-usage.test.ts` passed in the targeted run. The test ran the real script with `python3 -I` on three transcripts and checked exit 0, three sessions, nine calls after deduplication, 45 uncached input tokens, 450 cache writes, 4,500 cache reads, 45,000 output tokens and one call after more than 60 minutes idle. Neither tool input nor tool result marker appeared in stdout or stderr.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun manifest parity check passed. `git merge-base HEAD origin/main` returned `5977871fde97d64d59ad8b53e4cd975d1de90046`. I read all three manifests with `git show` at both commits: each moved from 0.65.1 to 0.66.0.

CRITERION: AC-06 `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to a further operation, and the operations reference and the loop concept page say the same.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun AC-06 check passed for the exact replacement and rejected the former continuation wording. I read the resume skill, the operations reference and the loop concept page. None instructs the session to run a second operation. Applying the report rule to the five `next` results, `implement` gives the command for a fresh session; `owner decision`, `owner acceptance` and `ship` give the required owner action without a command; `none` says nothing remains. No live agent session was tested.

CRITERION: AC-07 The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and what to do instead, and the commit that makes the change has the subject Design gives.
VERDICT: met
EVIDENCE: At `6c8c4fe4`, the Bun AC-07 check passed. I read `docs/reference/compatibility.md`: from 0.66.0, resume ends after one step and operators start the next in a fresh session with the printed command when one is given. `git log --format=%s origin/main..HEAD -- plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` returned `feat(vh-adlc): resume runs one step; start each next step in a fresh session` for `89e32864`, the commit that changes the skill.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/user-guides/configuring-a-repository.md:122-126`
EVIDENCE: The guide says the Opus 4.8 automatic window is already 400,000 and pinning it only fixes that value. On Claude Code 2.1.358 with Opus 4.8 and disposable settings, `/autocompact` reported an automatic window of 1 million and an active configured window of 400,000. The pilot lowered the active window on this host.
PROPOSAL: Keep 400,000 as the pilot, but describe the automatic window as an observation rather than a fixed model default. Tell operators to compare their own automatic and configured windows.

### R-6

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, the read-through found the section immediately after capacity, all four passages in Design's words, and no operation exempted in the reference or the five skills. Ship's stale-review check stays within ship. The session denied the Bun run, so the exact-text guard and its reworded case were not observed.

CRITERION: AC-02 The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their earlier wording is gone, no sentence there says that an owner question always suspends its sub-session, and the two orchestration guides and the configuration guide agree with S-73.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, both exact replacements appear under Suspending and `git grep` found neither former sentence in the reference. The reference, handover rules and three guides send a finished `tasks` session with `implement` ready through suspension, archive and a fresh session once the handover checks pass. Owner acceptance and `ship` go to the owner without triggering immediate suspension. The session denied the Bun run, so the parser and superseded-wording assertions were not observed.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, the section names `autoCompactWindow`, Claude Code 2.1.358 and the 400,000-token pilot. Both link targets are tracked. The revised paragraph no longer treats 400,000 as a fixed automatic window. The session denied both Bun and the local `/autocompact` probe, so I did not observe the configured values or independently reproduce the reported host readings.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, `tests/vh-adlc/session-usage.test.ts` invokes the real script on three marked transcripts and checks exit 0, nine deduplicated calls, all four token totals, one idle gap and the absence of both markers from stdout and stderr. The session denied both the combined Bun run and the standalone fixture test, so no script output was observed.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: `git merge-base HEAD refs/remotes/origin/main` returned `5977871f`. A direct `git grep` comparison showed all three committed manifests at 0.65.1 there and all three at 0.66.0 at `e41eadfd`, establishing parity and the minor bump without the Bun parity case.

CRITERION: AC-06 `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to a further operation, and the operations reference and the loop concept page say the same.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, the skill contains the exact replacement and does not direct a second operation. The operations reference and loop concept page agree. Applying the text, `implement` yields a fresh-session command; `owner decision`, `owner acceptance` and `ship` yield owner actions without commands; `none` reports nothing left. The session denied the Bun run, so the exact-text guard was not observed.

CRITERION: AC-07 The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and what to do instead, and the commit that makes the change has the subject Design gives.
VERDICT: not verified
EVIDENCE: At `e41eadfd`, the compatibility reference tells 0.66.0 operators to start the next step in a fresh session using the printed command. The path-scoped `git log` returned `89e32864 feat(vh-adlc): resume runs one step; start each next step in a fresh session`, and the changelog filter includes `feat` subjects. The session denied the Bun run, so the planned compatibility guard was not observed.

### R-7

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/session-usage.test.ts tests/vh-adlc/scout/moved.test.ts` passed all 136 tests at `e41eadfd`. The loop test checked placement and exact wording and rejected a reworded rule. I read the loop reference and the spec, tasks, implement, review and ship skills. The capacity section sends long waits to the new rule, and none of those procedures tells the session to start another job or stay open for a long wait. The stale review is part of ship.

CRITERION: AC-02 The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their earlier wording is gone, no sentence there says that an owner question always suspends its sub-session, and the two orchestration guides and the configuration guide agree with S-73.
VERDICT: not met
EVIDENCE: The Bun sentence checks passed for both replacements and the absence of their former wording. Reading Suspending, Handoff and the guides confirmed that finished `tasks` with `implement` ready can lead to archive and a fresh session without a new owner question when the handover checks pass. Owner acceptance and `ship` still go to the owner. But `docs/concepts/orchestration.md:140-141` states the default idle threshold as unconditional. A project configured for three status passes or 12 hours follows that override under S-73, not the threshold stated in the concept page.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: not verified
EVIDENCE: The Bun guide check passed. The section names `autoCompactWindow`, Claude Code 2.1.358 and 400,000, and both links resolve to tracked files. The supplied probe is outside the permitted review commands, so I did not run it. I did not observe the host report the setting in use or verify the other hosts' readings.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: met
EVIDENCE: `tests/vh-adlc/session-usage.test.ts` passed. It ran the script with `python3 -I` on three fixture transcripts and asserted exit 0, three sessions, nine distinct calls, token totals of 45, 450, 4,500 and 45,000, one gap over 60 minutes, and neither tool text marker in the output.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: The Bun manifest parity check passed. `git merge-base HEAD refs/remotes/origin/main` returned `5977871f`. The portable manifest there says `0.65.1`; all three manifests at `e41eadfd` say `0.66.0`.

CRITERION: AC-06 `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to a further operation, and the operations reference and the loop concept page say the same.
VERDICT: met
EVIDENCE: The Bun resume check passed for the exact text under Continue and the removal of the earlier instruction. I read the skill and both references and applied the reporting rule to the five planned results: `implement` gives a fresh-session command; `owner decision`, `owner acceptance`, `ship` and `none` give none. This verifies the written procedure, not live session behavior.

CRITERION: AC-07 The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and what to do instead, and the commit that makes the change has the subject Design gives.
VERDICT: met
EVIDENCE: The Bun compatibility check passed. The reference tells operators to start each next step in a fresh session with the command resume prints when no owner action is needed. The path-specific `git log` identified `89e32864` as the skill change, with subject `feat(vh-adlc): resume runs one step; start each next step in a fresh session`.

### R-8

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: met
EVIDENCE: `check.test.ts` passed at `f805ab4a`, including the check that rejects a reworded rule. The loop reference sends long capacity waits to the new section. The spec, tasks, implement, review and ship procedures do not instruct a session to start another job or stay open for a known long wait. Ship's stale-review check stays part of ship.

CRITERION: AC-02 The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their earlier wording is gone, no sentence there says that an owner question always suspends its sub-session, and the two orchestration guides and the configuration guide agree with S-73.
VERDICT: met
EVIDENCE: `check.test.ts` passed at `f805ab4a` for the exact lines, their placement and the absence of the old wording. All three guides distinguish immediate suspension after an operation with a runnable next step from idle suspension with a project override. Walking the written handover rules, tasks to implement leads to suspension, archive and a fresh session without another owner handoff; acceptance and ship go to the owner.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: not verified
EVIDENCE: The placement and link checks passed at `f805ab4a`. The guide names Claude Code 2.1.358, `autoCompactWindow` and 400,000. The supplied probe contains a shell loop and a pipe, and the standalone `claude --version` command was denied. No host reading was observed during this review.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: met
EVIDENCE: `session-usage.test.ts` passed at `f805ab4a`. The script exited 0 with three sessions, nine calls after deduplication, token totals of 45 uncached input, 450 cache write, 4,500 cache read and 45,000 output, one gap over 60 minutes and neither fixture marker.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: The manifest parity test passed at `f805ab4a`, and all three manifests read `0.66.0`. `git merge-base HEAD refs/remotes/origin/main` returned `0be4ac0a`, where the portable manifest reads `0.65.1`.

CRITERION: AC-06 `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to a further operation, and the operations reference and the loop concept page say the same.
VERDICT: met
EVIDENCE: `check.test.ts` passed at `f805ab4a` for the exact replacement and removal of the old instruction. The skill and both pages agree on one operation. In the written walkthrough, `implement` yielded a command for a fresh session; owner decision, owner acceptance, `ship` and `none` yielded no command. No live session was tested.

CRITERION: AC-07 The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and what to do instead, and the commit that makes the change has the subject Design gives.
VERDICT: met
EVIDENCE: The notice check passed at `f805ab4a`. The compatibility reference tells operators to start the next step in a fresh session with the printed command when no owner action is needed. The skill change is commit `89e32864`, with subject `feat(vh-adlc): resume runs one step; start each next step in a fresh session`.

### R-9

CRITERION: AC-01 The loop reference has the section `Keep a session to one job` after the capacity section, with the three rules and the closing sentence in the words Design gives, and nothing in the reference exempts an operation from them.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, the Bun check passed, including its reworded-rule rejection. I read the loop reference and the spec, tasks, implement, review and ship skills. The capacity section sends long waits to the new rules, and none of the five skills directs the session to start another job or stay open for a known long wait. Ship's stale-review check is part of ship.

CRITERION: AC-02 The orchestration reference states S-73 and S-79 as Design gives them under Suspending, their earlier wording is gone, no sentence there says that an owner question always suspends its sub-session, and the two orchestration guides and the configuration guide agree with S-73.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, the Bun checks passed for the two exact lines, their placement and the absence of the superseded wording. I read Suspending, the authority handover and all three guides. When `tasks` finishes and `implement` is ready, the rules lead to suspension, archive and a fresh session without another owner handoff if the existing checks pass. Owner acceptance and `ship` require an owner question and follow the ordinary suspension rule, including the project override. This was a procedure walkthrough, not a live handover.

CRITERION: AC-03 The configuration guide's section `Hold a ceiling on session size` names a Claude Code setting only together with the client version it was seen to take effect on and the value 400,000, or says that none was verified, and links the analysis and the script.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, the Bun section and link check passed, and both link targets are tracked. The guide names `autoCompactWindow`, Claude Code 2.1.358 and 400,000. `claude --version` returned 2.1.358. With Opus 4.8, the three permitted `/autocompact` probes reported `1m tokens (default for this model)`, `200k tokens (from settings)` and `400k tokens (from settings)`. This verifies the active setting on this host, not a compaction event or the readings on the other hosts.

CRITERION: AC-04 Run on a fixture of three small transcripts, the measurement script exits 0 and prints the fixture's session count, call count, four token classes and count of calls after a gap of more than 60 minutes, and prints no text taken from the fixture's tool inputs or tool results.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/session-usage.test.ts tests/vh-adlc/scout/moved.test.ts` returned 136 passes and zero failures. The fixture test ran the real script with `python3 -I` and asserted exit 0, three sessions, nine calls with the repeated request counted once, token totals of 45, 450, 4,500 and 45,000, one call after a gap over 60 minutes and neither tool-text marker in the output.

CRITERION: AC-05 The three plugin manifests carry the same version, one minor above the version on the default branch where the feature branch left it.
VERDICT: met
EVIDENCE: The Bun manifest parity check passed at `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, and all three manifests read `0.66.0`. `git merge-base HEAD refs/remotes/origin/main` returned `0be4ac0a2432f5286e3740134dea0511982044fa`; `git show` at that base returned `0.65.1` in the portable manifest. The minor increased by one and the patch reset to zero.

CRITERION: AC-06 `vh-adlc-resume` runs at most one operation in a session and then reports the next step with the command that starts it, in the words Design gives; no sentence in the skill tells the session to go on to a further operation, and the operations reference and the loop concept page say the same.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, the Bun check passed for the exact replacement and removal of the old continuation wording. I read the skill and both references; none directs a second operation in the same session. Applying the text to the five planned results, `implement` gives a fresh-session command, `owner decision`, `owner acceptance` and `ship` state the required owner action without a command, and `none` reports nothing left. No live session was tested.

CRITERION: AC-07 The compatibility reference tells operators that resume stops after one step from plugin 0.66.0 and what to do instead, and the commit that makes the change has the subject Design gives.
VERDICT: met
EVIDENCE: At `f805ab4a989d20c57fd3d24bdcf6d30597fb6eb9`, the Bun compatibility check passed. The notice tells operators to start each next step in a fresh session with the command resume prints. The path-filtered `git log --format=%s` showed that the resume-changing commit, `89e32864`, has the subject `feat(vh-adlc): resume runs one step; start each next step in a fresh session`.

## Sources

- [Claude Code documentation, model configuration](https://code.claude.com/docs/en/model-config): the
  auto-compact window, its default of 400K on models with a native one-million-token window, and the
  `autoCompactWindow` setting and `/autocompact` command.
- [Claude Code documentation, environment variables](https://code.claude.com/docs/en/env-vars):
  `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, a token count of 100,000 or more.
- [Claude Code documentation, costs](https://code.claude.com/docs/en/costs): stale context is paid on every
  later message; compacting a large context is itself a large request.
- [#252](https://github.com/michielvha/vh-adlc/issues/252): the resume trial, twelve continuations.
