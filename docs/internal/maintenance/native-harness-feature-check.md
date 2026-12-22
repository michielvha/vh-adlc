# Maintenance: Check native harness features before adding machinery

## Definition

Outcome: [Issue #369](https://github.com/michielvha/vh-adlc/issues/369) asks spec authoring, investigations and spec reviews to check whether a supported harness already provides a capability before anyone builds machinery for it. [PR #370](https://github.com/michielvha/vh-adlc/pull/370) added the rule to this repository's `AGENTS.md` only. This change adds it to the shipped plugin and the public review page.

Preserved contract: The rule is the one settled under `## Native harness features` in `AGENTS.md`: use the native feature, build a fallback only for supported harnesses that lack it, and retire the fallback once they cover it. The harm statement, the review modes, the record formats, the severity scale, the binary's gates and every acceptance, merge and release authority stay as they are.

Eligibility: This changes instruction wording. The owner's rule already exists in the repository instructions, and the workstream orchestrator's brief assigned issue #369 to bounded maintenance. No feature document exists for it.

Task base: `63f5c071b93269de195b56eda188bc8811d3b843`, the `main` commit that merged [PR #390](https://github.com/michielvha/vh-adlc/pull/390).

Affected paths: `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `docs/concepts/reviews-and-acceptance.md`, `tests/vh-adlc/proportionality.test.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, both vh-adlc plugin manifests (version 0.57.10) and this record.

Verification inputs: The affected paths, `AGENTS.md`, and the test files that read the edited plugin files.

Proposed change: State the rule once in `loop.md`, in the section on weighing harm that spec authoring and investigations already follow. Each of the two skills gets one sentence that asks for the check. The reviewer gets one paragraph in the part of the spec review instructions that both modes read, because the advisory mode has no harm check of its own. The plugin ships to other repositories, so the text speaks of the harnesses the repository supports and names no product. The compatibility test requires the exact new skill sentences, removes them, and compares the rest with the unchanged baseline.

Required checks: The new tests fail on the old wording and pass on the new. The test files that read the edited files pass. `git diff --check` passes. The full plugin suite runs in PR CI.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0` (repository pin). Prose edited with `guides/humanize-prose.md` at that revision.

- With only the tests changed, `bun test tests/vh-adlc/proportionality.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts --timeout 60000` gave 12 passes and 7 failures: the five new tests, and the compatibility test for `spec` and `investigate`.
- With the change, the same command gave 19 passes and no failures.
- The 29 test files that name an edited file or `plugin.json` gave 535 passes and 9 failures on macOS with Bun 1.4.5. All nine failures are in `tests/vh-adlc/loop/owner-asks-live.test.ts`. The same nine tests fail in a clean clone at the task base, so this change does not cause them.
- The nine failures have two causes on this Mac. The temp directory is a symlink, so the test's stub reports `/private/var` where the runner expects `/var`; with `TMPDIR` set to its real path, 27 of the file's 28 tests pass. In the last one, the system's Bash 3.2 passes `SHLVL` to a session whose environment the test compares exactly. CI runs this file on Linux only.
- On Linux, in a disposable `oven/bun:1.4.5` container at `2524dcce33979970b36cf9688a57ed9354c35562`, `owner-asks-live.test.ts`, `proportionality.test.ts` and `direct-operation-compatibility.test.ts` gave 46 passes, no failures and one skip. The skipped test needs a non-root user and passed on macOS. With the macOS run, every test in the 29 files has passed.
- A trial merge with [PR #392](https://github.com/michielvha/vh-adlc/pull/392) at `718f3c65` conflicts only on the version line of the two manifests.
- The tests check that the text is present in the section its reader follows. They do not show how a model applies it.
- After R-2, `main` at `20308365b58079d22de4a2264dfabe7a17aede9e` was merged as `d8993c80b0036a8c47afb4ae53d4f8d4dff92582`. Only the version line of the two manifests conflicted: `main` had 0.57.7 and this branch keeps 0.57.10. All other affected files, both manifests and `AGENTS.md` are byte for byte the ones R-2 reviewed, so R-2 stays current. `main` changed one test file that names an edited file, `tests/vh-adlc/retro/run-checks.test.ts`. It and eleven other focused test files gave 274 passes and no failures on the merged tree.

## Reviews

### R-1

Target: `2524dcce33979970b36cf9688a57ed9354c35562`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: procedural. Codex CLI in a private clone, with its workspace-write sandbox. The review command in `.vh-adlc/loop.yaml` accepts only feature documents, so its configured model was run directly.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/native-harness-feature-check.md, Required checks
EVIDENCE: Line 19 requires affected test files to pass. Independent runs of `owner-asks-live.test.ts` returned 17 passes and the same 11 failures at both the target and task base. The focused regression tests passed all 19 tests at the target, with all seven expected failures reproduced against the old wording. The remaining required check is unmet.
PROPOSAL: Obtain a passing affected-test run before completing maintenance. Seek owner authorization separately if resolving the existing failures requires broader changes.
```

Disposition: the required check now has a passing run. The Evidence section gives the cause of the macOS failures and the Linux result. No test or runner changed.

### R-2

Target: `5df4e6cad4dbd9e51f0d610c1efaec325d9e6347`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1.

```text
NO FINDINGS
```

## State

Locally complete at the R-2 target. The affected source and the Definition are unchanged since that commit, including after the merge of `main`. The full plugin suite runs in PR CI.
