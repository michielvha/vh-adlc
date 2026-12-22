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
- The 29 test files that name an edited file or `plugin.json` gave 535 passes and 9 failures on macOS with Bun 1.4.5. All nine failures are in `tests/vh-adlc/loop/owner-asks-live.test.ts`. The same nine tests fail in a clean clone at the task base, so this change does not cause them. PR CI shows whether they also fail elsewhere.
- A trial merge with [PR #392](https://github.com/michielvha/vh-adlc/pull/392) at `718f3c65` conflicts only on the version line of the two manifests.
- The tests check that the text is present in the section its reader follows. They do not show how a model applies it.

## State

Active.
