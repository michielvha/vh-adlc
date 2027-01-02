---
title: "HarnessTax"
description: "Try it first: compare targeted reading with delegation in the token-usage trial, one change at a time."
verdict: "try"
received: "2026-12-14"
urls:
  - https://arxiv.org/abs/2612.05657
  - https://arxiv.org/html/2612.05657v1
  - https://github.com/HarnessTax/harnesstax
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/80
  - https://github.com/michielvha/vh-adlc/issues/52
anchors:
  - harnesstax
---

Received 2026-12-14 with a screenshot of a LinkedIn summary. The screenshot's original post URL is unverified. The primary sources are [the paper](https://arxiv.org/abs/2612.05657), [the v1 full text](https://arxiv.org/html/2612.05657v1), [the code and token accountant](https://github.com/HarnessTax/harnesstax), [Arena's September study](https://arena.ai/blog/coding-agents-harness-tax) and [the public dataset](https://huggingface.co/datasets/melissapan/harnesstax).

- The main comparison covers eight models, three harnesses and four benchmarks, with 7,092 runs. The full study reports 11,887 runs including the Cursor subset and controlled studies. On the three coding benchmarks, noise-adjusted success-rate variation was 1.8 percentage points across harnesses with the model fixed and 15.9 points across models with the harness fixed. [Paper, sections 3–4 and appendix A](https://arxiv.org/html/2612.05657v1#S4).
- The 36 of 72 comparisons classed as similar had observed success gaps within five percentage points and a median cost ratio of 1.33×, with a maximum of 5.1×. The authors used a ±10-point equivalence margin for that comparison. Only nine pairs met a ±5-point equivalence test. With Fable 5 on Terminal-Bench 4.0, Claude Code averaged $26.26 per run and Pi averaged $12.24, with no statistically detectable difference in success. Cost is priced at public API rates. [Paper, section 4 and appendix B.1](https://arxiv.org/html/2612.05657v1#A2.SS1).
- Enabling delegation in Codex with GPT-5.6 Sol at high effort on Terminal-Bench 2.0 moved estimated cost from $0.93 to $2.84 per run. The success-rate difference was inconclusive. The study also attributes overhead to repeated instructions, tool definitions and accumulated context. It did not evaluate real user sessions or the value of independent review. [Paper, sections 6, 8 and 9](https://arxiv.org/html/2612.05657v1#S8).

For vh-adlc, this strengthens the case for measuring one optional change at a time in the existing [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80). A good first comparison is direct targeted reading versus delegation for routine fact-finding. Hold the model, task and effort constant within each host. Count main and worker usage, cache reads and writes where available, completion, defects, evidence quality and elapsed time. Keep independent review and owner approvals in the workflow. The [observability issue](https://github.com/michielvha/vh-adlc/issues/52) covers the related report-only audit.

The upstream accountant reads local Claude Code, Codex and Pi logs. It estimates API-equivalent spend from recorded usage, so a subscription report is a cost estimate and hosts may omit some calls. It is a candidate for an isolated comparison using disposable runs and checked totals. Its output on vh-adlc sessions is unverified. [Accountant documentation](https://harnesstax.github.io/accountant/), [attribution method](https://github.com/HarnessTax/harnesstax/blob/main/docs/method.md).
