# vh-adlc research sources

When a source comes in, save its original public URL, the version or date when available, and the vh-adlc question it relates to. For screenshots and secondary posts, look for the underlying paper, tool or talk and record any missing attribution. Add a link to the spec, analysis, issue or PR when it shows what the source informed. Update the existing entry when the same source comes up again. Keep private links and material in the owner's private records.

## Compound Engineering

Reviewed 2026-12-18. [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin) is an MIT-licensed development plugin for multiple coding harnesses. Its workflow takes a change through requirements, planning, implementation and review, then records useful lessons for future changes. It also documents an autonomous loop with pull request and CI handling.

[Compound Packs](https://github.com/EveryInc/compound-engineering-plugin/blob/main/docs/guides/packs.md) is an experimental mechanism for supplying organization-specific rules independently of the skills. A repo declares packs in `compound.yaml`. Sources can be repo-relative folders, machine-local folders or version-pinned Git repositories. The planning and review skills select applicable rules using conditions in each rule's frontmatter and cite the source file when applying a rule. The pack documentation describes semantic rule selection by the agent and an inheritance mechanism for extending a shared pack.

Areas for later evaluation in vh-adlc:

- Compare the declared source, rule provenance and organization-to-project extension model with the [configurable conventions source issue](https://github.com/michielvha/vh-adlc/issues/361) and existing [repository settings](../user-guides/configuring-a-repository.md).
- Compare task-specific context selection with the [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80). Measure whether applying only relevant rules reduces total usage and retains applicable requirements in planning and review.
- Compare its [PR babysitter](https://github.com/EveryInc/compound-engineering-plugin/blob/main/docs/guides/ce-babysit-pr.md) with vh-adlc's revision-linked review and CI evidence in the [workstream orchestration spec](../specs/workstream-orchestration.md).

The documentation establishes a close precedent for separating the development methodology from team-owned rules. The [Compound Engineering deep dive](https://github.com/michielvha/vh-adlc/issues/363) tracks the later source-grounded comparison. No integration or trial has been performed.

## Superpowers

Reviewed 2026-12-18. [Superpowers](https://github.com/obra/superpowers) is an MIT-licensed development methodology distributed as skills for multiple coding harnesses, including Claude Code, Codex, Cursor and Factory Droid. Its [workflow](https://github.com/obra/superpowers#the-basic-workflow) spans requirements, approved design, planning, isolated worktrees, implementation, review and branch completion. These responsibilities overlap with vh-adlc's [development loop](../specs/personal-development-loop.spec.md) and [lifecycle gates](../concepts/statuses-and-gates.md).

Three areas warrant a closer comparison before adopting changes:

- [Skill discovery and routing](https://github.com/obra/superpowers/tree/main/skills/using-superpowers). Compare entry behavior across Codex, Claude Code and Droid with the native discovery evidence in the [compatibility matrix](../reference/compatibility.md).
- [Execution modes](https://github.com/obra/superpowers#the-basic-workflow). Compare inline implementation followed by a fresh branch review with task-level delegation and reviews. The [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80) can compare worker and main-agent usage, time and review quality while retaining the required vh-adlc gates.
- [Session diagnosis](https://github.com/obra/superpowers#when-something-goes-wrong). Compare evidence from a malfunctioning session with the existing [session retrospective](../specs/session-retrospective.md) procedure and [observability issue](https://github.com/michielvha/vh-adlc/issues/52).

Superpowers also provides a precedent for packaging the same development method for Droid. The [Superpowers deep dive](https://github.com/michielvha/vh-adlc/issues/364) tracks the later source-grounded comparison. A comparative trial on vh-adlc has yet to run.

Superpowers separates generic development skills from the host's repository instructions. Its [skill priority rules](https://github.com/obra/superpowers/blob/main/skills/using-superpowers/SKILL.md#user-instructions) give `AGENTS.md`, `CLAUDE.md` and direct user instructions precedence. The [planning skill](https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md) also carries project-specific constraints from the specification into the plan. The reviewed documentation did not establish a configurable, version-pinned organization convention repository comparable to vh-adlc's shared conventions resolver.

Other projects explicitly separate their methodology from team knowledge. [AWS AI-DLC](https://awslabs.github.io/aidlc-workflows/harness-engineering/07-team-knowledge/) has separate framework and team knowledge directories, plus a separate rules layer. [Compound Engineering](#compound-engineering) documents experimental Compound Packs for local or ref-pinned team rules. vh-adlc already supports repository-specific instruction files, review lenses, verification commands and a project procedure through its [configuration guide](../user-guides/configuring-a-repository.md). Its shared [knowledge resolver](../../internal/knowledge/knowledge.go) currently targets `vhco-pro/docs` specifically. The [configurable conventions source issue](https://github.com/michielvha/vh-adlc/issues/361) tracks the missing capability. The distinction to test is how well the workflows reuse an organization's existing templates, checks and policies across supported harnesses.

## AWS AI-DLC Workflows

Reviewed 2026-12-18. [AWS AI-DLC Workflows](https://github.com/awslabs/aidlc-workflows) packages an adaptive development lifecycle for multiple harnesses. The [harness engineering guide](https://awslabs.github.io/aidlc-workflows/harness-engineering/00-overview/) describes a deterministic engine that advances a stage graph, a shared core with generated host-specific packages, and checks attached to stages. [Team knowledge](https://awslabs.github.io/aidlc-workflows/harness-engineering/07-team-knowledge/) lives apart from the framework's methodology and its rules layer.

Compare the stage and sensor interfaces with vh-adlc's [lifecycle gates](../concepts/statuses-and-gates.md), and its team knowledge model with the [configurable conventions source](https://github.com/michielvha/vh-adlc/issues/361). Its host adaptation is relevant to the [portability investigation](https://github.com/michielvha/vh-adlc/issues/176).

## HelixHarness

Reviewed 2026-12-18. [DiDi HelixHarness](https://github.com/didi/helixharness) provides a multi-harness development plugin with a proposal, implementation and archive workflow. Its [workflow plugins](https://github.com/didi/helixharness#workflow-plugins) let a team attach its own skills around the standard stages and pin those resources for a feature. An optional [framework iteration platform](https://github.com/didi/helixharness#a-platform-for-iterating-on-helixharness) helps maintainers evaluate usage and proposed framework changes. Compare the extension points and optional visibility with vh-adlc's [workstream orchestration](../specs/workstream-orchestration.md) and [observability research](https://github.com/michielvha/vh-adlc/issues/52).

## GitHub Spec Kit

Reviewed 2026-12-18. [Spec Kit](https://github.com/github/spec-kit) supplies reusable development processes, templates and documented outcomes for existing coding agents. Its [documentation](https://github.github.io/spec-kit/) describes agent integrations, extensions, presets, workflows and bundles for introducing or adapting the methodology to a project.

Compare its adoption path, project principles, specification-to-plan-to-task flow and extension mechanism with vh-adlc's [development loop](../specs/personal-development-loop.spec.md) and [external adopter investigation](https://github.com/michielvha/vh-adlc/issues/176). The particular question is how much initial configuration the team needs before it can complete a representative engineering task.

## OpenSpec

Reviewed 2026-12-18. [OpenSpec](https://github.com/Fission-AI/OpenSpec) supplies a specification-driven workflow for existing coding agents. It records proposals, specifications, design and tasks for a change and supports configurable workflow profiles and schemas. Its [documentation](https://openspec.dev/docs) covers project setup, tool integrations and customization, and describes a beta shared specification store.

Compare the lightweight change-artifact structure and flexible progression with vh-adlc's single [feature development document](../specs/personal-development-loop.spec.md), explicit [lifecycle gates](../concepts/statuses-and-gates.md) and [portable session handoff](../specs/portable-session-handoff.md). Assess where simpler entry or artifacts would help without losing required evidence and review.

## Factory and the Droid harness

Received 2026-12-18. [Factory](https://factory.com/) provides an enterprise coding-agent platform built around its Droid harness, supporting several model providers and client interfaces. [Workstreams](https://factory.com/product/workstreams) adds a shared workspace where an orchestrator coordinates agents, tasks and human decisions. Compare its operator experience with vh-adlc's [workstream orchestration spec](../specs/workstream-orchestration.md).

Droid's [plugin documentation](https://docs.factory.com/harness/plugins) describes compatibility with Claude Code plugin layouts, including skills, hooks and subagents. A future host trial could check native discovery, helper invocation, workflow gates, independent review and decision handling. The [compatibility matrix](../reference/compatibility.md) records vh-adlc's observed host coverage. Droid compatibility has yet to be tested.

## Software factory decision queue

Received 2026-12-18 as two LinkedIn screenshots. Stijn Haus, co-founder and CTO of airlock, describes three skills for refining requirements, implementing and independently reviewing changes, and exercising the result like a user with screenshot evidence. He reports 366 merged PRs and 78 releases in one month with two people and describes the effort of switching between concurrent work items, making decisions and verifying results. In a reply, he says every PR is reviewed by a second model, most by a third, and that he inspects changed files for unexpected changes. Steve Howell describes a text-based priority queue that presents his decisions one at a time. He still has to retain context and sometimes correct the ordering. The original post URL and independent evidence for the reported delivery figures have yet to be verified.

The [workstream orchestration spec](../specs/workstream-orchestration.md) already requires batching owner questions with options and a recommendation, and recording answers against the work item. The [Factory decision workflow](https://github.com/vhco-pro/factory/issues/1) builds on a Decisions inbox and exact-question reply receipts. A candidate follow-up is to present the next decision with its work-item context, recommendation, consequences, evidence and affected dependencies. Order actionable questions by dependency impact, owner priority and age, with an owner override. Consider holding new admissions when the volume of owner-blocked work exceeds a useful limit. Existing owner authorization and review requirements still apply to each decision.

The [Factory decision queue follow-up](https://github.com/vhco-pro/factory/issues/2) tracks the evaluation after the current workflow pilot. Under the related [observability issue](https://github.com/michielvha/vh-adlc/issues/52), measure time waiting for owner decisions, open decision count, operator time spent reconstructing context, and native-chat switches per completed work item. Compare the results across representative Codex and Claude Code runs using the existing inbox and a prioritized decision sequence. The [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) already covers evaluating independent reviews against known defects.

## The path to an AI-native SDLC

Received 2026-12-18. [Anthropic's article](https://claude.com/resources/articles/the-path-to-an-ai-native-sdlc-where-and-how-to-start), published 2026-12-17, proposes measuring delivery speed alongside quality, improving the slowest lifecycle stage with one team at a time, and evaluating automation against defects and corrections from real work.

Possible follow-up under the existing [observability issue](https://github.com/michielvha/vh-adlc/issues/52): use representative runs from the [automatic intake pilot and integration](https://github.com/michielvha/vh-adlc/issues/353) to measure elapsed time from issue intake through spec acceptance, implementation, review, CI and merge, with deployment tracked where the repository supplies that evidence. Record time spent waiting for CI, an owner decision or another dependency separately where the events allow it. Compare delivery time with escaped defects and model usage, including worker usage where available. The next decision is whether the evidence justifies a workflow or dashboard change. This is a research candidate for later evaluation with Codex and Claude Code, pending an owner decision after the pilot.

The [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) already proposes replaying confirmed defects, and [saved-session retrospectives](https://github.com/michielvha/vh-adlc/issues/185) could supply additional cases from owner corrections. Repository-defined [contract-verified merge](../../plugins/vh-adlc/references/authority.md#contract-verified-merge) provides a narrower form of risk-based approval. The proposed lifecycle timing measurement has yet to be collected.

## HarnessTax

Received 2026-12-14 with a screenshot of a LinkedIn summary. The screenshot's original post URL is unverified. The primary sources are [the paper](https://arxiv.org/abs/2612.05657), [the v1 full text](https://arxiv.org/html/2612.05657v1), [the code and token accountant](https://github.com/HarnessTax/harnesstax), [Arena's September study](https://arena.ai/blog/coding-agents-harness-tax) and [the public dataset](https://huggingface.co/datasets/melissapan/harnesstax).

- The main comparison covers eight models, three harnesses and four benchmarks, with 7,092 runs. The full study reports 11,887 runs including the Cursor subset and controlled studies. On the three coding benchmarks, noise-adjusted success-rate variation was 1.8 percentage points across harnesses with the model fixed and 15.9 points across models with the harness fixed. [Paper, sections 3–4 and appendix A](https://arxiv.org/html/2612.05657v1#S4).
- The 36 of 72 comparisons classed as similar had observed success gaps within five percentage points and a median cost ratio of 1.33×, with a maximum of 5.1×. The authors used a ±10-point equivalence margin for that comparison. Only nine pairs met a ±5-point equivalence test. With Fable 5 on Terminal-Bench 4.0, Claude Code averaged $26.26 per run and Pi averaged $12.24, with no statistically detectable difference in success. Cost is priced at public API rates. [Paper, section 4 and appendix B.1](https://arxiv.org/html/2612.05657v1#A2.SS1).
- Enabling delegation in Codex with GPT-5.6 Sol at high effort on Terminal-Bench 2.0 moved estimated cost from $0.93 to $2.84 per run. The success-rate difference was inconclusive. The study also attributes overhead to repeated instructions, tool definitions and accumulated context. It did not evaluate real user sessions or the value of independent review. [Paper, sections 6, 8 and 9](https://arxiv.org/html/2612.05657v1#S8).

For vh-adlc, this strengthens the case for measuring one optional change at a time in the existing [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80). A good first comparison is direct targeted reading versus delegation for routine fact-finding. Hold the model, task and effort constant within each host. Count main and worker usage, cache reads and writes where available, completion, defects, evidence quality and elapsed time. Keep independent review and owner approvals in the workflow. The [observability issue](https://github.com/michielvha/vh-adlc/issues/52) covers the related report-only audit.

The upstream accountant reads local Claude Code, Codex and Pi logs. It estimates API-equivalent spend from recorded usage, so a subscription report is a cost estimate and hosts may omit some calls. It is a candidate for an isolated comparison using disposable runs and checked totals. Its output on vh-adlc sessions is unverified. [Accountant documentation](https://harnesstax.github.io/accountant/), [attribution method](https://github.com/HarnessTax/harnesstax/blob/main/docs/method.md).

## Recovered sources and project records

| Source | What it informed | Project record |
| --- | --- | --- |
| [Anthropic, Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) | A report-only prompt audit and a paired cross-host trial. | [Observability](https://github.com/michielvha/vh-adlc/issues/52), [token usage](https://github.com/michielvha/vh-adlc/issues/80) |
| [Spotify Portal AI Plugins, Shunt](https://github.com/spotify/portal-ai-plugins/) | A bounded trial of delegated reads. On one real vh-adlc documentation question, targeted reads used 24,591 input tokens. Delegation used 60,881 across the main agent and worker and omitted two operational details. | Recovered from the trial discussion. Related measurement work is tracked in [token usage](https://github.com/michielvha/vh-adlc/issues/80). |
| [MeMo, Memory as a Model (v2)](https://arxiv.org/html/2605.15156v2) | Research on finding evidence across records. The project discussion considered comparing structured follow-up questions with scoped Git and text search. | Recovered from the research discussion. No feature or trial record was found. |
| [Caveman Code launch](https://caveman.so/news/introducing-caveman-code) and [repository](https://github.com/JuliusBrussee/caveman/) | The motivation for measuring where vh-adlc spends tokens before adopting terse output. | [Token usage](https://github.com/michielvha/vh-adlc/issues/80) |
| [Mutagent](https://mutagent.io/) | The observation and evaluation loop behind an exploratory observability proposal. | [Observability](https://github.com/michielvha/vh-adlc/issues/52) |
| [Netflix Commerce, How Netflix Retrofitted Its SDLC for AI Coding Agents](https://qconsf.com/presentation/nov2026/how-netflix-retrofitted-its-sdlc-ai-coding-agents) | A comparison with vh-adlc and follow-up ideas for measuring review quality. | [Analysis](../internal/analysis/netflix-agent-ready-sdlc.md), [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) |
| [Matt Pocock, retro](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/retro/SKILL.md) | The retrospective categories and distinction between mechanical checks and judgement. | [Session retrospective spec](../specs/session-retrospective.md#sources) |
| [Matt Pocock, writing-for-agents](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/productivity/writing-for-agents/SKILL.md) | The shared guide on conditionally loading instructions and making completion criteria checkable. | [Agent document writing spec](../specs/agent-document-writing.md#sources) |
| [Matt Pocock, handoff](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) | Prior art for a Markdown handoff that points to existing evidence. | [Portable session handoff spec](../specs/portable-session-handoff.md#sources) |
| [Matt Pocock, domain-modeling](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) | Prior art for checking shared terms against code and project documentation. | [Shared domain terminology spec](../specs/shared-domain-terminology.md#sources) |
| [Mortitech Cockpit](https://github.com/mortitech/agent-plugins/tree/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit) | Design reference for the in-session panel, agent tree and opt-in cache renewal. | [Session Cockpit spec](../specs/session-cockpit.md#sources) |
| [Humanizer](https://github.com/blader/humanizer) | The shared prose editing guide used for reader-facing vh-adlc output. | [Personal development loop, D-28](../specs/personal-development-loop.spec.md#owner-decisions) |
| [Anthropic's multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) | Briefs that give each worker an objective, output format and boundaries, and scale delegation to the task. | [Workstream orchestration spec](../specs/workstream-orchestration.md#sources) |
| [Magentic-One](https://arxiv.org/abs/2411.04468) | Durable plans, progress records and replanning when a session stalls. | [Workstream orchestration spec](../specs/workstream-orchestration.md#sources) |
| [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) and [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) | Evidence considered when limiting delegation and coordination overhead in workstreams. | [Workstream orchestration spec](../specs/workstream-orchestration.md#sources) |

## Sources to recover

- The external-skills screenshot discussed on 2026-12-05 led to a proposed [evidence check for hard-to-reverse spec decisions](https://github.com/michielvha/vh-adlc/issues/274). The [short link from the assessment](https://lnkd.in/ezVxJQ6P) was recovered. Its destination, the original post and the bundle ZIP remain unverified.
