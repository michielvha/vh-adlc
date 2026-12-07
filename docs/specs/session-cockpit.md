---
status: draft
status_description: "Draft for owner and independent review."
issue: https://github.com/michielvha/vh-adlc/issues/279
goal: "See which coding sessions need attention and choose how an eligible idle session handles its prompt cache or context."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - .github/workflows/release.yml
  - .goreleaser.yml
  - cmd/vh-adlc/
  - internal/
  - plugins/vh-adlc/
  - plugins/vh-adlc-cockpit/
  - docs/get-started/installation.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/
---

# Plan: Session Cockpit

An optional vh-adlc plugin with a local graphical session overview and two idle policies. Each adapter reports the capabilities its host exposes on the installed version.

## Context

### Owner summary

Open the cockpit to see which sessions are running, which need a permission decision, and how much context or cached input the host can report. Where vh-adlc can match a session to a work item, the row shows the issue, worktree and recorded next step. A shared local view gives every currently supported harness an entry point. On Claude Code, a native panel brings the same session details beside the chat.

Each selected session starts in Observe mode. Choose Keep warm for a session you expect to return to soon, or Compact when idle to shorten the context it carries into the next turn. Keep warm makes a small, metered request against the existing prompt prefix. Compaction asks the host to summarize the conversation and can lose details. It may also make the next request miss part of the old cache. Both actions require host support, a clear idle state and a local session selection. You can turn either policy off immediately. The cockpit shows the last observed outcome and why an action is unavailable or skipped.

Claude Code is the first candidate for the native panel and both policies. Codex App Server has a documented compaction request for a thread on the connected server. VS Code Local and Antigravity can use the shared view, with live fields and automatic policies enabled only after a same-session host check demonstrates them.

This is a fresh design informed by Mortitech's Cockpit. It uses vh-adlc records and host adapters, with an original interface and implementation. The draft records the source evidence and the comparisons planned for disposable sessions. It awaits independent review and owner acceptance before implementation.

### Background

When several coding sessions are open, the operator has to visit multiple chats to find a permission wait, see how much context a session carries, and decide whether to resume it as-is or compact it. The simplest alternative is native session lists, manual `/context` and `/compact`, plus vh-adlc status passes. Those remain useful for a single session. A shared view saves the repeated round trip across hosts and makes the per-session choice visible before an idle action spends quota or rewrites context.

The workstream ledger already records the issue, worktree, blockers and next step. The status pass already reports Claude permission waits from `claude agents --json` and treats failed reads and ambiguous matches as unknown (`plugins/vh-adlc/references/orchestrate.md:13-24,131-146`). The handoff skill already has a portable way to capture the work item, current state and next action (`docs/user-guides/workflows.md:274` and `plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md`). Use these records where they already exist.

Mortitech's Cockpit combines a Claude status row and side pane with session counters and a nested run view. Its source selects a keep-warm request with a Claude model fork and stops on a cache miss. It also reads shell launchers and Codex session files to infer some run details. The vh-adlc design uses explicitly connected hosts and structured events for session identity. [Reference README](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/README.md) · [Reference hooks](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit/hooks/register.tsx#L228-L314) · [Reference renewal](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit/hooks/register.tsx#L388-L430)

