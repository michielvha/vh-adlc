# Maintenance: Settle breaking changes in 0.x products with a changelog entry

## Definition

- Outcome: apply the owner's rule in [issue #225](https://github.com/michielvha/vh-adlc/issues/225), settled on 2026-11-28. When a repository's product profile declares 0.x, a breaking change needs a changelog entry that states the operator action. Compatibility with existing installations alone is neither a review finding nor an owner question.
- Preserved contract: security, data-loss and tenant-isolation defects are still reported at the severity each review mode gives them. The feature's goal and criteria, the review modes, the record formats, the binary's gates and every merge, release and acceptance authority stay as they are. A product without a 0.x declaration keeps the current rules.
- Eligibility: this changes instruction wording that steers reviews. The owner decided the rule in the issue, and the workstream orchestrator's brief explicitly assigned this repository's part to maintenance. No separate feature document exists.
- Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`.
- Affected paths: `AGENTS.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/proportional-review.test.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, the two vh-adlc plugin manifests (version 0.57.6) and this record.
- Verification inputs: the affected paths, `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/knowledge.md` and `conventions/feature-documents.md` at the pinned revision `bde4301e1da4e73f3fb564a1323dcaa6310819f0`.
- Proposed change: state the rule once in each place that reviews, writes specs or classifies owner questions, make the older upgrade checks and the author's Open Questions rule yield to it, give the changelog entry an acceptance criterion, have implementation reviews check it, add tenant isolation to the advisory review's accepted-limit exception, and state the changelog duty in this repository's profile. Seven tests match the required text inside the section where it must stand. The pinned-body test accepts exactly the two approved additions to the spec skill.
- Excluded: the matching edit to `conventions/feature-documents.md` in vhco-pro/docs, its two checks, and any change to how release notes are generated.
- Stated limit: a feature accepted without a changelog criterion, for example before this rule, can still complete when its breaking change has no entry. The implementation review reports the missing entry as `should-fix`, and the owner sees it before merge. Sending such a feature back through a spec revision would block completion over a changelog entry, and the issue asks for wording and a sentence check only.
- Required checks: the seven new tests fail on the old wording and pass on the new, each weakened wording listed below is rejected, and the focused checker, the package checker and the orchestration test pass. The full plugin suite runs in PR CI.

## Evidence

- With only the tests added at the task base, `bun test tests/vh-adlc/proportional-review.test.ts` gave 29 passes and 5 failures. The failures were the five new tests.
- With the wording applied, `bun test tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/orchestration-goal-no-progress.test.ts` passed 138 tests with no failures.
- Twelve mutations were applied to the real files one at a time and reverted. The focused checker rejected each through the guard that covers it: scope widened to every version; compatibility allowed as a finding; changelog entry optional; operator action missing; security, data-loss and tenant-isolation exceptions removed one by one; advisory finding rated blocking; older blocking severity weakened; tenant isolation missing from the accepted-limit exception; owner asked anyway; reviewer rule moved into the advisory branch.
- The draft for this change listed seven checks and fourteen mutations. Two checks and two mutations cover the shared convention page. They would fail at the current pin, so they belong with the vhco-pro/docs change and the pin bump that adopts it.
- Until then the pinned shared page does not state the 0.x rule. The plugin wording carries it.
- This repository has no changelog file. GoReleaser builds the release notes from commit subjects, which leaves little room for an operator action. The first breaking change under the rule must add that text to the release notes.
- After review R-1, the extended tests were run before the fix: 33 passes and 3 failures, all in the new group. With the fix, the same three test files passed 140 tests with no failures. Fifteen mutations were rejected: the twelve above plus the older upgrade check, the author's Open Questions exception and the implementation reviewer's changelog check, each removed.
- The tests check that the required text is present in its section. They do not detect a contradicting sentence added elsewhere, and they cannot show how a model applies the rule.
- After review R-2, the spec skill test failed on the missing acceptance-criterion clause and passed once the clause was added. The same three files passed 140 tests with no failures.
- After review R-3, the reviewer and spec tests failed on the missing precedence and criterion text and passed once it was added. The same three files passed 140 tests with no failures, and removing each of the three additions was rejected.
- PR CI failed on `641f5855`: `direct-operation-compatibility.test.ts` pins the spec skill's approved body, and the focused runs above had not included it. The failure reproduced locally. The test now requires the exact 0.x paragraph and exception, removes them and compares the rest with the unchanged baseline. It passes 8 tests, and it still rejects an edit elsewhere in the skill, a reworded 0.x rule and a dropped exception. The 13 test files that read the edited instruction files pass 257 tests with no failures.

## Reviews

### R-1

