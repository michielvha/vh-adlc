---
title: Software factory practices trial
type: analysis
issue: https://github.com/michielvha/vh-adlc/issues/283
---

# Software factory practices trial

Measured 2026-12-19. The [source discussion](../../research/sources.md#dillen-meijboom-and-henk-van-maanen-on-software-factories) prompted three questions: whether visual requirements interviews reduce later intervention, whether persistent review findings reduce repeated reporting, and whether stronger tests belong in the repository's verification path. The investigation uses existing vh-adlc operations and acceptance boundaries. The source revision is [cd769d32](https://github.com/michielvha/vh-adlc/commit/cd769d32c3622c91b059b90904bd0dc564ae5fc9). The refreshed main, `f609b5bf`, changes two dependency workflow files and leaves the relevant sources identical.

## Verdict

Track two bounded workflow experiments through [#358](https://github.com/michielvha/vh-adlc/issues/358), [#353](https://github.com/michielvha/vh-adlc/issues/353) and [#283](https://github.com/michielvha/vh-adlc/issues/283). Keep property checks selective under [#170](https://github.com/michielvha/vh-adlc/issues/170), using the existing measured testing pilot. No additional review cycle, test framework, dispatch service or mandatory design approval is justified by this evidence.

The conventions were resolved with the locked 0.70.0 binary, using the repository pin `bde4301e1da4e73f3fb564a1323dcaa6310819f0`. The findings distinguish external observations, local simulation, historical review evidence and new test executions. No product implementation or live Factory integration was exercised.

## 1. Requirements interview and optional visual choice

**Harm.** A material choice discovered after accepted scope may require revising the feature document, repeating review and changing implementation. The frequency and cost in vh-adlc are unknown. The simplest alternative is to ask the same consequential questions in the current `vh-adlc-spec` flow, batching independent choices and sequencing dependent ones, with a small drawing when it clarifies a choice.

### Observed external case

The public [Consultatie #20 activity](https://gitlab.com/datastelsel.nl/federatief/consultatie/consultatie/-/work_items/20) starts from a rough PDF export request. The recorded Gas City questions cover twelve explicit choices in four substantive rounds, followed by explicit acceptance of prototype v3. This count excludes administrative receipts and treats the approval question as a separate step.

| Round | Choice group | Concrete dependency |
| --- | --- | --- |
| 1 | Access, organisation identity, privacy | Defines who can use the controls and what each report may contain. |
| 2 | Inline panel or page, section scope, existing actions | Determines which interactive design to refine. |
| 3 | Full content, shared answers, portrait or landscape | Builds on the chosen page and prototype v2. The owner additionally removed an example-document action. |
| 4 | Cache, wait budget, direct download or preview | Settles operational behavior and the remaining reader interaction in v3. |
| Approval | Exact published v3 | The record distinguishes the previous requirements answers from approval of that design. |

The issue links a merged delivery MR. The recorded process demonstrates staged decisions. The time saved, native harness usage, quality of the implementation and live behavior are unknown. The source project maintains its own ticket and prototype procedure.

### Local comparison

The [source of the local demonstration](../evidence/software-factory-practices/requirements-preview.html.txt) presents the same panel-versus-page question and consequences with ordinary text or with two schematic designs. It simulates recording an answer, changing the choice, optional prototype approval and separate canonical spec acceptance. It uses no tracker, native agent or execution connector. The [retained browser check](../evidence/software-factory-practices/requirements-preview-check.cjs.txt) exercised both presentations.

| Chromium viewport | Text fallback and two visual options | Revision change invalidates prior acceptance | Prototype approval alone keeps implementation waiting | Latest spec acceptance | Layout and script errors |
| --- | --- | --- | --- | --- | --- |
| 736 px | Pass | Pass | Pass | Pass | 704 px available and used, zero overflow and uncaught script errors |
| 320 px | Pass | Pass | Pass | Pass | 288 px available and used, zero overflow and uncaught script errors |

The initial headless attempt failed before rendering with a host sandbox process error. The local browser execution outside that restriction passed. The fixture establishes the interaction and its simulated gate only. It cannot establish that an owner makes better decisions with the previews, or that a native host implements the acceptance semantics. In the simulation, text requires a choice, recording the answer and accepting the spec. The visual presentation adds the optional preview interaction; a mandatory extra approval would increase decision steps.

The current [spec skill](../../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md) already routes material judgement to Open Questions and records settled choices in Design. The [owner question contract](../../../plugins/vh-adlc/references/loop.md#link-the-work-you-refer-to) already provides links, consequences and replies bound to the target. Preserve those mechanisms.

### Native capability correction

The demonstration used Codex's existing Visualize skill. The owner already used its design carousel to compare a real run-card change in Stackweaver ([PR #1367](https://github.com/michielvha/stackweaver/pull/1367), also described in #358). The synthetic comparison reproduces an available presentation, so it provides no evidence for building a new visual-design tool. The [visual deep-dive skill](../../specs/deep-dive.md) shipped through [#360](https://github.com/michielvha/vh-adlc/pull/360) with native-renderer guidance. Its human-led verification is still tracked in #359. The repository's [native harness rule](../../../AGENTS.md#native-harness-features) directs the plugin to use native capabilities when available.

Anthropic's [2026-12-14 announcement](https://claude.com/changelog/claude-design-built-into-claude) confirms that Claude Design is integrated into Claude conversations and Claude Code. Its [product documentation](https://claude.com/product/design) describes natural-language design requests and `/design` in Claude Code. That is a more direct candidate for design proposals than a separate browser renderer. Actual availability in each account, host surface and policy remains to be verified.

**Follow-up.** Under #358, use the existing native design capabilities when a consequential choice benefits from visualization. Reuse the observed Codex run-card case as a baseline. Check native Claude Design where available and preserve the design choice, constraints and artifact reference in the canonical feature document. The owner still accepts that document. A later real workflow comparison can measure owner minutes, clarification rounds, subsequent material questions and rework. A text fallback should retain the same decision semantics. Under #353, exercise the accepted-versus-unaccepted boundary in the existing automatic-intake pilot. Only configured eligible, accepted work enters unattended implementation. The candidate enhancement is the sequence and retention of consequential decisions using existing tools. It requires no additional design UI, mandatory prototype approval or ticket lifecycle.

## 2. Carry advisory findings across implementation reviews

**Harm.** Repeated advice makes the owner reconstruct which issues remain open and obscures new information. The simplest alternative is a short disposition list alongside the existing verbatim Review Log, referencing each review and finding. The list is a presentation aid and has no effect on a criterion verdict or its evidence.

### Historical replay

The [session-owned cleanup feature #317](../../specs/session-owned-cleanup.md#review-log) has one advisory spec review and five implementation reviews under the criterion-verdict model. Each implementation review records two advisory findings. I read all 16 finding records, then grouped the ten implementation findings by underlying problem and verified the membership against the raw review records. All ten implementation records have distinct exact text. Finding IDs reset on each review, and F-01/F-02 in R-1 refer to other problems, so IDs alone are insufficient as cross-review identity.

| Proposed group | Source records | Latest evidence at R-6 |
| --- | --- | --- |
| Incomplete `covers` for changed guidance | R-2 F-01, R-3 F-01, R-4 F-01, R-5 F-01, R-6 F-01 | Still present at the reviewed revision; the affected-file list widened in R-5 from the operations guide to also include the compatibility guide and lifecycle reference. Preserve those two additional affected paths. |
| Website build not tied to triggering product revision | R-2 F-02 through R-6 F-02 | Still present at the reviewed revision; the later record retains the same source revision concern. |

The grouped view has two active entries with ten original observations. Eight repeated presentations can be collapsed while retaining their evidence and the two newly identified affected paths. This is an 80% reduction in displayed rows for this single case, with no change to the original records. Neither group can be marked resolved from the R-6 record. All acceptance-criterion verdicts remain separate. R-6 records all four criteria met; earlier rechecks addressed the unmet criterion, so this replay does not establish that the repeated advice caused review rounds or wasted model calls.

The manual grouping is a retrospective, unblinded single-case observation. It is not a validated semantic matcher. No fresh model call, source defect reproduction or automated suppression was performed. An existing [persistent audit workflow](../../../plugins/vh-adlc/references/audit.md) already carries finding identity and re-verification outcomes. Reuse its lessons without requiring the same data model for feature reviews. The earlier [Netflix comparison](netflix-agent-ready-sdlc.md#3-review) also identified rule citations as a gap for non-criterion advice. When a finding is rooted in a convention or explicit decision, record its source in the evidence field that already exists.

**Follow-up.** Under #283, add the grouped #317 history as a reporting case and evaluate several additional reviewed features, including deliberately similar but distinct findings, new affected paths, accepted residuals and a verified fix. Under [#52](https://github.com/michielvha/vh-adlc/issues/52), consider a read-only view over the canonical records after those evaluations. Measure repeated displayed rows, false merges, false splits and owner reconstruction effort. Require zero lost distinct defects and zero falsely closed findings in the trial. A later model must still independently establish criterion verdicts. Do not suppress raw review evidence or relax the current retry/approval rules.

## 3. Risk-specific verification on the golden path

**Harm.** Example tests can miss defects while indiscriminately adding large suites increases feedback time. The simplest alternative is to add bounded generated or exhaustive cases only where the existing tests miss a meaningful invariant and keep existing test layers and CI ownership. Use current verification rungs and repository-controlled checks.

The existing [property-based testing pilot](property-based-testing-pilot.md) already sampled 12 changes to vh-adlc settings and Stackweaver frontend logic. Recounting its [retained machine results](../../../tests/vh-adlc/evidence/property-based-testing-pilot/mutation-results.json) finds all three unchanged controls passing every suite, with the following catches:

| Sample | Existing examples | One generated input | 20 inputs | Full bounded properties |
| --- | ---: | ---: | ---: | ---: |
| 12 sampled logic mutations | 6 | 7 | 11 | 12 |

The generated checks caught six mutations missed by the existing examples in this selected sample, with the full bounded input sets. Example and generated checks have complementary value. The prior pilot includes a synthetic frontend discrepancy whose real product reachability was not established there. Do not treat it as a production defect count. The current vh-adlc tree already includes the property tests from [d16f4ffc](https://github.com/michielvha/vh-adlc/commit/d16f4ffc71ceccd803c8147abe0376d055ea1d22).

Fresh, uncached `go test -count=1 -v -run '^(TestSettingsJSONRoundTrip|TestGeneratedTestPlanIDs)$' ./internal/settings ./internal/doc` at the assessment tree passed 500 bounded settings cases and 64 generated Test Plan arrangements. Reported package times were 0.071 s and 0.013 s, respectively, on Go 1.27.4. The first attempt failed at setup due to the read-only Go build cache; the authorized retry used the existing cache and executed both named tests. This is evidence for the two selected properties, with no full suite or CI claim.

**Follow-up.** Keep #170 as the home for selecting generated cases and sampled mutation controls based on incremental detection and runtime. Reuse the current [stage-scoped verification rungs](../../specs/stage-scoped-verification-rungs.md) and repository CI for the checks that need integration, migration, browser or deployment evidence. Audit the affected repository's existing checks before adding another layer. Post-deployment smoke tests require the repository's deployment proof and actual target. No new universal suite or CI gate is justified by the selected mutations.

## Reproducing the presentation trial

The retained HTML is a fragment. Copy it to a temporary `.html` file, render it with the installed Visualize renderer, and provide the resulting standalone path to the copied `.cjs.txt` check (renamed `.cjs`). Use an existing Playwright installation; set `PLAYWRIGHT_MODULE` to its module path if it is not on Node's normal resolution path. The browser check expects the renderer's iframe. No credentials or external application are needed.

The follow-up conditions are evidence from the owner's actual decisions, reviewed examples with retained finding dispositions, and measured validation value on a representative adopter. Implementation follows the existing issue and specification workflow after the corresponding owner decision.
