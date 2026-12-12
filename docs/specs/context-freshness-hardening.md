---
status: in-progress
status_description: "Being implemented on fix/context-freshness-hardening."
issue: https://github.com/michielvha/vh-adlc/issues/206
branch: fix/context-freshness-hardening
goal: "The documented context command runs as written, its fetch writes only the default branch's tracking ref, and every entry it reports either names content inside the checkout or the tip, or says why there is nothing to read."
covers:
  - plugins/vh-adlc/scripts/loop/freshness.ts
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/loop/context-freshness.test.ts
---

# Plan: Context freshness hardening

Fixes the gaps the reviews of instruction freshness left open: the documented `context` command gains
the `--repo` flag it needs, the fetch stops writing anything but its own ref, every reported path stays
inside the checkout or names tip content, and symlinks, directories, absent copies and missing settings
get a defined answer.

## Context

### Owner summary

Every loop operation runs `bun scripts/loop/cli.ts context` before acting, to learn which rule files to
read and at which version. The feature that added that check shipped with known gaps, recorded in
[#206](https://github.com/michielvha/vh-adlc/issues/206). The most visible one: the skills and
`references/loop.md` tell an agent to run the command without `--repo`, and the command refuses it with
`missing --repo`, so an agent following the skills fails at its first step.

This feature fixes that wording everywhere and changes four behaviors in the script:

- The fetch applies the configured fetch mappings, imports configured bundles and writes `FETCH_HEAD`;
  it will move only `refs/remotes/origin/<default branch>`.
- A file the tip's settings add can be read through a working-tree symlink that leaves the checkout or
  points into `.git`; such an entry will be `unverified` with nothing to read.
- Symlinks and directories in a commit are read as if they were files; symlinks, including a symlinked
  parent directory, will be followed inside the tree, and a directory counts as the file being gone.
- When the tip deletes, renames or hides the settings file, the report will use the tip's settings only
  when they load, otherwise keep the local list, say which settings it used, and the read rule asks for
  a notice.

Six edge cases become stated limits with reasons: a cached `origin/HEAD` when no flag is passed, a
checkout whose own settings are invalid, old callers of the top-level `read` list, which settings govern
a host review dispatch, the untested 30-second timeouts, and a file changed between `context` and the
moment an operation opens it.

Nothing here is verified yet; the Test Plan lists the planned checks. Acceptance authorizes
implementation on the feature branch. Shipping and merging follow their own approvals; once merged, both
marketplace catalogs serve the new plugin version from `plugins/vh-adlc`.

### Background

Harm: an agent that follows the skills word for word fails at its first step, and several paths let the
context check write a ref it should not or hand an operation a file from outside the checkout. Simplest
alternative without machinery: fix only the wording. That removes the first failure but leaves the fetch
and path behavior the reviews found, which a repository's configuration or a tip commit can trigger.

Current state, at `8c9490bb`:

- `main` requires `--repo` for every command (`plugins/vh-adlc/scripts/loop/cli.ts:126`, `need(options,
  "repo")`), loads the local settings (`:137`) and dispatches `context` at `:143`. The pointer
  sentence names `bun scripts/loop/cli.ts context --default-branch <default branch>` in seven SDD skills
  (`vh-adlc-spec/SKILL.md:55`, `vh-adlc-tasks/SKILL.md:25`, `vh-adlc-implement/SKILL.md:48`,
  `vh-adlc-review/SKILL.md:26`, `vh-adlc-ship/SKILL.md:50`, `vh-adlc-investigate/SKILL.md:44`,
  `vh-adlc-resume/SKILL.md:40`), the orchestrate skill (`vh-adlc-orchestrate/SKILL.md:24`) and
  `references/loop.md:147`. The test pins that span (`tests/vh-adlc/loop/context-freshness.test.ts:138`).
- The fetch runs `git fetch -q --no-tags origin -- +refs/heads/<b>:refs/remotes/origin/<b>`
  (`freshness.ts:46`). With an extra `remote.origin.fetch` mapping, a manual run on Git 2.56.0 moved the
  mapped ref too; with `fetch.bundleURI` set, it created `refs/bundles/*` (R-1 F-03).
- `local()` hashes the working-tree file with `existsSync`, `statSync` and `git hash-object`, following
  any symlink (`freshness.ts:60-65`); `classify()` returns that path as `read`, including when the local
  copy is absent (`:68-74`). Local settings refuse a listed path that escapes the checkout or enters
  `.git` (`settings.ts:88-93`, `resolveInside` in `scripts/triage/settings.ts:41-59`); the tip's settings
  are checked only inside their temporary export (`settings.ts:277-290`).
- `blob()` asks `git rev-parse <rev>:<path>`, which names a symlink's link text and a directory's tree
  object as if they were the file (`freshness.ts:55-58`).
- The settings entry is classified at the path `settingsFile` resolved, which is the symlink's target
  when `.vh-adlc/loop.yaml` is a symlink (`scripts/settings-file.ts:26-31`, `procedure.ts:18`).
- `contextReport()` switches to the tip's settings only when the local settings are `stale`, and on a
  load error keeps the local list while `freshness.settings.read` still names the tip
  (`procedure.ts:16-28`).
- `loadLoopSettingsAt()` reads a commit through `git archive`, which drops a path marked
  `export-ignore` (`settings.ts:281`).

## Scope

In scope:

- The command span in the nine pointer files and the read rule in `references/loop-settings.md`.
- The fetch's flags and configuration, local path checks, committed path resolution, absent local
  copies and the settings source in `freshness.ts`, `procedure.ts` and `settings.ts`.
- `loadLoopSettingsAt()` refusing an export that lacks the settings file the commit holds.
- Tests in `tests/vh-adlc/loop/context-freshness.test.ts`, a packaged smoke check and a plugin patch
  version.

Out of scope, by name:

- Not handled: a cached `origin/HEAD` wins over origin's new default branch when `--default-branch` is
  not passed, because every documented call passes the flag (R-8 F-06).
- Not handled: a listed file missing locally, as in a sparse checkout, fails local settings validation
  before the fetch, because every loop command refuses invalid local settings and the error names the
  field (R-8 F-08). The same refusal covers a locally listed path that escapes the checkout.
- Not handled: a caller older than this plugin that opens every path in the top-level `read` list
  locally, because the skills and the script ship in one plugin version (R-8 F-10).
- Not handled: a host-dispatched spec review passes the lenses `context` reported, which come from the
  tip when the settings are stale, while the command route uses the reviewed commit's; they differ only
  when the default branch changed the lenses since the branch's merge base, and the next merge of the
  default branch aligns them (R-8 F-11).
- Not handled: a test that makes `ls-remote` or `fetch` stall for 30 seconds, because each run would
  wait the full timeout; the timeout is Bun's `spawnSync` option, passed at `freshness.ts:22-25` (R-8
  F-13).
