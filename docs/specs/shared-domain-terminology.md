---
status: draft
status_description: "Waiting for the owner to choose the scope after the second review."
issue: null
goal: "Feature specs use agreed project terms and link to the definitions that apply across features."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/skills/vh-adlc-spec/
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/loop/glossary.test.ts
  - tests/vh-adlc/domain-terminology/
---

# Plan: Shared domain terminology in feature specs

Give `vh-adlc-spec` one step for checking shared and disputed project terms and recording the settled meaning where future features can find it.

## Context

### Owner summary

When a feature uses or changes a shared term, or exposes competing meanings that affect the feature, `vh-adlc-spec` checks current code and the project's glossary or domain docs. The agent follows a recorded owner rule that settles the meaning and points out any discrepancy. If the project rules leave a plausible choice, it takes that choice to the owner as an Open Question with a concrete example. Once settled, the feature spec uses the agreed term and points readers to its definition.

If a shared definition needs to be added or changed, the agent records the proposed wording and its location in the feature spec. The accepted feature then makes the edit and links to the definition through its normal implementation work. A project without a shared terminology source can keep terms scoped to the feature. Creating a shared source requires the project owner to choose where it belongs.

The step lives inside `vh-adlc-spec`. Its proof covers a shared term conflict, a user-facing term that belongs only to the feature, and a project with no glossary. These checks are planned. Acceptance authorizes implementation of the skill change.

### Background

When a shared name has different meanings in code and documentation, authors can repeat that ambiguity across feature specs. The frequency is unmeasured. As an example, a spec that calls an account closed might mean that sign-in is disabled, or that its data is deleted. A second author who finds only the first feature's local glossary still has to decide which meaning applies. The cost is another owner decision or an implementation that uses the wrong behavior. The conflict persists until somebody settles and records the term. A short conditional step in the existing spec skill preserves feature-local glossaries and gives shared meanings an agreed source.

