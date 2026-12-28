---
title: "Factory and the Droid harness"
description: "Try it first: Droid could be another host, and compatibility has yet to be tested."
verdict: "try"
received: "2026-12-18"
urls:
  - https://factory.com/
  - https://docs.factory.com/
follow_ups: []
anchors:
  - factory-and-the-droid-harness
---

Received 2026-12-18. [Factory](https://factory.com/) sells an enterprise coding-agent platform built around its own Droid harness. Droid supports multiple model providers, a CLI, web and desktop clients, an SDK, and remotely executed sessions. [Workstreams](https://factory.com/product/workstreams) adds a shared workspace where an orchestrator coordinates agents, tasks and human decisions over longer projects. These are documented product capabilities. [Droid documentation](https://docs.factory.com/).

vh-adlc packages engineering workflows, specialist agents and deterministic lifecycle checks for installation in existing coding harnesses. Its [workstream orchestration spec](../../specs/workstream-orchestration.md) covers overlapping coordination needs. The direct plugin installation path and repository-owned evidence allow teams to use their existing agent and delivery tools.

Droid could be another host. Its [plugin documentation](https://docs.factory.com/harness/plugins) describes support for Claude Code plugin layouts, including marketplace manifests, skills, hooks and subagents. A future compatibility trial could check native discovery, helper invocation, workflow gates, independent review and decision handling. The existing [compatibility matrix](../../reference/compatibility.md) contains the verified host coverage. Droid compatibility has yet to be tested.
