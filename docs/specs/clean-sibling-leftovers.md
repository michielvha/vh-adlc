---
status: draft
status_description: "Drafted for #281; waits for an independent spec review and the owner's answers to Q1 to Q4."
issue: https://github.com/michielvha/vh-adlc/issues/281
goal: "Long operation runs leave nothing beside the repository, and vh-adlc clean finds and removes the work directories and review archives a repository's manifest says it owns there, with the same age, ownership and in-use checks it applies in /tmp, never touching another directory."
covers:
  - internal/clean/
  - cmd/vh-adlc/
  - plugins/vh-adlc/references/clean.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/maintenance.md
  - plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md
  - docs/reference/cli.md
  - docs/user-guides/workflows.md
  - docs/user-guides/configuring-a-repository.md
  - tests/vh-adlc/clean-siblings.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Clean finds leftovers beside the repository

## Context

### Owner summary

On an adopter host the root filesystem reached 88% although `vh-adlc clean` ran regularly. The space sat
in the repository's parent directory, which `clean` never reads: one maintenance run's work directory
held about 453 GB after two weeks (one full clone per step and review, scanner databases, a Go build
cache, browser profiles and a private Docker daemon's root-owned data), and two review archives held
54 GB and 12 GB. Each run made a new directory with a random suffix, so they piled up.

With this feature:

- The loop's scratch rule says where scratch goes: under the project's temp root from `vh-adlc env`, or
  `$TMPDIR` when the project declares none, never in the repository's parent directory. It also says a
  run uses the host's existing container engine and never starts its own daemon.
- The repository's `.vh-adlc/cleanup.yaml` can declare `siblings`: globs matched against names in the
  repository's parent directory, each with an age, and optionally `entries: true` to age the entries
  inside a matched directory one by one (a retention rule for review archives).
- `vh-adlc clean --dry-run` lists what those rules match, and `clean --siblings` removes what is
  abandoned. Without the flag a dry run still lists abandoned siblings under `needs_flag`, as it does
  for Compose projects and kind clusters.
- A sibling is kept when it is the repository itself, any Git work tree or repository, a registered
  worktree of this repository, a symlink, owned by another user, a mount point, in use by a process or
  container, or younger than its age. Root-owned files inside a matched directory make its removal fail
  visibly; `clean` never escalates.

Nothing is built in for siblings: the binary removes only what the repository's default-branch manifest
names there, because the parent directory is shared with other repositories and the user's own files.
Adopters add rules for their legacy shapes, such as `<repo>-maintenance-*`.

Four decisions are yours (Open Questions): whether sibling removal needs the `--siblings` flag, how
archives are retained, where resumable runs keep scratch, and the container engine rule. No check has
run yet; the Test Plan uses temporary fixtures only, never real directories on any host.

### Facts

- `clean` reads only top-level `/tmp` entries, the project's temp root and, with flags, Compose projects
  and kind clusters (`plugins/vh-adlc/references/clean.md:3`, `internal/clean/files.go:118`).
- The built-in globs are `go-build*` and `gopls-tempmod*` (`internal/clean/files.go:94`).
- The manifest has `tmp`, `temp_root`, `compose` and `kind` sections; every glob needs four literal
  characters before its first wildcard and no separator, every age at least an hour
  (`internal/clean/manifest.go:30`, `internal/clean/manifest.go:34`, `internal/clean/manifest.go:40`).
- An entry is kept for symlink, other owner, mount point, in use, unreadable or younger, and removed
  through `os.OpenRoot` on its parent (`internal/clean/files.go:192`, `internal/clean/files.go:261`).
- The loop's scratch rule names no location (`plugins/vh-adlc/references/loop.md:221`), and the
  maintenance procedure asks for "fresh run-specific paths" without one
  (`plugins/vh-adlc/references/maintenance.md:432`).
- The maintenance report candidate is a locked Git worktree beside the repository,
  `.vh-adlc-maintenance-<repo>-<run>-<step>` (`plugins/vh-adlc/scripts/maintenance/report-candidate.ts:122`).
  The run removes it at close; `clean` must leave it alone, which the worktree rule below does.
- The review archives the issue names (`.docs-drift-review-archive`, `.triage-review-archive`) are kept
  by agent sessions, not created by plugin code: `git grep review-archive` finds them only in
  feature documents' evidence notes, such as `docs/specs/shared-docs-drift.md:1241`.

## Scope

In:

- A `siblings` manifest section and its validation.
- Planning and removing sibling entries in `clean`, with the `--siblings` flag, the new keep reasons and
  report fields.
- The scratch location and container engine rules in `references/loop.md` and the maintenance
  procedure's path rule.
- The clean reference, the clean skill, the CLI reference and the user guides.
- A plugin version bump. The binary change ships in the next binary release and its lock update, after
  merge, as for every binary change.

Out:

- Built-in sibling globs. The binary cannot know which names in a shared parent belong to a repository.
- Any adopter's manifest. An adopter that wants its legacy shapes cleaned adds rules in its own repository.
- Moving the maintenance report candidate worktree. It is a registered, locked worktree with its own
  lifecycle.
- Removing root-owned data. `clean` never runs as root (`internal/clean/clean.go`, `refuse`).

## Design

### Manifest

```yaml
siblings:
  - {glob: "example-maintenance-*", max_age: 72h}
  - {glob: ".example-review-archive", max_age: 336h, entries: true}
```

`glob` follows the existing glob checks (four literal characters before the first wildcard, no
separator, a valid `path.Match` pattern) and also refuses a glob of only dots. `max_age` follows the
existing age check. `entries` is a strict boolean, default false. An unknown key fails the manifest as
today.

### Where siblings are

The sibling directory is the parent of the main worktree's top level: the directory that holds the
repository, also when `clean` runs from a linked worktree. `clean` reads it from
`git rev-parse --path-format=absolute --git-common-dir`: for a common directory ending in `/.git`, its
grandparent. A bare repository or a common directory elsewhere has no sibling directory: a note
`siblings-unavailable`, and no sibling rule runs.

### Planning

For each top-level name in the sibling directory that a rule matches (first matching rule wins):

1. Kept with reason `repository` when it is the repository's own top level.
2. Kept with reason `worktree` when `git worktree list --porcelain` names it or a path inside it.
3. Kept with reason `git-repository` when it holds a `.git` entry, file or directory, at its top level.
4. Without `entries`, the entry is decided by the existing `decide` checks with kind `sibling` and the
   rule's age raised by `--older-than`.
5. With `entries`, a matched name that is a directory the user owns (not a symlink) has each of its own
   top-level entries decided the same way, with kind `sibling_entry`; the directory itself stays. A
   matched name that is not such a directory is kept with reason `not-a-directory` or the existing reason.

In-use and mount checks reuse the scan `clean` already makes. Container bind mounts count as for `/tmp`.

### Flag and report

- A dry run plans siblings. Without `--siblings`, an abandoned sibling or sibling entry is listed under
  `needs_flag` with reason `needs --siblings` and is not counted in `freed_bytes`; with it, under
  `removed`.
- An applied run without `--siblings` removes no sibling. With it, removal goes through `os.OpenRoot` on
  the entry's parent, as for `/tmp`. A failure, such as a root-owned file inside, is `removal-failed`,
  which fails the run as today.
- `unmatched` stays a `/tmp` count. Unmatched siblings are not counted, because the parent directory
  holds the user's own files.
- The working-tree manifest's `unmerged` dry-run comparison covers siblings like the other rules.

### Operation rules

`references/loop.md`, in "Clean up when the session's work is done", gains two sentences after the
scratch paragraph:

- "Create per-run scratch, work directories, clones and retained review output under the project's temp
  root from `vh-adlc env`, or under `$TMPDIR` when the project declares no temp root; never in the
  repository's parent directory."
- "A run that needs a container engine uses the host's existing one and never starts its own daemon,
  whose root-owned data the user cannot remove and which can change the host's firewall rules."

`references/maintenance.md`'s "Choose fresh run-specific paths/refs" sentence adds "under the location
`references/loop.md` names for scratch".

`references/clean.md` documents the section, the flag, the kinds, the reasons and `siblings-unavailable`.
The clean skill passes `--siblings` only on the user's request or at the end of a session's work, as for
`--compose`.

## Acceptance Criteria

- [ ] AC-01: A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or
      invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as
      `manifest-invalid`.
- [ ] AC-02: In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling
      rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under
      `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
- [ ] AC-03: With `entries: true`, `clean --siblings` removes only the old entries inside the matched
      directory and keeps the directory and its younger entries.
- [ ] AC-04: A matching name that is the repository itself, a registered worktree of it, a directory
      holding `.git`, a symlink, a directory a process holds, or one younger than its age is kept with its
      reason, and no file outside the matched entries changes.
- [ ] AC-05: A matched directory holding a file the user cannot delete is reported as `removal-failed` and
      fails the run, and everything else in the plan is still decided.
- [ ] AC-06: Run from a linked worktree, `clean` uses the main worktree's parent; in a bare repository it
      reports `siblings-unavailable` and runs the other rules.
- [ ] AC-07: `references/loop.md` and `references/maintenance.md` carry the scratch location and container
      engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe
      the section and the flag.
- [ ] AC-08: Both plugin manifests carry the same new version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `go test ./internal/clean -run TestManifestSiblings`: table cases for each valid and refused form. |
| AC-02, AC-03, AC-04, AC-05 | `go test ./internal/clean -run TestSiblings`: a temporary parent directory holding a Git repository and fixture siblings, with the fake file host's clock, owner function and process table; each case checks the report and the directory listing before and after. The unremovable case uses a directory without write permission and is skipped when running as root. |
| AC-06 | `go test ./internal/clean -run TestSiblingDirectory`: a linked worktree added in a temporary directory and a bare repository. |
| AC-07 | `tests/vh-adlc/clean-siblings.test.ts`: the two sentences in their sections of `loop.md` and `maintenance.md`, and `siblings`, `--siblings` and `siblings-unavailable` in the clean reference, the clean skill, `docs/reference/cli.md` and `docs/user-guides/workflows.md`. |
| AC-08 | Existing `tests/vh-adlc/check.test.ts` test "a package change comes with a version change". |

## Tasks

None yet. They follow acceptance.

## Open Questions

### Q1: Should removing siblings need the `--siblings` flag?

**Recommendation:** A. The parent directory holds other repositories and the user's files, so a
removal there should be asked for, like Compose projects and kind clusters.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Flag** | A plain `clean` never deletes outside `/tmp` and the temp root; the dry run still shows what is waiting | The session or user must pass `--siblings`; the clean skill does at the end of a session's work |
| **B. No flag** | One command frees everything, as the issue's "Done when" reads | A manifest rule alone deletes in a shared directory |

**Why this is yours:** it sets how far a routine `clean` reaches by default.

### Q2: How are review archives retained?

**Recommendation:** A. Age per entry fits how archives grow (one folder or log per review) and reuses the
existing age checks.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Age per entry (`entries: true`)** | Old review folders go, recent ones stay, the archive folder stays | Evidence a feature document cites can age out; the document keeps only its copied records |
| **B. Keep the newest N entries** | A bounded count regardless of age | A new field and a second retention model |
| **C. Whole archive by age** | Simplest | An active archive is never old enough, so it is never cleaned |

**Why this is yours:** it decides how long review evidence outside Git survives.

### Q3: Where do resumable runs keep scratch?

**Recommendation:** A. The temp root is the one place `clean` already ages, and durable maintenance state
already lives in the run's journal under the Git common directory.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Temp root, aged by `temp_root.max_age`** | One rule for every operation; nothing beside the repository | A run paused longer than the age loses its scratch and re-clones on resume |
| **B. A `runs/` folder in the temp base with its own longer age** | Paused runs keep their clones longer | A second aged location and a new manifest field |

**Why this is yours:** it trades disk use against resume cost for long runs.

### Q4: Should the loop forbid starting a private container engine?

**Recommendation:** A. A private daemon left root-owned data the user could not remove and can drop the
system engine's firewall rules on hosts where firewalld manages Docker.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Forbid; use the host's engine** | No root-owned leftovers and no firewall changes | A check that needs an isolated engine runs elsewhere, such as a VM, or is reported unrun |
| **B. Allow with cleanup** | Isolated engines stay possible on the host | Cleanup of root-owned data needs privileges `clean` never has |

**Why this is yours:** it limits what operations may start on a user's host.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `f362bd80` | gpt-6.2-sol | procedural | 0 blocking, 12 should-fix, 0 nits (advisory) |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Operation rules, AC-07, Open Questions Q1
EVIDENCE: `docs/specs/host-cleanup.md:117` records the owner's decision that unattended cleanup may remove only `/tmp` entries and the project's temp-root entries. `plugins/vh-adlc/references/authority.md:32` requires separate approval for destructive Git or data operations. The draft's recommended option lets the skill pass `--siblings` at session close without a user request. The question asks whether a flag is required, leaving unattended use of that flag assumed.
PROPOSAL: Ask the owner who may authorize sibling deletion and whether session close may ever qualify. Carry the decision into the authority table, lifecycle routing, loop and skill, and verify that an ordinary session close stays within the approved boundary.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Planning, AC-03, AC-04, Test Plan
EVIDENCE: The summary promises to preserve any Git worktree or repository. Planning checks for a `.git` child only at the matched top level, and the archive branch sends children directly to `decide`, which has no Git check (`internal/clean/files.go:192`). A temporary bare repository was recognized by Git and had no `.git` child. An independent worktree inside an archive also bypasses the proposed Git check. The legacy maintenance directory itself held full clones, so the treatment of nested repositories affects both safety and reclamation. [Issue #281](https://github.com/michielvha/vh-adlc/issues/281)
PROPOSAL: Define which Git repositories and worktrees must be preserved at the unit of deletion, including bare repositories, archive children and repositories nested in a whole-directory candidate. Specify how the cleaner distinguishes disposable run clones from independently owned checkouts, and add fixtures for both.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Planning, Flag and report, AC-04, Test Plan
EVIDENCE: `internal/clean/files.go:192` checks paths during planning, and `internal/clean/files.go:258` later opens the parent by pathname and removes the current entry by name. If an archive directory or candidate is replaced between those steps, deletion can act on a different object from the one checked. `os.OpenRoot` limits operations beneath the directory it opens.
PROPOSAL: Specify how removal stays bound to the verified parent and candidate, and keep an entry when its identity or safe ancestry cannot be established at deletion time. Add a fixture that replaces a planned path before apply and checks that the replacement survives.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Planning, AC-03, AC-04, Test Plan
EVIDENCE: The `entries: true` branch checks the archive's ownership and type before deciding individual children. The reused predicates in `internal/clean/files.go:283` test whether a mount or usage path is at or below the child. A mount at the archive directory itself, or a container binding that directory, therefore leaves its old children eligible. `go doc os.Root` confirms that it permits traversal of Linux bind mounts.
PROPOSAL: Define the mount and in-use protections for the archive directory and its children. Include an archive mounted at its own path and a container binding the archive root in the proof.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Where siblings are, Planning, Flag and report, AC-02, AC-04, Test Plan, Open Questions Q1
EVIDENCE: If the main checkout sits directly under `/tmp`, the existing `/tmp` scanner and the sibling scanner can both select the same path. The current `/tmp` path uses its own rules and applies them independently (`internal/clean/files.go:118`, `internal/clean/clean.go:285`). The draft gives no precedence rule, so a plain run can remove a path shown under `needs_flag`, and a flagged run can plan the same bytes twice.
PROPOSAL: Define how overlapping file rules resolve flags, keep decisions and accounting. Add a fixture whose repository parent is the fake `/tmp` and whose candidate matches both rule sets.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Where siblings are, AC-06, Test Plan
EVIDENCE: The design uses a `/.git` suffix to identify the main checkout. In a temporary `git init --separate-git-dir` fixture, `--show-toplevel` returned `checkouts/project` while `--git-common-dir` returned `git-data/.git`. The rule would scan the parent of the Git data directory instead of the checkout parent. A bare repository can also be named `.git`.
PROPOSAL: Verify the relationship between the common directory and the main checkout before deriving the sibling directory. Exercise ordinary, linked, bare and separate-Git-directory cases, including a common directory named `.git` in an unsupported layout.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Operation rules, AC-07, Test Plan, Open Questions Q3
EVIDENCE: The scratch proposal falls back to `$TMPDIR`, with no behavior defined when it is unset or points into the checkout parent. Even a valid fallback can land outside anything this cleaner ages. `vh-adlc env` reads the working-tree manifest (`internal/clean/env.go:59`), while `clean` consults `origin/HEAD` (`internal/clean/clean.go:111`), so a branch-only temp-root declaration can create scratch that routine cleanup never sees. AC-07's text assertions would pass in all these cases.
PROPOSAL: Define a fallback outside the checkout parent and say how it gets cleaned when the project has no usable default-branch temp-root rule. Verify the actual scratch location for a representative fresh operation and document the existing exception for the registered maintenance report worktree.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Planning, Flag and report, AC-05, Test Plan
EVIDENCE: The summary promises that root-owned files inside a match produce `removal-failed`. The reused planner checks only the candidate's owner and keeps a directory as `unreadable` when it cannot inspect a descendant (`internal/clean/files.go:198`, `internal/clean/files.go:225`). A foreign-owned file can also be unlinkable or removable depending on the containing directory's permissions. The proposed unwritable-directory fixture exercises only the apply failure, while the largest motivating leftover contained root-owned Docker data. [Issue #281](https://github.com/michielvha/vh-adlc/issues/281)
PROPOSAL: Define what the user sees for unreadable descendants, protected ownership and partial removal. Verify each promised outcome with a mixed-permission fixture and state what space an unprivileged run can reclaim from a directory like the one in the issue.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Manifest, Operation rules, AC-07, AC-08, Test Plan
EVIDENCE: Scope puts the binary release and lock update after merge. The clean skill uses the binary on `PATH` without checking the lock (`plugins/vh-adlc/references/loop.md:7`). That binary has no `--siblings` flag and strictly rejects an unknown `siblings` manifest key (`cmd/vh-adlc/main.go:131`, `internal/clean/manifest.go:73`, `internal/clean/manifest.go:259`). An adopter who enables the documented section before upgrading can lose ordinary project cleanup and `env` as well.
PROPOSAL: Specify activation and rollback for mixed plugin and binary versions. Verify ordinary cleanup on the previous manifest, the unsupported-feature guidance on the old binary, and a dry run with the released binary before enabling sibling rules.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Where siblings are, AC-06, Test Plan, frontmatter `covers`
EVIDENCE: `siblings-unavailable` is a new finding code, but the report code list and `schema/vh-adlc.schema.json` are outside the declared coverage. `cmd/vh-adlc/schema_test.go:50` requires the binary's code list to match the schema enum.
PROPOSAL: Include the report codes and published schema in Scope and `covers`. Add the schema check to the proof for the new note.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: AC-02, AC-06, Test Plan
EVIDENCE: Both proofs run only in `internal/clean`. Its fixture calls `Clean` directly (`internal/clean/clean_test.go:50`), while flag parsing and option forwarding live in `cmd/vh-adlc/main.go:131`. Those proofs can pass with an unrecognized or unwired flag. The existing command probe in this review reached the host guard and returned `pid-namespace`, so it supplied no evidence of successful command execution.
PROPOSAL: Add a check at the command entry point that proves flag parsing, forwarding and the JSON result. Use isolated fixtures and state the host conditions required for any live apply proof.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: AC-08, Test Plan
EVIDENCE: The named version-change test reads only the Claude manifest and compares it with `origin/main` (`tests/vh-adlc/check.test.ts:226`). It can pass while the portable manifest still carries the old version. The same file's portable metadata test at line 169 compares both manifests.
PROPOSAL: Name both checks in the AC-08 proof so it establishes a version advance and equality between the two manifests.