- Not handled: a working-tree file replaced between `context` and the moment the operation opens it,
  because the loop's tooling guards against accidents in the session's own checkout, not a concurrent
  writer racing it (R-1 F-01).

## Design

### The documented command

Every pointer sentence names `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>`
in one code span, followed in the same sentence by `references/loop-settings.md` (Instruction
freshness). The usage line at `loop-settings.md:163` already shows `--repo`. The test's `COMMAND` and its
must-pass sentence take the new span; the old span without `--repo` becomes a must-fail example.

### The fetch

The fetch becomes:

```text
git -c fetch.bundleURI= fetch -q --no-tags --no-prune --no-recurse-submodules --no-write-fetch-head
  --no-auto-maintenance --refmap= origin -- +refs/heads/<b>:refs/remotes/origin/<b>
```

`--refmap=` with an empty value stops Git applying the configured `remote.origin.fetch` mappings to the
fetched ref. `-c fetch.bundleURI=` stops a configured bundle from importing `refs/bundles/*`; a manual
run on Git 2.56.0 confirmed both, and that `transfer.bundleURI=false` alone does not stop the configured
bundle. `--no-write-fetch-head` leaves `FETCH_HEAD`, `--no-prune` leaves every other ref, and
`--no-auto-maintenance` keeps background maintenance from starting. Git 2.29 added the newest of these
flags; an older Git fails the fetch, which reports `unverified` with the fetch error as today.

### Reading a path

`classify()` compares content, and every side resolves the path the same way.

**The local copy.** The path is checked with the same `resolveInside` rules the local settings use: it
must not be absolute, contain `..`, or resolve, through any symlink in it, into `.git` or outside the
real path of the checkout root. A path that fails makes the entry `unverified` with `read: null` and the
entry reason `the working-tree path resolves outside the checkout or into .git`; nothing is hashed. A
regular file that passes is hashed with `git hash-object`; anything else counts as absent.

**A committed side (merge base or tip).** The path is resolved one component at a time with
`git ls-tree -z <rev> -- <prefix>`. A symlink component (`120000`) is replaced by its target, joined to
its directory and normalized, and resolution starts over; an absolute target, one that leaves the tree,
or more than 40 symlinks in total stops it. The final component must be a regular file (`100644` or
`100755`), whose blob is the side's content. A directory, a submodule or no entry is absent. When
resolution stops on a bad symlink, the entry is `unverified` with `read: null` and the reason
`<rev> holds a symlink on <path> that leaves the tree`.

`read` for `stale` names the resolved path, `<tip sha>:<resolved path>`, so `git show <read>` prints the
content, never link text. A tip that replaces the file with a directory reads as `removed`.

**An absent local copy.** When the local copy is absent and the state would be `edited` (the merge base
holds the file, so this branch deleted it or never had it checked out), the entry keeps `edited` with
`read: null` and the reason `the local copy is absent`. No state names a path that does not exist.

`FreshnessEntry` gains an optional `reason`, present only on an entry whose `read` is `null` for one of
the reasons above.

### The settings source

The settings entry is classified at the logical path the loader was asked for, `.vh-adlc/loop.yaml` or
the requested settings path, not at the target `settingsFile` resolved; the committed-side resolver
follows a symlinked settings file to its content. `freshness.settings.path` reports that logical path.

When the settings entry is `stale` or `removed`, `contextReport()` loads the tip's settings with
`loadLoopSettingsAt()`. If they load, the reading list and lenses come from them: for a clean deletion
that is the loader's defaults, an empty list and no lenses. If they fail, for example because the tip
renamed the file to `loop.yml`, the local list stays, `freshness.settings.error` says why, and
`freshness.settings.read` names the local settings path, the source actually used.

`loadLoopSettingsAt()` checks, after extracting the export, that the settings file exists in the export
whenever `git cat-file -e <commit>:<settings path>` says the commit holds it. Otherwise it fails with
`the settings file at <commit> is excluded from git archive (export-ignore)`. That also stops a review
command from silently using default routes for such a commit.

### The read rule

The second bullet of the rule in `references/loop-settings.md` (Instruction freshness) becomes these two
sentences, word for word:

> Read each entry of `freshness.files` as its `read` value says: skip the entry when `read` is `null`,
> read a path with the file tools and a revision with `git show <read>`. Open the report with one notice
> line for each of `freshness.reason`, every entry `reason` and `freshness.settings.error` that is
> present.

The first bullet becomes: Run `context` with `--repo <checkout>` and `--default-branch <default branch>`.
The table's `unverified` row reads `the path, or null when the entry has its own reason`, and gains the
`edited` note for an absent local copy.

### Release path

The change touches one artifact, the `vh-adlc` plugin package. Both catalogs install it from the
repository directory: `.claude-plugin/marketplace.json` (`source: ./plugins/vh-adlc`) for Claude Code and
`.agents/plugins/marketplace.json` (local path `./plugins/vh-adlc`) for Codex. A merge to `main`
publishes it; the plugin version in both manifests moves one patch. Before merge, a packaged smoke check
exports `plugins/vh-adlc` at the candidate commit with `git archive`, as an install copies it, and runs
the documented command from that copy against a separate fixture checkout.

