# Maintenance: Batch of orchestration and review rules

## Definition

- Outcome: combine three pull requests into one branch, so they share one CI run and one review.
- Task base: `20308365b58079d22de4a2264dfabe7a17aede9e`.
- Merged heads, in order, each with a merge commit:
  1. [#396](https://github.com/michielvha/vh-adlc/pull/396) at `fc567c812e2cc4f583cc93b0872553e18493a8c8`: check native harness features before adding machinery ([record](native-harness-feature-check.md)).
  2. [#392](https://github.com/michielvha/vh-adlc/pull/392) at `930880f833b20530ce3ecd85ed631d17c7f5006d`: settle 0.x breaking changes with a changelog entry ([record](zerox-breaking-changes.md)).
  3. [#386](https://github.com/michielvha/vh-adlc/pull/386) at `2a6e8c932cff3da241046321abc68bfc14f07496`: start visible workers and verify their checkout ([record](orchestration-visible-workers.md)).
- Preserved contract: each pull request keeps the outcome, limits and exclusions in its own record. The batch adds no rule.
- Affected paths: the files the three pull requests change and this record. The plugin version is 0.57.11 in both manifests.
- Verification inputs: the affected paths and the tests that read them.
- Required checks: every line each pull request adds or removes is carried over, the compatibility test still rejects other edits, the tests that read a changed instruction file pass, PR CI passes and one independent review of the batch has no open findings.
- Landing: with a merge commit, so GitHub marks the three pull requests as merged.

## Conflicts

- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` conflicted on the version when #392 was merged. Both are set to 0.57.11.
- Git merged the other shared files without a conflict: the reviewer agent, the spec skill and `direct-operation-compatibility.test.ts` (#396 and #392), and `orchestrate.md` (#392 and #386). Reading the combined text showed no rules that contradict each other.

## Evidence

- A per-file comparison of each pull request's diff with the batch diff found every added and removed line present, with no extra lines. The version lines are the only difference.
- `direct-operation-compatibility.test.ts` passes, and rejected six edits made one at a time: an unrelated change to the spec skill and to the investigate skill, a reworded 0.x rule, a dropped 0.x exception, and a changed native feature check in each skill.
- 34 test files that read the changed instruction files passed 615 tests with no failures on `3a1249d5`. The full suite runs in PR CI.

## Reviews

## State

Review pending.
