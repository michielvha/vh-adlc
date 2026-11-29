---
status: draft
status_description: "Narrowed at the owner's request on 2026-11-29. Independent spec review is next."
issue: null
goal: "Feature specs use settled user-facing terms consistently and show where their meanings come from."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/skills/vh-adlc-spec/
  - docs/get-started/installation.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/loop/glossary.test.ts
  - tests/vh-adlc/domain-terminology/
---

# Plan: Shared domain terminology in feature specs

Give `vh-adlc-spec` one conditional step to check shared terminology against project evidence and settle consequential ambiguities.

## Context

### Owner summary

When a feature uses or changes a shared user-facing term, or exposes competing meanings of a user-facing term that affect the feature, `vh-adlc-spec` checks relevant code and existing project docs. It follows recorded owner decisions. It asks the owner one concrete question when a meaningful choice remains. The feature uses the settled meaning and links to its existing definition when available. Projects without a shared definition use the feature glossary.

When the owner agrees to a change in existing domain docs, the draft can record the wording and target for ordinary feature work. This feature adds one authoring step. The owner narrowed it on 2026-11-29. The test plan covers the existing-definition and feature-glossary paths, the owner decision and the packaged skill. These checks are planned. Acceptance authorizes implementation of this scope.

### Background

A spec may say an account is closed without settling whether sign-in is disabled or its data is deleted. Another feature can repeat the ambiguity or implement the wrong behavior. How often that happens is unmeasured. A feature-local glossary remains the simplest way to explain one feature. A short shared-term check helps the next author find the existing definition and identify any disagreement that still needs the owner.

