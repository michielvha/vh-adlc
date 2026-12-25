---
title: Where sessions spend their tokens
type: analysis
issue: https://github.com/michielvha/vh-adlc/issues/80
---

# Analysis: where do vh-adlc sessions spend their tokens, and what cuts it?

Measured on 2026-12-25 on one development host, over the Claude Code sessions it kept from 22 to 25
December: 61 sessions with three or more model calls, 8,634 calls in all. They are an adopter's work run
through the vh-adlc loop and its orchestration: spec, tasks, implement, review and coordinating sessions.
Several of them stopped at a usage limit that week.

The question is the one [#80](https://github.com/michielvha/vh-adlc/issues/80) asks: before anything is
changed to save usage, where does it go?

Anyone can repeat the measurement on their own host with
[`measure.py`](../evidence/session-usage/measure.py). It reads the transcripts the host keeps and prints
totals only. Its header states the method. Every number below is its output.

## Summary

1. **Usage is the context, sent again on every call.** 97.1 percent of all tokens are cache reads. By the
   published price ratios between token classes they are 67.6 percent of the usage, cache writes 22.8 percent
   and output 9.1 percent.
2. **Sessions grow far past what the work needs.** A session holds 76,000 tokens at its first call and
   196,000 at its twentieth. Half of the sessions peaked above 386,000 and a tenth above 958,000. The ten
   largest sessions are 53 percent of the usage; the 32 sessions of 80 calls or fewer are 8.8 percent.
3. **The procedure text is not the cost.** vh-adlc's skills, references and conventions pages are 1.7 percent
   of what tool results carry. Feature documents are 11.8 percent. Everything else, source, command output
   and search results, is 86.5 percent.
4. **Coming back to an idle session is expensive.** A session left for more than an hour writes its whole
   context to the cache again. That happened 142 times and was 15 percent of the usage.
5. **Rules are enough.** Handing work to a fresh session at a natural break, before the context passes
   400,000 tokens, would have saved about a third of the week's usage. The host already has a setting that
   enforces a ceiling. No new mechanism is needed, only the rules and this measurement to check them.

## What a call costs

A model call sends the whole conversation so far. The host caches it, so most of it is read from the cache
at a tenth of the price of new input, but it is still read on every call. A call in a session that holds
600,000 tokens costs about three times a call in a session that holds 200,000, whatever the call does.

| Token class | Tokens | Share of tokens | Share of weighted usage |
| --- | ---: | ---: | ---: |
| Uncached input | 2,389,599 | 0.1% | 0.4% |
| Cache write | 97,948,648 | 2.6% | 22.8% |
| Cache read | 3,635,187,730 | 97.1% | 67.6% |
| Output | 9,813,301 | 0.3% | 9.1% |

Weighted usage multiplies each class by its published price ratio (1, 1.25, 0.1 and 5). A subscription may
count them differently. The ratios are used only to compare the classes.

Output is 9.1 percent. A terse-output rule, the idea that started
[#80](https://github.com/michielvha/vh-adlc/issues/80), could save a part of that at most, and would break
the rule that prose a reader sees is edited for the reader.

## How sessions grow

| Point | Context, median |
| --- | ---: |
| First call | 76,092 |
| Call 20 | 196,136 |
| Peak | 386,186 |
| Peak, 90th percentile | 958,724 |

The first call holds the host's own prompt, the tool definitions and the repository's instruction files.
By call 20 a session has read its working set: the procedure, the conventions, the feature document and
the code it needs. That is the floor of a working session, about 196,000 tokens. Everything above it is
history: output of commands that are done, files that were read once, messages that were answered.

| Sessions | Count of 61 | Share of usage |
| --- | ---: | ---: |
| 80 calls or fewer | 32 | 8.8% |
| Spanning more than 4 hours | 28 | 87.9% |
| With more than 8 owner or peer messages | 15 | 55.9% |
| The ten largest | 10 | 53.0% |

A session that does one bounded job and ends is cheap. A session that stays open for hours and takes one
message after another is where the usage is. 46 of the 61 sessions crossed 250,000 tokens, and made 96 more
calls after that at the median. 28 crossed 400,000 and made 154 more.

## What the calls did

| The call | Calls | Share of usage |
| --- | ---: | ---: |
| Ran a command | 3,233 | 44.1% |
| Read or searched | 3,106 | 29.4% |
| Messaged another session | 669 | 8.8% |
| Replied without a tool | 743 | 7.7% |
| Waited or polled | 563 | 6.3% |
| Edited a file | 119 | 1.8% |
| Other | 201 | 1.8% |

Waiting and polling are 6.3 percent. Each look at a job that is still running sends the whole context again.

Results of more than 20,000 characters are 38.8 percent of all tool-result characters. Each one stays in
the context for the rest of the session.

## Coming back after a pause

The host's cache keeps a conversation for about an hour. After that the next call writes the whole context
again at 1.25 times the input price. 133 calls wrote more than half of their context again; they are 16.1
percent of the usage and 70.6 percent of all cache writes. The pause before such a call was 98 minutes at
the median, with quartiles at 71 and 158.

142 calls came after more than 60 minutes of idleness. A fresh session started from a handoff would have
cost less than the cache they wrote in most of those cases: 11.3 percent of the week's usage.

This agrees with the resume trial in [#252](https://github.com/michielvha/vh-adlc/issues/252), which found a
handoff into a fresh session cheaper than resuming for a long wait.

## When a handover pays

A handover costs what the fresh session spends to reach its floor: about 120,000 tokens of cache writes and a
note, 163,000 weighted. It saves a tenth of the difference between the old context and the floor on every
later call.

| Hand over above | Handovers in 61 sessions | Usage saved, net | Pays for itself after |
| --- | ---: | ---: | ---: |
| 300,000 | 133 | 40.4% | 16 calls |
| 400,000 | 57 | 35.7% | 8 calls |
| 500,000 | 35 | 31.8% | 5 calls |
| 600,000 | 20 | 25.0% | 4 calls |

The model assumes the fresh session reaches the same floor and repeats no work. It does not count the
quality of the handoff. At 400,000 a session hands over about once, and the saving is nearly that of
300,000 with fewer than half the interruptions. 400,000 is also where the host compacts by default on models
with a one-million-token window; the sessions here ran with a larger window.

Below about 250,000 a handover does not pay: the fresh session is back at 196,000 after twenty calls.

## What follows

Five rules, in the order of what they save. They are specified in
[session context rules](../../specs/session-context-rules.md).

1. One bounded job per session. The next job starts in a fresh session.
2. Hand over at a natural break before the context passes 400,000 tokens, and let the host's own compaction
   setting hold that as a ceiling.
3. Before a wait that will last more than an hour, hand over instead of waiting.
4. Wait in one blocking call, not in a loop of short looks.
5. Bound output where it is produced, and read the part that is needed.

What the measurement does not support: shortening the skills to save usage. They are under 2 percent of
what sessions carry. The reason to shorten them is that a model follows a short procedure better, which is
finding 2 of the [core review](loop-core-review-2026-12-25.md), not a usage argument. The trial in
[#100](https://github.com/michielvha/vh-adlc/issues/100) found the same from the other side: a shorter skill
saved less than the spread between runs.

## Limits

- One host, one harness, four days, one adopter's workload. Codex sessions were not measured; its rollout
  files hold a running token count and the context window, so the same questions can be asked there.
- Carried characters ignore compaction, so they overstate what a compacted session carried.
- The handover table is a model on recorded sessions, not a trial. The trial in
  [#252](https://github.com/michielvha/vh-adlc/issues/252) measured twelve real continuations and all
  continued correctly.
- What fills the first call, 76,000 tokens before any work, was not broken down. It is about 28 percent of all
  cache reads when multiplied by the calls, and it is the host's and the repository's to trim: tool
  definitions, connected servers and instruction files.

## Sources

- [Claude Code documentation, model configuration](https://code.claude.com/docs/en/model-config): the
  auto-compact window, its default of 400K on models with a native one-million-token window, and the
  `autoCompactWindow` setting.
- [Claude Code documentation, environment variables](https://code.claude.com/docs/en/env-vars):
  `CLAUDE_CODE_AUTO_COMPACT_WINDOW` and `CLAUDE_CODE_DISABLE_1M_CONTEXT`.
- [Claude Code documentation, costs](https://code.claude.com/docs/en/costs): that stale context is paid on
  every later message, and that compacting a large context is itself a large request.
- [#252](https://github.com/michielvha/vh-adlc/issues/252): the resume trial.
- [#100](https://github.com/michielvha/vh-adlc/issues/100): the skill-length trial.
