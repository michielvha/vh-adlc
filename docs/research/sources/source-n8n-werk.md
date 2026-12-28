---
title: "n8n Werk"
description: "Open: no verdict was recorded. It raises questions for five existing investigations."
verdict: "open"
received: "2026-12-22"
urls:
  - https://lnkd.in/p/e7psbTuR
  - https://github.com/n8n-io/werk
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/118
  - https://github.com/michielvha/vh-adlc/issues/358
  - https://github.com/michielvha/vh-adlc/issues/80
  - https://github.com/michielvha/vh-adlc/issues/100
  - https://github.com/michielvha/vh-adlc/issues/176
anchors:
  - n8n-werk
---

Reviewed 2026-12-22. [Riqwan T.'s announcement](https://lnkd.in/p/e7psbTuR) describes how feedback from early users shaped [n8n Werk](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/README.md), an agent workspace with its own coding harness. Of the 80 comments LinkedIn showed, ten were public. Readers asked why engineers switched from Claude Code and whether they could use local models. The [CLI contract](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/docs/cli-ci-contract.md) documents a custom model endpoint. Werk's benchmark claims remain unverified.

Questions for existing vh-adlc investigations:

- [PR review evidence](https://github.com/michielvha/vh-adlc/issues/118). Werk's [review guide](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/packages/core/src/intelligence/models/review-guide.ts) groups changed files by reading order and explains why each group matters. On a real PR, can the owner reach a decision faster with a walkthrough linked to the accepted criteria and checks for that revision? Keep the [independent review](../../concepts/reviews-and-acceptance.md) in both cases.
- [Visual previews](https://github.com/michielvha/vh-adlc/issues/358). Can a comment on a native preview reach the responsible agent with the selected element and revision intact? Check what happens when the preview changes before the agent responds.
- [Workflow usage](https://github.com/michielvha/vh-adlc/issues/80). Compare Werk's per-attempt usage ledger with the counters available on each host. Include retries, child agents and memory calls. Distinguish missing costs from zero costs.
- [Skill trials](https://github.com/michielvha/vh-adlc/issues/100). Adapt Werk's [paired evaluation](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/packages/host/evals/skills/README.md) to check whether a correction from a [retrospective](../../specs/session-retrospective.md) helps on a fresh task and whether it causes a regression when the original rule has an exception.
- [Host portability](https://github.com/michielvha/vh-adlc/issues/176). Treat Werk as a candidate. Check skill discovery, helper execution, owner approval, independent review and recovery on a disposable task before claiming support. The CLI's required skill flag instructs the model to load a skill. Verify that it actually does so.
