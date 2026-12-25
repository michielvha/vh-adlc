# vh-adlc research sources

When a source comes in, save its original public URL, the version or date when available, and the vh-adlc question it relates to. For screenshots and secondary posts, look for the underlying paper, tool or talk and record any missing attribution. Add a link to the spec, analysis, issue or PR when it shows what the source informed. Update the existing entry when the same source comes up again. Keep private links and material in the owner's private records.

## n8n Werk

Reviewed 2026-12-22. [Riqwan T.'s announcement](https://lnkd.in/p/e7psbTuR) describes how feedback from early users shaped [n8n Werk](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/README.md), an agent workspace with its own coding harness. Of the 80 comments LinkedIn showed, ten were public. Readers asked why engineers switched from Claude Code and whether they could use local models. The [CLI contract](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/docs/cli-ci-contract.md) documents a custom model endpoint. Werk's benchmark claims remain unverified.

Questions for existing vh-adlc investigations:

- [PR review evidence](https://github.com/michielvha/vh-adlc/issues/118). Werk's [review guide](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/packages/core/src/intelligence/models/review-guide.ts) groups changed files by reading order and explains why each group matters. On a real PR, can the owner reach a decision faster with a walkthrough linked to the accepted criteria and checks for that revision? Keep the [independent review](../concepts/reviews-and-acceptance.md) in both cases.
- [Visual previews](https://github.com/michielvha/vh-adlc/issues/358). Can a comment on a native preview reach the responsible agent with the selected element and revision intact? Check what happens when the preview changes before the agent responds.
- [Workflow usage](https://github.com/michielvha/vh-adlc/issues/80). Compare Werk's per-attempt usage ledger with the counters available on each host. Include retries, child agents and memory calls. Distinguish missing costs from zero costs.
- [Skill trials](https://github.com/michielvha/vh-adlc/issues/100). Adapt Werk's [paired evaluation](https://github.com/n8n-io/werk/blob/12ef5659c13604250d8e92b4268efb7fa64173e3/packages/host/evals/skills/README.md) to check whether a correction from a [retrospective](../specs/session-retrospective.md) helps on a fresh task and whether it causes a regression when the original rule has an exception.
- [Host portability](https://github.com/michielvha/vh-adlc/issues/176). Treat Werk as a candidate. Check skill discovery, helper execution, owner approval, independent review and recovery on a disposable task before claiming support. The CLI's required skill flag instructs the model to load a skill. Verify that it actually does so.

## LinkedIn AI visibility checklist

Received 21 December 2026 as the PDF *Unlocking AI Visibility: B2B Marketer's Guide to LinkedIn*. The [guide landing page](https://business.linkedin.com/advertise/resources/unlocking-ai-visibility) is named in the PDF. It recommends topic clusters, direct answers to reader questions, concrete evidence and related social drafts derived from longer articles. The guide's marketing statistics and asserted citation effects have not been independently verified.

The [content discoverability issue](https://github.com/michielvha/vh-adlc/issues/382) and [feature document](../specs/content-discoverability.md) apply the editorial and content coverage ideas to the existing blog and SEO workflows. This work does not adopt a marketing performance target.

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

## Grok Build Projects and Grok Bot

Received 2026-12-21. [David Pan's 2027 predictions](https://www.linkedin.com/posts/davepan_everyones-doing-2027-predictions-here-are-share-7540554351161884672-tXdt/) ([original shared link](https://lnkd.in/p/ejsb8pnS)) argue that agents will increasingly determine their own orchestration, replace some SaaS tools, be assessed on their performance and rely more on verification artifacts in place of manual code inspection. These are forecasts. The post supplies no comparative evidence that agent-designed workflows outperform existing software factories.

Grok Bot is a [general-purpose persistent agent product](https://grok.com/product/bot). [Grok Build Projects](https://docs.grok.com/build/agents-window/agent/projects), formerly Cursor Projects, is the closer engineering comparison. It provides a coordinator, cloud and local workers, shared project files and subscriptions to events such as PR activity and CI runs. [Grok Build Workflows](https://grok.com/news/workflows) can generate, save and improve orchestration scripts from a task description. Its [Project quick guide](https://docs.grok.com/build/agents-window/help/ai-features/projects) also supplies explicit operating rules for worker ownership, PR checks, independent verification, review threads, media capture and owner permissions.

Areas for evaluation in vh-adlc:

- Adaptive orchestration. Compare task decomposition, selection of tools and specialists, concurrency and recovery with the existing [workstream orchestration model](../concepts/orchestration.md) and [automatic intake integration](https://github.com/michielvha/vh-adlc/issues/353). Agents can choose the execution path within the repository's configured standards, granted authority and revision-linked verification. Evaluate one discretionary change at a time against the established workflow.
- Workflow performance and learning. Extend the existing [observability](https://github.com/michielvha/vh-adlc/issues/52), [whole-workflow usage](https://github.com/michielvha/vh-adlc/issues/80) and [retrospective](../specs/session-retrospective.md) work. Compare completed outcomes, missed defects, rework, elapsed time, operator interventions and total main and worker usage. Trial a recommendation against the baseline before adopting a change to shared instructions or checks.
- Evidence-based delivery. Use [review-quality evaluation](https://github.com/michielvha/vh-adlc/issues/283), the draft [PR visual record](../specs/pr-visual-record.md) and existing [contract-verified merge](../concepts/authority.md#contract-verified-merge) to assess narrowly defined classes of changes eligible for more autonomy under repository policy. Preserve required independent review and check results for the current PR head.
- Host portability. The [Grok Build terminal agent](https://x.ai/build) documents plugins, skills, hooks, MCP, subagents and headless execution. Consider it under the [host portability investigation](https://github.com/michielvha/vh-adlc/issues/176) after the Codex and Claude Code integration pilot. Check native plugin discovery, helper execution, review and approval routes, session recovery and evidence before claiming compatibility. Reuse native project functions where they satisfy the workflow contract.

The documentation supplies a comparison for the existing workstreams. Grok Build and Grok Bot have not been tested with vh-adlc, and the proposed experiments have yet to run.

## Sheprd

Received 2026-12-21 as a screenshot of Fabien Penso's LinkedIn post. [Sheprd](https://github.com/sheprd-labs/sheprd) is an Apache-2.0-licensed workspace for running coding agents locally and remotely. Its documentation describes native chats for Claude Code and Codex, separate Git worktrees, persistent terminals, change review and phone access.

Sheprd is a candidate interface for existing vh-adlc workflows through its native agent integrations. A trial would check plugin discovery, helper execution, human decisions, independent review, lifecycle gates and session continuation from the client. A reproducible setup guide could follow a successful trial and help Sheprd users discover vh-adlc. Compatibility has yet to be tested.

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

## Property-based testing for agent-authored software

Received 2026-12-18 as two LinkedIn screenshots. Alexander Opalic (alexop.dev) argues for a future of end-to-end testing and formal verification. Konrad Karkos replies that property-based tests can run at unit level, describes four bugs found after 650 existing tests in his agent-authored product, and recommends test vectors for language ports. His product, test results and the exact LinkedIn URLs are unverified. The reply points directly to Geoffrey Huntley's article below. The preceding Vitest post Karkos mentions could not be located. The original screenshots are retained in the owner's conversation.

### Original discussion and related articles

| Source | Date and relevance |
| --- | --- |
| [Geoffrey Huntley, Automatically verifying software via loops of agony](https://ghuntley.com/agony/) | 2026-12-14. The source shared by Karkos. Proposes domain properties, a property catalogue, generated tests and exploration of failures. |
| [Huntley's announcement on X](https://x.com/GeoffreyHuntley/status/2132282573242224641) and [embedded short link](https://t.co/EVFsYrky9J) | 2026-12-14. URLs recovered from the article; post unavailable independently. |
| [Alexander Opalic, A Modern Quality Pipeline and Testing Strategy for Frontend Projects](https://alexop.dev/posts/modern-frontend-quality-pipeline/) | 2026-04-25. Recommends unit tests for logic, contracts and browser checks for their respective boundaries, explicitly for agent feedback. |
| [Alexander Opalic, What Should a Green Test Prove? Vue Testing with Vitest Browser Mode](https://alexop.dev/posts/what-should-a-green-test-prove-vitest-browser-mode/) | 2026-09-14. Distinguishes the behaviour, accessibility and appearance contracts of components, and the environments needed to observe them. |
| [Opalic's earlier LinkedIn post about fast unit tests and agents](https://www.linkedin.com/posts/alexander-opalic-55464a169_i-think-im-going-to-change-my-opinion-regarding-activity-7414183961943293952-eRX2) | Earlier statement supporting fast unit-level feedback. |
| [Huntley, The answer to AI is engineering](https://ghuntley.com/answer/) | 2026-11-12. Previous article linked by Loops of Agony; discusses verification feedback and local isolated test environments. |

### Sources and examples linked from Loops of Agony

| Source | What it covers |
| --- | --- |
| [Will Wilson, We Won, Now What?](https://www.youtube.com/watch?v=9O6T-iyC4yA) | Talk cited by Huntley. URL recovered; video and transcript could not be retrieved. |
| [Wyatt Benno's formal-methods diagram](https://x.com/wyatt_benno/status/2069107950971482608/photo/1) and [article's image](https://storage.ghost.io/c/06/e5/06e5d12b-0328-469d-a0d0-3a0f0ba34c46/content/images/2026/12/image.png) | Diagram attribution as displayed by the article; original social post not independently verified. |
| [Alperen Keles, Test, Don't (Just) Verify](https://alperenkeles.com/posts/test-dont-verify/) | 2025-12-22. Explains the difficulty of modelling, specifying and proving software, and testing as a way to find counterexamples. |
| [Hillel Wayne, Why Antithesis?](https://antithesis.com/blog/2026/hillel-joins-antithesis/) | 2026-10-30. Formal models and deterministic simulation make different trade-offs between fidelity and breadth of verification. |
| [Logic for Programmers](https://logicforprogrammers.com/) and [Wayne's Practical TLA+](https://www.hillelwayne.com/post/practical-tla/) | The article's book link and Wayne's actual TLA+ book reference. |
| [Huntley's pyramid of backpressure illustration](https://storage.ghost.io/c/06/e5/06e5d12b-0328-469d-a0d0-3a0f0ba34c46/content/images/2026/11/patch-the-planet.029.png) | Diagram accompanying the article's discussion of verification feedback. |
| [Antithesis](https://antithesis.com/) and [Jepsen](https://jepsen.io/) ([library](https://github.com/jepsen-io/jepsen)) | Distributed-system correctness and simulation testing references named in the article. |
| [Hegel](https://hegel.dev/) ([repository](https://github.com/hegeldev/hegel), [agent skill](https://github.com/hegeldev/hegel-skill)) | Multi-language property-based testing using a shared engine. |
| [Bombadil](https://github.com/antithesishq/bombadil) ([documentation](https://antithesishq.github.io/bombadil/), [agent skill directory linked by Huntley](https://github.com/antithesishq/bombadil/tree/main/.agents/skills)) | Browser and terminal UI property testing. The specific skill directory could not be retrieved independently. |
| [Antithesis skills](https://github.com/antithesishq/antithesis-skills) | Research skill that catalogues properties and evidence, plus feature workload and mutation-testing guidance. |
| [Huntley's overalls property catalogue example](https://github.com/ghuntley/overalls/tree/trunk/antithesis/scratchbook) | The actual scratchbook example linked in the article. URL recovered; directory unavailable independently. |
| [Rewind VM](https://rewindvm.dev/) | Deterministic Linux VM execution and replay reference. |

The main adaptation for vh-adlc is to make important domain invariants explicit and give agents executable feedback. A deterministic simulation platform, full-system fault exploration and its tooling remain separate research topics. The article reports the author's experience and recommendations. It does not report a controlled empirical comparison with unit tests.

### Research and further primary references

| Source | Evidence and limitations |
| --- | --- |
| [Claessen and Hughes, QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs](https://research.chalmers.se/en/publication/?id=237427) ([paper](https://www.cs.tufts.edu/comp/150FP/archive/john-hughes/quick.pdf)) | ICFP 2000. Original property-based testing and counterexample-generation approach. |
| [QuickChick](https://github.com/QuickChick/QuickChick) and [Software Foundations](https://softwarefoundations.cis.upenn.edu/) | Referenced by Keles as the companion role of randomized testing in a proof environment. |
| [Ravi and Coblenz, An Empirical Evaluation of Property-Based Testing in Python](https://cseweb.ucsd.edu/~mcoblenz/assets/pdf/OOPSLA_2025_PBT.pdf) | OOPSLA 2025. About 50 times as many killed mutants per property-based test in the studied Python suites; 76% of detected mutations found in the first 20 inputs. The observational study did not establish causation, authoring cost or maintenance cost. |
| [Goldstein et al., Property-Based Testing in Practice](https://andrewhead.info/assets/pdf/pbt-in-practice.pdf) | ICSE 2024. Thirty interviews with experienced Jane Street practitioners. Complex logic and assurance benefit; property selection, generators and judging effectiveness remain challenges. |
| [How We Built Cedar: A Verification-Guided Approach](https://arxiv.org/abs/2407.01688) and [AWS, Lean Into Verified Software Development](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/) | Referenced by Keles. Comparing a production implementation with a reference is one practical use of generated vectors. |
| [Csmith randomized compiler-testing paper](https://users.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf) and [An Empirical Study on the Correctness of Formally Verified Distributed Systems](https://www.cs.purdue.edu/homes/pfonseca/papers/eurosys2017-dsbugs.pdf) | Research cited by Keles about compiler testing and verified-system assumptions. First PDF unavailable when checked. |
| [Let's Prove Leftpad](https://github.com/hwayne/lets-prove-leftpad) and [Formal methods for the unsafe side of the Force](https://antithesis.com/blog/2026/rust_formal_methods/) | Formal verification examples cited by Wayne. |

### Test libraries and existing project standards

| Source | Applicability |
| --- | --- |
| [Go fuzzing](https://go.dev/doc/security/fuzz/) and [Go fuzzing tutorial](https://go.dev/doc/tutorial/fuzz) | Native fuzz testing and replayable corpus entries. |
| [Rapid](https://pkg.go.dev/pgregory.net/rapid) | Typed generators, shrinking and state-machine testing in Go. |
| [fast-check](https://fast-check.dev/docs/introduction/) and [Vitest integration](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/) | JavaScript and TypeScript properties, seeds, shrinking and test runner integration. |
| [Vitest, Testing in Practice](https://main.vitest.dev/guide/learn/testing-in-practice) | Official guide includes property-based testing for large input domains. |
| [Shared testing conventions](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/testing.md), [test strategy](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/test-strategy.md), [feature documents](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md) and [frontend testing](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/frontend-testing.md) | Pinned rules for both vh-adlc and Stackweaver: observable behaviour, lowest applicable layer, real integration, failure evidence, test plans and browser verification. |
| [vh-adlc settings reader review](../specs/settings-reader.md) and [test-value audit](https://github.com/michielvha/vh-adlc/issues/170) | Existing generated-input and differential evidence; cost and mutation measurement framework for adoption. |
| [Stackweaver's existing fuzz-target example](https://github.com/michielvha/stackweaver/blob/a6bb066302cf078e8baa50c9a1b5cd4a27573aef/scripts/zitadel-init/internal/config/config_fuzz_test.go) | Prior art in the adopter; the EnvOrDefault target has no assertion about the returned fallback. |

### Local pilot and follow-up

[Property-based testing pilot](../internal/analysis/property-based-testing-pilot.md) records the property catalogue, exact source revisions, generated-case results, mutation comparison, the Stackweaver run-view counterexample and reproducibility limits. The proposed adoption is a conditional property-testing rule in the shared test strategy and an evidence question for vh-adlc's existing spec and review procedures. Other domain candidates include workflow lifecycle, data persistence and run orchestration. The owner accepted selective adoption on 2026-12-18. The [shared test strategy](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/test-strategy.md#generated-inputs-and-properties), [feature Test Plan guidance](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/feature-documents.md#test-plan) and [testing evidence guidance](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/testing.md#prove-the-test-catches-the-defect) landed in [vhco-pro/docs pull request 138](https://github.com/vhco-pro/docs/pull/138). Stackweaver’s workstream evaluation is tracked in [its adoption issue](https://github.com/michielvha/stackweaver/issues/1366). The repository and plugin keep their existing docs pin pending the normal pin update.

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

## Actor ideas for workflow reliability

Received 2026-12-21. Christian Koch's [What if every agent node were an actor?](https://gearflow.com/blog/what-if-every-agent-node-were-an-actor) supplies distributed-systems design ideas for durable requests, explicit execution states and interruption recovery. The [research and architecture review input](actor-workflow-reliability.md) includes the proposed flow diagram, source maturity, a mapping to existing ownership and dispatch behavior, and candidate failure exercises for [#353](https://github.com/michielvha/vh-adlc/issues/353). The owner selected the reliability principles for current spec work. AFP interoperability is deferred pending independent adoption and demonstrated compatibility.
