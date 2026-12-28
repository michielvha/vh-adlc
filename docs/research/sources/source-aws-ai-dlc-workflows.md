---
title: "AWS AI-DLC Workflows"
description: "Open: no verdict was recorded. Its stages, team knowledge and host adaptation are worth comparing."
verdict: "open"
received: "2026-12-18"
urls:
  - https://github.com/awslabs/aidlc-workflows
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/361
  - https://github.com/michielvha/vh-adlc/issues/176
anchors:
  - aws-ai-dlc-workflows
---

Reviewed 2026-12-18. [AWS AI-DLC Workflows](https://github.com/awslabs/aidlc-workflows) packages an adaptive development lifecycle for multiple harnesses. The [harness engineering guide](https://awslabs.github.io/aidlc-workflows/harness-engineering/00-overview/) describes a deterministic engine that advances a stage graph, a shared core with generated host-specific packages, and checks attached to stages. [Team knowledge](https://awslabs.github.io/aidlc-workflows/harness-engineering/07-team-knowledge/) lives apart from the framework's methodology and its rules layer.

Compare the stage and sensor interfaces with vh-adlc's [lifecycle gates](../../concepts/statuses-and-gates.md), and its team knowledge model with the [configurable conventions source](https://github.com/michielvha/vh-adlc/issues/361). Its host adaptation is relevant to the [portability investigation](https://github.com/michielvha/vh-adlc/issues/176).
