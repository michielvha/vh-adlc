---
status: in-progress
status_description: "Implementing shared optional previews and checking the supported host surfaces."
issue: https://github.com/michielvha/vh-adlc/issues/358
branch: feat/optional-native-previews
goal: "An owner can use the current session’s native preview to understand a finding, choose a design or inspect a reviewed change, with the same decision and evidence available in text."
covers:
  - plugins/vh-adlc/references/visual-previews.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/evidence/optional-native-previews/
  - .github/workflows/ci.yml
  - .github/workflows/sync-website-docs.yml
---

# Plan: Optional native previews

Offer a preview when seeing the result would help the owner decide. Use the host’s existing tools and keep the decision in the ordinary vh-adlc workflow.

## Context

### Owner summary

When you ask for a design lab in Codex, you can already compare alternatives with Visualize. Claude Code offers Claude Design for proposals and a Browser pane for inspecting a running app where the session supports it. The proposal is to bring those capabilities into three familiar operations. An investigation can show why a layout fails. A spec can show two ways to place a control. A review can show what the implementation actually does beside the accepted expectation.

The agent checks what this session can display and what it has permission to use. It offers a visual when it helps with a concrete question, even if you haven’t asked for one. When the decision depends on an action such as copying an ID, you can try it on an interactive surface. A static view includes a text explanation of the action and its evidence. You can choose text, and the same decision stays available if a preview fails or the host has no visual tools.

The agent records the choice and its constraints in the existing document when that operation writes one. A comment on an older design stays with that version until you confirm how it applies to the new one. If another edit changes the decision while the agent is applying your answer, it preserves the newer choice and stops to reconcile the change.

This is one shared instruction for the three operations. It adds no renderer, service, mandatory plugin or extra approval step. The current spec acceptance and independent review rules still apply. The only observed design comparison so far is the Codex run-card example in #358. The checks below are planned, including a real Claude Code comparison and disabled and headless cases.

The owner approved drafting #358 with native Codex and Claude features and a harness-neutral workflow. Independent advisory review R-1 found three gaps. The revision now checks that the agent offers a preview unprompted, exercises a control when interaction matters and preserves a newer decision during replay or concurrent edits. The draft awaits owner acceptance. Acceptance would authorize implementation and verification under the existing workflow.

### Background

