---
status: draft
status_description: "Draft from the usage measurement of 2026-12-25; waits for one advisory review and the owner's acceptance."
issue: null
goal: "A session run through the loop or an orchestrator does one bounded job, hands over to a fresh session at a natural break instead of growing or waiting, and anyone can measure on their own host what sessions carried."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/orchestrate.md
  - docs/user-guides/configuring-a-repository.md
  - docs/user-guides/workflows.md
  - docs/internal/evidence/session-usage/measure.py
  - tests/vh-adlc/session-usage.test.ts
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Session context rules

Five rules in the loop reference and three sentences in the orchestration reference that keep a session's
context small, the host setting that holds a ceiling, and one script that measures the result. No command,
no gate and no loop setting changes.

## Context

### Owner summary

Several sessions stopped at a usage limit in the week of 22 December. The measurement in
[where sessions spend their tokens](../internal/analysis/session-usage-2026-12-25.md) shows why. Almost all
usage is the conversation itself, sent again on every model call: 97 percent of the tokens are cache reads.
A working session needs about 196,000 tokens of context. Half of the measured sessions grew past 386,000
and a tenth past 958,000, and a session left idle for more than an hour paid to write its whole context
again when it came back. The length of vh-adlc's own procedure text is under 2 percent of what sessions
carry.

This feature writes down five rules. One bounded job per session. Hand over to a fresh session at a natural
break before the context passes 400,000 tokens. Hand over instead of waiting when a wait will last more than
an hour. Wait in one blocking call. Bound output where it is produced. The orchestration reference gets the
same rules for its sub-sessions and for the orchestrator itself, whose handover is the ledger.

Nothing is built to enforce them. The host already has a setting that compacts a conversation at a chosen
size; the configuration guide says how to set it to the same 400,000 as a ceiling. The measurement script
that produced the numbers is kept and tested, so the owner can run it again after two weeks and see whether
the rules held. That second measurement is planned and is not a criterion: a rule that is written down and
ignored would pass every check here.

Included: the rule text, the three orchestration sentences, the guide section, the script and its test.
Excluded: any command that reads a session's size for it, any automatic stop, Codex measurement, and
trimming what a session holds at its first call.

On a model of the recorded sessions, handing over at 400,000 saves about 36 percent of the week's usage,
with about one handover per session. That is a model, not a trial.

Acceptance authorises implementing this document on a feature branch. It does not authorise changing any
host's settings, which stay with each owner, or pushing or merging the result.

One decision is yours: the number, 400,000 or 300,000.

### Background

Harm. The owner and every adopter who runs long sessions: usage limits ended several sessions in one week,
each in the middle of its work. It does not heal on its own; sessions grow by about 3,700 tokens per call
and nothing ends them.

The measurement (61 Claude Code sessions, 8,634 calls, 22 to 25 December, one host; run with
`python3 -I docs/internal/evidence/session-usage/measure.py`) gives:

- Cache reads are 97.1 percent of all tokens and 67.6 percent of weighted usage.
- Context at the first call is 76,092 at the median, at call 20 it is 196,136, at the peak 386,186, and at
  the 90th percentile of peaks 958,724.
- The 32 sessions of 80 calls or fewer are 8.8 percent of the usage. The 28 that span more than 4 hours are
  87.9 percent. The 15 with more than 8 owner or peer messages are 55.9 percent.
- 142 calls came after more than 60 minutes of idleness and wrote 15.0 percent of the weighted usage to the
  cache again.
- Waiting and polling calls are 6.3 percent. Tool results over 20,000 characters are 38.8 percent of all
  tool-result characters.
- vh-adlc procedures and conventions pages are 1.7 percent of carried tool-result characters.
- Handing over above 400,000 would have meant 57 handovers and 35.7 percent less weighted usage, and pays
  for itself after 8 calls. Above 300,000: 133 handovers, 40.4 percent, 16 calls.

The simplest alternative without machinery is what this document specifies: rules. It would leave one thing
unsolved: a session cannot see its own context size, so "before 400,000" depends on the natural breaks
coming often enough. The host setting covers that case by compacting at the ceiling.

Native feature check. Claude Code compacts a conversation at its auto-compact window, 400K by default on
models with a native one-million-token window, and lets a user set it with `autoCompactWindow`, `/autocompact`
or `CLAUDE_CODE_AUTO_COMPACT_WINDOW` (see Sources). The measured sessions ran with a larger window. Codex
records a `model_context_window` of 475,000 in its rollout files on this host
(`~/.codex/sessions`, `token_count` events), so it is bounded by the host already. No supported harness
lacks a ceiling, so no fallback is built.

Today's text:

- `plugins/vh-adlc/references/loop.md` has no rule about session length or context. Its capacity section
  (`loop.md:55`) checks disk, memory and load, and its report section (`loop.md:196`) says what a report
  holds, not where the next step runs.
