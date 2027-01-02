# Maintenance: one list of gate paths

## Definition

Outcome: a contract-verified PR that changes an agent instruction or configuration file, a Git hook or attributes
file, or a `CODEOWNERS` file needs the owner, in every repository and whatever its class allows. So does one that
adds, changes, moves or removes a symlink or a submodule, at any path. The changed paths don't depend on Git settings, and
are compared with every merge base; a shallow clone, or one with grafts, is refused. Gate and owner-gated paths match in any
letter case, and an owner-gated pattern may start with `./` or `/` or end in `/`. The three places in the loop
scripts that name onboarding files read one list. The workstream orchestrator assigned the change on 2026-12-23,
and the owner chose the rule for links and submodules that day, knowing that submodule updates then wait too.

Preserved contract: every path that needed the owner still does. The files that carry a docs pin, and the
onboarding files a delivery may skip CI for, stay the same three. No settings field, flag or stored format changes.
A repository without a `contract_verified_merge` block sees no difference; the delivery check and the rung selection read
their paths as before.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`. Main was merged in several times. The last merge is
the head of [#485](https://github.com/michielvha/vh-adlc/pull/485), which lands with this change, so `git diff 4f0548b7 HEAD`
shows this change alone.

Affected paths:

- `plugins/vh-adlc/scripts/loop/gate-paths.ts` (new), and `merge.ts`, `git-paths.ts`, `delivery.ts`, `review-scope.ts` and
  `tree-export.ts` beside it, the last only to share the letter-case function
- `plugins/vh-adlc/references/loop-settings.md` and `plugins/vh-adlc/references/authority.md`
- `docs/concepts/authority.md`, `docs/reference/compatibility.md` and `docs/user-guides/configuring-a-repository.md`
- the three plugin manifests, `plugin.json`, `.claude-plugin/plugin.json` and `.antigravity-plugin/plugin.json` in
  `plugins/vh-adlc`: 0.70.0, which #485 already sets
- `tests/vh-adlc/loop/merge.test.ts` and this record

Verification inputs: the affected paths, and the `delivery` and `review-scope` tests beside `merge.test.ts`.

Required checks: those three test files and PR CI pass.

## Evidence

- The new test failed before the change and passes after it. It also checks similar names, such as
  `docs/AGENTS-guide.md`, that must stay ordinary paths. After R-1 its extended list and two new tests failed first
  too.
- After R-2 the letter-case folding had tests that failed first. After R-3 the rule for links and submodules covers both
  sides of a change. Its tests run `mergeEligibility` on real commits: links and submodules added, moved, changed, removed
  and replaced, Git settings that leave paths out, a replacement object, and branches that merged each other. Eight parts of
  the rule were taken out in turn, and every time a test failed.
- Letter case: 101,366 names, every assigned character outside the Chinese extension planes with its case and accent
  variants, were created on a case-insensitive APFS volume. It held 14,403 of them as an earlier one. The folding puts
  every such pair together; the one before R-2 missed 13.
- Each name added after R-1 is in GitHub's, VS Code's or Git's own documentation. Two names R-1 proposed are left
  out: `.cursorrules`, which the page cursor.com's rules link now leads to does not mention, and `.vscode/mcp.json`, which VS Code's
  documentation says new Copilot configurations should not use.
- macOS, Bun 1.4.5: `merge`, `delivery`, `review-scope`, `rungs`, `plugin-version`, `glossary`, `model-free` and `check`:
  257 pass, 0 fail. The link tests ran ten times without a failure. That was before R-3.
- After R-4, `merge`, `delivery`, `rungs`, `review-scope`, `cli` and `check` on macOS: 265 pass, 0 fail. The new case for a
  shallow and a grafted clone is among them.
- The code R-4 read, with main merged in, macOS outside any sandbox, Bun 1.4.5: `bun test tests/vh-adlc/loop
  tests/vh-adlc/check.test.ts --timeout 60000`: 603 pass, 6 skip, 9 fail. The nine are in `owner-asks-live.test.ts`, which
  fails the same way on main on this Mac and runs in Linux CI.
- With #485's head `4f0548b7` merged in, which conflicted only in two adjacent imports of `delivery.ts` and the version,
  macOS, Bun 1.4.5: `merge`, `delivery`, `rungs`, `review-scope`, `glossary`, `model-free`, `plugin-version`, `pages`,
  `cli`, `check`, `plugin-version-check` and `docs-drift/examples`: 392 pass, 0 fail.

## Known limits

- The list names files the agent hosts read today. A repository with others adds them to `owner_gated_paths`.
- Every contract-verified PR that touches a symlink or a submodule waits for the owner, a bot's submodule update too.
- Not seen: files a PR adds or changes where an existing link points, or below it, when their own path is not gated.
- The delivery check and the rung selection keep their own path lists, `diffPaths` and `rangePaths`, with one merge base. Git
  settings can hide a submodule change from those. They decide which checks run, not who may merge, so that is a change of
  its own: [#461](https://github.com/michielvha/vh-adlc/issues/461).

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

### R-3

Target: `acc42c7982bb59532101dbe8ea1014c041c5494e`, run by the workstream orchestrator and limited to R-2's findings and
the changes since. CI run 51240564173 passed at that commit.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 23 commands, on macOS.
Reply: SHA-256 `1d6cce3ba3e54e8376f33924110477f0979e1b6bd5f44af3d36668aa19e3b3e8`, stored in full after the release, like R-1.

- R-2's F-01, about letter case, counts as resolved.
- F-01, blocking, about submodules: fixed by the owner's rule.
- F-02, blocking, about Git settings: fixed. The orchestrator added replacement objects, `diff.relative` and several merge
  bases; one list of Git arguments covers the settings.
- F-03, blocking, about removed and replaced links: fixed by the owner's rule.
- F-04, should-fix, about pages that state the rule differently: `loop-settings.md` states it once, with its limit, and the
  others point there.

### R-4

Target: `81f826403ad603a32e264851b8b1cdfa3a3753c8`, run by the workstream orchestrator through Copilot and limited to
R-3's findings and the changes since.
Model: `gpt-6.2-sol`. Isolation: procedural. A private clone, left unchanged; 22 commands.
Reply: SHA-256 `61bccfbd6982b7af84f36282f25fe292052ef67800c7e79b418565c345f5a838`, stored in full after the release, like R-1.

- R-3's four findings count as resolved.
- F-01, blocking, about a clone whose history is incomplete or changed locally: such a clone is refused, with a test.
- F-02, blocking, about repositories that did not opt in: `diffPaths` is as it is on main again.
- F-03, blocking, about the route, because the rule for links and submodules is a new condition: the owner's choice stands
  in for a separate spec. On 2026-12-23 they answered a list of decisions, option A of this approval list among them, with
  "yes to all five". On 2027-01-02, with this change on the list again, they answered: "please fix it and continue and bring
  all of this stuff out, and then yeah, please do fix all of this".

The orchestrator compares the changes since that target with these points instead of asking for another round.

## State

Review complete at R-4, apart from the comparison above. PR CI on the final head decides.
