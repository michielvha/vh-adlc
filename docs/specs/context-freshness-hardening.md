---
status: draft
status_description: "Written; waiting for its advisory spec review."
issue: https://github.com/michielvha/vh-adlc/issues/206
goal: "The documented context command runs as written, its fetch moves only the default branch's tracking ref, and every path it reports stays inside the checkout and names the content an operation should read."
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
the `--repo` flag it needs, the fetch stops touching other refs and `FETCH_HEAD`, a listed path never
resolves outside the checkout, and symlinks, directories and missing settings at the tip get a defined
answer.

## Context

### Owner summary

Every loop operation runs `bun scripts/loop/cli.ts context` before acting, to learn which rule files to
read and at which version. The feature that added that check shipped with known gaps, recorded in
[#206](https://github.com/michielvha/vh-adlc/issues/206). The most visible one: the skills and
`references/loop.md` tell an agent to run the command without `--repo`, and the command refuses it with
`missing --repo`, so the first thing an agent following the skills sees is an error.

This feature fixes that wording everywhere, and fixes four behaviors in the script:

- The fetch uses the configured fetch mappings and writes `FETCH_HEAD`; it will use only its own
  refspec and write nothing else.
- A listed path whose working-tree copy is a symlink pointing outside the checkout is hashed and
  returned as a readable path; it will be reported as `unverified` with no path to read.
- Symlinks and directories at the tip are read as if they were files; symlinks will be followed inside
  the tree, and a directory counts as the file being gone.
- When the tip deletes or hides the settings file, or its settings fail to load, the report will say
  which settings it actually used, and the read rule asks for a notice.

Five edge cases become stated limits with reasons: a cached `origin/HEAD` when no flag is passed, a
checkout whose own settings are invalid, old callers of the `read` list, which settings govern a host
review dispatch, and the untested 30-second timeouts.

Nothing here is verified yet; the Test Plan lists the planned checks. Acceptance authorizes the script,
reference and skill changes, their tests and a plugin patch version bump.

### Background

Harm: an agent that follows the skills word for word fails at its first step, and three paths let the
context check report or touch something it should not: another remote-tracking ref, `FETCH_HEAD`, or a
file outside the checkout. Simplest alternative without machinery: fix only the wording. That removes
the first failure but leaves the fetch and path behavior the reviews found, which a repository's
configuration or a hostile tip can trigger.

Current state, at `8c9490bb`:

- `main` requires `--repo` for every command (`plugins/vh-adlc/scripts/loop/cli.ts:126`, `need(options,
  "repo")`), and `context` is dispatched at `cli.ts:143`. The pointer sentence names
  `bun scripts/loop/cli.ts context --default-branch <default branch>` in seven SDD skills
  (`vh-adlc-spec/SKILL.md:55`, `vh-adlc-tasks/SKILL.md:25`, `vh-adlc-implement/SKILL.md:48`,
  `vh-adlc-review/SKILL.md:26`, `vh-adlc-ship/SKILL.md:50`, `vh-adlc-investigate/SKILL.md:44`,
  `vh-adlc-resume/SKILL.md:40`), the orchestrate skill (`vh-adlc-orchestrate/SKILL.md:24`) and
  `references/loop.md:147`. The test pins that span (`tests/vh-adlc/loop/context-freshness.test.ts:138`).
- The fetch runs `git fetch -q --no-tags origin -- +refs/heads/<b>:refs/remotes/origin/<b>`
  (`freshness.ts:46`).
- `local()` hashes the working-tree file with `existsSync`, `statSync` and `git hash-object`, following
  any symlink (`freshness.ts:60-65`); `classify()` returns that path as `read` (`:68-74`). Containment
  is checked only for the local settings (`settings.ts:88-93`, `file`) and, for the tip's settings, inside the
  temporary export (`settings.ts:277-290`).
- `blob()` asks `git rev-parse <rev>:<path>`, which names a symlink's link text and a directory's tree
  object as if they were the file (`freshness.ts:55-58`).
- `contextReport()` switches to the tip's settings only when the local settings are `stale`, and on a
  load error keeps the local list while `freshness.settings.read` still names the tip
  (`procedure.ts:16-28`).
- `loadLoopSettingsAt()` reads a commit through `git archive`, which drops a path marked
  `export-ignore` (`settings.ts:281`).

## Scope

In scope:

- The command span in the nine pointer files and the rule in `references/loop-settings.md`.
- The fetch flags, local path containment, committed entry types and the settings source in
  `freshness.ts`, `procedure.ts` and `settings.ts`.
- `loadLoopSettingsAt()` refusing an export that lacks the settings file the commit holds.
- Tests in `tests/vh-adlc/loop/context-freshness.test.ts` and a plugin patch version.

Out of scope, by name:

- Not handled: a cached `origin/HEAD` wins over origin's new default branch when `--default-branch` is
  not passed, because every documented call passes the flag (R-8 F-06).
- Not handled: a listed file missing locally, as in a sparse checkout, fails local settings validation
  before the fetch, because every loop command refuses invalid local settings and the error names the
  field (R-8 F-08).
- Not handled: a caller older than this plugin that opens every path in the top-level `read` list
  locally, because the skills and the script ship in one plugin version (R-8 F-10).
- Not handled: a host-dispatched spec review passes the lenses `context` reported, which come from the
  tip when the settings are stale, while the command route uses the reviewed commit's; they differ only
  when the default branch changed the lenses since the branch's merge base, and the next merge of the
  default branch aligns them (R-8 F-11).
- Not handled: a test that makes `ls-remote` or `fetch` stall for 30 seconds, because each run would
  wait the full timeout; the timeout is Bun's `spawnSync` option, passed at `freshness.ts:22-25` (R-8
  F-13).