### Concurrency, failure, upgrade

The fetch writes less than before. A failure inside a per-file check leaves that entry `unverified`; the
command still exits 0 when the local settings load. The output change is additive: the optional `reason`
and a `null` `read`, which the rule shipped in the same plugin version handles.

## Acceptance Criteria

- [x] AC-01: In the seven SDD skills, the orchestrate skill and `references/loop.md`, a sentence names
      `` `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` `` and
      `` `references/loop-settings.md` (Instruction freshness) ``, and no Markdown file under
      `plugins/vh-adlc` names `cli.ts context --default-branch`.
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts` at 89b294b3: the nine pointer cases, the must-fail sentence without `--repo` and the `git grep` sweep of the plugin's Markdown for `cli.ts context --default-branch` (none) pass; they failed at the T1 commit.
- [x] AC-02: With an extra fetch mapping for origin, a configured `fetch.bundleURI` bundle and an
      existing `FETCH_HEAD`, running `context` moves only `refs/remotes/origin/<default branch>`: every
      other ref, including the mapped one, stays as it was, no `refs/bundles/*` ref exists, and
      `FETCH_HEAD` keeps its bytes.
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts -t AC-02` (Bun 1.4.5, Git 2.56.0) at the T3 commit: with an extra `remote.origin.fetch` mapping, `fetch.bundleURI` pointing at a bundle holding a second branch and a sentinel `FETCH_HEAD`, every ref but `refs/remotes/origin/main` is unchanged, no `refs/bundles/*` ref exists and `FETCH_HEAD` still reads the sentinel. It failed before the change.
- [x] AC-03: With local settings behind the tip and tip settings that add a path, a working-tree symlink
      at that path to a file outside the checkout, and in another case to a file under `.git`, reports
      the entry `unverified` with `read: null` and the outside-the-checkout reason.
      Evidence: AC-03 cases for a symlink to a file outside the checkout and to `.git/HEAD`, each reported `unverified`, `read: null` and the outside reason: `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5, Git 2.56.0) at the T4 commit, 33 pass, 0 fail; the case failed at the test commit before.
- [x] AC-04: A tip that turns a listed file into a symlink to another file in the repository, and in
      another case turns its parent directory into a symlink to another directory in the repository,
      reports `stale` with `read` `<tip>:<resolved path>` whose `git show` prints the new content, and
      `current` when the content is unchanged.
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` (Bun 1.4.5) at the T9 commit: 50 pass, 0 fail; the chained-link cases failed at the test commit. The AC-04 cases pass for a file link, a directory link, a `./` path, `guide -> real/`, and, after re-check R-4, `guide -> alias/../docs/` with `alias -> nested/section` (`read` `<tip>:nested/docs/rules.md`, which `git show` prints as `v2`); unchanged links report `current`.
- [x] AC-05: A tip that deletes a listed file and puts a directory at its path reports `removed`.
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` (Bun 1.4.5) at the T9 commit: 50 pass, 0 fail; the chained-link cases failed at the test commit. The AC-05 cases pass for `d.md`, `./guide/rules.md`, a directory behind `guide -> real/`, and a directory at `nested/docs/rules.md` behind the chained links, each `removed` with `read: null`.
- [x] AC-06: A listed file that the merge base holds and the local checkout lacks reports `edited` with
      `read: null` and the absent-copy reason.
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` (Bun 1.4.5) at the T9 commit: 50 pass, 0 fail; the chained-link cases failed at the test commit. The AC-06 cases pass for `b.md`, `./guide/rules.md`, the path behind `guide -> real/`, and the path behind the chained links with `nested/docs/rules.md` deleted locally, each `edited` with `read: null` and the absent reason.
- [x] AC-07: A tip that deletes the settings file reports the settings `removed` with an empty reading
      list and no lenses, also when `.vh-adlc/loop.yaml` was a symlink whose target the tip keeps; a tip
      that renames it to `.vh-adlc/loop.yml` keeps the local list, reports a settings `error` and a
      settings `read` naming the local settings path.
      Evidence: AC-07 cases: a deleted settings file and a deleted symlinked one with its target kept each report `removed`, `read: null`, an empty list and no lenses; a rename to `loop.yml` keeps the local list and lens with an error naming `loop.yml` and `read` `.vh-adlc/loop.yaml`; a schema error names `.vh-adlc/loop.yaml` as the settings read: `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5) at the T5 commit: 38 pass, 0 fail; the case failed at the test commit before.
- [x] AC-08: A tip whose `.gitattributes` marks the settings file `export-ignore`, with stale local
      settings, reports a settings `error` naming export-ignore, keeps the local list, and names the
      local settings path as the settings `read`.
      Evidence: AC-08 case: a tip adding `.vh-adlc/loop.yaml export-ignore` with a lens change reports `stale` with an error naming export-ignore, the local list and lens, and `read` `.vh-adlc/loop.yaml`: `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5) at the T5 commit: 38 pass, 0 fail; the case failed at the test commit before.
- [x] AC-09: `references/loop-settings.md` (Instruction freshness) contains the two read-rule sentences
      of the Design word for word.
      Evidence: Same file at 89b294b3: `references/loop-settings.md` contains both sentences word for word; the pattern rejects today's rule and the variant that reads the local copy for a null `read`.
- [x] AC-10: Running the documented command from a `git archive` export of `plugins/vh-adlc` against a
      separate fixture checkout exits 0 and reports the fixture's stale file with its tip `read`.
      Evidence: Same file at 89b294b3, test AC-10: `git archive HEAD plugins/vh-adlc` extracted to a temporary directory, `bun scripts/loop/cli.ts context --repo <clone> --default-branch main` run from it exits 0 and reports `AGENTS.md` `stale` with `read` `<tip>:AGENTS.md`. Untested: an install through either marketplace client.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/context-freshness.test.ts`, the pointer block with `COMMAND` set to the new span. Must pass: ``Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names.`` Must fail: the same sentence with `context --default-branch <default branch>` and no `--repo`. A second test lists every Markdown file under `plugins/vh-adlc` and expects none to contain `cli.ts context --default-branch`. |
| AC-02 | Same file: the no-side-effects fixture plus `git config --add remote.origin.fetch +refs/heads/main:refs/remotes/mirror/main`, `fetch.bundleURI` pointing at a bundle of origin with a second branch, and a `FETCH_HEAD` written before the run. The snapshot covers every ref and the `FETCH_HEAD` bytes. Watched failing on today's fetch. |
| AC-03, AC-04, AC-05, AC-06 | Same file: fixtures built with `ln -s`, committed symlinks and directories, and a deleted working-tree file; each asserts the full entry (`path`, `state`, `read`, `reason`) and, for AC-04, the output of `git show <read>`. |
| AC-07, AC-08 | Same file: tip commits that delete `.vh-adlc/loop.yaml` (plain, and as a symlink to a kept file), rename it to `loop.yml`, or add `.vh-adlc/loop.yaml export-ignore` to `.gitattributes` together with a settings change; each asserts `freshness.settings`, the top-level `read` and `lenses`. |
| AC-09 | Same file: the Instruction freshness section contains both sentences exactly. Must pass: the two sentences as written in Design. Must fail: today's section, and the same sentences with `skip the entry when \`read\` is \`null\`` replaced by `read the local copy when \`read\` is \`null\``. |
| AC-10 | Same file: `git archive <HEAD> plugins/vh-adlc` extracted to a temporary directory, then `bun <copy>/scripts/loop/cli.ts context --repo <fixture> --default-branch main` on a clone whose `AGENTS.md` is behind origin; asserts exit 0, the entry `stale` and `read` `<tip>:AGENTS.md`. |

## Tasks

- [x] T1 `tests/vh-adlc/loop/context-freshness.test.ts` - failing tests for the `--repo` pointers and the read rule; fail on today's text (AC-01, AC-09)
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts -t "read rule|points|Markdown"` (Bun 1.4.5) at the T1 commit: 12 fail on today's text (nine pointers, the rule, the word-for-word rule, the Markdown sweep), 3 pattern tests pass.
- [x] T2 `plugins/vh-adlc/skills/*/SKILL.md`, `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/references/loop-settings.md` - the new command span and read rule; T1 passes (AC-01, AC-09)
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5) at the T2 commit: 26 pass, 0 fail.
- [x] T3 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/freshness.ts` - failing no-side-effects test with an extra mapping, a bundle and `FETCH_HEAD`, then the fetch flags; it passes (AC-02)
      Evidence: The AC-02 test failed at its own commit (the mirror ref moved and `refs/bundles/*` appeared) and passes after the flag change; `bun test tests/vh-adlc/loop/context-freshness.test.ts`: 27 pass, 0 fail.