[Stale-session cache investigation](https://github.com/michielvha/vh-adlc/issues/252) asks how much resumed sessions reread and whether compaction helps. The experiment below answers that part for eligible cockpit sessions. [Token-usage investigation](https://github.com/michielvha/vh-adlc/issues/80) covers the broader spending question. [Private Mac dashboard pilot](https://github.com/michielvha/vh-adlc/issues/259) covers reaching native chats and coordinating a workstream from that dashboard. The cockpit owns session observation and two idle policies.

## Scope

- Ship a separately enabled cockpit plugin through the vh-adlc marketplace and a local view backed by the vh-adlc binary. Provide an in-chat Claude Code pane where native mods pass validation. Provide a shared local GUI and a text/JSON status entry point for the hosts in the compatibility table below.
- Show a session and agent hierarchy where the host supplies parent identity. Show lifecycle work and session telemetry with their sources and age. Capabilities are per client, version, account/provider mode and session.
- Offer Observe, Keep warm and Compact when idle per explicitly selected session. Each action targets exactly one bound session. Session lifecycle remains under the harness. vh-adlc gate state stays sourced from its existing records.
- Limit the first release to sessions on the local machine and to observation plus the two idle actions. Source code, assets and layout are authored independently. Automatic approval, task prompts, session startup, remote access, workspace edits and tool execution are outside this scope.

## Design

### Overview

The optional package opens the cockpit from a supported host. The same view opens independently through `vh-adlc cockpit`, and `vh-adlc cockpit status --json` serves scripts and terminal fallback. The browser view opens only on request, binds to loopback, and uses an ephemeral per-launch authorization scoped to the current user. Control endpoints check both authorization and the allowed origin and host. The user can close the cockpit, stop its idle policies and detach the selected sessions. The local process exits with the cockpit unless a native adapter that owns its own session is still attached and explicitly enabled.

List sessions with host and model, activity state, elapsed time, latest observation, and worktree or work item when known. Show a parent/child relationship only when the host reports it. The details show context used and capacity, the last turn's cache reads and writes where available, cache expiry or its availability, plan windows reported by the host, the next idle action and the result of the previous action. Draw state labels in text as well as color. A permission wait is a status row with the host's supported way to locate the session. A failed, stale or ambiguous read stays visible with its reason. Cached-input counts, window fill and plan usage keep their separate units and source labels. Terminal-only and native pane views use the same data and policy states.

Use the harness session identifier together with the connected adapter and host identity. Join lifecycle metadata only through an exact recorded identity or explicit owner selection. A parent relationship or similarly named worktree alone grants no control. Join records by stable IDs and timestamps. On reconnect, a session discovered by path or display name alone is read-only until reselected.

### Host support at the start of this draft

The source for the in-scope host families is `docs/get-started/installation.md:14-114` and `docs/reference/compatibility.md:140-169` at `5d70d8a6101d9e62f81ede3c57fc3693dac4fb5a`. Existing plugin support establishes how a user opens the cockpit. Native metrics and controls each need separate evidence.

| Harness and surface | Overview route | Keep warm | Compact when idle |
| --- | --- | --- | --- |
| Claude Code CLI and desktop | Native mod candidate backed by Claude session and agent data. Shared GUI and terminal fallback. | Candidate. Verify exact cache prefix, hit, renewal, idle and tool restrictions on the supported account and version. | Candidate. Prove a callable native compaction surface, completion, preserved history and user-turn interlock. A user-entered `/compact` alone supplies manual guidance. |
| Native Claude Code extension for VS Code | Shared GUI. Enable the pane only when verified in the extension. | Probe separately from the CLI and desktop. | Probe separately from the CLI and desktop. |
| Codex CLI and desktop | Shared GUI. Candidate metadata from the documented App Server connection when it owns the selected thread. | Unavailable until the installed adapter can verify same-prefix renewal, cache timing and a side-effect-free host action for that thread. | Candidate on a connected App Server thread using its native compaction request and completion notifications. An existing CLI or desktop thread needs its own demonstrated control channel. |
| VS Code Local chat | Shared GUI with selected work item and any verified session events. Keep the existing install path while Local is supported. | Unavailable until a supported API covers the selected session. | Show the native action where available. Enable automation only with a documented, tested interface controlling that exact Local session. |
| Google Antigravity CLI, App and IDE | Shared GUI. Verify each surface against the existing partial support matrix. | Unavailable until a tested API exposes cache state and same-session renewal. | Show the native command on verified surfaces. SDK-managed sessions need proof that they are the exact session selected in the cockpit before they can be controlled. |

Claude documents native panes through mods and calls the module API early access. Mortitech reads `session.usage` and uses `model.fork` on its tested surface. Codex documents thread status and token-usage events and a compaction request that acknowledges before completion. OpenAI API cache retention varies by model and account and supplies no expiry promise for a particular Codex session. VS Code and Antigravity expose user-facing compaction. That establishes a manual path, and automated controls still require the same-session proof. Unsupported and test-only hosts, including the Copilot CLI and the Copilot and Claude harnesses inside Copilot Chat, are outside the current support target.

On 2026-12-07, `codex --version` reported `codex-cli 0.167.2`. Its local `codex app-server generate-json-schema --out <temporary directory>` emitted `thread/compact/start`, `thread/status/changed`, and `thread/tokenUsage/updated`. The latter includes `cachedInputTokens` and a nullable `modelContextWindow`. This was a schema check without a session or model request. The runtime binding, completion and recovery checks are in the Test Plan.

### Idle policies

**Observe** is the initial policy. Enabling either action shows the target, trigger and consent scope. Keep warm discloses a metered model request. Compact when idle discloses a provider summary and the risk of lost detail. Each session has a single policy. A separate local budget limits model requests and supports both a per-session stop and a global stop. The first release requires explicit per-session opt-in after reconnect or restart and never automatically re-enables from repository configuration, restored state or a branch switch.

**Keep warm** requires a host-reported, current expiry and evidence that the action reads and renews the same prefix using the same session, model and provider. Use the adapter's measured request lead time before expiry. Require a live, idle session, a minimum context size, an unspent request budget, and a finite time horizon shown before enabling the policy. Start the pilot with a cap of two renewal attempts per idle period and a hard stop no later than two original cache lifetimes after the last user activity. The host must constrain the action to renewal without tools, workspace access, or a new conversation turn. Stop on a miss, cache write, unconfirmed renewal, changed prefix identity or lost host connection. A cache-read counter alone is insufficient to confirm renewal.

**Compact when idle** applies to sufficiently large conversations. With reliable cache timing, dispatch when the configured minimum idle time has elapsed and the live cache is within the adapter's measured lead time of expiry. If that window passes, skip the action for that idle period. For a host with a verified idle clock and native control but no authoritative expiry, allow an explicitly chosen elapsed-idle trigger and label it as such. Show the minimum idle duration and context threshold before enabling. Use the host's documented compaction action with its normal history and resume facilities. Preserve references to the vh-adlc work item, current branch and next known action outside the model context. Require native history to remain recoverable before enabling. A successful response means correlated host completion and a smaller active context when measured. If completion is confirmed but size is unavailable, show that distinction. Once per idle period is the limit. A new user turn takes priority, and no policy attempts a second action while the outcome of an earlier request is unknown.

Before any automatic action, the adapter rechecks session identity, activity, permissions, running tools and child work, user-approval waits, opt-in and budget. A supported adapter must demonstrate that a user turn or a native action racing this preflight wins or safely prevents a second submission. Otherwise the automatic control stays unavailable. A missing signal gives a visible reason to skip. Capture a local receipt before dispatch and reconcile it with the matching host event. One controller owns dispatch for a session. On stop, refuse further dispatch and show an in-flight action until native confirmation. On lost acknowledgement, restart, duplicate UI action, disconnect or host update, expire consent, reconcile by action/session ID and require explicit rearm for an unresolved attempt. Opening or updating the plugin keeps Observe as the default. Disable/uninstall withdraws consent and stops the adapter. Already completed native compaction follows the provider's recovery path.

Store only selected session identifiers, linked work metadata, policy state, structured counters and outcomes. Bound and clear local receipts through the cockpit. Read metadata from the connected host and selected vh-adlc records. Prompts, transcripts, credentials, tool output and raw host events stay with the harness. Convert externally sourced labels to plain text. An unknown host or plugin version downgrade falls back to Observe; an unknown local state format requires an explicit reset before new policies can be armed.

### Measuring whether it helps

Use matched disposable vh-adlc sessions with the same starting context, model, configuration, workload and return delays. Compare Observe, Keep warm and Compact when idle. Include returns before and after the cache window and a sample with no return. Record action and resumed-turn cache reads, cache writes, uncached input, output, time to first useful response, and comparable billed usage or plan quota where the host supplies it. Count the maintenance request, cold writes and abandoned idle sessions in the totals. A fixed synthetic repository task checks whether the resumed session identifies its issue, worktree, decisions and next action, then completes the same continuation check. Record provider/model/version and missing fields with each result. A lower last-turn read count alone does not establish lower total usage. Report measured benefit and misses at their actual scope, with separate totals for incomparable providers.

### Packaging and release

The optional plugin registers its host entries through `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`. Its binary entry uses the existing signed release and installer verification. Package and test the optional payload and the CLI built by `.github/workflows/release.yml` and `.goreleaser.yml`. Uninstall the optional plugin and verify the core vh-adlc install can still resume its work. Keep browser assets bundled with the local entry and validate a verified install from each supported marketplace path before claiming delivery.

### Glossary

| Term | Meaning |
| --- | --- |
| Observe | Show session and workflow state with zero automatic model or compaction requests. |
| Keep warm | Renew an idle session's existing prompt prefix via a verified, metered cache read. |
| Compact when idle | Ask the harness to summarize the selected idle conversation and use a smaller active context on resume. |
| Cache expiry | The host-reported time when the current cached prompt prefix is expected to expire. A modeled estimate may be displayed as such and carries no dispatch authority. |

## Acceptance Criteria

- [ ] AC-01: Users on each in-scope host can open the shared local cockpit and distinguish running, waiting and unknown sessions. They can identify the linked issue and worktree where the session match is known and use the native Claude pane when that surface passes proof.
- [ ] AC-02: Users can inspect context size, cache figures and policy capabilities with their source and age. Missing, estimated and stale values remain distinguishable in the GUI, pane and JSON.
- [ ] AC-03: With Keep warm enabled, an eligible idle session receives a bounded, verified same-prefix renewal. Observe, an unqualified host or session, a failed renewal, and exhausted budgets result in no further automatic requests.
- [ ] AC-04: With Compact when idle enabled, an eligible session is compacted once in the idle period and can continue its vh-adlc work. The user can inspect the status and recover native history.
- [ ] AC-05: Only the explicitly selected session can be affected. Concurrent, busy, pending-approval, uncertain and unsupported sessions retain their correct state and receive no duplicate automatic action. Disable and uninstall stop future dispatch.
- [ ] AC-06: The installed overview works with local metadata only, rejects unauthenticated or foreign-origin control, and clears optional state on request. The core vh-adlc workflow and its permissions remain intact through cockpit install, upgrade and removal.
- [ ] AC-07: On each enabled policy/host combination, a matched comparison shows whether the maintenance action and next turn together reduce usage or latency while preserving task continuity. The user can see what was measured and where the result cannot be compared.
- [ ] AC-08: The installed help and UI use the glossary terms with the same meaning, identify the two policies as alternatives and show a useful manual route when the host lacks a verified automatic control.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Install from an isolated marketplace on Claude CLI and desktop, native Claude extension, Codex CLI and desktop, VS Code Local, and Antigravity CLI, App and IDE. Open the view against disposable sessions with an active run, a permission wait and an unmatched record. Check hierarchy and exact work item links. Exercise the native Claude pane on each surface where it is offered. Record installed client versions separately. |
| AC-02 | Feed a known exact cache expiry, a guessed timing, missing rate data and a stale adapter event. Verify labels, source, age, unavailable actions, and rendered and machine-readable values. Verify the browser view with keyboard, narrow layout and reconnect. |
| AC-03 | Use a fake clock and adapter calls for due, held-in-flight, unsupported, miss, expiry, budget, cancellation and repeated idle windows. On a disposable supported Claude session, observe native cache-read and renewal receipts. Verify the request carries no tools and the chat receives no additional turn. |
| AC-04 | Compact a synthetic long session in each enabled native adapter, observe completion instead of accepting a submission ack, confirm the resumed task completes using the same work item, and open the harness's prior history. Repeat across expiry and elapsed-idle trigger paths. |
| AC-05 | Race user activity, a pending approval, a native compact, two controllers, an external agent node with a matching label, a reconnect and a lost acknowledgement. Observe calls and receipts to confirm the same idle epoch dispatches at most once and control stays bound to its selected ID. |
| AC-06 | Own two disposable user contexts and send reads and writes with wrong origin, wrong authorization and stale launch credentials. Inspect local state for forbidden payload fields. Upgrade and uninstall the plugin, exercise global stop and reset, and rerun a core vh-adlc resume through the existing release artifacts. |
| AC-07 | Execute the matched-session procedure in Design. Verify totals include renewals and compaction, distinguish missing data, and retain every failed continuation or inconclusive result. Publish only aggregate results from disposable fixtures. |
| AC-08 | Read installed help and inspect each mode, a supported manual compaction route and an unavailable automatic control on the native and shared screens, using the glossary as the expected wording. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [vh-adlc support matrix at the assessed revision](https://github.com/michielvha/vh-adlc/blob/5d70d8a6101d9e62f81ede3c57fc3693dac4fb5a/docs/reference/compatibility.md#support-matrix). In-scope host variants and the distinction between historical, partial and unsupported runs.
- [Mortitech Cockpit source at a06bbe0](https://github.com/mortitech/agent-plugins/tree/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit). Reference for live metrics, panes, agent tree and opt-in cache renewal. The [upstream MIT license](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/LICENSE) was checked at this revision.
- [Anthropic's mod examples](https://github.com/anthropics/claude-code/tree/main/mods) and [mods overview](https://claude.com/changelog/claude-code-mods). Native plugin UI and early-access hook API.
- [Claude Code hooks](https://code.claude.com/docs/en/hooks) and [Claude Code execution model](https://code.claude.com/docs/en/how-claude-code-works). Host lifecycle, native compaction and hook events.
- [Claude prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [price factors](https://platform.claude.com/docs/en/about-claude/pricing). Provider cache lifetimes, renewal and model-dependent read/write charges.
- [Codex App Server](https://learn.chatgpt.com/docs/app-server). Connected thread operations, usage notifications, status and asynchronous compaction completion.
- [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching). Model-specific retention and cache usage. API retention alone does not establish behaviour for a Codex session.
- [VS Code context management](https://code.visualstudio.com/docs/agents/concepts/context) and [chat participant API](https://code.visualstudio.com/api/extension-guides/ai/chat). Native chat compaction and Local extension capability boundary.
- [Antigravity compact command](https://antigravity.google/docs/commands/compact/) and [SDK sessions](https://antigravity.google/docs/sdk/sessions/). Native command and SDK context threshold for SDK-managed sessions.