## Design

### The documented command

Every pointer sentence names `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>`
in one code span, followed in the same sentence by `references/loop-settings.md` (Instruction
freshness). The first bullet of the rule reads: Run `context` with `--repo <checkout>` and
`--default-branch <default branch>`. The usage line at `loop-settings.md:163` already shows `--repo`.
The test's `COMMAND` and its must-pass sentence take the new span; the old span without `--repo` becomes
a must-fail example.

### The fetch

The fetch becomes `git fetch -q --no-tags --no-recurse-submodules --no-write-fetch-head --refmap= origin
-- +refs/heads/<b>:refs/remotes/origin/<b>`. `--refmap=` with an empty value stops Git applying the
configured `remote.origin.fetch` mappings to the fetched ref, so only the explicit destination moves.
`--no-write-fetch-head` leaves `FETCH_HEAD` alone. Git 2.29 added that flag; an older Git fails the fetch,
which reports `unverified` with the fetch error as today.

### What a path holds

`classify()` compares content, and every side now resolves the path the same way:

- **The local copy.** `lstat` the working-tree path. If it or a parent is a symlink, take its real path;
  if that is outside the real path of the checkout root, the entry is `unverified` with `read: null` and
  an entry-level `reason`, `the working-tree copy resolves outside the checkout`, and nothing is hashed.
  A regular file inside the checkout is hashed with `git hash-object`; anything else is absent.
- **A committed side (merge base or tip).** `git ls-tree -z <rev> -- <path>` gives the entry's mode. A
  regular file (`100644` or `100755`) is its blob. A symlink (`120000`) is followed: its blob holds the
  target, which is joined to the link's directory and normalized; an absolute target or one that leaves
  the tree stops resolution, and so do more than 8 hops. A directory (`040000`), a submodule (`160000`)
  or no entry is absent.
- When a committed side's symlink cannot be resolved inside the tree, the entry is `unverified` with
  `read: null` and the reason `<rev> holds a symlink at <path> that leaves the tree`.

The states keep their table. `read` for `stale` names the resolved path: `<tip sha>:<resolved path>`, so
`git show <read>` prints content, never link text. A tip that replaces the file with a directory reads
as `removed`.

`FreshnessEntry` gains an optional `reason`, present only on an `unverified` entry that the per-file
rules above produced.

### The settings source

