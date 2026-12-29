---
title: "Recovered sources and project records"
description: "Open: no verdict was recorded. The table says what each recovered source informed."
verdict: "open"
received: "2026-12-14"
urls: []
follow_ups: []
anchors:
  - recovered-sources-and-project-records
---

| Source | What it informed | Project record |
| --- | --- | --- |
| [Anthropic, Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) | A report-only prompt audit and a paired cross-host trial. | [Observability](https://github.com/michielvha/vh-adlc/issues/52), [token usage](https://github.com/michielvha/vh-adlc/issues/80) |
| [Spotify Portal AI Plugins, Shunt](https://github.com/spotify/portal-ai-plugins/) | A bounded trial of delegated reads. On one real vh-adlc documentation question, targeted reads used 24,591 input tokens. Delegation used 60,881 across the main agent and worker and omitted two operational details. | Recovered from the trial discussion. Related measurement work is tracked in [token usage](https://github.com/michielvha/vh-adlc/issues/80). |
| [MeMo, Memory as a Model (v2)](https://arxiv.org/html/2605.15156v2) | Research on finding evidence across records. The project discussion considered comparing structured follow-up questions with scoped Git and text search. | Recovered from the research discussion. No feature or trial record was found. |
| [Caveman Code launch](https://caveman.so/news/introducing-caveman-code) and [repository](https://github.com/JuliusBrussee/caveman/) | The motivation for measuring where vh-adlc spends tokens before adopting terse output. | [Token usage](https://github.com/michielvha/vh-adlc/issues/80) |
| [Mutagent](https://mutagent.io/) | The observation and evaluation loop behind an exploratory observability proposal. | [Observability](https://github.com/michielvha/vh-adlc/issues/52) |
| [Netflix Commerce, How Netflix Retrofitted Its SDLC for AI Coding Agents](https://qconsf.com/presentation/nov2026/how-netflix-retrofitted-its-sdlc-ai-coding-agents) | A comparison with vh-adlc and follow-up ideas for measuring review quality. | [Analysis](../../internal/analysis/netflix-agent-ready-sdlc.md), [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) |
| [Matt Pocock, retro](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/retro/SKILL.md) | The retrospective categories and distinction between mechanical checks and judgement. | [Session retrospective spec](../../specs/session-retrospective.md#sources) |
| [Matt Pocock, writing-for-agents](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/productivity/writing-for-agents/SKILL.md) | The shared guide on conditionally loading instructions and making completion criteria checkable. | [Agent document writing spec](../../specs/agent-document-writing.md#sources) |
| [Matt Pocock, handoff](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) | Prior art for a Markdown handoff that points to existing evidence. | [Portable session handoff spec](../../specs/portable-session-handoff.md#sources) |
| [Matt Pocock, domain-modeling](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) | Prior art for checking shared terms against code and project documentation. | [Shared domain terminology spec](../../specs/shared-domain-terminology.md#sources) |
| [Mortitech Cockpit](https://github.com/mortitech/agent-plugins/tree/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit) | Design reference for the in-session panel, agent tree and opt-in cache renewal. | [Session Cockpit spec](../../specs/session-cockpit.md#sources) |
| [Humanizer](https://github.com/blader/humanizer) | The shared prose editing guide used for reader-facing vh-adlc output. | [Personal development loop, D-28](../../specs/personal-development-loop.spec.md#owner-decisions) |
| [Anthropic's multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) | Briefs that give each worker an objective, output format and boundaries, and scale delegation to the task. | [Workstream orchestration spec](../../specs/workstream-orchestration.md#sources) |
| [Magentic-One](https://arxiv.org/abs/2411.04468) | Durable plans, progress records and replanning when a session stalls. | [Workstream orchestration spec](../../specs/workstream-orchestration.md#sources) |
| [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) and [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) | Evidence considered when limiting delegation and coordination overhead in workstreams. | [Workstream orchestration spec](../../specs/workstream-orchestration.md#sources) |
