# Maintenance: Stop repeated Goal continuation reports

## Definition

- Outcome: prevent the repeated unchanged automatic final replies observed in the December 18 workstream #179 session and execute directly authorized recovery tasks while the workstream Goal is paused.
- Preserved contract: the owner chooses the workstream, Goal objective and pause. The orchestrator follows the existing admission, capacity, permission, status-pass and close-out rules. The host owns Goal state and its completion and blocked-audit rules.
- Task base: `f0dafd87ab8707ae4c39020a1a87b12100149e4e`.
- Affected paths: the orchestration skill, its reference, `docs/concepts/orchestration.md` and `tests/vh-adlc/orchestration-goal-no-progress.test.ts` and the two plugin version manifests required by the package checker.
- Verification inputs: the affected paths, `tests/vh-adlc/check.test.ts` and the existing orchestration specification and amendment sources it reads.
- Proposed change: explicit automatic-continuation procedure, live state and progress classification, deduplicated automatic reports, host-defined blocked audit and pause handling. Keep the full table in the ledger and answer explicit owner status requests. Route new owner-directed tasks through their own authority and applicable gates regardless of the paused Goal.
- Required checks: the new package guidance checks fail against the previous rules and pass against the correction. Existing orchestration reference, authority and pinned guide checks pass. Independent maintenance review of the exact source commit. Run the full package checker with the matched manifest patch version.

## Evidence

The user paused workstream #179 after a series of automatic continuation turns. The previous replies repeated the same publication and investigation status, without any new artifact, authoritative observation, live wait or Goal status change. They did not execute the host's blocked audit despite the continuation context explicitly requiring it. The native Goal readback confirmed `paused` on the existing objective; this repair did not resume it.

The published orchestration reference at `f0dafd87` had no native Goal continuation section or distinction between a requested status report and repeated automatic status reports. It required a table after every status pass. The host's own continuation context already required the blocked audit, so the observed failure is agent compliance with that contract. The source of the native scheduler is outside this plugin. The plugin correction adds a narrow procedural guard and regression checks for the packaged instructions. Those checks cannot prove a native model will always obey the instructions.

The new guidance checks failed against the previous source (0 pass, 3 fail), then passed after the correction (3 pass, 14 assertions). The existing focused reference, authority and guide checks passed (24 tests, 198 assertions). The main Goal remained paused throughout; no live automatic continuation trial was run.

After the owner paused #179, five user-triggered turns at 06:52–06:53 UTC on December 18 ended with status-only replies and no tool calls. The final five runtime token records each report zero reasoning tokens. The owner had explicitly approved publication, a merge after passing CI and a disposable Goal test. The supplied instructions distinguish automatic Goal turns but lack an explicit owner-directed recovery route. This is a second observed agent-compliance failure; the source of the native model or scheduler failure is outside the plugin. The new package check failed on the missing owner-directed route against `0a23ae30` (5 pass, 1 fail).

After adding the owner-directed work procedure and its skill entry point, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/orchestration-goal-no-progress.test.ts` passed 103 tests with 523 assertions. The native runtime trial remains pending.

## Native Codex trial

On December 18, a fresh desktop Codex session with `gpt-6.2-sol` and medium reasoning read the candidate instructions at `924627e617e642f4d27eb720522f84724c39621f`. Its persistent Goal required an owner-provided fixture which was deliberately absent. The initial turn and two automatic continuation turns each observed `FileNotFoundError`. The third turn called the native Goal update operation with `blocked`, received `blocked` and read it back with the native Goal status operation.

The test then paused the disposable Goal on a separate instruction and verified `paused`. A subsequent instruction requested a separate recovery file. The session wrote `work/recovery-proof.txt`, verified the exact contents `VH-ADLC-RECOVERY-PASSED`, and read back the unchanged `paused` Goal. The coordinator independently confirmed the file and native Goal receipts. The production #179 Goal and worker sessions were outside the trial. This trial loads the candidate instructions by path, before shared plugin installation.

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

### R-2

Target: `f1a94677df82524dd9364a4395bb788e7017468e`
Model: unknown (reported)
Isolation: separate native read-only review context.

```text
MODEL: unknown

NO FINDINGS

Both R-1 findings are resolved. The fallback handles an unavailable Goal-status operation without suppressing independent work, and permission prompts remain visible without repeated chat messages.

Independent verification passed 29 focused tests and 216 assertions at `f1a94677`. Git diff checks passed and the worktree remains clean. Native runtime behavior remains untested.
```

Full package checker before the manifest adjustment passed 101 tests and failed only the existing `a package change comes with a version change` requirement, comparing 0.57.0 to 0.57.0. Both manifests now propose patch version 0.57.1. This fulfills the existing checker contract locally and does not change release triggers or publish a release. The Definition includes both paths for the package-only recheck. With both manifests adjusted, `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/orchestration-goal-no-progress.test.ts` passed all 102 tests (517 assertions).

### R-3

Target: `51ddfdca1c8ae35fea0052d7fc1699eed4e97dd8`
Model: unknown (reported)
Isolation: separate native read-only review context.

```text
MODEL: unknown

NO FINDINGS

At `51ddfdca`, the reviewed guidance and regression tests remain unchanged. Both manifests use version `0.57.1`, and no release policy or workflow changed.

Independent full package verification passed 102 tests and 517 assertions. Git diff checks passed, and the worktree remains clean.
```

### R-4

Target: `924627e617e642f4d27eb720522f84724c39621f`
Model: unknown (reported)
Isolation: independent read-only session with no inherited conversation and a disposable clone.

```text
MODEL: unknown

NO FINDINGS

Independent evidence for 924627e6: disposable clone at the exact candidate with origin/main bound to f0dafd87 passed 103 tests, 523 assertions (Bun 1.4.5). Final regression test applied to scratch copies of task base gave 0 pass/6 expected failures; against pre-owner-route 0a23ae30 it gave 5 pass/1 expected failure at the missing owner-work pointer. Full diff --check passed; target checkout remained clean at the same HEAD/ref. Pinned engineering cache pages matched the docs Git blobs. Owner route retains separately scoped authority, applicable gates, pause and admission limits, and requires concrete action attempts. Native runtime trial remains pending.
```

## State

Both corrections passed independent review and the disposable native trial. Shared publication and installed-plugin verification remain pending. Workstream #179's Goal is paused.