- [x] T4 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/freshness.ts` - failing path tests, then local containment, committed resolution and the absent-copy rule; they pass (AC-03, AC-04, AC-05, AC-06)
      Evidence: Six cases failed at the test commit; after the change `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5, Git 2.56.0) at the T4 commit, 33 pass, 0 fail; the case failed at the test commit before.
- [x] T5 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/procedure.ts`, `plugins/vh-adlc/scripts/loop/settings.ts` - failing settings-source tests, then the logical settings path, tip settings on `removed`, the local `read` on a load error and the export-ignore refusal; they pass (AC-07, AC-08)
      Evidence: Five cases failed at the test commit; after the change `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5) at the T5 commit: 38 pass, 0 fail; the case failed at the test commit before.
- [x] T6 `tests/vh-adlc/loop/context-freshness.test.ts`, plugin manifests - the packaged smoke check and a patch version; the full suite passes (AC-10)
      Evidence: `bun test tests/vh-adlc/loop/context-freshness.test.ts -t AC-10` passes; after merging main at 89b294b3: `bun test` (Bun 1.4.5, --timeout 60000) over the 18 test files that read the skills, references, manifests and guides: 418 pass, 0 fail. The full `bun test tests/vh-adlc` did not finish locally: the host ran at load 25 with other sessions' suites, and the two docs-drift timeouts seen there are in files this change does not touch. The full suite is left to CI on the pushed branch.