The [feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) requires glossary rows and a criterion for new or changed user-facing terms. The existing spec skill routes plausible decisions through Open Questions (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84`). The loop's own terminology has an established reference checked by `tests/vh-adlc/loop/glossary.test.ts:1`.

## Scope

- Add the step to `vh-adlc-spec` authoring and normative revision where a feature uses or changes a shared user-facing term, or where competing meanings of a user-facing term affect the feature.
- Use existing project documentation or the existing feature glossary. Record agreed documentation changes through the ordinary feature process.
- The owner approved leaving new glossary provisioning, repository-wide reconciliation and new glossary verification machinery outside this feature.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Shared term | A user-facing term whose meaning applies across features or already appears in project domain documentation. |

### Check the term

When the scope trigger applies, read the relevant code, examples and any existing glossary or domain documentation. Identify the intended domain when a name legitimately has different meanings. Follow a recorded owner rule that settles the meaning and cite conflicting evidence the feature needs to address. If the existing rules leave a material choice, ask through Open Questions and give one concrete example of the difference.

Use the settled term consistently in the feature behavior, examples and criteria. Link its existing definition from the feature glossary when there is one. Use the feature glossary itself when no shared definition exists. Include a definition's source in `covers` when the feature depends on its meaning, and apply the existing criterion rule for new or changed user-facing terms.

An agreed change to existing project documentation is ordinary feature work. Record its target and wording in the draft and scope its verification under the normal feature procedure. The spec authoring step writes the feature document. Any agreed glossary edit lands with the authorized feature implementation.

### Delivery and proof

Bump the two matching version manifests for `plugins/vh-adlc`. Map every distinct published source documented in `docs/get-started/installation.md`. Codex, VS Code Local and Claude Code use the repository catalogs. Antigravity uses the shared package directly from the repository tree. Publish the workflow guide as GitHub Markdown in `docs/user-guides/workflows.md`.

Commit a native proof runner at `tests/vh-adlc/domain-terminology/run.ts` using disposable fixtures and existing host capture where applicable. Invoke it as `bun tests/vh-adlc/domain-terminology/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>`. Keep the native trace, draft, relevant diff and installed package identity in the private run directory. The current document format and the existing implementation path apply.

## Acceptance Criteria

- [ ] AC-01: When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
- [ ] AC-02: The feature uses the settled meaning consistently and links to an existing shared definition. When the feature depends on that definition, its source appears in `covers`. The feature glossary supplies the definition when a shared one is absent. Agreed changes to existing docs are recorded for ordinary feature work.
- [ ] AC-03: The terminology step only changes the feature draft and adds no extra questions for feature-local terms or terms the evidence settles.
- [ ] AC-04: The updated spec skill is present in the exact candidate through the existing package routes, and the workflow guide explains where the terminology decision and result go.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | On both clients, run the `term-conflict` fixture where code and existing documentation disagree and the choices produce different behavior. Verify the evidence and owner question. Repeat with an explicit owner rule that resolves the conflict and verify the draft cites the rule and raises no new question. |
| AC-02 | Answer the fixture question. Compare affected wording, examples and criteria with the selected meaning. Verify the shared definition link, source in `covers` and the draft's target and wording for the agreed edit. Repeat with a shared term and no existing definition and check that the meaning lives in the feature glossary. Change a covered definition on the fixture's default branch and verify that the existing freshness check detects it. |
| AC-03 | Run `local-term` and an uncontested shared-term case. Compare the tree before and after each drafting run, including the glossary in the shared-term case. Confirm the draft is the only changed file and no unnecessary question was added. |
| AC-04 | Run the package checker and existing loop glossary tests. Check the exact candidate bytes from each catalog and the documented direct source route. Use isolated profiles for native install and in-place upgrade of verified prior Codex and Claude Code installs. Start fresh sessions, verify the loaded package and use the updated guide to locate the owner decision and recorded term. |

## Tasks

None yet.

## Open Questions

None.

## Deferred

- D-01: Creating a new shared glossary or domain documentation source through the spec process. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: A special glossary edit, link and reconciliation workflow beyond ordinary feature verification. From: owner cut on 2026-11-29. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `1a46139c6c157888555a64d4abdaf61455f1e131` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix, 1 nit |
| 2026-11-29 | R-2 | spec | `e062f286f58c556dc8f96926c9ebb285f7e3bf56` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Context / Background, Design / Resolve terms with the owner, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: AC-01 requires an owner question whenever competing meanings affect behavior. Design limits questions to plausible choices, as does the pinned conventions/feature-documents.md:166-173. If the project instructions already settle the meaning and the code diverges, following the pinned rule fails AC-01.
PROPOSAL: Require an owner question only when the project’s recorded rules leave a plausible choice. Add a fixture where the rules settle a code and glossary conflict and verify that the draft records the discrepancy without reopening the decision.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary, Design / Resolve terms with the owner, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: Scope includes a user-facing term with competing meanings that affect the feature. Design runs the step only for a shared term, defined as one that applies across features or already appears in a project glossary or domain document. A new term with competing meanings in code and public examples can meet the Scope trigger while missing the Design trigger. Neither fixture exercises that case.
PROPOSAL: Use the same trigger in Scope, Design and the criteria. Add a fixture with a new user-facing term whose competing meanings matter before the project has recorded either one.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Introduction, Context / Owner summary, Scope, Design / Resolve terms with the owner, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: Design says implementation can add a missing entry and the owner can approve a new glossary location. The planning rule starts with “If a canonical definition needs to change,” and AC-02 checks an agreed edit and a link when a definition already exists. The fixtures cover an existing entry and feature-local terms, so every check can pass while the workflow drops an agreed first entry or leaves it unlinked.
PROPOSAL: Apply the same planning and verification rule to adding an entry, creating an owner-approved source and editing an existing entry. Exercise a shared term that needs a first canonical definition and check that the feature links to that definition after implementation.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Resolve terms with the owner, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: Design requires agreed wording, a target path, coverage and a planned check before the authorized edit. AC-02’s proof allows the draft to name “the existing definition or the planned change” and inspects the glossary diff only after implementation. AC-03 checks draft writes only for feature-local terms. An author who edits the canonical entry during the shared-term draft or omits its path from `covers` can pass the planned checks.
PROPOSAL: In the shared-term fixture, inspect the draft and repository diff before acceptance for the agreed wording, exact target, `covers` entry, criterion and corresponding Test Plan row. After authorized implementation, verify the exact canonical entry and resolve the link to it.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Resolve terms with the owner, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: Design calls for rereading the target before implementation and preserving a matching entry on retry. Two feature branches can each add the same term in different places after that reread, and a line-based merge can retain both conflicting definitions. The single-edit fixture cannot show that the workflow catches this or converges after an interrupted edit.
PROPOSAL: Use the existing freshness and delivery checks to verify that the current target contains one agreed definition for the term in its domain. State when drift sends the feature back to spec review, and check that a matching retry leaves the glossary unchanged.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Design / Delivery, Test Plan / AC-01 through AC-04
EVIDENCE: The Test Plan describes live agent sessions and manual inspection. `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:124-125` requires a committed script that reruns an agent-session proof and keeps its transcript. The plan names no such script, and `covers` names no scenario runner or fixture paths.
PROPOSAL: Name a committed runner, its invocation and fixtures, and the conditions the reviewer checks in its transcript or output. Cover the runner and fixtures so changes to the proof can invalidate review.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Scope, Design / Delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: Both marketplace catalogs point to `plugins/vh-adlc`, and `tests/vh-adlc/check.test.ts:226-233` requires a version change when that package changes. Design calls this the “existing Codex and Claude Code package route” without naming the shared package, version bump or publication source for the workflow guide. “Load the candidate” can pass with a direct source load even if the native marketplace update still serves the old skill. The pinned conventions/delivery.md:111-115 requires proof through the actual publication path.
PROPOSAL: Name the shared package, its manifest version change, the two native catalog routes and where the guide is published. Check that both clients load the exact candidate through their native routes, including an update from the previous version, and use the guide to find where the decision and its result go.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background
EVIDENCE: The harm statement describes what could go wrong and why ambiguity persists. “It applies to features that touch shared domain concepts” identifies exposure but gives no account of how often the ambiguity reaches authors. The paragraph says feature-local rows suffice for local terms without explaining why the simpler manual approach falls short for shared ones.
PROPOSAL: Describe the known frequency or say it is unmeasured and give a representative example. Explain what a feature-local row leaves unresolved for the next author who uses the same term.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context / Background, Sources
EVIDENCE: Background cites the pinned feature-document and delivery conventions. Sources lists only the domain-modeling skill, although the pinned conventions/feature-documents.md:77-78 requires Sources to list each external page and the claim it supports.
PROPOSAL: Add the two pinned convention links to Sources with the rule each supports.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter / goal, Context / Owner summary, Scope, Design / Glossary, Design / Resolve terms with the owner, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: The revision makes AC-02 require a working link from the feature spec. Design still lets a project with no canonical source keep a shared term in the feature glossary when the feature needs no shared reference. That compliant outcome has no canonical destination. AC-03 tests the fallback with feature-local terms only.
PROPOSAL: Require a canonical link when a definition exists or the accepted feature will create one. Exercise a shared term in a project that uses the feature glossary fallback.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / goal, Context / Owner summary, Scope, Design / Resolve terms with the owner, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised Design requires adding a glossary path to `covers` when an edit is planned. It gives no corresponding instruction when a feature relies on an existing definition without editing it, and all three AC-02 fixtures write a definition. `internal/fresh/fresh.go:165-190` filters default-branch drift through `covers`, so a feature can retain a fresh spec review after its linked meaning changes.
PROPOSAL: Cover the canonical source whenever the accepted feature depends on its meaning. Test reuse of an existing, uncontested definition and verify that changing it on the default branch makes the review stale.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / goal, Context / Owner summary, Design / Resolve terms with the owner, Acceptance Criteria / AC-02, Test Plan / AC-02, Sources
EVIDENCE: The revision places the first-definition link in Sources and makes a working link part of AC-02. Sources is outside the normative baseline under the pinned `conventions/feature-documents.md:65-75`, and `internal/fresh/fresh.go:161-190` excludes the feature document itself from covered-path checks. A follow-up commit can break or remove the required link while the implementation review remains fresh.
PROPOSAL: Record the exact link destination during drafting and require the completion proof to resolve the link in the committed spec. Specify when a later link-only edit requires that check again.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / goal, Context / Owner summary, Design / Resolve terms with the owner, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The previous AC-02 proof checked that the selected meaning reached affected fields and criteria. The revised row checks the planned definition and its destination, then verifies the canonical entry and link. Those checks can pass when a criterion or example still uses the rejected meaning.
PROPOSAL: Check the affected scope, behavior, criteria and examples against the owner’s decision. Use a fixture where the rejected meaning would produce a different result.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Resolve terms with the owner, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised Design calls for checking for one agreeing definition before the edit and after integrating default-branch changes. A first addition starts with zero entries, and an agreed replacement can start with one entry that differs from the accepted wording. The revised proof can also pass when the ordinary freshness check flags a changed path before integration, even if nobody checks the merged glossary for duplicate definitions. Its retry starts after a successful run, so it never exercises a definition written before its link was recorded.
PROPOSAL: Define the expected pre-edit state for an addition and a replacement, then check uniqueness in the integrated tree. Exercise a clean Git merge that creates conflicting entries and a retry that starts with the definition present and the link missing.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Scope, Design / Delivery, Acceptance Criteria / AC-04, Test Plan / AC-04, Sources
EVIDENCE: The revised delivery plan names two marketplace catalogs. The same changed package is also installed through VS Code Local’s repository-source route at `docs/get-started/installation.md:27-35` and Antigravity’s direct GitHub package route at `docs/get-started/installation.md:98-108`. The pinned `conventions/delivery.md:111-115` requires proof through each affected publication path. AC-04’s two catalog checks leave those documented routes unexamined.
PROPOSAL: Map each documented entry point to its publication source and check the exact candidate through each distinct route. Summarize the planned package checks and the guide’s publication path for the owner.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The new install row asks for catalog mirrors, the installed version and the loaded skill identity. It leaves open whether the profiles are fresh, whether the previous version remains installed during the native update, and whether the skill the new session loads matches the candidate bytes. The pinned `conventions/testing.md:67-69` requires a fresh environment. `docs/user-guides/managing-plugins.md:5-24` gives distinct marketplace refresh and plugin update commands.
PROPOSAL: Use isolated profiles and run each client’s documented update from a verified previous installation in the same profile. Start a new session and compare the loaded skill with the exact candidate.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Glossary, Design / Resolve terms with the owner, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision extends Design to competing meanings that affect a feature, while Scope and AC-01 restrict that trigger to user-facing terms. A disagreement over an internal retry state can affect behavior and trigger the new Design step, even though it falls outside Scope and the criterion.
PROPOSAL: Use the same user-facing trigger throughout the document. Keep internal terminology decisions under the existing spec procedure.

## Sources

- [Matt Pocock's domain-modeling skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) describes checking terms against code and using project documentation for shared meanings.
- [Pinned feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) defines the glossary row, criterion and Open Questions rules.
- [Pinned delivery convention](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/delivery.md#feature-delivery) defines the draft and implementation paths and the proof required for publication.
