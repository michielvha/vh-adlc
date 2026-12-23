# Maintenance: one list of gate paths

## Definition

Outcome: a contract-verified PR that changes an agent instruction or configuration file, a Git hook or attributes
file, or a `CODEOWNERS` file needs the owner, in every repository and whatever its class allows. So does one that
adds a symlink or a submodule, or points a symlink elsewhere, at any path. Gate and owner-gated paths match in any
letter case, and an owner-gated pattern may start with `./` or `/` or end in `/`. The three places in the loop
scripts that name onboarding files read one list. The workstream orchestrator assigned the change on 2026-12-23.

Preserved contract: every path that needed the owner still does. The files that carry a docs pin, and the
onboarding files a delivery may skip CI for, stay the same three. No settings field, flag or stored format changes.
A repository without a `contract_verified_merge` block sees no difference.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`

Affected paths:

- `plugins/vh-adlc/scripts/loop/gate-paths.ts` (new), and `merge.ts`, `git-paths.ts`, `delivery.ts` and `review-scope.ts` beside it
- `plugins/vh-adlc/references/loop-settings.md` and `plugins/vh-adlc/references/authority.md`
- `docs/concepts/authority.md`, `docs/reference/compatibility.md` and `docs/user-guides/configuring-a-repository.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.60.2
- `tests/vh-adlc/loop/merge.test.ts` and this record

Verification inputs: the affected paths, and the `delivery` and `review-scope` tests beside `merge.test.ts`.

Required checks: those three test files and PR CI pass.

## Evidence

- The new test failed before the change and passes after it. It also checks similar names, such as
  `docs/AGENTS-guide.md`, that must stay ordinary paths. After R-1 its extended list and two new tests failed first
  too.
- After R-2 the link rule and the letter-case folding each had tests that failed first. They run `mergeEligibility` on real
  commits: a link added, renamed, pointed elsewhere, or put in the place of a file or a directory, and a new submodule.
  A directory of gate files replaced by a plain file is caught through the files it loses. Ordinary changes and removing
  a link stay ordinary.
- Letter case: 101,366 names, every assigned character outside the Chinese extension planes with its case and accent
  variants, were created on a case-insensitive APFS volume. It held 14,403 of them as an earlier one. The folding puts
  every such pair together; the one before R-2 missed 13.
- Each name added after R-1 is in GitHub's, VS Code's or Git's own documentation. Two names R-1 proposed are left
  out: `.cursorrules`, which the page cursor.com's rules link now leads to does not mention, and `.vscode/mcp.json`, which VS Code's
  documentation says new Copilot configurations should not use.
- macOS, Bun 1.4.5: `merge`, `delivery`, `review-scope`, `rungs`, `plugin-version`, `glossary`, `model-free` and `check`:
  257 pass, 0 fail. The link tests ran ten times without a failure.

## Known limits

- The list names files the agent hosts read today. A repository with others adds them to `owner_gated_paths`.
- A contract-verified PR with a harmless new link waits for the owner too.
- Not seen: a change to the file an existing link points to, when that file is no gate path itself, for every gate and
  owner-gated path; and a change inside a submodule that already existed.

## Reviews

### R-1

Target: `a23a4a0cbf95c888aa49e76b431e56a0574166a4`, run by the workstream orchestrator.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 30 commands.
Reply: SHA-256 `5d744a5e00250a33dad8df68636657ee100ccfd3876d456d0046a5cac79254ce`. The full reply is stored here as
returned after the release that holds this change.

- F-01, blocking, about letter case: fixed.
- F-02, blocking, about directories that hold a gate path: fixed, for configured paths too.
- F-03, should-fix, about names missing from the list: fixed, except the two names under Evidence.
- F-04, should-fix, about two other statements of the list: both now point to `loop-settings.md`.

The two tests that failed for the reviewer passed in CI run 51225965349 at that commit.

### R-2

Target: `a0d6cb8363bd4ab29f0e1fc7073fe5bef83fc123`, run by the workstream orchestrator and limited to R-1's findings and
the changes since. CI run 51233443144 passed at that commit.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 29 commands.
Reply: SHA-256 `630e537f3d93ac0811e99929cd0f3bb0faad5f167e751468a49f7b2520065cf7`, stored in full after the release, like R-1.

- R-1's F-03 and F-04 count as resolved.
- F-01, blocking, about letter case: fixed as proposed.
- F-02, should-fix, about directories that hold a gate path: the derived directories are gone. The link rule replaces
  them, because it looks at what the PR does instead of guessing from the patterns which directory it could replace.

This reviewer has not seen the fixes.

## State

Third review pending.
