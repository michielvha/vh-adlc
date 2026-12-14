---
issue: https://github.com/michielvha/vh-adlc/issues/80
---

# Direct reading and delegation for a docs-drift handoff

On 2026-12-14, Codex CLI 0.167.2 and Claude Code 2.1.332 answered the same read-only handoff question from public vh-adlc files at [`5414b452`](https://github.com/michielvha/vh-adlc/tree/5414b4527c38711bf97f88b0d6ca9c8bdf503ea9). The pilot compared targeted local reads with asking one native subagent to find the facts. Each session was fresh. The workload was one documentation question with two planned attempts per variant on each host. The models were GPT-6.2 Sol and Claude Sonnet 5.5, each requested at medium effort. Each comparison is within one host and model.

## Task and checks

The operator has a reviewed docs-drift consolidation PR and asks what to record before merge, when to close the original PRs, and how to recover from an interruption. The run used a read-only copy of the [workflow guide](https://github.com/michielvha/vh-adlc/blob/5414b4527c38711bf97f88b0d6ca9c8bdf503ea9/docs/user-guides/workflows.md), [docs-drift procedure](https://github.com/michielvha/vh-adlc/blob/5414b4527c38711bf97f88b0d6ca9c8bdf503ea9/plugins/vh-adlc/references/docs-drift.md), [review procedure](https://github.com/michielvha/vh-adlc/blob/5414b4527c38711bf97f88b0d6ca9c8bdf503ea9/plugins/vh-adlc/references/docs-drift-review.md), and [docs-truth reference](https://github.com/michielvha/vh-adlc/blob/5414b4527c38711bf97f88b0d6ca9c8bdf503ea9/plugins/vh-adlc/references/docs-truth.md). Runs were asked to cite files and line numbers. They performed local reads and made no workflow changes.

I checked each completed handoff against the source. It needed the committed resolve record, the owner-only `approval.yaml` with the exact manifest digest and request, the observed merge and matching record, a fresh independent closure review with approval and `close` repeated in the same directory, and `resume --action inspect` then `--action continue` with the original journal after an interruption. Any material divergence must keep the affected originals open pending separate resolution.

## Accounting

Native Codex measurements use the final cumulative usage record for each thread. Native Claude Code measurements deduplicate assistant messages by message ID and total each saved main or worker log separately. Input includes reported cache reads and writes. The two hosts expose different accounting, so this pilot compares variants within each host. The timeout was 105 seconds. A timeout counts as a failed handoff even if token records exist.

I ran the [HarnessTax accountant at `98de03a`](https://github.com/HarnessTax/harnesstax/tree/98de03a45a9e3ad70293f48f361e0e8d8e3f9cf6) on copies of the logs from these runs. I compared the adapter's input, output and cache totals with the native records. Dollar figures are API list-price estimates. The tool's breakdown of instructions, tool descriptions and accumulated context is an estimate when the host omits the original input. The [accounting method](https://github.com/HarnessTax/harnesstax/blob/98de03a45a9e3ad70293f48f361e0e8d8e3f9cf6/docs/method.md) describes the attribution and gaps.

## Claude Code results

| Attempt | Input, main + worker | Cache reads / writes | Output | Tool calls | Elapsed | API estimate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct 1 | 55,307 + 0 | 39,579 / 15,720 | 2,482 | 5 | 22.8 s | $0.0917 |
| Direct 2 | 39,192 + 0 | 31,349 / 7,835 | 2,915 | 6 | 29.6 s | $0.0636 |
| Delegated 1 | 58,935 + 77,197 | 104,589 / 31,519 | 7,574 | 12 | 62.8 s | $0.1833 |
| Delegated 2 | 28,301 + 45,118 | 53,124 / 20,279 | 7,507 | 8 | 53.0 s | $0.1391 |

All four sessions returned a handoff. Delegation averaged 104,776 input tokens versus 47,250 for direct reading, 57.9 seconds versus 26.2, and $0.1612 versus $0.0777. HarnessTax matched the native logged token categories for all four sessions. Its API estimate also matched the CLI-reported list-price total to the displayed precision.

Both delegated answers retained the same-directory `close` retry and the interrupted `resume` procedure. The first omitted verifying that the merge result is reachable from current default. The second omitted the separate fresh independent closure review. The direct answers also had omissions. The first omitted the fresh independent closure review and the second skipped the pre-merge `verify` and `publish` stages and described the approval file as closure-only.

## Codex results

| Attempt | Input, main + worker | Cache reads / writes | Output | Tool calls | Elapsed | API estimate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct 1 | 151,978 + 0 | 134,521 / 0 | 1,494 | 5 | 62.4 s | $0.0633 |
| Direct 2 | 149,125 + 0 | 131,852 / 0 | 1,905 | 5 | 52.9 s | $0.0668 |
| Delegated 1, timeout | 211,731 + 312,709 | 490,184 / 0 | 3,060 | 20 | 105.1 s | $0.1481 |
| Delegated 2 | 147,792 + 286,661 | 400,317 / 0 | 3,822 | 15 | 94.2 s | $0.1465 |

Both direct attempts returned a handoff. One of the two delegated attempts returned a handoff within the limit. The completed delegated attempt used 2.9× the direct average input and took 1.6× as long. Its main-thread input was slightly lower than the direct average. The timeout's token totals are usage observed before termination. The two direct answers and the completed delegated answer preserved the approval artifact, fresh closure review, same-directory `close`, and original-journal `resume` instructions. HarnessTax matched the recorded token categories for these four sessions, including worker totals from separate thread logs.

A separate recovery attempt set the maximum agent depth to one, explicitly told the worker to read directly, and allowed 160 seconds. It returned the handoff in 92.4 seconds. It used 242,799 main and 261,195 worker input tokens, including 462,928 cache reads, and produced 3,649 output tokens across 18 tool calls. The accountant matched the native counts and estimated $0.1649 at API rates. The changed configuration keeps this attempt outside the original comparison.

## Decision

Keep direct reading for this documentation handoff. Measure delegation again if the work has genuinely independent questions or needs separate context to fit. This pilot covers one read-only question and gives no basis for changing the required independent review step. It measured documentation answers, so it leaves implementation quality and escaped defects open under the [cross-host trial](https://github.com/michielvha/vh-adlc/issues/80).
