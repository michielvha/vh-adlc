---
title: "Software factory decision queue"
description: "Try it first: one owner decision at a time could save attention. The evaluation follows the current pilot."
verdict: "try"
received: "2026-12-18"
urls: []
follow_ups:
  - https://github.com/vhco-pro/factory/issues/2
  - https://github.com/michielvha/vh-adlc/issues/52
anchors:
  - software-factory-decision-queue
---

Received 2026-12-18 as two LinkedIn screenshots. Stijn Haus, co-founder and CTO of airlock, describes three skills for refining requirements, implementing and independently reviewing changes, and exercising the result like a user with screenshot evidence. He reports 366 merged PRs and 78 releases in one month with two people and describes the effort of switching between concurrent work items, making decisions and verifying results. In a reply, he says every PR is reviewed by a second model, most by a third, and that he inspects changed files for unexpected changes. Steve Howell describes a text-based priority queue that presents his decisions one at a time. He still has to retain context and sometimes correct the ordering. The original post URL and independent evidence for the reported delivery figures have yet to be verified.

The [workstream orchestration spec](../../specs/workstream-orchestration.md) already requires batching owner questions with options and a recommendation, and recording answers against the work item. The [Factory decision workflow](https://github.com/vhco-pro/factory/issues/1) builds on a Decisions inbox and exact-question reply receipts. A candidate follow-up is to present the next decision with its work-item context, recommendation, consequences, evidence and affected dependencies. Order actionable questions by dependency impact, owner priority and age, with an owner override. Consider holding new admissions when the volume of owner-blocked work exceeds a useful limit. Existing owner authorization and review requirements still apply to each decision.

The [Factory decision queue follow-up](https://github.com/vhco-pro/factory/issues/2) tracks the evaluation after the current workflow pilot. Under the related [observability issue](https://github.com/michielvha/vh-adlc/issues/52), measure time waiting for owner decisions, open decision count, operator time spent reconstructing context, and native-chat switches per completed work item. Compare the results across representative Codex and Claude Code runs using the existing inbox and a prioritized decision sequence. The [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) already covers evaluating independent reviews against known defects.
