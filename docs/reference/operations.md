---
title: "Operations"
description: "Every vh-adlc operation: what it is for, when to use it, what you give it, what it changes and where it stops."
nav_order: 1
---

# Operations

vh-adlc ships 25 operations as skills. You can name one, or describe the work and let the generic
`vh-adlc` entry choose. In Claude Code an operation is a slash command such as `/vh-adlc:vh-adlc-spec`;
in Codex you pick it from the plugin's skills. [Installation](../get-started/installation.md) covers
each client.

## Which operation?

```mermaid
flowchart LR
  q{What do you want?} -->|build or change a feature| feat{Is there an accepted spec?}
  feat -->|no| spec[vh-adlc-spec]
  feat -->|yes, no tasks| tasks[vh-adlc-tasks]
  feat -->|yes, tasks open| impl[vh-adlc-implement]
  feat -->|not sure where it stands| resume[vh-adlc-resume]
  q -->|understand a failure or question| inv[vh-adlc-investigate]
  q -->|explicit visual learning| dive[vh-adlc-deep-dive]
  q -->|learn from a link or screenshot| scout[vh-adlc-scout]
  q -->|look after the codebase| health{Which part?}
  health -->|issues backlog| triage[vh-adlc-triage]
  health -->|dependencies and alerts| maint[vh-adlc-maintenance]
  health -->|bugs and reliability ledger| audit[vh-adlc-audit]
  q -->|documentation| docs{Which check?}
  docs -->|docs a change affects| impact[vh-adlc-docs-impact]
  docs -->|drift across the corpus| drift[vh-adlc-docs-drift]
  docs -->|are these claims true| truth[vh-adlc-docs-truth]
  q -->|coordinate many sessions| orch[vh-adlc-orchestrate]
  q -->|work through issues in the background| jobs[vh-adlc-jobs]
```