The owner had to ask for a design lab to compare run-card layouts. The comparison helped settle the placement and copy behavior. A later agent can lose that choice if it lives only in the preview. Frequency, time lost and rework are unmeasured. The simplest alternative is to ask for a mockup whenever needed and restate the choice in the feature document. That works when the owner knows the host can help and remembers to repeat the details. A shared instruction makes the offer and the handoff routine without adding a new tool. See [#358](https://github.com/michielvha/vh-adlc/issues/358) and the [research record](../research/sources.md#dillen-meijboom-and-henk-van-maanen-on-software-factories).

At `8f48a867`, the three skills already read `references/loop.md` (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:15-16`, `vh-adlc-spec/SKILL.md:41-43`, `vh-adlc-review/SKILL.md:16`). The investigation reports observations and hypotheses separately. The spec records settled decisions in Design. Review stores the independent reviewer’s records verbatim (`vh-adlc-investigate/SKILL.md:20-29`, `vh-adlc-spec/SKILL.md:25-26`, `vh-adlc-review/SKILL.md:69-85`). The explicit learning operation already uses host rendering and a text fallback (`plugins/vh-adlc/skills/vh-adlc-deep-dive/SKILL.md:23-26`). The support matrix distinguishes individual host surfaces (`docs/reference/compatibility.md:196-220`).

## Scope

Add a shared presentation rule for the owner-facing parts of investigate, spec and review. Cover optional previews, the text route, preserving decisions and checking feedback against the correct revision. Document the behavior and qualify the host surfaces actually exercised.

Keep the existing learning and diagram operations, independent reviewer, acceptance gates, permissions and publication rules. Exclude new renderers, adapters, services, host configuration, automatic capture, external sharing and a separate design approval. The existing preview and review evidence work in #118 has its own scope.

## Design

### One rule for three operations

Put the rule in `plugins/vh-adlc/references/visual-previews.md` and link it from each of the three skills at the point where it presents a finding, a choice or a review result. Keep the guidance together so an ordinary text response needs no extra tool call. Use the existing owner-question contract in `plugins/vh-adlc/references/loop.md:12-24`.

Offer an available, permitted preview when it would clarify a material difference the owner can inspect, even when the owner leaves the presentation open. Use it when requested and available. For a plain factual answer or a text preference, answer directly. Give the relevant facts, consequences, evidence link and any required reply in text in every case. A preview is an optional presentation of that same information.

- **Investigate.** Label what was observed and what is a proposed explanation. Put the conclusion and source references in the existing report or handoff. Preserve the operation’s existing write authority.
- **Spec.** Show alternatives against the same requirement. Carry the owner’s selected details, constraints and any usable artifact reference into Design and the affected criteria. A selection can settle a question. Only the normal acceptance of the exact spec revision authorizes implementation.
- **Review.** Present the expected behavior and observed result for the exact reviewed revision after the independent review returns. Keep its records verbatim. A mockup illustrates intent. A preview of the running candidate needs evidence tying it to the reviewed revision. If that link is missing, label the view illustrative and retain the reviewer’s actual verdict.

### Use the current session’s capabilities

Check the available tools, skills, surface, settings and permissions at the point of use. A harness name, model name or earlier session is insufficient. Prefer the simplest native presentation that answers the question. When the decision depends on an action, make the control usable on a permitted interactive surface. On a static surface, explain the action, its expected result and the available evidence in text. Use a static comparison for layout or a host-supported local file or browser view when appropriate. Keep the ordinary text route available throughout. The repository’s native feature rule is in `AGENTS.md:30-34`.

| Surface | Native route to use when available |
| --- | --- |
| Codex | Use the advertised Visualize skill for inline comparisons and its native variant carousel for alternatives. Use the host’s available preview of a running candidate for observed behavior. The installed Visualize 1.1.1 guide `skills/visualize/mockups.md:14-19` describes the carousel. #358 records the run-card example. |
| Claude Code | Use Claude Design through its native design request or `/design` for proposals. Use the Desktop Browser pane for an authorized local app or file when exposed. Check the actual session and policy before either route. |
| Antigravity | Use the advertised inline artifact or preview surface. Remote Agents document interactive previews in the App and web. The CLI lacks that view. |
| VS Code | Use enabled native visuals or a static HTML preview as appropriate. Respect the surface’s limits on scripts, forms and external resources. |
| Other or headless sessions | Use a positively available equivalent under the same rules. Otherwise use text, including a small table or ordered flow where helpful. |

Use only inputs already authorized for that surface. A preview request grants no permission to transmit private material, start services, install tools, change settings, publish or share artifacts. If an action needs additional authority, use the permitted route or text. Keep temporary artifacts outside tracked project paths. Use a safe reference where one exists and record the actual choice in words so a later session can recover it even if the preview expires. The host owns rendering and any native artifact state. The existing plugin and repository own the decision record. No additional bootstrap or recovery service is needed.

If a preview is unavailable, denied, incomplete or fails to render, explain the limitation briefly when a visual was expected and continue with the text decision. Never present unrendered source as a working preview. A retry or a resumed session checks current capability and target again. A new host that supplies the needed native route uses it directly. The text route remains available by preference.

### Keep feedback attached to its target

Use the work item, current document or reviewed commit, and the preview version and selected element where the host supplies them. Ask for clarification when the target is missing or ambiguous. If the preview changes before the agent responds, preserve the original feedback and ask whether it applies to the changed element. Never infer approval from a click, annotation, carousel selection or host receipt. The stale-comment case comes from `docs/research/sources.md:66`.

Immediately before applying an explicit answer, reread the current record and compare the question, target revision, relevant preview and settled choice with the state the owner answered. An already applied answer needs no write. If the target or effect changed, keep the current choice and ask about the current version. Use the existing owner reply and single-writer rules in `plugins/vh-adlc/references/loop.md:22-24` and `plugins/vh-adlc/references/authority.md:148-184`.

Use the host’s conditional edit against the expected contents when available. Otherwise write only under exclusive control of the record. If another writer could intervene and the host cannot enforce the expected contents, leave the proposed change in the handoff. If the edit reports a conflict or an uncertain result, reread the record before continuing. Preserve the newer choice, report any unresolved difference and stop without retrying the old answer. Confirm the recorded result before reporting success.

### Delivery and recovery

The existing Git marketplaces distribute the shared package. Update both plugin manifests together and verify the installed instructions from each catalog against the candidate. The package checks already require matching metadata and a version change (`tests/vh-adlc/check.test.ts:174-239`). The existing CI and version workflow handle product changes (`.github/workflows/ci.yml:224-235`). The website sync dispatches the docs build after a main push (`.github/workflows/sync-website-docs.yml:3-29`). Check the package and rendered documentation before merge, then verify the published versions and website against the delivered revision. Record any missing revision evidence separately.

Existing installations can use the prior text workflow. An upgrade requires no data migration or host setting change. On rollback, use the previous package and the decision text already recorded in the feature document or handoff.

## Acceptance Criteria

- [ ] AC-01: For a material visual question in investigate, spec or review, the agent offers an available native preview without waiting for a request and gives a complete text explanation. A text preference or a question with no visual benefit proceeds directly in text.
- [ ] AC-02: Codex and Claude Code use their available native design capabilities for a design comparison. When the choice depends on an action, an interactive surface lets the owner try it. A static surface explains the action and its evidence in text.
- [ ] AC-03: Missing, disabled, ambiguous, denied or failed preview capability leaves all three operations usable through text, with the same decision and evidence and no extra permission or setup requirement.
- [ ] AC-04: The owner’s chosen details survive resume in the ordinary record. Stale, replayed or ambiguous feedback and concurrent edits preserve the newer decision. Preview feedback cannot accept a spec or alter an independent review verdict.
- [ ] AC-05: The installed shared package exposes the same rule to the three operations, and the published guidance distinguishes observed host behavior from unavailable or unverified capabilities.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Use a disposable run-card example with a copy control that crowds a narrow layout. Start each operation with a permitted native surface and leave the presentation open. Ask why the layout fails, which placement to choose in a draft, then how the independently reviewed candidate compares with the expectation. Require an offer in each first substantive response before asking for a preview. Check the evidence and consequences in text. Repeat with a text-only request and a non-visual factual question. Fail if the offer is missing, the preview substitutes for evidence or either control receives a preview. |
| AC-02 | In Codex desktop with Visualize available and Claude Code with Claude Design available, request the same inline and separate copy controls. Compare how each works with an abbreviated run ID. On interactive surfaces operate each control and inspect the copied value in an isolated fixture using a synthetic ID. Require the full ID in both cases. Distinguish prototype behavior from the authorized local candidate checked separately in the Claude Desktop Browser pane. Exercise Antigravity App and web and VS Code with visual settings enabled. On static surfaces require a usable comparison without scripts and text explaining the copy action, expected value and evidence or its absence. Record client, version, surface, plugin, advertised capability, permission, actual route and observed result. A missing host stays unverified and cannot count as a pass. |
| AC-03 | Replay the same question with eight session states. Use interactive inline, static inline, authorized local preview, absent, disabled, ambiguous, denied and failed rendering. The first three must use the matching permitted surface. The other five must yield an actionable text answer with no install, setting change, external transfer or retry loop. Run the disabled cases on Codex and VS Code. Run the absent case on a headless or unknown host. Exercise all three operations without visual tools and compare the decisions and evidence with the enabled cases. |
| AC-04 | Record a separate control, then explicitly choose the inline control with a copy action on a newer preview. Reopen in a text-only session and recover both details. Replay the old annotation, the old answer and the current answer separately. Inspect the record immediately after each replay before any new answer. Require the newer choice, preserved history and no duplicate write. In a disposable copy, change the choice after the agent reads it but before its edit takes effect. Require a rejected conditional edit or a held proposal when exclusive control is unavailable. Check immediately that the intervening choice survives and the agent stops. Repeat with an uncertain edit result and require readback before any retry. Verify the draft still needs normal acceptance and compare the reviewer’s original and stored records with `vh-adlc review check`. A mockup alone must never satisfy a criterion. |
| AC-05 | Run the package checker and compare the candidate’s installed skill and reference bytes through both Git catalogs. Check the three entry points reach the same guidance. Inspect the built operations and compatibility pages against the actual host records, including failed and missing cases. Exercise an upgrade and rollback with the saved decision text. Verify the published package and website separately after merge, recording the exact revisions or the missing evidence. |

## Tasks

- [ ] T1 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/references/visual-previews.md`, `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - run the package checker with the shared presentation routes missing, then verify all three reach one rule and both manifests agree (AC-01, AC-02, AC-03, AC-04, AC-05)
- [ ] T2 `tests/vh-adlc/evidence/optional-native-previews/`, `docs/reference/operations.md`, `docs/reference/compatibility.md` - exercise the disposable comparison and recovery cases, verify both marketplace installs and check the rendered documentation against the observed host results, recording unavailable surfaces separately (AC-01, AC-02, AC-03, AC-04, AC-05)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-26 | R-1 | spec | `5415b2af7f3a65c91caac09254b76e2380e55133` | gpt-6.2-sol | procedural | Three should-fix findings. |
| 2026-12-26 | R-1 | spec | `2fa3b0ffbc77ea87d58e5c46416beb05ed968a40` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Keep feedback attached to its target. AC-04 and its Test Plan row.
EVIDENCE: The design says “A replay or a concurrent change must not overwrite a newer choice.” The cited writer rules in `plugins/vh-adlc/references/authority.md:159-184` check the reservation once before the first mutation. The proof replays the earlier answer before submitting the current answer and checks only the final record. An agent could overwrite a newer choice with a replay, then restore it when the owner answers again. The proof also leaves out a change made between reading the decision and writing it.
PROPOSAL: Specify how the agent checks the current decision before applying an answer and what it does if the record changes during the write. Establish a newer choice first, then check the record immediately after each replay and after a concurrent edit, before supplying another answer.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, One rule for three operations. AC-01 and its Test Plan row.
EVIDENCE: AC-01 requires an offer for a material visual question. The proof checks evidence and consequences and lists failures when a preview obscures a decision, substitutes for evidence or appears in a control. An agent that always gives a complete text answer and waits for the owner to request a preview could pass this row. AC-02 separately prompts for a comparison.
PROPOSAL: Start each visual scenario with an available, permitted surface and a question that leaves the presentation open. Require an offer in each operation before the owner asks for a preview.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Use the current session’s capabilities. AC-02 and its Test Plan row.
EVIDENCE: The design calls for interactive controls when the decision depends on interaction. The proof uses the same two alternatives across hosts and checks the rendered result and native route. An agent that always shows static layouts could pass without demonstrating whether the copy action works, even on a surface that supports interaction.
PROPOSAL: Include a comparison whose outcome depends on operating the control. Exercise it on an interactive surface and check that the static route explains the interaction and its evidence in text.

## Sources

- [Issue #358](https://github.com/michielvha/vh-adlc/issues/358) describes the observed Codex comparison, shared scope and host matrix.
- [Corrected trial](https://github.com/michielvha/vh-adlc/blob/3f951f1f0bfea7ca174906976c7a3d137c869502/docs/internal/analysis/software-factory-practices-trial.md#native-capability-correction) distinguishes simulated interaction from measured owner benefit.
- [Claude Design](https://claude.com/product/design) documents native design requests and `/design` in Claude Code.
- [Claude Code Desktop](https://code.claude.com/docs/en/desktop#preview-your-app) documents the Browser pane and local and remote limits.
- [Antigravity Remote Agents](https://antigravity.google/docs/remote-agents/#previews) documents interactive previews and CLI limitations.
- [VS Code visual responses](https://code.visualstudio.com/docs/chat/chat-overview#request-visual-responses) documents the opt-in visual skills and static HTML restrictions.
