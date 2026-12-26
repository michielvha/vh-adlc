---
status: complete
status_description: "Observe is implemented. Independent desktop verification is tracked in #337. The two automatic idle policies are not merged: their code stays on the branch feat/session-cockpit-idle-policies until #338 qualifies them (owner decision, 2026-12-26)."
issue: https://github.com/michielvha/vh-adlc/issues/279
branch: feat/session-cockpit
goal: "Inspect the current session inside Codex or Claude Code and choose how it handles its prompt cache or context while idle."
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

An optional vh-adlc plugin that opens a cockpit inside the coding harness. It shows the current conversation and its child agents and offers two idle policies on qualified sessions.

## Context

### Owner summary

Open the cockpit from the conversation you are using. The panel shows its cache, context and plan usage where the harness reports them, then a tree and timeline for its agents and child runs. You can scan them while keeping the chat in view. The screenshot supplied with this request shows the interaction to aim for. The implementation and visual design will be original.

Each session starts in Observe mode. Choose Keep warm for a session you expect to return to soon, or Compact when idle to shorten the context it carries into the next turn. Keep warm makes a metered request against the existing prompt prefix. Compaction asks the host to summarize the conversation and can lose details. It may also make the next request miss part of the old cache. Both actions require an exact session match, a verified owner control and clear idle state. The panel shows the last outcome and why an action is unavailable or skipped.

Both Claude Code desktop and Codex desktop need an in-app graphical view. Claude Code has a documented native mod pane. Codex documents an in-app browser for local development pages, so an embedded view is the first route to prove there. It must open beside the chat and follow the exact chat the user opened it from. Other supported harnesses can adopt the cockpit once their in-harness surface and session binding are demonstrated. Terminal surfaces can have an in-terminal view. The workstream dashboard and its future aggregation API are a separate feature.

The two desktop journeys and idle policies still need disposable-session trials. A matched trial must show that work can continue and that the action saves usage or time. If a faster return consumes more plan quota or increases the charge on a usage-billed account, the panel shows the measured time saved and additional usage before asking for a separate opt-in. Observe remains the default. A host whose counters cannot establish the trade-off stays in Observe mode.

### Background

During a long conversation the user has to interrupt their flow to check context use, find the status of an agent they started and decide whether to keep the session warm or compact it. The simplest alternative is the harness's own context display, agent list and manual compaction command. An in-chat panel earns its place by showing those signals together while a child run is active and letting the user inspect the idle choice without losing their place in the conversation.

