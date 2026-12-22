# Maintenance: Batch of orchestration and review rules

## Definition

- Outcome: combine three pull requests into one branch, so they share one CI run and one review.
- Task base: `20308365b58079d22de4a2264dfabe7a17aede9e`.
- Merged heads, in order, each with a merge commit:
  1. [#396](https://github.com/michielvha/vh-adlc/pull/396) at `fc567c812e2cc4f583cc93b0872553e18493a8c8`: check native harness features before adding machinery ([record](native-harness-feature-check.md)).
  2. [#392](https://github.com/michielvha/vh-adlc/pull/392) at `930880f833b20530ce3ecd85ed631d17c7f5006d`: settle 0.x breaking changes with a changelog entry ([record](zerox-breaking-changes.md)).
  3. [#386](https://github.com/michielvha/vh-adlc/pull/386) at `2a6e8c932cff3da241046321abc68bfc14f07496`: start visible workers and verify their checkout ([record](orchestration-visible-workers.md)).
- Preserved contract: each pull request keeps the outcome, limits and exclusions in its own record. The batch adds no rule. It tightens one test, described under R-1.
- Affected paths: the files the three pull requests change and this record. The plugin version is 0.57.11 in both manifests.
- Verification inputs: the affected paths and the tests that read them.
- Required checks: every line each pull request adds or removes is carried over, the compatibility test still rejects other edits, the tests that read a changed instruction file pass, PR CI passes and one independent review of the batch has no open findings.
- Landing: with a merge commit, so GitHub marks the three pull requests as merged.

## Conflicts

- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` conflicted on the version when #392 was merged. Both are set to 0.57.11.
- Git merged the other shared files without a conflict: the reviewer agent, the spec skill and `direct-operation-compatibility.test.ts` (#396 and #392), and `orchestrate.md` (#392 and #386). Reading the combined text showed no rules that contradict each other.

## Evidence

- A per-file comparison of each pull request's diff with the batch diff found every added and removed line present, with no extra lines. The version lines were the only difference. The later change to `direct-operation-compatibility.test.ts` for R-1 is the one edit the batch makes itself.
- `direct-operation-compatibility.test.ts` passes, and rejected six edits made one at a time: an unrelated change to the spec skill and to the investigate skill, a reworded 0.x rule, a dropped 0.x exception, and a changed native feature check in each skill.
- 34 test files that read the changed instruction files passed 615 tests with no failures on `3a1249d5`. The full suite runs in PR CI.
- After R-1, five misplacements were tried against `direct-operation-compatibility.test.ts`: the 0.x exception, the 0.x rule in two places and the native feature check in both skills. The old test accepted all five. The anchored test rejects all five and still rejects four other edits.

## Reviews

### R-1

Target: `0568e916efa6b8b2562f4c6eac79d5850d870fd0`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: procedural. Codex CLI in a private clone, with its workspace-write sandbox. Trailing spaces in the returned text are removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/direct-operation-compatibility.test.ts:134-139`
EVIDENCE: The checker removes both approved 0.x additions wherever they occur. Moving the compatibility exception from the upgrade discussion to the issue-creation authority rule still passes all eight compatibility tests. Moving the 0.x paragraph inside the conditional resume instruction in Start passes all 184 tests across the five requested files, despite changing the scope of the approved rule. Both mutations were tested in a disposable export of the exact review commit.
PROPOSAL: Anchor each approved addition to its original surrounding text before comparing against the baseline. Add negative controls for misplaced additions.
```

Disposition: applied. Each approved addition is now matched with the text before and after it. The native feature check from #396 had the same gap in the same test, so it is anchored too. The misplacements were run as one-off mutations and are not committed as tests.

### R-2

Target: `e6bccf7c07254f332de640060230199406b3d40f`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1.

```text
NO FINDINGS
```

## State

Review complete at the R-2 target. PR CI, which runs the full suite, is the remaining required check.
