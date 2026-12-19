---
status: complete
status_description: "Complete on feat/clean-sibling-leftovers at plugin 0.54.0: implementation review R-8 met every criterion but AC-06, a residual for #311 by the owner's choice; the binary change ships in the next release and its lock update after merge."
issue: https://github.com/michielvha/vh-adlc/issues/281
branch: feat/clean-sibling-leftovers
goal: "Long operation runs leave nothing beside the repository, and vh-adlc clean finds and removes the work directories and review archives a repository's manifest says it owns there, with the same age, ownership and in-use checks it applies in /tmp, never touching another directory."
covers:
  - internal/clean/
  - internal/report/
  - cmd/vh-adlc/
  - schema/vh-adlc.schema.json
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
  under `$TMPDIR` (`/tmp` when it is unset or inside the repository's parent directory), never in the
  repository's parent directory. It also says a run uses the host's existing container engine and never
  starts its own daemon.
- The repository's `.vh-adlc/cleanup.yaml` can declare `siblings`: globs matched against names in the
  repository's parent directory, each with an age, and optionally `entries: true` to age the entries
  inside a matched directory one by one (a retention rule for review archives).
- `vh-adlc clean --dry-run` lists what those rules match. Removal needs `clean --siblings`, which a
  session passes when the user asks for cleanup and at the end of its work, as it does `--compose` and
  `--kind`. Without the flag a dry run still lists abandoned siblings under `needs_flag`.
- A sibling is kept when it is the repository, a Git repository of any layout, holds a registered
  worktree, is a symlink, another user's, a mount point, in use, or younger than its age, or when it
  changed between the plan and the removal. A candidate holding data the user cannot read, such as a
  private Docker daemon's root-owned files, is kept as `unreadable`: an unprivileged run frees nothing
  from it, and the report says so.

Nothing is built in for siblings: the binary removes only what the repository's default-branch manifest
names there, because the parent directory is shared with other repositories and the user's own files.
Adopters add rules for their legacy shapes, such as `<repo>-maintenance-*`, once their hosts run a binary
release that has the section; an older binary refuses the manifest.

You decided on 2026-12-12 ("accept clean-sibling-leftovers at 49dcc1d9 with B,A,A,A"): a session removes
abandoned siblings at the end of its work without asking, within the safety rules (Q1: B); archives are
retained by age per entry (Q2: A); resumable runs keep scratch in the temp root and re-clone after a long
pause (Q3: A); and operations never start their own container daemon (Q4: A). This widens your host
cleanup decision that unattended cleanup removes only `/tmp` and temp-root entries
(`docs/specs/host-cleanup.md:117`) to the siblings a repository's default-branch manifest declares. The
advisory spec review R-1 found 12 should-fix items; all are applied below or stated as limits. No check has
run yet; the Test Plan uses temporary fixtures only, never real directories on any host.

### Facts

- `clean` reads only top-level `/tmp` entries, the project's temp root and, with flags, Compose projects
  and kind clusters (`plugins/vh-adlc/references/clean.md:3`, `internal/clean/files.go:118`).
- The built-in globs are `go-build*` and `gopls-tempmod*` (`internal/clean/files.go:94`).
- The manifest has `tmp`, `temp_root`, `compose` and `kind` sections; every glob needs four literal
  characters before its first wildcard and no separator, every age at least an hour, and an unknown key
  fails the manifest (`internal/clean/manifest.go:30`, `internal/clean/manifest.go:34`,
  `internal/clean/manifest.go:40`, `internal/clean/manifest.go:259`).
- An entry is kept for symlink, other owner, mount point, in use, unreadable or younger, and removed
  through `os.OpenRoot` on its parent (`internal/clean/files.go:192`, `internal/clean/files.go:261`).
- The owner decided for host cleanup that unattended cleanup removes only `/tmp` and temp-root entries
  (`docs/specs/host-cleanup.md:117`); Q1's answer widens that to declared siblings.
- `vh-adlc env` reads the working-tree manifest, while `clean` reads `origin/HEAD`'s
  (`internal/clean/env.go:59`, `internal/clean/clean.go:111`).
- Finding codes must match the published schema's enum (`cmd/vh-adlc/schema_test.go:50`).
- The loop's scratch rule names no location (`plugins/vh-adlc/references/loop.md:221`), and the
  maintenance procedure asks for "fresh run-specific paths" without one
  (`plugins/vh-adlc/references/maintenance.md:432`).
- The maintenance report candidate is a locked Git worktree beside the repository,
  `.vh-adlc-maintenance-<repo>-<run>-<step>` (`plugins/vh-adlc/scripts/maintenance/report-candidate.ts:122`).
  The run removes it at close; `clean` keeps it as a registered worktree.
- The review archives the issue names (`.docs-drift-review-archive`, `.triage-review-archive`) are kept
  by agent sessions, not created by plugin code: `git grep review-archive` finds them only in
  feature documents' evidence notes, such as `docs/specs/shared-docs-drift.md:1241`.

## Scope

In:

- A `siblings` manifest section and its validation.
- Planning and removing sibling entries in `clean`, with the `--siblings` flag, the new kinds, keep
  reasons and the `siblings-unavailable` note in the report codes and the published schema.
- The scratch location and container engine rules in `references/loop.md`, the maintenance procedure's
  path rule, and the `--siblings` authority in the clean skill and the clean reference.
- The CLI reference and the user guides, including the binary check for the section: an older binary answers `vh-adlc clean --dry-run --siblings` with `usage`.
- A plugin version bump. The binary change ships in the next binary release and its lock update, after
  merge, as for every binary change.

Out:

- Built-in sibling globs. The binary cannot know which names in a shared parent belong to a repository.
- Any adopter's manifest. An adopter that wants its legacy shapes cleaned adds rules in its own repository.
- Moving the maintenance report candidate worktree. It is a registered, locked worktree with its own
  lifecycle; the scratch rule names it as the one exception.
- Removing data the user cannot read or delete. `clean` never runs as root (`internal/clean/clean.go`,
  `refuse`).
- Telling run clones from independently owned checkouts nested inside a matched directory, beyond the
  checks below. The manifest's author declares the glob; everything inside a removed candidate goes,
  except where a check keeps the whole candidate (stated limit, R-1 F-02).
- A proof that a live operation puts its scratch in the new place. AC-07 checks the instruction text; an
  agent-behavior run is not part of this feature (stated limit, R-1 F-07).
- Mixed plugin and binary versions beyond documentation: an older binary refuses a manifest with
  `siblings` as `manifest-invalid`, which stops its `clean` and `env`. The guides say to add the section
  only once every host using the repository runs a binary release with it (stated limit, R-1 F-09).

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

`clean` runs `git worktree list --porcelain` in the repository. Its first record is the main worktree.
When that record is `bare`, there is no sibling directory. Otherwise the record's `worktree` path is the
main checkout, also when `clean` runs from a linked worktree or the repository uses a separate Git
directory, and its parent is the sibling directory. There are no sibling rules either when the sibling
directory is the `/tmp` directory `clean` scans, or lies inside the temp base, so no path is
ever planned by two rule sets. In each of those cases `clean` reports the note `siblings-unavailable`
naming the reason and runs the other rules.

### Planning

For each top-level name in the sibling directory that a rule matches (first matching rule wins), the
candidate is the matched entry, or with `entries` each top-level entry inside the matched directory:

1. Kept with reason `repository` when it is the main checkout or holds it.
2. Kept with reason `worktree` when a `worktree` path from `git worktree list --porcelain` is the
   candidate or lies inside it.
3. Kept with reason `git-repository` when the candidate is a Git repository in any layout: it holds a
   `.git` file or directory, or it is itself a Git directory (it holds `HEAD`, `objects` and `refs`).
4. Otherwise the existing `decide` checks apply, with kind `sibling` or `sibling_entry` and the rule's age
   raised by `--older-than`. Their `unreadable` reason covers a candidate with any descendant the user
   cannot read, such as a root-owned 0700 directory: it is kept whole and its size is not counted.
5. With `entries`, the matched name must be a directory the user owns and not a symlink; otherwise it is
   kept with reason `not-a-directory`, `symlink` or `other-owner`. When the matched directory itself is a
   mount point, or a process or container holds exactly that directory (its `cwd`, an open descriptor or
   a bind-mount source), every entry inside is kept with reason `mount-point` or `in-use`. Paths above the
   matched directory protect nothing, as for `/tmp`.

In-use and mount checks reuse the scan `clean` already makes.

### Flag and report

- A dry run plans siblings. Without `--siblings`, an abandoned sibling or sibling entry is listed under
  `needs_flag` with reason `needs --siblings` and is not counted in `freed_bytes`; with it, under
  `removed`.
- An applied run without `--siblings` removes no sibling. With it, each removal opens the parent with
  `os.OpenRoot`, reads the candidate with `Lstat` through that root and compares its device, inode, type
  and owner with the plan. A difference keeps it with reason `changed`, and nothing is removed. Then the
  root removes the candidate by name.
- A removal that fails partway, such as a readable root-owned file in a directory the user cannot write,
  is `removal-failed`, which fails the run as today. The item names the candidate; what was removed
  before the failure is gone, and its bytes are not counted.
- `unmatched` stays a `/tmp` count. Unmatched siblings are not counted, because the parent directory
  holds the user's own files.
- The working-tree manifest's `unmerged` dry-run comparison covers siblings like the other rules.
- `siblings-unavailable` joins the report codes and the schema enum as a note.

### Operation rules

`references/loop.md`, in "Clean up when the session's work is done", gains two sentences after the
scratch paragraph:

- "Create per-run scratch, work directories, clones and retained review output under the project's temp
  root from `vh-adlc env`, or under `$TMPDIR`, or `/tmp` when `$TMPDIR` is unset or inside the
  repository's parent directory; never in the repository's parent directory. The maintenance report
  candidate worktree is the one exception."
- "A run that needs a container engine uses the host's existing one and never starts its own daemon,
  whose root-owned data the user cannot remove and which can change the host's firewall rules."

`references/maintenance.md`'s "Choose fresh run-specific paths/refs" sentence adds "under the location
`references/loop.md` names for scratch".

`references/clean.md` documents the section, the flag, the kinds, the reasons, `siblings-unavailable`,
that `temp_root` must be on the default branch for `clean` to age it, and the binary check, `vh-adlc clean --dry-run --siblings`, which an older binary answers with `usage`. It
and the clean skill pass `--siblings` when the user asks for cleanup and at the end of a session's work,
as for `--compose` and `--kind`; `references/loop.md`'s end-of-work cleanup runs `clean` with all three.

## Acceptance Criteria

- [x] AC-01: A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or
      invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as
      `manifest-invalid`.
      Evidence: `go test -count=1 -run TestManifestSiblings -v ./internal/clean`, after merging main, pass: the valid section parses and its fourteen refused forms, `entries: null` and an empty `entries` among them, fail as manifest errors (R-2's case).
- [x] AC-02: In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling
      rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under
      `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
      Evidence: `go test -count=1 -run TestSiblingsFlag -v ./internal/clean`, `8b0d9413`, pass: a plain dry run lists the old sibling under `needs_flag` with `needs --siblings` and no freed bytes, `--siblings --dry-run` plans it with its size, a plain run leaves it and `--siblings` removes it; a younger and an unmatched sibling stay. Temporary fixtures only.
- [x] AC-03: With `entries: true`, `clean --siblings` removes only the old entries inside the matched
      directory and keeps the directory and its younger entries; when the matched directory is a mount
      point or held by a process or container, every entry inside is kept.
      Evidence: `go test -count=1 -run TestSiblingsEntries -v ./internal/clean`, `8b0d9413`, pass: only the old entry goes, the archive and its younger entry stay, and a mount at the archive or a process whose cwd is the archive keeps every entry.
- [x] AC-04: A matching candidate that is or holds the main checkout, holds a registered worktree, is a
      Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is
      younger than its age is kept with its reason, and no file outside the removed candidates changes.
      Evidence: `go test -count=1 ./internal/clean` after T21: `TestSiblingsKeep` (repository, worktree, nested clone, bare Git folder, symlink, held, younger, parent snapshot), `TestSiblingsSymlinkToTempBase` and `TestSiblingsHeldBeforeUnreadable` pass.
- [x] AC-05: A candidate holding an unreadable directory is kept as `unreadable` and not counted; a
      candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the
      rest of the plan is still decided.
      Evidence: `go test -count=1 -run TestSiblingsUnremovable -v ./internal/clean`, `8b0d9413`, pass, not as root: a sibling with a 0000 folder is kept `unreadable` with 0 bytes, one with a file in a read-only folder is `removal-failed` and fails the run, and the removable sibling still goes.
- [ ] AC-06: The sibling directory is the main checkout's parent for an ordinary checkout, a linked
      worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned
      `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
      Residual: https://github.com/michielvha/vh-adlc/issues/311
- [x] AC-07: `references/loop.md` and `references/maintenance.md` carry the scratch location and container
      engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe
      the section, the flag, when a session passes it and the binary check that tells a binary with
      `--siblings` from an older one.
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts` (Bun 1.4.5) after T22: 5 pass. The loop and maintenance sentences are in place and the loop names no container engine of a run's own; the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, both triggers for passing it, and the binary check `vh-adlc clean --dry-run --siblings`, which the locked 0.49.0 binary answers with `usage`.
- [x] AC-08: Both plugin manifests carry the same new version, newer than the default branch's.
      Evidence: `bun test tests/vh-adlc/check.test.ts` (Bun 1.4.5), after merging main at `96176c75`: all pass; both manifests `0.54.0`, main `0.53.1`.
- [x] AC-09: A candidate replaced between plan and removal is kept with reason `changed`, and the
      replacement is untouched.
      Evidence: `go test -count=1 -run TestSiblingsChanged -v ./internal/clean`, `8b0d9413`, pass: a sibling swapped for a new folder between plan and removal is kept `changed` and the new folder keeps its file.
- [x] AC-10: The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON
      report; `siblings-unavailable` is in the published schema.
      Evidence: `go test -count=1 ./cmd/vh-adlc`, `8b0d9413`, pass: `TestCleanSiblingsFlag` sees `--siblings` reach the run and a JSON report printed, and the schema test covers `siblings-unavailable`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `go test ./internal/clean -run TestManifestSiblings`: table cases for each valid and refused form. |
| AC-02, AC-03, AC-04, AC-05, AC-09 | `go test ./internal/clean -run TestSiblings`: a temporary parent directory holding a Git repository and fixture siblings, with the fake file host's clock, owner function, process table and mount table; each case checks the report and the directory listing before and after. AC-03 adds a fake mount at the archive directory and a fake process holding it. AC-04 adds a nested `.git` directory, a bare Git directory and a registered worktree. AC-05 uses a 0000-mode directory for `unreadable` and a read-only directory holding a file for `removal-failed`, both skipped when running as root. AC-09 swaps a planned directory for a new one between the plan and the removal through a test hook and checks the new one survives. |
| AC-06 | `go test ./internal/clean -run TestSiblingDirectory`: an ordinary repository, a linked worktree, a `git init --separate-git-dir` repository, a bare repository, a repository whose parent is the fake `/tmp`, and one inside the fake temp base. |
| AC-07 | `tests/vh-adlc/clean-siblings.test.ts`: the two sentences in their sections of `loop.md` and `maintenance.md`, and `siblings`, `--siblings`, `siblings-unavailable` and the binary check `vh-adlc clean --dry-run --siblings` in the clean reference, the clean skill, `docs/reference/cli.md` and `docs/user-guides/workflows.md`; the clean skill, the clean reference and `loop.md`'s end-of-work cleanup pass `--siblings` with `--compose` and `--kind`. |
| AC-08 | Existing `tests/vh-adlc/check.test.ts` tests "a package change comes with a version change" and "portable and Claude metadata describe one shared package". |
| AC-10 | `go test ./cmd/vh-adlc -run TestCleanSiblingsFlag`: the command with `--siblings --dry-run` on a fixture reaches `Clean` with the flag set and prints a JSON report, with the host refusals stubbed as the existing command tests do; the existing schema test covers the new code. |

## Tasks

- [x] T1 `internal/clean/manifest_test.go` - `TestManifestSiblings` with the valid and refused `siblings` forms; fails because the section does not exist (AC-01)
      Evidence: `go test ./internal/clean -run TestManifestSiblings` fails to build: `m.Siblings undefined`.
- [x] T2 `internal/clean/manifest.go` - the `siblings` section and its checks; `go test ./internal/clean -run TestManifestSiblings` passes (AC-01)
      Evidence: `go test ./internal/clean -run 'TestManifest|TestParseManifest|TestOwnManifest'` passes.
- [x] T3 `internal/clean/siblings_test.go` - `TestSiblingDirectory` for an ordinary repository, a linked worktree, a separate Git directory, a bare repository, a parent that is the fake `/tmp` and one inside the fake temp base; fails because nothing resolves the sibling directory (AC-06)
      Evidence: `go test ./internal/clean -run TestSiblingDirectory` fails to build: `undefined: siblingDirectory`.
- [x] T4 `internal/clean/siblings.go`, `internal/report/codes.go`, `schema/vh-adlc.schema.json` - resolve the sibling directory from `git worktree list --porcelain` and report `siblings-unavailable`; `go test ./internal/clean -run TestSiblingDirectory` and `go test ./cmd/vh-adlc` pass (AC-06, AC-10)
      Evidence: `go test ./internal/clean -run TestSiblingDirectory` passes its seven cases, including a linked worktree of a separate Git directory, whose main checkout Git does not record and which reports `siblings-unavailable`; `go test ./cmd/vh-adlc` passes with the new code in the schema.
- [x] T5 `internal/clean/siblings_test.go` - `TestSiblings` for the flag, `entries`, every keep reason, unreadable and failed removals, and a candidate replaced between plan and removal; fails because siblings are not planned (AC-02, AC-03, AC-04, AC-05, AC-09)
      Evidence: `go vet ./internal/clean` fails: `o.Siblings undefined`; `TestSiblingsFlag`, `TestSiblingsEntries`, `TestSiblingsKeep`, `TestSiblingsUnremovable` and `TestSiblingsChanged` need the planning they test.
- [x] T6 `internal/clean/siblings.go`, `internal/clean/files.go`, `internal/clean/clean.go` - plan siblings and sibling entries, list them under `needs_flag` without the flag, and remove them with the identity check; `go test ./internal/clean` passes (AC-02, AC-03, AC-04, AC-05, AC-09)
      Evidence: `go test ./internal/clean` passes, with the five sibling tests; `go test ./...` and `go vet ./...` pass; `golangci-lint run ./...` (2.14.0 here, CI pins 2.15.0) reports 0 issues.
- [x] T7 `cmd/vh-adlc/main_test.go` - `TestCleanSiblingsFlag`; fails because the command has no `--siblings` (AC-10)
      Evidence: `go vet ./cmd/vh-adlc` fails: `undefined: cleanRun`; the command has no `--siblings` flag to forward.
- [x] T8 `cmd/vh-adlc/main.go` - the `--siblings` flag passed to `clean.Options`; `go test ./cmd/vh-adlc` passes, and `go vet ./...` and `golangci-lint run` are clean (AC-10)
      Evidence: `go test ./cmd/vh-adlc` passes with `TestCleanSiblingsFlag`; `go vet ./...` and `golangci-lint run ./...` report nothing; `go mod tidy -diff` is empty.
- [x] T9 `tests/vh-adlc/clean-siblings.test.ts` - the scratch, container engine and `--siblings` sentences; fails because the references do not hold them (AC-07)
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts` (Bun 1.4.5): 0 pass, 4 fail, because the references and guides do not hold the sentences yet.
- [x] T10 `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/references/maintenance.md`, `plugins/vh-adlc/references/clean.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/reference/cli.md`, `docs/user-guides/workflows.md`, `docs/user-guides/configuring-a-repository.md` - the rules and documentation Design names; `bun test tests/vh-adlc/clean-siblings.test.ts` passes (AC-07)
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts` (Bun 1.4.5): 4 pass. `docs/user-guides/configuring-a-repository.md` needed no change; its `cleanup.yaml` row links the clean reference. The same commit corrects three pages that described clean's reach: the `vh-adlc clean` row in `plugins/vh-adlc/references/authority.md`, the clean entry in `docs/reference/operations.md`, and the allow rule note in `docs/get-started/installation.md`. The 24 test files that read the changed pages: 410 pass, with only the version check failing until T11.
- [x] T11 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - the next minor version in both; the version and metadata checks in `tests/vh-adlc/check.test.ts` pass (AC-08)
      Evidence: both manifests `0.50.0`, up from main's `0.49.1`; `bun test tests/vh-adlc/check.test.ts` (Bun 1.4.5): 89 pass, including "a package change comes with a version change" and "portable and Claude metadata describe one shared package".
- [x] T12 `internal/clean/manifest_test.go`, `internal/clean/siblings_test.go` - an `entries: null` refusal, an ordinary checkout holding only `.git`, a linked worktree of a separate Git directory whose Git folder holds another file, an `entries: true` rule matching the main checkout, and a temp base beside the checkout; each fails as R-2 observed (AC-01, AC-04, AC-06)
      Evidence: `go test -count=1 -run 'TestManifestSiblings|TestSiblingDirectory|TestSiblingsProtect' ./internal/clean` fails: `entries: null` and an empty `entries` are accepted, the linked worktree of a separate Git directory gets the Git folder's parent, a checkout holding only `.git` gets `siblings-unavailable`, and an `entries` rule matching the checkout plans its `README.md`.
- [x] T13 `internal/clean/manifest.go`, `internal/clean/siblings.go`, `internal/clean/files.go` - refuse a non-boolean `entries` of any form, confirm the main checkout by a tracked file of its index, protect a matched archive folder like any candidate, and skip the temp base and anything holding it as the `/tmp` scan does; T12 passes (AC-01, AC-04, AC-06)
      Evidence: `go test -count=1 ./...` passes, T12's cases included; `go vet ./...`, `golangci-lint run ./...` (0 issues) and `go mod tidy -diff` are clean. The temp base and anything holding it are skipped without an item, as the `/tmp` scan skips the temp base.
- [x] T14 `tests/vh-adlc/clean-siblings.test.ts` - the clean skill and the workflows guide name the binary `--siblings` needs; fails because they do not (AC-07)
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts` (Bun 1.4.5): 3 pass, 1 fail, on the clean skill's missing binary guidance.
- [x] T15 `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/user-guides/workflows.md` - that guidance; T14 passes (AC-07)
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts tests/vh-adlc/check.test.ts` (Bun 1.4.5): the four clean-siblings checks pass. In the same run the version check failed, because main had moved to `0.50.0`; after merging main and moving both manifests to `0.51.0`, both files pass, 100 tests.
- [x] T16 `internal/clean/siblings_test.go`, `tests/vh-adlc/clean-siblings.test.ts` - a temp base reached through a symlinked ancestor, and the documented binary check run against an older binary's answer; fails as R-3 observed (AC-04, AC-07)
      Evidence: `go test -count=1 -run TestSiblingsTempBaseThroughSymlink ./internal/clean` fails: the plan removes the folder holding a temp base named through a symlink. `bun test tests/vh-adlc/clean-siblings.test.ts`: 3 pass, 2 fail, on the `--help` wording. The locked 0.49.0 binary answers `vh-adlc clean --dry-run --siblings` with `usage` (`flag provided but not defined: -siblings`). The temp base fixture in `TestSiblingsProtectArchiveAndTempBase` now ages its run folder too, so it no longer passes on age alone; it still passes.
- [x] T17 `internal/clean/siblings.go`, `plugins/vh-adlc/references/clean.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/reference/cli.md`, `docs/user-guides/workflows.md` - compare the temp base and candidates after resolving symlinks, and name `vh-adlc clean --dry-run --siblings` as the check, which an older binary answers with `usage`; T16 passes (AC-04, AC-07)
      Evidence: `go test -count=1 ./internal/clean ./cmd/vh-adlc` passes, with `TestSiblingsTempBaseThroughSymlink`; `go vet ./...` and `golangci-lint run ./...` are clean; `bun test tests/vh-adlc/clean-siblings.test.ts tests/vh-adlc/check.test.ts` (Bun 1.4.5): all pass.

## Open Questions

None. The owner answered Q1 to Q4 on 2026-12-12 with B, A, A, A; the answers are folded into the Owner
summary, Scope and Design.
- [x] T18 `internal/clean/siblings_test.go`, `internal/clean/siblings.go` - a matching symlink to the temp base is kept as `symlink`: the temp base check resolves the entry's parent, not the entry; `go test -count=1 ./internal/clean` passes (AC-04)
      Evidence: `TestSiblingsSymlinkToTempBase` failed before the change (`kept [], removed []`) and passes after it; `go test -count=1 ./internal/clean` passes.
- [x] T19 `docs/reference/cli.md` - say when a session passes `--siblings`; `bun test tests/vh-adlc/clean-siblings.test.ts` passes (AC-07)
      Evidence: `bun test tests/vh-adlc/clean-siblings.test.ts` (Bun 1.4.5): 5 pass, with the new CLI reference sentence checked.
- [x] T20 `internal/clean/siblings_test.go`, `internal/clean/siblings.go`, `plugins/vh-adlc/references/clean.md` - a sibling holding a file the user cannot read is kept whole as `unreadable`, as Design's Planning says, and the clean reference says so again; `go test -count=1 ./internal/clean` passes (AC-05)
      Evidence: `TestSiblingsUnreadableFile` failed before the change (the sibling was removed with its mode `0000` file) and passes after it; `go test -count=1 ./internal/clean`, `go vet ./...` and `golangci-lint run ./...` are clean. The acceptance row at `8a55cef8` names the spec review R-1, as the earlier acceptance rows do, rather than R-5.
- [x] T21 `internal/clean/siblings_test.go`, `internal/clean/siblings.go` - a held or mounted sibling keeps its `in-use` or `mount-point` reason when it also holds an unreadable file: the readability check runs after the owner, mount and in-use checks; `go test -count=1 ./internal/clean` passes (AC-04)
      Evidence: `TestSiblingsHeldBeforeUnreadable` failed at `7ef97a5e` (both kept as `unreadable`) and passes after the change; `go test -count=1 ./internal/clean`, `go vet ./...` and `golangci-lint run ./...` are clean.
- [x] T22 `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `plugins/vh-adlc/references/loop.md`, `tests/vh-adlc/clean-siblings.test.ts` - the clean skill's step 4 names the end of a session's work as a `--siblings` trigger, and the loop's scratch examples no longer include a container engine of the run's own; `bun test tests/vh-adlc/clean-siblings.test.ts` passes (AC-07)
      Evidence: the strengthened checks failed against `1fb142b1` (2 of 5) and pass after the change; `bun test tests/vh-adlc/clean-siblings.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts` (Bun 1.4.5): 109 pass, and the test files that read `loop.md` or the clean skill pass.

## Deferred

- D-01: AC-06's two layouts where Git does not record the main checkout's folder (a linked worktree of a separate-Git-directory repository, and a main checkout whose tracked top-level paths are all deleted) get `siblings-unavailable` rather than a guessed folder. Follow-up: https://github.com/michielvha/vh-adlc/issues/311. From: owner cut on 2026-12-12. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `f362bd80` | gpt-6.2-sol | procedural | 0 blocking, 12 should-fix, 0 nits (advisory) |
| 2026-12-12 | R-1 | spec | `49dcc1d9` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-1 | spec | `6d65f6d8` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-2 | implementation | `fc4f9f95` | gpt-6.2-sol | procedural | AC-02 to AC-05 and AC-08 to AC-10 met; AC-01, AC-06 and AC-07 not met; 2 should-fix |
| 2026-12-12 | R-3 | implementation | `5030d32e` | gpt-6.2-sol | procedural | recheck of AC-01, AC-06, AC-07 since `fc4f9f95`: AC-01 met, AC-06 and AC-07 not met; 1 should-fix |
| 2026-12-12 | R-4 | implementation | `ec88d5e1` | gpt-6.2-sol | procedural | AC-01 to AC-03, AC-05 and AC-08 to AC-10 met; AC-04, AC-06 (residual #311) and AC-07 not met |
| 2026-12-12 | R-5 | implementation | `8a55cef8` | gpt-6.2-sol | procedural | every criterion met but AC-06 (residual #311); 2 should-fix |
| 2026-12-12 | R-1 | spec | `8a55cef8` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-6 | implementation | `2faf834e` | gpt-6.2-sol | procedural | recheck of AC-05, AC-07, AC-08 since `8a55cef8`: every criterion met but AC-06 (residual #311); 2 should-fix |
| 2026-12-12 | R-7 | implementation | `7ef97a5e` | gpt-6.2-sol | procedural | recheck of AC-04, AC-05 since `2faf834e`: AC-05 met, AC-04 not met, AC-06 residual #311; no findings |
| 2026-12-12 | R-8 | implementation | `ea0ac8a0` | gpt-6.2-sol | procedural | recheck of AC-04 since `7ef97a5e`: every criterion met but AC-06 (residual #311); 2 should-fix |
| 2026-12-13 | R-9 | implementation | `1fb142b1` | gpt-6.2-sol | procedural | recheck of AC-07, AC-08, AC-10 since `ea0ac8a0`: AC-08 and AC-10 met, AC-07 not met, AC-06 residual #311; 1 should-fix |
| 2026-12-13 | R-10 | implementation | `920b99fe` | gpt-6.2-sol | procedural | recheck of AC-07 since `1fb142b1`: every criterion met but AC-06 (residual #311); 1 should-fix, already #318 |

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

### R-2

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: not met
EVIDENCE: `TestManifestSiblings` passed uncached at the target. An additional fixture ran `Clean` with `entries: null` in the default-branch manifest and returned `pass` with no findings. The parser accepted an explicit non-boolean value.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached at the target. The fixture checked all four flag combinations, the reported size, and whether the directory remained after each run.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached at the target. Additional applied runs kept both entries when the archive appeared in the fixture mount table, was held through a fixture process descriptor, or was a bind source listed by the fixture Docker Engine API. The unprotected run removed only the old entry.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep` passed uncached at the target. It checked the keep reasons and compared the fixture before and after removal. A separate planner fixture checked a candidate containing the main checkout. An additional applied run checked the main checkout itself and a separate Git directory checkout with a `.git` file. Both were kept with their expected reasons.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` passed uncached at the target as UID 1000. The unreadable candidate was kept with zero bytes. An additional applied fixture confirmed actual partial deletion, a `removal-failed` finding, a failed run, and successful removal and byte accounting for the unaffected sibling.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached at the target. Applied fixtures confirmed that the other rules still ran for bare, scanned `/tmp`, and temp-base layouts. An ordinary checkout containing only `.git` incorrectly got `siblings-unavailable`. A linked worktree with a separate Git directory either got `siblings-unavailable` or selected the Git metadata area's parent when that area contained another file. `internal/clean/siblings.go:80` derives the checkout from those heuristics.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the minimum binary version.
VERDICT: not met
EVIDENCE: All four checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed at the target. Direct inspection found the scratch and engine instructions and the maintenance pointer. The clean and CLI references give a binary capability check, while the clean skill and workflows guide give no minimum-version or equivalent capability guidance. The Bun assertions for those two files do not check it.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: The two relevant Bun manifest checks passed at the target. `git diff 77ddb4ec..HEAD -- plugins/vh-adlc/plugin.json plugins/vh-adlc/.claude-plugin/plugin.json` showed both manifests advancing from `0.49.1` at the feature's default-branch base to `0.50.0`.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached at the target. The fixture replaced the planned directory before the removal check, observed `changed`, and read the replacement file back unchanged.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `go test -mod=readonly -count=1 -v -run 'TestCleanSiblingsFlag|TestSchema' ./cmd/vh-adlc` passed at the target. The CLI test intercepted the cleanup call, checked flag forwarding and decoded the JSON report. The schema check passed, and `schema/vh-adlc.schema.json:159` contains `siblings-unavailable`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Sibling directory protection with `entries: true`
EVIDENCE: An applied fixture removed a tracked `README.md` when an `entries: true` rule matched the main checkout. `internal/clean/siblings.go:159` checks the matched directory's type and ownership, then `internal/clean/siblings.go:199` applies Git protections only to its children. The same path can expose old untracked files to removal.
PROPOSAL: Check whether the matched directory is a protected checkout, worktree, or Git repository before enumerating its children.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Overlap between sibling rules and a configured temp base
EVIDENCE: An applied fixture with a configured temp base beside the checkout removed the entire base under a 72-hour sibling rule. The same report kept a run inside that base as `younger` under its 336-hour temp-root rule, but the run was gone. `internal/clean/files.go:159` guards the temp base in the `/tmp` scan. The sibling scan at `internal/clean/files.go:179` has no corresponding guard.
PROPOSAL: Exclude the temp base and its ancestors from sibling removal, and test that a run reported as kept remains on disk.

### R-3

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached at the target. Independent `Clean` fixtures accepted a valid default-branch manifest and returned `manifest-invalid` for each invalid category, including explicit null and empty `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached at the target. It checked the report, size accounting and filesystem state across all four combinations of dry run and `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached at the target and removed only the old entry in the unprotected archive. Independent applied fixtures kept both old and young entries when the archive appeared in the fixture mount table, was the fixture process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep` passed uncached at the target. It checked the keep reasons, compared filesystem snapshots and separately checked a candidate containing the main checkout. Independent applied fixtures also kept the main checkout with both values of `entries`, an independent checkout with a `.git` file, and a directory containing a registered worktree.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` passed uncached at the target as UID 1000 and kept the unreadable candidate with zero bytes. An independent applied fixture observed partial deletion, a `removal-failed` finding and a failed run. The unaffected sibling was still removed and supplied all the reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached at the target. Independent dry runs returned `siblings-unavailable` and omitted a known old sibling for an ordinary checkout with a commit and only `.git` on disk, and for a linked worktree whose main checkout uses a separate Git directory. The checked-in `.git`-only fixture has an unborn HEAD, and the separate-directory linked-worktree test expects the refusal.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the minimum binary version.
VERDICT: not met
EVIDENCE: All four checks in `tests/vh-adlc/clean-siblings.test.ts` passed at the target. The four documents tell readers to use `vh-adlc clean --help` to identify a compatible binary. The binary built from the target exited 2 and printed a JSON `usage` finding with `flag: help requested`. Its output contained no flag list. The Bun tests inspect the prose without running the documented command.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named Bun manifest checks passed at the target. Direct Git reads showed `0.51.0` in both manifests, compared with `0.50.0` in both manifests at the default-branch commit merged into the target. The review clone's `origin/main` ref points to an older `0.43.0` snapshot.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached at the target. The hook swapped the planned directory before the removal check, and the run reported `changed` and left the replacement file intact.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached at the target. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema check confirmed `siblings-unavailable` in the published finding-code enum.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Sibling removal with a configured temp base
EVIDENCE: In an applied fixture, the configured temp base passed through a symlink in an ancestor directory. `Clean` reported a run as `younger` and removed the real directory containing it as a `sibling`. The run was gone from disk. `internal/clean/siblings.go:267` compares the path strings without resolving the alias.
PROPOSAL: Resolve the configured temp base and candidate ancestry before testing overlap. Add an applied fixture that verifies a run reported as kept remains on disk when the configured base has a symlinked ancestor.

### R-4

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached. Independent `Clean` fixtures accepted a valid default-branch manifest and returned `manifest-invalid` for each invalid category, including null and numeric `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached. It checked the report and filesystem across all four combinations, including the planned size and the directory's removal only in the applied run with `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached and removed only the old entry in an unprotected archive. Three independent applied fixtures kept both entries when the archive was listed as a mount point, was a process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: not met
EVIDENCE: `TestSiblingsKeep` passed uncached. In an independent applied fixture, a matching symlink to the configured temp base survived but was absent from `kept`. At `internal/clean/siblings.go:162`, the temp-base check resolves the link and skips it before the code can report the `symlink` reason.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` passed uncached as UID 1000 and kept the unreadable candidate with zero bytes. In an independent applied fixture, one file in a candidate was removed before another failed. The run returned `removal-failed` and still removed the unaffected sibling, which supplied all the reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached. Independent runs returned `siblings-unavailable` and missed a known old sibling for both a committed ordinary checkout containing only `.git` and a linked worktree whose main checkout uses a separate Git directory. Applied fixtures confirmed that the `/tmp` rules still ran for bare, scanned `/tmp`, and temp-base layouts.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the minimum binary version.
VERDICT: not met
EVIDENCE: All five tests in `bun test tests/vh-adlc/clean-siblings.test.ts` passed. The loop gives the scratch and engine rules, and maintenance refers to the loop's scratch location. All four guides give `vh-adlc clean --dry-run --siblings` as a capability check, and none names the minimum binary version. The CLI reference also omits when sessions pass the flag. The probe returned unknown-flag `usage` on 0.49.0 and reached the `pid-namespace` host guard on the target build.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named Bun manifest checks passed. Direct Git reads showed `0.51.0` in both manifests at the target, up from `0.50.0` in both at the default-branch commit `81fbaaa8` merged into the feature. The clone's `origin/main` ref held `0.43.0`.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached. The fixture replaced the planned directory before the removal check, observed `changed` in the report, and read the replacement file back unchanged.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema check confirmed `siblings-unavailable` in the published finding-code enum.

### R-5

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached at the target. Independent `Clean` fixtures accepted a valid default-branch manifest and returned `manifest-invalid` for every invalid category, including numeric and null `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached at the target. It checked the report and filesystem across all four combinations, including the `needs --siblings` reason, the planned size and removal only in the applied run with `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached at the target and removed only the old entry in an unprotected archive. Independent applied fixtures reported both entries as kept and verified their files survived when the archive appeared in the fixture mount table, was the fixture process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep` and `TestSiblingsSymlinkToTempBase` passed uncached at the target. They checked keep reasons, preserved paths in the fixture snapshot and the reason for a symlink to the temp base. Independent applied fixtures also preserved the main checkout and a directory holding a registered worktree, with the expected reasons for both values of `entries`.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` passed uncached at the target as UID 1000 and kept the unreadable candidate with zero bytes. An independent applied fixture removed one file from a candidate, preserved a file that could not be removed, and reported `removal-failed`. The run failed and still removed the separate eligible sibling, which accounted for all reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached at the target. An independent dry run from an ordinary checkout with a commit and only `.git` on disk reported `siblings-unavailable` and omitted a known old sibling. The checked-in `.git`-only fixture uses an unborn HEAD. The document records this case under residual #311.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: met
EVIDENCE: All five tests in `bun test tests/vh-adlc/clean-siblings.test.ts` passed at the target. The loop gives the scratch and engine rules, maintenance refers to the loop's scratch location, and the clean skill delegates the cleanup procedure to the clean reference. Each of the four guides names `vh-adlc clean --dry-run --siblings`. The dispatched 0.49.0 binary returned unknown-flag `usage`. The build from the target accepted the flag and reached the `pid-namespace` guard.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named Bun manifest checks passed at the target. Direct reads showed `0.51.0` in both target manifests and `0.50.0` in both manifests on GitHub's default branch. The clone's `origin/main` was older than the GitHub branch.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached at the target. The fixture replaced the planned directory before the removal check, observed `changed` in the report and read the replacement file back unchanged.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached at the target. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema check matched the binary's finding codes, including `siblings-unavailable`, to the published enum.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Sibling readability checks in `internal/clean/files.go:263` and the Siblings section of `plugins/vh-adlc/references/clean.md`
EVIDENCE: In an applied fixture as UID 1000, reading a mode `0000` regular file failed with permission denied. `Clean` removed the aged sibling containing it, returned `pass` and counted 8192 freed bytes. The walk checks file metadata, so this file passed the check even though the clean reference promises to keep candidates containing unreadable data.
PROPOSAL: Check whether regular files are readable before marking a sibling eligible for removal. Add a fixture that verifies the entire candidate stays and contributes zero freed bytes.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/clean-sibling-leftovers.md`, Scope, Operation rules, AC-07, Test Plan and Review Log
EVIDENCE: The target replaced the minimum-version requirement with a capability probe in the normative baseline. `vh-adlc gate in-progress` reported that the baseline changed after the latest recorded owner acceptance at `6d65f6d8`.
PROPOSAL: Run the pinned convention's advisory review for the normative diff and record the owner's acceptance of that revision before shipping.

### R-6

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached. Independent `Clean` runs accepted the valid default-branch fixture manifest and returned `manifest-invalid` for each invalid category, including numeric and null `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached. It verified all four flag combinations, the `needs --siblings` reason, a positive planned size and the directory's removal only in the applied run with `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached and removed only the old entry from the unprotected archive. Independent applied fixtures kept both entries and their files when the archive appeared in the fixture mount table, was the fixture process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep`, `TestSiblingsProtectArchiveAndTempBase` and `TestSiblingsSymlinkToTempBase` passed uncached. They checked keep reasons and compared the fixture before and after cleanup. The independent fixture initially missed the main checkout because its name did not match the test glob. With a matching name, the applied runs preserved both the main checkout and the directory holding a registered worktree and reported the expected reasons for both values of `entries`.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` passed uncached as UID 1000. An independent applied run kept the candidate containing a mode `0000` directory intact with zero bytes. It deleted one file from a second candidate, left the file in its read-only subdirectory, reported `removal-failed` and returned `fail`. It also removed a third candidate, which accounted for all 8192 reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached. An independent dry run from an ordinary checkout with a commit and only `.git` on disk returned `siblings-unavailable` and omitted a known old sibling. The checked-in `.git`-only fixture uses an unborn HEAD. Residual #311 covers the observed case.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: met
EVIDENCE: All five checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed. The loop gives both rules, maintenance refers to the loop's scratch location as specified, and the clean skill uses the loop procedure for session-end cleanup. All four guides name `vh-adlc clean --dry-run --siblings`. The dispatched 0.49.0 binary returned unknown-flag `usage` and exited 2. A binary built from the target accepted the flag and reached the `pid-namespace` guard, which establishes flag support.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named manifest checks in `tests/vh-adlc/check.test.ts` passed. Direct Git reads showed `0.52.0` in both target manifests. `git ls-remote --symref` identified GitHub's default branch as `main` at `5353e882d724c2e7181b493b21e5cb1cfcb10d17`, which has `0.50.1` in both manifests.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached. Its hook replaced the planned directory before the removal check. The report gave reason `changed`, and the replacement file retained its contents.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema test verified that the published enum includes `siblings-unavailable`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/clean-sibling-leftovers.md:318`, Review Log
EVIDENCE: The owner acceptance row names R-5, whose review row is an implementation review. At the pinned revision, `vh-adlc gate in-progress` reported `the acceptance names R-5, which is not a clean spec review`.
PROPOSAL: Record the advisory spec review for the revised baseline and link the owner's acceptance to that spec review.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/clean-sibling-leftovers.md:50` and `:160`, Owner summary and Planning
EVIDENCE: Planning says a candidate with any unreadable descendant is kept whole. The clean reference at `plugins/vh-adlc/references/clean.md:133` says an unreadable regular file in a writable directory goes with the rest. In an independent applied fixture as UID 1000, reading a mode `0000` regular file returned permission denied, then cleanup removed its containing sibling and counted 8192 bytes.
PROPOSAL: Align the Owner summary and Planning with the accepted readability rule so readers can tell whether cleanup will preserve a candidate containing an unreadable regular file.

### R-7

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached. Independent `Clean` runs accepted the valid default-branch fixture manifest and reported `manifest-invalid` for every invalid category, including string, numeric and null `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached. It checked the report and filesystem across all four flag combinations, including the `needs --siblings` reason, a positive planned size and removal only in the applied run with `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached. Independent applied fixtures kept both entries and their files when the archive appeared in the fixture mount table, was the fixture process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: not met
EVIDENCE: `TestSiblingsKeep` and the matching checkout and worktree-holder fixtures passed uncached. In an independent applied fixture, a matching sibling held by a process also contained a mode `0000` regular file. Both commits kept the file. The prior commit `2faf834e` reported `in-use`, while the target reported `unreadable`. The mount fixture showed the same change from `mount-point`. At `internal/clean/siblings.go:249`, the new readability walk runs before the existing mount and process checks.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` and `TestSiblingsUnreadableFile` passed uncached as UID 1000. An independent applied run kept candidates containing a mode `0000` directory or regular file with zero bytes counted. It removed one file from a separate candidate, left the file in its read-only subdirectory, reported `removal-failed` and returned `fail`. It then removed the next eligible sibling, which accounted for all 8192 reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached. An independent dry run from an ordinary checkout with a commit and only `.git` on disk reported `siblings-unavailable` and omitted a known old sibling. The checked-in `.git`-only fixture uses an unborn HEAD. The observed case falls under residual #311.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: met
EVIDENCE: All five checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed. The loop gives both rules and maintenance points to the loop's scratch location. The clean skill points to the clean reference for the procedure, which covers session-end cleanup. The documented `vh-adlc clean --dry-run --siblings` probe returned unknown-flag `usage` on 0.49.0. The target build accepted the flag and reached the host's `pid-namespace` guard.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named Bun manifest checks passed. Direct Git reads showed `0.52.0` in both target manifests. `git ls-remote --symref` identified GitHub's default branch as `main` at `5353e882d724c2e7181b493b21e5cb1cfcb10d17`, which has `0.50.1` in both manifests.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached. Its hook replaced the planned directory before the removal check. The report gave reason `changed`, and the replacement file retained its contents.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema check matched the binary's finding codes to the published enum, which includes `siblings-unavailable`.

### R-8

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` passed uncached. Independent `Clean` fixtures accepted a valid default-branch manifest and returned `manifest-invalid` for every invalid category, including numeric and null `entries`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` passed uncached. It checked the report and filesystem across all four flag combinations, including the `needs --siblings` reason, the planned size and actual removal with `--siblings`.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` passed uncached and removed only the old entry in an unprotected archive. Independent applied fixtures kept both entries and their files when the archive appeared in the fixture mount table, was the fixture process's working directory, or was a bind source reported by the fixture Docker Engine API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep`, `TestSiblingsProtectArchiveAndTempBase` and `TestSiblingsSymlinkToTempBase` passed uncached. As UID 1000, `TestSiblingsHeldBeforeUnreadable` failed against `7ef97a5e` with `unreadable` for both fixtures and passed ten runs at the target with `in-use` and `mount-point`. Independent applied runs with both values of `entries` checked the reasons for the matching main checkout and worktree holder, preserved the protected files, and removed only the eligible candidate.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` and `TestSiblingsUnreadableFile` passed uncached as UID 1000. An independent applied run kept the candidate containing a mode `0000` directory with zero bytes counted. It removed one file from a second candidate, left the file in its read-only subdirectory, reported `removal-failed` and returned `fail`. It also removed a third candidate, which accounted for all 8192 reported freed bytes.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory` and `TestSiblingsUnavailableStillCleans` passed uncached. An independent dry run from an ordinary checkout with a commit and only `.git` on disk reported `siblings-unavailable` and omitted an eligible old sibling. The checked-in `.git`-only fixture uses an unborn HEAD. Residual #311 covers the observed case.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: met
EVIDENCE: All five checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed. The loop gives both rules, maintenance points to the loop's scratch location, and the clean skill points to the clean reference for the procedure. All four guides document the probe. It returned unknown-flag `usage` on 0.49.0. The target build accepted the flag and reached the host's `pid-namespace` guard.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both named manifest checks in `tests/vh-adlc/check.test.ts` passed. Both target manifests read `0.52.0`. `git ls-remote --symref` identified GitHub's default branch as `main` at `c1eb16bf6cebd21e3938ef0de3d33d90b0dbdbc1`, where both manifests read `0.50.1`. [Portable manifest](https://raw.githubusercontent.com/michielvha/vh-adlc/c1eb16bf6cebd21e3938ef0de3d33d90b0dbdbc1/plugins/vh-adlc/plugin.json) and [Claude manifest](https://raw.githubusercontent.com/michielvha/vh-adlc/c1eb16bf6cebd21e3938ef0de3d33d90b0dbdbc1/plugins/vh-adlc/.claude-plugin/plugin.json).

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached. Its hook replaced the planned directory before the removal check. The report gave reason `changed`, and the replacement file retained its contents.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `TestCleanSiblingsFlag` and `TestSchema` passed uncached. The command test captured the forwarded flag in a stubbed cleanup call and decoded the JSON report. The schema check matched the binary's finding codes to the published enum, including `siblings-unavailable`. The broader CLI suite stalled in Bubblewrap setup. A retry that skipped the two Bubblewrap tests hit the host's `pid-namespace` guard in two other tests.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/authority.md:33`, `plugins/vh-adlc/references/loop.md:238` and `plugins/vh-adlc/references/clean.md:18`
EVIDENCE: The authority table requires the user to request `--compose` and `--kind`. The loop and clean reference direct sessions to pass both at close without separate permission. Following that procedure can remove abandoned projects or clusters without the request the authority table requires.
PROPOSAL: Make the end-of-session procedure honor the authority table for `--compose` and `--kind`, or record an owner decision that authorizes their use at session close.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/loop.md:227` and `docs/user-guides/workflows.md:192`
EVIDENCE: For a checkout at `/tmp/example`, `/tmp` is the repository's parent. If the project temp root is unavailable and `TMPDIR` is unset, the scratch rule directs sessions to `/tmp` and forbids that same location. `TestSiblingsUnavailableStillCleans` also confirmed that sibling rules are skipped when the repository's parent is the scanned `/tmp`.
PROPOSAL: Define a fallback outside the repository's parent for this layout and carry it into the workflows guide.

### R-9

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` and the scratch test `TestReviewSiblingManifestReport` passed uncached at `1fb142b1`. The valid default-branch manifest passed and each invalid fixture produced `manifest-invalid`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` and the scratch test `TestReviewSiblingDryRunSize` passed uncached at `1fb142b1`. The dry runs reported the expected dispositions, and the flagged dry run reported the fixture's allocated bytes. The plain run kept the candidate and the flagged run removed it.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` and the scratch test `TestReviewArchiveInUse` passed uncached at `1fb142b1`. The unheld archive lost only its old entry. Applied runs kept both entries with each of a fixture mount, process cwd and bind mount reported by the fake Docker API.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep`, `TestSiblingsProtectArchiveAndTempBase`, `TestSiblingsSymlinkToTempBase`, `TestSiblingsHeldBeforeUnreadable` and the scratch test `TestReviewSiblingContainsRegisteredWorktree` passed uncached at `1fb142b1`. The fixtures checked the keep reasons, the parent directory snapshot and the contents of files outside the removed candidate.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` and the scratch test `TestReviewSiblingPartialRemoval` passed uncached as an unprivileged user at `1fb142b1`. The unreadable candidate counted zero bytes. The partially removed candidate reported `removal-failed`, the run failed, and the other eligible sibling was removed.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory`, `TestSiblingsUnavailableStillCleans` and the scratch test `TestReviewSiblingUnavailableContinues` passed uncached at `1fb142b1`. Ordinary checkouts, ordinary linked worktrees and direct checkouts with a separate Git directory resolved correctly. The bare, scanned `/tmp` and temp-base fixtures reported `siblings-unavailable` and still removed an eligible fixture under the scanned temp directory. The linked worktree of a separate-Git-directory repository returned no sibling directory, as recorded by residual #311.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: not met
EVIDENCE: All five checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed at `1fb142b1`. The check for the clean skill asserts the user-requested trigger only. Step 4 at `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:19` omits the end-of-session trigger required by Design and stated in the other guides. The documented dry run returned `usage` on 0.49.0 and reached the PID namespace guard on a binary built from the target.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: Both focused Bun checks passed at `1fb142b1`. Direct numeric comparison showed both target manifests at `0.54.0`, up from `0.52.0` at `ea0ac8a0`, `0.53.0` at the merged main commit `60264041` and `0.53.1` at the source checkout's upstream main ref `96176c75`. The version test itself checks inequality, so the numeric comparison establishes direction.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `go test -count=1 -v -run 'TestManifestSiblings|TestSibling' ./internal/clean` ran `TestSiblingsChanged` at `1fb142b1`. The fixture swapped the directory before the removal-time identity check. The report kept it as `changed`, and the replacement file retained its contents.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `go test -count=1 -v -run 'TestCleanSiblingsFlag|TestSchema' ./cmd/vh-adlc` passed at `1fb142b1`. The command test decoded the JSON report and checked that the stub received `Siblings` only with the flag. The schema check matched the report codes, and `schema/vh-adlc.schema.json:160` lists `siblings-unavailable`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/loop.md`, Clean up when the session's work is done
EVIDENCE: Line 221 names a temporary container engine as scratch a script creates. Lines 230-232 direct runs to use the host's engine because starting another daemon can change the host's firewall rules.
PROPOSAL: Remove the temporary container engine from the examples of scratch a run creates.

### R-10

CRITERION: AC-01 A manifest with a valid `siblings` section parses; one with a short, separator, dots-only or invalid glob, an age under an hour, a non-boolean `entries` or an unknown key fails as `manifest-invalid`.
VERDICT: met
EVIDENCE: `TestManifestSiblings` and the temporary `TestReviewManifestReport` passed uncached at `920b99fe`. The valid manifest parsed and `Clean` accepted it. Every invalid form named in the criterion produced `manifest-invalid` through `Clean`.

CRITERION: AC-02 In a fixture parent directory, `clean --dry-run` lists an old directory matching a sibling rule under `needs_flag` with `needs --siblings`, and `clean --siblings --dry-run` lists it under `removed` with its size; `clean --siblings` removes it, and a plain `clean` leaves it.
VERDICT: met
EVIDENCE: `TestSiblingsFlag` and the temporary `TestReviewExactSize` passed uncached at `920b99fe`. The plain dry run reported `needs --siblings`. The flagged dry run listed the candidate under `removed` with 8,192 bytes, matching its allocated disk blocks. The plain applied run kept it and the flagged applied run removed it.

CRITERION: AC-03 With `entries: true`, `clean --siblings` removes only the old entries inside the matched directory and keeps the directory and its younger entries; when the matched directory is a mount point or held by a process or container, every entry inside is kept.
VERDICT: met
EVIDENCE: `TestSiblingsEntries` and the temporary `TestReviewAppliedArchiveProtection` passed uncached at `920b99fe`. The unheld archive lost only its old entry. Both entries survived each applied run with the archive reported as a mount point, a process working directory or a container bind mount. The fixtures used a fake host and a Docker API stand-in.

CRITERION: AC-04 A matching candidate that is or holds the main checkout, holds a registered worktree, is a Git repository with a `.git` entry or a bare Git directory, is a symlink, is held by a process, or is younger than its age is kept with its reason, and no file outside the removed candidates changes.
VERDICT: met
EVIDENCE: `TestSiblingsKeep`, `TestSiblingsProtectArchiveAndTempBase` and the temporary `TestReviewCheckoutAndWorktreeProtected` passed uncached at `920b99fe`. They checked the keep reasons, including `repository` for a matched main checkout and `worktree` for a directory containing a registered worktree. The parent snapshot preserved paths outside the removed candidate, and the supplemental fixture checked surviving file contents.

CRITERION: AC-05 A candidate holding an unreadable directory is kept as `unreadable` and not counted; a candidate whose removal fails partway is reported as `removal-failed` and fails the run; and the rest of the plan is still decided.
VERDICT: met
EVIDENCE: `TestSiblingsUnremovable` and the temporary `TestReviewPartialRemoval` passed uncached as UID 1000 at `920b99fe`. The unreadable candidate was kept with zero bytes. A removable file in the partially removed candidate went away while its locked file survived. The run failed with `removal-failed` and still removed a separate eligible candidate.

CRITERION: AC-06 The sibling directory is the main checkout's parent for an ordinary checkout, a linked worktree and a separate Git directory; a bare repository, a sibling directory that is the scanned `/tmp`, and one inside the temp base each give `siblings-unavailable` and the other rules still run.
VERDICT: not met
EVIDENCE: `TestSiblingDirectory`, `TestSiblingsUnavailableStillCleans` and the temporary `TestReviewSeparateLinkedReportsUnavailable` ran uncached at `920b99fe`. The combined layout in residual #311 remains observable. From a linked worktree of a checkout created with `--separate-git-dir`, `Clean` reported `siblings-unavailable` and removed an eligible fixture under the scanned temp directory.

CRITERION: AC-07 `references/loop.md` and `references/maintenance.md` carry the scratch location and container engine sentences, and the clean reference, clean skill, CLI reference and workflows guide describe the section, the flag, when a session passes it and the binary check that tells a binary with `--siblings` from an older one.
VERDICT: met
EVIDENCE: All five checks in `bun test tests/vh-adlc/clean-siblings.test.ts` passed at `920b99fe` with Bun 1.4.3. Against the documentation at `1fb142b1`, the target's checks failed on the private-engine example and the missing end-of-session trigger. I read both triggers in all four target guides. On a temporary fixture path, the documented flag probe returned `usage` on 0.49.0 and reached `pid-namespace` on the target build.

CRITERION: AC-08 Both plugin manifests carry the same new version, newer than the default branch's.
VERDICT: met
EVIDENCE: The metadata and version-change checks in `bun test tests/vh-adlc/check.test.ts` passed at `920b99fe`. Direct numeric comparison showed both target manifests at `0.54.0`, above `0.43.0` on the clone's `origin/main`, `0.53.0` on the merged main parent `60264041` and `0.53.1` at `96176c75`.

CRITERION: AC-09 A candidate replaced between plan and removal is kept with reason `changed`, and the replacement is untouched.
VERDICT: met
EVIDENCE: `TestSiblingsChanged` passed uncached at `920b99fe`. The fixture replaced the candidate before the removal-time check. The report kept it as `changed`, and the replacement file retained its contents.

CRITERION: AC-10 The `vh-adlc clean` command accepts `--siblings`, passes it to the run, and prints the JSON report; `siblings-unavailable` is in the published schema.
VERDICT: met
EVIDENCE: `go test -mod=readonly -count=1 -v -run 'TestCleanSiblingsFlag|TestSchema' ./cmd/vh-adlc` passed at `920b99fe`. The command test decoded the JSON report and checked that the stub received `Siblings` only with the flag. The published schema lists `siblings-unavailable` at `schema/vh-adlc.schema.json:160`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/loop.md:227` and `docs/user-guides/workflows.md:192`
EVIDENCE: For a checkout directly under `/tmp`, when the project temp root is unavailable and `TMPDIR` is unset, the scratch instructions direct a session to create work directories directly in `/tmp` while forbidding that same location as the checkout's parent. The workflows guide also presents `/tmp` as the fallback without accounting for this layout.
PROPOSAL: Specify a scratch fallback that avoids creating work directories directly beside a checkout under `/tmp`, and document it in both places.
