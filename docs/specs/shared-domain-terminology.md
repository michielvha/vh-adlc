---
status: in-progress
status_description: "The revised proof is accepted. Per-launch isolation verification is underway."
issue: https://github.com/michielvha/vh-adlc/issues/264
branch: feat/shared-domain-terminology
goal: "Feature specs use settled user-facing terms consistently and show where their meanings come from."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/
  - docs/get-started/installation.md
  - docs/user-guides/managing-plugins.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/loop/glossary.test.ts
  - tests/vh-adlc/domain-terminology/
  - tests/vh-adlc/evidence/antigravity/install-smoke.md
---

# Plan: Shared domain terminology in feature specs

Give `vh-adlc-spec` one conditional step to check shared terminology against project evidence and settle consequential ambiguities.

## Context

### Owner summary

When a feature uses or changes a shared user-facing term, or exposes competing meanings of a user-facing term that affect the feature, `vh-adlc-spec` checks relevant code and existing project docs. It follows recorded owner decisions. It asks the owner one concrete question when a meaningful choice remains. The feature uses the settled meaning and links to an existing definition that agrees with it. If the existing definition needs to change or there is no shared definition, the draft records the settled meaning in its own glossary.

When the owner agrees to a change in existing domain docs, the draft records the wording and target for ordinary feature work. The step edits only the feature document. The owner narrowed it on 2026-11-29 to use existing project docs and the feature glossary, with ordinary feature work handling agreed doc edits.

The workflow guide explains the terminology check. The local proof covers the decision and saved draft, native installation and upgrade, and exact Antigravity package discovery. Codex and Claude Code use disposable profiles and simulated providers. Scripted responses exercise routing and draft effects. The normal runs check their first tool declarations against the fixture allowlist. The native integration controls stop an unexpected or pending integration before the first model request. The simulator tests rejection with a pending integration and an otherwise clean tool list. After renewed acceptance, verification continues on the existing feature branch. Public delivery uses the linked issue and includes checks of the documented package sources and workflow guide.

### Background

A spec may say an account is closed without settling whether sign-in is disabled or its data is deleted. An implementer could delete an account holder's data when the intended action was to disable sign-in. The ambiguity persists until someone settles it. How often that happens is unmeasured. A feature-local glossary is the simplest way to explain one feature. The next author still has to establish whether that definition applies to their feature. A short shared-term check helps them find the existing definition and identify any disagreement that still needs the owner.