- `plugins/vh-adlc/references/orchestrate.md:264` suspends a sub-session after two status passes without
  runnable work or 24 hours. Status passes run at least every two hours, so a waiting session is resumed, or
  suspended, well after the cache has lapsed.
- `plugins/vh-adlc/references/orchestrate.md:278` suspends a sub-session on an owner question at once, which
  disagrees with line 264 (finding 4 of the [core review](../internal/analysis/loop-core-review-2026-12-25.md)).
- `docs/user-guides/workflows.md:210` describes the portable handoff skill; nothing says when to use it.

## Scope

In scope:

- A section "Keep the session's context small" in the loop reference with the five rules below.
- One sentence in the loop reference's report step: the report names the next step and says it starts in a
  fresh session.
- Three sentences in the orchestration reference: suspension before a long wait, the owner-question case,
  and the orchestrator's own handover.
- A section in the configuration guide on the host's compaction ceiling, and a paragraph in the workflows
  guide on when to hand over.
- The measurement script at `docs/internal/evidence/session-usage/measure.py`, with a test on a fixture.

Out of scope:

- A command, hook or setting that reads a session's context size or stops a session.
- Changing any host's settings from the plugin.
- Measuring Codex sessions.
- Trimming the context a session holds at its first call.
- Shortening skills or references. The [core review](../internal/analysis/loop-core-review-2026-12-25.md)
  proposes that for another reason.

Not handled: a session whose natural breaks are further apart than the ceiling, such as one long
investigation; the host compacts it, which costs one large request and loses detail.

Not handled: a handoff that leaves something out. The fresh session reads the feature document, the ledger
or the handoff note, and what is in none of them is lost.

## Design

### The loop reference

A new section, `## Keep the session's context small`, stands after `## Check host capacity before any
fan-out`. It opens with two sentences of reason: every model call sends the whole conversation again, so a
session's cost per call grows with everything it has read and run, and a working session needs about
200,000 tokens. Then the rules, as a numbered list, each with these words:

1. `One bounded job per session: one operation on one work item, or one investigation, review or batch.`
   `When it ends, the next job starts in a fresh session, which reads the feature document, the ledger or the handoff note.`
2. `Hand over at a natural break before the context passes 400,000 tokens: after a task's commit, after a review is stored, after a status change, after a report.`
   `Where the host shows the context size, read it at each natural break; where it does not, hand over after the job's own unit of work, such as each operation or each five tasks.`
3. `Before a wait you expect to last more than an hour, for an owner's answer, a merge, a release or a long job, write the handoff and end the session; the cache that makes a session cheap to continue lapses after about an hour.`
4. `Wait for a running job in one blocking call with the host's wait mechanism, never in a loop of short looks; each look sends the whole context again.`
5. `Bound output where it is produced: ask for the lines, the summary or the failing part, send long output to a file under the scratch directory and read what is needed from it.`

A closing paragraph says a handover is not a new authority: the fresh session passes the feature writer
entry and the handoff rule in `references/authority.md` like any other session, and an orchestrated
sub-session hands over through its orchestrator.

Rule 2's fallback is a starting value. The measured growth is about 3,700 tokens per call, so a session
that starts its work at 196,000 reaches 400,000 after about 55 calls. How many calls a task takes was not
measured; five tasks is the author's estimate and the second measurement will show whether it holds.

In `## 5. Report`, one sentence is added after the first: `Name the next step, and say that it starts in a fresh session unless it is a direct continuation of this job.`

### The orchestration reference

Three required sentences, with the next free IDs at implementation time (S-100 to S-102 when nothing else
has taken them). They are listed here in the form `sentencesFrom` in `tests/vh-adlc/check.test.ts` reads:

- S-100: A sub-session that reports a wait it expects to last more than an hour is suspended at once: it writes its handoff, and the orchestrator archives it under the Close-out rules without waiting for a second status pass.
- S-101: An owner question joins the batched owner questions at once, and its sub-session is suspended under the same rule as any other wait: at once when the answer is expected to take more than an hour, otherwise after two status passes without runnable work.
- S-102: The orchestrator follows the loop's context rules itself: at a natural break before its own context passes the limit it brings the workstream ledger up to date, tells the owner that a fresh orchestrator should take over from the ledger, and stops steering once the owner has started it.

S-100 goes under Suspending after the sentence at `orchestrate.md:264`, which stays for waits of unknown
length. S-101 replaces the sentence at `orchestrate.md:278`. S-102 goes under Decision boundary.
[Orchestration relay and stop rules](orchestration-relay-and-stop-rules.md) is planned and edits the same
file; this feature is implemented after it, on its text.

The replacement orchestrator is started by the owner, as for a stale orchestrator today
(`orchestrate.md`, Plugin upgrades). That costs one owner turn per handover and is kept: starting an
orchestrator is the owner's decision.

### The guides

