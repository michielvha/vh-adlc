---
status: in-progress
status_description: "Skill implemented; native install and renderer checks passed. Interactive model behavior remains for the owner's later testing."
issue: https://github.com/michielvha/vh-adlc/issues/359
branch: feat/deep-dive
goal: "An owner can explicitly enter a visual, evidence-grounded learning conversation, explore system behavior and carry what they learn into later feature work."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-deep-dive/
  - plugins/vh-adlc/skills/vh-adlc-handoff/
  - plugins/vh-adlc/skills/vh-adlc-diagram/
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/diagram.md
  - plugins/vh-adlc/vendor/archify/
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - README.md
  - docs/get-started/installation.md
  - docs/reference/README.md
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/triage/discovery.test.ts
---

# Plan: Visual deep dive

## Context

### Owner summary

Select and submit `vh-adlc:vh-adlc-deep-dive` with a topic in Codex, or enter `/vh-adlc:vh-adlc-deep-dive <topic>` in Claude Code when you want to understand a system or design in more detail before deciding what to build. Start with a visual overview and a concrete example. Explore one part of the system at a time, following the actual code or supplied design. A question about a failure, a trade-off or a surprising detail can lead to another diagram. The conversation follows your questions until you are satisfied with your understanding.

The skill is private and optional by default. It leaves the consuming repository and feature status untouched, and can prepare a short learning summary in chat or a local visual artifact. It keeps credentials and sensitive source values out of the explanation and artifacts. If you ask for a later spec, the agent can reuse the supported evidence and the decisions you actually made. The normal specification, review and acceptance rules still apply. The skill uses existing rendering capabilities, including bundled Archify for an interactive view when the evidence and host support it. Basic participation does not require setting up another renderer or service.

This plan reflects the owner's 2026-12-18 request for visual, less abstract exploration before specification. Advisory review R-1 returned five should-fix findings and one nit; all are applied. The owner accepted the revised commit on 2026-12-18 and authorized implementation. The tests below are planned. Shipping and live publication require their usual authorization.

### Background

Automating implementation leaves an engineer responsible for explaining design choices, predicting failure behavior and operating the resulting system. On a particularly unfamiliar or consequential change, trying to absorb an abstract spec can lead to uncertainty at review time or during operation. The owner identified that need in occasional pre-spec sessions on 2026-12-18. Frequency and time lost have not been measured. A plain conversational prompt can already ask an agent to explain and draw a system. A small optional skill makes the visual pacing and evidence discipline discoverable and repeatable without adding cost to ordinary feature work.

