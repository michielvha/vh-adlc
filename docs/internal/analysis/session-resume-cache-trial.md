---
issue: https://github.com/michielvha/vh-adlc/issues/252
---

# Session continuation after an idle wait

All 12 matched cases passed. Ordinary resume had the lowest measured usage overhead while the
old conversation cache was warm. After the Claude Code conversation's five-minute test cache
aged, writing a handoff before the wait cut the CLI's estimated cost for the next action by
72.5%. Native compaction cut it by 46.4%. Codex still reused the old conversation after 33
minutes, so the trial provides a warm Codex result at that interval.

Measured on Fedora-43 on 2026-12-11 against vh-adlc revision
`98d96798a7c066fc3d3e1d49854028a942b35fd7`. The findings use the native client telemetry and
fixture results recorded during this run. The locked vh-adlc 0.49.0 binary found no existing
feature document for this issue. The repository resolved conventions at
`vhco-pro/docs@ad0abe541e165aef8a84c2dba682a7e51fdb2a31`.

## Method

The continuation task used a disposable Git worktree with one deliberate local edit, a pending
CI receipt, and an owner decision recorded in the conversation. The controller ran the fixture
check before the receipt existed and observed the expected failure. Each conversation received
a unique 430-line historical trace, then two short acknowledgements with no state changes. The
seed turns established the same task and a warm conversation prefix. The distinct trace
contents and worktree paths were chosen to avoid reuse of conversation-specific history between
cases.

Each case either reopened the original session, asked the native harness to compact it before
the wait and reopened it, or asked for a handoff before the wait and started a clean session
after the receipt arrived. The handoff prompt used the repository's portable-handoff
instructions and added a seven-field JSON block for grading. The hosted clients ran with
read-only controls. The controller executed the fixture command. [Portable handoff
skill](../../../plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md)

After the wait, the controller supplied current branch, commit and dirty-file observations from
Git. It checked the reply for those three values and independently graded the work item, owner
decision, previous failure and next command against the original fixture. It ran the fixed
check only after all seven matched. It then verified that the receipt enabled the check and the
original local diff survived. Comparing the native session identifiers verified reuse or
replacement as intended.

