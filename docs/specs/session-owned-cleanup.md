---
status: draft
status_description: "The owner decided the cleanup scope in #305. This draft records the change and its verification before implementation."
issue: https://github.com/michielvha/vh-adlc/issues/317
goal: "An agent closing its work removes only resources its session created and no longer needs, while broader cleanup follows the repository cleanup permissions."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/clean.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md
  - docs/concepts/authority.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/clean-siblings.test.ts
---

# Plan: Keep end-of-session cleanup scoped to the session

## Context

### Owner summary

Closing a session removes resources that session created and can now release. A separate cleanup request can still use `vh-adlc clean` under the existing permissions. The owner selected this scope in #305 on 2026-12-12.

### Background

At `e8a2b209e43e7da3d877f152c31f47a23ceea18b`, the [loop](../../plugins/vh-adlc/references/loop.md#L234-L242) first tells the agent to remove its own resources. It then tells the agent to dry-run and execute `vh-adlc clean --compose --kind --siblings`. The [clean reference](../../plugins/vh-adlc/references/clean.md) repeats the instruction. The [authority reference](../../plugins/vh-adlc/references/authority.md) and public guides still grant cleanup permissions at closeout.

The [clean planner](../../internal/clean/clean.go#L298-L355) selects entries using host and repository rules. Even with every optional flag omitted, a run can remove matching entries in `/tmp` and the project temp root. The command has no session ownership filter. The tracked closeout instructions are where the broader invocation occurs.

## Scope

Update the end-of-session instructions, cleanup permission references, affected user guides and the contract test that currently requires the broader cleanup step. Keep the existing CLI, manifest, flags, planner and reporting behavior.

## Design

Keep the loop's direct removal of session-created resources and its final report of what was removed or kept. A session keeps resources its open work still depends on and leaves resources from other sessions alone. Remove the automatic repository cleanup dry run and execution from closeout.

The permissions reference and the clean skill continue to allow plain `vh-adlc clean` on a user cleanup request or when the session is blocked on space. A user cleanup request permits `--siblings` under the existing manifest rules. `--compose` and `--kind` require the user's explicit request for each flag. A dry run previews candidates under the applicable scope. Closeout and dry-run results grant no additional permissions. The public guides describe these same rules.

## Acceptance Criteria

- [ ] AC-01: At closeout the loop tells the agent to remove only what this session created and no longer needs, to report what it and its open work kept, and to perform no repository-wide cleanup command as a closeout step.
- [ ] AC-02: The cleanup references, skill and public guides describe the same scope as the loop and preserve the existing user-request and blocked-on-space permissions for broader cleanup, including the permissions for each optional flag.
- [ ] AC-03: Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Update the existing closeout assertion in `tests/vh-adlc/clean-siblings.test.ts` first. On an archive of the cited commit, the new assertion observed that the loop contains the existing session-ownership instruction and failed because the next step invokes `vh-adlc clean`. Run the revised test against the candidate and verify the removal and reporting instructions remain. |
| AC-02 | Review the linked authority, clean reference, clean skill, concepts, installation, CLI and workflow guide together. Check the user-request, blocked-on-space, sibling, Compose and kind cases and run `bun test tests/vh-adlc/clean-siblings.test.ts`. |
| AC-03 | Retain sibling command and manifest compatibility checks in the Bun suite. Run `go test ./internal/clean -run '^Test(CleanDryRunChangesNothing\|ComposeNeedsItsFlag\|ComposeDryRun\|KindNeedsItsFlag\|KindDryRun\|PlanFiles)$' -count=1` with fixture files and fake engines. Compare the candidate diff to confirm the CLI and planner are untouched. |

## Tasks

None yet. After acceptance, make the closeout test fail first and update the guidance in one change.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-13 | R-1 | spec | `313021dbf9b55f422c5789634f67fbf0cd34bfff` | gpt-6.2-sol | procedural | 0 blocking, 6 should-fix, 0 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: covers, Scope, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: `docs/concepts/orchestration.md:188` still tells the orchestrator to run plain `vh-adlc clean` after the last merge. That command can remove matching files from other sessions even without flags (`internal/clean/clean.go:298` and `:341`). The AC-02 review list omits the guide, and `tests/vh-adlc/check.test.ts:936` and `:1153` pin the old wording.
PROPOSAL: Include the orchestration guide and its contract test in `covers` and AC-02 proof. Check that the guide and the plugin's orchestration reference both direct the orchestrator to clean up only its own unneeded resources after the last merge.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: `plugins/vh-adlc/references/clean.md:13` and `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:14` require a dry run with no failing finding before applying broader cleanup. The spec describes the preview but gives no pass condition for applying it. AC-02 could pass if the revised guidance tells an agent to proceed after a failed preview.
PROPOSAL: Require an authorized dry run with the same cleanup flags and no failing finding before applying. Add a failed-preview case whose pass condition is that the agent reports the finding and stops before applying.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: covers, Scope, Test Plan, Tasks
EVIDENCE: The planned edits change the plugin package. `tests/vh-adlc/check.test.ts:232` requires a version change when the package differs from `origin/main`, and `:175` requires both manifests to agree. Neither manifest is covered. The binary-lock script skips its version bump when the binary has not changed (`scripts/release/lock-binary.sh:29`), and the public guides publish through a separate website workflow (`.github/workflows/sync-website-docs.yml:3` and `:25`). The spec names neither delivery path, which `conventions/delivery.md:115` requires.
PROPOSAL: Include both plugin manifests and the matching version bump in the plan. Name the marketplace and website delivery paths and specify how to verify that each publishes the revised instructions.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: `plugins/vh-adlc/references/loop.md:215` tells the agent to keep whatever a retry reuses, including images and caches, then remove it when the retry is dropped. It gives that instruction without checking who created the resource or whether another session still needs it. The proposed AC-01 proof can pass after the `vh-adlc clean` step is removed while this separate removal instruction remains.
PROPOSAL: Apply the same ownership and dependency checks when a retry is dropped. Verify that closeout removes and reports disposable session-owned scratch, keeps resources needed by open work, and leaves another session's resources alone.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02
EVIDENCE: The draft says a cleanup request “permits `--siblings`.” The current skill directs the agent to add it to both the dry run and the applied run when the user asks for cleanup (`plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:19`). An implementation could treat the flag as optional on a general cleanup request and leave the manifest's eligible siblings behind.
PROPOSAL: State that a general cleanup request includes `--siblings` on both runs under the existing manifest rules. Check that case alongside a session blocked on space that received no cleanup request.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-03
EVIDENCE: `tests/vh-adlc/clean-siblings.test.ts:39` checks documentation strings. The listed Go selector omits `TestSiblingsFlag`, which observes preview and removal with and without the flag (`internal/clean/siblings_test.go:185`), and `TestCleanSiblingsFlag`, which checks CLI forwarding (`cmd/vh-adlc/clean_test.go:208`). It also omits the tests that observe applied Compose and kind cleanup (`internal/clean/compose_test.go:109` and `internal/clean/kind_test.go:128`). The listed checks could pass if the explicit apply paths stopped working.
PROPOSAL: Add the existing CLI forwarding, sibling selection and positive Compose and kind apply tests to the AC-03 proof. Keep the existing dry-run and flag-omission checks.

## Sources

- [#317 tracks the shared end-of-session instructions](https://github.com/michielvha/vh-adlc/issues/317).
- [#305 records the owner's decision on cleanup scope](https://github.com/michielvha/vh-adlc/issues/305).