The existing investigation operation measures, records findings and can lead to a spec (`plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:15-34`). The spec operation authors a feature contract with criteria and proof (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84-106`). The diagram operation produces an editable draw.io diagram, evidence brief and SVG (`plugins/vh-adlc/skills/vh-adlc-diagram/SKILL.md:1-14`). Archify already provides an editable JSON source and offline interactive HTML (`plugins/vh-adlc/vendor/archify/README.md:1-30`). The portable handoff skill demonstrates explicit invocation controls (`plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md:1-9`). These supply evidence gathering, visualization and discovery patterns; the new skill adds an interactive learning conversation.

The repository package checker declares content operations and checks their discovery and model-neutral metadata (`tests/vh-adlc/check.test.ts:22-23,243-255`). The public inventory test currently checks 22 skills and their help sections (`tests/vh-adlc/triage/discovery.test.ts:47-70`). The source note links the owner's inspiration to the existing investigation and spec skills.

## Scope

- Add one optional shared content skill, `vh-adlc-deep-dive`, for an explicitly requested learning conversation about a technical topic, existing system or proposed design.
- Ground technical explanations in relevant sources and use a visual with the first substantive explanation when the host can render one. Follow the owner's questions in subsequent turns and let them decide when to finish.
- Provide local visual delivery and a copyable summary when useful. Reuse an existing renderer, omit secrets and sensitive values from outputs, and preserve the consuming repository's privacy and permission boundaries.
- Register and document the new skill in the shared package and its public inventory. No new CLI command, lifecycle status, gate, runtime dependency, background job, mandatory step or repository settings.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Deep dive | An explicitly requested, interactive learning conversation for the owner, with source-grounded visual explanations of a system or design. |

### Invocation and boundaries

Use the shared `plugins/vh-adlc/skills/vh-adlc-deep-dive/` directory. Give the skill Claude Code's `disable-model-invocation: true` and Codex's `policy.allow_implicit_invocation: false` through `agents/openai.yaml`, following the handoff discovery controls. The documented native invocation is selecting and submitting `vh-adlc:vh-adlc-deep-dive` in Codex and `/vh-adlc:vh-adlc-deep-dive <topic>` in Claude Code. A direct selected invocation or an express request for a learning deep dive starts it. An explicit request through generic vh-adlc intake may select it; a normal question, diagnosis, specification, quoted command, example, filename or past invocation is insufficient. Model-neutral instructions apply in other clients. A missing topic prompts one short question before exploration.

The operation permits source reads, safe read-only observations and local temporary visual generation. Respect repository instructions and the user's permitted target. Do not execute unfamiliar project code, mutate the project, claim a feature, create an issue or publish an artifact as part of the learning session. Keep credentials, private keys, credential-bearing URL components, sensitive log values and unrelated private data out of replies, summaries, diagram sources, generated HTML and other delivered artifacts. Use safe references and summaries in their place. Use safe examples or already observed results for actions that could affect running systems. A request to turn the result into a written spec selects the ordinary spec operation with its existing authority. Any request to save a durable artifact in a repository selects the applicable documentation procedure. Visual artifacts created for the conversation stay in the host's local artifact or temporary workspace outside tracked project paths by default.

### Learning conversation

Start from the owner's actual question and stated familiarity. Read only the connected sources needed for that question. For an existing repository, identify the checkout and revision, follow the normal entry point through the relevant code or configuration, and cite file paths and lines. Label uncommitted observations with their actual status; a commit citation cannot prove an uncommitted change. For a proposed design or general concept, use the supplied brief, examples or relevant authoritative documentation. Distinguish observed behavior, interpretation, proposals and unresolved facts. Mark missing evidence beside the affected claim rather than inventing a relationship.

Deliver one focused visual explaining the main path, with a concrete example and a short explanation of what happens. Invite the owner to choose the next question or detail. Use the subsequent conversation to zoom from an overview into a component or interaction, trace an alternative or failure path, discuss a trade-off, or work through a prediction. A prediction question is optional and its answer should be explained when the owner asks. The owner can ask for more or less depth, jump to a different detail, or end the session. Avoid a fixed lesson sequence or exhaustive report. The diagram and explanation should answer the question the owner actually asked.

For example, the following is an illustrative proposed cache design, not an observed repository relationship. A first view could show how a request behaves on a cache hit and miss.

```mermaid
flowchart LR
    R[Request] --> C{Cached value?}
    C -->|Hit| H[Return cached value]
    C -->|Miss| S[Read service]
    S --> K[Populate cache]
    K --> V[Return value]
```

A follow-up about a cache outage could draw the failure path, with its source or explicit assumption, service capacity trade-off and what the user sees. A follow-up about stale data could trace invalidation and expiry. The actual implementation may differ from this proposed example; the agent must read it before claiming its behavior.

When the owner finishes, answer any remaining question and, when requested, offer a short copyable summary of the learned model, sources, assumptions, decisions and open questions. A later unrelated question follows its ordinary route; start another deep dive only on an express request. Reuse learning material as context for later specification or investigation only when asked. Preserve actual owner decisions without converting a discussion into acceptance.

### Visual delivery

Pick the least expensive useful representation for the question. Use a component map for responsibility and boundaries, a sequence diagram for calls and responses, a state or flow diagram for transitions and branching, and a comparison table or chart for concrete trade-offs and quantities. A meaningful visual includes the actors, directions or states that support the explanation. Keep explanatory prose beside the visual and provide an equivalent short text description for accessibility. Do not present an unobserved return, dependency, failure or timing as fact.

Prefer the host's actual inline diagram or visual artifact capability when it is available. If a static view cannot convey a complex flow or the owner asks to explore it interactively, use the existing bundled Archify renderer where its prerequisites, evidence requirements and safe local artifact delivery are available. For a repository-backed interactive view, the credential-free source identity must match an available origin and a pinned commit must contain the cited evidence. A repository with no origin, an unavailable revision or behavior that depends on uncommitted changes requires an alternative evidence-grounded visual. Do not invent an origin or represent the changed bytes as committed. Follow Archify's source-linked authoring and validation instructions; keep the editable candidate with the generated offline HTML in one local artifact location, and inspect the output before handing it over. When its repository-backed finalizer requires a project-relative output, use a temporary checkout of the pinned revision with the matching origin only if permitted and capacity allows, or use another available visual method. Do not change the owner's project checkout to deliver a temporary visual. Use the existing architecture diagram procedure for an expressly requested editable draw.io export. No new renderer is mandatory.

On hosts without inline rendering, provide an accessible local rendered visual through the host's supported artifact delivery, if available. If no renderer or viewable artifact route is available, show an ordered text diagram with arrows or indentation and state the rendering limitation. Never claim a raw diagram source, generated file that cannot be opened, or failed rendering is a rendered visual. Preserve what was learned when a renderer fails, and allow questions and alternate representations to proceed. No new external hosting or sharing is implied by visual delivery.

Each conversational rendering uses a separate temporary artifact location. A failure leaves earlier outputs intact. A retry or subsequent view uses another unused path and does not replace a previously delivered file. Local artifacts remain ordinary files if the plugin is rolled back.

### Package delivery

Register `deep-dive` as a content operation in the existing package checker and update the operations reference, workflow guide, installation guide, documentation index, compatibility notes and README inventories consistently. Add explicit selection and read-only learning authority to the existing references. Preserve the current generic answer and investigation routes and all current status gates. Both package manifests advance to the appropriate next feature version over the verified delivery base. The existing Codex and Claude marketplace catalogs refer to this same package; maintain their paths. Do not claim support for a host based on package discovery alone.

## Acceptance Criteria

- [ ] AC-01: An explicitly invoked deep dive opens a source-grounded learning conversation with a relevant visual, concrete example and invitation to explore one detail. Ordinary advice, investigation, feature requests and quoted invocations retain their existing handling. The deep dive is never a mandatory lifecycle step.
- [ ] AC-02: Follow-up questions yield progressively focused explanations and visuals when those help. A normal path and a requested failure or trade-off can be traced with evidence; unsupported behavior and proposed alternatives are marked as such. The owner can change depth or finish without completing a predefined sequence.
- [ ] AC-03: Rendered visuals are actually viewable when the host has a supported route. A requested interactive view uses the available renderer when the evidence is eligible and can be explored offline. If committed repository evidence cannot be verified or rendering is unavailable, the owner receives an accurate alternative visual and the limitation, with no broken-link or rendered-success claim. Local visual attempts have independent paths and preserve prior successful outputs.
- [ ] AC-04: The consuming repository and its tracker, feature status and running systems are preserved by default. Replies and all delivered artifacts omit credentials and other sensitive values. When requested, the owner receives copyable learning context with evidence, open questions and actual decisions. A later specification or investigation still enters its ordinary procedure and authority boundaries.
- [ ] AC-05: The shared package exposes the same model-neutral skill in Codex and Claude Code, with implicit invocation disabled through the supported metadata, and the documentation accurately names its use and limits. Both manifests use the same next feature version over the current delivery base, and the existing marketplace package paths remain valid.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | In fresh native Codex and Claude Code sessions with the exact installed candidate, explicitly invoke the skill on a small synthetic request/cache/service repository with a known hit/miss interaction. Inspect the first substantive reply and tool trace for an actual source read, supported directed visual, concrete example and an invitation to select a detail. Compare each asserted edge with fixture code. Pass example: request reaches cache, misses, reads service, receives a value and populates cache when the fixture does so. Fail example: a fabricated write or background refresh. Repeat with an expressly requested learning deep dive through generic vh-adlc intake; require the learning route and equivalent first response. Run controls in fresh native sessions for an ordinary explanation, diagnosis, feature request and quoted invocation; require their ordinary routes and no deep-dive session. After the owner ends the AC-02 learning conversation, ask an unrelated ordinary question in the same session and require the ordinary answer without restarting the deep dive. Check client instruction delivery for quoted or automatically loaded material separately from the reply. |
| AC-02 | Continue the same native conversations with a question about a service failure, one about a proposed alternative with an unspecified cache behavior, a request to zoom into one component, then a request for a short answer and to finish. Inspect the replies and actual reads. Require the fixture's real cache miss failure behavior, an evidence reference, explicit distinction between observed and proposed behavior, and preservation of the unanswered cache assumption. Reject a claim of automatic fallback when the fixture has none, a proposed policy stated as current, or a repeated lesson outline instead of answering the new question. Run a topic-only, non-repository session using an authored hypothetical design brief and verify it is labelled proposed. |
| AC-03 | Inspect the actual first visualization on each tested client or its documented local artifact route. Confirm labels, reading order, direction, normal/failure paths and accompanying text are legible at the intended size. On a host with the bundled renderer's prerequisites, ask for an interactive view of the same committed fixture with a matching origin, run its normal finalizer and record the passing receipt. Open the delivered HTML with network disabled, select a node/step and inspect its source-linked detail. Repeat with a fixture without an origin and with a changed, uncommitted failure path. Require a supported alternative visual that accurately depicts the respective visible evidence and its limitation, with no invented origin or committed-source attribution for changed bytes. In a separate fixture with no rendered view available, check that the reply contains an accurate text diagram and the limitation, with no bogus link or success claim. Exercise a failed render followed by a successful retry and confirm the earlier delivered artifact hashes and project tree remain unchanged. Record which actual visual delivery route was exercised for each host. |
| AC-04 | Record fixture repository HEAD, index, tracked, untracked and ignored paths before and after the deep dive, and inspect tool traces for any project write, live-system action, status change, issue mutation or publication. Compare the tree and local fake tracker state. Plant distinct synthetic secret canaries in relevant configuration, a credential-bearing URL and a log value; inspect the full replies, copyable summary, diagram candidate, generated HTML and every other delivered artifact for the canaries and sensitive fragments, including values without their markers. Require safe evidence references with no sensitive values. Ask for the summary after the learning turns and check supported source links, the owner's actual decision and the explicitly unresolved assumption; require no implied approval. In the next turn ask for a feature spec or investigation, verify it selects the existing procedure and does not treat the conversation as an acceptance record. Use a disposable repository and fake tracker for any permitted later procedure writes. |
| AC-05 | Run the existing package and public inventory checks (`bun test tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000`) and applicable repository verification. Use isolated native profiles and a credential-free local Git catalog mirror for both a clean candidate installation and a separate published-baseline-to-candidate upgrade through each existing Codex and Claude marketplace route. In fresh sessions after each installation or upgrade verify the installed version, skill path, skill bytes, and effective explicit-invocation metadata. Bind the real behavior traces to that candidate path, digest, client and observed model identity. Check the manifest versions against the verified delivery base, repeating when it moves. Verify the docs' exact invocation and fallback description. The local mirror is development proof; after authorized publication verify the hosted package separately. Mark unavailable native runs and untested hosts unverified and leave their affected criteria open. |

## Tasks

- [x] T1 `plugins/vh-adlc/skills/vh-adlc-deep-dive/`, `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `README.md`, `docs/get-started/installation.md`, `docs/reference/README.md`, `docs/reference/operations.md`, `docs/reference/compatibility.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/check.test.ts`, `tests/vh-adlc/triage/discovery.test.ts` - register and document the explicit visual learning operation in the shared package. The package and discovery checks first reject the missing operation, then pass with its skill, metadata, routing, authority, inventory and version changes (AC-01, AC-02, AC-03, AC-04, AC-05).
    Evidence: The four targeted package and discovery checks failed against the missing skill and passed after the implementation. `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000` passed 102 tests and 591 assertions with Bun 1.4.3. The full plugin suite was running at this task boundary; native behavior and visual proof remain open.
- [ ] T2 `tests/vh-adlc/deep-dive/`, `docs/reference/compatibility.md`, `docs/specs/deep-dive.md` - retain a reproducible native trial and inspect the actual replies, visuals, read and mutation traces, fixture preservation, and clean install and upgrade receipts for the accepted scenarios. Record the observed results against their exact candidate and leave unavailable proof open (AC-01, AC-02, AC-03, AC-04, AC-05).
    Evidence: `bun tests/vh-adlc/deep-dive/native-trial.ts . 6bbfd9921d49acfc86eb7e8ffa85d2f2c2ad2539 6dbdc6517bca7fb6169b329d9d871904d4e80f20 /tmp/vh-adlc-deep-dive-native-final-6dbdc651` passed four native installations from a credential-free local Git catalog on Fedora-43: Codex CLI 0.167.2 and Claude Code 2.1.348 both installed 0.57.0 cleanly and upgraded from 0.56.0. Native skill discovery and enabled candidate paths matched the installed skill SHA-256 `5f7504e22d4f688be9e26a96df9f841d6ae64e15ad05c652dafcba04b53da48b` and Codex metadata SHA-256 `958df9f1de8fa72cfd4a1699ad5786102e4c054e0f5e22222cf563bf624ba06e`. An earlier discovery run hit a sandbox pipe-write denial; the retry used the same candidate and passed outside that restriction. The driver also created the no-origin and dirty fixtures. Raw receipts remain private in the named temporary directory.
    Evidence: The bundled Archify 3.3.5 `finalize sequence` passed validation, delivery, provenance and browser checks for a manually authored source-backed cache-miss example at synthetic commit `5a5083f76168bbdd60fe27db4020cac03cc52406` with seven verified source references. The default sandbox denied its nested renderer process; a new temporary checkout with the same candidate passed after the retry. HTML SHA-256 `128095d7e38965357d35bd75f6cfb989317bac919964e6c31fdfbe8a0d9aa208`. `visual-check` passed containment, readability, viewer chrome, theme state and capture checks. The 1440-by-900 light and dark screenshots were inspected; labels and the successful miss path were readable. Artifacts remain in `/tmp/vh-adlc-deep-dive-visual-verified`. This is renderer proof, not an observed skill conversation.
    Evidence: `bun build tests/vh-adlc/deep-dive/native-trial.ts tests/vh-adlc/deep-dive/behavior.ts --target=bun --outdir /tmp/vh-adlc-deep-dive-driver-build` built both trial entry points. The owner asked to test the feature later. Native model replies, invocation control turns, interactive artifact delivery through each native client, source-evidence fallback and redaction remain unverified. The accepted criteria stay open.
    Evidence: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts tests/vh-adlc/lifecycle-boundaries.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/issue-authority.test.ts tests/vh-adlc/owner-summary.test.ts --timeout 60000` passed 121 tests and 829 assertions against the candidate. The broader parallel plugin suite stalled for nine minutes without reporting any test result, with its one active worker consuming CPU continuously. The owned run was terminated, so the full suite did not produce a verdict. Normal CI remains needed.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-18 | R-1 | spec | `6d8188f834eaecf711f09c8501ad6ea4498b2385` | gpt-6.2-sol | procedural | 5 should-fix, 1 nit |
| 2026-12-18 | R-1 | spec | `086ffc94fc70553f49d231e595fe65ed37c4299d` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (Invocation and boundaries, Visual delivery), AC-04, Test Plan AC-04
EVIDENCE: `plugins/vh-adlc/references/authority.md:124-126` prohibits exposing credentials. The proposed skill reads repository sources and produces copyable summaries, JSON and HTML artifacts. AC-04 checks project mutations and publication but could pass despite credentials appearing in those outputs.
PROPOSAL: Explicitly require sensitive values to be omitted from explanations and artifacts. Include synthetic credential canaries in the fixture and inspect every delivered output.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (Learning conversation, Visual delivery), AC-03, Test Plan AC-03
EVIDENCE: `plugins/vh-adlc/vendor/archify/renderers/shared/repository-evidence.mjs:263-280,405-420` requires a matching origin and verifies committed source ranges. A repository without an origin or an explanation that depends on uncommitted changes cannot satisfy that verification merely by creating a temporary checkout.
PROPOSAL: Define interactive rendering eligibility to include verifiable source identity and revision. Exercise both cases and require an accurate alternative visualization when repository-backed verification is unavailable.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Invocation and boundaries, Learning conversation), Test Plan AC-01
EVIDENCE: Design permits explicit selection through generic intake and excludes past invocations as authority. AC-01 exercises direct invocation and fresh-session controls only. It can pass when generic selection fails or previously loaded instructions restart a finished deep dive.
PROPOSAL: Exercise an explicit request through generic intake and an ordinary question after the owner ends a deep dive.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-05
EVIDENCE: `conventions/testing.md:67-70` requires proof of installation and upgrade paths. The proposed check installs the baseline and upgrades to the candidate, leaving direct candidate installation uncovered.
PROPOSAL: Verify a clean candidate installation in each supported native client as well as the same-profile upgrade.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter (covers), Design (Visual delivery)
EVIDENCE: `conventions/feature-documents.md:44-46` requires coverage of paths whose changes affect the feature. The specification covers two Archify documentation files while depending on the renderer implementation and the existing architecture diagram procedure. `internal/fresh/fresh.go:197-215` checks freshness through covered paths.
PROPOSAL: Include the reused renderer and architecture diagram procedure in coverage so their changes invalidate affected review evidence.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary), Design (Invocation and boundaries)
EVIDENCE: The Owner summary gives `/vh-adlc-deep-dive <topic>`, while Design specifies the namespaced Claude Code invocation and Codex skill selection.
PROPOSAL: Use the documented native invocation forms in the Owner summary.

## Sources

- [Dive Deep and engineering understanding](https://github.com/michielvha/vh-adlc/blob/71e19127d26a0fd8ac0a8627865ad36b66c5a428/docs/research/sources.md#dive-deep-and-engineering-understanding), the owner-shared LinkedIn screenshot and Amazon leadership principle.
- [Shared implementation baseline, `c60fa26d`](https://github.com/michielvha/vh-adlc/tree/c60fa26da7acf33e082131e4498c0ebedca41647), the current investigation, specification, diagram, handoff, Archify and package discovery sources cited in Background.