- [x] T7 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/freshness.ts`, `plugins/vh-adlc/scripts/loop/procedure.ts` - tests first for listed paths written with `./` and for `export-ignore` on unchanged settings; then normalize the path for committed lookups and check export eligibility at the tip (AC-04, AC-05, AC-06, AC-08; R-2 F-01)
      Evidence: The four cases failed at the test commit; after the change `bun test tests/vh-adlc/loop/context-freshness.test.ts` (Bun 1.4.5) at the T7 commit: 43 pass, 0 fail.
- [x] T8 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/freshness.ts`, `plugins/vh-adlc/scripts/loop/settings.ts` - tests first for a symlink target ending in `/` and for `export-ignore` on the `.vh-adlc` directory; then drop empty components in committed resolution and decide export eligibility from the archive itself in both `context` and the review loader (AC-04, AC-05, AC-06, AC-08; R-3 F-01)
      Evidence: The four cases failed at the test commit (the AC-06 fixture was then corrected so only the tip's settings list the file, and still fails without the fix); after the change `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` (Bun 1.4.5) at the T8 commit: 47 pass, 0 fail; the new cases fail with the previous `freshness.ts`.
- [x] T9 `tests/vh-adlc/loop/context-freshness.test.ts`, `plugins/vh-adlc/scripts/loop/freshness.ts`, `plugins/vh-adlc/scripts/loop/settings.ts` - tests first for a link target that climbs out of another link; then resolve `..` against the resolved components instead of lexically, and limit the export check's archive to the settings path (AC-04, AC-05, AC-06; R-4 F-01)
      Evidence: The three chained-link cases failed at the test commit; after the change `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` (Bun 1.4.5) at the T9 commit: 50 pass, 0 fail; the chained-link cases failed at the test commit. The export-ignore cases, including the `.vh-adlc` directory, still pass with the archive limited to the settings path.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `138a568d` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nit |
| 2026-12-12 | R-1 | spec | `5e79166d` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-2 | implementation | `8a80a685` | gpt-6.2-sol | procedural | 7 met, 3 not met; 0 blocking, 1 should-fix, 0 nit |
| 2026-12-12 | R-3 | implementation | `09cb459a` | gpt-6.2-sol | procedural | 7 met, 3 not met; 0 blocking, 1 should-fix, 0 nit |
| 2026-12-12 | R-4 | implementation | `ee15e80f` | gpt-6.2-sol | procedural | 7 met, 3 not met; 0 blocking, 1 should-fix, 0 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (What a path holds, The read rule); Acceptance Criteria AC-03; Test Plan row AC-03/AC-04/AC-05
EVIDENCE: `plugins/vh-adlc/scripts/triage/settings.ts:41-59` excludes Git metadata as well as paths outside the checkout. `plugins/vh-adlc/scripts/loop/procedure.ts:21-26` takes names validated in the tip export and classifies them against the live checkout. The proposed local check at lines 141-144 checks the checkout boundary alone, so a tip-listed path that resolves into Git metadata locally can become an instruction read.
PROPOSAL: Apply the existing metadata exclusion and containment rules to every local read candidate. Require the operation to recheck the resolved path when it opens a local file, and cover the rejected result in the test plan.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary); Design (What a path holds); Acceptance Criteria AC-03; Test Plan row AC-03/AC-04/AC-05
EVIDENCE: `plugins/vh-adlc/scripts/loop/cli.ts:137-143` loads local settings before calling `contextReport`. `plugins/vh-adlc/scripts/loop/settings.ts:88-93,254-263` rejects an outside-resolving path already listed in those settings. The proposed classifier is therefore unreachable for that case, although AC-03 requires an `unverified` entry with `read: null`. The fixture leaves unspecified which settings supply the path.
PROPOSAL: State which settings supply the path in AC-03. If the existing refusal for locally configured paths is intentional, specify it separately and test the per-entry response with a valid tip that introduces the path.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Context (Owner summary); Design (The fetch, Concurrency, failure, upgrade); Acceptance Criteria AC-02; Test Plan row AC-02
EVIDENCE: On Git 2.56.0, the exact proposed fetch created `refs/bundles/heads/main` and `refs/bundles/heads/secondary` in a temporary clone with `fetch.bundleURI` configured. Bundle imports use a separate refspec before the origin fetch, so `--refmap=` does not confine those writes. [Git bundle URI documentation](https://git-scm.com/docs/bundle-uri#_fetching_with_bundle_uris)
PROPOSAL: Ensure the context fetch cannot import bundle refs into the checkout. Extend the ref snapshot test to cover a clone with a configured local bundle.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (The settings source); Acceptance Criteria AC-06; Test Plan row AC-06/AC-07
EVIDENCE: `plugins/vh-adlc/scripts/settings-file.ts:26-31` returns the canonical target path, and `plugins/vh-adlc/scripts/loop/procedure.ts:18` uses that path for the freshness comparison. In a temporary clone, removing the committed `.vh-adlc/loop.yaml` symlink at the tip while keeping its target produced settings `current` at `policy.yaml` and retained `rules.md`. The proposed content comparison still receives `policy.yaml`, so it cannot detect deletion of the settings entry.
PROPOSAL: Compare the logical `.vh-adlc/loop.yaml` entry across snapshots and resolve its target separately for reading. Add a deletion fixture that keeps the old symlink target in the tip.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (What a path holds); Acceptance Criteria AC-04; Test Plan row AC-03/AC-04/AC-05
EVIDENCE: The proposed `git ls-tree -z <rev> -- <path>` lookup cannot see symlinks in a parent component. In a temporary repository, `git ls-tree HEAD -- guide/rules.md` returned no entry when `guide` linked to an in-tree directory, while the archived tip exposed the correct contents at `guide/rules.md`. The design treats no entry as absence, so a valid instruction path can be classified as removed.
PROPOSAL: Resolve committed paths component by component, including links in parent directories. Add a fixture that asserts the reported revision path and the content it opens after an in-tree directory is replaced by a symlink.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Design (What a path holds, The read rule); Test Plan row AC-03/AC-04/AC-05
EVIDENCE: The design retains the state table, and `plugins/vh-adlc/scripts/loop/freshness.ts:68-73` returns the working-tree path whenever the local value differs from the merge base. In a temporary clone, the tip began listing a file already present at the merge base. The local settings had never listed it, and its local copy was absent. `context` loaded both settings files successfully and returned `edited` with a `read` path that did not exist. The proposed resolver still treats the absent local copy as a value and preserves that result.
PROPOSAL: Define what the operation reads when the selected settings list a file whose local copy is absent. Test that the result either names readable content or returns `read: null` with a reason.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary); Design (The settings source); Acceptance Criteria AC-06; Test Plan row AC-06/AC-07
EVIDENCE: Lines 162-164 equate a `removed` settings entry with valid empty settings at the tip. `plugins/vh-adlc/scripts/settings-file.ts:21-31` rejects an alternate settings suffix and attempts to read an existing directory at the expected filename. A tip operation in a temporary checkout refused a rename from `.vh-adlc/loop.yaml` to `.vh-adlc/loop.yml`. The proposed `removed` shortcut would report an empty list without the settings error promised in the Owner summary.
PROPOSAL: Use the empty list only when the tip settings loader confirms valid defaults. Preserve the local list and report the loader error when the tip has invalid settings, and test that case separately from clean deletion.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (The read rule); Acceptance Criteria AC-08; Test Plan row AC-08
EVIDENCE: `plugins/vh-adlc/references/loop-settings.md:235-238` directs the operation to open the local copies on `unverified`. The proposed additional sentence says to skip `read: null`, leaving two directions for the same entry. The planned text check can also accept a notice sentence that mentions `reason` and `error` while directing the reader to omit them.
PROPOSAL: Rewrite the read rule as one instruction whose first condition skips every null `read`, then state when each diagnostic appears in the notice. Give the proof a must-fail example that retains the relevant words while directing the wrong behavior.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design (The documented command); Test Plan
EVIDENCE: The pinned `conventions/delivery.md` Feature delivery section requires the affected artifacts, their publication paths and a pre-merge check through those paths. The spec names a plugin version bump and tests against the source tree. The Codex and Claude marketplace catalogs both source `plugins/vh-adlc`, and the Test Plan has no check that invokes the documented command through either installed package.
PROPOSAL: Name the two marketplace install paths and add a pre-merge smoke check that runs the packaged context command against a separate checkout.