`contextReport()` takes the tip's settings when the local settings are `stale` or `removed`. For
`removed`, the tip has no settings file, so the list is empty and there are no lenses, which is what an
operation at the tip would see.

`loadLoopSettingsAt()` checks, after extracting the export, that the settings file exists in the export
whenever `git cat-file -e <commit>:<settings path>` says the commit holds it. Otherwise it fails with
`the settings file at <commit> is excluded from git archive (export-ignore)`. That also stops a review
command from silently using default routes for such a commit.

When the tip's settings fail to load, `freshness.settings` keeps `state: "stale"` and its `error`, and
its `read` becomes the local settings path, the source actually used.

### The read rule

The rule gains one sentence in its second bullet: an entry whose `read` is `null` is not read; an
`unverified` entry with its own `reason`, and a `freshness.settings.error`, each add a line naming it to
the notice that opens the report. The table's `unverified` row says `the path, or null when the entry
has its own reason`.

### Concurrency, failure, upgrade

No new writes. The fetch writes less than before. A failure inside a per-file check leaves that entry
`unverified`; the command still exits 0 when the local settings load. The output change is additive: the
optional `reason` and a `null` `read` on `unverified`, which the rule shipped in the same plugin version
handles.

## Acceptance Criteria

- [ ] AC-01: In the seven SDD skills, the orchestrate skill and `references/loop.md`, a sentence names
      `` `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` `` and
      `` `references/loop-settings.md` (Instruction freshness) ``, and no file in `plugins/vh-adlc` names
      the context command with `--default-branch` but without `--repo`.
- [ ] AC-02: With an extra fetch mapping configured for origin and an existing `FETCH_HEAD`, running
      `context` moves only `refs/remotes/origin/<default branch>`, leaving the other mapping's ref and
      `FETCH_HEAD` byte for byte as they were.
- [ ] AC-03: A listed path whose working-tree copy is a symlink to a file outside the checkout, with the
      same content as the tip, reports `unverified` with `read: null` and the outside-the-checkout reason.
- [ ] AC-04: A tip that turns a listed file into a symlink to another file in the repository reports
      `stale` with `read` `<tip>:<target path>` when the content differs, and `current` when it is the
      same.
- [ ] AC-05: A tip that deletes a listed file and puts a directory at its path reports `removed`.
- [ ] AC-06: A tip that deletes the settings file reports the settings `removed` and an empty reading
      list with no lenses.
- [ ] AC-07: A tip whose `.gitattributes` marks the settings file `export-ignore`, with stale local
      settings, reports a settings `error` naming export-ignore, keeps the local list, and
      `freshness.settings.read` names the local settings path.
- [ ] AC-08: `references/loop-settings.md` (Instruction freshness) says a `null` `read` is not read and
      that an entry `reason` and a settings `error` each go into the report's opening notice.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/context-freshness.test.ts`, the AC-07 block of instruction freshness with `COMMAND` set to the new span. Must pass: ``Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names.`` Must fail: the same sentence with `context --default-branch <default branch>` and no `--repo`. A second test greps every Markdown file under `plugins/vh-adlc` for `cli.ts context --default-branch` and expects none. |
| AC-02 | Same file: the existing no-side-effects fixture plus `git config --add remote.origin.fetch +refs/heads/main:refs/remotes/mirror/main` and a `FETCH_HEAD` written before the run; the snapshot includes `refs/remotes/mirror/main` and the `FETCH_HEAD` bytes. Watched failing on today's fetch. |
| AC-03, AC-04, AC-05 | Same file: fixtures built with `ln -s` and committed symlinks and directories; each asserts the full entry (`path`, `state`, `read`, `reason`). |
| AC-06, AC-07 | Same file: tip commits that delete `.vh-adlc/loop.yaml`, or add `.vh-adlc/loop.yaml export-ignore` to `.gitattributes` together with a settings change; asserts `freshness.settings`, `read` and `lenses`. |
| AC-08 | Same file: a text test on the Instruction freshness section. Must pass: a section containing `` `read` is `null` `` and the words `reason` and `error` in the notice sentence. Must fail: today's section. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `138a568d` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nit |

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
