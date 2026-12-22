# Maintenance: Settle breaking changes in 0.x products with a changelog entry

## Definition

- Outcome: apply the owner's rule in [issue #225](https://github.com/michielvha/vh-adlc/issues/225), settled on 2026-11-28. When a repository's product profile declares 0.x, a breaking change needs a changelog entry that states the operator action. Compatibility with existing installations alone is neither a review finding nor an owner question.
- Preserved contract: security, data-loss and tenant-isolation defects are still reported at the severity each review mode gives them. The feature's goal and criteria, the review modes, the record formats, the binary's gates and every merge, release and acceptance authority stay as they are. A product without a 0.x declaration keeps the current rules.
- Eligibility: this changes instruction wording that steers reviews. The owner decided the rule in the issue, and the workstream orchestrator's brief explicitly assigned this repository's part to maintenance. No separate feature document exists.
- Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`.
- Affected paths: `AGENTS.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/proportional-review.test.ts`, the two vh-adlc plugin manifests (version 0.57.6) and this record.
- Verification inputs: the affected paths, `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/knowledge.md` and `conventions/feature-documents.md` at the pinned revision `bde4301e1da4e73f3fb564a1323dcaa6310819f0`.
- Proposed change: state the rule once in each place that reviews, writes specs or classifies owner questions, add tenant isolation to the advisory review's accepted-limit exception, and state the changelog duty in this repository's profile. Five tests match each paragraph inside the section where it must stand.
- Excluded: the matching edit to `conventions/feature-documents.md` in vhco-pro/docs, its two checks, and any change to how release notes are generated.
- Required checks: the five new tests fail on the old wording and pass on the new, each weakened wording listed below is rejected, and the focused checker, the package checker and the orchestration test pass. The full plugin suite runs in PR CI.

## Evidence

- With only the tests added at the task base, `bun test tests/vh-adlc/proportional-review.test.ts` gave 29 passes and 5 failures. The failures were the five new tests.
- With the wording applied, `bun test tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/orchestration-goal-no-progress.test.ts` passed 138 tests with no failures.
- Twelve mutations were applied to the real files one at a time and reverted. The focused checker rejected each through the guard that covers it: scope widened to every version; compatibility allowed as a finding; changelog entry optional; operator action missing; security, data-loss and tenant-isolation exceptions removed one by one; advisory finding rated blocking; older blocking severity weakened; tenant isolation missing from the accepted-limit exception; owner asked anyway; reviewer rule moved into the advisory branch.
- The draft for this change listed seven checks and fourteen mutations. Two checks and two mutations cover the shared convention page. They would fail at the current pin, so they belong with the vhco-pro/docs change and the pin bump that adopts it.
- Until then the pinned shared page does not state the 0.x rule. The plugin wording carries it.
- This repository has no changelog file. GoReleaser builds the release notes from commit subjects, which leaves little room for an operator action. The first breaking change under the rule must add that text to the release notes.

## Reviews

## State

Review pending.