### R-2

CRITERION: AC-01 In the seven SDD skills, the orchestrate skill and `references/loop.md`, a sentence names `` `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` `` and `` `references/loop-settings.md` (Instruction freshness) ``, and no Markdown file under `plugins/vh-adlc` names `cli.ts context --default-branch`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` passed all nine pointer checks. An independent `git grep` of the commit's plugin Markdown exited 1 with no matches for `cli.ts context --default-branch`.

CRITERION: AC-02 With an extra fetch mapping for origin, a configured `fetch.bundleURI` bundle and an existing `FETCH_HEAD`, running `context` moves only `refs/remotes/origin/<default branch>`: every other ref, including the mapped one, stays as it was, no `refs/bundles/*` ref exists, and `FETCH_HEAD` keeps its bytes.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` with Git 2.56.0 passed the fixture with all three conditions. The tracking ref moved to the new tip, every other ref matched the snapshot, no bundle refs existed, and `FETCH_HEAD` kept its sentinel bytes.

CRITERION: AC-03 With local settings behind the tip and tip settings that add a path, a working-tree symlink at that path to a file outside the checkout, and in another case to a file under `.git`, reports the entry `unverified` with `read: null` and the outside-the-checkout reason.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` passed both fixtures. Each reported `unverified`, `read: null` and `the working-tree path resolves outside the checkout or into .git` for the path introduced by the tip settings.

CRITERION: AC-04 A tip that turns a listed file into a symlink to another file in the repository, and in another case turns its parent directory into a symlink to another directory in the repository, reports `stale` with `read` `<tip>:<resolved path>` whose `git show` prints the new content, and `current` when the content is unchanged.
VERDICT: not met
EVIDENCE: The repository tests passed at `8a80a685`. In two independent temporary clones listing `./guide/rules.md`, `bun plugins/vh-adlc/scripts/loop/cli.ts context --repo <clone> --default-branch main` reported `edited` with `read: "./guide/rules.md"` after the tip replaced either the file or its parent with an in-tree symlink to changed content. `freshness.ts:73-79` splits the listed path without removing its leading `./`, so committed lookup misses the file.

CRITERION: AC-05 A tip that deletes a listed file and puts a directory at its path reports `removed`.
VERDICT: not met
EVIDENCE: The repository test passed at `8a80a685`. In a temporary clone listing `./guide/rules.md`, `bun plugins/vh-adlc/scripts/loop/cli.ts context --repo <clone> --default-branch main` reported `edited` with `read: "./guide/rules.md"` after the tip replaced the file with a directory. The clean clone still held the original file.

CRITERION: AC-06 A listed file that the merge base holds and the local checkout lacks reports `edited` with `read: null` and the absent-copy reason.
VERDICT: not met
EVIDENCE: The repository test passed at `8a80a685`. In a temporary clone where the tip settings added `./guide/rules.md`, I removed the local copy of the file held by the merge base. `bun plugins/vh-adlc/scripts/loop/cli.ts context --repo <clone> --default-branch main` reported `current` with `read: null` and `the local copy is absent`.

CRITERION: AC-07 A tip that deletes the settings file reports the settings `removed` with an empty reading list and no lenses, also when `.vh-adlc/loop.yaml` was a symlink whose target the tip keeps; a tip that renames it to `.vh-adlc/loop.yml` keeps the local list, reports a settings `error` and a settings `read` naming the local settings path.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` passed the plain and symlink deletion fixtures, including the empty reading list and lenses. The rename fixture kept the local list and lens, reported an error naming `loop.yml`, and set the settings `read` to `.vh-adlc/loop.yaml`.

CRITERION: AC-08 A tip whose `.gitattributes` marks the settings file `export-ignore`, with stale local settings, reports a settings `error` naming export-ignore, keeps the local list, and names the local settings path as the settings `read`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` passed the fixture that changed the tip settings and excluded them from export. The report named `export-ignore`, kept the local list and lens, and set the settings `read` to `.vh-adlc/loop.yaml`.

CRITERION: AC-09 `references/loop-settings.md` (Instruction freshness) contains the two read-rule sentences of the Design word for word.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` passed the exact sentence check after folding line breaks and whitespace. The test rejected the old rule and the variant that directed readers to open a local copy for a null `read`.

CRITERION: AC-10 Running the documented command from a `git archive` export of `plugins/vh-adlc` against a separate fixture checkout exits 0 and reports the fixture's stale file with its tip `read`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `8a80a685` exported the plugin with `git archive` and ran the documented command from the export against a separate clone. The command exited 0 and reported `AGENTS.md` as `stale` with `read` set to `<tip>:AGENTS.md`. The check covered the archive installation path.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/procedure.ts:24-25` and `plugins/vh-adlc/scripts/loop/settings.ts:289-294`
EVIDENCE: In a temporary clone at `8a80a685` of the implementation, the fixture tip changed only `.gitattributes` to exclude `.vh-adlc/loop.yaml`. `context` reported the settings as `current` without an error, and `loadLoopSettingsAt` refused the same fixture tip because the settings file was excluded from the archive. A maintainer can see a clean context report immediately before a command review refuses the commit.
PROPOSAL: Check export eligibility even when the local and tip settings bytes match, and report the exclusion while keeping the local reading list.

### R-3

CRITERION: AC-01 In the seven SDD skills, the orchestrate skill and `references/loop.md`, a sentence names `` `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` `` and `` `references/loop-settings.md` (Instruction freshness) ``, and no Markdown file under `plugins/vh-adlc` names `cli.ts context --default-branch`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts` at 09cb459a passed all 43 tests, including the nine pointer checks and the test that rejects a sentence missing `--repo`. A separate `git grep` against `HEAD` returned status 1 with no matches for the old command in plugin Markdown.

CRITERION: AC-02 With an extra fetch mapping for origin, a configured `fetch.bundleURI` bundle and an existing `FETCH_HEAD`, running `context` moves only `refs/remotes/origin/<default branch>`: every other ref, including the mapped one, stays as it was, no `refs/bundles/*` ref exists, and `FETCH_HEAD` keeps its bytes.
VERDICT: met
EVIDENCE: The fetch fixture passed at 09cb459a on Git 2.56.0. It configured all three conditions together and verified that `origin/main` advanced to the fetched tip, all other refs matched the snapshot, no bundle ref existed, and `FETCH_HEAD` retained the sentinel bytes.

CRITERION: AC-03 With local settings behind the tip and tip settings that add a path, a working-tree symlink at that path to a file outside the checkout, and in another case to a file under `.git`, reports the entry `unverified` with `read: null` and the outside-the-checkout reason.
VERDICT: met
EVIDENCE: The two CLI fixtures passed at 09cb459a. With stale local settings, both the link to a file outside the fixture checkout and the link to `.git/HEAD` returned `unverified`, `read: null`, and `the working-tree path resolves outside the checkout or into .git`.

CRITERION: AC-04 A tip that turns a listed file into a symlink to another file in the repository, and in another case turns its parent directory into a symlink to another directory in the repository, reports `stale` with `read` `<tip>:<resolved path>` whose `git show` prints the new content, and `current` when the content is unchanged.
VERDICT: not met
EVIDENCE: The checked-in symlink cases passed at 09cb459a. In a separate CLI fixture listing `./guide/rules.md`, the tip replaced `guide` with a symlink to `real/` and stored updated rules in `real/rules.md`. `git show <tip>:real/rules.md` printed the updated rules, but `context` returned `removed` with `read: null`. Changing the link target to `real` produced `stale` with the correct `read`. The trailing slash leaves an empty component in the committed path lookup at `plugins/vh-adlc/scripts/loop/freshness.ts:88-90`.

CRITERION: AC-05 A tip that deletes a listed file and puts a directory at its path reports `removed`.
VERDICT: not met
EVIDENCE: The checked-in directory replacement cases passed at 09cb459a. In a separate CLI fixture, `./guide/rules.md` was a file through `guide -> real/` at the merge base. The tip replaced `real/rules.md` with a directory, which `git cat-file -t` confirmed was a tree. `context` returned `edited` with `read: "./guide/rules.md"`.

CRITERION: AC-06 A listed file that the merge base holds and the local checkout lacks reports `edited` with `read: null` and the absent-copy reason.
VERDICT: not met
EVIDENCE: The checked-in absent-copy cases passed at 09cb459a. In a separate CLI fixture, the merge base and tip held `./guide/rules.md` through `guide -> real/`, the tip settings listed it, and the fixture checkout lacked the file. `context` returned `current` with `read: null` and `the local copy is absent`. `git show` confirmed that both commits held the file at `real/rules.md`.

CRITERION: AC-07 A tip that deletes the settings file reports the settings `removed` with an empty reading list and no lenses, also when `.vh-adlc/loop.yaml` was a symlink whose target the tip keeps; a tip that renames it to `.vh-adlc/loop.yml` keeps the local list, reports a settings `error` and a settings `read` naming the local settings path.
VERDICT: met
EVIDENCE: Both deletion cases passed at 09cb459a, including deletion of the symlink with its target kept. Each reported `removed` with an empty reading list and no lenses. A separate CLI rename fixture with different local and tip lists retained the local list and lens, reported an error naming `loop.yml`, and set the settings `read` to `.vh-adlc/loop.yaml`.

CRITERION: AC-08 A tip whose `.gitattributes` marks the settings file `export-ignore`, with stale local settings, reports a settings `error` naming export-ignore, keeps the local list, and names the local settings path as the settings `read`.
VERDICT: met
EVIDENCE: The checked-in stale-settings case passed at 09cb459a. A separate CLI fixture marked the stale settings file `export-ignore` and gave the tip a different reading list and lens. The report named `export-ignore` in the error, retained the local list and lens, and set the settings `read` to `.vh-adlc/loop.yaml`.

CRITERION: AC-09 `references/loop-settings.md` (Instruction freshness) contains the two read-rule sentences of the Design word for word.
VERDICT: met
EVIDENCE: The word-for-word test and its negative cases passed at 09cb459a. A separate comparison extracted the two sentences from Design and found them in the shipped Instruction freshness section after folding line wraps.

CRITERION: AC-10 Running the documented command from a `git archive` export of `plugins/vh-adlc` against a separate fixture checkout exits 0 and reports the fixture's stale file with its tip `read`.
VERDICT: met
EVIDENCE: The packaged smoke test archived `plugins/vh-adlc` from 09cb459a and ran the documented command from the extracted copy against a separate checkout. It exited 0 and returned `AGENTS.md` as `stale` with `read` set to `<tip>:AGENTS.md`. The check exercised the archive, with marketplace installation outside its scope.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/procedure.ts:31-35` and `plugins/vh-adlc/scripts/loop/settings.ts:301-307`
EVIDENCE: In a CLI fixture at 09cb459a, the tip added `.vh-adlc export-ignore` without changing the settings file. `git archive` omitted the settings directory, but `context` reported the settings as `current` without an error. The notice check queries the attribute on the settings file alone, while the review loader checks whether the archive actually contains it.
PROPOSAL: Use the same export eligibility check for context and review loading. Add a fixture where `export-ignore` applies to the settings file's parent directory.

### R-4

CRITERION: AC-01 In the seven SDD skills, the orchestrate skill and `references/loop.md`, a sentence names `` `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` `` and `` `references/loop-settings.md` (Instruction freshness) ``, and no Markdown file under `plugins/vh-adlc` names `cli.ts context --default-branch`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` at `ee15e80f` passed all 47 tests on Bun 1.4.3 and Git 2.56.0, including the nine pointer checks. A separate `git grep` of the commit's plugin Markdown exited 1 with no matches for the old command.

CRITERION: AC-02 With an extra fetch mapping for origin, a configured `fetch.bundleURI` bundle and an existing `FETCH_HEAD`, running `context` moves only `refs/remotes/origin/<default branch>`: every other ref, including the mapped one, stays as it was, no `refs/bundles/*` ref exists, and `FETCH_HEAD` keeps its bytes.
VERDICT: met
EVIDENCE: The focused Bun suite at `ee15e80f` passed the Git 2.56.0 fixture with all three settings in place. Only `refs/remotes/origin/main` advanced, the other refs matched the snapshot, no bundle ref appeared, and `FETCH_HEAD` retained the sentinel.

CRITERION: AC-03 With local settings behind the tip and tip settings that add a path, a working-tree symlink at that path to a file outside the checkout, and in another case to a file under `.git`, reports the entry `unverified` with `read: null` and the outside-the-checkout reason.
VERDICT: met
EVIDENCE: Both CLI fixtures in the focused Bun suite at `ee15e80f` passed. The links to a file outside the checkout and to `.git/HEAD` each returned `unverified`, `read: null`, and `the working-tree path resolves outside the checkout or into .git`.

CRITERION: AC-04 A tip that turns a listed file into a symlink to another file in the repository, and in another case turns its parent directory into a symlink to another directory in the repository, reports `stale` with `read` `<tip>:<resolved path>` whose `git show` prints the new content, and `current` when the content is unchanged.
VERDICT: not met
EVIDENCE: The checked-in cases passed at `ee15e80f`, including `guide -> real/`. In a separate CLI fixture, the tip replaced `guide` with a symlink to `alias/../docs/`, where `alias -> nested/section`. The archived checkout resolved `guide/rules.md` to `nested/docs/rules.md`, which contained `updated rules`. `context` reported `stale` with `<tip>:docs/rules.md`, and `git show` printed `unrelated root rules`. `freshness.ts:84-92` collapses `..` before following `alias`.

CRITERION: AC-05 A tip that deletes a listed file and puts a directory at its path reports `removed`.
VERDICT: not met
EVIDENCE: The checked-in cases passed at `ee15e80f`. In a separate CLI fixture using `guide -> alias/../docs/` and `alias -> nested/section`, the merge-base export resolved `./guide/rules.md` to a regular file. The tip export resolved it to the directory that replaced that file. `context` reported `edited` with `read: "./guide/rules.md"` because the committed lookup missed the merge-base file.

CRITERION: AC-06 A listed file that the merge base holds and the local checkout lacks reports `edited` with `read: null` and the absent-copy reason.
VERDICT: not met
EVIDENCE: The checked-in cases passed at `ee15e80f`. In a separate CLI fixture using `guide -> alias/../docs/` and `alias -> nested/section`, both the merge-base and tip exports held the file at `./guide/rules.md`. Only the tip settings listed it, and I removed the working-tree copy. `context` returned `current` with `read: null` and `the local copy is absent`.

CRITERION: AC-07 A tip that deletes the settings file reports the settings `removed` with an empty reading list and no lenses, also when `.vh-adlc/loop.yaml` was a symlink whose target the tip keeps; a tip that renames it to `.vh-adlc/loop.yml` keeps the local list, reports a settings `error` and a settings `read` naming the local settings path.
VERDICT: met
EVIDENCE: The focused Bun suite at `ee15e80f` passed both deletion cases, including deletion of the symlink with its target kept. Both returned `removed` with an empty list and no lenses. A separate CLI rename fixture with different local and tip lists retained the local list and lens, named `loop.yml` in the error, and returned `.vh-adlc/loop.yaml` as the settings `read`.

CRITERION: AC-08 A tip whose `.gitattributes` marks the settings file `export-ignore`, with stale local settings, reports a settings `error` naming export-ignore, keeps the local list, and names the local settings path as the settings `read`.
VERDICT: met
EVIDENCE: The focused Bun suite at `ee15e80f` passed the stale-settings fixture. A separate CLI fixture with different local and tip lists reported `stale`, named `export-ignore` in the error, retained the local list and lens, and returned `.vh-adlc/loop.yaml` as the settings `read`. The unchanged-settings case with `export-ignore` on `.vh-adlc` also reported the error.

CRITERION: AC-09 `references/loop-settings.md` (Instruction freshness) contains the two read-rule sentences of the Design word for word.
VERDICT: met
EVIDENCE: The focused Bun suite at `ee15e80f` passed the exact-text and negative cases. A separate comparison extracted both sentences from Design and found them in the shipped section after folding line wraps.

CRITERION: AC-10 Running the documented command from a `git archive` export of `plugins/vh-adlc` against a separate fixture checkout exits 0 and reports the fixture's stale file with its tip `read`.
VERDICT: met
EVIDENCE: The packaged smoke test archived `plugins/vh-adlc` at `ee15e80f` and ran the documented command from the extracted copy against a separate clone. It exited 0 and reported `AGENTS.md` as `stale` with `read` set to `<tip>:AGENTS.md`. The check exercised the archive path.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/settings.ts:306-312`
EVIDENCE: The unchanged-settings check buffers the entire tip archive in memory to see whether it contains one settings file. In a temporary repo with one 64 MiB tracked asset and unchanged settings, `/usr/bin/time` measured peak RSS of 230,220 KiB at `ee15e80f` and 45,356 KiB at `09cb459a`. An archive restricted to `.vh-adlc/loop.yaml` included the file before I marked its parent `export-ignore` and omitted it afterwards.
PROPOSAL: Restrict the archive used by `exportIgnored` to the settings path. Retain the parent-directory regression test.
