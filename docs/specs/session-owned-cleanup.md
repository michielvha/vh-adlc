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

## Sources

- [#317 tracks the shared end-of-session instructions](https://github.com/michielvha/vh-adlc/issues/317).
- [#305 records the owner's decision on cleanup scope](https://github.com/michielvha/vh-adlc/issues/305).