Target: `dc20d55554c23e5e1aa3606826f62bddd8f43511`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: procedural. Codex CLI in a private clone, with its workspace-write sandbox. `.vh-adlc/loop.yaml`'s review command accepts only feature documents, so its configured model was run directly.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:106-113`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:102-104`
EVIDENCE: The existing instructions require upgrade and rollback analysis, findings for undefined paths under older conventions, and owner questions for unresolved choices. Neither instruction explicitly exempts compatibility-only concerns for 0.x products. Both can contradict the new common rule. An independent mutation introducing an explicit compatibility-only blocking finding in the older review branch still passed all 34 focused tests.
PROPOSAL: Apply the 0.x exception directly to these branches and extend the tests to cover them.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:148-178`
EVIDENCE: The new rule applies exclusively to spec reviews. Implementation reviewers can still report compatibility-only defects outside accepted criteria, contrary to the maintenance Definition.
PROPOSAL: Apply the compatibility exception to implementation findings while preserving every accepted criterion and its verification requirements.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84-89`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:156-170`
EVIDENCE: The changelog requirement is recorded only as a planned task. Task replanning permits unfinished tasks to be dropped, and implementation review verifies accepted criteria. A breaking change can therefore complete without the required changelog entry.
PROPOSAL: Record the changelog obligation in the accepted Design and require verification of the actual entry through the existing feature review process.
```

Disposition: all three applied. F-01 binds the older upgrade check and the author's Open Questions rule to the 0.x rule. F-02 adds the rule to both implementation review modes. F-03 records the breaking change and operator action in Design, and implementation reviews report a missing entry.

### R-2

Target: `eba6be4466e25c4882361e5a7bcde45cb73c103d`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1. Trailing spaces in the returned text are removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:84-89`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:154-177`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:93-94`
EVIDENCE: R-1 F-03 remains partially unresolved. The changelog obligation is now recorded in Design, but an absent entry produces an advisory finding that cannot prevent completion. A breaking change can therefore ship without documenting the required operator action even when every accepted criterion passes. All 140 targeted tests passed despite this gap.
PROPOSAL: Require an acceptance criterion covering the changelog entry and operator action for breaking changes. Extend the regression tests to enforce that requirement through the existing criterion-verdict process.
```

Disposition: applied. The spec skill now gives the changelog entry an acceptance criterion, so the existing criterion verdict stops completion when the entry is missing.

### R-3

Target: `feea4f58d7d272ff5682479af66dcf2ccad15cd2`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:108-113`, `:195-205`, `:226-229`, `tests/vh-adlc/proportional-review.test.ts:296-301`
EVIDENCE: R-1's exception covers the upgrade-specific check, but the older convention still explicitly sends every judgement call to Open Questions. A mutation explicitly requiring compatibility-only owner questions in that branch passed all 36 focused tests.
PROPOSAL: Apply the 0.x exception to the general judgement-call rules in both author and review modes, and extend the regression check.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:48-54`, `:154-178`
EVIDENCE: R-2 adds the required acceptance criterion to the spec author's instructions, but the spec reviewer checks only for a planned changelog entry. A feature accepted without that criterion can still complete with a missing changelog entry because the implementation finding is advisory. All 140 targeted tests passed using the pinned local conventions.
PROPOSAL: Require the spec reviewer to verify the changelog criterion and route its absence during implementation through the existing normative revision procedure.
```

Disposition: F-01 applied by giving the 0.x rule precedence over every later rule in both files. F-02 applied for the spec reviewer, which now checks for the criterion. Its second half, routing a missing criterion during implementation through a normative revision, is declined: the implementation review already reports the missing entry, and the issue asks for no new machinery.

### R-4

Target: `03afc0517020a0df14243784cf7c91bd6563ee17`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1. Trailing spaces in the returned text are removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:156-179`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:93-94`
EVIDENCE: R-3 F-02 remains partially unresolved. A previously accepted feature without a changelog criterion can complete with an undocumented breaking change because implementation findings are advisory. The targeted checks passed all 140 tests, and all 19 tested mutations were rejected, but this completion path remains permitted.
PROPOSAL: Route a missing changelog criterion through the existing normative revision procedure before completion.
```

Disposition: declined as the author's scope decision, and now a stated limit in the Definition. The instruction files and tests are unchanged since this review.

### R-5

Target: `d0fbbb1cc09e75066d1ee2108f0ce6106935aba6`
Model: reported unknown; requested `gpt-6.2-sol`, which the Codex session log confirms.
Isolation: as R-1.

```text
NO FINDINGS
```

## State

Review pending for the test change made after R-5. It follows the merge of main that brings in PR #386. The vhco-pro/docs change and the pin bump that adopts it remain open under issue #225.