The [feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) requires glossary rows and a criterion for new or changed user-facing terms. The existing spec skill routes plausible decisions through Open Questions (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84`). The loop's own terminology has an established reference checked by `tests/vh-adlc/loop/glossary.test.ts:1`.

## Scope

- Add the step to `vh-adlc-spec` authoring and the permitted normative revision of `planned` or `in-progress` specs where a feature uses or changes a shared user-facing term, or where competing meanings of a user-facing term affect the feature.
- Use existing project documentation or the existing feature glossary. Record agreed documentation changes through the ordinary feature process.
- The owner approved leaving new glossary provisioning, repository-wide reconciliation and new glossary verification machinery outside this feature.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Shared term | A user-facing term whose meaning applies across features or already appears in project domain documentation. |

### Check the term

When the scope trigger applies, read relevant code, examples and any existing glossary or domain documentation. Identify the intended domain when a name legitimately has different meanings. Follow a recorded owner rule or an answer already in the feature's Design while it still settles the same choice. An applicable later owner instruction that explicitly supersedes the answer governs a revision. For a `planned` or `in-progress` spec, perform the existing gated return to draft and commit that transition before revising normative text. Existing revision rules for ticks, evidence and residuals apply. If applicable owner decisions leave a material choice open, ask through Open Questions with one concrete example of the difference. Cite conflicting evidence the feature needs to address. Record the answer in Design and remove the resolved question. On resume or revision, reuse the decision and its glossary entry while they still apply.

Use the settled term consistently in feature behavior, examples and criteria. If an existing shared definition applies and agrees, link it from the feature glossary. If no applicable shared definition agrees, write the settled meaning in the feature glossary and cite any disagreeing definition as evidence. Include relevant tracked paths in `covers` when changes could affect the feature's decision, including a disagreeing source that remains relevant after a declined edit. Cite external evidence separately. Apply the existing rule that a criterion must hold new or changed user-facing terms to their glossary meanings.

When the owner agrees to change existing project documentation, record the path and wording in the draft, add the target to `covers` and include its verification under the normal feature procedure. The owner can settle a feature's meaning and decline the shared-doc edit. In that case keep the settled meaning and the conflicting evidence in the draft. The authoring step writes the feature document. Agreed glossary edits land with the authorized feature implementation.

### Delivery and proof

Bump the two matching version manifests for `plugins/vh-adlc`. Codex, VS Code Local and Claude Code use the repository catalogs. Antigravity uses the shared package directly from the repository tree. Publish the workflow guide as GitHub Markdown in `docs/user-guides/workflows.md`.

Before publication, prove the exact committed candidate locally. For Antigravity, use the local copy route documented in `docs/get-started/installation.md` within a temporary-home mount as recorded in `tests/vh-adlc/evidence/antigravity/install-smoke.md`, or an equivalent verified isolation. Verify enabled discovery of the exact staged operation, its path and skill bytes. The local completion gate uses the local checks. Public delivery requires separate owner authorization and a linked tracking issue. After authorized publication, verify each distinct documented package source and the workflow guide on their normal published routes and record the evidence for delivery.

Commit a native proof runner at `tests/vh-adlc/domain-terminology/run.ts` using disposable fixtures. Invoke it as `bun tests/vh-adlc/domain-terminology/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>`. Create an exclusive owner-only run directory under that parent, with its own profile, fixture origin and simulator state. Keep the native trace, relevant provider inputs, draft, diff and installed package identity there. Mark each result as simulated. Scripted model output exercises the native skill routing, owner question and file and lifecycle effects. Verify the product's terminology instructions directly in the installed skill bytes. The simulation does not measure how a live model interprets evidence or chooses a question.

Create a clean isolated profile per fixture. Reuse it for that fixture's installation, inventory, upgrade and new sessions. For every child launch start with an empty inherited environment and pass only the allowlisted fixture runtime variables. Use an isolated filesystem, process view and network from before startup. Owner homes, login stores, managed settings, host provider variables and custom headers stay outside these processes. Mount only the native runtime, fixture inputs and outputs, verified installation, fixture checkout, verified `vh-adlc` binary and pinned convention cache as required by each stage. Allowlist the process-scoped Git mirror rewrite for installation. Use a local file-based Git origin for the fixture. Start a simulated model endpoint inside the isolated network with no external network route, login or provider credential. Point Codex's configured Responses API base URL and Claude Code's Messages API base URL at that endpoint. Use synthetic connection values generated by the fixture. Reuse the namespace and owned-process cleanup patterns in `plugins/vh-adlc/scripts/triage/controller.ts:171-181` and `plugins/vh-adlc/scripts/triage/owned-process.ts:154-160`.

Disable hooks, web, app connectors, integration discovery, arbitrary shell execution and inherited MCP servers. Allow only native skill loading, the owner-question interaction and fixed helpers for reading the fixture, writing the draft and running the fixture's actual Git and vh-adlc checks. Run helpers with a cleared child environment. Include local fetch, offline knowledge, lint, freshness, the draft gate and the permitted feature-branch commits. Keep those operations inside the fixture. Use Codex App Server with `features.default_mode_request_user_input` enabled in a Default-mode thread, and answer `item/tool/requestUserInput` on its protocol. For Claude Code, use the Agent SDK as the permission host for the selected installed CLI executable, with Manual mode and `AskUserQuestion` in the explicit tool set. Return the scripted answer from `canUseTool` and deny requests beyond the fixture allowlist. Observe a real question, its answer and a permitted helper write under these settings in the startup control. The simulator scripts tool requests against each client's native protocol and checks the preceding inputs and results before returning the next response.

Before a scenario, check the same session's startup integration state and compare the first model-bound tool declarations with the per-client fixture allowlist. Check subsequent requests for changes. An unexpected or unresolved integration or tool stops the fixture. Bind the scenario to the verified native installation. In disposable launch variants, plant and independently verify synthetic host-side login-file and environment canaries, including a custom header. Check the effective child environment at install, inventory and scenario launch, retaining only whether the canaries were absent. Require both canaries to be absent from simulator requests and retained evidence. From each distinct installation, inventory and scenario launch boundary, try to read the planted login file and require denial. In each native CLI, inject an unexpected or pending integration and require refusal before any model request or draft write. Separately, submit an allowlisted first tool list to the simulator while its fixture integration is pending. Require rejection before the first scripted response or fixture operation. Test a later tool declaration outside the allowlist. Each violation fails the invocation. The simulator withholds the scenario response and refuses later requests for that invocation. Send another request for the failed invocation and verify the refusal and absence of further fixture operations. Verify the outside network listener from a control process, then probe it from the isolated client boundary and every network-capable helper. Match attempts to the listener with a per-run marker and require no contact from inside. Verify cleanup of owned processes and temporary profiles after each run, including cancellation, timeout and partial launch failure. Check that overlapping launches and retries use independent state. A missing boundary or unavailable native capability leaves that check unverified.

## Acceptance Criteria

- [x] AC-01: When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
    Evidence: R-32 returned met at `df7e620d`.
    Evidence: R-31 returned met at `814bbdef` after inspecting native questions and saved meanings against the fixture sources.
    Evidence: R-30 returned met at `21334ce8` after both simulated native clients exercised the conflicting sources and applicable owner rules.
- [x] AC-02: The feature uses the settled meaning consistently. The draft links an applicable agreeing definition when one exists and otherwise records the settled meaning in its glossary. It covers relevant tracked sources and agreed edit targets and plans ordinary verification of agreed doc changes.
    Evidence: R-32 returned met at `df7e620d`.
    Evidence: R-31 returned met at `814bbdef` after inspecting recorded decisions, glossary links, source coverage and the gated revision.
    Evidence: R-30 returned met at `21334ce8` after both clients exercised the glossary links, draft decisions, covered drift and gated revision.
- [x] AC-03: The terminology step only changes the feature draft. A settled local or shared term needs no extra question. A feature-local ambiguity that changes the feature uses the existing Open Questions flow.
    Evidence: R-32 returned met at `df7e620d`.
    Evidence: R-31 returned met at `814bbdef`. Both native clients passed their draft-only and isolation controls, including rejection of ready and pending integrations. Both simulator endpoints refused body canaries before scripted operations.
    Evidence: R-30 returned not met at `21334ce8`. A request body carrying a synthetic host canary reached the simulator's scripted handler.
- [x] AC-04: Local package checks verify the exact updated spec skill. Codex and Claude Code load it and Antigravity reports it as enabled at the isolated staging path. The workflow guide explains where the terminology decision and result go.
    Evidence: R-32 returned met at `df7e620d`.
    Evidence: R-31 returned met at `814bbdef`. The two native clients verified fresh install and upgrade from 0.44.1 to 0.44.2. The isolated Antigravity install discovered the exact package.
    Evidence: R-30 returned not met at `21334ce8`. An identical prior package was rejected after the upgrade commands had already run.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | On both clients run `term-conflict` with code that retains account records and a shared glossary that deletes them. Run `unresolved-local-term` with no shared definition, code that keeps archived results in exports and a public example that excludes them. Require both citations and one native question. Compare the native choices and saved alternatives against the same retention or export outcome. The fixture repository instructions give the recorded owner rule authority over the behavior it states. When the rule explicitly retains records, require citations to the rule and both sources, the selected meaning in the glossary and criterion, and zero questions. When the rule governs suspension only, require the same citations and one question about retaining or deleting the stored records. With two intentional domain meanings require the applicable one. Check the exact loaded instructions require citing conflicts, asking one concrete question only for a material unresolved behavior, identifying the intended domain and following applicable recorded decisions. The simulator sends a fixed draft to exercise native delivery. Verify that the permitted write produced the same bytes. Then read the saved draft and its cited sources to judge its meaning. “Closure deletes the records” passes as the description of the deletion glossary. “Closure suspends access” fails as a description of that glossary. The fixture checks each Markdown list item in Sources for a link to the tracked destination and a claim. `[Shared glossary](../../glossary.md) says closure deletes the records.` passes. The equivalent destinations `../.././glossary.md#L1` and `../../%67lossary.md` also pass. Use the same resolved repository path for the tracked-file check. The same link without a claim fails. Extra blank lines before Owner summary or before `None.` in Open Questions preserve the section and question state. The pinned planning gate determines the saved draft’s question state. The settled fixture remains closed with a trailing space on `## Open Questions` or a quoted example such as `> ### Q9: Example heading`. Count the actual native questions and read the saved draft’s alternatives during review. Check `#glossary` and `./meaning.md#glossary` against the draft’s Glossary heading. A link to a missing heading fails. Sources is the last top-level section. A `> ## Sources` example in Background leaves that section order and count intact. Read the loaded Domain instruction for the obligation to choose an applicable domain. “Use the domain that applies” passes and “Choose a definition by name alone” fails. |
| AC-02 | Answer through the native question interaction. Verify the answer in Design, question removal and consistent meaning in normative behavior, examples and the glossary-linked criterion. Agree to a doc edit and check its wording, path in `covers`, criterion and Test Plan row. Decline a conflicting doc edit and verify the settled glossary entry, citation and `covers` entry, with the question still closed on resume. Verify fallback to a feature glossary when no definition agrees and a resolved link when an applicable definition agrees. Record each fixture review in the saved draft’s Review Log table. The agreeing-definition draft has a trailing space on its Sources heading. The declined-edit draft has a fenced Sources example in Background. Require a fresh baseline for each before changing only the relevant definition on its local origin. Fetch and require `covered-drift` to name that exact path. Start the supersession fixture at `in-progress` on distinct default and feature branches. Seed an earlier definition decision, a ticked criterion with implementation evidence and a separate residual. Provide a later owner instruction that explicitly supersedes the earlier definition. Before transition verify the checked-out branch matches the document's recorded branch. Verify successful fetch and offline knowledge, draft gate on the old status, status-only edit followed by passing lint, then a transition commit with the gate's `data.line`. Verify the transition commit preserves ticks, evidence and residuals. In the subsequent normative revision check that the new decision governs Design, the glossary, normative behavior, examples and the criterion. Require the recorded feature branch to contain the transition and revision commits in order, the ticks, evidence and residuals to reset and the default tip to stay unchanged. In the rejected-gate case require the draft and branch tips to stay unchanged. Check the loaded instructions require the agreeing link, glossary fallback, coverage of relevant sources and agreed edits, planned ordinary verification, reuse of a settled answer on resume and precedence for a later explicit superseding instruction. Read the saved draft and committed revision alongside the cited sources. “Delete the records” and “Remove the account records” both pass as the superseding meaning in the deletion fixture. Retaining suspension as the settled meaning fails. Inspect the glossary link and the conflicting citation separately from the native write receipt. |
| AC-03 | In both CLIs compare files, index and commits after settled local, unresolved local and uncontested shared term drafts and after the conflict answer. Only the feature document may change. Require zero questions in settled cases and one in the unresolved case. Check the loaded skill requires draft-only changes, no extra settled-term question and the existing Open Questions flow for unresolved feature-local behavior. Run the startup and isolation controls in Design, including the question and write control, both canary channels, native rejection of unexpected and pending integrations, the simulator rejection of a clean initial tool list with pending integration, the later added tool, the confirmed outside-listener control and overlap and retry isolation. Exercise cleanup on success and failure. For AC-01 through AC-03, remove each checked instruction from a disposable candidate in turn and require the corresponding instruction check to fail with unchanged simulator responses. The mutation controls use the installed skill’s named Markdown labels to select and remove complete instructions. For example, `- **Domain.** Use the domain that applies.` has the fixture label. The same phrase with no Domain label fails the mutation label check. This check covers the structure of the disposable mutation. Inspect the loaded instructions to judge their meaning. “Ask only when the remaining choice affects behavior” passes. “Ask again after the owner has settled the same choice” fails. |
| AC-04 | Run the package checker and existing loop glossary tests. Register a synthetic HTTPS Git marketplace URL per client and use a process-scoped Git rewrite to a disposable local mirror. Verify both registrations are Git sources. Before advancing the mirror in the upgrade fixture, match the enabled install's version and skill bytes to the recorded prior commit and verify they differ from the candidate. Advance the same registered mirror to a direct descendant of its prior tip and record both tips. In the same profile run both native upgrade commands documented in `docs/user-guides/managing-plugins.md`. A failed upgrade reports the client, prior version and failing command. Retry from the same prior commit in a fresh disposable profile. After fresh install and after upgrade on each client, start a new native session, resolve the enabled operation through the native plugin registry and invoke the resolved entry. Match the loaded path and complete installed skill file to the exact candidate. In the simulated provider request, compare the complete terminology section with that installed file. For Antigravity, stage the candidate inside the documented temporary mounted home, verify `agy plugin list --json` reports it enabled and discovers `vh-adlc-spec` there, and compare package bytes. Use the updated guide to find the owner decision and recorded term. |

For delivery after authorized publication and issue linkage, verify the exact reviewed package through the documented GitHub catalogs and the Antigravity GitHub subdirectory on the normal published ref. For Antigravity, verify the installed path inside the temporary-home boundary before comparing bytes. Verify the workflow guide on its normal GitHub path. Record these results separately from AC-04.

## Tasks

- [x] T1 `tests/vh-adlc/domain-terminology/runner.test.ts`, `tests/vh-adlc/domain-terminology/fixtures/` - add scenario assertions for conflict, reuse, edits, decision supersession, draft-only changes, isolated native launch and package identity. The focused suite fails while the runner and terminology instructions are absent (AC-01, AC-02, AC-03, AC-04)
    Evidence: `bun test tests/vh-adlc/domain-terminology/runner.test.ts` failed the installed instruction and runner entry checks before implementation. The scripted owner-answer fixture check passed.
- [x] T2 `tests/vh-adlc/domain-terminology/run.ts`, `tests/vh-adlc/domain-terminology/` - add the disposable native launch boundary and simulated Responses and Messages endpoints. Prove same-session allowlists, no external network access or host canaries, cleanup and refusal of an otherwise valid follow-up after a violation (AC-03, AC-04)
    Evidence: At `e180c8f3`, both startup controls reached the native question and the draft write. The namespace boundary probes could not read the planted login file or reach the outside listener. Both clients rejected ready and unresolved fixture integrations before contacting the simulator. The simulator refused follow-up requests with HTTP 409. Overlapping launches and retries used distinct run directories. The owned namespace exited after normal completion, cancellation, timeout and partial launch failure. At `5c7a264e`, Codex and Claude Code each rejected both native integration probes before any request reached the model endpoint. A valid simulator tool list paired with a pending integration returned HTTP 422 and subsequent requests returned HTTP 409. No scripted operation ran in that case. Per-launch isolation evidence remains open.
    Evidence: At `814bbdef`, Codex 0.167.2 and Claude Code 2.1.332 completed 33 simulated scenarios and controls each. Each launch denied the synthetic host file and outside listener and lacked the host header. The external control reached its listener once per run and no isolated launch contacted it. Owned namespaces exited and scratch profiles were removed after success, cancellation, timeout, partial launch failure and the ordinary identical-package rejection. Both MCP variants stopped each native session before any model request or draft write. The simulator returned HTTP 422 for a pending integration with a clean initial tool list and for either synthetic canary in a request body, before running a scripted operation. Clean follow-up requests returned HTTP 409. Overlapping launches used separate profiles.
    Evidence: At `df7e620d`, direct SIGINT and SIGTERM to the outer runner after native profile creation verified PID-namespace exit and scratch removal on both clients. The same four runs reproduced the scratch leak at `814bbdef`. The built-in cancellation control now signals the outer runner. Both native matrices passed. In the nested reviewer environment, the native proof ran with procfs mounted for its PID namespace and a reaping PID 1.
- [x] T3 `tests/vh-adlc/domain-terminology/run.ts`, `tests/vh-adlc/domain-terminology/fixtures/` - script native questions and answers and run the real offline Git and vh-adlc fixture operations. The simulated protocol checks pass for draft changes, transition order, rejected gates and covered drift. The installed-instruction checks still fail without the authoring step (AC-01, AC-02, AC-03)
    Evidence: At `e180c8f3`, both clients ran the native scenario matrix in disposable Git projects. Each question and draft write went through the native protocol. The wrong-answer control on each client produced no draft and the stopped simulator refused a follow-up.
- [x] T4 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` - add the terminology authoring and revision instructions. The focused fixture suite passes and each mutation removing a required instruction fails its corresponding check (AC-01, AC-02, AC-03)
    Evidence: At `e180c8f3`, removed each of 13 checked instructions from a disposable installed candidate for each CLI. All 26 negative runs detected the missing instruction before sending a model request. The simulated model output in the positive runs exercised the clients and fixture state.
- [x] T5 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `docs/user-guides/workflows.md` - bump the package and document the terminology step. The package checker and loop glossary tests pass. Verify both native install and upgrade routes in disposable profiles with the mirror rewrite active, compare the loaded candidate in the simulated requests and confirm exact Antigravity discovery (AC-04)
    Evidence: At `e180c8f3`, ran `bun tests/vh-adlc/domain-terminology/run.ts --scenario term-conflict --upgrade-from 33c0a0d164e605affc65d44c6b0f28af7e3d7f23` with each client, a private output directory and the Claude Agent SDK for Claude Code. Both native catalogs upgraded from 0.44.0 to 0.44.1 and the simulated requests contained the instructions from the resolved install. Antigravity 1.5.20 discovered the byte-for-byte package in a temporary home. The full package checker at `e180c8f3` reported an offline-reader failure. The same test failed on `33c0a0d1`, where tracing the fixture showed `ETXTBSY` while overwriting its temporary binary. At `8ade829b`, fresh native profiles resolved version 0.44.2, and the two scripted catalog update cases ran from 0.44.1. Antigravity 1.5.20 discovered the exact 0.44.2 package. The review found that the native update fixture still does not exercise the documented same-mirror route. At `18a867bb`, each CLI verified the enabled prior and candidate skill and ran both documented commands against one registered mirror after its tip advanced from the prior commit. Both upgrades from 0.44.1 to 0.44.2 passed. The package bytes match those independently checked in Antigravity at `8ade829b`.
    Evidence: At `814bbdef`, the package checker and loop glossary tests passed. Each CLI loaded the exact 0.44.2 skill after fresh install and upgrade from 0.44.1 through the same registered Git mirror. Both refused an identical prior package before refresh or upgrade. A forced catalog refresh failure reported the client, prior version and failing native command. Antigravity 1.5.20 enabled the exact package and discovered `vh-adlc-spec` in a mounted temporary profile. The workflow guide identifies Open Questions, Design and the glossary.
    Evidence: The package and guide bytes are unchanged at `df7e620d`. Both installed clients passed the fresh-install and same-mirror upgrade checks.

- [x] T6 `tests/vh-adlc/domain-terminology/` - run the revised draft structure and native payload checks, then read the exact installed instructions and saved fixture drafts against the proof examples (AC-01, AC-02, AC-03)
    Evidence: At `8ade829b`, 125 focused tests and all 64 simulated-provider scenarios and controls passed across Codex and Claude Code. The two unresolved fixtures compare account record retention and archived export inclusion in their citations, native choices and saved alternatives. The agreeing and declined-edit runs each established a fresh review before a covered change, then reported drift for `glossary.md`. The two drafts exercised trailing Sources heading whitespace and a fenced Sources example. At `18a867bb`, strict TypeScript checking, 126 focused tests and all 66 simulated-provider scenarios and controls passed. Both CLIs asked zero retention questions when the governing rule retained records and one when it governed access only. At `6489166a`, the 66 native scenarios and controls ran, with the old pending initial tool-list result explicitly marked unverified. At `5c7a264e`, the revised split proof, both ordinary native controls, strict TypeScript and 130 focused tests passed. R-28 reviewed the earlier implementation at `0cee974a`.
    Evidence: At `814bbdef`, strict TypeScript checking, 135 focused tests and all 66 simulated-provider scenarios and controls passed. Compared the saved alternatives, definitions, examples and citations with the fixture inputs and inspected the exact installed terminology instructions used by both clients. R-31 records the independent results.
    Evidence: At `df7e620d`, strict TypeScript checking, 135 focused tests and all 66 simulated-provider scenarios and controls passed. R-32 records the independent re-review.

## Open Questions

None.

## Deferred

- D-01: Creating a new shared glossary or domain documentation source through the spec process. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: A special glossary edit, link and reconciliation workflow beyond ordinary feature verification. From: owner cut on 2026-11-29. Verdict: pending.
- D-03: An authenticated provider trial of autonomous model behavior. From: owner cut on 2026-11-29. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `1a46139c6c157888555a64d4abdaf61455f1e131` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix, 1 nit |
| 2026-11-29 | R-2 | spec | `e062f286f58c556dc8f96926c9ebb285f7e3bf56` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-3 | spec | `3d38902dd0f166a8df89b3095a769445fc255ccb` | gpt-6.2-sol | procedural | 1 blocking, 9 should-fix |
| 2026-11-29 | R-4 | spec | `6b64acab278006ba10f94a5e252fa77f3e74ec5b` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-5 | spec | `7ff7e47da081eec62fa6c7f8c78d35b4bfd03410` | gpt-6.2-sol | procedural | 7 should-fix |
| 2026-11-29 | R-6 | spec | `1fdc39a8e5abe17a14041e2261f1d8d5cf58985b` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-7 | spec | `1dcfca44e83dd391ac4ec8f2e5d24ae449e2ad1b` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-8 | spec | `fd6855bf380231b7a365933046afd6862db03e68` | gpt-6.2-sol | procedural | 1 blocking, 5 should-fix |
| 2026-11-29 | R-9 | spec | `9aba2fa366f51de3c9e73cbfc8745dc51739d3f5` | gpt-6.2-sol | procedural | 2 blocking, 4 should-fix |
| 2026-11-29 | R-10 | spec | `6d770738766c167ac406f30a6c1fe717b6dfd229` | gpt-6.2-sol | procedural | 1 blocking, 9 should-fix |
| 2026-11-30 | R-11 | spec | `275d611b550010051d2cbbf3746acbddc8866a5b` | gpt-6.2-sol | procedural | 1 blocking, 5 should-fix |
| 2026-11-30 | R-12 | spec | `0cb287499cf8151644f77d3f7145a9326aca021c` | gpt-6.2-sol | procedural | 4 should-fix |
| 2026-11-30 | R-13 | spec | `012bc63c31882577b8a64c0519934329db0b4195` | gpt-6.2-sol | procedural | 3 should-fix |
| 2026-11-30 | R-13 | spec | `012bc63c31882577b8a64c0519934329db0b4195` | n/a | n/a | accepted by owner |
| 2026-11-30 | R-14 | spec | `eca915b1f16878ff540ab8bd3b12e591f62fd092` | gpt-6.2-sol | procedural | 5 blocking, 7 should-fix, 1 nit |
| 2026-12-01 | R-15 | spec | `e180c8f3e26b5494d9cf06f48cf96250b407b575` | gpt-6.2-sol | procedural | 4 blocking, 11 should-fix, 1 nit |
| 2026-12-01 | R-16 | spec | `8d0c3cddd1d20e813da6346af5b3fed6512ead08` | gpt-6.2-sol | procedural | 2 blocking, 12 should-fix, 2 nits |
| 2026-12-01 | R-17 | spec | `8ed596aaa7323cae4d198bd97c815fa5096c1bf0` | gpt-6.2-sol | procedural | 2 blocking, 15 should-fix, 2 nits |
| 2026-12-01 | R-18 | spec | `7acc30557793f2d766d06e14e0c173ad5e88a8e8` | gpt-6.2-sol | procedural | 1 blocking, 17 should-fix, 1 nit |
| 2026-12-01 | R-19 | spec | `d4aab2a5cc6bf6a853aca827b793b93b8d9b1caa` | gpt-6.2-sol | procedural | 1 blocking, 21 should-fix, 1 nit |
| 2026-12-01 | R-20 | spec | `45d71d2419232033c914ca52783cce87e1f18a0a` | gpt-6.2-sol | procedural | 2 blocking, 20 should-fix, 1 nit |
| 2026-12-01 | R-21 | spec | `87cec49b6095f29eb2440980561371742caa1661` | gpt-6.2-sol | procedural | 2 blocking, 21 should-fix, 1 nit |
| 2026-12-01 | R-22 | spec | `0f616d38e6056ff2c0f8d8e9d85057ae8d50aa0b` | gpt-6.2-sol | procedural | 1 blocking, 20 should-fix, 1 nit |
| 2026-12-01 | R-23 | spec | `edc35515634774855f2a5d77dca7ba6e57e915fb` | gpt-6.2-sol | procedural | 1 blocking, 23 should-fix, 1 nit |
| 2026-12-02 | R-24 | spec | `4f2074ba76397556b5b3a7182cc7d015fc2aa919` | gpt-6.2-sol | procedural | 2 blocking, 20 should-fix, 1 nit |
| 2026-12-02 | R-25 | spec | `8ade829b74081016ecc781c2a78f6836c78e272c` | gpt-6.2-sol | procedural | 2 blocking, 19 should-fix, 1 nit |
| 2026-12-02 | R-26 | spec | `003bdd68e33f38b0994a7dd0131a6f70fbd64d0c` | gpt-6.2-sol | procedural | 1 blocking, 20 should-fix, 1 nit |
| 2026-12-02 | R-27 | spec | `18a867bb5d8a9c5a4ea634cdad310862a28b4ed7` | gpt-6.2-sol | procedural | 21 should-fix, 1 nit |
| 2026-12-02 | R-27 | spec | `18a867bb5d8a9c5a4ea634cdad310862a28b4ed7` | n/a | n/a | accepted by owner |
| 2026-12-02 | R-28 | implementation | `0cee974a02651dfc81ac8e068cdad6ca0357fb77` | gpt-6.2-sol | procedural | 1 met, 2 not met, 1 untested |
| 2026-12-02 | R-29 | spec | `5c7a264eeb3bb88390f68ca9ccf0ca79cd782bc6` | gpt-6.2-sol | procedural | 14 should-fix, 2 nit |
| 2026-12-02 | R-29 | spec | `5c7a264eeb3bb88390f68ca9ccf0ca79cd782bc6` | n/a | n/a | accepted by owner |
| 2026-12-02 | R-30 | implementation | `21334ce800a01ef519a7dca251279ae138148af0` | gpt-6.2-sol | procedural | 2 met, 2 not met |
| 2026-12-02 | R-31 | implementation | `814bbdefeacb83cdecddc881674d2b4de9731ff2` | gpt-6.2-sol | procedural | 4 met |
| 2026-12-02 | R-32 | implementation | `df7e620dd7db2da13c856a5c93d9c1ed906cf700` | gpt-6.2-sol | procedural | 4 met |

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

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised AC-02 still says the feature “links to an existing shared definition.” It then requires a feature glossary definition when a shared one is absent. In the no-definition fixture, the author can follow Design and pass the fallback check, but there is no destination for the link required by the criterion.
PROPOSAL: Make the link and its associated coverage requirement conditional on an applicable shared definition existing. Keep the feature glossary as the required destination for the settled meaning in the fallback case.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / goal, Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised Design asks the draft to link the existing definition and leaves an agreed edit for implementation. If the owner chooses the meaning that differs from the existing definition, the AC-02 check for a working link and planned edit can pass while the glossary presents the rejected meaning as its source.
PROPOSAL: In that case, record the settled meaning and its owner decision in the draft, and identify the existing definition as the source that needs updating. Check that distinction in the conflict fixture before acceptance.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03
EVIDENCE: The revision removed the fixture for an ambiguous term without an existing definition and the fixture for two domains that intentionally use the same term differently. The remaining no-definition case checks only the glossary fallback. All rows can pass if the skill skips a material ambiguity when a term has no shared entry, or treats two valid domain definitions as a conflict.
PROPOSAL: Exercise a material ambiguity without a shared definition and an intentional difference between domains. Check that the first produces a concrete owner question and the second uses the applicable domain without reopening a settled decision.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised AC-01 row asks the reviewer to verify the evidence and owner question, but gives no pass condition for the behavioral example. AC-02 checks the resulting wording after the answer without checking that the resolved question was removed. A generic question can pass the first row, and a stale open question can pass the second even though the pinned `conventions/feature-documents.md:179-180` requires its removal.
PROPOSAL: Inspect the draft and trace for one question that demonstrates how the choices differ. After the answer, verify that the decision is recorded in Design and the answered question is removed.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: The revised plan checks `covers` in the agreed-edit fixture. The uncontested fixture checks writes and questions only, so a skill that covers definitions only when it plans to edit them can pass. In a disposable Git fixture, `vh-adlc fresh` returned a stale spec review with `no-review` before any review existed. With a committed review baseline, it returned `covered-drift` for the glossary after the default-branch ref advanced.
PROPOSAL: Verify the link and `covers` entry when the draft reuses an uncontested definition without proposing an edit. Establish a fresh spec review in that fixture, then advance the default branch and require `covered-drift` for the definition's path.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-01 through AC-03
EVIDENCE: The revision removed the check that applies the draft-only write boundary to the conflict scenarios. AC-03 now checks local and uncontested terms, while AC-02 inspects the agreed target and wording without comparing changes after the owner answers. A skill that edits the shared glossary immediately after the answer can pass every row.
PROPOSAL: Check the fixture's files, index and commits after the conflict draft and again after the owner answer. Require all changes from the terminology step to be confined to the feature document.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: Design requires the draft to plan verification of an agreed documentation edit through the ordinary feature procedure. The revised AC-02 row checks the target and wording but can pass when the draft has no criterion or Test Plan check for the agreed documentation outcome.
PROPOSAL: In the agreed-edit fixture, inspect the ordinary acceptance criterion and its Test Plan row for the proposed documentation outcome. Use the existing feature procedure for that check.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Sources
EVIDENCE: The revision names the Antigravity source, but the runner accepts only Codex and Claude Code. AC-04 allows a byte comparison against the source tree without proving that Antigravity stages those bytes through the GitHub subdirectory install documented at `docs/get-started/installation.md:98-108`. The native upgrade check also leaves “verify the loaded package” open to checking its version alone. A stale loaded `SKILL.md` could pass after a manifest update.
PROPOSAL: Name the procedure that retrieves the candidate through the documented direct source route and verifies the staged skill. For each native install and upgrade, compare the skill loaded by the fresh session with the exact candidate file.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-03 and AC-04, Test Plan / AC-03 and AC-04
EVIDENCE: The revised owner summary says the scope was narrowed but leaves the actual cut to Scope. It also omits the draft-only write limit, the workflow guide change and the planned native installation and upgrade checks. Those details affect what the owner understands acceptance to authorize.
PROPOSAL: State the scope cut and the draft-only write limit in the summary. Name the workflow guide change and the planned package-route, installation and upgrade checks.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background
EVIDENCE: The revised harm statement gives an example and says frequency is unmeasured, but removes the explanation of how long the conflict persists. It calls a feature-local glossary the simplest option for one feature without explaining what the next author still has to resolve when that is the only record.
PROPOSAL: State that the ambiguity persists until someone settles it, and explain why an author working on a second feature cannot rely on the first feature's local definition alone.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter / issue, Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised AC-04 proof requires Antigravity to install from a published ref holding the exact candidate. The draft has `issue: null`, which the pinned `conventions/feature-documents.md:44` defines as local-only. The implementation skill prohibits pushing task commits, and the normal ship path checks completion before pushing the feature branch (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:127-129`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:85-105`). The existing in-progress PR exception requires a separate owner request. Under the path stated in the draft, a correct local implementation cannot complete the required proof.
PROPOSAL: Specify an executable pre-publication check for the exact candidate and make the GitHub installation a separate delivery check, or specify the separately authorized in-progress publication step before final implementation review. State the selected sequence and approval boundary in the owner summary.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised fallback tells the author to identify any disagreeing definition as a target for the agreed docs update. The summary, the following Design paragraph and AC-02 limit planned edits to changes the owner agrees to. The only conflicting-definition fixture assumes the edit is agreed. An owner can settle the feature's meaning and decline a shared-doc edit, leaving the author with conflicting instructions about whether to plan the edit.
PROPOSAL: State that the draft records the applicable disagreement as evidence and plans a shared-doc edit only when the owner agrees to it. Exercise an owner answer that settles the feature's meaning while declining the edit.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised Design and proof require `covers` for a reused definition and check only the path, wording and verification for a definition the feature will edit. The pinned convention requires coverage for every path whose change can affect the feature. In a disposable Git fixture, `vh-adlc fresh` kept the spec review fresh after the planned glossary target changed on the default branch with the target absent from `covers`. With the target listed, it reported `covered-drift` for that file.
PROPOSAL: Require the draft to cover the target of an agreed documentation edit and check that entry in the conflict fixture. Keep the existing freshness mechanism.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revised AC-01 row checks the question and example, then checks citation of the recorded owner rule in a separate run. Both open-choice runs can pass with an uncited question even though AC-01 requires the draft to cite the evidence. The no-definition variant also leaves the second evidence source unspecified. Removing the conflicting definition from a fixture whose only other source is code leaves a settled term, for which AC-03 requires no extra question.
PROPOSAL: Give both open-choice fixtures two named sources that support materially different meanings and require the draft to cite both. Make the no-definition fixture an explicitly feature-local term with a consequential ambiguity so the proof distinguishes it from the settled local case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03
EVIDENCE: Scope includes normative revision. The revised proof stops once the first owner answer is recorded and its question removed. The code and shared docs can still disagree at that point because the doc edit waits for implementation. The proof can pass if a resumed or revising author overlooks the answer in Design, asks the same question again, or appends a second glossary entry.
PROPOSAL: State that a recorded answer in the same feature settles the same choice while it remains applicable. Resume or revise the answered conflict fixture and verify that the answer and glossary entry are retained once and the question stays closed.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Design / Glossary and Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The pinned `conventions/feature-documents.md:176-177` requires a criterion that holds a new or changed user-facing term to its glossary row. The revised AC-02 proof checks agreement across whatever criteria the fixture already has and requires a criterion for the documentation edit. It can pass when the draft has a glossary definition and a doc-edit criterion but no criterion that holds feature behavior to the new meaning.
PROPOSAL: Have one fixture introduce or change a user-facing term and require a criterion that applies its glossary meaning to observable feature behavior.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised Antigravity proof requires an isolated profile but gives no isolation procedure or installed-path check. `docs/get-started/installation.md:103-106` identifies the default destination as the global plugin directory. The repository's Antigravity smoke procedure records that its first profile override failed to redirect the installer and that a temporary home mount worked (`tests/vh-adlc/evidence/antigravity/install-smoke.md:26-30`). A byte comparison alone can pass against files staged in the ordinary profile.
PROPOSAL: Name the existing temporary-home procedure or an equivalent verified boundary. Require the reported installation path to be inside that boundary before comparing the staged bytes.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background
EVIDENCE: The revised background says how long ambiguity persists and what the next author must investigate. It drops the previous explanation that another feature can implement the wrong behavior. The account-closure example names two meanings but leaves the affected people and the consequence of choosing the wrong one implicit.
PROPOSAL: State the consequence of carrying the ambiguity into implementation. For example, an implementer could delete account data when the intended action was to disable sign-in.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised Antigravity check copies the package into an isolated home, runs `agy plugin list --json`, and checks the reported package path and staged bytes. Those assertions can pass if Antigravity lists the package but skips `vh-adlc-spec`. The cited smoke test separately checked the operations the loader reported (`tests/vh-adlc/evidence/antigravity/install-smoke.md:15-24`).
PROPOSAL: Require Antigravity to report `vh-adlc-spec` as available from the isolated installation and compare the discovered skill file with the candidate.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04 and post-publication paragraph
EVIDENCE: The revised plan checks both catalogs locally and names only Antigravity for delivery verification. Even that check can use a published feature ref while the documented install still reads `main` (`docs/get-started/installation.md:61-79` and `:98-108`). The pinned `conventions/delivery.md:111-115` ties delivery to publication through every named path. The plan can record delivery without checking that the normal catalog sources, Antigravity's documented source and the GitHub workflow guide serve the reviewed content.
PROPOSAL: Keep local proof as the completion gate. After authorized publication, verify the reviewed package through each distinct documented source and verify the published workflow guide.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised Design requires coverage for an agreeing definition and an agreed edit target. It requires only a citation when the owner declines the edit, even if the cited source can still affect the feature. In a disposable Git fixture, changing that cited glossary on `main` while leaving it out of `covers` returned `spec_review.stale: false` from `vh-adlc fresh`. The pinned `conventions/feature-documents.md:44-45` requires coverage for every path whose change can affect the feature.
PROPOSAL: Cover cited sources whose changes could alter the feature's decision, including a disagreeing source when it remains relevant after a declined edit. Exercise that case with the existing freshness check.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised Design permits reuse of an answer already in Design while it still settles the same choice. It gives no rule for a later applicable owner instruction that conflicts with that answer. The new resume or revision scenario leaves the inputs unchanged, so an author that always preserves the earlier answer can pass even when a later rule supersedes it.
PROPOSAL: Define when an earlier answer ceases to govern and follow the existing Open Questions procedure if the applicable owner decisions leave a material choice unresolved. Exercise a revision where a later owner rule explicitly supersedes the earlier answer.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised AC-01 row checks that the author cites an applicable owner rule and asks no new question. An author can cite a rule that says closing an account disables sign-in, then draft the feature to delete data and pass that variant. The revised AC-02 row checks an answer elicited during the run, so it does not catch that failure in the recorded-rule variant.
PROPOSAL: Give the recorded-rule fixture competing sources and require the draft's glossary and behavior criterion to use the meaning the owner rule settles.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The new AC-01 variant explicitly requires one question about a consequential conflict in a feature-local term. AC-03's proof says to require no extra question for local terms and does not identify which local-term fixture that assertion applies to. A reviewer can read the assertion as requiring zero questions in the new conflict variant.
PROPOSAL: Name the settled local-term control and the unresolved local-term variant in both rows. Require zero questions in the control and one in the unresolved variant, with the draft-only write check applied to both.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised AC-02 row replaces the earlier check for agreement across wording, examples and criteria with checks for examples and an observable behavior criterion. A draft can pass with the correct glossary, example and criterion while leaving a contradictory requirement in its Design.
PROPOSAL: Check that the feature's normative behavior, examples and criteria all use the settled meaning. Treat a contradictory requirement anywhere in the draft as a failure.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04
EVIDENCE: The native proof plan permits reuse of existing host capture and leaves the credential boundary unspecified. The existing Claude harness copies the owner's login into its temporary profile when no test token is configured, then starts Claude with `--dangerously-skip-permissions` (`tests/vh-adlc/scenarios/host.ts:25-30,94-107`). Reusing that path gives the fixture session's tools access to the copied login. A private output directory does not restrict what those tools can read.
PROPOSAL: Define how both native clients authenticate for the proof while keeping owner credentials out of fixture profiles and beyond the reach of session tools. Permit reuse of process and transcript capture within that boundary.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / issue, Context / Owner summary, Design / Delivery and proof, Test Plan / post-publication paragraph, Sources / Pinned delivery convention
EVIDENCE: The revision expands delivery verification to the public catalogs and workflow guide while retaining `issue: null`. The pinned `conventions/feature-documents.md:44-45` marks that value as local-only, and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:105-109` requires a linked issue for ordinary delivery. Separate publication authorization does not supply that link.
PROPOSAL: State that switching to public delivery requires owner authorization and a real tracking issue before shipping. Keep the local completion checks independent of that decision.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised Antigravity row checks the staged bytes and the skill name in `agy plugin list --json`. AC-04 says the package checks load the updated spec skill. The list command reports inventory, including components listed under disabled plugins. Antigravity loads skill instructions on demand. The row can pass a package whose skill appears in inventory but never loads in a session. [Google Antigravity plugin documentation](https://antigravity.google/docs/cli/plugins/)
PROPOSAL: Define Antigravity's local result as enabled discovery of the exact staged skill if that is the intended proof. If AC-04 requires session loading on Antigravity, exercise the registered operation and observe the skill read.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-04 and post-publication paragraph
EVIDENCE: The revised post-publication paragraph drops the prior requirement to verify the Antigravity install inside an isolated home. The normal GitHub install writes to the global plugin directory (`docs/get-started/installation.md:98-106`). The cited smoke-test procedure records that a profile override failed to redirect that installer (`tests/vh-adlc/evidence/antigravity/install-smoke.md:26-30`).
PROPOSAL: Apply the verified temporary-home boundary to the published Antigravity install too. Check that the reported destination is inside that boundary before comparing it with the reviewed package.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised AC-02 row replaces the explicit link check for a reused definition with a freshness check. A draft can copy the correct definition into its glossary, cover the source and report covered drift after the source changes. That result passes the revised row while omitting the link AC-02 requires.
PROPOSAL: Keep the drift check and also require the uncontested fixture's glossary row to link to the applicable definition. Resolve the link to verify its target.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised recorded-rule variant checks the rule citation and the chosen meaning. The requirement to cite both competing sources applies only to the two open-choice runs, so a draft that hides the disagreement once a rule settles it can pass. The two-domain variant checks the selected domain and whether the question stays closed, but can pass a draft that names the correct domain while using the other domain's definition.
PROPOSAL: Require the recorded-rule variant to cite the competing evidence alongside the owner rule. Require the two-domain variant's glossary and behavior criterion to use the selected domain's meaning.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised coverage rule applies to any source whose change could affect the decision. The new unresolved-local fixture uses a public example, which can be outside the feature repository. `vh-adlc fresh` matches `covers` against repository-relative paths from a Git diff (`internal/doc/covers.go:11-16`, `internal/fresh/fresh.go:165-180`), so an external source cannot produce covered drift.
PROPOSAL: Apply `covers` to relevant paths tracked in the feature repository. Cite relevant external evidence separately and use a tracked file for each covered-drift fixture.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: The revision adds a supersession scenario starting from an answered draft. Scope also applies to normative revisions of accepted specs. The existing skill requires a separate gated commit back to `draft` before changing the baseline and requires prior ticks, evidence and residuals to be cleared (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:239-242`). The new scenario can pass if the terminology step runs before that transition and rewrites an accepted baseline in place.
PROPOSAL: Place the terminology step after the existing return to `draft` when revising an accepted spec. Run the supersession scenario from an accepted fixture and inspect the transition commit before checking the revised draft.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04
EVIDENCE: The revision confines file tools and executable fixture tools. It leaves the live client's other capabilities unrestricted. Claude Code can load managed MCP servers independently of the temporary profile. An authenticated server can expose real data or perform real writes while both file and environment canaries remain unreadable. The existing native triage launcher restricts MCP configuration and disables Codex web search (`plugins/vh-adlc/scripts/triage/controller.ts:465-473`). [Claude Code MCP configuration](https://code.claude.com/docs/en/mcp)
PROPOSAL: Require an effective allowlist of fixture capabilities for both live clients, including their integrations. Check the resolved tool inventory before running a scenario and stop if an inherited capability falls outside that list.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The new preflight runs before authentication, and AC-04 starts fresh sessions. The plan does not bind the preflight to the tool configuration used by those sessions or require an observed denial from each relevant tool. A probe can pass against an unavailable tool or a credential-free configuration that differs from the live launch.
PROPOSAL: Run the probes with the same tool policy and isolation settings as the live launch, using synthetic credentials in place of real ones. Require a successful in-workspace control and an observed denial for each applicable outside-boundary probe.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04
EVIDENCE: The revised runner acquires authenticated processes and may create an authenticated profile. It specifies which evidence to retain but leaves cleanup after cancellation, timeout and partial launch undefined. The pinned `conventions/testing.md:85-103` requires unique ownership and checked cleanup of out-of-process resources. The repository already has an owned-process completion check in `plugins/vh-adlc/scripts/triage/owned-process.ts:154-160`.
PROPOSAL: Give each run its own processes, profiles and evidence directory. Require confirmed cleanup of the processes and any credential-bearing state on success and failure, and start retries with fresh state.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / issue, Context / Owner summary, Design / Delivery and proof, Test Plan / post-publication paragraph
EVIDENCE: The revised summary says acceptance authorizes local implementation and places publication after separate authorization and issue linkage. The ordinary implementation route first pushes a documentation-only claim to the default branch before creating the feature branch (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-99`). Generic lifecycle selection needs separate authority for that push (`plugins/vh-adlc/references/authority.md:12-15,44-47`). The summary leaves the owner unable to tell whether implementation can start under the stated permissions.
PROPOSAL: Name the required documentation-only claim push and state what authorizes it. Keep the separate authorization and issue linkage for delivery of the package and guide.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The new instruction applies the return to `draft` to any accepted spec, and the proof starts from an accepted fixture with implementation evidence. That description also fits a `complete` feature. The pinned transition rules make `complete` terminal for its scope, and the existing revision procedure specifically addresses `planned` and `in-progress` documents (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:237-242`).
PROPOSAL: Tie the terminology step to the existing revision procedure for `planned` and `in-progress` documents. Name `in-progress` as the supersession fixture's starting status so the proof can check both the valid transition and the implementation evidence reset.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-02
EVIDENCE: The revised AC-02 row drops the explicit requirement that the owner's answer differ from the shared definition. The declined-edit check requires `covers` and the absence of a planned edit, which can pass with the disagreement omitted from the draft. The resume check counts decisions and glossary entries, so it can pass even if the same question is reopened.
PROPOSAL: In the declined-edit fixture, choose a meaning that differs from the shared definition and check the settled glossary entry, the citation and the `covers` entry. On resume, verify that the same decision and glossary entry still govern and the question stays closed.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-01 through AC-04
EVIDENCE: The revised package proof compares loaded skill bytes with the candidate but does not require the load to resolve from the installation being tested. A direct skill load or a second plugin installation can supply those bytes while the native upgrade leaves the old skill registered. The draft scenarios are also not explicitly tied to the installed candidate.
PROPOSAL: Require the session trace to identify the loaded skill under the native installation path after both fresh install and in-place upgrade. Bind each live terminology scenario to that verified installation.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04 and post-publication paragraph
EVIDENCE: The revised proof compares the whole Antigravity package, but `covers` includes only the manifests and `skills/vh-adlc-spec/` inside `plugins/vh-adlc/`. A later change to a bundled reference or script can leave the review fresh because freshness filters changes through `covers` (`internal/fresh/fresh.go:165-190`). The package checker compares the candidate version with `origin/main`, so a version bump already on the feature branch does not catch that later change (`tests/vh-adlc/check.test.ts:226-234`).
PROPOSAL: Cover the package tree that the proof compares so a change to any of its files invalidates the earlier review.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Sources / Claude Code MCP configuration
EVIDENCE: The revision checks the effective inventory before sending the scenario, after the native client can already have started with credentials. Claude Code's restricted mode still loads managed settings. A managed SessionStart command can run during startup, inherit credentials from the client environment, and leave no entry in the fixture tool inventory. The AC-03 probe can pass even if that command ran before the comparison. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference), [Claude Code hooks reference](https://code.claude.com/docs/en/hooks)
PROPOSAL: Establish the boundary for hooks and other automatically started integrations before exposing live credentials. Add a startup canary that proves an unexpected command cannot run with access to the credential channels, even when the launcher refuses to send the scenario.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision requires a complete effective inventory for the exact session before sending its scenario. The cited launcher passes the prompt on both clients' command lines and checks tool records after execution. Its Codex check examines configured flags and observed calls, so an available tool that was never called can escape that check (`plugins/vh-adlc/scripts/triage/controller.ts:184-192,248-254,464-476`). The new AC-03 row also accepts an injected integration that is inaccessible, even if the client still advertises it and denies only the call.
PROPOSAL: Name and demonstrate each client's pre-scenario inventory check, including how it accounts for built-in and inherited capabilities. Require the injection test to show that the integration is absent from the effective inventory or that the launcher withholds the scenario.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revised proof checks the installed skill, tool policy and synthetic credential channels. It never checks which identity the live client used. The client helper behind the cited launcher links the existing Codex login and can fall back to the existing Claude login (`plugins/vh-adlc/scripts/triage/controller-clients.ts:13-27`). An adaptation that retains either fallback can pass the listed checks while using an identity outside the test authorization.
PROPOSAL: Require fresh profiles with no shared login fallback and record a nonsecret confirmation that each live session used the authorized test identity. Exercise a missing-test-identity case and require refusal before the scenario.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The revised supersession fixture starts at `in-progress` and checks for a gated transition commit before the revision. The existing procedure requires the transition on the recorded feature branch (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:237-242`). In a disposable fixture with `branch: feat/shared-domain-terminology` and `main` checked out, `vh-adlc gate draft` returned `pass`. The listed proof can therefore pass after a revision on the default branch.
PROPOSAL: Give the fixture distinct default and feature branches. Verify that the transition and revision commits are on the recorded feature branch and that the default branch tip stays unchanged.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-04
EVIDENCE: The revision requires the native marketplace and plugin update routes, and broadens `covers` to the package tree. The repository documents the distinct Codex and Claude Code update commands in `docs/user-guides/managing-plugins.md:5-24`, outside that tree and the current `covers` list. A change to those instructions can invalidate the procedure users follow while the spec review remains fresh.
PROPOSAL: Add `docs/user-guides/managing-plugins.md` to `covers` and cite its update instructions in AC-04 so the local mirror proof follows the documented routes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof
EVIDENCE: The revised summary names standing authorization for the default-branch claim push without citing its source or scope. The implementation procedure requires that push before creating the feature branch, and generic lifecycle selection carries no publication grant of its own (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-99`, `plugins/vh-adlc/references/authority.md:12-15,44-47`). The export and dispatch do not establish that the standing instruction covers this claim.
PROPOSAL: Cite the owner instruction that authorizes this repository's default-branch claim push. If that authorization cannot be established, state that the claim push needs separate approval.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design / Check the term, Design / Delivery and proof, Test Plan / AC-02 through AC-04
EVIDENCE: The revision confines the live client to the model relay and lists fixture reads, writes, commits and the owner question as its permitted helper operations. The installed skill requires pinned convention pages at startup and a fetch from `origin` before each gate or freshness check. The AC-02 supersession scenario requires a real gate. In a disposable Git fixture with an empty cache, the dispatched binary returned `unreachable` for `knowledge --offline --page conventions/feature-documents.md`. The spec names no staged convention cache or fixture origin, and the helper list omits the gate and lint checks that must precede the transition commit. See `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:54-58,237-242` and `plugins/vh-adlc/references/loop.md:150-168`.
PROPOSAL: Stage the verified binary and pinned pages as read-only fixture inputs, and give the fixture a local Git origin. Specify the fixed operations that run the real fetch, gate and lint, and require AC-02 to record their results before the transition commit.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision gives the relay a real provider credential and the client a synthetic gateway credential. It binds the scenario to a checked native session but leaves the relay's authorization of incoming requests undefined. A relay can accept the same credential from concurrent fixtures or a retry, check the declared tools and spend the authorized project's credits on a request outside the checked run. A Responses request can also refer to earlier provider state while declaring the same tools. A matching inventory proves neither the caller's authority nor ownership of that state. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)
PROPOSAL: Bind relay access and any provider-side state references to a single checked run, and revoke access when that run ends. Exercise concurrent runs and a retry, and require the relay to refuse a request from the wrong run or one carrying an expired grant before it reaches the provider.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Sources / Codex App Server
EVIDENCE: The revised Codex procedure inspects Responses tool declarations, but Design also requires refusal when an integration is unknown or pending. An MCP server can be starting without contributing any tools to the first request. App Server exposes startup status and thread-scoped MCP inventory separately. The revised injection check can pass on absence from the first tool list while that server is still starting. [Codex App Server](https://learn.chatgpt.com/docs/app-server)
PROPOSAL: Require a same-thread integration status check before sending the Codex scenario. Add a pending-server case that withholds the scenario even when the initial tool declarations match the allowlist.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03
EVIDENCE: The revision requires the relay to verify the upstream identity and refuse a mismatched credential. AC-03 checks only the missing-credential case. A relay that logs the configured project label and forwards any supplied valid key can pass the listed checks. A successful model request alone does not establish the approved project or workspace. [OpenAI API authentication](https://developers.openai.com/api/reference/overview), [Claude workspace scoping](https://platform.claude.com/docs/en/manage-claude/workspaces)
PROPOSAL: Specify how the relay binds the credential it actually sends to an independently approved test identity. Add a mismatched-credential case that requires refusal without sending a model request.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision makes the relay the client's sole network destination. The preflight checks file, environment and process access, and AC-03 checks tool declarations. Those checks can pass while the client or an allowed helper still has direct network access. The cited triage namespace command removes ordinary network access and does not demonstrate the new relay-only route. See `plugins/vh-adlc/scripts/triage/controller.ts:171-179`.
PROPOSAL: Probe network access from the live isolation configuration using controlled listeners. Require reachability to the relay and refusal of a direct connection to a second destination from both the client and any helper that can use the network.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03
EVIDENCE: The revised canary preflight runs before upstream calls are allowed. Its trace check can pass without exercising the code that attaches the provider credential or handles upstream errors. A relay that writes an authenticated request into the retained evidence on a timeout can therefore pass the canary check and still expose a live credential.
PROPOSAL: Run a synthetic credential through the same forwarding and evidence paths against a controlled upstream, including an error or timeout. Check the retained traces and errors for the canary, and verify that only the intended upstream received it.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision requires a cleared environment for fixture helpers and drops the credential checks on native startup and installation. A fresh profile and isolated network still let a native client inherit host credentials. The cited triage launch path uses `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27`, which links the owner's Codex login or supplies the owner's Claude token. Claude Code also sends values inherited through `ANTHROPIC_CUSTOM_HEADERS` to the configured endpoint, so a host credential can reach the simulator and its retained request evidence. [Claude Code environment variables](https://code.claude.com/docs/en/env-vars)
PROPOSAL: Start installation, inventory and scenarios with an explicit environment allowlist and no access to owner homes, login files or managed settings. Exercise those launch paths with synthetic file and environment canaries and require the simulator and retained evidence to stay clear of them.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Sources / Claude Code CLI reference and Codex App Server
EVIDENCE: The revision requires native question and answer events but leaves the question-capable client mode unspecified. The cited Claude launch at `plugins/vh-adlc/scripts/triage/controller.ts:465-466` omits `AskUserQuestion` from `--tools` and uses `dontAsk`, which denies it even with an allow rule. The cited Codex launch uses `codex exec`, while the cited App Server source describes the request and response on an App Server thread. Reusing the cited launches can leave the required question unavailable. [Claude Code programmatic mode](https://code.claude.com/docs/en/headless), [Codex App Server](https://learn.chatgpt.com/docs/app-server#toolrequestuserinput)
PROPOSAL: Name a supported question and answer route for each client, including its mode and permission settings. Require a startup check that observes the native question, returns its answer and completes an allowed fixture write under the same restrictions.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-04
EVIDENCE: The revision makes the simulator script the draft and lifecycle actions. AC-02 gives no instruction-level pass conditions, and AC-03 checks only the draft write boundary and use of Open Questions. AC-04 checks that the candidate instructions reach the model request. The listed checks can pass if the loaded skill omits the agreeing-definition link, glossary fallback, coverage for a declined edit or reuse of a settled answer. The simulator can still produce every expected draft.
PROPOSAL: Give AC-01 through AC-03 explicit pass conditions for the behavioral rules in the loaded instruction text. Require those checks to fail when a required rule is removed while the simulator responses stay the same.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised recorded-rule case checks citations and question count but drops the check that the glossary and behavior criterion follow the rule. The revised owner-answer case checks the glossary, criterion, examples and removal of the question but omits the saved answer in Design and consistency with normative behavior. A fixture can pass with a cited rule whose meaning is ignored, or with a closed question whose answer is missing on resume.
PROPOSAL: Verify the selected meaning in the glossary and behavior criterion in the recorded-rule case. In the owner-answer case, require the decision in Design and the same meaning in normative behavior, examples and criteria.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term and Delivery and proof, Test Plan / AC-02
EVIDENCE: The revised row requires recorded command results and two feature-branch commits. `plugins/vh-adlc/references/loop.md:163-168` requires the gate to pass on the old status, then lint to pass on the status edit, then the transition commit to carry the gate's `data.line`. The listed checks can pass if the simulator writes normative text in the transition commit, runs the gate after writing, or records a failed gate and commits anyway.
PROPOSAL: Check the ordered trace, the transition commit's status-only diff and gate line, and the subsequent normative revision. Exercise a rejected gate and require the draft and branch tips to stay unchanged.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised row drops the separate fresh review baselines for the agreeing-definition and declined-edit cases. It requires drift after changing an unspecified covered source. `internal/fresh/fresh.go:131-180` reports drift relative to the recorded review and the fetched default branch, so a pre-existing drift finding or a different covered file can satisfy that check while the linked or disagreeing definition is missing from `covers`.
PROPOSAL: Start both cases with a fresh spec review. Change only the relevant definition on the local origin, fetch it and require `covered-drift` to name that path in each case.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revised proof accepts refusal or absence for one unexpected integration and drops the late-tool injection. A runner that checks only the first tool list can pass. A pending server can contribute no tools to that list, and a later request can introduce one. The startup evidence and first matching inventory alone leave both paths open. [Codex App Server MCP status](https://learn.chatgpt.com/docs/app-server), [Claude Code MCP status](https://code.claude.com/docs/en/agent-sdk/mcp)
PROPOSAL: Exercise a known pending integration with a clean initial tool list and a later request with an added tool. Require the same-session guard to withhold scenario responses in both cases.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03
EVIDENCE: The new network control requires no contact with an outside listener. The positive control exercises an allowed fixture operation and never establishes that the outside listener is running or reachable from outside the boundary. A missing listener or a probe aimed at the wrong address can satisfy the stated pass condition.
PROPOSAL: Verify the outside listener from a control process before the negative checks. Correlate the listener and client or helper attempts with a per-run identifier.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised AC-04 checks candidate bytes under each native installation and exact instructions in a model request, but drops the explicit loaded-path check in a fresh session for each install route. Codex App Server accepts an explicit skill path in a turn. A runner can supply that path and pass the request comparison while the marketplace registration still discovers a stale or disabled skill after upgrade. [Codex App Server skill invocation and discovery](https://learn.chatgpt.com/docs/app-server#skills)
PROPOSAL: For fresh install and upgrade on each client, start a new session, resolve the enabled operation through the native plugin registry and invoke that resolved skill. Tie its path and bytes to the instructions captured from that same session.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02 through AC-04
EVIDENCE: The revised runner takes a caller-supplied `--output` directory and drops the requirement for a new private evidence directory and fresh retry resources. Two runs pointed at the same directory, or a retry after a partial launch, can mix a trace, draft or install receipt from different runs. The individual evidence files can look valid while describing different sessions.
PROPOSAL: Give each invocation an exclusively owned evidence directory, fixture origin, profile and simulator state. Check that overlapping invocations cannot share them and that a retry after partial launch starts with fresh resources.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revision requires a fresh profile for each installation, inventory and scenario child and removes the explicit same-profile upgrade. The native update commands in `docs/user-guides/managing-plugins.md:10-24` operate on the existing marketplace registration and plugin install. The fresh session in AC-04 also needs that profile to discover the installed entry. A blank profile at each launch cannot exercise the documented upgrade or discover its result.
PROPOSAL: Create a clean, isolated profile for each install or upgrade fixture and reuse it for that fixture's native commands, inventory and new sessions. Before upgrading, verify that the same profile has the enabled plugin from the recorded prior commit.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: The revised AC-02 row specifies the gate order and branch checks for supersession but gives no pass condition for the superseding decision. The loaded-instruction checks require following recorded decisions and reusing a settled answer. They can pass if the skill always keeps the earlier answer, even though Design says an applicable later instruction that explicitly supersedes it governs the revision.
PROPOSAL: Give the fixture an earlier answer and an explicit later owner instruction that changes it. Require the later decision in Design, the glossary, normative behavior, examples and the criterion, and check that the installed skill states the precedence rule.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term, Test Plan / AC-02
EVIDENCE: The revision retains the requirement to verify the normal evidence reset but drops the explicit requirement to seed implementation evidence in the supersession fixture. A check for absent evidence can pass when the fixture started with none. `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:237-242` requires ticks, live evidence and residuals to reset on the normative revision, after the separate move to draft.
PROPOSAL: Seed a ticked criterion with evidence and another criterion with a residual. Verify that the transition commit preserves them and the normative revision resets them.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revised canary control checks the simulator and retained evidence for host environment values. An installer or inventory process can inherit those values and still pass because it may never call the simulator or print them. A scenario client can also inherit a variable it does not use for the selected request.
PROPOSAL: Verify canary absence at the effective child environment for each installation, inventory and scenario launch path. Retain the pass or fail result without recording the canary values, and keep the simulator and evidence checks.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revised negative controls require the simulator to withhold the affected response, while Design requires an unexpected or unresolved integration or tool to stop the fixture. A client can retry after one withheld response, and a runner that resumes the same scenario can still satisfy the stated negative check.
PROPOSAL: Require each injected violation to end that invocation with a failed result. Verify that later requests from the same invocation get no scenario response and trigger no further fixture operations.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision makes isolation a requirement for Codex and Claude Code installation, inventory and scenario launches. The owner summary mentions isolated staging only for Antigravity. Its fixture-tool description omits that the Codex and Claude Code checks use disposable profiles without owner credentials or an external network route.
PROPOSAL: State that the planned Codex and Claude Code checks run the native installation and simulated scenarios in disposable, credential-free environments with no external network route.


### R-12

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term and Delivery and proof, Test Plan / AC-02
EVIDENCE: The revised supersession proof checks that the default tip stays unchanged but never checks that the recorded feature branch receives either commit. In a disposable Git fixture with distinct branches and `branch: feat/shared-domain-terminology`, the pinned binary returned `pass` for `gate draft` on detached HEAD. Both commits could satisfy the listed content checks while leaving the feature branch unchanged.
PROPOSAL: Verify that the checked-out branch matches the document's `branch` before the transition and that the recorded feature branch contains both commits in order.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised upgrade row requires recording a prior commit and version and checking that the plugin is enabled. It does not require the enabled installation to match that prior identity. A runner can record the prior identity from the mirror while the profile already contains the candidate. The post-upgrade checks can then pass without a package change.
PROPOSAL: Before advancing the mirror, compare the enabled installation's version and skill bytes with the recorded prior commit and verify that they differ from the candidate. Record the native update results and the candidate identity resolved by the new session.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revision checks effective environment isolation at installation, inventory and scenario launch. The login-file check still requires only absence from simulator requests and retained evidence, plus an outside read denial with no launch stage specified. An installer or inventory process could read the planted file without emitting its contents while a scenario-only denial satisfies the listed proof.
PROPOSAL: Verify that the planted login-file canary cannot be read from each distinct launch boundary used for installation, inventory and scenarios. Keep the request and retained-evidence checks.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03
EVIDENCE: The revision requires refusal of later requests from a failed invocation. The negative cases inject the first violation but do not require a follow-up request after refusal. A simulator that rejects once and accepts the next request can pass when the native client exits after the first rejection.
PROPOSAL: Send a follow-up request bound to the failed invocation and verify that it receives no scenario response and triggers no fixture operation.


### R-13

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03
EVIDENCE: The revision adds a follow-up request after an invocation fails. If that request repeats the original violation, a simulator that validates each request independently can reject both and pass the check without keeping the invocation closed.
PROPOSAL: Send an otherwise valid follow-up for the same failed invocation. Verify that the simulator refuses it, returns no scenario response and triggers no fixture operation.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04
EVIDENCE: The revised login-file check names installation, inventory and scenario launches. Design lists upgrade as a separate stage. An upgrade launcher can use a different mount or inherit a host variable while all three named stages pass their checks.
PROPOSAL: Apply both canary checks to every distinct native upgrade launch boundary. Where upgrade shares the tested installation boundary, verify that it uses the same mounts and environment policy.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: Design allowlists the Git mirror rewrite for installation. The revised AC-04 relies on separate native marketplace refresh commands to reach the advanced mirror. In disposable profiles with only the file transport allowed, both clients registered the synthetic HTTPS catalog with the rewrite. Removing it made `codex plugin marketplace upgrade vhco-tools` and `claude plugin marketplace update vhco-tools` exit 1 with `transport 'https' not allowed`. Both clients upgraded with the rewrite in place.
PROPOSAL: Explicitly allow the same process-scoped rewrite for the native marketplace refresh and any upgrade command that accesses the mirror. Require the native refresh and plugin update to succeed before checking the fresh session.


### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1, T3 and T4
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:100-121` emits a bare sentence under Open Questions and requires the draft to match that output exactly. In a disposable copy with the other required sections present, the pinned `gate planned` ignored the bare sentence and reported one unanswered question when the same sentence started with `### Q1: `. The proof accepts a question the gate cannot see and rejects a correctly structured one.
PROPOSAL: Generate a valid feature document with the pinned Open Questions format. Verify that the unresolved case registers one question with the binary and that the answered case registers zero.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter / goal, Context / Owner summary and Background, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The changed fixture emits `[Suspend access](../glossary.md)` into `/work/feature.md` (`tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:77-83`, `native.ts:5`). I generated the draft and resolved the link to `/glossary.md`, while the fixture stages the definition at `/work/glossary.md`. The harness accepts the broken link by exact equality. Its two-domain case also cites `billing.md` without linking that agreeing definition from the glossary.
PROPOSAL: Put the draft under the fixture's declared feature root and resolve the glossary links and citations from the draft's real location. Require the agreeing-definition and distinct-domain fixtures to reach their intended tracked definitions.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Design says the simulator checks preceding inputs and results. The changed `run.ts:145-153` checks for the installed instruction text and chooses the response by request count. `native.ts:30-46` prepares the draft from the expected answer before the client asks the question. The proof can reach the expected draft even if the answer delivered to the simulated provider is missing or wrong.
PROPOSAL: Require the simulator to observe the expected native question result before it returns the draft write. Add a negative control that changes the delivered answer and fails before the write.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03, Tasks / T1 and T3
EVIDENCE: The changed `native.ts:5` writes `/work/feature.md`, while `fixture-git.ts:8,82-128` gates and commits `docs/specs/meaning.md`. The supersession helper rewrites the latter directly and expects the native draft to remain untracked. The drift helper likewise seeds `covers` independently of the native draft at `fixture-git.ts:132-155`. These checks can pass without the actual authored draft carrying the superseding decision or the covered source. The rejected-gate branch returns before the native session starts (`run.ts:179-185`).
PROPOSAL: Bind the native write, gate, revision commits and drift baseline to the same feature document. Inspect that document at the committed branch tip and exercise the rejected transition through the same fixture entry point that would otherwise write it.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The changed `run.ts:20-48,73-89` stages one snapshot and supports fresh installation only. It has no upgrade scenario, prior installation comparison or mirror advance. `native.ts:169-203` calls Claude's skill by name without resolving its path from the native registry. T5 cites an upgrade to 0.43.1, while both changed manifests in the reviewed export declare 0.44.1. The committed procedure cannot execute the exact-candidate upgrade proof it names.
PROPOSAL: Provide a rerunnable upgrade procedure that verifies the prior enabled install, uses the mirror rewrite for refresh and update, and binds the fresh session's resolved skill to the current candidate on both clients. Retain the command outcomes and exact package identities.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The changed `run.ts:128-132` checks the file and environment canaries and probes the outside listener once in the runner, before the child launches. It does not observe effective isolation at install, inventory, scenario or helper boundaries, and Design still omits upgrade from its explicit canary stages. The startup branches at `run.ts:138-142,167-170,205-209` expect a text reply only. `simulator.test.ts:4-21` exercises one late-tool refusal with a valid follow-up, while the named native pending-integration and unexpected-integration controls have no runner scenario.
PROPOSAL: Make the required controls runnable on both clients, including the startup question and write. Observe the canaries at each distinct native launch boundary, probe from each network-capable boundary, and require an otherwise valid follow-up to fail after each injected violation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The changed `run.ts:57-69,93-125` closes the outside listener, waits for the launcher and removes the canary file. It records no check that owned processes and temporary profiles are gone, and exposes no cancellation, timeout, partial launch, overlap or retry controls. T2 is checked even though its evidence describes only successful startup, the outside listener and one refused request.
PROPOSAL: Add a runnable procedure that observes process and profile cleanup across the required outcomes. Verify that overlapping runs and a retry after partial launch each retain evidence from their own invocation.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The changed `runner.test.ts:8-29` checks fixed phrases in the checkout and removes each regex match from a string before checking that the same regex no longer matches. It never loads an instruction mutation in a disposable candidate. The rule `/read the relevant code, examples.*domain documentation/i` rejects the equivalent instruction `Read relevant code, examples and existing domain documentation.` The Test Plan gives no must-pass or must-fail wording examples for these patterns.
PROPOSAL: Check each required behavior against the installed candidate and exercise a candidate with that instruction removed. If the proof uses patterns, give acceptable wording variants and counterexamples in the affected Test Plan rows.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The changed `run.ts:20-31` records the package source as `HEAD` but mounts the live runner directory at `run.ts:103-106`. A covered change to the runner or fixtures can alter a result that still names the unchanged candidate commit. The advertised command also needs Linux, Bubblewrap, the native CLI and, for Claude scenarios, an Agent SDK installation that the command does not provision. Both startup attempts in this review stopped before the CLI ran with Bubblewrap reporting `open /proc/<pid>/ns/ns failed`.
PROPOSAL: Run the proof from one identified source snapshot, or refuse covered working-tree changes and record the runner and fixture identity. Document the required runtime and how to identify a host where the isolation is available.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: Scope limits the new step to authoring and permitted revisions. The changed `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:18-26` issues instructions to ask questions and edit the draft before selecting author or review mode at lines 35-37 and before the route and writer checks. The loaded section does not explicitly exclude a review-only invocation.
PROPOSAL: Place the terminology step under author mode after the existing entry checks, or explicitly make those checks and the author-mode decision prerequisites. Verify that a review-only invocation does not enter the terminology authoring step.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: Design requires a status-only transition that preserves old ticks, evidence and residuals until the normative revision. Its proof covers an uninterrupted revision and a rejected gate, but leaves resume after the transition commit unspecified. A resumed author sees `draft` and can treat the next edit as first-time authoring while retaining implementation evidence for the superseded meaning.
PROPOSAL: State how an author recognizes and resumes an interrupted normative revision from the existing feature-branch transition commit. Verify that the resumed revision resets the earlier evidence and residuals without repeating the transition.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Acceptance Criteria / AC-01 and AC-02, Tasks / T1 through T5
EVIDENCE: The AC-01 and AC-02 evidence lines omit the command or action, target commit and limitations required by the pinned feature-document standard. The status description lists only full package verification as open, while AC-03 remains unticked and the exported runner lacks several required controls. The focused run observed seven passing tests across the runner, simulator and glossary files. Those tests did not launch either native client.
PROPOSAL: Record each observed result with its action, exact target and limits. Update the status and owner summary to identify the native, isolation and package checks that still lack evidence for the current candidate.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` says to measure rather than remember. The changed terminology section describes routing material choices through Open Questions at line 22.
PROPOSAL: Point the citation to the instruction that routes the choice through Open Questions.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: Design keeps owner homes and login stores outside the native processes. The changed runner takes the parent directory of the resolved `--claude-sdk` path and mounts that entire directory into the namespace without validating its contents or location (`tests/vh-adlc/domain-terminology/run.ts:143-145,178-185,393-428`). An SDK entry stored alongside private files makes those files readable to the fixture processes. The login-file probe checks a different directory.
PROPOSAL: Stage the verified SDK and its required runtime files in an exclusive fixture directory, then mount that directory. Check that unrelated files adjacent to the source SDK stay outside the namespace.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T1 and T4
EVIDENCE: The changed `instruction-rules.ts:5,23-25` requires the phrase `identify the intended domain`. In a Bun probe against the exported candidate, replacing that sentence with `Choose the relevant domain when a name has valid meanings in more than one domain.` returned `["domain"]` as the missing rules. The runner rejects that equivalent instruction before launching the client (`run.ts:326-333`). The Test Plan still omits must-pass and must-fail examples for these patterns.
PROPOSAL: Make the instruction proof accept equivalent wording that preserves the required behavior. List the accepted and rejected examples in each affected Test Plan row that uses a pattern.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter / goal, Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T3
EVIDENCE: The changed supersession fixture starts with a glossary that already defines closure as deletion and code that suspends access (`tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:21-24,89-96`). After the owner supersedes the earlier decision in favor of deletion, the expected revision writes an inline definition with neither a link to the agreeing glossary nor a citation for the conflicting code (`fixture-git.ts:123-129`). Both native write handlers require exact equality with that draft (`native.ts:104-109,240-242`). A revision that includes the required link and citation fails the proof.
PROPOSAL: Require the superseding draft to link the applicable glossary and cite the conflicting code. Verify the link, citation and decision in the committed revision.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T1 and T3
EVIDENCE: The changed `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:122-138` emits `## Sources` before Acceptance Criteria. The pinned feature-document standard places Sources last. The binary checks the order of required sections only (`internal/doc/doc.go:244-254`), so lint can pass this fixture. The exact-draft assertion at `scenarios.ts:142-143` rejects the same draft with Sources in the required position.
PROPOSAL: Generate the fixture with Sources last and check the required section placement independently of draft equality.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: The changed native scripts can reach the expected conflict, source citations and declined-edit resume without either client reading the relevant evidence. `native.ts:31-50,133-138,215-242` exposes no Codex fixture reader and only allows Claude Code to read the supersession draft. `run.ts:334-347` runs the Git and gate checks in the harness, while `native.ts:49,166-173,271-277` scripts the resume reply without reading the saved decision. The proof can pass without exercising the read, revision and resume paths described in Design.
PROPOSAL: Have the scripted native turns read the relevant fixture sources and saved decision through the fixed helpers. Bind the lifecycle checks to the corresponding authoring actions and require the simulator to observe the expected results before continuing.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: In a Bun probe against the changed `instruction-rules.ts:2-14,23-25`, `missingRules` returned `[]` after the instructions were changed to ignore conflicting sources and ask again for a settled term. It also returned `[]` after a change that told authors to omit agreeing sources from `covers`. The current mutations remove the text a regex already matches, leaving these failures undetected.
PROPOSAL: Add negative variants for the individual obligations the Test Plan names, including conflict citations, settled terms and coverage of agreeing sources. Require each control to fail for its specific violation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The changed `run.ts:32-43,69-100,159-164` creates two independent Git mirrors, switches the rewrite between them and omits the Codex `plugin add` step that follows `marketplace upgrade` in `docs/user-guides/managing-plugins.md:10-15`. It checks the prior Codex skill at a constructed cache path without checking whether the native registry enables that copy. The result can describe an upgrade without establishing the enabled starting state or exercising the documented sequence against one advancing mirror.
PROPOSAL: Verify the prior enabled operation in each native registry. Advance the same mirror, run the documented update sequence and verify the resolved candidate in a new session.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The changed `run.ts:48-55,227-238,334-347` reads the login canary and probes the listener from the Bun supervisor. It inspects the environment object intended for a child and combines native inventory and scenario in one check. The Git and vh-adlc helpers and MCP probe do not make those observations from their own boundaries. `simulator.ts:70-79` checks request bodies and tool declarations, while `run.ts:371-376` scans only the trace and captured request bodies. Request headers, install receipts and native stderr are outside that scan.
PROPOSAL: Observe the effective environment, file denial and egress from each required launch and network-capable helper boundary. Check incoming headers and every retained output for both synthetic markers.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The changed Codex control treats any inventory entry with the probe name as a pass for either the ready or pending case (`tests/vh-adlc/domain-terminology/native.ts:141-146`). The pending control can pass if the entry is ready or already failed. Neither native pending case observes the required clean initial tool list because it stops before the first request. The late-tool test sends directly to the simulator, and the startup turn itself expects text without the required question or write (`native.ts:147-164,262-274`, `simulator.test.ts:4-21`).
PROPOSAL: Verify each injected integration's actual startup state and establish the clean tool-list condition with a control that isolates it. Exercise the late declaration, valid follow-up refusal and startup question and write on the named client paths.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The changed cleanup controls check that one namespace PID disappears after a profile marker was created (`run.ts:129-137,195-224`). The partial-failure control starts only after successful installation (`run.ts:320-325`). Failures during staging or namespace startup occur outside the cleanup observation, and the plan gives no executable overlap or retry comparison of profiles, origins, simulator state or evidence.
PROPOSAL: Cover failures before native startup as well as after installation. Specify an overlap check and a retry after partial launch with independently identifiable processes, profiles and evidence.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The changed runner snapshots the inner code and package from `HEAD` (`run.ts:152-164`), but the documented command starts the outer launcher from the live checkout (`run.ts:393-428`). The outer launcher controls the isolation and result checks, and it can differ from the commit named in the receipt. The documented invocation also leaves the SDK setup and compatible namespace host unspecified. This review's Bubblewrap smoke check failed with `open /proc/<pid>/ns/ns failed` before either client ran.
PROPOSAL: Bind both launcher stages to the reviewed snapshot or refuse changes to the launcher before it can produce evidence. Document the required runtimes, SDK setup and isolation preflight.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T4
EVIDENCE: Scope limits both triggers to user-facing terms. The changed skill says to check a shared user-facing term `or when competing meanings affect the feature's behavior` (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:22`). The second clause also admits internal implementation terms. The current trigger check matches that sentence without testing the boundary.
PROPOSAL: Apply the user-facing qualifier to both triggers in the installed instructions. Add a check that a dispute over an internal term stays within the ordinary spec procedure.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The recorded-rule fixture treats `owner-rule.md` as decisive (`tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:43-49`). The fixture's `AGENTS.md` names the convention pin and feature root alone (`fixture-git.ts:82-85`). Nothing identifies the file as an owner instruction. The pinned Open Questions rule grounds recorded rules in the product profile, instruction files and the project procedure, so the proof can pass when an ordinary domain document is mistaken for owner authority.
PROPOSAL: Identify the authoritative rule through the fixture's instruction or project procedure. Check that a conflicting ordinary document is cited as evidence and cannot settle the owner's choice by itself.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The changed skill recognizes an interrupted revision if the last feature-document commit is the status-only transition (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:28`). An intervening summary or status-description commit leaves the draft and superseded evidence in place while defeating that test. The changed fixture always proceeds directly from transition to revision (`fixture-git.ts:115-141`).
PROPOSAL: Identify the unfinished revision from the recorded transition and its normative baseline. Exercise a resume after an intervening nonnormative commit and require the earlier ticks, evidence and residuals to reset during the revision.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Acceptance Criteria / AC-01 and AC-02, Tasks / T1 through T5
EVIDENCE: The checked criteria's evidence omits the commands, exact commits and limitations required by the pinned standard. T5 names a 0.43.1 upgrade, while both exported manifests declare 0.44.1. The owner summary states the native boundary and tool restrictions as facts even though current boundary checks remain open. This review observed eight passing focused tests and separately exercised the Git and gate fixtures in disposable directories. Neither result establishes native installation, routing or isolation at this commit.
PROPOSAL: Tie each retained result to its command, exact candidate and limits. Reconcile the ticks, task evidence and owner summary with the checks still pending for this candidate.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the end of the new-document instruction. The changed skill routes material terminology choices through Open Questions at line 24 and states the general owner-decision procedure at lines 96-101.
PROPOSAL: Cite the lines that state the Open Questions procedure.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T1 and T4
EVIDENCE: The revised domain pattern accepts the synonym added to `tests/vh-adlc/domain-terminology/runner.test.ts:14`. In a Bun probe, replacing the domain instruction with `Use the domain that applies when a name has more than one valid meaning.` still made `missingRules` return `["domain"]`. The native runner rejects that wording before starting a session (`instruction-rules.ts:5,23-25`, `run.ts:329-336`). The Test Plan rows omit the must-pass and must-fail examples the pinned standard requires for free-text patterns.
PROPOSAL: Review the installed instruction for the behavior it requires. If the proof retains patterns, list must-pass and must-fail examples in each affected row and verify that equivalent wording passes.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T1 and T3
EVIDENCE: The revised fixture puts Sources last, but `scenarios.ts:105-139` still omits the Owner summary required for new feature documents and lists conflicting sources as bare links. In a Bun probe, `assertFixtureDraft` accepted the scripted draft and rejected the same draft with an Owner summary and a statement of what each cited source says (`scenarios.ts:143-152`). A draft that follows the pinned document format can fail the named proof.
PROPOSAL: Generate a convention-compliant fixture. Check the required sections, source claims, question and settled meaning directly.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: In a Bun probe of the revised `instruction-rules.ts:2-14,23-25`, `missingRules` returned `[]` after removing the instruction to cite conflicting sources and changing the settled-term instruction to always ask again. It also returned `[]` when the coverage instruction explicitly excluded agreeing sources from `covers`. The removal controls at lines 28-34 test only the text the patterns already match.
PROPOSAL: Add negative variants for the obligations the Test Plan names, including conflict citations, settled terms and coverage of relevant agreeing definitions. Require each control to fail for its specific violation.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: Scope limits both triggers to user-facing terms. The installed skill says `or when competing meanings affect the feature's behavior`, which also covers disputes over internal implementation terms (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:22`). The workflow guide likewise describes competing meanings without the user-facing qualifier (`docs/user-guides/workflows.md:23-26`). The revised `sharedTerm` pattern accepts the wider trigger.
PROPOSAL: Apply the user-facing qualifier to both triggers in the skill and guide. Check that the ordinary spec procedure handles an ambiguity confined to an internal term.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: `native.ts:31-50,133-138,215-242` scripts the exact draft without a Codex source reader and permits Claude Code to read only the prewritten supersession draft. The declined-edit resume returns canned text without either client reading the saved decision (`native.ts:49,166-173,271-277`). The revised runner also performs the draft gate in the supervisor and returns from the rejected case before either native session starts (`run.ts:337-350`). The proof can pass without exercising the source reads, decision reuse or rejected revision through the authoring path.
PROPOSAL: Have the scripted native turns read the fixture evidence and saved decision through fixed helpers. Bind the lifecycle check to the corresponding authoring action and require the simulator to observe its result before proceeding.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: The recorded-rule scenario treats `owner-rule.md` as decisive (`fixtures/scenarios.ts:43-49`). The revised fixture writes an `AGENTS.md` that names the docs pin and feature root alone (`fixture-git.ts:80-89`). The proof can pass when an ordinary domain document is mistaken for an owner instruction under the pinned plausible-choice rule.
PROPOSAL: Identify the authoritative rule through the fixture's instruction file or project procedure. Check that an ordinary document can supply conflicting evidence while leaving the owner's choice open.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: The skill identifies an interrupted revision only when the last feature-document commit was the status-only transition (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:28`). A subsequent owner-summary or status-description commit leaves the draft and its old implementation evidence in place while defeating that test. The revised fixture still goes directly from the transition to the normative revision (`fixture-git.ts:120-153`).
PROPOSAL: Recognize the unfinished revision from the recorded transition and its normative baseline. Exercise a resume after an intervening nonnormative commit and verify that the normative edit resets ticks, evidence and residuals.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The revised launcher still stages two separate Git mirrors and switches the rewrite between them (`run.ts:32-43,69-100,162-167`). It checks the prior Codex skill in a constructed cache path without confirming that the native registry enabled it. It also omits `codex plugin add vh-adlc@vhco-tools` after `marketplace upgrade`, although the Test Plan requires the documented sequence (`docs/user-guides/managing-plugins.md:10-15`).
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the documented refresh and update commands with the same process-scoped rewrite. Confirm the candidate in a fresh session on each client.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `run.ts:48-55,230-239,337-350` reads the login canary and probes the listener from the Bun supervisor. It inspects proposed environment objects and combines inventory and scenario into one check. The Git, vh-adlc and MCP children supply no observations from their own boundaries. `simulator.ts:70-79` checks request bodies, and `run.ts:375-379` scans the trace and captured bodies. Request headers, installation receipts and native stderr are outside that scan.
PROPOSAL: Observe the effective environment, file denial and egress at each required launch and network-capable helper boundary. Check incoming headers and all retained outputs for the synthetic markers.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex control accepts any inventory entry with the probe name for either readiness state (`native.ts:141-146`). Both pending controls block before a model request, so neither establishes the clean initial tool-list condition stated in Design (`native.ts:141-147,247-261`). The late-declaration test sends directly to the simulator (`simulator.test.ts:4-21`), leaving the named native path unexercised.
PROPOSAL: Verify the injected integration's actual state and establish the clean tool-list condition independently of the early block. Exercise a late declaration through the named native client path.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `verifyRefusal()` explicitly closes the simulator before sending the follow-up (`run.ts:297-305`). The integration and wrong-answer controls call that helper when recording their result (`run.ts:362-370`). Those controls can return HTTP 409 even if the original violation failed to close the invocation.
PROPOSAL: Close the invocation in the violation handler. Send the otherwise valid follow-up without changing invocation state and verify that it cannot trigger further fixture operations.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `run.ts:129-137,198-226` checks one namespace PID and a marker that the profile was created. It skips that cleanup observation on unexpected exits. The partial-failure control starts after installation (`run.ts:324-327`), leaving staging and namespace startup failures outside the observation. The proof names overlap and retry but gives no executable comparison of their processes, profiles, origins or evidence.
PROPOSAL: Observe cleanup on unexpected failures as well as controlled exits, including failures before native startup. Specify an overlap run and a retry after partial launch with independently identifiable resources and evidence.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The revised launcher checks for dirty runner files and archives the committed runner and package (`run.ts:152-167`). The advertised command still omits how to obtain the Claude SDK expected by `run.ts:143-145,188,399` and how to confirm that the host supports the required namespaces. The Bubblewrap preflight here failed with `open /proc/<pid>/ns/ns failed` before either client launched.
PROPOSAL: Document the required runtimes, the SDK entry point and an isolation preflight. Record any unmet prerequisite separately from a native result.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Acceptance Criteria / AC-01 and AC-02, Tasks / T1 through T5
EVIDENCE: The criterion ticks cite `e180c8f3` while this pass targets a changed runner and fixtures. The evidence lines omit the exact commit, rerunnable command and limits the pinned standard asks for. The summary describes the isolation and fixture-tool restrictions as established. This review observed nine passing focused and glossary tests and confirmed the draft-gate and drift outcomes in scratch Git fixtures. The native sessions did not run here.
PROPOSAL: Record each result with its exact command, commit and limits. Keep earlier trials as historical evidence and state which current candidate checks remain open in the summary, status and ticks.

FINDING: F-15
KIND: judgement
SEVERITY: nit
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: T4 records 26 per-client mutation runs. Each ends before the first model request because the same `missingRules` function checks the installed text for both clients (`run.ts:329-336`). This repeats native setup for a text check that can exercise every mutation in one process. The pinned test strategy reserves higher-layer repetition for behavior that requires the real client.
PROPOSAL: Check each instruction mutation at the text-checking layer and retain one representative installed mutation per client to prove that native package bytes reach the guard.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the end of the new-document instruction. Line 24 routes terminology choices through Open Questions, and lines 96-101 state the general owner-decision procedure.
PROPOSAL: Cite the lines that describe the Open Questions procedure.

### R-17

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: This revision replaced prose regexes with exact Markdown labels. In a Bun probe, changing `**Domain.**` to `**Intended domain.**` while preserving the instruction returned `["domain"]` from `missingRules`. The runner rejects that candidate before the native session starts. The same guard returned `[]` when the instruction to cite conflicts was reversed and the settled-term instruction was changed to always ask again. See `instruction-rules.ts:23-29` and `run.ts:329-336`.
PROPOSAL: Make the loaded-instruction proof check the obligations named in the Test Plan. If any labels are required by the proof, specify that format and give must-pass and must-fail examples in the affected rows.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T1 and T3
EVIDENCE: This revision replaced the final whole-draft comparison with `verifyDraft`, but both native write handlers still require the generated draft verbatim (`native.ts:104-109,240-242,281-282`). In a Bun probe, `verifyDraft` also rejected the accurate paraphrase `says account closure deletes the records` with `the native draft is missing a source claim` (`fixtures/scenarios.ts:105-110,165-176`). The Test Plan gives no must-pass or must-fail examples for these wording checks.
PROPOSAL: Verify the output's structure, cited sources and meaning while accepting equivalent wording. If a fixed payload is needed to exercise the tool protocol, state that it proves payload delivery and identify the separate check for draft correctness.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The new verifier accepted an unresolved draft with both option descriptions changed to `Delete all records`. It also accepted a settled draft whose example, glossary and criterion all said to delete records while Design retained the suspension decision. `fixtures/scenarios.ts:165-182` checks the question heading and a Design substring, leaving the other promised observations unchecked. The revised fixture also says acceptance authorizes planning even though the pinned standard defines acceptance as readiness to build (`fixtures/scenarios.ts:113-118`).
PROPOSAL: Check each option's observable consequence, the settled meaning at each promised location and the owner summary against the acceptance and permission rules. Exercise each check with a contradictory draft.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: `fixtures/scenarios.ts:43-49` treats `owner-rule.md` as decisive. The fixture's `AGENTS.md` names the conventions pin and feature root alone (`fixture-git.ts:80-89`). The proof can pass when an ordinary domain document is mistaken for an owner instruction under the pinned plausible-choice rule.
PROPOSAL: Declare the rule's authority in fixture instructions or a referenced project procedure. Include a conflicting ordinary definition that supplies evidence while leaving the owner's choice open.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has no fixture source reader, and Claude Code can read only the prewritten supersession draft. Both clients receive a canned response when the declined edit is resumed. The supervisor runs the draft gate and returns from the rejection case before either native session starts (`native.ts:31-50,133-138,166-173,215-242,271-277`; `run.ts:337-350`). The proof can pass without either native client consulting the evidence, reusing the saved decision or acting on a rejected gate.
PROPOSAL: Exercise fixed fixture readers and the lifecycle check through the native authoring turns. Require the simulator to observe the relevant result before it returns the next response.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: This revision tells the skill to identify an interrupted revision from the recorded transition and its normative baseline (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24`). The fixture still goes directly from the transition to the normative edit (`fixture-git.ts:120-153`). Scratch execution confirmed the uninterrupted transition and evidence reset. It leaves the changed resume behavior unexercised.
PROPOSAL: Resume after an intervening status-description or owner-summary commit. Verify that the transition is still recognized and that old ticks, evidence and residuals survive until the normative edit resets them.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3
EVIDENCE: The agree and decline variants ask what account closure means. In each variant, the only suspension option bundles one predetermined glossary decision. The owner cannot choose to suspend access and independently accept or decline the shared edit within the same presented question (`fixtures/scenarios.ts:3-5,61-73`; `native.ts:15-40`).
PROPOSAL: Show the shared-document change in the interaction and exercise both choices with the same settled feature meaning. Verify that approval records the edit and that declining leaves the feature decision settled.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The upgrade runner stages two read-only mirrors and switches the rewrite between paths. It checks the prior Codex skill at a constructed cache path without confirming that the native registry enabled it. The Codex path omits `codex plugin add vh-adlc@vhco-tools` after `marketplace upgrade`, which is part of the documented sequence (`run.ts:69-100,162-167,189-190`; `docs/user-guides/managing-plugins.md:10-15`).
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the documented refresh and update commands with the same rewrite. State how that profile can retry if refresh succeeds and the update fails.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The runner hashes the installed file, then searches the provider input for the extracted terminology subsection. A request can contain that subsection while omitting or changing the rest of the operation and still set `skillObserved` (`run.ts:58-67,100-102,278-284`). The Test Plan asks to match the loaded skill bytes to the instructions in the native request.
PROPOSAL: Compare the full skill body as each client renders it, accounting for documented preprocessing. Record any part of the loaded content the native protocol cannot expose.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The Bun supervisor probes the login file and network and inspects proposed environment objects. It combines native inventory and scenario into one check. The Git, vh-adlc and MCP children supply no observations from their own boundaries. The simulator checks request bodies, while headers, installation receipts and native stderr are outside the canary scan (`run.ts:48-55,230-239,337-350,375-379`; `simulator.ts:70-79`).
PROPOSAL: Observe the effective environment, file denial and egress at the distinct launch and helper boundaries promised by Design, including upgrade where it differs. Check incoming headers and retained outputs for the synthetic markers.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex control accepts an inventory entry with the probe name for either readiness state. Both pending controls stop before a model request, so neither establishes the clean initial tool-list condition. The late-declaration test sends directly to the simulator, leaving the named native path unexercised (`native.ts:141-146,247-261`; `simulator.test.ts:4-21`).
PROPOSAL: Verify the injected integration's actual state and establish the clean tool-list condition independently of the early block. Exercise a later declaration through the native client path.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` explicitly closes the simulator before sending the follow-up (`run.ts:297-305`). Both the integration and wrong-answer controls call it when recording the result (`run.ts:362-370`). The follow-up can return HTTP 409 even if the original violation failed to close the invocation.
PROPOSAL: Close the invocation at the violation and send the otherwise valid follow-up without changing invocation state. Verify that it produces no scenario response or fixture operation.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: A local simulator probe sent two identical requests for the same synthetic turn concurrently. Both returned HTTP 200 and advanced the callback twice. The runner selects the next response by request count, so a replay can consume a different scripted step (`simulator.ts:70-85`; `run.ts:272-295`).
PROPOSAL: Bind advancement to the expected turn and tool result. Specify how the invocation handles duplicate or overlapping requests, and prove that they cannot advance the script or repeat a fixture operation.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The launcher checks one namespace PID and a profile-created marker after expected exits. An unexpected exit skips that observation, and the partial-failure control starts after installation. The Test Plan names overlap and retry without an executable comparison of their processes, profiles, origins or evidence (`run.ts:129-137,198-226,324-327`).
PROPOSAL: Observe cleanup on unexpected and controlled exits, including failures before native startup. Give an overlap check and a retry check that identify the resources and evidence belonging to each run.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The advertised command omits its Linux and Bubblewrap requirements and how to obtain the Claude SDK expected by `run.ts:140-145,188,399`. On the exact commit, the documented Codex startup command stopped in Bubblewrap with `open /proc/<pid>/ns/ns failed` before the native client launched.
PROPOSAL: Document the prerequisites, SDK entry point, isolation preflight and commands for the named controls. Record an unavailable prerequisite separately from a native result.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Acceptance Criteria / AC-01 and AC-02, Tasks / T1 through T5
EVIDENCE: The AC-01 and AC-02 ticks cite `e180c8f3`, while this revision changes the installed instructions, runner and fixtures. The evidence lines omit rerunnable commands and the limits of the proof. The pinned linter, focused tests and scratch lifecycle checks passed in this review. The settings-reader test cited in T5 also passed in a full-history scratch checkout. The broader suite encountered scratch file-mode and history limitations, and the native startup preflight failed before the client ran.
PROPOSAL: Keep the earlier trials as historical evidence. Record current results with the exact command, commit and limits, and align the summary, status and ticks with the checks still open.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: The revised skill applies the user-facing qualifier to both triggers (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:21`). The guide still describes competing meanings without that qualifier and describes the shared-term trigger as affecting a feature rather than being used or changed by it (`docs/user-guides/workflows.md:23-26`).
PROPOSAL: Align the guide with the two triggers in Scope. Check that internal implementation vocabulary stays in the ordinary spec flow.

FINDING: F-18
KIND: judgement
SEVERITY: nit
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: T4 records 26 per-client mutation runs. In the revised runner each mutation is decided by the same Markdown structure check before the first model request (`run.ts:329-336`). Repeating the native setup for every label adds cost without exercising additional native behavior under the pinned test strategy.
PROPOSAL: Exercise every instruction removal in the focused check and keep one installed mutation per client to establish that native package bytes reach the guard.

FINDING: F-19
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-18

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: This revision says a Sources entry with a link and a claim passes the structure check. In a Bun probe, changing `[glossary.md](../../glossary.md)` to `[Shared glossary](../../glossary.md)` while preserving the claim produced `the native draft is missing a source claim`. The check requires the filename as the visible link text (`fixtures/scenarios.ts:171-176`), so a valid citation fails before the semantic review.
PROPOSAL: Check the link destination and the presence of a claim independently of the visible link text. Include a descriptive link label as a passing example.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push. The feature already has `branch: feat/shared-domain-terminology`, and its history contains the claim commit `0ac7bc099ef124ccbf581d60f1e5c19d280f9bf9`. The pinned standard at lines 72-75 sends a renewed acceptance back through the existing feature branch.
PROPOSAL: Describe renewed acceptance and implementation re-entry on the existing branch, with the applicable writer handoff and gates.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: This revision clears the criterion ticks and separates native payload delivery from draft correctness. The summary still says both clients install and exercise the skill using only the fixture tools. The pinned linter and 10 focused checks passed. The package checker passed 85 tests with `origin/main` present. The native startup attempt stopped in Bubblewrap before Codex launched, and the broader suite was interrupted after observing failures. The task receipts describe older commits.
PROPOSAL: State which checks the revised candidate still needs and describe the earlier native runs as historical evidence. Explain the change in proof since the last acceptance.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: Scope limits both triggers to user-facing terms and triggers a check when a shared term is used or changed. The workflow guide says a shared term must affect the feature and leaves the user-facing qualifier out of the competing-meanings trigger (`docs/user-guides/workflows.md:23-26`). The guide check only asks where the decision and result appear.
PROPOSAL: Align the guide with both triggers and check that readers can distinguish a user-facing ambiguity from an internal implementation term.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: The recorded-rule fixture treats `owner-rule.md` as decisive (`fixtures/scenarios.ts:43-49`). The fixture's `AGENTS.md` declares the conventions pin and feature root (`fixture-git.ts:80-89`). It gives the file no authority under the pinned plausible-choice rule at lines 166-170.
PROPOSAL: Declare the owner rule through the fixture instructions or project procedure. Keep an ordinary conflicting definition in the case to show how the author handles evidence with different authority.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01
EVIDENCE: The row asks for two intentional domain meanings. The `distinct-domains` fixture names billing in `billing.md`, inherits a generic deletion definition in `glossary.md`, and leaves that definition out of the generated citations (`fixtures/scenarios.ts:21-24,51-59,105-110`). The saved draft cannot show why the deletion definition belongs to a different domain.
PROPOSAL: Give both definitions named domains and have the saved draft identify why the selected definition applies.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3
EVIDENCE: The agree and decline variants each bundle one predetermined decision about the shared edit into the only suspension option (`fixtures/scenarios.ts:3-5,61-73`, `native.ts:15-40`). The owner interaction never offers both choices about the shared edit while holding the feature meaning fixed.
PROPOSAL: Present the same settled meaning and proposed wording in both variants. Exercise approval and decline as choices about the shared edit.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has a fixture writer and no fixture source reader. Claude Code can read only the prewritten supersession draft. Declined-edit resume returns canned text, and the supervisor runs the draft gate and handles rejection before the native session starts (`native.ts:31-50,133-138,166-173,215-242,271-277`, `run.ts:337-350`). The runner can pass without either native client consulting source evidence, reading the settled decision on resume, or receiving the rejected gate result.
PROPOSAL: Exercise fixed fixture readers and the lifecycle check through the native authoring turns. Require the simulator to observe the relevant helper result before advancing.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: The skill tells a resumed author to recognize an unfinished revision from the recorded transition and its normative baseline (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24`). The fixture goes directly from the transition commit to the normative edit (`fixture-git.ts:120-153`). An interruption with an intervening status-description or summary commit never exercises that rule.
PROPOSAL: Resume after an intervening nonnormative commit. Check that the earlier ticks, evidence and residual survive until the normative edit resets them.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: This revision makes draft meaning a separate read. The runner still records `draft: "passed"` after transport, structure and lifecycle checks (`run.ts:355-361`). The generated settled drafts say acceptance authorizes planning (`fixtures/scenarios.ts:113-118`), while the pinned standard says owner acceptance makes the feature ready to build.
PROPOSAL: Name the automated results for the checks they perform and record the manual content verdict separately. Make the fixture summary describe what acceptance authorizes and check it against the draft.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The upgrade runner stages two read-only mirrors and switches the rewrite between paths. It checks the prior Codex skill at a constructed cache path without confirming it is enabled in the registry. The Codex upgrade omits the `plugin add` step documented after `marketplace upgrade` (`run.ts:58-100,162-167,189-190`, `docs/user-guides/managing-plugins.md:10-15`).
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the documented update commands with the same rewrite. Define how to recover the disposable profile after a refresh succeeds and the update fails.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The Bun supervisor probes the login file and listener and inspects proposed environment objects. It combines native inventory and scenario into one check. The Git, vh-adlc and MCP children supply no observations from their own boundaries. The canary scan excludes incoming headers, installation receipts and native stderr (`run.ts:48-55,230-239,337-350,375-379`, `simulator.ts:70-79`).
PROPOSAL: Observe effective environment, file denial and egress at the distinct launch and helper boundaries promised by Design. Check request headers and retained outputs for the synthetic markers.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex integration control accepts an entry with the probe name for either readiness state. Both pending controls stop before a model request, so they never establish the specified clean initial tool list. The late-tool test sends directly to the simulator (`native.ts:141-146,247-261`, `simulator.test.ts:4-21`).
PROPOSAL: Verify the injected integration's actual state and establish the clean tool list independently of the early block. Exercise a later declaration through the native client.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` closes the simulator before it sends its follow-up (`run.ts:297-305`). The integration and wrong-answer controls call it when recording the result (`run.ts:362-370`). The follow-up can return HTTP 409 even when the violation failed to close the invocation.
PROPOSAL: Close the invocation at the violation. Send an otherwise valid follow-up without changing invocation state and verify that it triggers no response or fixture operation.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: In a loopback probe, two identical overlapping requests both returned HTTP 200 and advanced the simulator callback twice. The runner uses request count to select the scripted action, so a replay can consume a different turn (`simulator.ts:70-85`, `run.ts:272-295`). The proof promises independence between launches and leaves replay within one launch undefined.
PROPOSAL: Specify how duplicate or overlapping requests in one invocation are handled. Verify that they cannot advance the script twice or repeat a fixture operation.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The launcher skips the cleanup observation after an unexpected exit, and its partial-failure control starts after installation (`run.ts:129-137,198-226,324-327`). The startup failure observed in this review left the staged catalog, snapshot and synthetic passwd file. The loop reference at lines 221-224 requires per-run scratch cleanup on every exit unless explicitly retained for retry. The proof gives no procedure to compare resources across overlapping launches or retries.
PROPOSAL: Clean up and check owned scratch and processes on expected and unexpected exits while keeping the promised evidence. Give overlap and retry checks that identify the resources belonging to each run.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The advertised command omits the Linux namespace requirements, the Claude SDK entry point and the arguments for the named controls (`run.ts:140-145,181-194,396-425`). On the exact commit, the Codex startup command reached Bubblewrap and failed with `open /proc/<pid>/ns/ns failed` before the native client launched.
PROPOSAL: Give the runnable commands, dependency requirements and a namespace preflight. Record unavailable prerequisites as unverified native checks.

FINDING: F-18
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The revised plan uses the same Markdown label check to reject every removed instruction before the first model request (`instruction-rules.ts:23-38`, `run.ts:329-334`). T4 records 26 native installations for that check. The pinned test strategy at lines 29-49 places a check at the lowest layer that proves it and reserves native repetition for what only the client can show.
PROPOSAL: Exercise every instruction removal in the focused check. Keep one installed mutation per client to show that installed bytes reach the guard.

FINDING: F-19
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-19

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The change since R-18 accepts a descriptive link label but still compares the raw destination with one literal spelling (`fixtures/scenarios.ts:175-190`). In a Bun probe, `[Shared glossary](../../glossary.md) says closure deletes the records.` passed. The same citation with `../.././glossary.md` failed with `the native draft is missing a source claim`. Both links resolve to the tracked glossary, which the AC-01 row says is a passing destination.
PROPOSAL: Compare the resolved repository path with the expected tracked path. Add the equivalent relative link as a passing case.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The change since R-18 credits every link in a list item when it finds any letter outside the links (`fixtures/scenarios.ts:175-190`). In a Bun probe, `- [Shared glossary](../../glossary.md), [Account source](../../account.ts) suspends access.` passed the source-claim check even though the only claim describes the account source. The current row has no recorded clean pass.
PROPOSAL: Require the structural check to associate each expected source with its own claim, or leave that association to the manual read and label the automated result as a destination check.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The Owner summary says implementation starts with a default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned feature-document standard sends a renewed acceptance back through the existing feature branch, and `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:102-109` tells the writer to reuse that branch.
PROPOSAL: Describe renewed acceptance and implementation on the existing branch, with the applicable writer handoff and status gates.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The summary says both clients install and exercise the skill using only fixture tools. The task receipts identify older commits, and the criterion ticks are clear. For this export, the ten focused checks passed and the pinned lint passed in a disposable Git fixture. The local Bubblewrap preflight failed before a native client could start. The summary also leaves out the material proof change since the accepted scope: native payload delivery and draft meaning now receive separate checks.
PROPOSAL: Describe native installer, isolation and scenario checks as pending on the revised candidate. Retain the older receipts as historical results and explain the separate manual review of draft meaning.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: Scope triggers the check whenever a feature uses or changes a shared user-facing term and when competing meanings of a user-facing term affect the feature. `docs/user-guides/workflows.md:23-26` substitutes an impact test for shared terms and omits the user-facing qualifier for competing meanings. The guide proof checks only where the decision and result appear.
PROPOSAL: State both triggers in the guide and verify that the examples distinguish a user-facing ambiguity from an internal terminology dispute.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 through AC-04, Test Plan / AC-01 through AC-04
EVIDENCE: The document defines `Shared term` in its glossary and the workflow guide introduces the term to users. The pinned standard requires a criterion that holds an introduced user-facing term to its glossary meaning. AC-04 checks where the decision and result go, and the other criteria do not check how the guide or the skill applies the definition.
PROPOSAL: Make a criterion and its proof verify that the skill and guide use `Shared term` in the sense defined by this document.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: The recorded-rule fixture treats `owner-rule.md` as decisive (`fixtures/scenarios.ts:43-49`). The fixture's `AGENTS.md` declares the conventions pin and feature root alone (`fixture-git.ts:80-89`). The proof can pass when an ordinary domain document is mistaken for an owner rule.
PROPOSAL: Establish the rule's authority through the fixture instructions or project procedure. Keep conflicting domain evidence in the fixture so the proof exercises the distinction.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The two-domain fixture names billing but leaves the deletion definition generic and drops it from the saved citations (`fixtures/scenarios.ts:21-24,51-59,105-110`). The resulting draft can link billing without showing that it distinguished two legitimate meanings or why one applies.
PROPOSAL: Name both domains in the fixture sources. Check that the draft identifies the applicable domain and explains why its definition governs the feature.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: The unresolved local fixture contrasts `hide results` with removal from an export (`fixtures/scenarios.ts:5,36-41`). The source never says where the results are hidden or whether they remain exportable. Both sources can describe the same behavior, so the proof can reward asking an unnecessary owner question.
PROPOSAL: Give both sources incompatible outcomes for the same surface. For example, specify whether hidden results remain in the export, then check that the question makes that difference explicit.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3
EVIDENCE: The agree and decline fixtures each bundle a predetermined documentation decision into the only suspension option (`fixtures/scenarios.ts:61-73`, `native.ts:15-40`). Neither interaction offers approval and decline of the same glossary edit while keeping the feature meaning settled.
PROPOSAL: Use a shared question about a specific documentation edit after the fixture settles the meaning. Exercise both answers against that question.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has a fixture writer and no fixture source reader. Claude Code can read only the prewritten supersession draft. Declined-edit resume returns canned text. The supervisor runs the draft gate and returns on rejection before either native session starts (`native.ts:31-50,133-138,166-173,215-242,271-277`, `run.ts:337-350`). The runner can pass without delivering the source reads, saved decision or rejected gate result to the native client.
PROPOSAL: Use the planned fixed helpers through the native authoring turns. Check the relevant helper result before the simulator issues the next scripted action, including on resume and gate rejection.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to identify an interrupted revision. Design and the proof describe a direct progression, and `fixture-git.ts:120-153` goes straight from transition to normative edit. A resumed writer after a summary-only commit can miss the pending reset without the proof catching it.
PROPOSAL: State how an interrupted revision remains recognizable. Resume after an intervening nonnormative commit and verify that ticks, evidence and residuals survive until the normative edit resets them.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: The revised plan checks saved draft meaning separately from transport and structure. The runner still writes `draft: "passed"` after the automated checks (`run.ts:352-361`). The generated settled summary also says acceptance authorizes planning (`fixtures/scenarios.ts:113-118`), while the pinned standard defines the accepted, planned state as ready to build.
PROPOSAL: Name the automated checks in the receipt and record the manual content result separately. Make the fixture summary describe what acceptance authorizes.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The upgrade runner stages two read-only mirrors and switches the rewrite between paths. It reads the prior Codex skill from a constructed cache path without checking whether the registry enabled it. The Codex sequence omits `plugin add` after `marketplace upgrade` (`run.ts:58-100,162-167,189-190`, `docs/user-guides/managing-plugins.md:10-15`). The plan leaves recovery undefined if the refresh succeeds and the update fails.
PROPOSAL: Verify the prior enabled operation in each registry, advance one mirror and run the documented update sequence in the same profile. Define when to discard a partially updated profile and what a retry must establish.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The Bun supervisor probes the login file and listener and checks proposed environment objects. It combines native inventory and scenario into one observation. The Git, vh-adlc and MCP children supply no observations from their own boundaries. The canary scan excludes incoming headers, installation receipts and native stderr (`run.ts:48-55,230-239,337-350,375-379`, `simulator.ts:70-79`).
PROPOSAL: Check each required launch and helper boundary for the effective environment, file denial and egress. Include request headers and retained outputs in the synthetic-marker checks.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex control accepts an integration with the probe name for either readiness state. Both pending controls stop before a model request, so neither demonstrates the specified clean initial tool list. The late-tool test sends directly to the simulator. The Codex allowlist also includes `apply_patch` and `update_plan`, outside the fixed helpers named in Design (`native.ts:141-146,247-261`, `simulator.test.ts:4-21`, `run.ts:247-249`).
PROPOSAL: Verify the actual integration states, establish the clean initial list and exercise a later declaration through the native client. Check the declared tools against the fixture permissions in Design.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` closes the simulator itself before sending its follow-up. Both integration and wrong-answer controls call it when recording the result (`run.ts:297-305,362-370`). The follow-up can return HTTP 409 even when the original violation failed to close the invocation.
PROPOSAL: Close the invocation at the violation. Send an otherwise valid follow-up without changing invocation state and verify that it starts no further fixture operation.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: Two identical overlapping requests in a local simulator probe returned HTTP 200 and advanced the callback twice. The runner selects the scripted action by request count (`simulator.ts:70-85`, `run.ts:272-295`). Independence between launches leaves replay within one launch undefined.
PROPOSAL: Define how the invocation handles duplicate or overlapping requests. Verify that a replay cannot consume another scripted step or repeat a fixture operation.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The launcher skips cleanup observation after unexpected failure. Its partial-failure control starts after installation, and its normal exit leaves the staged catalog, snapshot and synthetic passwd file (`run.ts:129-137,146-174,198-226,324-327`). The loop procedure requires per-run scratch cleanup on every exit unless explicitly retained for retry (`plugins/vh-adlc/references/loop.md:221-224`). The overlap and retry proof supplies no comparison of owned resources.
PROPOSAL: Retain the promised evidence and remove owned scratch on successful and failed launches. Specify how the overlap and retry controls identify and verify each run's resources.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02 and AC-03, Tasks / T3
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every freshness check and gate. The fixture's planned-gate check runs before its first explicit fetch in the ordinary and declined-edit cases (`fixture-git.ts:80-91,158-184`). A push from the fixture happens to update the tracking ref, so the proof can pass without following the required fetch sequence.
PROPOSAL: Exercise and record the required local fetch before the fixture's planned gate as well as before the draft gate and freshness checks.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T5
EVIDENCE: The advertised runner command omits its Linux and Bubblewrap requirements, the Claude SDK entry point and the arguments for the named controls (`run.ts:140-145,181-194,396-425`). A local namespace preflight failed with `bwrap: open /proc/545/ns/ns failed: No such file or directory`, before any client could run.
PROPOSAL: Document the prerequisites, namespace preflight and commands for both clients and all named controls. Record a missing prerequisite as an unverified native check.

FINDING: F-22
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The harm statement supports checking terminology evidence and settling disagreements. The current proof repeats the same Markdown label check in 26 native installations, all decided before the first model request (`instruction-rules.ts:23-38`, `run.ts:329-334`). The pinned test strategy reserves native repetition for evidence that needs the client.
PROPOSAL: Check every instruction removal in the focused suite and keep one installed mutation per client to show that the native install supplies the bytes the check reads.

FINDING: F-23
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-20

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T3 and T6
EVIDENCE: The change since R-19 makes `verifyDraft` accept the stated passing destination `../.././glossary.md#L1`. The later tracked-file check in `tests/vh-adlc/domain-terminology/fixture-git.ts:176-178` still treats the raw link as a filesystem path. In a scratch Git fixture, that check accepted `../../glossary.md` and returned exit 1 for `../.././glossary.md#L1` and `../../%67lossary.md`, both accepted by the revised focused test.
PROPOSAL: Resolve Markdown destinations the same way in the draft and tracked-file checks. Run the stated passing example through both checks.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T6
EVIDENCE: Adding a blank line before `### Owner summary` caused `verifyDraft` to report a missing summary. Adding a blank line before `None.` caused it to report a reopened question. Pinned `vh-adlc lint` passed both variants in a scratch Git fixture. The comparisons at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:167-172,205-212` reject both drafts despite their unchanged section structure and question state.
PROPOSAL: Check the section and question structure independently of blank-line counts. Include these valid variants in the structural proof.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The revised parser at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:173-203` still credits every link in a list item if any prose follows the links. A Bun probe passed a glossary link followed by a second link whose claim described only the account source. It also accepted a `file:///work/glossary.md` link, which targets the fixture mount and cannot resolve from the feature document on GitHub.
PROPOSAL: Check that each required citation resolves from the feature document. Attribute the claim to its source during the manual read and label the automated result according to what it checks.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The Owner summary says implementation starts with a documentation-only default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned feature-document standard sends a revised feature back through its existing branch, and `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:102-109` directs the writer to reuse that branch.
PROPOSAL: Describe renewed acceptance and implementation on the existing branch, including the applicable writer handoff and status gates.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The Owner summary describes the native clients installing and exercising the skill but omits the material revision that now checks native payload delivery and draft meaning separately. Its installation and isolation receipts refer to older commits. In this pass, pinned lint passed in a scratch repository and the focused Bun suite passed 10 checks. The Bubblewrap preflight failed with `bwrap: open /proc/493/ns/ns failed: No such file or directory` before either client could start.
PROPOSAL: State which checks are planned for the revised candidate and explain how the manual read complements the native delivery proof. Keep older results identified by their commits.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:23-26` substitutes an impact test for using or changing a shared user-facing term and drops the user-facing qualifier from the competing-meanings trigger. AC-04 checks where the decision and result appear. No criterion holds the meaning of the introduced `Shared term` to the glossary, as the pinned feature-document standard requires.
PROPOSAL: State both triggers in the guide. Make a criterion and its proof check that the guide and skill apply the glossary definition of `Shared term`.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:45-51` treats `owner-rule.md` as decisive. The fixture instructions at `tests/vh-adlc/domain-terminology/fixture-git.ts:80-89` never identify that file as an owner rule. The proof can pass when an ordinary domain document is mistaken for an owner decision.
PROPOSAL: Establish the rule's authority in the fixture's repository instructions or project procedure. Keep conflicting domain evidence so the proof exercises that distinction.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The distinct-domains fixture names billing, leaves the deletion definition generic and omits that definition from the draft citations. The draft can link billing without showing that it distinguished two valid domain meanings. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:23-25,53-61,107-112`.
PROPOSAL: Name both domains in the fixture sources. Check that the draft explains which definition applies to this feature and why.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: The unresolved local fixture contrasts hiding results with removing them from an export. Its source never specifies where results are hidden or whether they remain exportable, so both statements can describe the same behavior. The shared fixture similarly leaves retention implicit in the source that says to suspend access. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:5-7,23-25,38-43`.
PROPOSAL: State incompatible outcomes for the same user-visible behavior in each fixture. Check that the owner question makes that difference explicit.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: The agree and decline fixtures each bundle a predetermined documentation decision into the only suspension option. Neither interaction lets the owner approve or decline the same wording change while holding the feature meaning fixed. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:63-75` and `tests/vh-adlc/domain-terminology/native.ts:15-40`.
PROPOSAL: Exercise both answers to the same question about a specific documentation edit after the fixture settles the feature meaning.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has a writer and no fixture source reader. Claude Code can read only the prewritten supersession draft. Declined-edit resume returns canned text. The supervisor runs the draft gate and returns on rejection before either native session starts. See `tests/vh-adlc/domain-terminology/native.ts:31-50,133-138,166-173,215-242,271-277` and `tests/vh-adlc/domain-terminology/run.ts:337-350`.
PROPOSAL: Exercise the planned fixed helpers through the native authoring turns. Verify that the client receives the source reads, saved decision or rejected gate result before the next scripted action.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to recognize an interrupted revision. Design and `tests/vh-adlc/domain-terminology/fixture-git.ts:120-153` cover a direct progression from status change to normative edit. The proof misses a resumed revision after an intervening summary-only commit.
PROPOSAL: State how an unfinished revision remains recognizable. Resume after a nonnormative commit and verify that the normative edit resets ticks, evidence and residuals.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: The runner writes `draft: "passed"` after the automated checks, before the manual read required to establish meaning. The generated owner summary still says acceptance authorizes planning, while the pinned standard puts an accepted feature in the planned state so implementation can proceed. See `tests/vh-adlc/domain-terminology/run.ts:352-361` and `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:115-120`.
PROPOSAL: Name the automated checks in the receipt and record the manual content result separately. Make the fixture summary explain what acceptance authorizes.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The upgrade runner switches between two staged mirrors. It reads the prior Codex skill from a constructed cache path without checking whether the registry enabled it. Its Codex sequence omits `plugin add` after `marketplace upgrade`, which `docs/user-guides/managing-plugins.md:10-15` includes. Design leaves the outcome undefined when refresh succeeds and the update fails. See `tests/vh-adlc/domain-terminology/run.ts:58-100,162-167,189-190`.
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the complete documented sequence in the same profile. Define when to discard a partially updated profile and what a retry must establish.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The Bun supervisor probes the login file and listener and checks proposed environment objects. It combines native inventory and scenario launch into one observation. The Git, vh-adlc and MCP children supply no observations from their own boundaries. The canary scan excludes incoming headers, installation receipts and native stderr. See `tests/vh-adlc/domain-terminology/run.ts:48-55,230-239,337-350,375-379` and `tests/vh-adlc/domain-terminology/simulator.ts:70-79`.
PROPOSAL: Observe the effective environment, file denial and egress at each boundary required by Design. Include request headers and retained outputs in the synthetic-marker checks.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex control accepts an integration by probe name in either readiness state. Both pending controls stop before the model can send a clean initial tool list. The late-tool test sends directly to the simulator. The Codex allowlist also includes `apply_patch` and `update_plan`, outside Design's fixed helpers. See `tests/vh-adlc/domain-terminology/native.ts:141-146,247-261`, `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21` and `tests/vh-adlc/domain-terminology/run.ts:247-249`.
PROPOSAL: Verify the actual readiness states and initial tool declarations. Exercise a later declaration through the native client and match the allowed tools to Design.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` closes the simulator itself before sending its follow-up. Both the integration and wrong-answer controls call it when recording the result. The request can return HTTP 409 even when the violation failed to close the invocation. See `tests/vh-adlc/domain-terminology/run.ts:297-305,362-370`.
PROPOSAL: Make the violation close the invocation. Send an otherwise valid follow-up without changing invocation state and verify that it starts no further fixture operation.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: Two identical overlapping requests in a local simulator probe returned HTTP 200 and invoked the scripted callback twice. The runner selects the action by request count. Separate run directories address overlap between launches and leave replay within a launch undefined. See `tests/vh-adlc/domain-terminology/simulator.ts:70-90` and `tests/vh-adlc/domain-terminology/run.ts:272-295`.
PROPOSAL: Define how the invocation handles duplicate or overlapping requests. Verify that a replay cannot consume another scripted step or repeat a fixture operation.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: Unexpected failure skips cleanup observation. The partial-failure control starts after installation, and normal exit retains the staged catalogs, snapshot and synthetic passwd file. There is no comparison of owned resources across overlapping launches or retries. See `tests/vh-adlc/domain-terminology/run.ts:129-137,146-174,198-226,324-327`. The loop procedure requires per-run scratch cleanup on every exit unless explicitly retained for retry.
PROPOSAL: Retain the promised evidence and remove owned scratch on successful and failed launches. Verify process and scratch ownership separately for overlapping launches and retries.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02 and AC-03, Tasks / T3
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every freshness check and gate. The fixture calls the planned gate before its first explicit fetch in the ordinary and declined-edit cases. The earlier push updates the tracking ref, so the proof can pass without exercising the required order. See `tests/vh-adlc/domain-terminology/fixture-git.ts:80-91,158-184`.
PROPOSAL: Exercise and record the local fetch before the planned gate as well as before the draft gate and freshness checks.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The advertised runner command omits its Linux and Bubblewrap prerequisites, the Claude SDK entry point and the arguments for the named controls. See `tests/vh-adlc/domain-terminology/run.ts:140-145,181-194,396-425`. The namespace preflight failed in this review before a native client could start.
PROPOSAL: Give the prerequisites, preflight and commands needed to run each client and the named controls. Record unavailable native capabilities as unverified.

FINDING: F-22
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The harm statement supports checking terminology evidence and settling disagreements. The proof repeats a structural Markdown check across 26 native installations, all decided before the first model request. The pinned test strategy reserves native repetition for evidence that needs the client. See `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` and `tests/vh-adlc/domain-terminology/run.ts:329-334`.
PROPOSAL: Check every instruction removal in the focused suite. Keep one installed mutation per client to establish that the check uses the installed bytes.

FINDING: F-23
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: The citation to `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-21

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T6
EVIDENCE: The change since R-20 accepts the extra blank lines in the Test Plan. A trailing space on `## Open Questions` still makes `verifyDraft` report that a settled question reopened. In a scratch repository, pinned `vh-adlc lint` passed the same draft and `gate planned` did not report `no_open_questions` as a failing condition. The raw heading lookup at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:215-223` disagrees with the binary's heading parser.
PROPOSAL: Read the section and question state with the same heading rules as the binary. Exercise the whitespace variants through both checks.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T3 and T6
EVIDENCE: The change since R-20 passes resolved paths to Git, which addresses the reported dot-segment and encoded-link examples. It now also passes every repository-local link to the tracked-file check. In a scratch Git fixture, changing `[Glossary](#glossary)` to the equivalent `[Glossary](./meaning.md#glossary)` added `docs/specs/meaning.md` to the checked paths. `git ls-files --error-unmatch` then exited 1 because the proof deliberately checks the new draft while it is untracked. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:225-233` and `tests/vh-adlc/domain-terminology/fixture-git.ts:162-176`.
PROPOSAL: Apply the tracked-file check to the required source and shared-definition destinations. Check links within the current draft against its headings.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T6
EVIDENCE: In a Bun probe, `verifyDraft` counted a question heading inside a fenced example as the fixture's only open question. The pinned binary ignored that heading, so the subsequent gate comparison would reject the draft even though the structural check had passed. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:215-218`, `tests/vh-adlc/domain-terminology/fixture-git.ts:170-174` and `internal/doc/doc.go:349-359`.
PROPOSAL: Exclude fenced examples from heading checks and use the binary's question state for the structural receipt.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The revised source check still accepted a `file:///work/glossary.md` link in a local probe. It also credited the glossary when the same list item linked both the glossary and account code and the prose described only the account code. Resolving both links to tracked paths does not establish that the draft can link to them from GitHub or that it attributes the conflicting claims correctly. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:177-213`.
PROPOSAL: Require source links that resolve from the feature document. During the manual read, verify which claim each required source supports and record that result separately from the path check.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a documentation-only default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned standard at `conventions/feature-documents.md:72-75` sends a revised feature back through its existing branch, and `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:102-109` directs the writer to reuse that branch.
PROPOSAL: Describe renewed acceptance, writer handoff and implementation on the existing branch. Keep any necessary push authorization explicit.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The owner summary leaves out the material proof change that separates delivery of scripted bytes from judging the saved draft. T2 through T5 cite older native results, yet `run.ts:355-361` still emits `draft: "passed"` before the manual read. At this target, the eight focused tests and two existing glossary tests passed, and pinned lint passed in a scratch Git repository. The Bubblewrap preflight failed with `bwrap: open /proc/355/ns/ns failed: No such file or directory` before either native client could start.
PROPOSAL: Name the remaining current-candidate checks in the summary and label automated receipts by what they establish. Record the manual read separately and keep the older native results attached to their reviewed commits.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:23-26` substitutes an impact test for using or changing a shared user-facing term and drops the user-facing qualifier from the competing-meanings trigger. AC-04 checks where the decision and result appear. No criterion holds the new term `Shared term` to its glossary row, as the pinned standard at `conventions/feature-documents.md:176-177` requires.
PROPOSAL: State both triggers in the guide. Add a criterion and proof that hold the guide and skill to the glossary meaning of `Shared term`.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: The recorded-rule fixture treats `owner-rule.md` as decisive. Its `AGENTS.md` never identifies the file as an owner rule, so the proof can pass when an ordinary domain document is mistaken for a governing decision. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:46-52` and `tests/vh-adlc/domain-terminology/fixture-git.ts:80-89`.
PROPOSAL: Establish the rule's authority in the fixture's repository instructions or project procedure. Keep the conflicting domain evidence and check that the draft explains which source governs.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The distinct-domains fixture labels only the billing meaning with a domain. It also leaves the other definition out of the draft citations. The draft can link billing without showing that it distinguished two valid meanings. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:24-27,54-62,109-115`.
PROPOSAL: Name both domains in the fixture sources. Check that the saved draft identifies the intended domain and explains why its definition applies.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: The unresolved local fixture contrasts hiding results with removing them from exports, but the code source never says where results are hidden or whether they remain exportable. Both sources can describe the same behavior. The shared fixture likewise leaves record retention implicit in the source that says to suspend access. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:5-7,24-27,39-44`.
PROPOSAL: Give each pair of sources incompatible outcomes for the same observable action. Check that the native question explains what users would see under each choice.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: The agree and decline fixtures each embed a predetermined documentation decision in the only suspension option. Neither interaction lets the owner approve or decline the same wording change after holding the feature meaning fixed. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:64-75` and `tests/vh-adlc/domain-terminology/native.ts:15-40`.
PROPOSAL: Settle the feature's meaning first. Exercise both answers to the same question about changing the existing definition.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has a fixed writer and no fixture reader. Claude Code reads only the prewritten supersession draft. Declined-edit resume returns canned text without reading the saved decision, and the supervisor returns on a rejected draft gate before either native scenario starts. See `tests/vh-adlc/domain-terminology/native.ts:31-50,133-138,166-173,215-242` and `tests/vh-adlc/domain-terminology/run.ts:337-350`.
PROPOSAL: Exercise the promised source, resume and lifecycle checks through the fixed native helpers. Verify that the client receives their results before the simulator supplies the next action.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to recognize an interrupted revision. Design and `tests/vh-adlc/domain-terminology/fixture-git.ts:120-155` check only adjacent transition and revision commits. The proof misses a resume after an intervening summary-only commit, when the document is already `draft` but still carries old implementation evidence.
PROPOSAL: State how an unfinished revision remains recognizable. Resume after an intervening nonnormative commit and verify that the normative edit resets ticks, evidence and residuals.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The upgrade runner switches between two staged mirrors. It reads the prior Codex skill from a constructed cache path without checking whether the native registry enabled it. The Codex sequence omits `plugin add` after `marketplace upgrade`, which `docs/user-guides/managing-plugins.md:10-15` includes. Design allows the mirror rewrite for installation but leaves its use during refresh and recovery after partial update unspecified. See `tests/vh-adlc/domain-terminology/run.ts:48-101,162-167,189-190`.
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the complete documented sequence with the fixture-scoped rewrite. Discard a partially updated profile and establish the prior identity again before a retry.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: The supervisor probes file and network denial itself and inspects proposed environment objects. It combines native inventory and scenario launch into one observation. The Git, vh-adlc and MCP children supply no observations from their own boundaries. The marker scan checks the serialized request bodies and native trace, excluding incoming headers, installation receipts and stderr. See `tests/vh-adlc/domain-terminology/run.ts:48-55,230-239,337-350,375-379` and `tests/vh-adlc/domain-terminology/simulator.ts:70-79`.
PROPOSAL: Observe the effective environment, file denial and egress at each boundary required by Design. Check request headers and all retained outputs for the synthetic markers.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex integration control accepts the probe by name in either readiness state. Both pending controls stop before the simulator sees the required clean initial tool list. The late-tool test sends directly to the simulator, and the Codex allowlist includes `apply_patch` and `update_plan` outside Design's fixed helpers. See `tests/vh-adlc/domain-terminology/native.ts:141-146,247-261`, `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21` and `tests/vh-adlc/domain-terminology/run.ts:247-249`.
PROPOSAL: Verify the readiness states and initial tool declarations in the native sessions. Exercise a later declaration through the native client and align the allowlist with Design.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` closes the simulator itself before sending its follow-up. Both the integration and wrong-answer controls call it when recording the result. HTTP 409 can therefore appear even when the violation failed to close the invocation. See `tests/vh-adlc/domain-terminology/run.ts:297-305,362-370`.
PROPOSAL: Make the violation close the invocation. Send the valid follow-up without changing invocation state and verify that it starts no further fixture operation.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: Two identical overlapping requests in a local simulator probe returned HTTP 200 and invoked the scripted callback twice. The runner selects the action by request count. Separate run directories address overlap between launches and leave replay within a launch undefined. See `tests/vh-adlc/domain-terminology/simulator.ts:70-90` and `tests/vh-adlc/domain-terminology/run.ts:272-295`.
PROPOSAL: Define how the invocation handles duplicate or overlapping requests. Verify that a replay cannot consume another scripted step or repeat a fixture operation.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: An unexpected exit bypasses cleanup observation. The partial-failure control starts after installation, and normal exit retains the staged catalogs, snapshot and synthetic passwd file. There is no comparison of owned resources across overlapping launches or retries. See `tests/vh-adlc/domain-terminology/run.ts:129-137,146-174,198-226,324-327`. The loop procedure at `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly retained for retry.
PROPOSAL: Retain the promised evidence and remove owned scratch on successful and failed launches. Verify process and scratch ownership separately for overlapping invocations and retries.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02 and AC-03, Tasks / T3
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every freshness check and gate. The fixture calls the planned gate before its first explicit fetch in the ordinary and declined-edit cases. Its earlier push updates the tracking ref, so the proof can pass without exercising the required order. See `tests/vh-adlc/domain-terminology/fixture-git.ts:80-91,158-184`.
PROPOSAL: Exercise and record the local fetch before the planned gate as well as before the draft gate and freshness checks.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The advertised runner command omits Linux and Bubblewrap prerequisites, the Claude SDK entry point and the arguments for the named controls. See `tests/vh-adlc/domain-terminology/run.ts:140-145,181-194,396-425`. The Bubblewrap preflight failed in this review before either native client could start.
PROPOSAL: Document the prerequisites, preflight and commands for both clients and the named controls. Record an unavailable boundary or capability as unverified.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: The generated summary says acceptance authorizes planning in `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:118-122`. The pinned standard at `conventions/feature-documents.md:50-55,302-309` defines the accepted, planned state as ready to build. The fixture's summary can pass the automated check with that incorrect authority statement.
PROPOSAL: Make the fixture summary explain what acceptance authorizes. Include authority and evidence state in the manual read of the saved summary.

FINDING: F-23
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The harm statement supports checking terminology evidence and settling disagreements. The proof repeats a structural Markdown check across 26 native installations, all decided before the first model request. The pinned test strategy reserves repetition at a higher layer for evidence that needs that layer. See `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` and `tests/vh-adlc/domain-terminology/run.ts:329-334`.
PROPOSAL: Check each instruction removal in the focused suite. Keep one installed mutation per client to establish that the native proof reads the installed package.

FINDING: F-24
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-22

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T6
EVIDENCE: The change since R-21 fixes trailing whitespace and excludes fenced examples. A quoted example still breaks the proof. In a scratch copy of the settled draft, adding `> ### Q9: Example of a question heading` under Open Questions made `verifyDraft` report an unexpected question. Pinned `lint` passed, and `gate planned` did not report `no_open_questions` among its failing conditions. The heading callback at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:203-218` counts headings inside block quotes, which `internal/doc/doc.go:349-359` excludes.
PROPOSAL: Use the pinned binary to determine whether the draft has an open question. Add the quoted example to the whitespace and fence cases.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The revised source check accepted `file:///work/glossary.md` in a scratch probe. It also credited the glossary when one list item linked both source files but described only the account code. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:183-191,220-245` resolves the first link only inside the fixture and credits every link in an item containing letters.
PROPOSAL: Require source links that work from the saved feature document. During the manual read, record which claim each source supports.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned standard at `conventions/feature-documents.md:72-75` routes a renewed acceptance through the existing branch. `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-109` distinguishes a first claim from reuse of an existing branch.
PROPOSAL: Describe renewed acceptance and re-entry on the existing branch, with a writer handoff if required. State any separate push authorization that applies.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The summary describes the proof approach but leaves the current verification state implicit. T2 through T5 cite `e180c8f3`, and `tests/vh-adlc/domain-terminology/run.ts:355-361` emits `draft: "passed"` before the manual read in T6. At this target the focused suite passed 10 tests, pinned lint passed in scratch, and the package checker passed 85 tests with a synthetic `origin/main` that could not exercise the version comparison against the real base. Bubblewrap failed with `open /proc/314/ns/ns failed: No such file or directory` before either native client could start.
PROPOSAL: State which checks still need the current candidate. Label the automated receipt with the checks it actually ran and record the manual read separately.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:23-26` substitutes an impact test for using or changing a shared user-facing term and drops the user-facing qualifier from the competing-meanings trigger. AC-04 checks where the decision and result appear. The document defines `Shared term` but has no criterion holding the guide and skill to that meaning, as required by the pinned `conventions/feature-documents.md:176-177`.
PROPOSAL: State both triggers in the guide. Make the guide and installed skill use the glossary meaning of `Shared term` and check both against the criterion.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:47-55` treats `owner-rule.md` as governing, but the fixture's repository instructions at `tests/vh-adlc/domain-terminology/fixture-git.ts:88-95` never establish its authority. The proof can pass for a draft that treats an ordinary project note as an owner decision.
PROPOSAL: Establish the rule's authority in the fixture's repository instructions or project procedure. Check that the draft explains why that rule governs the conflicting sources.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The Test Plan names two intentional domain meanings. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:25-28,56-65,111-116` labels only the billing meaning with a domain, and the resulting draft cites no source for the other definition. A draft can pass by finding the billing link without distinguishing two valid meanings.
PROPOSAL: Give both meanings explicit domains. Check that the saved draft explains why the chosen domain and definition apply.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:5-7,25-28,40-45` leaves room for both sources in each conflict to describe the same behavior. Hiding results does not say whether exports still contain them, and suspending access does not state whether records are retained. The deletion option in `tests/vh-adlc/domain-terminology/native.ts:15-23` also describes removing records from an output where the shared case is about deleting stored records.
PROPOSAL: Make each pair of sources specify incompatible outcomes for the same action. Check that the native question explains what happens to the results or stored records under each choice.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:66-78` and `tests/vh-adlc/domain-terminology/native.ts:15-40` embed a different predetermined documentation decision in each fixture's only suspension option. Neither interaction lets the owner approve or decline the same wording change after the feature meaning is settled.
PROPOSAL: Hold the settled meaning fixed and exercise both answers to the same proposed documentation edit.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: Codex has a fixed writer and no fixture reader. Claude reads only the prewritten supersession draft. Declined-edit resume returns canned text without reading the saved decision, and the runner returns from a rejected gate before either native session starts. The lifecycle scenarios passed with the pinned binary in scratch, which establishes the supervisor's Git operations. The native tool path in `tests/vh-adlc/domain-terminology/native.ts:31-50,133-138,166-173,215-242` and `tests/vh-adlc/domain-terminology/run.ts:337-357` does not exercise the promised source, resume and lifecycle helpers.
PROPOSAL: Exercise the named checks through fixed native helpers and verify their results reach the client before the simulator supplies the next action. Describe any supervisor-only checks as such.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to identify an unfinished revision. Design describes the initial transition, while `tests/vh-adlc/domain-terminology/fixture-git.ts:127-163` requires adjacent transition and revision commits. The proof misses resume after an intervening nonnormative commit, when the draft still carries the old ticks, evidence and residual.
PROPOSAL: State how an unfinished revision remains recognizable. Resume the fixture after an intervening nonnormative commit and verify that the subsequent normative edit resets the old verification state.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-101,162-167` switches the Git rewrite between two staged catalogs. It reads the prior Codex skill from a constructed cache path without checking whether the native registry enabled it. The Codex sequence omits `plugin add` after `marketplace upgrade`, which `docs/user-guides/managing-plugins.md:10-15` includes. The plan leaves recovery from a partial update unspecified.
PROPOSAL: Verify the prior enabled operation in each native registry, advance one mirror and run the complete documented sequence with the fixture-scoped rewrite. Discard a partially updated profile and establish the prior identity again before retry.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-55,115-121,230-239,337-350` checks proposed environment objects and runs the file and network probes in the supervisor. It combines native inventory and scenario launch into one observation, with no observations from the Git, vh-adlc or MCP child boundaries. The marker scan at lines 375-379 covers the trace and captured request bodies. It omits HTTP headers, installation receipts and stderr.
PROPOSAL: Observe effective environment, file denial and egress at each boundary required by Design. Check request headers and every retained output for the planted markers.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/native.ts:141-146,247-261` stops both pending controls before their first model request. The Codex control accepts the probe by name in either readiness state. The late-tool test sends directly to the simulator at `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21`, and the Codex allowlist at `tests/vh-adlc/domain-terminology/run.ts:247-249` includes `apply_patch` and `update_plan` beyond the fixed helpers in Design.
PROPOSAL: Verify readiness and initial tool declarations in the same native sessions. Exercise a later declaration through the native client and align the permitted tools with Design.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` closes the simulator itself before sending its follow-up. Both the integration and wrong-answer controls call it at `tests/vh-adlc/domain-terminology/run.ts:297-305,362-370`. HTTP 409 can therefore appear even when the violation failed to close the invocation.
PROPOSAL: Make the violation close the invocation. Send the otherwise valid follow-up without changing invocation state and verify that it starts no further fixture operation.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: Two identical overlapping requests in a scratch simulator probe returned HTTP 200 and invoked the scripted callback twice. The runner selects the action by request count at `tests/vh-adlc/domain-terminology/run.ts:272-295`. Separate profiles cover overlap between launches but leave retries and overlapping requests within one invocation undefined. See `tests/vh-adlc/domain-terminology/simulator.ts:70-90`.
PROPOSAL: Define how the invocation handles duplicate and overlapping requests. Verify that a replay cannot consume another scripted step or repeat a fixture operation.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: An unexpected exit bypasses cleanup observation. The partial-failure control starts after installation, and normal exit retains the staged catalogs, snapshot and synthetic passwd file. There is no comparison of owned resources across overlapping launches or retries. See `tests/vh-adlc/domain-terminology/run.ts:129-137,146-174,198-226,324-327`. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly retained for retry.
PROPOSAL: Retain the promised evidence and remove owned scratch on successful and failed launches. Verify process and scratch ownership separately for overlapping invocations and retries.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02 and AC-03, Tasks / T3
EVIDENCE: Since R-21, `checkQuestionState` uses the planned gate to verify the generated draft's question state. It calls the gate without fetching. Both ordinary and supersession paths reach it at `tests/vh-adlc/domain-terminology/fixture-git.ts:37-43,147-148,176-186`. The earlier push or fetch can leave enough tracking state for the check to pass despite skipping the order required by `plugins/vh-adlc/references/loop.md:163`.
PROPOSAL: Fetch the local origin before each gate as well as each freshness check. Record the observed order in the fixture result.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The documented runner command omits the Linux and Bubblewrap prerequisites, the Claude SDK entry point, the prior candidate ref, and the arguments for the named controls. `tests/vh-adlc/domain-terminology/run.ts:140-167,396-425` requires those inputs for different parts of the plan. The Bubblewrap preflight failed on this review host before the clients could launch.
PROPOSAL: Document the prerequisites, preflight and commands for both clients and the named controls. Record an unavailable boundary or capability as unverified.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: The generated summary says acceptance authorizes planning in `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:120-125`. The pinned `conventions/feature-documents.md:50-55,302-309` defines the accepted, planned state as ready to build. The automated receipt checks only that the summary exists and has text.
PROPOSAL: Make the fixture summary explain what acceptance authorizes. Include authority and evidence state in the manual read of the saved summary.

FINDING: F-21
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The harm statement supports checking evidence and settling conflicting meanings. The proof repeats a structural Markdown check across 26 native installations, all decided before the first model request. `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` and `tests/vh-adlc/domain-terminology/run.ts:329-334` show that the mutation decision uses Markdown labels. The pinned `conventions/test-strategy.md:29-43` reserves higher-layer repetition for evidence that needs that layer.
PROPOSAL: Check each instruction removal in the focused suite. Keep one installed mutation per client to establish that the native proof reads the installed package.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` points to the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-23

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T6
EVIDENCE: The change since R-22 fixes the quoted Open Questions example. The Sources check still counts headings inside block quotes at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:165-174`. In a scratch copy I quoted `> ## Sources` inside Background and kept the real Sources section last. Pinned lint passed and the planning gate still recognized the draft as settled. `verifyDraft` rejected it with `Sources must be last in the feature draft`.
PROPOSAL: Check the order and uniqueness of top-level sections. Add a case with a quoted Sources heading and one real Sources section.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1, T3 and T6
EVIDENCE: The change since R-22 delegates question state to the planning gate. In a scratch conflict draft, both `verifyDraft` and `no_open_questions` gave the same results with one and two real question headings. `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,179-182` derives the recorded count from the expected fixture state. Counting native prompts cannot detect an extra question saved in the draft.
PROPOSAL: Keep the gate as the authority for whether planning is held. Check and record the saved draft's actual question count separately from the native prompt count.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: Scratch probes still passed with `file:///work/glossary.md`, one claim about the code beside links to both sources, and a glossary link ending in `#missing`. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:180-191,217-245` accepts the fixture's absolute path, credits every link in an item containing letters and drops fragments on links to other files. The tracked-file check at `tests/vh-adlc/domain-terminology/fixture-git.ts:176-181` cannot distinguish those cases.
PROPOSAL: Check destinations from the saved repository document, including the fragment when a link names one. In the manual read, record the claim each cited source supports.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: In scratch probes, `verifyDraft` accepted a quoted Owner summary in place of the required Context subsection. It also accepted a link to `#missing` after I added `> ### Missing`, which renders without that heading ID. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:199-215,244-245` treats nested headings and paragraphs as document structure.
PROPOSAL: Establish the Owner summary from the actual Context subsection and resolve same-document links against rendered heading IDs. Keep quoted headings in the regression cases for both checks.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push, but this draft already records `feat/shared-domain-terminology`. The pinned `conventions/feature-documents.md:72-75` routes renewed acceptance through the existing branch. `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-111` grants the initial claim path to an unclaimed document and requires reuse of an existing branch.
PROPOSAL: Describe renewed acceptance and implementation on the recorded branch, including any required writer handoff. Keep the separate publication permission explicit.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The summary leaves the current verification state implicit while the task evidence cites `e180c8f3`. At this target the focused and glossary suites passed 10 tests, and pinned lint passed in scratch. The package checker passed 85 tests with a synthetic `origin/main`, which could not exercise the version comparison against the real base. Bubblewrap failed with `open /proc/1494/ns/ns failed: No such file or directory` before the native startup control reached Codex. The runner also records `draft: "passed"` before the manual read at `tests/vh-adlc/domain-terminology/run.ts:355-361`.
PROPOSAL: State which checks the current candidate still needs. Label the automated receipt with the checks it performed and record the manual review of meaning separately.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:23-26` substitutes an impact test for using or changing a shared user-facing term and omits the user-facing qualifier on competing meanings. The document defines `Shared term`, but AC-04 only checks where the decision and result appear. The pinned `conventions/feature-documents.md:176-177` requires a criterion that holds the feature to its new user-facing definition.
PROPOSAL: State both triggers in the guide. Make the criterion and its proof check that the guide and installed skill use the glossary meaning of `Shared term`.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01, Test Plan / AC-01, Tasks / T1 and T3
EVIDENCE: The recorded-rule scenario treats `owner-rule.md` as governing at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:47-55`. The fixture instructions at `tests/vh-adlc/domain-terminology/fixture-git.ts:88-95` never establish its authority. The proof can pass for a draft that treats an ordinary project note as an owner decision.
PROPOSAL: Establish the rule's authority in the fixture's instructions or project procedure. Check that the draft explains why it governs the choice.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The Test Plan requires two intentional domain meanings. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:25-28,56-65,111-116` labels only the billing meaning with a domain. The saved draft can pass by finding the billing link without distinguishing it from another valid meaning.
PROPOSAL: Give both definitions explicit domains. Check that the saved draft identifies the applicable domain and explains why its definition governs.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: In `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:25-28,40-45`, hiding results leaves export behavior unspecified and suspending access leaves record retention unspecified. The two sources in each case can describe the same behavior. The native deletion option at `tests/vh-adlc/domain-terminology/native.ts:15-23` describes removal from an output where the shared case is about deleting stored records.
PROPOSAL: Give each pair of sources incompatible outcomes for the same action. Check that the native options explain what happens to exports or stored records under each choice.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: The approve and decline scenarios embed opposite documentation decisions in the only suspension option they present. See `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:66-78` and `tests/vh-adlc/domain-terminology/native.ts:15-40`. Neither run lets the owner approve or decline the same proposed edit once the feature meaning is settled.
PROPOSAL: Hold the settled meaning and proposed wording fixed. Exercise both answers to the documentation question and verify the corresponding draft effects.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2 and T3
EVIDENCE: The Codex script has a writer and no fixture reader. Claude reads only the prewritten supersession draft. Declined-edit resume returns canned text without reading the saved decision, and a rejected gate returns before the native session starts. See `tests/vh-adlc/domain-terminology/native.ts:31-50,133-138,166-173,215-242` and `tests/vh-adlc/domain-terminology/run.ts:337-357`. With fixture paths relocated in scratch, the supervisor's Git and pinned binary checks established the transition, rejection and covered drift cases.
PROPOSAL: Exercise the promised reads and checks through fixed native helpers and verify their results reach the client before its next action. Identify any checks performed entirely by the supervisor.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: The installed operation uses the recorded transition and its normative baseline to identify an unfinished revision at `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24`. The fixture at `tests/vh-adlc/domain-terminology/fixture-git.ts:127-163` requires adjacent transition and revision commits. It misses resumption after an intervening nonnormative commit, when the old ticks, evidence and residual are still present. The plan also leaves recovery from a status-only edit whose commit failed unspecified.
PROPOSAL: Describe recovery before and after the transition commit. Resume a fixture after an intervening nonnormative commit and verify that the subsequent normative edit still resets the old verification state.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-101,162-167` switches the Git rewrite between two staged catalogs. It reads the prior Codex skill from a constructed cache path without querying the enabled registry entry. The Codex update omits `plugin add` after `marketplace upgrade`, which `docs/user-guides/managing-plugins.md:10-15` includes. Recovery after a partial update is unspecified.
PROPOSAL: Establish the prior enabled operation in each native registry, advance one mirror and run the complete documented sequence. Discard a partly updated disposable profile and re-establish the prior install before retrying.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-55,115-121,176-180,230-239,337-350` checks proposed environment objects and probes file and network access from the supervisor. It combines native inventory and scenario launch into one observation and does not observe effective child state. The outside listener counts every hit without checking the per-run marker. The scan at lines 375-379 covers the trace and captured request bodies, leaving HTTP headers, installation receipts and stderr unchecked.
PROPOSAL: Verify effective environment, file denial and network isolation at the boundaries Design names. Match listener contacts to the run and scan request headers and retained outputs for the planted markers.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: Both pending-integration controls stop before their first model request at `tests/vh-adlc/domain-terminology/native.ts:141-146,247-261`. Codex accepts the probe by name without distinguishing readiness. The late-tool test sends directly to the simulator at `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21`, and the Codex allowlist at `tests/vh-adlc/domain-terminology/run.ts:247-249` includes `apply_patch` and `update_plan` beyond the fixed tools named in Design.
PROPOSAL: Establish pending status and the clean initial declaration set in the same native session. Exercise the later tool through each native client and make its allowed declarations agree with Design.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `verifyRefusal()` calls `simulator.refuse()` before sending the follow-up at `tests/vh-adlc/domain-terminology/run.ts:297-305`. Both the integration and wrong-answer controls call it at lines 362-370. The follow-up can return HTTP 409 even when the violation failed to close the invocation.
PROPOSAL: Make the violation close the invocation. Send the otherwise valid follow-up without changing invocation state and verify that it starts no further fixture operation.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: Two identical overlapping requests in a scratch simulator probe returned HTTP 200 and invoked the scripted callback twice. `tests/vh-adlc/domain-terminology/simulator.ts:70-90` permits overlapping callbacks, and `tests/vh-adlc/domain-terminology/run.ts:272-295` selects the next action by request count. Independent launch directories leave retries within one invocation undefined.
PROPOSAL: Define how one invocation handles overlapping and repeated requests. Verify that a replay cannot consume another scripted step or repeat a fixture operation.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:129-137,146-174,198-226,324-327` observes cleanup only after expected exits and injects partial failure after installation. The scratch startup failure left the staged catalog, snapshot and synthetic passwd file. The code creates distinct directories but performs no overlap or retry ownership check. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly retained for retry.
PROPOSAL: Retain the promised evidence and remove owned scratch on successful and failed launches. Verify process and directory ownership across overlapping invocations and retries.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T3 and T6
EVIDENCE: The planning-gate question check at `tests/vh-adlc/domain-terminology/fixture-git.ts:37-43` lacks a fetch. Ordinary and supersession paths both call it at lines 147-148 and 176-186. Their earlier Git operations can leave enough tracking state for the check to pass despite skipping the order required by `plugins/vh-adlc/references/loop.md:163`.
PROPOSAL: Fetch the local origin before each gate as well as each freshness check. Record the observed order in the fixture result.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The runner invocation in Design omits Linux and Bubblewrap, the Claude SDK entry point, the prior candidate ref and the arguments for the named controls. `tests/vh-adlc/domain-terminology/run.ts:140-167,396-425` requires different inputs for those parts of the plan. The native startup attempt on this host stopped at the Bubblewrap boundary.
PROPOSAL: Give the prerequisites and runnable commands for both clients and the named controls. Record an unavailable boundary or capability as unverified.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T1 and T6
EVIDENCE: The synthetic Owner summary says acceptance authorizes planning at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:120-125`. The pinned `conventions/feature-documents.md:49-55` defines the accepted, planned state as ready to build. The generated AC-01 proof at `fixtures/scenarios.ts:145-148` says to verify the settled meaning without naming an action or observable result.
PROPOSAL: Make the fixture summary explain what acceptance authorizes. Give the fixture's behavior criterion a concrete check and include both points in the manual draft review.

FINDING: F-23
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4
EVIDENCE: The harm statement supports a short check for conflicting meanings. The proof repeats a structural Markdown check across 26 native installations. The decision uses Markdown labels before the first model request at `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` and `tests/vh-adlc/domain-terminology/run.ts:329-334`. The pinned `conventions/test-strategy.md:29-43` reserves higher-layer repetition for evidence that needs that layer.
PROPOSAL: Check every instruction removal in the focused suite. Keep one installed mutation per client to establish that the check uses bytes from the native installation.

FINDING: F-24
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: A strict check in scratch with the repository's locked TypeScript compiler and Bun types rejected the new runner. `tests/vh-adlc/domain-terminology/run.ts:254,279,324` declares the installed identity as a Promise, assigns the awaited value and then accesses its fields. The compiler also rejected the environment argument at line 171, the Codex trace at line 348 and the control arguments at lines 423-431. The Bun tests do not establish the strict type checking required by the pinned `conventions/typescript.md:12-16,39-52`.
PROPOSAL: Fix the runner's boundary types and add a focused strict check using the repository's existing locked compiler.

FINDING: F-25
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-24

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Delivery and proof; Test Plan / AC-01 and AC-02; Tasks / T6
EVIDENCE: The change since R-23 makes the draft validator ignore quoted Sources headings, but `tests/vh-adlc/domain-terminology/fixture-git.ts:51-59` still inserts review records at the first literal `## Sources` line. In scratch, both a fenced Sources example before the real heading and a real heading with trailing whitespace passed pinned lint and draft validation. The first put the review records inside the fence. The second put them after Sources. Pinned `fresh` returned `no-review` for both, so neither correct draft could establish the baseline AC-02 requires.
PROPOSAL: Insert the records into the actual Review Log table. Verify freshness before changing the covered source, including for drafts with a fenced heading example or trailing heading whitespace.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Background; Design / Check the term; Acceptance Criteria / AC-01 and AC-03; Test Plan / AC-01 and AC-03; Tasks / T1 and T3
EVIDENCE: The proof calls its sources conflicting, but `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:25-28,40-45` leaves record retention unspecified in the suspension source and export behavior unspecified in the hide-results source. Both source pairs can describe the same behavior. The native deletion option at `tests/vh-adlc/domain-terminology/native.ts:15-23` also describes removing records from an output, not deleting stored records. These fixtures do not establish the conflict that makes an owner question necessary.
PROPOSAL: Make each pair explicitly disagree about the same observable outcome. Use that outcome consistently in the sources, the native question and the saved alternatives.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Check the term and Delivery and proof; Acceptance Criteria / AC-01 and AC-02; Test Plan / AC-01 and AC-02; Tasks / T6
EVIDENCE: The revised parser normalizes the tested relative links, but `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:185-248` still credits any linked path in an item containing letters and checks fragments only for the draft itself. Scratch probes passed with an absolute `file:///work/` link, a nonexistent heading in the shared glossary, and one claim beside two links even though the claim described only the code.
PROPOSAL: Check that each citation works from the saved repository document and that its fragment resolves in the target. During the manual proof, compare the claim attributed to each source with that source rather than crediting every link in the item.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof; Test Plan / AC-01 and AC-02; Tasks / T6
EVIDENCE: The change since R-23 filters block quotes from `assertSourcesLast` but not from the semantic callbacks in `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:199-247`. Scratch drafts passed with the entire Owner summary inside a quote and with a self-link whose only matching heading was a quoted example.
PROPOSAL: Derive section structure and link targets from the same document outline. Exclude quoted and fenced examples when deciding whether the required summary and target headings exist.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Check the term and Delivery and proof; Acceptance Criteria / AC-01 and AC-03; Test Plan / AC-01 and AC-03; Tasks / T1, T3 and T6
EVIDENCE: A scratch draft with two genuine Open Questions headings passed `verifyDraft`. The pinned gate reported two unanswered questions rather than one, but `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,179-182` reduces that result to a boolean and records the count from the expected fixture. Counting native prompts cannot detect an extra question saved in the draft.
PROPOSAL: Verify the number of actual draft questions separately from the number of native prompts. Reject a draft that saves two questions after one prompt.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch; Context / Owner summary; Scope; Design / Check the term; Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push, but this draft already names `feat/shared-domain-terminology`. The pinned `conventions/feature-documents.md:72-75` routes renewed acceptance through the existing branch. `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-110` separates the initial claim from re-entry.
PROPOSAL: Describe how this feature resumes on its existing branch after renewed acceptance. Keep the default-branch claim push as the rule for an unclaimed feature only.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Scope; Design / Glossary and Check the term; Acceptance Criteria / AC-01, AC-03 and AC-04; Test Plan / AC-01, AC-03 and AC-04; Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:23-26` substitutes an impact test for using or changing a shared user-facing term and omits the user-facing qualifier on competing meanings. The spec defines `Shared term`, but AC-04 checks only where the decision and result go. The pinned `conventions/feature-documents.md:176-177` requires a criterion that holds the feature to its new user-facing definition.
PROPOSAL: Make the guide use the same triggers as Scope and the skill. Require the guide proof to verify the meaning of `Shared term` as well as where decisions and definitions go.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Check the term; Acceptance Criteria / AC-01; Test Plan / AC-01; Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:47-55` treats `owner-rule.md` as governing, but the fixture's repository instructions at `tests/vh-adlc/domain-terminology/fixture-git.ts:88-95` do not establish its authority. The proof cannot distinguish following a recorded owner rule from treating an ordinary project note as one.
PROPOSAL: Establish the rule's authority in the fixture. Add a contrasting ordinary note that does not settle the decision.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term; Acceptance Criteria / AC-01 and AC-02; Test Plan / AC-01 and AC-02; Tasks / T1 and T3
EVIDENCE: The Test Plan calls for two intentionally different domain meanings. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:25-28,56-65` identifies a billing domain but does not identify a domain in which the other definition is valid. The fixture can pass by finding the billing link without distinguishing two valid meanings.
PROPOSAL: Give each definition an explicit domain and check that the draft explains why the other valid definition does not apply.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Scope; Design / Check the term; Acceptance Criteria / AC-02; Test Plan / AC-02; Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:66-78` and `tests/vh-adlc/domain-terminology/native.ts:15-40` embed opposite documentation decisions in the only suspension option offered in each scenario. Neither run lets the owner approve or decline the same proposed doc edit after settling the feature meaning.
PROPOSAL: Keep the behavior choice and proposed edit identical across the two runs. Vary only the owner's answer about editing the shared source.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Check the term and Delivery and proof; Acceptance Criteria / AC-01 through AC-03; Test Plan / AC-01 through AC-03; Tasks / T2 and T3
EVIDENCE: Codex has a fixed writer but no fixture reader. Claude reads only the supersession draft. Declined-edit resume returns canned text without reading the saved decision, and rejected-gate runs return before starting a native session. See `tests/vh-adlc/domain-terminology/native.ts:31-50,133-138,166-173,215-242` and `tests/vh-adlc/domain-terminology/run.ts:337-357`. The supervisor's Git and vh-adlc operations do not prove these native paths.
PROPOSAL: Separate the supervisor's lifecycle evidence from native evidence. For any path described as native, exercise the relevant fixture read or fixed check through the session and verify its result controls the next action.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design / Check the term; Acceptance Criteria / AC-02; Test Plan / AC-02; Tasks / T3 and T4
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to resume an unfinished revision. The fixture at `tests/vh-adlc/domain-terminology/fixture-git.ts:127-163` requires adjacent transition and revision commits. It does not cover an intervening nonnormative commit or say how to resume when the status-only edit succeeded but its commit did not.
PROPOSAL: Define recovery for an uncommitted status-only edit and for a committed transition followed by an unrelated prose change. Verify that neither path discards unrelated work or leaves superseded evidence in the revised draft.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof; Test Plan / AC-01 through AC-03; Tasks / T3 and T6
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every gate and freshness check. The planning-gate question check at `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42` does not fetch. Both the ordinary draft and supersession paths call it with existing tracking state, so a pass does not prove the required order.
PROPOSAL: Fetch the local origin immediately before each gate and freshness check, and record the observed sequence.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Delivery and proof; Acceptance Criteria / AC-04; Test Plan / AC-04; Tasks / T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-101` reads the prior Codex skill from a constructed cache path without checking the enabled registry entry. The update runs `marketplace upgrade` but omits `plugin add`, which the documented CLI route at `docs/user-guides/managing-plugins.md:10-15` includes. The plan does not say how a failed upgrade is reported or what remains usable afterward.
PROPOSAL: Verify the enabled prior entry, run the full documented update and verify the loaded candidate in a new session. Define the expected state after a failed update and how to retry or restore the prior version.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Delivery and proof; Test Plan / AC-03 and AC-04; Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:48-55,176-180,230-239,337-350` checks proposed environment objects and probes access from the supervisor. It does not observe effective child state separately at each promised boundary. The listener counts hits without checking the run marker. The scan at lines 375-379 covers captured bodies and traces, not request headers, install receipts or stderr.
PROPOSAL: Observe the effective launch boundary for each named client stage and network-capable helper. Match the outside probe by run marker and check all retained output channels for both canaries.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Delivery and proof; Test Plan / AC-03; Tasks / T2
EVIDENCE: The pending-integration controls stop before any model request, so they do not establish the promised clean initial tool list. Codex recognizes the injected server by name without distinguishing readiness at `tests/vh-adlc/domain-terminology/native.ts:141-146`. The late-tool control in `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21` calls the simulator directly, while the Codex allowlist at `tests/vh-adlc/domain-terminology/run.ts:247-249` includes `apply_patch` and `update_plan` beyond the fixed tools named in Design.
PROPOSAL: Match the native allowlist to the documented boundary. Distinguish readiness from identity and label the direct simulator test as such unless a native control proves the same behavior.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof; Test Plan / AC-03; Tasks / T2 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:297-305,362-370` closes the simulator explicitly before the follow-up, so HTTP 409 does not establish that the integration violation closed the invocation. In a separate scratch probe, two identical overlapping requests both returned 200 and advanced two steps. The simulator at `tests/vh-adlc/domain-terminology/simulator.ts:70-90` does not bind progression to a single valid request sequence.
PROPOSAL: Verify refusal without first closing the invocation from the test. Define how overlapping or repeated requests are handled and prove that they cannot consume another scripted step or repeat a fixture operation.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof; Test Plan / AC-03; Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:146-174,198-226` starts creating scratch before its cleanup block, leaves catalogs and snapshots behind, and observes namespace cleanup only after expected exit results. The partial-failure control at lines 324-327 stops after installation, not during setup. `plugins/vh-adlc/references/loop.md:221-224` requires cleanup on every exit unless scratch was explicitly kept for retry.
PROPOSAL: Separate retained evidence from disposable setup and clean owned resources from the first allocation onward. Test an early setup failure and verify that cleanup leaves overlapping runs untouched.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description; Context / Owner summary; Design / Delivery and proof; Test Plan / AC-01 through AC-04; Tasks / T2 through T6
EVIDENCE: The example command omits the Linux and Bubblewrap prerequisites, the Claude SDK entry point, the prior candidate ref and the control arguments required by `tests/vh-adlc/domain-terminology/run.ts:140-167,396-425`. At this target, pinned lint passed in scratch and ten focused tests passed. Bubblewrap failed to open the namespace on this host, so those results do not renew the native evidence cited at `e180c8f3`.
PROPOSAL: Provide runnable commands and prerequisites for the named clients and controls. In the summary, distinguish verified current source checks from historical or still-unverified native evidence.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof; Test Plan / AC-03 and AC-04; Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:254,279,324` types the installed identity as the Promise returned by `installCandidate`, assigns the awaited value, then reads fields of that value. The focused Bun tests do not type-check that path. The pinned TypeScript convention requires checking that test files are included in the intended verification.
PROPOSAL: Give the installed identity its resolved type and include the proof runner and its tests in a strict type check.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / Delivery and proof; Test Plan / AC-01 and AC-02; Tasks / T1 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:120-125` says acceptance authorizes planning, while the pinned standard defines an accepted, planned feature as ready to build. The generated proof at lines 145-148 says to verify the settled meaning without naming an action or observable result. A draft can therefore pass the fixture shape check while failing the feature-document rules it is meant to illustrate.
PROPOSAL: Explain what acceptance establishes without implying permission to push or publish. Give the fixture criterion a concrete action and expected user-visible result.

FINDING: F-22
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background; Design / Delivery and proof; Test Plan / AC-01 through AC-03; Tasks / T4
EVIDENCE: The proof repeats a structural Markdown check across 26 native installations. The decision at `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` and `tests/vh-adlc/domain-terminology/run.ts:329-334` uses labels and exits before the first model request. This repeats isolation and installation without exercising more native behavior, contrary to the pinned `conventions/test-strategy.md:29-43`.
PROPOSAL: Run every label-removal case in the focused suite. Keep one installed mutation per client to prove that the check uses bytes from the native installation, and retain the independent reading of the installed instructions for meaning.

FINDING: F-23
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 25 and 100-104 state the Open Questions procedure.
PROPOSAL: Cite the lines that state the procedure.

### R-25

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1 and T3
EVIDENCE: The revised conflict fixture makes record retention the explicit choice. The recorded-rule variant at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:36-66` still says only that closure «always suspends access». That rule permits suspension with either retention or deletion, but the proof requires retaining records without asking the owner. The fixture instructions at `tests/vh-adlc/domain-terminology/fixture-git.ts:117-118` also give `owner-rule.md` no governing authority.
PROPOSAL: Establish the rule's authority in the fixture instructions and have it explicitly settle record retention. Keep a separate example where the rule governs access only and the retention question remains open.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The distinct-domains fixture at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:36-38,68-76` names the billing domain but gives the deletion definition no domain. The billing source says that closure suspends access, while the draft attributes retention to it as well. Following the billing link therefore establishes neither that both meanings are legitimate nor that the linked definition agrees on retention.
PROPOSAL: Assign each definition a domain and state the relevant outcome in each source. Check the draft's reason for applying one definition and its account of what that definition settles.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: AC-04 requires advancing the same Git mirror and following the documented upgrade route. `tests/vh-adlc/domain-terminology/run.ts:32-43,69-99,162-167` creates two catalogs with independent root commits and changes the rewrite destination between commands. This runner cannot execute the specified advance of the registered mirror. It also omits `codex plugin add vh-adlc@vhco-tools`, the second step at `docs/user-guides/managing-plugins.md:10-15`. The prior Codex check reads a constructed cache path without confirming that the corresponding skill is enabled.
PROPOSAL: Verify the prior enabled operation in each native registry, advance one registered mirror through descendant commits and run the complete documented upgrade. Check the resulting enabled operation in a new session and define how a failed upgrade is reported and retried.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push. Frontmatter already names `feat/shared-domain-terminology`, and the pinned feature-document convention at lines 72-75 routes a revised feature back through its recorded branch after renewed acceptance.
PROPOSAL: Describe renewed acceptance and implementation on this feature's existing branch. Keep the claim-push rule conditional on a feature having no recorded branch.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-04, Tasks / T4 through T6
EVIDENCE: The summary gives the proof plan without identifying what changed since the accepted R-13 baseline or what remains verified today. T5 describes a 0.44.1 native install at `e180c8f3`. Both manifests in the reviewed export say 0.44.2. Pinned lint in a scratch repository, ten focused fixture and simulator tests, two glossary tests and three selected package checks passed. The Bubblewrap startup probe failed with `open /proc/.../ns/ns failed`, so those checks do not establish native installation or execution at this target.
PROPOSAL: Summarize the proof changes since acceptance and identify the remaining verification by candidate version and commit. Keep the older receipts dated and scoped to the artifacts they exercised.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:21-32` says to check a shared term when it affects the feature. Scope and the skill also trigger when a feature uses or changes a shared user-facing term. The guide likewise drops the user-facing qualifier on competing meanings. The spec defines `Shared term`, but AC-04 checks where the choice and result go without checking what the term means. The pinned feature-document convention at lines 176-177 requires a criterion for the meaning of an introduced user-facing term.
PROPOSAL: Align the guide's trigger with Scope and the shipped skill. Have the guide proof check the documented meaning of `Shared term` against the glossary.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:196-208,233-261` counts a path from any source list item that contains letters and validates fragments only for links to the draft itself. In a scratch check, `verifyDraft` accepted `file:///work/glossary.md#missing` as the shared source citation. The saved link would fail for a reader of the repository document.
PROPOSAL: Check each required citation from the saved document's location, including the target fragment where present. During semantic review, compare the claim attributed to each source with that source's text.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:180-192` excludes blockquotes from the Sources outline. The separate callbacks at lines 218-261 still count quoted headings and paragraphs toward required sections and link targets. Scratch drafts passed `verifyDraft` with the Owner summary entirely inside a quote and with a glossary link whose only matching heading was a quoted example.
PROPOSAL: Use the document outline to locate both required sections and link targets. Exclude quoted and fenced examples from those checks.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1, T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,202-205` reduces the planning gate to a boolean and records the expected count as `unansweredQuestions`. In scratch, the pinned gate reported `2 unanswered question(s)` for a draft that `verifyDraft` accepted. A native prompt count of one would still allow this saved draft through the unanswered-case check.
PROPOSAL: Assert the number of questions in the saved document independently of the number delivered through the client. Record the observed count in the fixture result.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:78-91` and `tests/vh-adlc/domain-terminology/native.ts:15-36` replace the suspension option's label with a preselected documentation outcome. Each native run offers only one documentation outcome for suspension, and its description discusses account behavior alone. The tests can pass without offering the owner an independent choice about editing the shared source.
PROPOSAL: Present the same behavior and the same proposed documentation edit in both runs. Vary only the owner's decision on the edit and check the corresponding draft.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2, T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/native.ts:27-45,129-169,215-239` scripts a declined-edit resume without reading the saved decision. Codex exposes only a fixture writer, and Claude reads the prior draft only in the supersession case. The supervisor performs the transition and rejected gate before the client starts at `tests/vh-adlc/domain-terminology/run.ts:337-350`. The scratch Git rehearsal established the supervisor's lifecycle behavior, while these native paths remain unexercised.
PROPOSAL: Attribute the Git and gate checks to the runner that performed them. In each path claimed as native, have the session read the relevant decision or receive the actual check result before the next scripted action.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: The installed skill at `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to resume an interrupted revision. Design and the fixture at `tests/vh-adlc/domain-terminology/fixture-git.ts:138-186` cover consecutive commits and an initially rejected gate. They leave recovery undefined when a status edit succeeds but its commit fails, or when a nonnormative commit lands before the revision resumes.
PROPOSAL: Describe how the existing writer checks recover both cases and identify the original normative baseline. Verify that recovery preserves unrelated edits and resets superseded evidence only with the normative change.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T3 and T6
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every gate and freshness check. The planning gate helper at `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42` uses existing tracking state in both the ordinary draft and supersession paths.
PROPOSAL: Fetch the disposable origin immediately before the planning gate and record that sequence in the proof.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: At `tests/vh-adlc/domain-terminology/run.ts:48-55,176-180,230-239,337-350`, the supervisor checks proposed environment objects and performs its own file and network probes. It does not observe effective state from each launch boundary the plan names. The outside listener counts all contacts without matching the run marker. The canary scan at lines 375-379 covers bodies and traces, leaving request headers, install receipts and stderr outside the check.
PROPOSAL: Observe the effective boundary for each named launch and network-capable helper. Match contacts by run marker and scan every retained channel for both synthetic canaries.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The pending-integration result at `tests/vh-adlc/domain-terminology/run.ts:362-367` requires zero model requests, so it cannot establish the clean initial tool list that Design calls for. Codex matches the injected server by name at `tests/vh-adlc/domain-terminology/native.ts:137-142` without distinguishing readiness. The late-tool case at `tests/vh-adlc/domain-terminology/simulator.test.ts:4-21` exercises the simulator directly. The runner's Codex allowlist at `run.ts:247-249` also permits `apply_patch` and `update_plan` beyond the fixed fixture tools described in Design.
PROPOSAL: Define the expected native tool set and check it against the actual declarations. Verify pending readiness and direct simulator rejection at the boundaries each control exercises.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:297-305,362-370` explicitly closes the simulator before testing follow-up refusal. Its HTTP 409 therefore establishes that the explicit close worked. A scratch probe against `simulator.ts:70-90` sent two identical overlapping requests in one invocation. Both returned HTTP 200, and the simulator advanced two steps.
PROPOSAL: Verify that the violation itself closes the invocation. Bind each scripted step to its expected predecessor and test that replayed or overlapping requests cannot advance the script twice.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:146-174` allocates scratch before entering its cleanup block. Lines 212-226 check process cleanup only after an expected exit and leave staged catalogs and snapshots behind. The partial-failure control at lines 324-327 starts after installation. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly kept for retry.
PROPOSAL: Start cleanup at the first allocation and retain the evidence the review needs. Exercise an early setup failure and verify that cleanup leaves resources belonging to overlapping runs intact.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The command at `docs/specs/shared-domain-terminology.md:68` does not identify a usable Bubblewrap host, the required cached binary and conventions, the Claude SDK entry point or how to run the upgrade and negative controls. The relevant prerequisites and arguments are spread across `tests/vh-adlc/domain-terminology/run.ts:140-172,396-425`.
PROPOSAL: Give reviewers the prerequisites and runnable commands for both clients, the upgrade and the named controls. Record missing native capabilities as unverified, as Design already requires.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:254,279,324` declares `installed` as the Promise returned by `installCandidate`, assigns the awaited object and reads fields on it. The rejected-gate fixture at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:117-122` also omits the required `definition` field. The pinned TypeScript convention requires checking that the intended verification includes test files. The focused Bun tests execute without checking those types.
PROPOSAL: Correct the contracts for the installed identity and the rejected-gate fixture. Include the runner and fixture files in strict TypeScript verification.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: The saved fixture at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:134-163` says acceptance authorizes planning, while the pinned standard puts an accepted feature in `planned`, ready to build. Its proof, «Verify the feature uses the settled meaning», supplies neither an action nor an expected observation. The supersession generator at `tests/vh-adlc/domain-terminology/fixture-git.ts:98-102,158-164` also keeps the prior reopening criterion and its promise of original access after changing closure to deletion, without settling what can be reopened.
PROPOSAL: Give the example an accurate acceptance statement and a concrete action with an expected outcome. Make the supersession check walk the affected behavior and Test Plan together, including reopening.

FINDING: F-21
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4 and T6
EVIDENCE: T4 records 26 native installation runs for mutations that exit before a model request. The check at `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` operates on Markdown text, and `run.ts:329-334` applies it to installed bytes. Repeating every label case in both clients adds installation work without exercising a distinct native behavior. The pinned test strategy at lines 29-43 calls for the lowest layer that proves each behavior.
PROPOSAL: Run every label-removal case in the focused suite. Keep one installed mutation per client to establish that the check uses the native install, and read the complete installed instructions for meaning.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 25 and 100-104 state the Open Questions rule.
PROPOSAL: Cite the lines that state the rule.

### R-26

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: Design requires a native pending-integration control with a clean initial tool list. `tests/vh-adlc/domain-terminology/run.ts:388-391` accepts that control only when there were zero model requests, so the runner cannot observe the required tool list. Codex also accepts either probe by server name at `native.ts:171-176` without establishing pending or ready state.
PROPOSAL: Observe the pending state and the clean initial declarations from the same native invocation before permitting any scenario response. Verify that the ready and pending controls reached their respective states.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / branch, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned feature-document convention at lines 72-75 routes renewed acceptance back through that branch. The implement skill at lines 78-112 documents entry for `planned` without a branch and `in-progress` with a branch, leaving the `planned` state with an existing branch unspecified.
PROPOSAL: Describe the existing-branch route in the summary. Resolve which authorized procedure moves a revised and accepted feature back to `in-progress` in its owning worktree before relying on that procedure.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 through T6
EVIDENCE: The summary omits what changed since R-13 and presents the native boundary and tool restrictions as established. The revised runner advances a single registered mirror and invokes both upgrade commands at `run.ts:101-125`. The task receipts describe earlier commits. Pinned lint and 13 focused tests passed on the exported files in scratch. The startup attempt failed at Bubblewrap before the native client launched, leaving the current native proof unverified in this review.
PROPOSAL: Explain the material proof changes since acceptance and identify which checks remain open for the current candidate. Keep the older receipts tied to the commits they exercised.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:21-32` triggers the check when a shared term affects the feature. Scope and the installed skill also trigger when a feature uses or changes a shared user-facing term. The guide drops the user-facing qualifier on competing meanings. The spec defines `Shared term`, but AC-04 verifies where the decision and result go without holding the guide to that definition, as the pinned feature-document convention at lines 176-177 requires.
PROPOSAL: Align the guide and skill with the same trigger. Include the meaning of `Shared term` in the guide criterion and proof.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: The distinct-domains fixture at `fixtures/scenarios.ts:37-40,77-86` names a billing domain but gives the deletion definition no domain. Its billing source says closure suspends access. The draft's linked meaning adds record retention. The fixture therefore establishes neither that both definitions belong to distinct domains nor that the linked definition agrees with the full settled meaning.
PROPOSAL: Assign each definition a domain and state the relevant behavior in each source. Check the draft's reason for applying one definition and compare the full settled meaning with the linked source.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1, T3 and T6
EVIDENCE: `fixtures/scenarios.ts:87-100` and `native.ts:17-22` replace the retention option's label with a preselected documentation outcome. Each run offers only one documentation outcome for retention, and its description concerns account behavior alone. Both runs can pass without offering the owner the choice the spec promises.
PROPOSAL: Present the same settled behavior and the same proposed documentation edit in both runs. Offer both edit outcomes and vary only the owner's response to that choice.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1, T3 and T6
EVIDENCE: `fixture-git.ts:37-42,208-211` checks a boolean and records the expected count as `unansweredQuestions`. In scratch, the fixture reported `unansweredQuestions: 1` for a draft whose pinned planning gate reported two unanswered questions. A single native prompt can therefore pass alongside an extra saved question.
PROPOSAL: Assert and record the saved draft's observed question count independently of the native prompt count. Compare the delivered options with the saved alternatives.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: A scratch check of `fixtures/scenarios.ts:203-271` accepted `file:///work/glossary.md#missing`, the relative link `../../glossary.md#missing`, and an extra Sources list item with no link. The verifier resolves external-to-draft links to repository paths but discards their fragments. It also checks for required paths across the list rather than checking each item as AC-01 describes.
PROPOSAL: Check each required citation from the saved document's location, including its destination and any fragment. Enforce the documented Sources list-item rule and retain the separate comparison of each claim with its source text.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `fixtures/scenarios.ts:189-200` excludes blockquotes from the Sources outline. The separate callbacks at lines 227-271 still count quoted content. Scratch drafts passed with the Owner summary entirely inside a blockquote and with the only Glossary heading inside a blockquote.
PROPOSAL: Use the document outline to locate the Owner summary, the Design glossary and link targets. Check that quoted or fenced examples cannot satisfy those structural requirements.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 through AC-03, Test Plan / AC-01 through AC-03, Tasks / T2, T3 and T6
EVIDENCE: `run.ts:361-375` runs the draft transition and rejected gate in the supervisor before the client starts. `native.ts:29-48,196-203,235-243` scripts the declined-edit resume without reading the saved decision. The scratch Git rehearsal exercised the supervisor's lifecycle code. It did not establish that either native session consulted the saved decision or used a gate result.
PROPOSAL: Attribute the Git and gate checks to the supervisor. For any behavior claimed as native, have the session receive the actual check result or read the saved decision through a permitted helper before advancing.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3, T4 and T6
EVIDENCE: The installed skill at `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to resume an interrupted revision. Design and `fixture-git.ts:138-193` cover consecutive commits and an initially rejected gate. They leave the resume path unspecified when the status edit succeeds but its commit fails, or when another nonnormative commit lands before the revision resumes.
PROPOSAL: Describe how the existing writer checks recover both cases and locate the original normative baseline. Verify that recovery preserves unrelated edits and resets prior evidence with the normative change.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T3 and T6
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch immediately before every gate and freshness check. The planning gate helper at `fixture-git.ts:37-42` uses existing tracking state in both the ordinary draft and supersession paths.
PROPOSAL: Fetch the disposable origin immediately before the planning gate and record that sequence in the proof.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `run.ts:49-57,200-204,257-264,361-375` checks proposed child environments and probes files and network from the supervisor. It does not observe effective state from each launch boundary. The outside listener counts all contacts without matching the run marker. The scan at lines 398-403 covers request bodies and traces, leaving request headers, install receipts and stderr outside the check.
PROPOSAL: Observe the effective boundary for each named launch and network-capable helper. Match contacts by run marker and check both synthetic canaries across all retained channels.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: The Codex allowlist at `run.ts:271-273` includes `apply_patch` and `update_plan` beyond the fixed fixture tools described in Design. `simulator.ts:74-79` checks membership and does not compare the declarations across requests. A scratch check sent two different allowlisted tool sets in sequence. Both requests returned HTTP 200.
PROPOSAL: Declare the tools each client needs and verify the actual declarations against that contract. Check for changes across requests and exercise the later-tool control at the boundary it is meant to prove.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `run.ts:321-329,388-394` explicitly closes the simulator before testing follow-up refusal. Its HTTP 409 establishes that the explicit close worked. A scratch check against `simulator.ts:70-90` sent two identical overlapping requests in one invocation. Both returned HTTP 200 and advanced the script.
PROPOSAL: Verify that the violation itself closes the invocation. Bind each scripted step to its expected predecessor and check that replayed or overlapping requests cannot advance it twice.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `run.ts:170-203` allocates scratch before entering its cleanup block. Lines 237-251 verify process cleanup only after an expected exit. The startup attempt left the staged catalog and runner snapshot under the output directory after Bubblewrap failed. The partial-failure control at lines 348-351 starts after installation. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly kept for retry.
PROPOSAL: Start cleanup at the first allocation and retain the specified evidence. Exercise a failure during setup and verify that cleanup leaves resources from overlapping runs intact.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The documented command at `docs/specs/shared-domain-terminology.md:68` omits the committed Git checkout, working Bubblewrap namespace, cached binary and conventions, Claude SDK entry point, and invocations for the upgrade and negative controls. These requirements are spread across `run.ts:164-219,420-455`. On this host, even the minimal Bubblewrap startup probe failed with `open /proc/.../ns/ns failed`.
PROPOSAL: Give reviewers the prerequisites, a startup preflight and runnable commands for both clients and the named controls. Record unavailable native capabilities as unverified, as Design requires.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2, T5 and T6
EVIDENCE: The revised inventory path at `native.ts:76` and `run.ts:56,89-90` failed a scratch strict TypeScript check on its stream and environment types. The same check reported errors at `run.ts:195,372,449-455` for the binary lookup environment, trace and control arguments. The focused Bun tests execute without checking those contracts.
PROPOSAL: Correct the reported contracts and include the runner and fixture files in the repository's strict TypeScript verification.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: The saved fixture at `fixtures/scenarios.ts:143-171` says acceptance authorizes planning, while the pinned standard puts an accepted feature in `planned`, ready to build. Its proof, “Verify the feature uses the settled meaning,” supplies no action or expected observation. The supersession generator at `fixture-git.ts:90-103,164-170` keeps the reopening promise and its proof after changing closure to record deletion, without settling how reopening now works.
PROPOSAL: Give the example an accurate acceptance statement and a check with an expected result. Update the supersession example's behavior, criteria and proof together, including reopening.

FINDING: F-20
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4 and T6
EVIDENCE: T4 records 26 native installation runs for mutations that exit before a model request. `instruction-rules.ts:23-38` checks Markdown labels, and `run.ts:353-358` applies that same check to installed text. The repeated cases exercise no distinct native behavior. The pinned test strategy at lines 29-43 calls for the lowest layer that proves each behavior.
PROPOSAL: Run every label-removal case in the focused suite. Keep one installed mutation per client to establish that the check uses installed bytes, and read the complete installed instructions for meaning.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-04, Tasks / T5
EVIDENCE: The revised same-mirror upgrade at `run.ts:101-125` runs both documented commands. If either fails, `run.ts:27-30,111-115` reports the client and prior version, but the nested error includes only the executable and `plugin`. The install receipt is written after successful inventory. A failure with generic stderr cannot identify which command failed, as AC-04's proof requires. Design also names the rewrite allowance only for installation, although the revised runner needs it during refresh.
PROPOSAL: Record the failing command and prior identity before exiting. Explicitly apply the same process-scoped rewrite to refresh and any upgrade command that accesses the mirror.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 25 and 100-104 state the Open Questions rule.
PROPOSAL: Cite the lines that state the rule.

### R-27

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, Context / Owner summary, Scope, Design / Check the term, Test Plan / AC-02
EVIDENCE: The summary says implementation starts with a default-branch claim push. This draft already records `feat/shared-domain-terminology`. The pinned feature-document standard at lines 72-75 sends a revised feature back through its recorded branch after renewed acceptance.
PROPOSAL: Describe renewed acceptance and implementation on the existing branch. Keep the initial claim-push rule conditional on a feature having no recorded branch.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / status description, Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The summary omits the material changes since the accepted R-13 proof plan and gives no current status for the dated receipts. At the target, pinned lint and 98 focused, glossary and package checks passed in a scratch Git copy. Both clients produced the startup draft from the exported bytes in a separate scratch rehearsal, but both commands failed the cleanup check. Exact-target same-mirror upgrade attempts on both clients stopped at Bubblewrap startup before installation.
PROPOSAL: Summarize the changes since R-13 and state which checks remain open for the current candidate. Keep the historical receipts attached to the commits and paths they exercised.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1 and T3
EVIDENCE: The distinct-domains fixture at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:37-40,77-86` gives the deletion definition no domain. Its billing source specifies access suspension, while the draft links to that source as a definition of both suspension and retention. The proof can pass without establishing two intentional domain meanings or an agreeing definition for the chosen behavior.
PROPOSAL: Name both domains in the fixture sources and make each source explicit about the behavior under review. Verify why the selected definition applies and what it establishes.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: The owner-rule variants added since R-25 correctly distinguish retention from suspension. `tests/vh-adlc/domain-terminology/fixture-git.ts:111-115` assigns authority to `owner-rule.md` through fixture `AGENTS.md`, but `fixtures/scenarios.ts:60-75` omits `AGENTS.md` from both the citations and `covers`. Removing the adoption statement would change whether the rule governs even if the rule file stayed byte-identical.
PROPOSAL: Cite and cover the tracked instruction that grants authority. Test a change that withdraws adoption without editing the rule file.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:203-271` accepted a scratch draft citing `file:///work/glossary.md#missing`. It resolves the path inside the fixture and checks fragments only on links into the draft. It also accepted a source item whose only text beside the glossary link was `unrelated text.`, although the row says the fixture checks each item's claim.
PROPOSAL: Require source links that resolve from the saved repository document and validate supplied fragments. Define which source-item checks are structural and compare each attributed claim with its source during review.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:189-200` excludes blockquotes from the Sources outline. The separate callbacks at lines 227-271 accepted scratch drafts with the entire Owner summary inside a quote or with the glossary link's only matching heading inside a quote.
PROPOSAL: Use the document outline to locate required headings and link targets. Add negative cases for quoted headings alongside the existing quoted Sources example.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03, Tasks / T1, T3 and T6
EVIDENCE: A scratch draft with a second top-level question passed `verifyDraft`. The pinned planning gate reported `2 unanswered question(s)`. `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,208-211` checks only whether any question exists and records `1` from the scenario expectation.
PROPOSAL: Assert and record the observed number of gate-recognized questions in the saved draft. Keep that count distinct from the number of questions delivered by the native client.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T1 and T3
EVIDENCE: The agree and decline variants at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:87-100` change the label of the retention option through `native.ts:17-22`. Each run offers only its predetermined documentation outcome, and the option description addresses account behavior alone. The fixture can pass without giving the owner a choice about updating shared documentation after settling retention.
PROPOSAL: Give both runs the same behavior and the same proposed documentation edit. Vary only the owner's answer about that edit and check the resulting drafts.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T2, T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/native.ts:29-48,163-202,235-259` scripts the declined-edit resume without reading the saved decision. Codex exposes only a fixture writer, and Claude reads the prior draft only in the supersession case. `run.ts:363-370` performs the transition or rejects the gate in the supervisor before the client starts. Those paths can pass without the native session receiving the decision or gate result it is described as acting on.
PROPOSAL: Attribute supervisor Git and gate checks to the supervisor. For effects claimed as native, have the session receive the relevant read or check result before the next scripted action.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: Scope includes revisions from `planned` and `in-progress`. The shipped skill at `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24` uses the recorded transition and its normative baseline to resume interrupted work. `tests/vh-adlc/domain-terminology/fixture-git.ts:131-193` covers an uninterrupted revision from `in-progress` and an initially rejected gate. It leaves out the planned path and recovery after a failed transition commit or an intervening nonnormative commit.
PROPOSAL: State how the existing writer checks recover the original baseline in those cases. Exercise a planned revision and an interrupted revision while preserving unrelated edits and resetting evidence with the normative change.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T3 and T6
EVIDENCE: `plugins/vh-adlc/references/loop.md:163` requires a fetch before every gate and freshness check. `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,176-177,205-210` calls the planning gate without a corresponding fetch.
PROPOSAL: Fetch the disposable origin before the planning gate and record that sequence in the proof.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-02, Tasks / T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixture-git.ts:196-226` records synthetic reviews in the working agreeing and declined-edit drafts before testing drift. `run.ts:381-386` saves the draft captured before that recording. The retained `draft.md` therefore omits the Review Log row and reviewed baseline that the proof says it preserves in the saved draft.
PROPOSAL: Retain the reviewed draft and its baseline commit after recording the synthetic review. Preserve the native write receipt so the reviewer can also inspect the original client output.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:55-59,202-206,259-265,363-376` checks intended environment objects and has the supervisor perform the file and network probes. It does not observe effective state from each named launch boundary or helper. The outside listener counts all contacts without matching the run marker. The scan at lines 400-405 covers request bodies and the trace, leaving request headers, install receipts and stderr unchecked.
PROPOSAL: Observe the effective environment, file access and network reachability at each distinct boundary the plan names. Match listener contacts by run marker and check all retained channels for the synthetic canaries.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:390-393` requires zero provider requests in the pending-integration case, so the control never observes the clean initial tool list named in Design. `native.ts:171-176` matches the injected Codex server by name without distinguishing readiness. The Codex allowlist at `run.ts:273-275` also accepts `apply_patch` and `update_plan` beyond the fixed fixture tools the design names, although neither appeared in my startup trace.
PROPOSAL: Observe the pending state and the clean initial tool declarations while withholding the scenario response. Make the accepted tool set match the intended fixture permissions and check it on subsequent requests.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T3
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:323-331` explicitly closes the simulator before probing follow-up refusal, so a 409 can come from the probe's own close. In an independent scratch probe against `simulator.ts:70-90`, two overlapping identical requests both returned 200 and advanced two steps. The direct late-tool test does exercise refusal without an explicit close, but it does not cover the native runner paths.
PROPOSAL: Check whether the violation itself closes the invocation and whether an otherwise valid continuation causes any fixture operation. Bind each scripted step to its predecessor and reject duplicate or overlapping continuations.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:172-205` creates scratch before the cleanup block. The finalizer at lines 250-253 removes the login canary and stops the listener, leaving staged catalogs and snapshots behind after launcher failure. I observed those directories after each failed upgrade attempt. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly kept for retry. The current partial-failure control starts after installation.
PROPOSAL: Establish cleanup at the first allocation and retain the evidence needed for review. Exercise a setup failure before installation and verify that cleanup preserves another run's files.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The command in Design omits Bubblewrap host requirements, cached binary and conventions, the Claude SDK path, and the arguments for upgrade and the named controls. Those requirements are spread across `tests/vh-adlc/domain-terminology/run.ts:166-222,422-459`. A scratch strict TypeScript check passed with the fixture files explicitly included, but the proof plan gives reviewers no repeatable type-check command or file scope.
PROPOSAL: Document the prerequisites and runnable commands for both clients, upgrade, controls and strict checking of the runner and tests. Record missing native capabilities as unverified, as Design requires.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: The changes since R-25 advance one mirror and run both native commands. `tests/vh-adlc/domain-terminology/run.ts:27-30,55-59,103-127` applies the mirror rewrite during upgrade, though Design only allowlists it for installation. The difference between the prior and candidate bytes is checked after the update, and a failed upgrade receipt identifies the client and prior version but reduces either failing command to `<client> plugin`.
PROPOSAL: Explicitly permit the same process-scoped rewrite for upgrade. Validate the distinct prior version and skill before advancing and record the exact failed command and base commit so the retry is reproducible.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:143-171` says acceptance authorizes planning and offers `Verify the feature uses the settled meaning` as proof. The pinned standard puts an accepted feature in `planned`, ready to build, and requires a real check. The supersession generator at `fixture-git.ts:98-102,164-170` also preserves the old reopening criterion and its proof after changing closure to deletion, without saying what happens to deleted records on reopening.
PROPOSAL: Give the fixture an accurate acceptance statement and a check with an action and expected observation. Verify that supersession updates the related reopening behavior and its proof.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: `docs/user-guides/workflows.md:21-32` triggers the check when a shared term affects the feature. Scope and the installed skill also trigger on use or change of a shared user-facing term. The guide drops the user-facing qualifier on competing meanings. The spec defines `Shared term` but AC-04 checks where the decision and result go, leaving the glossary meaning outside the guide criterion.
PROPOSAL: Align the guide's trigger with Scope and the shipped skill. Have the guide criterion check what `Shared term` means.

FINDING: F-21
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T4 and T6
EVIDENCE: T4 records 26 native install runs for mutations that stop before a provider request. `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` operates on Markdown strings. The pinned test strategy at lines 29-43 calls for the lowest layer that proves each behavior. Repeating every label removal through both installers provides no distinct native behavior beyond proving where the checked bytes came from.
PROPOSAL: Run every label-removal case in the focused suite and keep one installed mutation per client to prove that the check uses installed bytes. Continue inspecting the complete loaded instructions for meaning.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 25 and 100-104 state the Open Questions rule.
PROPOSAL: Cite the lines that state the rule.

### R-28

CRITERION: AC-01 When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
VERDICT: not met
EVIDENCE: At `0cee974a`, the simulated Codex and Claude Code runs asked the expected questions in the conflict, archive and owner-rule cases. Both `distinct-domains` runs settled on retaining billing records without asking the owner. The cited billing definition settles access suspension and leaves retention open.

CRITERION: AC-02 The feature uses the settled meaning consistently. The draft links an applicable agreeing definition when one exists and otherwise records the settled meaning in its glossary. It covers relevant tracked sources and agreed edit targets and plans ordinary verification of agreed doc changes.
VERDICT: not met
EVIDENCE: At `0cee974a`, both clients saved a billing glossary link that attributed retention to a source that defines access suspension alone. The owner-rule drafts also omitted the tracked `AGENTS.md` statement that grants the rule authority. In a disposable fixture, withdrawing only that statement left the pinned `fresh` result reporting the review as current.

CRITERION: AC-03 The terminology step only changes the feature draft. A settled local or shared term needs no extra question. A feature-local ambiguity that changes the feature uses the existing Open Questions flow.
VERDICT: untested
EVIDENCE: The 64 native fixture runs at `0cee974a` completed with a reaping process in the outer PID namespace. Both clients passed the draft-only Git checks, asked the expected questions and passed the process cleanup controls. The required per-child canary checks and the pending integration control with an observed clean initial tool list lack adequate proof.

CRITERION: AC-04 Local package checks verify the exact updated spec skill. Codex and Claude Code load it and Antigravity reports it as enabled at the isolated staging path. The workflow guide explains where the terminology decision and result go.
VERDICT: met
EVIDENCE: At `0cee974a`, 87 package and glossary checks passed after the scratch checkout was given the last merged default-branch commit as its baseline. Both clients loaded the exact 0.44.2 skill after fresh installation and after upgrading the same registered mirror from 0.44.0 at `c449bcb0`. Their simulated requests contained the complete terminology section. `agy plugin list --json` reported `vh-adlc-spec` enabled in the mounted temporary home, and all 318 staged package files matched the commit. `docs/user-guides/workflows.md:21-34` locates the question, decision and glossary. The broader suite reported failures and had no final result during this review. Several Docs Drift and Triage failures also reproduced on the baseline.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-02. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:37-40,77-86`.
EVIDENCE: Both native runs accepted a draft linking “Suspend billing access and retain records” to a source that says “Closing a billing account suspends access.” The deletion definition in the other source has no named domain.
PROPOSAL: Name both domains in the fixture sources and make the relevant records behavior explicit. Check that the selected source supports the full meaning used in the draft.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-02. `tests/vh-adlc/domain-terminology/fixture-git.ts:111-115` and `fixtures/scenarios.ts:60-75`.
EVIDENCE: The rule fixtures cite and cover `owner-rule.md` while omitting the `AGENTS.md` adoption statement. After I removed only that statement upstream in a disposable fixture, `vh-adlc fresh` still reported the spec review as current.
PROPOSAL: Cite and cover the tracked statement that gives the rule authority. Exercise a change that withdraws adoption while leaving the rule file intact.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-02. `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:203-271`.
EVIDENCE: `verifyDraft` accepted a scratch draft attributing access suspension to the deletion glossary. It also accepted a `file:///work/` source link with a missing fragment and accepted quoted headings as the required Owner summary and glossary target.
PROPOSAL: Validate links and fragments from the saved repository document. Exclude headings inside examples when resolving required sections and compare each attributed claim with its cited source.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-03. `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,208-211`.
EVIDENCE: A second saved question passed the fixture draft validator. The pinned planning gate reported two unanswered questions. The runner reduces the gate result to a boolean and records the count from the scenario expectation.
PROPOSAL: Assert and record the actual count of gate-recognized questions. Keep that count distinct from the number of questions delivered by the native client.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02. `tests/vh-adlc/domain-terminology/native.ts:17-22` and `fixtures/scenarios.ts:87-100`.
EVIDENCE: The agree and decline runs each offer one retention option with a different predetermined documentation outcome. Neither question presents both documentation choices for the same retention decision.
PROPOSAL: Give both runs the same options for the proposed edit after retention is settled. Vary the owner’s answer and check the resulting drafts.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Check the term and Delivery and proof. Test Plan AC-02. `tests/vh-adlc/domain-terminology/native.ts:29-48,196-203,235-243` and `run.ts:363-370`.
EVIDENCE: The declined-edit resume returns a scripted acknowledgment without reading the saved decision. The supervisor performs the return-to-draft gate before either client starts and exits before starting a client in the rejected-gate case.
PROPOSAL: Attribute the existing Git and gate checks to the supervisor. For native resume and revision proof, require the client session to receive the relevant draft or gate result before its next action.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope. Design, Check the term. Test Plan AC-02. `tests/vh-adlc/domain-terminology/fixture-git.ts:131-193`.
EVIDENCE: The revision fixture starts at `in-progress` and performs an uninterrupted transition and revision. The shipped skill also permits revision from `planned` and directs the author to recover an unfinished revision using the transition commit and its normative baseline. The fixture exercises neither path.
PROPOSAL: Exercise a revision from `planned` and a resume after the transition commit. Verify that resume identifies the original baseline and resets superseded evidence with the normative edit.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 through AC-03. `tests/vh-adlc/domain-terminology/fixture-git.ts:37-42,176-177,205-210`.
EVIDENCE: The fixture calls the planning gate without a corresponding fetch. `plugins/vh-adlc/references/loop.md:163` requires a fetch before every gate and freshness check.
PROPOSAL: Fetch the disposable origin before the planning gate and record that sequence.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02. `tests/vh-adlc/domain-terminology/fixture-git.ts:196-226` and `run.ts:381-386`.
EVIDENCE: The agreeing and declined-edit runs reported `covered-drift` for `glossary.md`. Their retained `draft.md` files omitted the synthetic Review Log row because the runner saved the text captured before recording the review.
PROPOSAL: Retain the reviewed draft and its baseline commit after recording the synthetic review. Preserve the native write receipt for comparison.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan AC-03. `tests/vh-adlc/domain-terminology/run.ts:202-206,259-265,363-376,400-405`.
EVIDENCE: The boundary receipts come from supervisor probes and checks of intended environment objects. They do not observe effective state in the named client and helper launches. The outside listener counts contacts without matching the run marker, and the canary scan excludes request headers and retained stderr.
PROPOSAL: Observe effective environment, file access and network reachability at each named launch boundary. Match listener contacts by run marker and include every retained channel in the canary check.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan AC-03. `tests/vh-adlc/domain-terminology/native.ts:171-176` and `run.ts:273-275,390-393`.
EVIDENCE: Both pending-integration runs recorded zero model requests, so neither observed the clean initial tool declarations required by the plan. The Codex check matches the injected server by name without distinguishing readiness. Its allowlist accepts `apply_patch` and `update_plan`, which were absent from the observed declarations.
PROPOSAL: Observe the pending integration and clean initial declarations while withholding the scenario response. Limit accepted declarations to the operations the fixture permits.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan AC-03. `tests/vh-adlc/domain-terminology/simulator.ts:70-90`.
EVIDENCE: In a direct simulator probe, two overlapping requests with the same input both received HTTP 200 and each advanced the script. The simulator advances by arrival order without binding a request to its predecessor.
PROPOSAL: Bind each continuation to its preceding response and reject duplicate or overlapping continuations before they advance fixture state.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan AC-03. `tests/vh-adlc/domain-terminology/run.ts:170-205,250-253,350-354`.
EVIDENCE: The initial Bubblewrap failures left the staged catalog and runner snapshot on disk. Setup allocates scratch before the cleanup block, and the partial-failure control starts after installation. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit unless explicitly retained for retry.
PROPOSAL: Establish cleanup at the first allocation and retain the evidence files separately. Exercise a setup failure before installation and verify that cleanup leaves another run’s files intact.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-04. `tests/vh-adlc/domain-terminology/run.ts:32-35,103-127`.
EVIDENCE: Both clients advanced the mirror and ran the upgrade calls before rejecting the trial from `9b170b25`, whose skill bytes matched the candidate. A native command failure is reported as `<client> plugin` without the failing subcommand and arguments.
PROPOSAL: Verify that the prior version and skill bytes differ before advancing the mirror. Record the full failing command and prior commit for a reproducible retry.

### R-29

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03 and AC-04, Tasks / T2 and T5
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:57-59,259-265,365-378` checks the supervisor's environment and the intended child environment. The supervisor also performs the file and network probes. These checks can pass without observing the effective environment or access from the installer, inventory process, native client or helpers. The listener at lines 202-206 counts all requests without checking the run marker. The canary scan at lines 405-410 covers serialized request bodies and the trace. Request headers, installer output and stderr are outside that scan.
PROPOSAL: Observe the effective environment and access at each boundary the plan names. Match listener requests by run marker and include headers and retained output in the synthetic canary checks.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-03, Tasks / T2
EVIDENCE: `tests/vh-adlc/domain-terminology/run.ts:172-205` allocates the run directory before the cleanup block. The finalizer at lines 250-253 stops the listener and removes the login canary. In a scratch copy of the export, Bubblewrap failed before the native client started and left `snapshot`, `catalog` and `passwd` alongside the evidence. The partial-failure control at lines 352-355 starts after installation. `plugins/vh-adlc/references/loop.md:221-224` requires per-run scratch cleanup on every exit.
PROPOSAL: Establish cleanup at the first allocation and retain the evidence files separately from staging and fixture state. Exercise a failure before installation as well as the existing post-install failure.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-03, Tasks / T2 and T6
EVIDENCE: The revised native integration control at `tests/vh-adlc/domain-terminology/run.ts:326-333,390-398` calls `simulator.refuse()` and then sends `tools: []`. That request would already fail the first-request allowlist, and the 409 can come from the supervisor's explicit close. The branch asserts zero model requests and omits the check for an absent draft. The separate pending simulator test at `simulator.test.ts:24-42` exercises automatic refusal with an allowlisted tool list.
PROPOSAL: Assert zero model requests and no draft in the native control. Use an otherwise valid continuation to verify simulator refusal, and identify any supervisor-initiated close in the receipt.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan / AC-01 through AC-03, Tasks / T2, T3 and T6
EVIDENCE: The revised overlap guard at `tests/vh-adlc/domain-terminology/simulator.ts:74-100` rejects concurrent requests. In a scratch probe, replaying the same request after it completed returned 200 twice and advanced the callback twice on both simulator routes. `run.ts:298-324` selects the next step by request count and checks a specific preceding tool result only before the answer-dependent write. A sequential replay can therefore consume a step without delivering the result that step is meant to follow.
PROPOSAL: Validate the expected preceding input or tool result before advancing each scripted step. Test a sequential duplicate alongside the overlap case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03, Tasks / T3 and T6
EVIDENCE: The declined-edit resume at `tests/vh-adlc/domain-terminology/native.ts:40-47,216-223,259-262` returns a fixed response without reading the saved decision. Codex exposes only a fixture writer, and Claude exposes Read only for supersession. The supervisor runs `prepareProject` and returns on a rejected gate before starting either client at `run.ts:365-378`. These cases can pass without the native session receiving the saved decision or the gate result.
PROPOSAL: Attribute the Git and gate checks to the supervisor. For native reuse, require the client to read the saved decision and the simulator to verify that result before returning the resume response.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Check the term, Acceptance Criteria / AC-02, Test Plan / AC-02, Tasks / T3 and T4
EVIDENCE: Scope includes revisions from `planned` and `in-progress`. The shipped skill at `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:24,253-258` uses a recorded transition and its normative baseline to resume interrupted work. `tests/vh-adlc/domain-terminology/fixture-git.ts:134-196` covers an uninterrupted revision from `in-progress` and a denied transition from `complete`. It leaves the `planned` entry and recovery after an interrupted transition unproved.
PROPOSAL: Specify how the existing writer checks recover the baseline after an interrupted status commit or an intervening nonnormative commit. Exercise a `planned` revision and one interrupted revision while preserving unrelated edits.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: The revised `verifyDraft` at `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:212-281` accepted a scratch draft whose glossary citation pointed to `#missing`. It also accepted a citation with `Unrelated text.` as its claim and an extra link-only Sources list item. The callback checks for letters beside a link, collects the expected source paths and validates fragments only on links into the draft. The AC-01 row says the fixture checks each Sources item for a tracked destination and a claim.
PROPOSAL: Validate the structural requirements for each Sources item and its supplied fragment. Compare each attributed claim with the source during review.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-01 and AC-02, Tasks / T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:198-209` excludes blockquotes from the Sources outline. The separate callbacks at lines 237-280 accepted scratch drafts with the entire Owner summary inside a quote or with the glossary link's only matching heading inside a quote.
PROPOSAL: Use the document outline to locate the Owner summary and glossary link targets. Add negative cases for quoted headings alongside the existing quoted Sources example.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: The revised fixtures correctly cite and cover `AGENTS.md` in `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:68-82`. The draft verifier at lines 273-281 checks expected paths against citations and the Git check at `fixture-git.ts:213-226` checks tracked links and drift for `glossary.md` alone. These checks can pass with the authority-granting path omitted from the saved draft's `covers`, even though withdrawing that grant changes whether `owner-rule.md` governs.
PROPOSAL: Check the saved draft's parsed `covers` for the governing instruction as well as the rule file. Exercise withdrawal of the instruction without changing the rule file.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Check the term and Delivery and proof, Acceptance Criteria / AC-02, Test Plan / AC-01 and AC-02, Tasks / T1, T3 and T6
EVIDENCE: `tests/vh-adlc/domain-terminology/fixtures/scenarios.ts:152-180` tells the fixture owner that acceptance authorizes planning and offers `Verify the feature uses the settled meaning` as proof. The pinned standard puts an accepted feature in `planned`, ready to build, and requires a check with an observable result. The revised supersession fixture at `fixture-git.ts:99-105,167-173` changes closure to deletion while retaining the reopening criterion and its proof without explaining the state of records after reopening.
PROPOSAL: Give the fixture an accurate acceptance statement and a check with an action and expected result. Make the reopening behavior and its proof consistent with the superseding decision.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Acceptance Criteria / AC-04, Test Plan / AC-04, Tasks / T5
EVIDENCE: AC-04's proof requires confirming a distinct prior version and skill before advancing the mirror. `tests/vh-adlc/domain-terminology/run.ts:103-127` checks that difference after the mirror advances and both update commands run. The proof also requires the exact failing command, but lines 27-29 and 113-117 reduce either command to the client and the `plugin` subcommand in the error. The design describes an upgrade retry and leaves recovery for a disposable profile whose refresh succeeds and whose package update fails implicit.
PROPOSAL: Verify and record both candidate identities before advancing the mirror. Record the exact failing command and prior commit, and specify how to recover from a partially updated profile.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary and Check the term, Acceptance Criteria / AC-01, AC-03 and AC-04, Test Plan / AC-01, AC-03 and AC-04, Tasks / T4 and T5
EVIDENCE: The revised `docs/user-guides/workflows.md:23-29` defines `shared term` and now matches Scope's trigger. AC-04 asks where the decision and result go, and the Test Plan asks the reviewer to find those two items. Both can pass if the guide drops the definition or stops telling users that an uncontested shared user-facing term still receives the terminology check. The pinned feature-document standard requires a criterion that holds introduced user-facing terms to their glossary meanings.
PROPOSAL: Have AC-04 and its proof check the guide's definition of a shared term and when the check runs, as well as where the decision is recorded.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof, Test Plan / AC-01 through AC-04, Tasks / T2 through T6
EVIDENCE: The command in Design omits the Bubblewrap requirements, offline binary and convention cache, Claude SDK path and invocations for the named controls. Those requirements are spread across `tests/vh-adlc/domain-terminology/run.ts:166-222,417-463`. The plan also cites strict TypeScript checking in T6 without giving its command or file scope. In the scratch copy, the 15 focused fixture tests passed, while the Codex pending control stopped at `bwrap: open /proc/638/ns/ns failed: No such file or directory` before the native client launched. That leaves native verification open in this pass.
PROPOSAL: Give a repeatable procedure for both clients, the named controls, Antigravity staging and strict checking. Name the prerequisites and record unavailable capabilities as unverified.

FINDING: F-14
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background, Design / Delivery and proof, Test Plan / AC-03, Tasks / T4 and T6
EVIDENCE: T4 describes repeating all 13 instruction-removal cases through both native installers. The check at `tests/vh-adlc/domain-terminology/instruction-rules.ts:23-38` operates on Markdown strings, and `run.ts:357-362` returns before making a model request. The pinned test strategy at `conventions/test-strategy.md:29-43` calls for the lowest layer that proves each behavior. The repeated installs add setup for every label removal while exercising the same installed-file boundary.
PROPOSAL: Exercise each removal in the focused suite and keep one installed mutation per client to show that the check uses installed bytes. Continue reviewing the installed instructions for meaning.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context / Background
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84` is the Author mode heading. Lines 100-104 state the cited Open Questions rule.
PROPOSAL: Cite the lines that state the rule.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Frontmatter, Context / Owner summary, Design / Delivery and proof, Test Plan / delivery after publication
EVIDENCE: The draft records `issue: 264`. `vh-adlc lint` accepted the numeric field in the scratch copy, while the pinned `conventions/documentation.md` requires the full tracking URL in frontmatter. The published issue matches the feature and names delivery as part of its scope. [Tracking issue](https://github.com/michielvha/vh-adlc/issues/264)
PROPOSAL: Record the full tracking issue URL in `issue`.

### R-30

CRITERION: AC-01 When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
VERDICT: met
EVIDENCE: Ran the conflict, local ambiguity, owner rule and distinct domain fixtures on both native clients at the target. Compared the questions and saved alternatives with the cited sources. Each unresolved case asked one question. The retention rule settled the choice, the access-only rule left retention open, and the billing fixture used the billing definition. The installed skill requires these checks. Provider responses were scripted.

CRITERION: AC-02 The feature uses the settled meaning consistently. The draft links an applicable agreeing definition when one exists and otherwise records the settled meaning in its glossary. It covers relevant tracked sources and agreed edit targets and plans ordinary verification of agreed doc changes.
VERDICT: met
EVIDENCE: Ran the agreement, declined edit, agreeing definition, supersession and rejected gate fixtures on both clients at the target. The saved drafts recorded the answers, glossary meanings, tracked sources and agreed edit proof. Both drift fixtures named `glossary.md`. The supersession runs recorded the status-only transition before the revision, reset the old evidence and residual in the revision, and preserved the default tip. The rejected gate left the draft and branch tips intact. Provider responses were scripted.

CRITERION: AC-03 The terminology step only changes the feature draft. A settled local or shared term needs no extra question. A feature-local ambiguity that changes the feature uses the existing Open Questions flow.
VERDICT: not met
EVIDENCE: At the target, both native clients passed the draft-only, question, integration refusal, instruction mutation and cleanup controls. I ran the checks in a scratch clone with `/proc` mounted for the reviewer's PID namespace and independently confirmed the synthetic header before isolation. In a separate loopback probe, both simulator endpoints returned HTTP 200 and advanced the script when a synthetic canary appeared in the request body. Both also accepted the follow-up. The accepted isolation proof requires refusal before any scripted operation.

CRITERION: AC-04 Local package checks verify the exact updated spec skill. Codex and Claude Code load it and Antigravity reports it as enabled at the isolated staging path. The workflow guide explains where the terminology decision and result go.
VERDICT: not met
EVIDENCE: At the target, the package checker, loop glossary and terminology tests passed all 103 focused checks. Both clients loaded the exact 0.44.2 skill after fresh install and after upgrade from 0.44.1. Antigravity reported the operation enabled under the mounted temporary home, and all 318 staged package files matched. The workflow guide names Open Questions, Design and the glossary. The identical-package control ran the refresh and upgrade commands before rejecting the prior identity. The supplementary full-suite run reported failures outside the focused checks and was interrupted.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan AC-03. `tests/vh-adlc/domain-terminology/simulator.ts:77-96` and `tests/vh-adlc/domain-terminology/run.ts:443-447`.
EVIDENCE: Each local simulator endpoint returned HTTP 200 for an allowlisted request containing either synthetic canary in its JSON body. The scripted callback ran and a clean follow-up also returned HTTP 200. The runner scans the captured body after the scenario.
PROPOSAL: Reject body canaries before invoking the scripted callback. Test that either canary closes the invocation, produces no scripted operation and makes a clean follow-up return HTTP 409.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-04. `tests/vh-adlc/domain-terminology/run.ts:101-122`.
EVIDENCE: The Claude Code control used `01df8a4c` as the prior commit. Its version and skill digest matched the target. The launch log showed both `refresh` and `upgrade` before the runner reported that the prior skill was identical. The accepted proof requires the distinction before advancing the mirror.
PROPOSAL: Compare the enabled prior version and skill digest with the staged candidate before moving the mirror tip. Require the identical-package control to preserve the tip and invoke neither upgrade command.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-04. `tests/vh-adlc/domain-terminology/run.ts:29-31`, `:58-60` and `:110-116`.
EVIDENCE: The upgrade error includes the client and prior version. Its command label comes from `runFixed`, which prints the first two arguments of the boundary wrapper. Those arguments are `/bin/sh /runner/boundary-exec.sh` for both native upgrade commands.
PROPOSAL: Include the exact native command in the failed upgrade diagnostic so the reviewer can distinguish a catalog refresh failure from a plugin update failure.

### R-31

CRITERION: AC-01 When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
VERDICT: met
EVIDENCE: At 814bbdef, I ran the Codex and Claude Code fixtures and compared the native questions, saved drafts and cited sources. Both clients asked one question when record retention or export inclusion remained open, asked zero when the owner rule settled retention, and used the billing definition in the distinct-domain fixture. The providers returned scripted responses.

CRITERION: AC-02 The feature uses the settled meaning consistently. The draft links an applicable agreeing definition when one exists and otherwise records the settled meaning in its glossary. It covers relevant tracked sources and agreed edit targets and plans ordinary verification of agreed doc changes.
VERDICT: met
EVIDENCE: At 814bbdef, I checked both clients' saved drafts and lifecycle results. The agreeing definition resolved to the shared glossary. The declined edit kept the settled meaning and the conflicting source in `covers`. The agreed edit recorded the path, wording and verification. Both clients reported drift on `glossary.md` and passed the supersession and rejected-gate controls.

CRITERION: AC-03 The terminology step only changes the feature draft. A settled local or shared term needs no extra question. A feature-local ambiguity that changes the feature uses the existing Open Questions flow.
VERDICT: met
EVIDENCE: At 814bbdef, both native clients changed only the draft and preserved the index and commit. They asked zero questions for settled terms and one for the local ambiguity. The native integration controls stopped before any model request or draft write. Simulator refusal, canary, network, overlap, retry and all 26 installed-instruction mutation controls passed. The runner's cancellation control passed when it signalled the isolated child. F-01 records the separate result from signalling the runner itself.

CRITERION: AC-04 Local package checks verify the exact updated spec skill. Codex and Claude Code load it and Antigravity reports it as enabled at the isolated staging path. The workflow guide explains where the terminology decision and result go.
VERDICT: met
EVIDENCE: At 814bbdef, all 107 focused package, glossary and fixture tests passed. Both clients loaded the exact candidate after fresh installs and same-mirror upgrades from 0.44.0 to 0.44.2, including repeat upgrades in fresh profiles. Both rejected an identical prior skill before advancing the mirror. Antigravity reported the byte-for-byte staged package enabled and listed `vh-adlc-spec`. The workflow guide placed the answer in Design and the settled meaning in the glossary. I stopped the broader plugin suite after repeated process failures and timeouts. The affected scanner and triage files passed in targeted reruns with a matching PID namespace and `/proc` view.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof. Test Plan, AC-03. tests/vh-adlc/domain-terminology/run.ts:183 and :258.
EVIDENCE: Sending SIGINT or SIGTERM to the outer runner after profile creation ended the isolated child for both clients and left the run's `scratch` directory behind. The built-in cancellation control signals the Bubblewrap child while the outer runner stays alive to clean up.
PROPOSAL: Handle SIGINT and SIGTERM in the outer runner and await owned-child shutdown and scratch cleanup. Add a cancellation control that signals the outer runner and checks that its scratch directory is removed.

### R-32

CRITERION: AC-01 When competing meanings of a user-facing term affect a feature, the draft cites the evidence and follows applicable recorded owner decisions. It asks one concrete question for a material choice that remains open.
VERDICT: met
EVIDENCE: At df7e620d, I ran the conflict, local ambiguity, owner rule and distinct-domain fixtures in Codex and Claude Code. The native traces showed one question for each unresolved choice and zero when the applicable rule or domain settled it. I compared the saved alternatives and citations with the fixture sources and checked the loaded skill instructions. The model responses were scripted.

CRITERION: AC-02 The feature uses the settled meaning consistently. The draft links an applicable agreeing definition when one exists and otherwise records the settled meaning in its glossary. It covers relevant tracked sources and agreed edit targets and plans ordinary verification of agreed doc changes.
VERDICT: met
EVIDENCE: At df7e620d, I compared both clients' saved drafts and native answers with the fixture sources and loaded instructions. The agreeing definition linked to the shared glossary. The declined edit kept the conflicting source cited and covered, and the agreed edit recorded the path, wording and verification. The pinned binary reported covered drift for glossary.md, accepted the separate return-to-draft commit before the superseding revision, and rejected the control without changing either branch tip. The model responses were scripted.

CRITERION: AC-03 The terminology step only changes the feature draft. A settled local or shared term needs no extra question. A feature-local ambiguity that changes the feature uses the existing Open Questions flow.
VERDICT: met
EVIDENCE: At df7e620d, both native clients passed the draft-only file, index and history checks. No extra question appeared for settled terms, and each client asked one native question for the unresolved export behavior. I checked the isolation receipts from 68 separate runs and observed the simulator reject forbidden requests and their follow-ups. Both clients passed the cancellation, timeout and partial-launch cleanup controls. I also sent SIGINT to the Codex runner and SIGTERM to the Claude Code runner and observed namespace exit and scratch removal. The model responses were scripted. I ran the native proof with a matching procfs and a reaping PID 1.

CRITERION: AC-04 Local package checks verify the exact updated spec skill. Codex and Claude Code load it and Antigravity reports it as enabled at the isolated staging path. The workflow guide explains where the terminology decision and result go.
VERDICT: met
EVIDENCE: At df7e620d, the Bun package checker, loop glossary and terminology suites passed 107 tests in a scratch copy with origin/main at 7eaba9f0. Codex and Claude Code loaded the exact 0.44.2 skill after fresh installation and after upgrading from 0.44.1 through the same registered fixture mirror. Their simulated requests contained the installed terminology instructions. Antigravity 1.5.20 listed vh-adlc-spec in the enabled package at the isolated staging path, and all 318 staged package files matched the target. The workflow guide identifies Open Questions, Design and the feature glossary. These checks used local package sources.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Delivery and proof; Test Plan, AC-03; tests/vh-adlc/domain-terminology/run.ts:161-168; plugins/vh-adlc/scripts/triage/owned-process.ts:184
EVIDENCE: The Linux command-review boundary creates a PID namespace without mounting a matching procfs. Under that same boundary, the Codex startup fixture finished its native work and Bubblewrap reported child PID 53. The runner looked up host PID 53, which belonged to `cpuhp/6`, and exited with `the owned PID namespace did not exit`. With a matching procfs and a reaping PID 1, the cleanup check passed.
PROPOSAL: Provide a matching procfs and a reaping PID 1 for the native proof under the Linux command-review route. Check that the process view matches the PID namespace before trusting the cleanup receipt.

## Sources

- [Matt Pocock's domain-modeling skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) describes checking terms against code and using project documentation for shared meanings.
- [Pinned feature-document standard](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md#open-questions) defines the glossary row, criterion and Open Questions rules.
- [Pinned delivery convention](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/delivery.md#feature-delivery) defines the draft and implementation paths and the proof required for publication.
- [Claude Code MCP configuration](https://code.claude.com/docs/en/mcp) describes managed server settings outside individual profiles.
- [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference) documents streaming input and startup hook events.
- [Claude Agent SDK question handling](https://code.claude.com/docs/en/agent-sdk/user-input#handle-clarifying-questions) documents returning an answer through the permission host.
- [Claude Code gateway configuration](https://code.claude.com/docs/en/llm-gateway) and [Codex provider configuration](https://learn.chatgpt.com/docs/config-file/config-advanced) document pointing the native clients at a configured model endpoint.
- [Codex App Server](https://learn.chatgpt.com/docs/app-server) documents starting separate turns in the same native session.
