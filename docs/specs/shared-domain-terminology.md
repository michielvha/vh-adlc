---
status: draft
status_description: "Draft for independent spec review."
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
---

# Plan: Shared domain terminology in feature specs

Give `vh-adlc-spec` one step for checking shared project terms with the owner and recording the outcome in the project's existing terminology source.

## Context

### Owner summary

When a feature changes a shared term or exposes competing meanings, `vh-adlc-spec` checks current code and the project's existing glossary or domain docs. If the choice would change behavior or what users understand, the agent takes it to the owner as an Open Question with a concrete example. Once settled, the feature spec uses the agreed term and points readers to its definition.

If the glossary needs an update, the agent records the proposed wording and its location in the feature spec. The accepted feature then updates the glossary through its normal implementation work. A project without a shared terminology source can keep terms scoped to the feature. Creating a shared source requires the project owner to choose where it belongs.

The step lives inside `vh-adlc-spec`. Its proof covers a shared term conflict, a user-facing term that belongs only to the feature, and a project with no glossary. These checks are planned. Acceptance authorizes implementation of the skill change.

### Background

When a shared name has different meanings in code and documentation, authors can repeat that ambiguity across feature specs. The cost is another owner decision or an implementation that uses the wrong meaning. It applies to features that touch shared domain concepts and persists until somebody resolves and records the term. Feature-local glossary rows are the simplest alternative and remain sufficient for feature-local terms. A short conditional step in the existing spec skill provides a repeatable way to reconcile shared meanings. It needs no glossary scanner, configuration field or separate skill.

The pinned [feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) requires glossary rows and a criterion for new or changed user-facing terms. The spec skill already takes plausible owner decisions through Open Questions (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84`). The package glossary check uses a project reference as the source of truth for published loop terminology (`tests/vh-adlc/loop/glossary.test.ts:1`). The pinned [delivery convention](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/delivery.md#feature-delivery) keeps unclaimed feature commits on the default branch to the feature document and applicable onboarding files.

## Scope

- Add this step to spec authoring and normative revisions when a user-facing term is reused across features, changes an existing domain meaning, or has competing meanings that affect the feature.
- Use the project-declared glossary or domain docs when available. Carry requirements for an agreed documentation change in the feature document, so implementation delivers it with the feature.
- Document how the step works in the vh-adlc workflow guide. Project-wide terminology migrations, automated glossary generation, separate architecture-decision processes and changes to existing accepted specs are out of scope.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Shared term | A user-facing term whose meaning applies across features, or is defined in an existing project glossary or domain document. |

### Resolve terms with the owner

In Author mode, when the feature touches a shared term, find the definition in the project's declared glossary or domain docs. Read the relevant code, public examples and existing feature context to establish the meaning in use. Where two domains intentionally use different definitions, identify the domain each applies to. If a plausible choice affects behavior or the public contract, state the difference with one example and take it through the existing Open Questions flow. Names that are clear and already agree with the code need no additional owner question.

Keep feature-local terms in the feature glossary. For a settled shared term, use a feature glossary row that identifies the term and links to the existing canonical definition when available. Keep the feature's required criterion for applicable new or changed user-facing terms. If a canonical definition needs to change, capture its agreed wording and the target path in the feature spec, cover the path and include the change and its check in the feature plan. Apply the documentation change during authorized feature implementation. Where there is no canonical source, record the term in the feature glossary. Ask the owner where to record it only if a shared reference is needed for the feature. The owner can select an existing domain document or approve a new glossary location.

When the chosen definition changes during spec review, update dependent wording and tests in the same revision. If parallel changes alter the target glossary before implementation, re-read it before editing and apply the normal conflict and Open Questions procedures if the definitions disagree. The implementation task adds a missing definition or edits its existing entry. Rerunning it preserves a matching entry. Existing repos and feature documents need no migration.

### Delivery

Publish the updated spec skill and workflow guidance through the existing Codex and Claude Code package route. Keep the current feature document format and rules. Verify the existing glossary tests alongside the new authoring scenarios.

## Acceptance Criteria

- [ ] AC-01: When a shared term has competing meanings that affect behavior, the feature draft grounds them in project evidence and asks the owner to settle the choice with a concrete example.
- [ ] AC-02: Once the owner resolves a shared term, the feature uses it consistently and links to its canonical definition when one exists. Any agreed edit to that definition is scoped and verified as part of the accepted feature.
- [ ] AC-03: Feature-local terms and projects without a canonical glossary remain usable through the existing feature glossary. The author leaves existing project documentation untouched while the feature is in draft.
- [ ] AC-04: Both packaged spec skills use the same authoring procedure, and the workflow guide shows where the owner makes a terminology decision and where the result goes.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run the installed spec procedure on a synthetic adopter where the same term names different concrete behaviors in the existing glossary and code. Inspect the draft and the owner question for a source-backed example of both behaviors. In a second fixture with two intentionally distinct domains, verify their meanings remain scoped to their own domains. |
| AC-02 | Answer the synthetic owner question with a changed meaning that affects one fixture. Verify the draft uses the selected meaning in its affected fields and criteria and names the existing definition or the planned change. Rehearse the authorized glossary edit in the fixture feature branch. Inspect the diff for one changed canonical entry and verify that the feature spec points to the existing source. |
| AC-03 | Use a feature-local term in a repo with a glossary and a feature-local term in a repo with none. Inspect each glossary row and the writing diff. Verify that only the feature document changes and that the author creates no new glossary or unnecessary owner question. |
| AC-04 | Run the package checker and the existing loop glossary tests. Load the candidate on Codex and Claude Code and rehearse the documented spec authoring route against the corresponding fixture. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Matt Pocock's domain-modeling skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) describes checking terminology against code and recording settled definitions in project docs.
