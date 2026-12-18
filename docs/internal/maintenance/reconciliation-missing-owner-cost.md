---
issue: https://github.com/michielvha/vh-adlc/issues/230
---

# Maintenance: reuse the reconciliation refusal fixture

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0` (repository pin, `AGENTS.md`). Prose edited with `guides/humanize-prose.md`.

## Definition

Outcome: remove one repeated synthetic reconciliation fixture setup from the checker for [the test budget issue](https://github.com/michielvha/vh-adlc/issues/230).

Preserved contract: the installed command still refuses a missing owner request before any journal, tracker, ref or source checkout change. The subsequent approved v1 command still retires the pending effect and releases the owned lease. Repeated reconciliation, inspection-only behavior, approved v2, wrong-purpose refusal and correction, and foreign-lease refusal retain their existing assertions. The production implementation and authorization requirements are outside this repair's scope.

Task base: `cd769d32c3622c91b059b90904bd0dc564ae5fc9`.

Affected paths: `tests/vh-adlc/docs-drift/trial-publication.test.ts`.

Verification inputs: the test and adjacent fixtures under `tests/vh-adlc/docs-drift/` (base tree `17f9e0940e3474740bf7a9a9e933a2b432a55d83`), `tests/vh-adlc/prepare-binary.ts`, the full copied `plugins/vh-adlc/` tree (base `5fbf116b2eaf6ef6314267501a3fc574f26d0c68`, including docs-drift tree `9ce1f39e42e89f948472a902c5ecfa2c32dd2ca7`), and `.github/workflows/ci.yml`. Use the fixture and checker toolchain at each exact revision.

Proposed change: check the missing-owner refusal against the pending v1 fixture before its approved invocation. Compare the journal contents byte for byte and check the same outcome, event, tracker, ref and source invariants. Remove the duplicate matrix row as a candidate for review once those assertions are carried forward. The final removal requires execution evidence.

Required checks before completion:

- On the same disposable Linux host with CI's Bun and timeout, compare the base `approved` and `missing` cases with the candidate `approved` case. Record elapsed, per-test, fixture setup and installed-entry timings separately.
- Demonstrate equivalence of the retained refusal coverage using before/after line and branch coverage of the affected paths. Verify all four retained reconciliation cases pass, then the whole changed file, using the repository's normal timeout.
- Run the repository's docs-drift TypeScript and bundle checks and final full checker at the exact candidate revision. Inspect the results and the remaining time budget.
- Obtain current independent maintenance review following `references/maintenance-review.md`. The local worker is authorized only for lightweight verification and a retained candidate. Full runs, remote/native runs, authorization guard mutations, and publication require separate authority.

## Evidence

The delegated handoff file `/private/tmp/vh-230-next-budget.sab96W/reconciliation-missing-owner.md` matches SHA-256 `f107824bdbd0350829f2135b4ebd9ef5bb8fd18e8b832c8c46746e6a4574235d`. Its test and implementation tree IDs match the task base. It records four hosted Linux checker runs with the duplicated case taking 14.22 to 19.46 seconds, including setup. The changed file totals 609.92 to 788.75 seconds across those runs. Net savings and the setup/execution split still need measurement. The base is healthy in those recorded runs, so there is no failing product regression to reproduce.

Native worker `01a288ed-278c-7012-8980-9d3ccac378c6`, loaded plugin `vh-adlc` 0.57.1, verified locked binary 0.67.1. Model ID unknown. The initial detached checkout was clean. `vh-adlc knowledge` returned `answered` with the repository pin above and no findings. The local branch is `test/issue-230-reconciliation-fixture` in `/Users/michielvh/.codex/worktrees/de73/investigate-orchestration-queue`.

Local checks on the candidate dated 2026-12-18:

- `git diff --check` exited 0.
- Bun 1.4.5 transpiled the changed TypeScript source using `Bun.Transpiler.transformSync` with loader `ts`. Exit 0. This verifies syntax only.
- Source comparison accounts for the assertions in the former `missing` case and locates their replacements before the approved v1 invocation. The new byte comparison checks the journal's file names and contents, including events. The independent v2 and refusal/correction cases are retained. The source change is confined to the named test file.
- The separate retained-recovery candidate is still present at `21e23e03b5809c9c8283a6f62644c604b3e7b45c` on its own branch and worktree. No changes were made there.

No test bodies, typecheck, bundle check, mutation check, full checker or remote job ran in this worker. The Linux timing comparison can select the base cases with `bun test tests/vh-adlc/docs-drift/trial-publication.test.ts --timeout 60000 --test-name-pattern 'installed trial reconciliation uses the common recovery authority and preserves non-success: (approved|missing)$'` and select the candidate v1 case with the same command and the pattern `installed trial reconciliation uses the common recovery authority and preserves non-success: approved$`. Run only when the Linux verification owner authorizes it. The prior 14 to 19 second measurement includes setup and is not the measured savings of this candidate. The original source handoff also proposed mutation evidence, which is outside the worker's authority. Before/after coverage is the alternative under `conventions/test-strategy.md`.

## Reviews

Independent review pending. Review was excluded from this worker's authorization. The review handoff is the exact local candidate commit, this record, the task base and pinned conventions above, and the installed `vh-adlc` 0.57.1 `references/maintenance-review.md`. The next reviewer must verify the diff and the required checks against that exact candidate.

## State

Review pending. Local candidate only. The required Linux checks and independent review remain outstanding. Publication and merge are held.