`docs/user-guides/configuring-a-repository.md`, under Orchestration, gains a section "Hold a ceiling on
session size". It says what the measurement found in three sentences, names the host setting for Claude
Code as its documentation names it at implementation time (the `autoCompactWindow` setting or
`CLAUDE_CODE_AUTO_COMPACT_WINDOW`), gives 400,000 as the value that matches rule 2, says that Codex holds
its own window, and links the measurement script with the command that runs it.

`docs/user-guides/workflows.md`, under Portable session handoff, gains one paragraph: when to hand over
(the three cases of rules 1 to 3) and that an orchestrated session reports to its orchestrator instead.

### The measurement

`docs/internal/evidence/session-usage/measure.py` is the script that produced the analysis. It needs
Python 3 and nothing else, reads `~/.claude/projects` or the directory given with `--root`, and prints
totals only: no file name, command, path or text of a session. `--since YYYY-MM-DD` limits it to sessions
that began on or after that day.

A test builds three small transcripts in a temporary directory and runs the script on them. It asserts the
session and call counts, the four token classes, the count of calls after a pause of more than 60 minutes,
and that no string from the fixture's tool inputs or results appears in the output.

### Upgrade and rollback

Text only. A session on an older plugin reads the older reference and behaves as today. Removing the
section restores today's behaviour. The plugin version moves by one minor in both manifests.

## Acceptance Criteria

- [ ] AC-01: The loop reference has the section `Keep the session's context small` after the capacity section,
      holding the five rules in the words Design gives, and its report step holds the fresh-session sentence.
- [ ] AC-02: The orchestration reference states S-100 under Suspending, S-101 in place of the sentence that
      suspended a sub-session on every owner question, and S-102 under Decision boundary, and the earlier
      owner-question sentence is gone.
- [ ] AC-03: The configuration guide has the section `Hold a ceiling on session size` naming the Claude Code
      setting and the value 400,000, and the workflows guide says when to hand over.
- [ ] AC-04: Run on a fixture of three transcripts, the measurement script prints the fixture's session count,
      call count, token classes and count of calls after a pause of more than 60 minutes, and prints no text
      taken from the fixture's tool inputs or results.
- [ ] AC-05: Both plugin manifests carry the same new minor version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: the section heading stands once in `references/loop.md` after `## Check host capacity before any fan-out`; each of the eight rule sentences in Design stands once, exactly; the report sentence stands once under `## 5. Report`. Must fail: the reference at `9586fd75`; a section with one rule sentence reworded. |
| AC-02 | `tests/vh-adlc/check.test.ts`: this document is added to the list `requiredSentences` reads; S-100, S-101 and S-102 are active and stand under their sections; the sentence that begins `An owner question suspends its sub-session` is absent. Must fail: the reference at `9586fd75`. |
| AC-03 | `tests/vh-adlc/check.test.ts`: `docs/user-guides/configuring-a-repository.md` holds the heading, the string `400,000` in that section and one of `autoCompactWindow` or `CLAUDE_CODE_AUTO_COMPACT_WINDOW`; `docs/user-guides/workflows.md` holds `hand over` in its Portable session handoff section. Must fail: both guides at `9586fd75`. |
| AC-04 | `tests/vh-adlc/session-usage.test.ts`: writes three JSON Lines transcripts (one with a repeated request ID, one with a 90-minute gap, one with a tool result that holds a marker string), runs `python3 -I` on the script with `--root`, and asserts `sessions: 3`, the call count with the repeated request counted once, the four class totals, `calls after more than 60 minutes idle: 1` and that the marker string is not in the output. The test is skipped with a message when `python3` is not on PATH. |
| AC-05 | The existing manifest parity and version-change cases in `tests/vh-adlc/check.test.ts`. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: At what context size should a session hand over?

**Recommendation:** A. 400,000 keeps most of the saving with fewer than half the interruptions, and it is the host's own default ceiling.

| Option | You get | It costs |
| --- | --- | --- |
| **A. 400,000** | About 36 percent less usage on the measured week; a handover pays for itself after 8 calls; one handover per session on average | Sessions between 300,000 and 400,000 keep paying for history a little longer |
| **B. 300,000** | About 40 percent less usage on the measured week | More than twice the handovers (133 against 57), each a chance to lose something the handoff left out; pays for itself only after 16 calls |

**Why this is yours:** it trades usage against interruptions and the risk of a thin handoff, and the measurement is a model of one week on one host.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Claude Code documentation, model configuration](https://code.claude.com/docs/en/model-config): the
  auto-compact window, its default of 400K on models with a native one-million-token window, and the
  `autoCompactWindow` setting and `/autocompact` command.
- [Claude Code documentation, environment variables](https://code.claude.com/docs/en/env-vars):
  `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, a token count of 100,000 or more.
- [Claude Code documentation, costs](https://code.claude.com/docs/en/costs): stale context is paid on every
  later message; compacting a large context is itself a large request.
- [#252](https://github.com/michielvha/vh-adlc/issues/252): the resume trial, twelve continuations.
