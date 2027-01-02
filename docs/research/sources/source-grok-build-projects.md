---
title: "Grok Build Projects and Grok Bot"
description: "Try it first: the proposed experiments with orchestration, evidence and hosts have yet to run."
verdict: "try"
received: "2026-12-21"
urls:
  - https://www.linkedin.com/posts/davepan_everyones-doing-2027-predictions-here-are-share-7540554351161884672-tXdt/
  - https://lnkd.in/p/ejsb8pnS
  - https://docs.grok.com/build/agents-window/agent/projects
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/353
  - https://github.com/michielvha/vh-adlc/issues/52
  - https://github.com/michielvha/vh-adlc/issues/80
  - https://github.com/michielvha/vh-adlc/issues/283
  - https://github.com/michielvha/vh-adlc/issues/176
anchors:
  - grok-build-projects-and-grok-bot
---

Received 2026-12-21. [David Pan's 2027 predictions](https://www.linkedin.com/posts/davepan_everyones-doing-2027-predictions-here-are-share-7540554351161884672-tXdt/) ([original shared link](https://lnkd.in/p/ejsb8pnS)) argue that agents will increasingly determine their own orchestration, replace some SaaS tools, be assessed on their performance and rely more on verification artifacts in place of manual code inspection. These are forecasts. The post supplies no comparative evidence that agent-designed workflows outperform existing software factories.

Grok Bot is a [general-purpose persistent agent product](https://grok.com/product/bot). [Grok Build Projects](https://docs.grok.com/build/agents-window/agent/projects), formerly Cursor Projects, is the closer engineering comparison. It provides a coordinator, cloud and local workers, shared project files and subscriptions to events such as PR activity and CI runs. [Grok Build Workflows](https://grok.com/news/workflows) can generate, save and improve orchestration scripts from a task description. Its [Project quick guide](https://docs.grok.com/build/agents-window/help/ai-features/projects) also supplies explicit operating rules for worker ownership, PR checks, independent verification, review threads, media capture and owner permissions.

Areas for evaluation in vh-adlc:

- Adaptive orchestration. Compare task decomposition, selection of tools and specialists, concurrency and recovery with the existing [workstream orchestration model](../../concepts/orchestration.md) and [automatic intake integration](https://github.com/michielvha/vh-adlc/issues/353). Agents can choose the execution path within the repository's configured standards, granted authority and revision-linked verification. Evaluate one discretionary change at a time against the established workflow.
- Workflow performance and learning. Extend the existing [observability](https://github.com/michielvha/vh-adlc/issues/52), [whole-workflow usage](https://github.com/michielvha/vh-adlc/issues/80) and [retrospective](../../specs/session-retrospective.md) work. Compare completed outcomes, missed defects, rework, elapsed time, operator interventions and total main and worker usage. Trial a recommendation against the baseline before adopting a change to shared instructions or checks.
- Evidence-based delivery. Use [review-quality evaluation](https://github.com/michielvha/vh-adlc/issues/283), the draft [PR visual record](../../specs/pr-visual-record.md) and existing [contract-verified merge](../../concepts/authority.md#contract-verified-merge) to assess narrowly defined classes of changes eligible for more autonomy under repository policy. Preserve required independent review and check results for the current PR head.
- Host portability. The [Grok Build terminal agent](https://x.ai/build) documents plugins, skills, hooks, MCP, subagents and headless execution. Consider it under the [host portability investigation](https://github.com/michielvha/vh-adlc/issues/176) after the Codex and Claude Code integration pilot. Check native plugin discovery, helper execution, review and approval routes, session recovery and evidence before claiming compatibility. Reuse native project functions where they satisfy the workflow contract.

The documentation supplies a comparison for the existing workstreams. Grok Build and Grok Bot have not been tested with vh-adlc, and the proposed experiments have yet to run.
