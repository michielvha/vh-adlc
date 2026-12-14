# Attest the model that served the Codex review turn

## Definition

Outcome: Fix the model attestation failure that left the cleanup implementation review pending during [#317](https://github.com/michielvha/vh-adlc/issues/317).

Preserved contract: The command route in [the review protocol](../../../plugins/vh-adlc/references/review-protocol.md#routes) checks that the served model matches the requested model. Missing or conflicting review-turn models continue to leave the review pending.

Task base: `e415f53eb387cbe41313561f43fb424a06b67170`.

Affected paths: `plugins/vh-adlc/scripts/loop/review-route.ts`, `tests/vh-adlc/loop/review-route.test.ts`, both vh-adlc plugin manifests and this record.

Verification inputs: The locked vh-adlc binary, Bun, Git, the review route's process boundary and repository conventions at `bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

Proposed change: Read the model from typed `turn_context` payloads in the matching Codex session log. Other events can record models for auxiliary activity and do not attest a review turn. Preserve ambiguity when two turn contexts name different models. Increase both plugin manifests by a patch version.

Required checks: Observe the new regression tests fail before the parser change and pass afterward. Run `bun test tests/vh-adlc/loop/review-route.test.ts --timeout 20000`, the manifest and marketplace tests, and `git diff --check`. Obtain an independent maintenance review.

## Evidence

In the authorized review of `fedc078f0f24a4ef7e767a88a1f689ff53b23aed`, the matching Codex session recorded only `gpt-6.2-sol` in `turn_context`. The old scan also counted `codex-auto-review` from an `event_msg` and returned a multiple-model error. Only event types and model names were extracted for diagnosis.

With the old parser, the fixture that mixed a review-turn model with approval-checker metadata failed attestation. The fixture with approval-checker metadata alone incorrectly attested. Both assertions failed. The control for two different review-turn models already passed.

On the candidate, all 84 review-route tests passed with 199 assertions. All five manifest and marketplace tests passed, including the paired 0.54.3 manifests. The diff check passed.

## Reviews

### R-1

Target: `59b406ca7fa741204ae07d5a3fa8f4ecac130aa1`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

The independent reviewer reproduced both failures against the base parser and passed all three
attestation cases against the candidate. The reviewer passed all five manifest and marketplace
checks. An existing HOME-unset fixture failed with an empty synthetic home and passed when
rerun with a synthetic `.ssh` directory. The author observed all 84 review-route tests pass in
one run.

## State

Locally complete. The independently reviewed source and Definition still match the candidate.