The pinned [feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) requires glossary rows and a criterion for new or changed user-facing terms. The spec skill already takes plausible owner decisions through Open Questions (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84`). The package glossary check uses a project reference as the source of truth for published loop terminology (`tests/vh-adlc/loop/glossary.test.ts:1`). The pinned [delivery convention](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/delivery.md#feature-delivery) keeps unclaimed feature commits on the default branch to the feature document and applicable onboarding files.

## Scope

- Add this step to spec authoring and normative revisions when a feature uses or changes a shared term, or exposes competing meanings of a user-facing term that affect the feature.
- Use the project's established glossary or domain docs when available. Carry an agreed addition or edit in the feature document so implementation delivers it with the feature.
- Document how the step works in the vh-adlc workflow guide. Project-wide terminology migrations, automated glossary generation, separate architecture-decision processes and changes to existing accepted specs are out of scope.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Shared term | A user-facing term whose meaning applies across features, or is defined in an existing project glossary or domain document. |

### Resolve terms with the owner

In Author mode, when a feature uses or changes a shared term or exposes competing meanings that affect the feature, look for the definition in the project's established glossary or domain docs. Read the relevant code, public examples and feature context to establish the meaning in use. Where two domains intentionally use different definitions, identify the domain each applies to. If a recorded owner rule settles the meaning, follow it and cite any discrepancy the feature must address. When the rules leave a plausible choice about behavior or the public contract, state the difference with one concrete example and use the existing Open Questions flow.

Keep feature-local terms in the feature glossary. For a settled shared term, use a glossary row that identifies the term and links to its existing canonical definition where available. Apply the existing criterion rule for new or changed user-facing terms. Where there is no canonical source, record the term in the feature glossary. If the feature needs a shared source, follow the project's declared location or ask the owner to select an existing domain document or approve a new glossary location.

Use the same plan for an edit, a first entry in an existing source, and a new owner-approved source. Draft the agreed wording, name the exact target, add the path to `covers`, and include the intended result in a criterion and its Test Plan row. Apply the documentation change during authorized feature implementation. For a first definition, the draft records the target path, then the implementation adds a working link to the accepted definition in Sources. That link records where the agreed wording landed while the reviewed behavior remains in Design. During drafting the write is confined to the feature document.

When an agreed definition changes during spec review, update the affected wording and tests in the same revision. A change to the covered glossary on the default branch triggers the existing freshness procedure. Before the glossary edit and again after integrating newer default-branch changes for review or delivery, check for one agreeing definition of the term in its domain. When the newer meaning changes the accepted behavior, return to spec review. When the entry already matches the accepted wording, a retry leaves it unchanged. Existing repos and feature documents need no migration.

### Delivery

Bump the matching versions of the manifests for `plugins/vh-adlc`, distributed through the Codex catalog at `.agents/plugins/marketplace.json` and the Claude Code catalog at `.claude-plugin/marketplace.json`. Publish workflow guidance as GitHub Markdown from `docs/user-guides/workflows.md` in the same repository. Keep the current feature document format and rules.

Commit a native proof runner at `tests/vh-adlc/domain-terminology/run.ts` with its fixtures in that directory. Reuse the repository's native host capture and fixture setup where applicable. Invoke the runner as `bun tests/vh-adlc/domain-terminology/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>`. Keep the native transcript, draft, relevant diff and installed package identity for each run in the private output directory so a reviewer can rerun and inspect it.

## Acceptance Criteria

- [ ] AC-01: When competing meanings of a user-facing term affect the feature, the draft grounds them in project evidence. A recorded owner rule settles the choice when it applies. A plausible choice left open goes to the owner with a concrete example.
- [ ] AC-02: The feature uses the settled shared meaning consistently. Each agreed canonical addition or edit has a target and verification in the draft. Authorized implementation leaves one agreed definition in the applicable domain and a working link from the feature spec.
- [ ] AC-03: Feature-local terms and projects without a canonical glossary remain usable through the existing feature glossary. The author leaves existing project documentation untouched while the feature is in draft.
- [ ] AC-04: The exact candidate loads the updated spec skill on native install and upgrade in Codex and Claude Code. The workflow guide shows where the owner makes a terminology decision and where the result goes.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run the native `resolve` scenario on a conflict between code and an existing glossary and on a new term whose two meanings appear in code and public examples. Check the draft and owner question for a source-backed example of each competing behavior. In an owner-rule fixture, verify the draft cites the rule and records the code discrepancy without reopening the choice. In a two-domain fixture, verify each meaning stays scoped to its domain. |
| AC-02 | Run `plan-and-apply` for an existing entry, a first entry in an existing glossary and a first entry in an owner-approved new source. Before acceptance, verify wording, target, `covers`, criterion and Test Plan row and compare the documentation diff. After authorized implementation, verify the exact canonical entry and resolve the link from the feature spec. Rerun the task and require an unchanged matching entry. Bring in a conflicting definition from the default branch and verify that the implementation detects it and returns the changed meaning for spec review. |
| AC-03 | Run `local-terms` with a glossary and without one. Inspect each feature glossary row and confirm the author touched only the feature document and raised no unnecessary question. Verify the same draft-only write boundary in the shared-term scenarios. |
| AC-04 | Run the package checker and existing loop glossary tests. In the runner's `install` scenario, install the exact candidate from mirrors of both checked-in native catalogs and repeat from the previous version as an upgrade. Record the installed version and loaded skill identity. Use the workflow guide to follow the owner decision and locate the settled definition in the fixture. |

## Tasks

None yet.

## Open Questions

None.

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

- [Matt Pocock's domain-modeling skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) describes checking terminology against code and recording settled definitions in project docs.
- [Pinned feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) defines the glossary row, criterion and Open Questions rules.
- [Pinned delivery convention](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/delivery.md#feature-delivery) defines which changes happen in the draft and implementation branches and requires proof through each publication route.
