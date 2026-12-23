# Maintenance: one list of gate paths

## Definition

Outcome: a contract-verified PR that changes an agent instruction or configuration file, a Git hook or a
`CODEOWNERS` file needs the owner, in every repository and whatever its class allows. The three places in the loop
scripts that name onboarding files read one list. The workstream orchestrator assigned the change on 2026-12-23.

Preserved contract: every path that needed the owner still does. The files that carry a docs pin, and the
onboarding files a delivery may skip CI for, stay the same three. No settings field, flag or stored format changes.
A repository without a `contract_verified_merge` block sees no difference.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`

Affected paths:

- `plugins/vh-adlc/scripts/loop/gate-paths.ts` (new), and `merge.ts`, `delivery.ts` and `review-scope.ts` beside it
- `plugins/vh-adlc/references/loop-settings.md` and `plugins/vh-adlc/references/authority.md`
- `docs/concepts/authority.md` and `docs/reference/compatibility.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`
- `tests/vh-adlc/loop/merge.test.ts` and this record

Verification inputs: the affected paths, and the `delivery` and `review-scope` tests beside `merge.test.ts`.

Required checks: those three test files and PR CI pass.

## Evidence

- The new test failed before the change and passes after it. It also checks four similar names, such as
  `docs/AGENTS-guide.md`, that must stay ordinary paths.
- macOS, Bun 1.4.5: `merge`, `delivery`, `review-scope`, `plugin-version`, `glossary`, `model-free` and `check`:
  211 pass, 0 fail.

## Known limits

The list names files the agent hosts read today. A repository with others adds them to `owner_gated_paths`.

## Reviews

None yet.

## State

Review pending.