The handoff skill already captures the current work item, state and next action in a note the owner can save ([Portable session handoff](../user-guides/workflows.md#portable-session-handoff) and [handoff skill](../../plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md)). A saved handoff remains available through the existing workflow after compaction.

Mortitech's Cockpit combines a Claude status row and side pane with session counters and a nested run view. Its source selects a keep-warm request with a Claude model fork and stops on a cache miss. It also reads shell launchers and Codex session files to infer some run details. The vh-adlc design uses explicitly connected hosts and structured events for session identity. [Reference README](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/README.md) · [Reference hooks](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit/hooks/register.tsx#L228-L314) · [Reference renewal](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit/hooks/register.tsx#L388-L430)

The [stale-session cache trial](https://github.com/michielvha/vh-adlc/blob/4bd834093a012cd61efb792b63be5dbe34374eb6/docs/internal/analysis/session-resume-cache-trial.md) compared ordinary resume, native compaction and a fresh handoff in disposable CLI sessions. Codex reused 30,592 cached input tokens after 33 minutes, and its App Server did not report the compaction request usage. The cockpit trials below still need to establish eligibility on each native desktop host. [Token-usage investigation](https://github.com/michielvha/vh-adlc/issues/80) covers the broader spending question.

## Scope

- Ship an optional vh-adlc plugin with a graphical view beside the current conversation in both Codex desktop and Claude Code desktop. Qualify terminal and other supported harness views individually against their in-harness integration points.
- Show the current root session and its confirmed descendants. Show session telemetry with source and age. Capabilities are per client, version, account/provider mode and session.
- Offer Observe, Keep warm and Compact when idle for the currently bound root session. Each action needs its own host proof. The cockpit is local and its implementation, assets and layout are authored independently.
- The [workstream dashboard](https://github.com/michielvha/vh-adlc/issues/259) and its future single-pane-of-glass API have their own scope. Session Cockpit covers the conversation in front of the user. Repository-wide queues, cross-harness session inventory and workstream actions belong to the dashboard project.

## Design

### Overview

Open the cockpit on demand from the active conversation using a supported host entry point. Keep the composer available. On a wide surface, put the agent tree and timeline side by side. Stack them at narrow widths. A compact status strip can link to the panel where the harness supports one. Both desktop checks require a live panel inside the client beside the chat.

Show the session's model, current activity, context used and capacity, last-turn cache read and write counts, cache expiry when available, and plan windows reported by the host. Show the selected idle policy, next scheduled action and last result. List only confirmed descendant agents or runs under the session. Each row shows observed state, elapsed time and a timeline span. Label permission waits in text, with color as an optional cue. A failed, stale or ambiguous read stays visible with its reason. Cached-input counts, window fill and plan usage keep their separate units and source labels.

Bind the view using the host instance and exact conversation identifier at launch. Copy only confirmed metadata into the panel. A conversation switch must rebind the panel or leave it clearly pinned to the original conversation, with controls disabled while the displayed session differs from the active one. Ambiguous binding disables controls. Authorize idle actions only against the bound root session.

Use the Claude Code mod for its native pane. For Codex desktop, qualify the documented embedded browser as a way to show a session-scoped local panel beside the thread. If the route needs a local renderer, bind it to loopback with ephemeral access scoped to that session and check authorization, origin and host. That credential grants read access only. Codex can operate its in-app browser, so Codex policy changes require a separate host approval control whose approval the agent cannot supply. Claude Code policy changes require a verified human decision from its native host permission surface. Test both against the agent's available tools. Where the required approval surface is unavailable or unverified, the panel shows telemetry and an unavailable-policy explanation. The desktop path must be proven from opening the cockpit through a second-chat switch or reconnect before that surface is advertised.

### Host support at the start of this draft

The existing host inventory is `docs/get-started/installation.md:14-114` and `docs/reference/compatibility.md:140-169` at `5d70d8a6101d9e62f81ede3c57fc3693dac4fb5a`. A supported vh-adlc install is the starting point. The in-harness renderer, exact-session metadata and each idle action need separate demonstrations.

| Harness and surface | Overview route | Keep warm | Compact when idle |
| --- | --- | --- | --- |
| Claude Code desktop | Required. Native side pane through a Claude Code mod using its session and agent data. | Candidate with verified native host approval. Verify exact cache prefix, hit, renewal, idle and tool execution restrictions on the supported account and version. | Candidate with verified native host approval. Prove a callable native compaction surface, completion, preserved history and user-turn interlock. A user-entered `/compact` supplies manual guidance. |
| Codex desktop | Required. Prove the in-app view and exact-thread attachment. App Server is a candidate source for metadata on a connected thread. | Unavailable until the installed adapter can verify separate host approval, same-prefix renewal, cache timing and a side-effect-free host action for that thread. | Candidate on a connected App Server thread using its native compaction request and completion notifications. Prove separate host approval and control of the exact displayed thread. |
| Claude Code CLI and Codex CLI | In-terminal view where supported, verified per client. | Probe separately from desktop. | Probe separately from desktop. |
| Native Claude extension, VS Code Local chat and Antigravity CLI, App and IDE | Qualify individually when an in-harness display and exact-session binding are available. | Qualify with native same-session evidence. | Check automated APIs independently of any documented manual action. |

Anthropic released Claude Code mods as generally available and documents native panes in the desktop app. The cockpit still needs proof on the chosen client and mod API version. Mortitech reads `session.usage` and uses `model.fork` on its tested surface. OpenAI documents Codex desktop's in-app browser opening local pages and letting Codex interact with them. The desktop trial must establish placement and exact-thread attachment. Codex App Server documents thread status, token-usage events and a compaction request with asynchronous completion. OpenAI API cache retention varies by model and account and supplies no expiry promise for a particular Codex session. VS Code and Antigravity document user-facing compaction. Their automation still requires the same-session proof.

On 2026-12-07, `codex --version` reported `codex-cli 0.167.2`. Its local `codex app-server generate-json-schema --out <temporary directory>` emitted `thread/compact/start`, `thread/status/changed`, and `thread/tokenUsage/updated`. The latter includes `cachedInputTokens` and a nullable `modelContextWindow`. This was a schema check without a session or model request. The runtime binding, completion and recovery checks are in the Test Plan.

### Idle policies

**Observe** is the initial policy. Enabling either action shows the target, trigger and consent scope. Keep warm discloses a metered model request. Compact when idle discloses a provider summary and the risk of lost detail. Each session has a single policy. A separate local budget limits model requests and supports both a per-session stop and a global stop. The first release requires explicit per-session opt-in after reconnect or restart and never automatically re-enables from repository configuration, restored state or a branch switch.

A policy that qualifies for a faster return with higher total usage requires a separate, explicit owner opt-in for that session and policy through the verified approval control. Before asking, show the measured time saved and the additional usage compared with Observe, with the usage source and unit. Ordinary policy consent leaves the extra-usage option off. If the owner declines or has yet to confirm, the policy stays off. The extra-usage consent expires with the policy's existing consent and must be renewed if the disclosed trade-off changes. For either consent, the host must attest an actual owner decision. An automatic approval or existing permission grant supplies no consent. If the adapter cannot distinguish these outcomes, the policy stays unavailable.

**Keep warm** requires a host-reported, current expiry and evidence that the action reads and renews the same prefix using the same session, model and provider. Use the adapter's measured request lead time before expiry. Require a live, idle session, a minimum context size, an unspent request budget, and a finite time horizon shown before enabling the policy. Start the pilot with a cap of two renewal attempts per idle period and a hard stop no later than two original cache lifetimes after the last user activity. Keep any tool definitions that are part of the cached prefix unchanged and prevent tool execution, workspace access and a new conversation turn. A verified full-prefix hit may write only a known appended suffix within the request budget. Stop on a prefix miss or rewrite, a write beyond that suffix, unconfirmed renewal, changed prefix identity or lost host connection. A cache-read counter alone is insufficient to confirm renewal.

**Compact when idle** applies to sufficiently large conversations. With reliable cache timing, dispatch when the configured minimum idle time has elapsed and the live cache is within the adapter's measured lead time of expiry. If that window passes, skip the action for that idle period. For a host with a verified idle clock and native control but no authoritative expiry, allow an explicitly chosen elapsed-idle trigger and label it as such. Show the minimum idle duration and context threshold before enabling. Use the host's documented compaction action with its normal history and resume facilities. Require native history to remain recoverable before enabling. For work with a saved handoff, the owner can use the existing handoff workflow to recover details. A successful response means correlated host completion and a smaller active context when measured. If completion is confirmed but size is unavailable, show that distinction. Once per idle period is the limit. A new user turn takes priority, and no policy attempts a second action while the outcome of an earlier request is unknown.

Before any automatic action, the adapter rechecks session identity, activity, permissions, running tools and child work, user-approval waits, opt-in, any required extra-usage consent and budget. A supported adapter must demonstrate that a user turn or a native action racing this preflight wins or safely prevents a second submission. Otherwise the automatic control stays unavailable. A missing signal gives a visible reason to skip. Capture a local receipt before dispatch and reconcile it with the matching host event. One controller owns dispatch for a session. Its authorization lasts only while that host session and enabled plugin instance remain attached. Use host disable and removal signals to revoke authorization and stop pending dispatch. The controller checks that the plugin instance is still enabled before every request. Where the host cannot attest this lifecycle, keep automation unavailable. A detached renderer carries read authority only. On stop, refuse further dispatch and show an in-flight action until native confirmation. On lost acknowledgement, restart, duplicate UI action, disconnect or host update, expire consent, reconcile by action/session ID and require explicit rearm for an unresolved attempt. Opening or updating the plugin keeps Observe as the default. Already completed native compaction follows the provider's recovery path.

Store only bound session identifiers, policy state, structured counters and outcomes. Bound and clear local receipts through the cockpit. Read metadata from the connected host. Saved handoffs stay in the location the owner chose. Prompts, transcripts, credentials, tool output and raw host events stay with the harness. Convert externally sourced labels to plain text. An unknown host or plugin version downgrade falls back to Observe. An unknown local state format requires an explicit reset before new policies can be armed.

### Measuring whether it helps

Use matched disposable vh-adlc sessions with the same starting context, model, configuration, workload and return delays. Compare Observe, Keep warm and Compact when idle. Include returns before and after the cache window and a sample with no return. Record action and resumed-turn cache reads, cache writes, uncached input, output, time to first useful response, and comparable billed usage or plan quota where the host supplies it. Count the maintenance request, cold writes and abandoned idle sessions in the totals. A fixed synthetic repository task checks whether the resumed session identifies its issue, worktree, decisions and next action, then completes the same continuation check. Record provider/model/version and missing fields with each result. A lower last-turn read count alone does not establish lower total usage. Report measured benefit and misses at their actual scope, with separate totals for incomparable providers.

Every qualifying action preserves work continuity. Compare total usage with Observe across the idle period and next turn. For a subscription, use attributable plan quota consumed. For usage-based billing, use attributable billed charges. Where both apply, compare both and treat any increase as higher usage. Raw token counts are diagnostic. Offer ordinary opt-in for an action that lowers usage or improves time to the first useful response at equal usage. The owner chose to allow a separate opt-in when the first useful response arrives sooner and usage is higher. Failed continuity, missing or incomparable usage, and results with neither lower usage nor a faster response leave the action unavailable. Show the reason in the cockpit.

### Packaging and release

The optional plugin registers its host entries through `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`. Any companion binary uses the existing signed release and installer verification. Package and test the optional payload and any binary changes through `.github/workflows/release.yml` and `.goreleaser.yml`. Keep embedded UI assets bundled with the plugin. Validate actual in-harness use from each supported marketplace path and an uninstall that leaves core vh-adlc usable.

### Glossary

| Term | Meaning |
| --- | --- |
| Observe | Show the current conversation and its agents with zero automatic model or compaction requests. |
| Keep warm | Renew an idle session's existing prompt prefix via a verified, metered cache read. |
| Compact when idle | Ask the harness to summarize the selected idle conversation and use a smaller active context on resume. |
| Cache expiry | The host-reported time when the current cached prompt prefix is expected to expire. A modeled estimate may be displayed as such and carries no dispatch authority. |

## Acceptance Criteria

- [ ] AC-01: Users can open a graphical cockpit beside the current conversation in both Codex desktop and Claude Code desktop, keep the composer in view, and distinguish running, waiting and unknown child activity. Switching chats preserves an accurate session binding and isolates unrelated chat data.
      Evidence: R-5 returned not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/337
- [ ] AC-02: Users can inspect the current session's context, cache and policy capabilities with their source and age. Missing, estimated and stale values remain distinguishable. The child-agent tree and timeline stay readable when the pane gets narrower.
      Evidence: R-5 returned not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/337
- [ ] AC-03: With Keep warm enabled, an eligible idle session receives a bounded, verified same-prefix renewal. Observe, an unqualified host or session, a failed renewal, and exhausted budgets result in no further automatic requests.
      Evidence: R-5 returned untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/338
- [ ] AC-04: With Compact when idle enabled, an eligible session is compacted once in the idle period and can continue its vh-adlc work. The user can inspect the status and recover native history.
      Evidence: R-5 returned untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/338
- [ ] AC-05: Only the explicitly selected session can be affected. Concurrent, busy, pending-approval, uncertain and unsupported sessions retain their correct state and receive no duplicate automatic action. Disable and uninstall stop future dispatch.
      Evidence: R-5 returned untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/338
- [ ] AC-06: The installed cockpit uses local session metadata, keeps policy changes under owner control, rejects unauthenticated or foreign-origin requests to any local renderer, and clears optional state on request. The core vh-adlc workflow and its permissions remain intact through cockpit install, upgrade and removal.
      Evidence: R-5 returned untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/338
- [ ] AC-07: Observe remains the default. An idle action is offered only when a matched comparison preserves work continuity and shows lower total usage or a faster first useful response than Observe. A faster action with higher usage stays off until the owner sees the measured time and usage differences and gives a separate, explicit opt-in for that session and policy. The cockpit explains unavailable results.
      Evidence: R-5 returned untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/338
- [ ] AC-08: The installed help and UI use the glossary terms with the same meaning, identify the two policies as alternatives and show a useful manual route when the host lacks a verified automatic control.
      Evidence: R-5 returned not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/337

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Install from isolated marketplaces in Codex desktop and Claude Code desktop. In each app, start two disposable chats with distinct child agents. Open from the first chat, confirm the panel and composer are visible in the same client, observe a running child, a permission wait and a completed run, then switch to the second chat and reconnect. Check that the view binds to the right session, or stays visibly pinned and disables control after the switch, and shows no unrelated runs. Record the installed client version and screen evidence. Repeat the in-harness journey for every additional advertised surface. |
| AC-02 | Feed a known exact cache expiry, a guessed timing, missing rate data and a stale adapter event. Verify labels, source, age and unavailable actions in each desktop panel. Use keyboard navigation, wide and narrow layouts, and reconnect. |
| AC-03 | Use a fake clock and adapter calls for due, held-in-flight, unsupported, miss, bounded suffix write, prefix rewrite, expiry, budget, cancellation and repeated idle windows. On a disposable supported Claude session, verify unchanged cached-prefix definitions and native renewal receipts. Check that the host executes no tools, touches no workspace files and adds no chat turn. |
| AC-04 | Compact a synthetic long session in each enabled native adapter. Observe completion separately from submission. Confirm the resumed task completes using the same work item and open the harness's prior history. Repeat across expiry and elapsed-idle triggers and with and without an independently saved handoff. Confirm any saved handoff remains accessible at its original location. |
| AC-05 | Race user activity, a pending approval, a native compact, two controllers, an external agent node with a matching label, a reconnect and a lost acknowledgement. Observe calls and receipts to confirm control stays bound to its selected ID and dispatch stays within the stated limits. On each enabled host, separately disable the plugin and uninstall it while an armed action is about to become due. Observe zero new host requests or dispatch receipts past the due time, including with a renderer left open. |
| AC-06 | Use two disposable user contexts. For any local renderer, send reads and writes with wrong origin, wrong authorization and stale launch credentials. Attempt to arm a policy from the agent's available tool surfaces, including Codex browser automation, and from read-only viewer access. For ordinary and extra-usage consent on each eligible host, verify that an automatic approval or existing permission cannot arm the policy and that an explicit owner decision can. Inspect local state for excluded payload fields. Upgrade and uninstall the plugin, exercise global stop and reset, and rerun a core vh-adlc resume through the existing release artifacts. |
| AC-07 | Execute the matched-session procedure in Design. Verify totals include renewals and compaction and retain failed continuation or inconclusive results. Include a comparison with lower raw token counts and higher quota or charges, and verify that the host's quota or billing units determine eligibility. With work continuity preserved, check that lower usage and faster equal-usage returns qualify for ordinary opt-in. For a faster return at higher usage, verify that Observe is the default and the measured time and extra usage appear with source and unit before confirmation. On each eligible host, check for zero automatic requests after ordinary consent alone, dismissal, stale confirmation, an automatic host approval, or a pre-existing permission grant. Confirm that only the separate owner opt-in enables the disclosed action for its session and policy. Verify that reconnect and a changed disclosed trade-off require renewed consent. Check the displayed reasons for higher usage without a faster return, equal usage without a benefit, failed continuity and missing or incomparable usage. Publish only aggregate results from disposable fixtures. |
| AC-08 | Read installed help and inspect each mode, a supported manual compaction route and an unavailable automatic control in both desktop clients, using the glossary as the expected wording. |

## Tasks

- [x] T1 `tests/vh-adlc/cockpit/` - qualify the native panel launch and session binding routes in both desktop clients with two disposable chats per client, and record which owner approval controls the agent cannot exercise (AC-01, AC-06).
      Evidence: `tests/vh-adlc/cockpit/macos/verify-pane-ids.sh` matched both native windows' IDs through A, B and back to A, and rejected swapped Codex IDs. The [trial record](../../tests/vh-adlc/cockpit/README.md) records the manual Codex launch, Claude mod and unavailable owner-only controls.
- [x] T2 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - build the Observe view and reject missing, stale or mismatched chat bindings in the fixture checks. Render source and age for telemetry and keep unrelated chats out of the panel (AC-01, AC-02).
      Evidence: `bun test tests/vh-adlc/cockpit` passed 15 checks. `node tests/vh-adlc/cockpit/observe-browser.mjs` passed the chat switch, reconnect, expiry and layout checks in Chromium and Firefox at 320 by 568 and 960 by 800. The repository-wide run was stopped after four docs-drift tests timed out. All four passed when rerun in isolation.
- [x] T3 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - connect the two qualified native views and pass the placement, composer, child-activity, chat-switch and reconnect journeys on both desktop clients (AC-01, AC-02).
      Evidence: Both Mac desktop clients showed the Observe pane beside the composer. Two disposable Codex threads each emitted a distinct child. The second showed Running, Waiting for permission and Completed in the pane around a declined fixture request. Two disposable Claude sessions isolated their child trees. The first showed Running and Completed. The second showed Waiting for permission beside the native approval card and Stopped after denial. `macos/verify-pane-ids.sh` verified the exact IDs through switch and reconnect in both apps.
      The [trial record](../../tests/vh-adlc/cockpit/README.md) includes the host versions and reproduction steps. The Codex launcher check verified the narrow view and preserved activity on reload. The Claude native mod tests verified refresh on child turns and rejected permission metadata from a different session. Codex reports unavailable context, cache and plan readings. Claude showed source and age, including estimated and stale readings. Installed distribution is covered by T8.
- [x] T4 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - enforce exact owner approval, origin and authorization checks, one controller per session and bounded receipts. Pass the activity, reconnect, failed-acknowledgement, disable and uninstall checks (AC-05, AC-06).
      Evidence: `go test -race ./plugins/vh-adlc-cockpit/...` exercised exact consent, two controllers, activity races, disconnect, disable, uninstall, global stop and lost acknowledgement with an isolated native-adapter fixture. A pending receipt survived restart and reset. The original idle period could not dispatch again. The loopback handler rejected foreign origins, ambiguous credentials and write requests. Mac Chromium checked two native thread bindings and a reload with the hardened viewer. Native automatic dispatch remains unavailable while the hosts are being qualified.
- [x] T5 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - qualify Keep warm per host. Verify same-prefix renewal, bounded writes, native outcome and no tool or chat activity. Show the unavailable state when any required proof is missing (AC-03, AC-05, AC-06, AC-08).
      Evidence: `go test ./plugins/vh-adlc-cockpit/internal/policy` verified the renewal window, request cap, matched prefix and provider receipt, bounded writes, and absence of tool, workspace and turn side effects in the fixture. The [qualification record](../../tests/vh-adlc/cockpit/README.md#keep-warm-qualification) lists the evidence missing from both desktop hosts. Both views keep Observe selected and explain why Keep warm is unavailable.
- [x] T6 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - qualify Compact when idle per host. Verify one completed compaction, correct work continuation, native history recovery and cancellation or manual guidance where applicable (AC-04, AC-05, AC-06, AC-08).
      Evidence: `codex-compact-trial.py` observed one manual native completion, exact-ID resume, available original history and a matching continuation. The fixture checks trigger selection, missed windows, completion and known versus unavailable context size. Both desktop panes give manual `/compact` guidance. The [qualification record](../../tests/vh-adlc/cockpit/README.md#compaction-qualification) lists the evidence still needed to allow automatic compaction.
- [x] T7 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - run matched usage and continuation trials. Verify measured eligibility for ordinary and extra-usage offers and that ineligible or inconclusive results show the reason (AC-07, AC-08).
      Evidence: `codex-compact-trial.py --compare` verified both continuations and recorded the cost of a no-return case in diagnostic tokens. The [matched usage record](../../tests/vh-adlc/cockpit/README.md#matched-usage) reports the shorter and longer trials. `TestUsageOfferUsesGoverningAccountsAndCountsPreparation` verified ordinary, higher-usage and inconclusive decisions, including lower raw tokens with higher quota usage. The native samples lack attributable quota or billing evidence, so Observe remains selected.
- [x] T9 `plugins/vh-adlc-cockpit/` and `tests/vh-adlc/cockpit/` - check that an eligible higher-usage policy starts in Observe, discloses the measured time and usage differences, and dispatches only after separate owner consent for the exact session and policy. Exercise dismissal and rearm (AC-05, AC-06, AC-07).
      Evidence: `go test -race ./plugins/vh-adlc-cockpit/internal/policy` verified two distinct native-adapter fixture challenges for an eligible higher-usage offer. The second showed time saved and the full measured usage difference with its source and unit, including preparation. Ordinary approval alone, dismissal, automatic approval, an existing grant, and expired or misbound responses left the fixture in Observe. Changed terms and reconnect required fresh consent. Neither tested desktop has a qualified live offer.
- [x] T8 `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json`, `.github/workflows/release.yml`, `.goreleaser.yml`, `docs/get-started/installation.md`, `docs/reference/compatibility.md` and `tests/vh-adlc/` - verify isolated marketplace installs on both native desktops, build the release artifacts, and check upgrade, rollback, removal, help and resumed core vh-adlc work (AC-01, AC-06, AC-08).
      Evidence: The [package verification](../../tests/vh-adlc/cockpit/README.md#optional-package-verification) records desktop opening from version 0.1.1 in disposable chats, matched session IDs, CLI package lifecycle checks, and four signed snapshot checksums. The extracted Linux binary showed cockpit help and answered the core `vh-adlc next` request.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-11 | R-1 | spec | `b48600628141c70146e4752574936b5cc7fd7e35` | claude-opus-5.5 | procedural | Advisory pass via GitHub Copilot. Five should-fix findings and one nit. |
| 2026-12-12 | R-1 | spec | `1339d171aecd3668fe001a4f877301496eb35f28` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-2 | spec | `08c13acd79b1707e69305dc6ad225a2bbe3c78df` | gpt-6.2-sol | procedural | Advisory pass. Eight should-fix findings. |
| 2026-12-12 | R-2 | spec | `e451ba085013d2b6b65606ff49a6d4b5c29b2923` | n/a | n/a | accepted by owner |
| 2026-12-13 | R-3 | implementation | `b5bf47a655675261603e0258fdead65f41b2a976` | gpt-6.2-sol | procedural | The Linux reviewer could not verify the native desktop checks. Five policy criteria lack native proof, and installed help omitted the policy names. |
| 2026-12-13 | R-4 | implementation | `c0140e5c598526311aa0446798d0c07569516aff` | gpt-6.2-sol | procedural | The revised help passed. Desktop verification remains open, and policy availability lacked source and age. |
| 2026-12-14 | R-5 | implementation | `7ee8edf4d9ec6279a640f7023f4c37df573c024c` | gpt-6.2-sol | procedural | The policy source and age regressions passed in the browser and Claude mod tests. Native desktop and automatic policy checks remain open. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design > Overview; Design > Host support at the start of this draft (Codex desktop row); Acceptance Criteria AC-06; Test Plan AC-06
EVIDENCE: Design says "Idle commands require owner confirmation through a host or local control that the agent cannot exercise on the owner's behalf" and names the Codex in-app browser as the route for the panel. The cited Browser documentation (https://learn.chatgpt.com/docs/browser, "Computer Use in the browser") says: "Computer Use lets ChatGPT Work or Codex operate the built-in browser directly. The selected experience can open pages, click, type, inspect rendered state". The agent also opens the page, so it holds the "ephemeral per-launch access" credential. Claude's mods overview says Claude "can install and hot reload" a mod in the session, and that a mod can "submit a prompt as if you had typed it". The document names no control on Codex desktop that the agent cannot operate. An implementer who puts the arm and confirm buttons in the browser panel lets the agent arm metered renewals or a lossy compaction for the owner. The AC-06 row would then fail on Codex. Either the boundary is broken, or the Codex "Candidate" for Compact when idle cannot be met.
PROPOSAL: For each host, name the consent surface and why the agent cannot drive it. On Codex desktop, this could be an OS dialog or a host approval prompt outside the built-in browser. If no such surface exists, mark Codex idle actions unavailable and say so in the Owner summary and the host table.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Idle policies (Keep warm); Test Plan AC-03; Acceptance Criteria AC-03
EVIDENCE: The Keep warm rules require that the action "reads and renews the same prefix using the same session, model and provider" and is constrained to "renewal without tools". The AC-03 row says "Verify the request carries no tools". The cited Claude prompt caching page says: "Prompt caching covers the full prefix: `tools`, `system`, and `messages` (in that order)" and "Cache hits require 100 percent identical prompt segments". A Claude Code session's prefix includes its tool definitions, so a request that carries no tools cannot read that prefix. Keep warm also says to "Stop on a miss, cache write". When the breakpoint moves forward, a successful renewal usually writes the small appended suffix. Read literally, the proof fails a correct same-prefix renewal, and the stop rule ends the policy after its first success.
PROPOSAL: Change "no tools" to "the same tool definitions with tool use disabled or rejected, and no tool executed". Define a renewal as a full read of the prior prefix, with any write limited to the appended suffix, and stop only on a prefix miss or a write that exceeds that suffix.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-05; Test Plan AC-05, AC-06; Design > Idle policies ("Disable/uninstall withdraws consent and stops the adapter")
EVIDENCE: AC-05 promises "Disable and uninstall stop future dispatch". The AC-05 row races activity, approvals, controllers and reconnects but never disables or uninstalls while a policy is armed. The AC-06 row checks "Upgrade and uninstall the plugin, exercise global stop and reset" only for continued core vh-adlc use. On Codex, the design may start a separate loopback renderer, and uninstalling a Codex plugin runs no plugin code. Such a process could keep sending App Server compaction or renewal requests after removal, and both rows would still pass.
PROPOSAL: Add an AC-05 proof step on each host: arm a policy, disable it and then uninstall it with an idle period due, and observe that no further host request or receipt appears. In Design, name the mechanism that stops any detached process.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background; Design > Idle policies (Compact when idle, storage paragraph); Acceptance Criteria AC-04
EVIDENCE: Background says "Preserve the active session's existing handoff references through compaction when available", and Compact when idle says "Preserve references to the vh-adlc work item, current branch and next known action outside the model context." `plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md` says "Use no tools", says it returns one Markdown block in the reply, and says "The user chooses whether and where to save the note". It stores no reference outside the context. The storage paragraph then says "Store only bound session identifiers, policy state, structured counters and outcomes", which leaves out the work item, branch and next action. One implementer would store those references in cockpit state, and another would store nothing. AC-04's continuity result ("can continue its vh-adlc work") depends on which one is built.
PROPOSAL: State where the work item, branch and next action come from, for example the binary's `next` or `fresh` output or the Git checkout, and add them to the stored fields. Otherwise, drop the preservation requirement and rely on native history.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-07; Design > Measuring whether it helps; Context > Owner summary
EVIDENCE: AC-07 reads "a matched comparison shows whether the maintenance action and next turn together reduce usage or latency". It is a report criterion, and the standard warns that "A criterion whose subject is a report ... can go green while the problem remains." No rule says what happens to a policy/host combination whose comparison shows higher total usage or lost continuity. A Keep warm that costs the user more than it saves would still ship and be offered.
PROPOSAL: Add an end state: a policy/host combination is offered only when its matched comparison shows a net benefit without lost continuity. Otherwise it stays unavailable and shows the measured reason. Summarize that rule in the Owner summary.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design > Host support at the start of this draft; Sources (mods entry)
EVIDENCE: The document says "Claude documents native panes through mods and calls the module API early access", and Sources lists an "early-access hook API". The cited changelog (https://claude.com/changelog/claude-code-mods) is marked "Generally available Oct 1, 2026". The mods overview refers to early access only in the past ("If you set `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS` during early access, remove it") and says mods work in "the Code tab of the Claude Desktop app ... from v2.1.286".
PROPOSAL: Describe mods as generally available. Cite the mods overview and the minimum desktop version.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design > Overview and Host support; AC-01 and AC-05; Test Plan AC-01 and AC-05
EVIDENCE: `docs/specs/session-cockpit.md:50-51,62,73` requires exact-chat binding and authorizes actions against the bound root. The Codex schema generated by CLI 0.167.2 describes `sessionId` as shared by threads in the same session tree. Codex desktop supports conversation forks, and compaction takes a `threadId`. Treating the tree root as the action target can compact the original chat while the owner is looking at a fork. The two-chat proof can pass with unrelated roots. [Codex App Server](https://learn.chatgpt.com/docs/app-server#start-or-resume-a-thread) · [Codex desktop changelog](https://learn.chatgpt.com/docs/changelog#codex-app-26212)
PROPOSAL: Bind the view, approval and dispatch to the exact host-attested conversation ID. Test switching and reconnecting between an original chat and its user-created fork, and verify that neither chat inherits the other's consent or control target.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Overview and Idle policies; AC-05 through AC-07; Test Plan AC-06 and AC-07
EVIDENCE: `docs/specs/session-cockpit.md:64,83-85` requires a human decision through native host approval. Claude Code documents that a permission hook can decide on the user's behalf. Codex documents automatic agent review of eligible approval prompts. The proof attempts to arm from agent and viewer surfaces, but it does not check whether an automatic decision on the native approval path can be mistaken for the owner's confirmation. [Claude Code permission hooks](https://code.claude.com/docs/en/hooks#permissionrequest) · [Codex automatic approval reviews](https://learn.chatgpt.com/docs/changelog#automatic-approval-reviews)
PROPOSAL: Require the adapter to distinguish an actual owner decision from automatic approvals and existing grants for both ordinary and extra-usage consent. Add that negative case to each host's qualification and leave the action unavailable where the distinction cannot be established.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Goal; Context > Owner summary; Scope; Design > Host support; AC-03 and AC-04; Test Plan AC-03 and AC-04; Tasks T1, T5 and T6
EVIDENCE: `docs/specs/session-cockpit.md:6,49-51` promises a choice about idle cache or context, and every automatic route in the desktop matrix is conditional. AC-04 runs only on enabled adapters, so its native proof can be empty even after Keep warm is demonstrated on Claude. The draft gives no release decision for the case where a required idle policy qualifies on neither desktop.
PROPOSAL: State which idle policies must work on at least one named desktop configuration for this release. If a required route fails qualification, return that scope decision to the owner before accepting an unavailable control as completion.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design > Idle policies; AC-05 and AC-06; Test Plan AC-05 and AC-06
EVIDENCE: `docs/specs/session-cockpit.md:89-93` limits compaction to once per idle period, forbids a second action while an outcome is unknown, and lets the owner clear local receipts. If a host accepts compaction just before the acknowledgement is lost, clearing the pending receipt and rearming can leave a new controller with no record of the first attempt. The test plan exercises lost acknowledgement and reset separately.
PROPOSAL: Define how reset preserves the no-repeat guarantee until the host establishes the earlier outcome or a fresh, safe idle period. Test a host-accepted request followed by lost acknowledgement, reset and explicit rearm in the same idle period.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Owner summary; Design > Idle policies and Measuring whether it helps; AC-07; Test Plan AC-07
EVIDENCE: `docs/specs/session-cockpit.md:85,97-99,122,135` uses total usage to decide whether extra consent is required without selecting the controlling metric when token totals, estimated charges and plan quota differ. The cited trial reports one Claude route using 27,763 tokens versus 23,765 for ordinary resume while lowering the estimated charge. The same kind of disagreement can send a faster policy down different consent paths. [Stale-session cache trial](https://github.com/michielvha/vh-adlc/blob/4bd834093a012cd61efb792b63be5dbe34374eb6/docs/internal/analysis/session-resume-cache-trial.md#L61-L76)
PROPOSAL: Define the attributable usage metric that governs eligibility for each account mode, and show its unit and source in the offer. Test a comparison where token count and the governing billing or quota metric move in opposite directions.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design > Idle policies (Compact when idle); AC-04; Test Plan AC-04
EVIDENCE: `docs/specs/session-cockpit.md:89` allows elapsed-idle compaction only when authoritative expiry is unavailable. The AC-04 proof asks every enabled adapter to repeat both triggers, so a valid adapter that supports only the applicable trigger cannot execute the procedure as written. The row also checks completion and continuation without comparing context size where the host reports it.
PROPOSAL: Run each supported trigger on a qualified configuration and verify the alternative trigger is unavailable where its prerequisites are absent. Check the context delta when measurable and the explicit size-unavailable status otherwise.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design > Overview; AC-01 and AC-02; Test Plan AC-01 and AC-02
EVIDENCE: `docs/specs/session-cockpit.md:60` promises plan windows when the host reports them, and AC-01 requires users to distinguish unknown child activity. The proof supplies missing rate data and checks a completed child, but it supplies neither a known plan window nor an unknown child state. A panel that always hides plan usage or labels an unknown child as completed could pass.
PROPOSAL: Add known plan-window data and an unknown child state to the checks. Verify that usage appears with its source and age and that unknown activity stays distinct from a completed run.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design > Overview and Packaging and release; Test Plan AC-01, AC-02 and AC-06; Tasks T2, T3 and T8
EVIDENCE: `conventions/frontend-testing.md:10-14,26-33,81-109` requires a reproducible fixture, automated Playwright scenarios and a documented CI verification path for a browser interface. The proposed Codex browser route, fixture tasks and manual desktop journeys in `docs/specs/session-cockpit.md:64,129-134,141-142,148` can all be completed without running the built renderer through that path.
PROPOSAL: If the Codex route uses a browser renderer, require a deterministic fixture and an automated suite against the bundled renderer in CI. Keep the native desktop journey as proof of in-app placement and host binding.

### R-3

CRITERION: AC-01 Users can open a graphical cockpit beside the current conversation in both Codex desktop and Claude Code desktop, keep the composer in view, and distinguish running, waiting and unknown child activity. Switching chats preserves an accurate session binding and isolates unrelated chat data.
VERDICT: not verified
EVIDENCE: `codex-launch.mjs` passed against two disposable threads created by the real Codex App Server, and `claude plugin test` passed with synthetic host data. The documented native desktop journey requires both desktop clients. This Linux review could not observe composer placement or switching chats in either installed desktop client.

CRITERION: AC-02 Users can inspect the current session's context, cache and policy capabilities with their source and age. Missing, estimated and stale values remain distinguishable. The child-agent tree and timeline stay readable when the pane gets narrower.
VERDICT: not verified
EVIDENCE: `node tests/vh-adlc/cockpit/observe-browser.mjs` passed at widths of 320 and 960 pixels in Chromium and Firefox. The fixture distinguished reported, estimated, stale and unavailable readings and checked tree and timeline layout. The documented native desktop telemetry and resize checks could not run on this Linux host.

CRITERION: AC-03 With Keep warm enabled, an eligible idle session receives a bounded, verified same-prefix renewal. Observe, an unqualified host or session, a failed renewal, and exhausted budgets result in no further automatic requests.
VERDICT: untested
EVIDENCE: `go test -mod=readonly -race -count=1 -v ./plugins/vh-adlc-cockpit/...` passed the renewal and attempt-limit cases with a fixture host. Both shipped views leave Keep warm unavailable. The fixture supplies the prefix and renewal receipt itself, so no check established that an installed adapter renews the same prefix without tools, workspace access or an extra turn.

CRITERION: AC-04 With Compact when idle enabled, an eligible session is compacted once in the idle period and can continue its vh-adlc work. The user can inspect the status and recover native history.
VERDICT: untested
EVIDENCE: The cockpit race suite passed the fixture cases for idle triggers, receipt completion and repeat prevention. Both shipped views leave automatic compaction unavailable. The native compaction trial calls the host directly, so it cannot establish that the installed cockpit dispatches once, displays the outcome and preserves continuation and history.

CRITERION: AC-05 Only the explicitly selected session can be affected. Concurrent, busy, pending-approval, uncertain and unsupported sessions retain their correct state and receive no duplicate automatic action. Disable and uninstall stop future dispatch.
VERDICT: untested
EVIDENCE: The cockpit race suite passed exact-session, concurrent submission, preflight, lost acknowledgement, disable and removal cases using a fixture host. The fixture supplies the lifecycle flags and atomic submission check. Neither installed adapter can be armed, so there is no native test of disable or uninstall while a request is due.

CRITERION: AC-06 The installed cockpit uses local session metadata, keeps policy changes under owner control, rejects unauthenticated or foreign-origin requests to any local renderer, and clears optional state on request. The core vh-adlc workflow and its permissions remain intact through cockpit install, upgrade and removal.
VERDICT: untested
EVIDENCE: The Go handler tests rejected missing, wrong and expired credentials, foreign origins and writes. Disposable Codex and Claude CLI profiles kept core vh-adlc enabled through cockpit install, upgrade and removal. GoReleaser produced four archives whose signed checksums verified with a disposable key. The extracted Linux binary answered `vh-adlc next`. Owner consent, global stop and reset ran only against the policy fixture. Those checks cannot establish the installed owner controls, state clearing or native workflow permissions.

CRITERION: AC-07 Observe remains the default. An idle action is offered only when a matched comparison preserves work continuity and shows lower total usage or a faster first useful response than Observe. A faster action with higher usage stays off until the owner sees the measured time and usage differences and gives a separate, explicit opt-in for that session and policy. The cockpit explains unavailable results.
VERDICT: untested
EVIDENCE: The browser fixture showed Observe and unavailable actions. The cockpit race suite passed the governing-meter comparison and separate-consent cases with synthetic readings. The installed adapters expose no native offer or consent flow, and the repository's native comparison script measures diagnostic tokens. No check establishes the installed path from attributable usage and successful continuation through disclosure and owner confirmation.

CRITERION: AC-08 The installed help and UI use the glossary terms with the same meaning, identify the two policies as alternatives and show a useful manual route when the host lacks a verified automatic control.
VERDICT: not met
EVIDENCE: `vh-adlc cockpit --help` from the exact-commit Linux snapshot printed launcher syntax and flags without naming Observe, Keep warm or Compact when idle. The packaged Codex skill help also omitted both policy names. The UI fixtures showed the policy names and manual `/compact` guidance, but the help check asserts only the launcher name, deep link, read-only description and event flag.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Codex marketplace package, `plugins/vh-adlc-cockpit/plugin.json`
EVIDENCE: In an isolated Codex CLI 0.167.2 profile, `codex plugin list` reported version `0.1.0` before upgrade and `local` after installing the reviewed package. The cached manifest contained `0.1.1`. A version-bumped fixture also appeared as `local`, so the plugin list cannot confirm which cockpit version is installed.
PROPOSAL: Declare the version in the manifest Codex reads and assert the reported version in the marketplace upgrade check.

### R-4

CRITERION: AC-01 Users can open a graphical cockpit beside the current conversation in both Codex desktop and Claude Code desktop, keep the composer in view, and distinguish running, waiting and unknown child activity. Switching chats preserves an accurate session binding and isolates unrelated chat data.
VERDICT: not verified
EVIDENCE: `codex-launch.mjs` passed in Chromium with two disposable threads from the real Codex App Server and injected child events. `claude plugin test` passed with synthetic host data. The Linux reviewer environment lacked both desktop clients for the documented marketplace launch, composer placement and chat-switch checks.

CRITERION: AC-02 Users can inspect the current session's context, cache and policy capabilities with their source and age. Missing, estimated and stale values remain distinguishable. The child-agent tree and timeline stay readable when the pane gets narrower.
VERDICT: not met
EVIDENCE: `observe-browser.mjs` passed in Chromium and Firefox at widths of 320 and 960 pixels. The rendered panel showed source and age for context and cache readings. Its policy rows showed availability and reasons but omitted the source and age of the capability decisions. The shared policy projection in `plugins/vh-adlc-cockpit/claude/hooks/observe.js:155` supplies neither field to either shipped renderer.

CRITERION: AC-03 With Keep warm enabled, an eligible idle session receives a bounded, verified same-prefix renewal. Observe, an unqualified host or session, a failed renewal, and exhausted budgets result in no further automatic requests.
VERDICT: untested
EVIDENCE: `go test -mod=readonly -race -count=1 -v ./plugins/vh-adlc-cockpit/...` passed the renewal window, request cap and receipt validation checks. The fixture supplies the prefix and receipt. Neither shipped adapter exposes an enabled Keep warm path that could demonstrate a bounded native renewal.

CRITERION: AC-04 With Compact when idle enabled, an eligible session is compacted once in the idle period and can continue its vh-adlc work. The user can inspect the status and recover native history.
VERDICT: untested
EVIDENCE: The cockpit race suite passed the idle trigger, duplicate prevention, completion and history checks with a fixture host. The repository's native trial submits compaction directly to App Server, so it cannot establish that the installed cockpit dispatches once, displays the outcome and preserves continuation and history.

CRITERION: AC-05 Only the explicitly selected session can be affected. Concurrent, busy, pending-approval, uncertain and unsupported sessions retain their correct state and receive no duplicate automatic action. Disable and uninstall stop future dispatch.
VERDICT: untested
EVIDENCE: The cockpit race suite passed exact-session, concurrent submission, preflight, lost acknowledgement, disable and removal cases. The fixture supplies the lifecycle signals and atomic submission check. Neither shipped adapter can be armed for the native disable and uninstall checks while an action is due.

CRITERION: AC-06 The installed cockpit uses local session metadata, keeps policy changes under owner control, rejects unauthenticated or foreign-origin requests to any local renderer, and clears optional state on request. The core vh-adlc workflow and its permissions remain intact through cockpit install, upgrade and removal.
VERDICT: untested
EVIDENCE: The Go handler tests passed the credential, origin, expiry and read-only checks. Disposable Codex and Claude CLI profiles upgraded the cockpit from 0.1.1 to 0.1.2 and retained the enabled core plugin after removal. The built binary answered `vh-adlc next` with the detached-checkout decision. Owner consent, global stop and reset ran only against the fixture, and core workflow permissions were not exercised in either desktop client.

CRITERION: AC-07 Observe remains the default. An idle action is offered only when a matched comparison preserves work continuity and shows lower total usage or a faster first useful response than Observe. A faster action with higher usage stays off until the owner sees the measured time and usage differences and gives a separate, explicit opt-in for that session and policy. The cockpit explains unavailable results.
VERDICT: untested
EVIDENCE: The browser run showed Observe selected and explained the unavailable policies. The cockpit race suite passed governing-meter comparisons and separate consent with synthetic readings. The shipped adapters expose no native offer flow, and the repository's native comparison records diagnostic tokens. No check covers the installed path from attributable usage and successful continuation through disclosure and owner confirmation.

CRITERION: AC-08 The installed help and UI use the glossary terms with the same meaning, identify the two policies as alternatives and show a useful manual route when the host lacks a verified automatic control.
VERDICT: not verified
EVIDENCE: The updated help checks failed against the earlier source and passed at the target. The built `vh-adlc cockpit --help` and the installed Codex 0.1.2 skill named all three modes and gave `/compact` guidance. The rendered browser fixture showed Observe selected, both alternatives unavailable and the manual command. The Linux reviewer environment lacked both desktop clients for the documented inspection of the installed help and panes.

### R-5

CRITERION: AC-01 Users can open a graphical cockpit beside the current conversation in both Codex desktop and Claude Code desktop, keep the composer in view, and distinguish running, waiting and unknown child activity. Switching chats preserves an accurate session binding and isolates unrelated chat data.
VERDICT: not verified
EVIDENCE: `codex-launch.mjs` passed in Chromium with two disposable threads from the real Codex App Server and injected child events. `claude plugin test` passed the simulated pane launch and chat switch. Neither desktop client was available to run the marketplace launch, composer placement and native chat switch checks.

CRITERION: AC-02 Users can inspect the current session's context, cache and policy capabilities with their source and age. Missing, estimated and stale values remain distinguishable. The child-agent tree and timeline stay readable when the pane gets narrower.
VERDICT: not verified
EVIDENCE: `observe-browser.mjs` passed in Chromium and Firefox at widths of 320 and 960 pixels. The captures showed distinct missing, estimated and stale readings, the policy source and its one-second age, and readable tree and timeline layouts. The Claude mod render test showed policy source and age and cleared both during a chat switch. Both regressions failed when the prior renderers were restored in scratch copies. Neither desktop client was available for the native telemetry, resize and reconnect checks.

CRITERION: AC-03 With Keep warm enabled, an eligible idle session receives a bounded, verified same-prefix renewal. Observe, an unqualified host or session, a failed renewal, and exhausted budgets result in no further automatic requests.
VERDICT: untested
EVIDENCE: `go test -mod=readonly -race -count=1 -v ./plugins/vh-adlc-cockpit/...` passed the renewal window, request cap and receipt validation checks. The fixture supplied the prefix identity and renewal receipt. The installed adapters offer no enabled path for checking a bounded renewal against the native session.

CRITERION: AC-04 With Compact when idle enabled, an eligible session is compacted once in the idle period and can continue its vh-adlc work. The user can inspect the status and recover native history.
VERDICT: untested
EVIDENCE: The cockpit race suite passed the trigger, duplicate prevention, completion and history checks with a fixture host. `codex-compact-trial.py` submits a manual request directly to App Server. No check exercises automatic dispatch, displayed completion and recovery through the installed cockpit.

CRITERION: AC-05 Only the explicitly selected session can be affected. Concurrent, busy, pending-approval, uncertain and unsupported sessions retain their correct state and receive no duplicate automatic action. Disable and uninstall stop future dispatch.
VERDICT: untested
EVIDENCE: The cockpit race suite passed exact-session, concurrent submission, preflight, lost acknowledgement, disable and removal checks. The fixture supplied the lifecycle signals and atomic submission check. Neither installed adapter can be armed for the due-action disable and uninstall scenarios.

CRITERION: AC-06 The installed cockpit uses local session metadata, keeps policy changes under owner control, rejects unauthenticated or foreign-origin requests to any local renderer, and clears optional state on request. The core vh-adlc workflow and its permissions remain intact through cockpit install, upgrade and removal.
VERDICT: untested
EVIDENCE: The Go handler tests passed the credential, origin, expiry and read-only checks. Disposable Codex and Claude CLI profiles upgraded to cockpit 0.1.2 and retained the enabled core plugin after removal. The rebuilt binary returned the expected detached-checkout decision from `vh-adlc next`. Owner consent and reset ran only against the fixture, and the CLI lifecycle checks did not exercise a core workflow with its desktop permissions.

CRITERION: AC-07 Observe remains the default. An idle action is offered only when a matched comparison preserves work continuity and shows lower total usage or a faster first useful response than Observe. A faster action with higher usage stays off until the owner sees the measured time and usage differences and gives a separate, explicit opt-in for that session and policy. The cockpit explains unavailable results.
VERDICT: untested
EVIDENCE: The browser fixture showed Observe selected and explained unavailable policies. The cockpit race suite passed governing-meter comparisons, disclosure and separate consent with synthetic readings. The installed adapters have no offer flow to check from attributable usage and successful continuation through disclosure and owner confirmation.

CRITERION: AC-08 The installed help and UI use the glossary terms with the same meaning, identify the two policies as alternatives and show a useful manual route when the host lacks a verified automatic control.
VERDICT: not verified
EVIDENCE: `TestCockpitHelpInCoreBinary` passed. The rebuilt `vh-adlc cockpit --help` and the installed Codex 0.1.2 skill named all three modes and gave `/compact` guidance. The browser fixture showed both alternatives as unavailable and displayed the manual route. Neither desktop client was available for the installed help and pane inspection.

## Sources

- [vh-adlc support matrix at the assessed revision](https://github.com/michielvha/vh-adlc/blob/5d70d8a6101d9e62f81ede3c57fc3693dac4fb5a/docs/reference/compatibility.md#support-matrix). In-scope host variants and the distinction between historical, partial and unsupported runs.
- [Mortitech Cockpit source at a06bbe0](https://github.com/mortitech/agent-plugins/tree/a06bbe0faa272bf4162fe9d7d887634a56979147/cockpit). Reference for live metrics, panes, agent tree and opt-in cache renewal. The [upstream MIT license](https://github.com/mortitech/agent-plugins/blob/a06bbe0faa272bf4162fe9d7d887634a56979147/LICENSE) was checked at this revision.
- [Anthropic's mod examples](https://github.com/anthropics/claude-code/tree/main/mods) and [mods release announcement](https://claude.com/changelog/claude-code-mods). Native plugin UI and the generally available release.
- [Claude Code hooks](https://code.claude.com/docs/en/hooks) and [Claude Code execution model](https://code.claude.com/docs/en/how-claude-code-works). Host lifecycle, native compaction and hook events.
- [Claude prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [price factors](https://platform.claude.com/docs/en/about-claude/pricing). Provider cache lifetimes, renewal and model-dependent read/write charges.
- [Codex in-app browser release note](https://learn.chatgpt.com/docs/changelog#browser-use-in-the-codex-app) and [Browser documentation](https://learn.chatgpt.com/docs/browser). OpenAI's documented route for opening local pages from a Codex desktop session.
- [Codex App Server](https://learn.chatgpt.com/docs/app-server). Connected thread operations, usage notifications, status and asynchronous compaction completion.
- [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching). Model-specific retention and cache usage. API retention alone does not establish behaviour for a Codex session.
- [VS Code context management](https://code.visualstudio.com/docs/agents/concepts/context) and [chat participant API](https://code.visualstudio.com/api/extension-guides/ai/chat). Native chat compaction and Local extension capability boundary.
- [Antigravity compact command](https://antigravity.google/docs/commands/compact/) and [SDK sessions](https://antigravity.google/docs/sdk/sessions/). Native command and SDK context threshold for SDK-managed sessions.
