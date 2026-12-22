---
issue: https://github.com/michielvha/vh-adlc/issues/378
---

# Analysis: Codex reviewers that answer without reading

Measured on 2026-12-22 on a Fedora 43 host with Codex CLI 0.170.0 and `gpt-6.2-sol`, against Stackweaver (an
adopter) and the review route at `7e5a2001`. The conclusions come from Codex session logs and from trials run
for this analysis.

## Summary

A Codex review can end after one short message, with no command run. The model marks its first message as the
final answer, and Codex ends the turn on it. The issue describes one wording of that message, `PAGE NOT
CACHED`. Others say that the review is incomplete, or describe what the reviewer could look at.

How often it happens depends on the prompt. Reasoning effort, sandbox mode, approval policy and memories did
not prevent it. A developer instruction to inspect the repository first did, in 32 of 32 trials and in three
complete reviews.

The route also accepted such a reply when it was well formed. A session with no command that answered `NO
FINDINGS` came back `ready`, so it could be stored as a clean review.

## What the session logs show

In every short reply examined, the first assistant message has `phase: final_answer`, the turn used no
reasoning tokens, and the log holds no tool call. In most reviews that worked, the first message has `phase:
commentary` and a command follows.

Among the `codex exec` sessions on this host with CLI 0.170.0 at medium effort:

| Period | Sessions | Without a command |
| --- | --- | --- |
| 2026-12-15 to 2026-12-18 12:09 | 22 | 0 |
| 2026-12-18 12:09 to 2026-12-22 05:40 | 123 | 50 |

A few of the 50 carried the source inside the prompt and returned findings from it, so 50 is an upper bound
for the short replies. The CLI version is the same in both periods. The base prompt Codex receives changed
between 2026-12-15 and 2026-12-17, before the first short reply, but sessions with the new base prompt also
worked. What changed on 2026-12-18 is not known.

## Trials

Each trial used the adopter's route arguments and a real review prompt, and was stopped at its first command.
A trial counts as short when the turn ended with no command. The first table changes one thing at a time on one
hand-written implementation review prompt, with 8 trials per row.

| Change | Short replies |
| --- | --- |
| None | 6 of 8 |
| High reasoning effort | 8 of 8 |
| Read-only sandbox | 8 of 8 |
| Approval policy `never` | 8 of 8 |
| Memories off | 8 of 8 |
| Inspect-first text after the prompt | 1 of 8 |
| Inspect-first text before the prompt | 0 of 8 |

The second table compares four prompts with and without the same text as `developer_instructions`.

| Prompt | Without | With |
| --- | --- | --- |
| Hand-written, chart and token rotation | 6 of 8 | 0 of 8 |
| Hand-written, authorization changes | 6 of 8 | 0 of 8 |
| This plugin's implementation review | 1 of 8 | 0 of 8 |
| This plugin's spec review | 2 of 8 | 0 of 8 |

Removing the request to begin with a `MODEL:` line from the second prompt gave 8 short replies of 8, so that
line is not the cause. Prompt size is not either: the 60 KB spec prompt did better than the 3 KB ones. Both
hand-written prompts are about security, and several short replies offered only a "defensive" review. The
trials did not test whether the subject matters.

Three complete reviews with the instruction ran 21, 28 and 29 commands and returned verdicts.

## A separate fault: commands that never return

One session on another host did call tools. Every command, `pwd` included, was still running without output
when polled, and the reviewer then replied `PAGE NOT CACHED`. Codex's own sandbox, run there without a model,
printed the working directory in 2 to 9 seconds with no wrapper and with one or two PID namespaces. The cause is
open. The instruction does not address it.

## Changes

- The Codex routes pass the instruction in their `argv`, where it also covers prompts written by hand.
- With `model_attestation: codex-session`, the route returns `pending` when no command returned output. This
  covers both faults. It does not judge whether the reviewer read enough.
- The route now checks the claim that a page is missing, and the dispatch names the first page to read (pull
  request #395).

The guard needs Codex's JSON stream, so it does not cover a command route without session attestation or a host
reviewer.

## Sources

No external page was used. The evidence is the Codex session logs under `~/.codex/sessions` and the trial output,
both kept on the host and not committed, because they hold an adopter's review prompts.
