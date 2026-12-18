# Maintenance: Stop repeated Goal continuation reports

## Definition

- Outcome: prevent the repeated unchanged final replies observed in the December 18 workstream #179 session.
- Preserved contract: the owner chooses the workstream, Goal objective and pause. The orchestrator follows the existing admission, capacity, permission, status-pass and close-out rules. The host owns Goal state and its completion and blocked-audit rules.
- Task base: `f0dafd87ab8707ae4c39020a1a87b12100149e4e`.
- Affected paths: the orchestration skill, its reference, `docs/concepts/orchestration.md` and `tests/vh-adlc/orchestration-goal-no-progress.test.ts`.
- Verification inputs: the four affected paths, `tests/vh-adlc/check.test.ts` and the existing orchestration specification and amendment sources it reads.
- Proposed change: explicit automatic-continuation procedure, live state and progress classification, deduplicated automatic reports, host-defined blocked audit and pause handling. Keep the full table in the ledger and answer explicit owner status requests.
- Required checks: the new package guidance checks fail against the previous rules and pass against the correction. Existing orchestration reference, authority and pinned guide checks pass. Independent maintenance review of the exact source commit.

## Evidence

The user paused workstream #179 after a series of automatic continuation turns. The previous replies repeated the same publication and investigation status, without any new artifact, authoritative observation, live wait or Goal status change. They did not execute the host's blocked audit despite the continuation context explicitly requiring it. The native Goal readback confirmed `paused` on the existing objective; this repair did not resume it.

The published orchestration reference at `f0dafd87` had no native Goal continuation section or distinction between a requested status report and repeated automatic status reports. It required a table after every status pass. The host's own continuation context already required the blocked audit, so the observed failure is agent compliance with that contract. The source of the native scheduler is outside this plugin. The plugin correction adds a narrow procedural guard and regression checks for the packaged instructions. Those checks cannot prove a native model will always obey the instructions.

The new guidance checks failed against the previous source (0 pass, 3 fail), then passed after the correction (3 pass, 14 assertions). The existing focused reference, authority and guide checks passed (24 tests, 198 assertions). The main Goal remained paused throughout; no live automatic continuation trial was run.

## Reviews

### R-1

Target: `21198e6133c50b7019a0af2f9afe85f0618894a2`
Model: unknown (reported)
Isolation: separate native read-only review context.

```text
MODEL: unknown

FINDING: The unavailable Goal-status fallback contradicts the requirement to end only after a successful blocked-status transition. Explicitly distinguish those outcomes and preserve a single actionable owner-stop request.

FINDING: Clarify that unchanged permission-prompt reports remain visible in the ledger while new or changed prompts reach the owner.

Independent verification passed all 27 focused tests and 212 assertions. Native runtime behavior remains untested.
```

Both findings applied. The fallback separates a successful verified status update from an unavailable or refused operation, retains the concrete error, avoids repeated refusals or requests, and does not establish a work blocker if independent work remains. A new or changed permission prompt is reported immediately and unchanged prompts stay visible in the ledger. Applying the amended test file to a disposable export of `21198e61` failed both new checks for their respective missing clauses (3 pass, 2 fail). On the corrected source all 5 tests, 18 assertions passed. The existing 24 tests, 198 assertions passed. The recheck is pending.

## State

Local correction under verification. Shared publication and a native runtime trial remain pending.
