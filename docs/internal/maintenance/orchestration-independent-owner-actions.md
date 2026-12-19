# Maintenance: Continue independent owner-directed actions

## Definition

- Outcome: keep authorized local work moving when another action in the same owner message is held, using the existing host model and permission settings.
- Preserved contract: each action retains its own authority, applicable gates and dependencies. A paused Goal stays paused. The orchestrator cannot infer publication or deployment authority, bypass a permission decision or change feature status.
- Task base: `f609b5bf4fa60bbcd770cee95007e4835dc95afc`.
- Affected paths: the orchestration skill and reference, the public orchestration guide, the existing no-progress test and the two plugin version manifests.
- Verification inputs: the packaged reference, skill, guide, package checker and orchestration no-progress test.
- Proposed change: apply the owner-directed procedure before a reply, check each action's current state and dependencies separately, and recover from an empty execution turn on the existing model. Report blockers per action and continue permitted independent work.
- Required checks: show the new package guidance checks fail against the old instructions and pass after the change. Run the package checker and retain independent review before declaring completion. Native host evidence distinguishes a recovered session from the package change's unverified runtime effect.

## Evidence

The December 19 incident followed a request combining delivery and further local implementation. Three completed native turns contained one final message each and zero tool calls. Their input context measured 380,270, 380,355 and 380,388 tokens, respectively. All three recorded zero reasoning tokens. The owner repeated the same request without making progress. A similar failure recurred at 179,317 input tokens after compaction and restoration of the owner's model, so context size alone cannot explain the behavior.

The native client trace for the fourth failure shows a successful Responses WebSocket connection, an assistant message as the only output item, and `model_needs_follow_up=false` and `needs_follow_up=false`. No tool attempt or approval rejection occurred in that turn. Neither the workstream dispatcher nor an active Goal scheduled these owner turns. The existing owner-directed procedure from PR #367 was already present in the installed plugin. Its package tests assert the required text and cannot establish the model's compliance during a live turn. The underlying server inference decision is outside the plugin and remains unexplained.

A read-only diagnostic in the same session and configured model successfully ran two Git commands. The following owner-authorized local implementation turn isolated the next eligible action, began with repository and feature-state checks, and continued the work. It recorded acceptance, passed both applicable gates, claimed the local feature branch and started implementation. No model or reasoning-effort change was needed for either recovery turn. The separate delivery remained pending.

The harm is interrupted work and repeated owner prompts and token usage. The simplest effective recovery observed is one concrete, permitted next-action check followed by execution of the independent task on the selected model. The correction makes that behavior explicit in the existing procedure; it adds no automatic retries or new runtime services. It does not repair or prove the behavior of the remote inference service. The same-model recovery was observed before the package change.

The new focused checks initially failed against the old instructions (5 passing, 2 failing). A subsequent package run detected an en dash in the new text; it was removed before the final run. The final `bun test tests/vh-adlc/orchestration-goal-no-progress.test.ts tests/vh-adlc/check.test.ts` passed 104 tests and 530 assertions. `git diff --check` passed. These checks cover the changed package instructions and existing orchestration contracts.

## Reviews

### R-1

Target: `ccc41133a91e1111dd1de6065203c1656063183e`.
Model: unknown (Codex, GPT-6 family; exact ID unavailable).
Isolation: independent read-only review context.

```text
**NO FINDINGS**

Reviewed commit `ccc41133` against the requested base and verified the engineering pin. Independent action gating, permission boundaries, selected-model recovery and the unverified inference cause are handled correctly.

- Tests passed with 104 tests and 530 assertions.
- `git diff --check` passed.
- No changes made.
```

## State

The local package correction passed its focused verification and independent review. The live workstream also resumed on its configured model and was observed creating storage source and migration files. That recovery predates this candidate. The native inference cause and installed-package runtime behavior remain unverified. No plugin installation or release is included in this repair.