| Group | Operations |
| --- | --- |
| Entry | [vh-adlc](#vh-adlc) |
| Feature loop | [spec](#vh-adlc-spec), [tasks](#vh-adlc-tasks), [implement](#vh-adlc-implement), [review](#vh-adlc-review), [ship](#vh-adlc-ship), [resume](#vh-adlc-resume), [investigate](#vh-adlc-investigate) |
| Codebase care | [triage](#vh-adlc-triage), [maintenance](#vh-adlc-maintenance), [audit](#vh-adlc-audit), [projects](#vh-adlc-projects) |
| Documentation and content | [docs-impact](#vh-adlc-docs-impact), [docs-drift](#vh-adlc-docs-drift), [docs-truth](#vh-adlc-docs-truth), [blog](#vh-adlc-blog), [diagram](#vh-adlc-diagram), [deep-dive](#vh-adlc-deep-dive), [scout](#vh-adlc-scout), [seo](#vh-adlc-seo) |
| Sessions and host | [orchestrate](#vh-adlc-orchestrate), [jobs](#vh-adlc-jobs), [handoff](#vh-adlc-handoff), [retro](#vh-adlc-retro), [clean](#vh-adlc-clean) |

The loop and codebase-care operations start the same way: they install the verified binary, resolve the
pinned conventions and open their report with the revision they used. None of the operations grants
itself permission to publish; [authority](../concepts/authority.md) says what does.

## Entry

### vh-adlc

The front door when you name the framework but no operation. It reads your request and the repository,
picks the procedure, says which one in a sentence, and continues.

| | |
| --- | --- |
| Use it when | You know the result you want but not which operation gives it. |
| You give | A plain request, optionally with limits such as "report only" or "keep it local". |
| It changes | Whatever the selected procedure changes, within the work you asked for. |
| It stops | Before any push or publication you did not ask for, and to ask one scope question when the request is ambiguous, such as a bare "audit the docs". |

```text
Use vh-adlc to diagnose this failing test; report only.
```

## Feature loop

These follow the [loop](../concepts/how-the-loop-works.md) and its [gates](../concepts/statuses-and-gates.md).

### vh-adlc-spec

Writes or revises the [feature document](../concepts/feature-documents.md), and runs its advisory spec
review.

| | |
| --- | --- |
| Use it when | You want a new capability or a wider behavior change, or an accepted spec needs to change. |
| You give | An issue, a goal or an existing document. Add `review <path>` for the review mode. |
| It changes | The feature document on the default branch (or on its feature branch once claimed). Invoked by name, it may push documentation-only commits to the default branch. |
| It stops | At each open question, which only you answer, and at acceptance. |

```text
/vh-adlc:vh-adlc-spec Add a --json option to the status command. Keep text as the default.
/vh-adlc:vh-adlc-spec review docs/specs/status-json.md
```

### vh-adlc-tasks

Breaks an accepted document into one-commit tasks in its own Tasks section, or replans the unchecked
tail.

| | |
| --- | --- |
| Use it when | The document is `planned` with no tasks, or a review left criteria unmet. |
| You give | The document, its issue or its slug. |
| It changes | Only the Tasks section. It never ticks a task, touches a criterion or changes the status. |
| It stops | When `gate in-progress` fails on anything other than missing tasks, and when the work needs scope the document does not cover. |

### vh-adlc-implement

Claims the feature on a branch and works through the tasks, test first.

| | |
| --- | --- |
| Use it when | The document is `planned` with tasks, or `in-progress` with open tasks. |
| You give | The document, its issue or its slug. |
| It changes | A claim commit on the default branch (status `in-progress`, `branch` added), then one commit per task on the feature branch, each with its failing-then-passing test and an evidence line. It does not push the branch. |
| It stops | When the design proves wrong (back to spec through `draft`), when another session owns the feature, and before `complete` if no fresh, clean implementation review exists. |

### vh-adlc-review

Sends the committed implementation to an independent reviewer and stores the verdicts.

| | |
| --- | --- |
| Use it when | Every task is checked, or after a fix for an unmet criterion. |
| You give | The document, and optionally the model to review with. |
| It changes | A Review Log row and the returned records. It unticks every criterion the review did not return as `met`. |
| It stops | With `review pending` when no independent reviewer can run, and before a third review without your yes. |

See [reviews and acceptance](../concepts/reviews-and-acceptance.md#the-implementation-review).

### vh-adlc-ship

Delivers a finished feature as one pull request.

| | |
| --- | --- |
| Use it when | You explicitly ask to ship. "Continue" is not a ship request. |
| You give | The document and your request. |
| It changes | Fixes docs the feature made wrong, runs verification, passes `gate complete`, pushes the branch, opens or updates the one PR (`Closes` only when every criterion is met) and updates the issue. |
| It stops | Before merging, tagging, releasing or deploying. CI is reported as observed; a skipped run is never a pass. |

After an authorized merge it checks delivery and runs a follow-up review of the Deferred entries, where
you choose which become issues.

### vh-adlc-resume

Reconstructs where a feature stands and continues the next safe step.

| | |
| --- | --- |
| Use it when | You come back to a feature, or a session was interrupted. |
| You give | An issue, a document, a branch or just "continue". |
| It changes | Nothing until the next operation runs; it then follows that operation's rules. |
| It stops | After one step. It then names the next one and, when that needs nothing from you first, gives the command that starts it in a fresh session. It also stops at every decision or acceptance of yours, before ship (which needs your explicit request), and when the owning worktree is unusable or the feature has another writer. Missing state is a blocker, never a reason to restart. |

```text
/vh-adlc:vh-adlc-resume https://github.com/OWNER/REPO/issues/42
```

### vh-adlc-investigate

Measures an issue, failure or question against the live tree and reports. It never ships a fix.

| | |
| --- | --- |
| Use it when | You need a diagnosis, a root cause or an adopt-or-not verdict. |
| You give | An issue, a failure, a question or a document. |
| It changes | Nothing by default. On request, or with `findings_document: always`, it writes a findings document under the analysis folder and can file a short linked issue. |
| It stops | At its verdict: act now, track (with what would change it) or reject. |

See [investigate a problem](../user-guides/investigating-a-problem.md).

## Codebase care

### vh-adlc-triage

Verifies backlog issues against source and observed checks, ranks ready work and saves a report.

| | |
| --- | --- |
| Use it when | You want a ranked shortlist, closure proposals or a check of stale or named issues. |
| You give | A mode: `sweep`, `next`, `close`, `stale` or `ids`, and the issue IDs where relevant. |
| It changes | An uncommitted local report. Comments, labels, closures and new issues happen only after you approve the exact batch, and each published verdict needs proof from the [confined controller](../../plugins/vh-adlc/references/triage-boundary.md). |
| It stops | After the report. It never implements the issues it ranks. |

See [triage a backlog](../user-guides/triaging-a-backlog.md). Optional settings live in `.vh-adlc/triage.yaml`; see the [triage settings](../../plugins/vh-adlc/references/triage-settings.md).

### vh-adlc-maintenance

Sweeps dependency and security work across the configured repositories.

| | |
| --- | --- |
| Use it when | You want bot PRs, alerts, advisories and stale branches assessed with evidence. |
| You give | A sweep request, a selection from an earlier report, or a run ID to resume. |
| It changes | A dated report in its private run directory. Selected repairs go through a short task record, checks and an independent review. Report publication needs a committed grant or your request. |
| It stops | After the report, for you to select work. A green bot PR is not compatibility evidence by itself. |

It also checks GitHub's free security settings and automatic deletion of merged branches. Settings live
in `.vh-adlc/maintenance.yaml`; see [maintenance settings](../../plugins/vh-adlc/references/maintenance-settings.md)
and the [workflows guide](../user-guides/workflows.md#dependency-and-security-maintenance).

### vh-adlc-audit

Keeps a persistent ledger of bug and reliability findings with stable IDs.

| | |
| --- | --- |
| Use it when | You want recorded findings shown, reverified, extended by a full audit, or repaired. |
| You give | A mode: `status`, `reverify` (the default), `full`, or `fix <IDs or workstream>`. |
| It changes | `status` writes nothing. Reports stay private; ledger updates and repairs need current authority and an owned worktree. |
| It stops | When settings, the cached binary or a cached page are missing: it works offline and hands you a setup step instead of downloading. |

Settings live in `.vh-adlc/audit.yaml`; see [audit settings](../../plugins/vh-adlc/references/audit-settings.md).

### vh-adlc-projects

Inventories a cross-repository GitHub Project and recommends next work.

| | |
| --- | --- |
| Use it when | You coordinate work on a GitHub Project board that spans repositories. |
| You give | A checkout that holds `.vh-adlc/projects.yaml`. |
| It changes | Nothing, unless you approve an exact batch of issue additions or single-select field updates by its digest. |
| It stops | Before any board, view or schema change, issue edit, deletion or merge. A card grants no work authority. |

See [plan with GitHub Projects](../user-guides/planning-with-github-projects.md) and the [projects reference](../../plugins/vh-adlc/references/projects.md).

## Documentation and content

### vh-adlc-docs-impact

Finds the docs a code change makes wrong or incomplete.

| | |
| --- | --- |
| Use it when | You ask which docs a patch affects. Implement and ship run it too once a repository declares documentation roots. |
| You give | The repository, the source scope and whether you want a report or fixes. |
| It changes | Nothing in report mode. With authorization, minimal doc edits under local rules. |
| It stops | When the assessment is incomplete; that blocks the task or completion gate it runs in. |

Opt in with `Documentation impact roots: ["docs/"]` in root `AGENTS.md`. See the
[runnable example](../../plugins/vh-adlc/examples/docs-impact/README.md).

### vh-adlc-docs-drift

Audits a whole documentation corpus for accumulated drift, or consolidates selected stale docs-audit PRs.

| | |
| --- | --- |
| Use it when | Docs have drifted over time, or several docs-audit PRs need rechecking. |
| You give | `audit`, or `resolve` with the PRs, or a merged consolidation for post-merge closure. |
| It changes | A private report. Corrections, PRs, comments and closures each need their own authority. |
| It stops | At a scope question when you only say "audit the docs". |

Settings and the scanner stay in your repository; see the [settings reference](../../plugins/vh-adlc/references/docs-drift-settings.md).

### vh-adlc-docs-truth

Checks factual claims in a bounded batch of docs or agent instructions against source.

| | |
| --- | --- |
| Use it when | You want claims verified one by one. |
| You give | Nothing for the default batch, `sweep <paths>`, `meta` for instruction files, or `report` for recorded freshness. |
| It changes | Nothing: findings and proposed corrections come back in the session. |
| It stops | After reporting. Fixes and ledger updates belong to your project's own procedure. |

The selection policy is your committed `.vh-adlc/docs-truth.md`.

### vh-adlc-blog

Drafts, revises or reviews public copy: articles, announcements, install guides and community replies.

| | |
| --- | --- |
| Use it when | You need public-facing prose grounded in project evidence. |
| You give | A brief, existing copy, an editing request, or `promote <project or article>`. |
| It changes | Draft files only. An independent editor checks prose and presentation; the writer rehearses every action the copy asks readers to take. |
| It stops | Before publishing, committing, posting or messaging anyone. |

See the [article reference](../../plugins/vh-adlc/references/blog.md).

### vh-adlc-diagram

Authors a source-backed architecture diagram, or a proposed design, from repository files or a brief.

| | |
| --- | --- |
| Use it when | You need an editable architecture diagram for AWS, OCI or local infrastructure. |
| You give | The question the diagram answers, the source files or brief, and a new output directory. |
| It changes | That directory: an evidence brief, an editable draw.io file and an SVG. |
| It stops | When the main relationship is unresolved; it asks instead of guessing. |

It needs a local draw.io Desktop renderer; see the [diagram reference](../../plugins/vh-adlc/references/diagram.md).

### vh-adlc-deep-dive

Helps you understand a system or design through source-backed visuals, concrete examples and follow-up questions.

| | |
| --- | --- |
| Use it when | You explicitly want to explore how something works or challenge a design before committing to a specification. |
| You give | A technical topic, question or proposed design. In Claude Code, use `/vh-adlc:vh-adlc-deep-dive <topic>`. In Codex, select and submit `vh-adlc:vh-adlc-deep-dive` with your topic. |
| It changes | Temporary local visual artifacts when needed. The project, tracker and feature status stay intact. |
| It stops | When you finish exploring. A later feature specification or implementation follows its ordinary lifecycle. |

The host can render an inline diagram or deliver a local visual artifact. If neither route is available,
the agent gives an explanatory text diagram and names the limitation. An eligible interactive diagram can
use the bundled [Archify renderer](../../plugins/vh-adlc/vendor/archify/README.md).

### vh-adlc-scout

Compares an outside source with your project, keeps a record of the verdict and proposes at most three follow-ups.

| | |
| --- | --- |
| Use it when | Someone shares an article, post, paper, tool or repository and you want to know what it means for this project. |
| You give | A link, a screenshot or a file, for example `/vh-adlc:vh-adlc-scout <link>`. The same link with "is there anything useful in this for us?" also works. |
| It changes | One source record and the source index, pushed to the default branch, in a repository that has joined. After your approval, also the issue or comment you approved. |
| It stops | After the report when there is nothing to propose. Otherwise at one question: the exact text of each proposal, whether the repository joins, or a screenshot of a source that would not open. It writes no spec and no product code. |

[Learn from an outside source](../user-guides/workflows.md#learn-from-an-outside-source) explains the verdicts, joining
and the privacy check. The [source record reference](../../plugins/vh-adlc/references/scout.md) has the format and commands.

### vh-adlc-seo

Assesses a website's technical search readiness, measured visibility and content opportunities.

| | |
| --- | --- |
| Use it when | You want an SEO audit from free sources and your saved exports. |
| You give | The website or a brief; your SEO adapter names the domains, markets and output location. Brand names and queries in either are [sent to the host's web search provider](../user-guides/workflows.md#search-and-answer-observations) unless an authority limit forbids it. |
| It changes | One new dated run directory with `report.md`, `findings.json`, `source-coverage.json` and `observations.json`, and `prompt-sheet.md` when it proposes prompts. |
| It stops | Before calling any paid API, publishing, committing or editing the adapter. When the vh-adlc binary or a convention page is not cached: it downloads neither and gives you the setup commands. A source it cannot use is a coverage gap, never a zero. |

## Sessions and host

### vh-adlc-orchestrate

Turns a session into the orchestrator for a workstream of sub-sessions.

| | |
| --- | --- |
| Use it when | Several issues or features should run in parallel sessions. |
| You give | The workstream and its tracking issue. |
| It changes | Work items: it starts them, and ends finished ones with their chats, resources, worktrees and branches. Dated comments on issues. No feature status. |
| It stops | When the host has no room or runs as many items as it may, and for every scope, acceptance, rule, merge or release decision. |

See [orchestrate many sessions](../user-guides/orchestrating-sessions.md) for how to run it, and [orchestration](../concepts/orchestration.md) for its rules.

### vh-adlc-jobs

Manages the list of issues that agents build in the background on your own hosts.

| | |
| --- | --- |
| Use it when | You want to add, order, pause or look at agent jobs, or set up the service. |
| You give | The issue, or what you want done. |
| It changes | Labels, the pause variable and issue texts on GitHub. The service on this host only when you ask. |
| It stops | Before it creates an issue from somebody else's report: you approve the draft first. It never does a job itself, merges or releases. |

See [agent jobs](../user-guides/agent-jobs.md).

### vh-adlc-handoff

Returns a copyable Markdown note of the current conversation for a fresh session.

| | |
| --- | --- |
| Use it when | You want to continue the work in another session or client. |
| You give | Nothing; invoke it at the start of a turn. |
| It changes | Nothing. It runs no tools and leaves out credentials and raw transcripts. |
| It stops | After returning the note. You decide where to save it. |

### vh-adlc-retro

Reviews the current session for mistakes and waste that a change to the agent's environment would have
prevented.

| | |
| --- | --- |
| Use it when | You want a retrospective, or proposed changes to instructions, checks or tools after a session. |
| You give | The request, or later the news that a proposal was applied or declined. |
| It changes | It shows a ranked report in the conversation and saves only a small structured record, so later runs can see what recurs. |
| It stops | After the report. It applies none of its proposals. |

See [run a retrospective](../user-guides/running-a-retrospective.md).

A bare "what went wrong in this session?" gets a question back: a retrospective, or an investigation of a
product defect.

### vh-adlc-clean

Frees the space that killed runs left behind.

| | |
| --- | --- |
| Use it when | You ask for cleanup, or the session is blocked on space. On Linux the plugin's hooks also run `vh-adlc clean` [by themselves](../get-started/installation.md#host-cleanup), without this operation. |
| You give | The cleanup request. Ask for `--compose` or `--kind` by flag to include that engine. Each flag applies to all eligible matches for that engine. |
| It changes | It runs `vh-adlc clean --dry-run`, shows the plan, and applies with the same cleanup flags only after the dry run answers without a failing finding. It removes entries in `/tmp` and the project's temp root that the built-in rules or `.vh-adlc/cleanup.yaml` match. A cleanup request adds `--siblings`. Each of `--compose` and `--kind` requires a request for that flag. It then does the same with `vh-adlc clean --caches`, which removes old entries of the host's Go build cache. |
| It stops | If the dry run has a failing finding, it reports it and stops. What it keeps, you decide. |

See [host cleanup](cli.md#host-cleanup) in the CLI reference.