- Codex CLI 0.167.2 ran its default model Sol with low effort through the App Server on the signed-in ChatGPT account. The driver closed the App Server during the wait and used `thread/resume` or `thread/start` on return. Compaction used `thread/compact/start` and required a completion receipt. The driver recorded `thread/tokenUsage/updated` for the relevant turn. [Codex App Server](https://learn.chatgpt.com/docs/app-server)
- Claude Code 2.1.332 ran a mid-tier model with low effort under the signed-in Claude subscription, with customizations and tools disabled. The driver recorded JSON output from `--print`, reopened with `--resume`, and used native `/compact` with a focus on retaining the pending work. The five-minute TTL was set only for the test process and checked through the cache-write fields. [Claude Code prompt caching](https://code.claude.com/docs/en/prompt-caching)

The checkpoint is the end of the last acknowledgement before any compaction or handoff request.
The idle clock starts when the preparation and client shutdown finish. The resume clock runs
from receipt delivery to the fixture check's completion and includes client startup. The totals
cover preparation and resumption. They exclude the common seed turns and the idle wait itself.
There was one run per cell in the matched matrix.

## Results

All 12 cases preserved the seven fixture fields and the local Git diff. The check passed on the
first attempt after each return. Both Codex tool-output sensitivity cases passed too. The
initial compaction pilot confirmed the native completion receipts and sits outside the matched
tables.

Each usage cell lists uncached input / cache reads / cache writes / output. Preparation
includes generating a handoff or compacting. The resumption time includes client startup and
the verified check. Each value is one observation. Claude's dollar figures are CLI estimates.
Account charges and subscription quota are outside those estimates.

### Claude Code

| Idle | Route | Preparation | Resumption | Total | Prep + resume (s) | CLI estimate |
| --- | --- | --- | --- | --- | ---: | ---: |
| 12 s | Resume | 0 / 0 / 0 / 0 | 4 / 23,376 / 212 / 99 | 4 / 23,376 / 212 / 99 | 0.00 + 2.00 | $0.00387 |
| 12 s | Compact and resume | 2,197 / 23,344 / 15 / 1,567 | 2 / 1,450 / 2,566 / 102 | 2,199 / 24,794 / 2,581 / 1,669 | 14.61 + 3.03 | $0.03002 |
| 12 s | Fresh handoff | 4 / 23,421 / 634 / 701 | 2 / 1,450 / 1,570 / 99 | 6 / 24,871 / 2,204 / 800 | 5.58 + 1.82 | $0.01601 |
| 370 s | Resume | 0 / 0 / 0 / 0 | 4 / 1,450 / 22,212 / 99 | 4 / 1,450 / 22,212 / 99 | 0.00 + 2.00 | $0.05667 |
| 370 s | Compact and resume | 2,197 / 23,383 / 15 / 1,611 | 2 / 1,450 / 2,554 / 99 | 2,199 / 24,833 / 2,569 / 1,710 | 11.33 + 2.00 | $0.03040 |
| 370 s | Fresh handoff | 4 / 23,374 / 634 / 663 | 2 / 1,450 / 1,532 / 104 | 6 / 24,824 / 2,166 / 767 | 5.25 + 1.78 | $0.01558 |

After 12 seconds, ordinary resume read 23,376 input tokens from cache and wrote 212. After 370
seconds with the five-minute setting, the old conversation needed 22,212 cache-write tokens.
The resumed request still read 1,450 cached tokens, so most of the prior conversation missed
while part of the prefix still hit. The estimated continuation cost rose from $0.00387 to
$0.05667.

The handoff written before the long pause brought that estimate down to $0.01558, a 72.5%
reduction. The long compact-and-resume case cost an estimated $0.03040, 46.4% below ordinary
resume, and kept the same session. Its summary reduced the reported active context from 23,402
to 1,283 tokens. Compaction took 11.33 seconds before the wait and writing the handoff took
5.25 seconds. Both made the first resumed request smaller, and ordinary resume had the lowest
estimate after a short pause.

The long handoff used 27,763 reported tokens overall versus 23,765 for ordinary resume. Most
handoff tokens were reads of the warm prefix during preparation. The saving was in the CLI's
estimate because there was much less cache writing. These estimates are derived from deltas in
cumulative `modelUsage` and `total_cost_usd`. The top-level usage object printed zero for the
native compaction command even though the cumulative model counters increased.

### Codex

| Idle | Route | Preparation | Resumption | Total | Prep + resume (s) |
| --- | --- | --- | --- | --- | ---: |
| 12 s | Resume | 0 / 0 / 0 / 0 | 264 / 30,592 / 0 / 80 | 264 / 30,592 / 0 / 80 | 0.00 + 5.01 |
| 12 s | Compact and resume | unknown | 20,553 / 10,368 / 0 / 80 | unknown | 3.76 + 6.10 |
| 12 s | Fresh handoff | 452 / 30,592 / 0 / 247 | 16,490 / 0 / 0 / 78 | 16,942 / 30,592 / 0 / 325 | 4.34 + 25.03 |
| 1980 s | Resume | 0 / 0 / 0 / 0 | 166 / 30,592 / 0 / 80 | 166 / 30,592 / 0 / 80 | 0.00 + 8.12 |
| 1980 s | Compact and resume | unknown | 20,578 / 10,368 / 0 / 80 | unknown | 3.93 + 5.22 |
| 1980 s | Fresh handoff | 460 / 30,592 / 0 / 237 | 4,732 / 10,368 / 0 / 80 | 5,192 / 40,960 / 0 / 317 | 4.21 + 4.28 |

After 33 minutes, ordinary resume again read 30,592 cached input tokens and needed only 166
uncached. A fresh chat read 10,368 cached tokens on return, so a fresh session can also benefit
from a reusable prefix. Counting handoff preparation, that route processed 5,192 uncached input
tokens against 166 for ordinary resume. Ordinary resume had the lowest measured uncached input
at both delays. Codex cache expiry remains unmeasured.

After 12 seconds, ordinary resume reused 30,592 input tokens and had 264 uncached. The handoff
read most of the previous context during preparation and the fresh session read no cached
tokens on return in this cell. The compacted thread read 10,368 cached tokens on return and had
20,553 uncached. Its first resumed request was roughly the same size as the ordinary resume.
The old history in the main matrix was pasted into a user message.

In a separate 12-second sensitivity test, the driver supplied the comparable history as
synthetic tool output through native `thread/inject_items`. Ordinary resume took 30,893 input
tokens (30,592 cached, 301 uncached). Compaction reduced that to 19,332 (10,368 cached, 8,964
uncached). Both passed the continuation check with the same original session. Compaction
reduced resumed input by 37% in this two-run sensitivity check and raised uncached input.
[Codex App Server](https://learn.chatgpt.com/docs/app-server)

Codex emitted a compaction completion receipt. In all observed compaction cases the App
Server's cumulative token totals stayed flat across the compaction turn. The installed version
can report an estimated context size in the last-usage record while setting its individual
token fields to zero. Treat compaction request usage and the compact-route total as unknown.
[Codex 0.167.2
source](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/core/src/session/mod.rs#L5260-L5299)

## Limits

These runs exercised one synthetic, tool-restricted task and the first correct next action.
Longer continuations may recover enough saved context on later turns to change the comparison.
The tests used native signed-in clients and different models, so compare routes within each
client. The Claude cache expired under the forced five-minute test setting. The Codex cache was
still warm after 33 minutes. Each interval describes the tested host and setting.

## What vh-adlc can use

For a short interruption, resume the same chat. For work waiting on a known external event,
write the portable handoff at a safe stopping point while the prefix is still warm. Start a
replacement only when the work can move forward and the handoff holds enough to make that next
move. Keep the issue, worktree, commit, local changes, decisions and outstanding checks in the
checkpoint. The receiving session verifies those details and follows the existing ownership
handoff for a claimed feature. [Orchestration
rules](../../../plugins/vh-adlc/references/orchestrate.md)

A long ordinary resume can spend the owner's model allowance replaying old material after a
cache miss. An aggressive automatic policy can also spend usage during pauses that end quickly,
or leave a replacement without a needed decision. The frequency and impact of these cases on
real vh-adlc work remain unmeasured. The current portable handoff and a manually chosen resume
cover the stopping points exercised in this trial.

Repeat the comparison on owner-selected representative work before adding a trigger. Include
long waits under normal account settings, a pause with no return, and subsequent turns that
still need old evidence. Record the host's verified idle or cache signal, how much rework each
path caused, and complete preparation usage. Skip an automatic decision when those observations
are missing. Keep-warm stays a separate opt-in experiment. [Session Cockpit
#279](https://github.com/michielvha/vh-adlc/issues/279)

The [Freehand paper](https://arxiv.org/abs/2612.02442v2) motivates reducing context during long
runs. The pause and return measurements above come from the native vh-adlc fixture trial.

## Verdict

Track the automatic policy. Use manual handoffs at predictable stopping points. Revisit an
automatic policy when the usual account settings and representative continuations show that it
saves usage after preparation costs and preserves the evidence needed to continue.
