---
issue: https://github.com/michielvha/vh-adlc/issues/283
---

# Analysis: Netflix's agent-ready SDLC compared with vh-adlc

Measured on 2026-12-09 against `3fa0314a` (origin/main), with plugin 0.47.0, binary 0.49.0 and conventions
`vhco-pro/docs@ad0abe5`. The question: which practices from Netflix Commerce's QCon San Francisco 2026 talk would
change how vh-adlc works, and which do we already have? The conclusions come from primary sources read in this run:
the talk's abstract, the vh-adlc tree at that commit, the pinned conventions, the repository's GitHub settings and
its pull request history. Every figure about Netflix comes from a secondary source, and the table below labels it.

[#283](https://github.com/michielvha/vh-adlc/issues/283) tracks the follow-up: the orchestrator folded all three
proposals into it with their triggers on 2026-12-09, under the owner's delegation.

## Sources

The talk is "How Netflix Retrofitted Its SDLC for AI Coding Agents" by Mark Khuzam, a senior software engineer on
Netflix's Commerce Experience Capabilities team, given on 18 November 2026.

| Source | Kind | What it holds |
| --- | --- | --- |
| [QCon SF abstract](https://qconsf.com/presentation/nov2026/how-netflix-retrofitted-its-sdlc-ai-coding-agents) and [speaker page](https://qconsf.com/speakers/markkhuzam) | Primary | The thesis (agents follow one canonical way and drift when there are several), three agent phases, and qualitative results. No numbers. |
| [InfoQ news write-up](https://infoq.com/news/2026/11/netflix-sdlc-ai-coding-agents), 23 November 2026 | Second-hand | Every number: four attempts, 45 ADRs, 300+ documents, 23 comments, the three metrics. InfoQ notes the metrics are self-reported, with no baseline details. |
| Kai Waehner's LinkedIn post (the owner's screenshot) | Second-hand | The summary this analysis started from. The public post was not found. |

No slides or video were available on 2026-12-09; InfoQ says the video follows "in the coming weeks". When it is
published, the numbers below can be checked against it.

Nothing in the InfoQ write-up contradicts the post. It adds three details the post leaves out:

- Each ADR also has AI usage notes and links to related docs and code, and ADRs "ship inside almost every repository".
- Engineers can add a `revise` label so an agent reads the review and pushes a fix to the same PR.
- "No auto-merge yet": the word "yet" is in the source.

The abstract names three agent phases (primary): decisions seed each agent session and its plan is checked against
them; a pre-review agent flags drift before human reviewers see the diff; after merge, an agent updates the
documentation to match what shipped.

## Side by side

"Gap" means a practice we lack that matters at our scale. "None" means we have an equivalent or the practice does not
apply to us.

| Their practice | Source | Our equivalent | Gap |
| --- | --- | --- | --- |
| Most of the retrofit was documentation, consistency and review | Post, InfoQ; consistency part in abstract | Started agent-first: conventions pinned per repository ([AGENTS.md](../../../AGENTS.md)), one feature document per feature ([docs/specs/](../../specs/), 61 files) | None |
| First task took four attempts: agents lacked instructions, the right APIs and mocking rules | Post, InfoQ | Task routes name the page per task, including [test strategy](https://github.com/vhco-pro/docs/blob/ad0abe541e165aef8a84c2dba682a7e51fdb2a31/conventions/test-strategy.md) for mocking and layers; `vh-adlc knowledge` validates and caches the pages at the pin before each operation | None measured; see [Decision records](#1-decision-records) |
| 45 ADRs, each with context, decision, pattern and anti-pattern, plus AI usage notes | Post, InfoQ | Two cross-repository decisions in `vhco-pro/docs/decisions/` (one superseded), shaped as choice, reason, alternative and consequences. Rules live in 25 convention pages as prose: `coding.md`, `testing.md`, `go.md` and `test-strategy.md` have no code examples and no rule IDs. vh-adlc's own product decisions sit in feature document Context sections, analysis documents and issue comments | Partial: no pattern or anti-pattern examples, no index of vh-adlc's own decisions |
| AGENTS.md as a robots.txt-style index over 300+ documents | Post, InfoQ | [AGENTS.md](../../../AGENTS.md) (34 lines) routes by task to pages at a pinned revision; the [docs README](https://github.com/vhco-pro/docs/blob/ad0abe541e165aef8a84c2dba682a7e51fdb2a31/README.md) has 34 task routes over 58 Markdown files; `vh-adlc find` locates feature documents | None at 58 documents |
| Decisions seed each agent session; the plan is checked against them | Abstract | Each operation runs `vh-adlc knowledge` first; the advisory spec review verifies claims "against the tree, the cited sources and the pinned conventions" ([reviewer brief:52](../../../plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md#L52)) | None |
| Deterministic CI: builds, tests, screenshot diffs, merge queues, canaries; agents plug into defined phases | InfoQ (list); abstract (phases) | [ci.yml](../../../.github/workflows/ci.yml) runs the binary, plugin checker and remote-gui checks; `vh-adlc gate` decides each status change from the rules block ([gate.go](../../../internal/gate/gate.go)); agents act only through named operations (spec, tasks, implement, review, ship) | None. No merge queue or canary, which a local plugin with few users does not need |
| Review agent: 23 comments on one PR, now only verified blockers, each with evidence, a fix and the ADR rule broken | Post, InfoQ | [Criterion-verdict reviews](../../specs/criterion-verdict-review.md) ([PR 286](https://github.com/michielvha/vh-adlc/pull/286)): only a criterion not `met` sends work back, from evidence the reviewer ran ([brief:144-163](../../../plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md#L144)). Spec findings are advice. Records carry `EVIDENCE` and `PROPOSAL`, but no field names the rule broken | Partial: findings do not cite a rule; see [Review](#3-review) |
| A `revise` label lets an agent push a fix to the PR | InfoQ | The author applies findings in one revision; a re-check names the criterion and the fix's commits | None |
| After merge, an agent updates docs to match what shipped | Abstract | `vh-adlc-docs-impact` runs at ship, before the PR ([ship skill:33](../../../plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md#L33)); `vh-adlc-docs-drift` audits accumulated drift | None; ours runs before merge |
| Nothing auto-merged; engineers own the code | Post, InfoQ | Repository setting `allow_auto_merge: false`; the ship skill says "Never merge" ([ship skill:113](../../../plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md#L113)); merges are the owner's. `main` has no branch protection or ruleset, so the rule is procedural | None for auto-merge; see the note below |
| Cross-service context through a commit-pinned GraphRAG per domain | InfoQ | One repository plus one docs repository at a pinned commit | None; does not apply |
| No Sev 1 on a core service in 2026; 32% more PRs year over year; developer NPS -3 to +25 over three quarters | Post, InfoQ (self-reported) | Review rounds and cost per feature ([evaluation](review-model-evaluation.md)); escaped defects after the new review model ([#283](https://github.com/michielvha/vh-adlc/issues/283), planned); retro adoption records ([evidence](../evidence/retro-adoption/)). No incident record, no throughput series, no satisfaction survey | Gap for throughput and escaped defects; incidents and NPS do not apply |

A note on owner-only merges. Branch protection would not change much here: agents act with the owner's own
credentials, so a required review cannot tell the agent from the owner. The protection that matters already holds:
auto-merge is off, and every operation's procedure forbids merging. A ruleset that requires the CI checks to pass
before any merge would stop a red merge by anyone. Nothing measured shows that has happened, so it is not proposed.

## Findings by area

### 1. Decision records

Measured: `vhco-pro/docs` at the pin has 71 files, 58 of them Markdown: 25 convention pages, 13 knowledge pages,
12 guides and 2 decisions. Decision 0001 uses Choice, Reason, Alternative considered and Consequences, and is
superseded by 0002. The documentation convention limits decisions to "a real choice with consequences across
repositories", so most rules are convention pages, not decisions. Four convention pages measured
(`coding.md`, `testing.md`, `go.md`, `test-strategy.md`, 577 lines in all) have no code blocks, no rule IDs and
three "instead of" phrasings between them.

Netflix's ADRs are closer to our convention pages than to our decisions: each states a pattern for code in that
domain. What theirs have and ours lack is the worked pair, a pattern and its anti-pattern, plus notes for agents.

Hypothesis, not measured: agents break a convention more often where the page states it only in prose. The retro
already routes a repeated mistake to the instruction that would have prevented it, so a recurring breach would show
up there first. No retro record in [`docs/internal/evidence/`](../evidence/) was read for this, so the hypothesis
stays open.

vh-adlc's own product decisions, such as "Claude builds, Codex reviews" or "the owner rejected a cap on review
rounds", live in feature documents ([criterion-verdict Background](../../specs/criterion-verdict-review.md#background)),
in `.vh-adlc/loop.yaml` comments and in issue comments. `vh-adlc find` reaches feature documents by issue or topic,
not by decision. Hypothesis, not measured: an agent re-argues a recorded decision because it cannot find it.

### 2. AGENTS.md as an index

Measured: our [AGENTS.md](../../../AGENTS.md) is 34 lines. It pins `vhco-pro/docs` at one revision and routes by task
(code, tests, features, Go, delivery, TypeScript, prose). The docs README holds 34 task routes. `vh-adlc knowledge`
returns `answered` with the revision and pin source, and fails visibly when a page is unreachable.

Netflix's problem was that agents ran out of context before reaching the right page among 300+. With 58 pages and
explicit task routes, we have not met that problem. Nothing to learn at this size.

### 3. Review

Measured, in the convention at the pin (`conventions/feature-documents.md`, Review log): a spec finding is
`FINDING`, `KIND`, `SEVERITY`, `WHERE`, `EVIDENCE` and `PROPOSAL`. A criterion record is `CRITERION`, `VERDICT` and
`EVIDENCE`. So every finding has evidence and a proposed fix. None has a field for the rule it breaks.

Does our model tie each finding to the rule it breaks?

- For gating verdicts, yes, more strictly than Netflix describes: the rule is the accepted criterion itself, quoted
  verbatim in the record, and `met` needs evidence the reviewer ran in that review.
- For spec findings and the up to five implementation advice findings, no. The reviewer is told to check against
  the pinned conventions and the repository's instructions, but the record does not say which sentence a finding
  breaks. A finding can rest on a concrete failure instead of a rule, and the convention allows that.

On noise: the evaluation counted 16 noise findings out of 56 under the old model and 12 out of 35 under the new one
over seven commits ([evaluation, Measured results](review-model-evaluation.md#measured-results)). Netflix's drop
from 23 comments to verified blockers matches what [PR 286](https://github.com/michielvha/vh-adlc/pull/286) did:
spec findings no longer block and implementation advice is capped at five. Whether quality held is open on
[#283](https://github.com/michielvha/vh-adlc/issues/283). Five criteria are residual on
[#285](https://github.com/michielvha/vh-adlc/issues/285); none of them concerns rule citation.

### 4. Deterministic CI and phases

Measured: five workflows (`ci.yml`, `lock.yml`, `preview.yml`, `release.yml`, `seo-evidence.yml`). `vh-adlc gate`
evaluates fixed conditions (`spec_review_fresh`, `accepted`, `all_met`, `impl_review_clean` and others) from the
rules block at the pinned revision. Agents work only through named operations; the binary names the next step.
GitHub reports `allow_auto_merge: false` and no branch protection on `main`.

Netflix's split, deterministic CI with agents in named phases, is ours too. Screenshot diffs belong to frontend
work, which the frontend testing standard already covers where it applies. Nothing to learn.

### 5. Outcome metrics

Measured: the repository's first commit is on 2026-10-17. Merged PRs per month: 27 in October, 107 in November,
15 in December to the 9th. A year-over-year figure is not possible for a repository under two months old.

What each of Netflix's claims would need here:

| Their claim | What we would have to measure | Fits our product? |
| --- | --- | --- |
| No Sev 1 incidents on core services | A defined severity scale and an incident record. The nearest analogue is an escaped defect: a bug issue or follow-up fix after merge that a review should have caught | Partly: escaped defects per feature, as [#283](https://github.com/michielvha/vh-adlc/issues/283) plans |
| 32% more PRs year over year | Merged PRs per period from the forge, a baseline period and a note on scope changes | Yes, cheaply, but throughput says nothing about quality alone |
| Developer NPS -3 to +25 | A repeated survey with enough respondents | No: a few developers, mostly one owner. The retro's adoption records (proposals applied or declined) are the closer signal |

InfoQ notes that Netflix's metrics are self-reported with no baseline or attribution. The same caveat would apply to
ours: a single owner's repository has no control group, so any trend is a description, not proof that a practice
caused it.

## Proposals

Ranked by harm avoided per unit of cost. Each states the harm, the simplest alternative and the verdict.

1. **Fold a small fixed metric set into [#283](https://github.com/michielvha/vh-adlc/issues/283).**
   Harm: without a baseline, nobody can tell whether the new review model or any later change helped or hurt;
   that issue exists because the owner asked whether quality degraded. Proposal: when its check runs, record in one
   dated file, for the last three features under each model, the escaped defects, review rounds, review tokens and
   merged PRs per week. Cost: an hour of `gh` queries inside work already planned. Simplest alternative: the check
   as written, without throughput. Evidence: the measured PR counts above and the issue's body. Verdict: act now,
   inside that check.

2. **Have review findings name the rule they break.**
   Harm: an advice finding that names no rule is hard for the owner to accept or decline quickly, and it is hard to
   tell a stated rule from the reviewer's taste. Simplest alternative, and the recommendation: one sentence in the
   reviewer brief asking `EVIDENCE` to quote the convention sentence, criterion or instruction the finding breaks,
   or to name the concrete failure when it breaks none. No new record field, so no binary or convention change.
   Cost: one sentence and one scenario check. Evidence: the record formats above; Netflix's claim is second-hand.
   Verdict: track. Changing the brief now would muddy the comparison [#283](https://github.com/michielvha/vh-adlc/issues/283) makes; revisit when it reports, or
   sooner if the owner declines advice findings as taste in two features.

3. **Keep an index of vh-adlc's own product decisions.**
   Harm, a hypothesis: an agent re-argues or contradicts an owner decision it cannot find, because the decision sits
   in one feature document's Background or an issue comment. Simplest alternative: nothing new, since
   `vh-adlc find` and feature document Context already hold the decisions. Cost: one page and an upkeep rule.
   Evidence: none measured in this run. Verdict: track; act when a retro or review records an agent contradicting
   a decision that was already recorded.

4. **Pattern and anti-pattern examples in convention pages.**
   Harm, a hypothesis: agents misapply a rule stated only in prose. Simplest alternative: the retro, which already
   sends a recurring mistake to the instruction that would have prevented it; an example pair belongs in a page
   only when a retro shows the same breach twice. Cost if done wholesale: large, across 25 pages in another
   repository. Verdict: reject as a project; use the retro route case by case.

5. **Nothing to learn**: the AGENTS.md index at 58 pages, deterministic CI with agents in named phases, no
   auto-merge, docs updated with what ships (ours runs before merge), and cross-service GraphRAG, which does not
   apply to one repository.

## Verdict

Act now on proposal 1 inside [#283](https://github.com/michielvha/vh-adlc/issues/283). Track proposals 2 and 3 on the
conditions named. Reject proposal 4 as a project. Most of what Netflix retrofitted, vh-adlc was built with; the
real differences are that our findings do not cite rules and that we have no throughput or escaped-defect series.

## Next decision

None in this document. [#283](https://github.com/michielvha/vh-adlc/issues/283) carries proposal 1 as part of its
check, proposal 2 as a decision for when that check reports, and proposal 3 as tracked until its trigger fires.
