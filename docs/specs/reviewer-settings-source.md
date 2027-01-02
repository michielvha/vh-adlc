---
status: complete
branch: feat/reviewer-settings-source
status_description: "Complete: implementation review R-6 met every criterion at 890a8533. Merged with pull request 535 as plugin 0.73.0. Its one nit, a sentence on absolute paths, goes into the next revision of the loop settings reference."
issue: null
goal: "The default branch decides who reviews a commit, and a command-route review confirms that the owning repository's Git configuration and hooks did not change while it ran."
covers:
  - plugins/vh-adlc/scripts/loop/reviewer-policy.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/scripts/loop/freshness.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/review-protocol.md
  - docs/reference/agents-and-roles.md
  - docs/reference/compatibility.md
  - docs/user-guides/configuring-a-repository.md
  - tests/vh-adlc/loop/
---

# Plan: Reviewer settings from the default branch

The loop takes the reviewer roles and `review_scratch` from the default branch, as contract-verified merge already does
with its policy. The check after a review also covers the repository's local Git configuration and its hooks.

## Context

### Owner summary

A project's settings say who reviews its changes: the assistant you work with, or a separate program such as Codex. Until now
each branch carried its own copy of that choice, so a branch could pick its own reviewer. After this change only the default
branch decides, usually `main`. A new choice counts from the moment it is merged, for every branch.

**What is guaranteed.** The branch under review can't change who reviews it, how that reviewer is started, or how its identity
is checked.

**What is not.** If the settings on the default branch start a script that is kept in the project itself, a branch can still
change that script. So the reviewer's program, and everything it loads, must be kept outside the project. That is up to whoever
writes the settings. The tool refuses settings that plainly name a file of the project, which catches common mistakes. It can't
prove that settings are safe. It also refuses when a text instruction to the reviewer only mentions such a file.

**What it costs.**

- Without a connection to the server that holds the project, no review runs. Using the last known settings instead would let an
  outdated choice stand unnoticed.
- A project without such a server uses its own local default branch, and the output says so. Whoever can change that branch can
  change the reviewer.
- New reviewer settings are themselves reviewed by the old reviewer, as you decided on 2026-12-23, and first used after their
  merge.
- A project that keeps its reviewer script among its own files must move it out. Until then its reviews wait.

**What is checked after a review.** When a separate program did the review, the tool already checks that it left your files
alone. It now also checks the project's own Git settings and the scripts that Git starts by itself. If one of them changed, the
review doesn't count and the message says which. This reports a change; it doesn't prevent or undo one. Reviews by the assistant
itself have no such check, before or after this change.

What the reviewer reads, such as the project's instructions, still comes from the branch under review. Each user can still set
two things on their own machine: where the reviewer's program is, and whether the assistant may review when the protection
around a separate program is not available there.

Two finished plans and the plan for the maintenance reviewer said that the branch under review decides. The Design gives their
new sentences word for word. Accepting this document accepts the edits to the two finished plans; you accepted the third
separately on 2027-01-02.

You accepted an earlier text of this plan on 2027-01-02. This revision adds the rule on the reviewer's program, its limit, and
two details of the check after a review. It also makes the first acceptance criterion promise only what is true. The reviews
of the code found gaps, all closed since, and the last one met every criterion. No question is open.

### Background

- Contract-verified merge reads its policy from the default branch (`plugins/vh-adlc/scripts/loop/merge.ts:87`). `review`
  reads all settings at the reviewed commit (`plugins/vh-adlc/scripts/loop/cli.ts:224`), and `route` reads the working
  tree (`cli.ts:142`).
- `fetchTip` fetches one branch of origin without moving any other ref (`plugins/vh-adlc/scripts/loop/freshness.ts:38`). It
  takes the branch's name from the flag or from the local record of origin's `HEAD` before it asks origin, and it also needs
  a common ancestor with the checkout. Instruction freshness wants both; choosing a reviewer can't use either.
- The check before and after a command-route review compares the worktree's files, index, `HEAD` and branch
  (`plugins/vh-adlc/scripts/loop/review-route.ts:537`, `:556`). A digest of the local Git configuration already exists there
  (`:109`) and serves submodules.
- **Simplest alternative without machinery.** A written rule that an operator compares the settings with the default branch
  before each review. It costs a manual step every time, and nothing shows when it was skipped.

## Scope

In scope:

- The source of the reviewer roles and `review_scratch`, for every loop operation whose role is a reviewer role. That is the
  spec review, the implementation review, and a resume that continues one of them.
- The two additions to the check after a command-route review, for the owning repository.
- The changed sentences in accepted documents, the references and the user documentation.

Out of scope, by name:

- The `author` and `implementer` roles. They always run on the host and keep their present source.
- Triage, audits and docs-drift. They choose their reviewers by rules of their own and don't read these roles.
- Keeping a reviewer from writing outside its clone on Linux. The reviewer's own sandbox does that, as
  `loop-settings.md` describes for Codex.

Not handled:

- A repository without a remote named `origin` trusts its local default branch, because nothing else there is more settled.
- Lenses, instruction files and the project procedure can change in the commit under review. They are part of what the
  reviewer reads and judges.
- A host reviewer gets its reading list and lenses from `context`, which compares the checkout with the default branch and
  not with the reviewed commit. That is so today, and
  [#454](https://github.com/michielvha/vh-adlc/issues/454) tracks it (R-1 F-04).
- Reviews on the host get no check afterwards, and the private clone of an implementation review keeps the check it has,
  because it is thrown away (R-1 F-06).
- Changes that another process makes to the compared Git configuration or hooks during a review leave it pending too. The
  check can't tell who made them.

## Design

**What decides the reviewer.** Whenever an operation resolves to a reviewer role, resume included, `route` and `review` read
these from `.vh-adlc/loop.yaml` at the tip of the default branch: every reviewer role with its route, model, `argv` and
`model_attestation`, and `review_scratch`. When the default branch has no settings file, the reviewers run on the host, as in
any repository without one. For a command-route review the lenses, instruction files and project procedure come from the
reviewed commit. The working tree decides nothing. A commit that changes the
reviewer settings is no exception: the default branch's reviewer reviews it (owner decision on 2026-12-23), because that
choice was settled before the change. `loop.local.yaml` keeps its two powers: the path of the executable, and
the opt-in to a host review where no process boundary exists.

**Where the reviewer's program is.** The reviewer's program, and everything it loads, must lie outside the repository. A
command-route reviewer starts in the files of the reviewed commit, so a script from the repository would be that commit's own
version. Keeping it outside is the duty of whoever writes the route on the default branch. This feature guarantees that the
branch under review can't change the route.

`review` catches common mistakes and proves nothing, because an argument list can't show what a command will run. It stays
pending and starts nothing when the executable is a relative path with a slash, when the executable or a whole argument leads
to a file the reviewed commit holds, or when an argument contains the path of such a file as text. In a path with a slash the
extension may be missing. The reason names what was found, gives the rule, and says that instruction text in `argv` may not
name a repository file either. The reference says all of this.

**Which branch.** The commands ask origin for the branch its `HEAD` names (`git ls-remote --symref origin HEAD`) each time, and
never use a local record of it. `--default-branch <branch>` fills in only when origin names none, for example because its
`HEAD` is detached. When origin names a branch and the flag names another, the review stays pending and the reason gives
both names. The branch is then fetched as `fetchTip` does it, without touching other refs, and its tip needs no common
ancestor with the checkout or the reviewed commit. So a shallow clone and unrelated history work.

**When there is no answer.** Origin can't be reached, it names no branch and no flag does, or the fetch fails: `route` prints the
role with `status: pending` and a `reason`, `review` returns the same, and both exit with 3. No reviewer starts, on a command
route or on the host, and nothing is stored. When another fetch holds the lock on the ref, the command tries once more after
a second and then stays pending with that reason, so the caller can run it again later.

**No origin.** Without a remote named `origin`, whatever other remotes exist, a local branch decides: the one
`--default-branch` names, otherwise `main` or `master` when exactly one of them exists. Only `refs/heads/` counts, so a tag
or a remote-tracking branch of that name does not. The output of both commands then has a `reviewer_settings` field that
names the branch and says why it was used. When no single branch qualifies, the review stays pending; the reason asks for
`--default-branch`, and there is no `reviewer_settings` field.

**When the route changes between the two calls.** A caller runs `route`, and on a command route then `review`, which reads the
default branch again. When `review` answers `host`, the default branch changed in between. The caller asks `route` once more
and follows that answer. When the two disagree again, the review stays pending. `review-protocol.md` says this, and that a
`pending` answer from `route` starts no host reviewer.

**After the review.** On a command route, the comparison of the owning worktree before and after gains two entries, on both
platforms and for both kinds of review:

| Entry | Compared | Left out |
| --- | --- | --- |
| `configuration` | The effective values of the local and worktree Git configuration, included files counted, `info/exclude` and `info/attributes` | `branch.*` keys, which another session's push or new branch writes; comments and order of keys; the user's and the system's configuration |
| `hooks` | Names, modes and contents in the hooks directory in effect for the owning worktree, which is the one `core.hooksPath` names or else the repository's own | Hooks directories not in effect; files a hook calls elsewhere |

Git itself resolves the hooks directory (`git rev-parse --git-path hooks`), so a relative `core.hooksPath` and a linked
worktree are handled as Git handles them. A changed `core.hooksPath` shows as `configuration`.

As before, the worktree's files, index, `HEAD` and branch are compared, and other branches, tags, stashes and worktrees are
not. A difference leaves the review pending, stores nothing and names the entry. The two entries are compared first, and a
difference there is reported alone. A configuration that Git can no longer read counts as changed. The values are compared as digests, so no
configuration value reaches the output.

**Accepted documents.** In `docs/specs/shared-development-loop.md`, Design, the paragraph that starts "The review policy comes
from the reviewed commit" becomes:

> The default branch decides who reviews (owner decision on 2026-12-23,
> [reviewer settings from the default branch](reviewer-settings-source.md)): the reviewer role's route and `review_scratch`
> are read from `.vh-adlc/loop.yaml` at the freshly fetched tip of origin's default branch, or of the local one in a
> repository without an origin. The instruction files and the lenses are read as committed at the dispatched commit. The
> per-user override file adds the executable's path and the opt-in to a host review without a process boundary. An
> uncommitted edit to `loop.yaml` therefore cannot change which policy a review recorded against that commit applied.

In the same Design, "in the owning worktree it records the same except that, of its refs, only `HEAD`, `HEAD`'s symbolic
target and that branch's ref count, since other sessions move the rest" gains at its end: ", and it also records the
repository's local Git configuration without `branch.*` and its hooks".

In the same Design, the sentence that starts "The binary path in `argv` is machine-specific" becomes:

> The binary path in `argv` is machine-specific, so a per-user file outside the repository may override `argv[0]` and opt in to
> a host review where no process boundary exists; the model, the arguments and the role mapping always come from the default
> branch's settings.

In `docs/specs/macos-review-boundary.md`, Design, the text from "Rolling back for future commits means" to the end of that
paragraph becomes:

> Rolling back means deleting `.vh-adlc/loop.yaml` on the default branch, which returns both roles to the host for every
> commit, because the route reads the reviewer roles from the default branch
> ([reviewer settings from the default branch](reviewer-settings-source.md)). A plugin from before that change still reads
> them from the reviewed commit, and one from before this macOS boundary can't start a command route on a Mac and leaves the
> review pending there. The recovery for both is to update the plugin. A local override can't change the route, except for
> the opt-in to a host review where no process boundary exists.

AC-02 of `shared-development-loop.md` and its test row keep their words, because stored verdicts quote the criterion. A note
goes under each, outside the quoted text:

> Superseded in part on 2026-12-23: the route no longer comes from the reviewed commit but from the default branch, as
> [reviewer settings from the default branch](reviewer-settings-source.md) says. The instruction files and lenses still come
> from the reviewed commit.

The note under the criterion starts at the margin after an empty line, so the criterion's own text stays the same for
`vh-adlc`. The one for the test row stands below the table.

`docs/specs/maintenance-reviewer-role.md` is accepted but not built, so it is revised and accepted again. The one source holds
there for the route, for the comparison with a model the owner named, and for the launch:

- AC-02 starts: "The `maintenance_reviewer` entry on the default branch decides the route of a maintenance review, whatever
  the reviewed commit or the working tree holds." Its test row commits one stub CLI on the default branch and another at the
  reviewed commit.
- In Design, Procedure, "That one call reads the settings committed there, so an uncommitted edit cannot change the reviewer"
  becomes "That one call reads the reviewer from the default branch, so neither the commit nor an uncommitted edit can change
  it".
- In the same paragraph, "a command route in the settings at that commit" becomes "a command route in the settings on the
  default branch".

**Upgrade and rollback.** No settings field or stored format changes. Three things break for an adopter, and the release notes and
the compatibility page name them with the plugin version and the action:

- A reviewer that exists only on an unmerged branch is no longer used: merge the reviewer settings first.
- In a repository with an origin, a review needs access to it: restore the connection and run the review again. A repository
  without one uses its local default branch.
- A command route that plainly names a file of the reviewed commit stays pending: keep the reviewer's program, and everything it
  loads, outside the repository.

Going back to an older plugin restores the former source; nothing has to be converted.

## Acceptance Criteria

- [x] AC-01: For any reviewed commit, the route that `route` names and `review` uses, its arguments, its model check and the
      directories left out of the check after the review are those on the branch that origin names as its default at that
      moment, a resumed review included, whatever the commit, the working tree or a local record of origin
      says. A `--default-branch` that names another branch leaves the review pending. So does a route that plainly names a
      repository file, as Design describes, and it starts nothing. On a command route the instruction files, project procedure and lenses are the commit's.
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts` at `890a8533` passed, 179 tests, and R-6 returned `met` after probes of its own. One unusual form is still accepted (R-6 F-01, a nit): a shell command without any space that starts with a slash. The next revision of the reference names it.
- [x] AC-02: When a repository has an origin and its default branch can't be determined or fetched, both commands report the
      review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says
      what to do when the route changes between its two calls.
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts` at `890a8533` passed, 179 tests, and R-6 returned `met`. R-5 read the rules for the caller in `review-protocol.md`, which has not changed since.
- [x] AC-03: Without a remote named `origin` the local default branch decides, and the output names that branch. When there is
      no single candidate, the review stays pending and the reason names the flag that settles it.
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts` at `890a8533` passed, 179 tests, with both tables for a repository without an origin, and R-6 returned `met`.
- [x] AC-04: When the owning repository's effective local Git configuration or a hook in effect differs after a command-route
      review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch,
      push, tag or `branch.*` setting during the review does not leave it pending.
      Evidence: `bun test tests/vh-adlc/loop/review-route.test.ts` at `890a8533` passed, 168 tests, and R-6 returned `met`. On macOS a process outside the write profile makes the changes. The `checker` job of pull request 535 passed at that commit on Linux.
- [x] AC-05: The accepted documents hold the sentences and notes this Design gives, and no other current statement in them
      contradicts this document. The references, the user guide, the compatibility page and the release notes state the
      source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
      Evidence: R-5 compared the documents by hand at `441a2d93` and R-6 confirmed at `890a8533` that they had not changed, read the release notes again and returned `met`. `bun test tests/vh-adlc/check.test.ts` passed in the `checker` job of pull request 535.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | One table of cases in `tests/vh-adlc/loop/cli.test.ts`, with origin's default branch, the reviewed commit, the working tree and origin's former default branch each holding settings that differ in every field: stub CLI, arguments, model check, `review_scratch`, procedure, instruction file and lens. Cases: direct; `resume` of each review; the local record of origin's `HEAD` still names the former default, which still exists; a shallow clone and unrelated history; a command route only on the default branch, and only at the commit. Each time `route` and `review` agree, the stub saves the arguments of the default branch and a prompt with the commit's three texts, a reply under another model is `pending`, and a write is accepted only inside the default branch's scratch directory. A second table, with and without an origin, has routes that name a script of the repository, which the reviewed commit rewrote: as the program, through `PATH`, as an argument, inside a shell command, as a variable's value, by absolute path, through a link, attached to an option, without its extension, with a space in its name, and only in instruction text. Each is `pending` and starts nothing. A program outside the repository may get a directory, a missing file, an uncommitted one or one elsewhere whose path ends the same. This repository's own routes are accepted. The table shows what is caught, not that nothing else gets through |
| AC-02 | One table of cases in the same file, for a host and a command route: origin's path does not exist, origin's `HEAD` is detached without a flag, the flag contradicts origin, and a held ref lock. Both commands are `pending` with the fitting reason and exit with 3, and the stub leaves no file. A detached `HEAD` with the flag, and a lock released before the second try, succeed. When the default branch changes to `host` after `route`, `review` answers `host` and starts nothing. The implementation reviewer reads the caller's rule for `pending` and for a changed route in `review-protocol.md` |
| AC-03 | One table of cases in the same file: no remote, and only a remote named `upstream`, each with `main` alone, `master` alone and another name with `--default-branch`, which decide and are named in `reviewer_settings`; `main` beside `master`, neither, and a flag that names only a tag are `pending` without that field |
| AC-04 | One table of cases in `tests/vh-adlc/loop/review-route.test.ts` with stub reviewers that change, in the owning repository, a configuration value, a value in an included file, `info/attributes`, `core.hooksPath`, `core.bare`, or an included file so that Git can no longer read it (`configuration`), and a hook's content, a hook's mode or a new hook (`hooks`), the last three also in a directory that a relative `core.hooksPath` already named, seen from a linked worktree. Each is `pending`, names that entry and prints no configured value. While a stub runs, a sibling worktree creates a branch and a tag and pushes with `-u`: that review is `ready`. On macOS the write profile already refuses a reviewer's writes there, so a process outside it makes them |
| AC-05 | Manual procedure: the implementation reviewer compares the quoted sentences and notes with the accepted documents, and reads the whole Design, Acceptance Criteria and Test Plan sections they stand in for a current statement that contradicts this document. The same for `loop-settings.md`, `review-protocol.md`, `agents-and-roles.md`, `compatibility.md`, `configuring-a-repository.md` and the release notes in the PR, for each statement the criterion lists. `bun test tests/vh-adlc/check.test.ts` passes, and `vh-adlc lint` and `review check` pass on the changed documents |

## Tasks

- [x] T1 `tests/vh-adlc/loop/cli.test.ts` - the three tables of cases for the source of the reviewer, its failures and a repository without origin; they fail because `route` reads the working tree and `review` the reviewed commit (AC-01, AC-02, AC-03)
- [x] T2 `plugins/vh-adlc/scripts/loop/freshness.ts` - the fetch of one branch of origin becomes a function of its own that needs no common ancestor, and `fetchTip` calls it; `context-freshness.test.ts` passes unchanged (AC-01, AC-02)
- [x] T3 `plugins/vh-adlc/scripts/loop/reviewer-policy.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - the default branch is found as Design says and gives the reviewer roles and `review_scratch` to `route`, resume included, and to `review`; T1 passes (AC-01, AC-02, AC-03)
- [x] T4 `tests/vh-adlc/loop/review-route.test.ts` - the table of changed configuration and hooks, and the sibling worktree that creates a branch and a tag and pushes; the changed cases fail because neither is compared (AC-04)
- [x] T5 `plugins/vh-adlc/scripts/loop/review-route.ts` - the `configuration` and `hooks` entries of the owning worktree; T4 passes, and each case fails again with its part taken out (AC-04)
- [x] T6 `docs/specs/shared-development-loop.md`, `docs/specs/macos-review-boundary.md` - the sentences and notes Design gives, word for word; `vh-adlc lint` and `review check` pass on both (AC-05)
- [x] T7 `plugins/vh-adlc/references/loop-settings.md`, `plugins/vh-adlc/references/review-protocol.md`, `docs/reference/agents-and-roles.md`, `docs/reference/compatibility.md`, `docs/user-guides/configuring-a-repository.md` - the source, the three defaults with their cost, the two operator actions, what the check covers and leaves out, and the caller's rules for `pending` and a changed route; `check.test.ts` passes (AC-02, AC-05)
- [x] T8 `tests/vh-adlc/loop/cli.test.ts` - with the model check set only on the default branch, a stub without a session stays pending, one with a session of the right model is `ready` and one of another model is `pending`; fails when `review` does not hand the setting to the run (AC-01)
- [x] T9 `tests/vh-adlc/loop/review-route.test.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - a key without a value and one with an empty value give different digests; the new case fails before the change (AC-04)
- [x] T10 `tests/vh-adlc/loop/cli.test.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/scripts/loop/reviewer-policy.ts` - `review` is pending for a target that is no commit, on a host route too (R-2 F-01), and both commands refuse an origin without a URL (R-2 F-03); the new cases fail before the change (AC-01, AC-02)
- [x] T11 `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/references/loop-settings.md` - what `status: error` means for the caller (R-2 F-02), and Git's URL rewriting as trusted local configuration (R-2 F-03); `check.test.ts` passes (AC-02, AC-05)
- [x] T12 `docs/specs/maintenance-reviewer-role.md` - the passages Design names take the default branch's settings, as a draft that waits for the owner's acceptance; `vh-adlc lint` passes (AC-05)
- [x] T13 `tests/vh-adlc/loop/cli.test.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - a command route whose program or argument names a file of the reviewed commit stays pending and starts nothing, with and without an origin (R-3 F-01); the new cases fail before the change (AC-01)
- [x] T14 `tests/vh-adlc/loop/review-route.test.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - configuration and hooks are compared before the worktree's files, a configuration Git can't read counts as changed (R-3 F-02), and `info/attributes` is compared (R-3 F-04); the new cases fail before the change (AC-04)
- [x] T15 `plugins/vh-adlc/scripts/loop/reviewer-policy.ts`, `plugins/vh-adlc/scripts/loop/settings.ts` - one list says which roles are reviewer roles (R-3 F-05); `cli.test.ts` passes unchanged (AC-01)
- [x] T16 `plugins/vh-adlc/references/loop-settings.md`, `docs/user-guides/configuring-a-repository.md`, `docs/reference/compatibility.md` - the reviewer's program lives outside the repository, and what the check covers; `check.test.ts` passes (AC-05)
- [x] T17 `docs/specs/reviewer-settings-source.md`, `docs/specs/shared-development-loop.md` - the revised Design text and the corrected sentence on the per-user file (R-3 F-03), each in a commit of its own that waits for the owner's acceptance (AC-05)
- [x] T18 `tests/vh-adlc/loop/cli.test.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - a route is refused when an argument contains the path of a committed file as text, instead of a comparison word by word, and the reason covers instruction text (R-4 F-01, F-02); the new cases fail before the change, and this repository's own routes are accepted (AC-01)
- [x] T19 `plugins/vh-adlc/references/loop-settings.md`, `docs/user-guides/configuring-a-repository.md` - whose duty it is to keep the reviewer's program outside the repository, and that the check proves nothing; `check.test.ts` passes (AC-05)
- [x] T20 `docs/specs/reviewer-settings-source.md` - Design, AC-01 and the owner summary say the same, in a commit of its own that waits for the owner's acceptance (AC-01)
- [x] T21 `tests/vh-adlc/loop/cli.test.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - only an argument that is one absolute path is left to the lookup, and that lookup also finds a file without its extension (R-5 F-01); the new cases fail before the change (AC-01)
- [x] T22 `plugins/vh-adlc/scripts/loop/review-route.ts` - `info/attributes` is read without another Git call; `git-process-count.test.ts` passes (AC-04)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-23 | R-1 | spec | `5ba25e44ae63fa71561dc4224e04517007610fa1` | gpt-6.2-sol | procedural | Advisory pass through Copilot: 11 should-fix, all handled in the revision |
| 2027-01-02 | R-1 | spec | `272d30264694d4de213e05ca77f3e58e54217a7e` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-2 | implementation | `2381f52acc24454f6cfe1284f1ecd10d09c1e7b0` | gpt-6.2-sol | procedural | AC-02 and AC-03 met, AC-01 untested, AC-04 and AC-05 not met; 3 should-fix |
| 2027-01-02 | R-3 | implementation | `f36c24066f79f2d2b6c3fcbce6f9bd47634bcec3` | claude-opus-5-6 | procedural | AC-02 and AC-03 met, AC-01, AC-04 and AC-05 not met; 3 should-fix, 2 nits |
| 2027-01-02 | R-4 | implementation | `83db939d0aecfc19eb57a97b14138b7ae8f61343` | claude-opus-5-6 | procedural | AC-02 to AC-05 met, AC-01 not met; 1 should-fix, 2 nits. F-03 is left for the next revision of the shared loop |
| 2027-01-02 | R-1 | spec | `bc420f02731bca0c21bda5b09a0103dd7ccb0dd7` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-5 | implementation | `441a2d93d448aaa37a7d392ce59bcfd0052a5556` | claude-opus-5-6 | procedural | AC-02 to AC-05 met, AC-01 not met; 1 should-fix |
| 2027-01-02 | R-6 | implementation | `890a8533fece3e1770e18bf0a853853ca8a8beac` | claude-opus-5-6 | procedural | all five criteria met; 1 nit for the next revision of the reference |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Which tip and Unreachable origin; AC-01, AC-02; Test Plan
EVIDENCE: `freshness.ts:38-63` prefers cached `refs/remotes/origin/HEAD` to the server's HEAD and accepts any valid branch named by `--default-branch`. In the probe, origin advertised `next` but `fetchTip` successfully fetched `main`, the old default. A build reusing the helper unchanged can pass the drafted proof, which makes the tracking branch's commit stale but does not make the cached default branch name stale.
PROPOSAL: Specify how the live default branch name is verified and who may supply a branch when origin cannot name one. Test a default-branch rename with the old branch still present, missing and detached HEADs, and an explicit flag naming a non-default branch.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Which tip and Unreachable origin; AC-01, AC-02; Test Plan
EVIDENCE: `fetchTip` can fetch the correct commit and still reject it because it computes a merge base with checkout `HEAD`. The divergent shallow probe fetched `origin/main`, then returned no merge base; unshallowing fixed it. Unrelated history produces the same reason but cannot be fixed by deepening. The first shallow probe succeeded, so a shallow checkout alone does not determine the result. A held tracking-ref lock separately caused a failed fetch, and retry worked only after release.
PROPOSAL: Distinguish fetching the policy from any ancestry check the chosen Q1 option requires. State the outcome for unrelated history and whether lock contention gets an automatic retry or a retryable pending result; exercise those paths separately from an unreachable origin.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Scope; Design, What decides the reviewer and Accepted documents; AC-01, AC-02; Test Plan
EVIDENCE: `settings.ts:325-339` resolves `route --operation resume --continues review` and `--continues "spec review"` to reviewer roles. A build that switches sources on the literal operation names leaves resume on the working-tree source and passes the direct-call proof. Maintenance is currently a host dispatch (`lifecycle.md:188-192`), but its planned role adds both a route lookup and a preflight model comparison (`maintenance-reviewer-role.md:109,135-141`). Triage and audit independently use host or owner-selected models, and docs-drift binds its own selected native reviewer (`triage.md:33-35`, audit `SKILL.md:32-36`, `docs-drift-review.md:3-25`).
PROPOSAL: Define the current scope in terms of resolved loop roles, including resume. Make the maintenance revision apply the same source to route, preflight and launch, and explicitly distinguish the separate triage, audit and docs-drift policies from this change.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, What decides the reviewer and Unreachable origin; AC-01, AC-02; Test Plan
EVIDENCE: The host path is dispatched from `route`, while the command path calls `review` and resolves the route again (`review-protocol.md:5-12`, `cli.ts:224-228`). If the default branch switches a command reviewer to host between calls, `review` can return `host`, an outcome the command-route procedure does not handle. The host skills also direct callers to `context`, which can supply the tip's reading list or local files instead of the reviewed commit's (`procedure.ts:16-39`, review `SKILL.md:25-30`). A stub CLI leaving no file proves neither that the host dispatcher stops on `pending` nor that it gives the host reviewer the right instructions.
PROPOSAL: Define how dispatch handles a changed route between calls and how host reviewers get the exact target's instruction files, procedure and lenses. Test a route change between lookup and launch, host dispatch inputs, and neither host nor command dispatch on `pending`.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, No remote; AC-03; Test Plan
EVIDENCE: The design explicitly treats a repository with `upstream` but no `origin` like one with no remote; the probe confirmed the reused helper reports `no origin remote` in that case. The proof only constructs repositories with no remotes. A build that detects any remote and returns pending would pass it. The design also does not give the pending output shape when no local branch can be named, even though it promises a `reviewer_settings` field naming a branch.
PROPOSAL: Add an `upstream`-only fixture and define the pending field when there is no candidate. Use full local branch refs in the proof so a tag or remote-tracking ref cannot qualify as a local default branch.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, After the review; AC-04; Test Plan
EVIDENCE: The new checks are specified only for the owning worktree. The existing command runner has separate owning-worktree and private-clone snapshots (`review-route.ts:513-515,537,556-560`); host dispatch does not use either snapshot (`review-protocol.md:5-13`). A build that ignores all Git configuration and hook changes in the private clone and never checks host reviews can pass AC-04's owning-repository command fixtures, despite the unqualified criterion.
PROPOSAL: State exactly which routes and checkouts the guarantee covers. Prove each promised path independently, including an implementation clone if it is covered, or explicitly narrow the criterion and summary.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, After the review; AC-04; Test Plan
EVIDENCE: The existing digest hashes resolved local and worktree values (`review-route.ts:108-119`): the probe detected an included value change but not a comment-only change. The design does not say whether it promises file integrity or effective settings. The hook proof can also pass a build that detects changes to `core.hooksPath` as configuration but never looks in the configured hooks directory; all other hook mutations can use the default directory. The positive control does not push or use a linked worktree.
PROPOSAL: Define the digested configuration state and which effective hook paths count, including relative paths and linked worktrees. Change only a hook under an already-configured non-default path and require a `hooks` diagnostic; use a real concurrent push from a sibling worktree as the positive control.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, What decides the reviewer; AC-01; Test Plan
EVIDENCE: AC-01's fixtures can differ by reviewer, model **or** `review_scratch`, and only assert that the prompt holds a lens and an instruction file. A build that picks the right executable but uses the reviewed commit's attestation, scratch exclusions or project procedure can pass. In the current code, the route, attestation, scratch and prompt context are separate inputs (`cli.ts:224-242`, `procedure.ts:9-11`).
PROPOSAL: Give the sources independently distinguishable arguments, model checks, scratch directories, procedure, instruction files and lenses. Observe argument delivery, a model rejection, acceptance only for writes inside the selected scratch, and all three committed context inputs.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Accepted documents; AC-05; Test Plan
EVIDENCE: The old replacement anchors match the source, including the clause in `shared-development-loop.md:592`. But the prescribed edits leave that criterion literally saying the opposite of the new route rule, and adding the new Design sentences alone satisfies the accepted-document portion of AC-05. The new shared-loop paragraph also says the per-user override is the only local input despite the no-origin local-branch decision. The owner summary says the override changes only the executable, while Design and `loop-settings.md:312-334` preserve a host-fallback opt-in. The macOS replacement should distinguish genuinely older plugins without the boundary from all earlier plugins that still use commit-based settings.
PROPOSAL: Preserve historical verdicts verbatim and mark the superseded clause explicitly beside the criterion and its proof. Reconcile the replacement text and summary with the local branch and host-fallback rules, and have the manual check examine the full affected normative sections, not just the inserted sentences.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Open Questions, Q1
EVIDENCE: `.vh-adlc/**` is a contract-verified merge gate (`merge.ts:16,97-103`), so the stated owner-approval cost for both options is correct. A's first-use cost is accurate for an ordinary enrolled review before merge. B lists a merge-base comparison but not the cost of obtaining ancestry for the exact review target or what happens when it is unavailable. The available helper compares checkout `HEAD`, which can differ from `--commit X`; the shallow probe showed a successful policy fetch with no merge base.
PROPOSAL: State B's comparison inputs and its unavailable-ancestry cost. Clarify whether “each branch that carries one” means a change to the effective reviewer settings relative to its merge base, or any settings-file change.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design, Upgrade and rollback; AC-05; Test Plan
EVIDENCE: `AGENTS.md:22-28` requires a changelog entry and operator action for breaking changes in this 0.x product. The compatibility page is planned, but no criterion requires the changelog. “A review needs origin” is also broader than AC-03, which deliberately supports repositories without origin.
PROPOSAL: Require the release changelog to name the changed behavior and operator actions: merge reviewer settings before use, and restore access when a configured origin cannot be reached. Keep the no-origin fallback explicit in the compatibility note.

### R-2

CRITERION: AC-01 For any reviewed commit, the reviewer that `route` names and `review` runs, its arguments, its model check and the directories left out of the check after the review are those on the branch that origin names as its default at that moment, a resumed review included, whatever the commit, the working tree or a local record of origin says. A `--default-branch` that names another branch leaves the review pending. On a command route the instruction files, project procedure and lenses are the commit's.
VERDICT: untested
EVIDENCE: At TARGET, the route assertions for direct and resumed reviews passed before the command-launch cases stopped at the unavailable process boundary. An independent `route --operation resume --continues review` probe returned the default branch's command, arguments, model and explicit `codex-session` setting. But `cli.test.ts:402` sets attestation only on the reviewed commit, not on the default branch. A build that selects the correct route but drops the default branch's attestation when handing off to `runReviewRoute` can pass this proof. The separate runner tests supply attestation directly and do not cover that handoff.

CRITERION: AC-02 When a repository has an origin and its default branch can't be determined or fetched, both commands report the review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says what to do when the route changes between its two calls.
VERDICT: met
EVIDENCE: At TARGET, 13 targeted CLI tests passed: both commands returned pending with the expected reasons and no launch marker for the failure cases; the host controls passed after an explicit branch or lock release, and a command-to-host change returned `host` without launching. `review-protocol.md:11-12,56-57` forbids host dispatch on pending, requires one new lookup after `host`, and stops if the disagreement recurs. A separate local probe confirmed exit 3 for a held ref lock and for an origin with no usable URL in the fixture.

CRITERION: AC-03 Without a remote named `origin` the local default branch decides, and the output names that branch. When there is no single candidate, the review stays pending and the reason names the flag that settles it.
VERDICT: met
EVIDENCE: At TARGET, an independent scratch matrix exercised both `route` and `review`, with no remote and with only `upstream`. `main`, `master` and explicit `trunk` each selected the settled model rather than the feature model and named the branch in `reviewer_settings`. Both branches, neither branch and a tag-only flag each returned exit 3 with a reason naming `--default-branch` and no `reviewer_settings`. Host routes were sufficient to observe policy selection without starting a reviewer.

CRITERION: AC-04 When the owning repository's effective local Git configuration or a hook in effect differs after a command-route review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during the review does not leave it pending.
VERDICT: not met
EVIDENCE: At TARGET, an independent probe changed `core.ignoreStat` to `core.ignoreStat =` in a locally included file outside the owning worktree. `git config --type=bool --get core.ignoreStat` changed from `true` to `false`, but the production configuration digest was identical. `review-route.ts:108-111` hashes a valueless key and an explicitly empty value as the same bytes, so the before-and-after comparison at lines 588 and 620-623 cannot detect this change. The included-file test changes one nonempty value to another and misses the collision. The command-route hook and sibling-push cases could not run under this boundary.

CRITERION: AC-05 The accepted documents hold the sentences and notes this Design gives, and no other current statement in them contradicts this document. The references, the user guide, the compatibility page and the release notes state the source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
VERDICT: not met
EVIDENCE: At TARGET, the manual comparison found the prescribed shared-loop and macOS edits and both operator actions in the supplied release notes. But `docs/specs/maintenance-reviewer-role.md:135-140,159-161,178-180` still specifies reviewed-commit settings for launch, model comparison and AC-02's proof. The accepted Design requires those passages to use the default branch and calls for a separate acceptance. The required text is absent; the presence of the other edits does not satisfy this criterion.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Host outcome from `review`, `plugins/vh-adlc/scripts/loop/cli.ts:250-254`
EVIDENCE: In a scratch repository with a valid host policy, `review --kind implementation --commit 1111111111111111111111111111111111111111 --document docs/specs/example.md` returned exit 0 and `status: host` although the target did not exist. The host return now precedes any target validation.
PROPOSAL: Resolve the exact target before returning the host outcome, and regression-test an unknown target. Keep reviewer selection independent of the target's settings.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Error outcomes in `plugins/vh-adlc/references/review-protocol.md:5-15,40-57` and the spec and review skills
EVIDENCE: With invalid settings committed to a reachable default branch, both commands returned `status: error`, exit 2, and `invalid loop settings: schema_version must be 1`. I found no caller that treats this as a finished review; the storage rule requires `ready`. But the dispatch procedure covers pending and host outcomes without saying what to report or whether to fall back on error.
PROPOSAL: Document that `status: error` starts no fallback, stores nothing and produces a `review pending` handoff with the configuration error.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Origin transport validation, `plugins/vh-adlc/scripts/loop/reviewer-policy.ts:21-30,50-55`
EVIDENCE: Origin presence is checked by name, not by a usable URL. In the URL-less fixture Git diagnosed `'origin' does not appear to be a git repository`, rather than diagnosing a missing URL. A separate benign URL-alias probe confirmed that both discovery and fetch honor Git's `insteadOf` resolution. The procedure does not state that the effective transport configuration is trusted input to reviewer selection.
PROPOSAL: Reject a configured origin without a usable URL before discovery, and document that the effective URL and its Git rewrite rules are part of the policy trust boundary.

### R-3

CRITERION: AC-01 For any reviewed commit, the reviewer that `route` names and `review` runs, its arguments, its model check and the directories left out of the check after the review are those on the branch that origin names as its default at that moment, a resumed review included, whatever the commit, the working tree or a local record of origin says. A `--default-branch` that names another branch leaves the review pending. On a command route the instruction files, project procedure and lenses are the commit's.
VERDICT: not met
EVIDENCE: At TARGET I added a probe to a scratch copy of `tests/vh-adlc/loop/cli.test.ts`. The default branch held a command route with `argv: [./tools/r.sh, "{model}", "{prompt}"]` and its own `tools/r.sh`. The reviewed branch changed only `tools/r.sh`. `cli.ts review` ran the branch's script and returned `status: ready` with the record `FINDING: program of BRANCH`, for a spec and for an implementation review. `argv: [bash, tools/r.sh, ...]` gave the same result. The cause is `review-route.ts:602`, which starts the command in the export or clone of the reviewed commit, so a relative path names the commit's file. For such a route the reviewer that runs is the commit's and not the default branch's. The rest of the criterion holds: `cli.test.ts` passed 140 of 140, covering direct and resumed routes, a stale local record of origin's `HEAD`, a shallow clone, unrelated history, a contradicting flag, arguments, scratch directories and the commit's three context inputs. The gap R-2 named is closed: with the `model_attestation` handoff removed from `cli.ts`, the new test failed for both kinds. Limitation: the probe used a repository without an origin; the working directory and launch code are the same with one.

CRITERION: AC-02 When a repository has an origin and its default branch can't be determined or fetched, both commands report the review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says what to do when the route changes between its two calls.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/cli.test.ts` passed 140 of 140. For a host and a command route it covers an unreachable origin, an origin with no, an empty or a blank URL, a detached `HEAD`, a contradicting flag, an invalid flag, a missing branch and a held lock. Each gives exit 3, `pending`, the fitting reason and no started stub. The URL cases all failed with the URL check removed, the contradiction case failed with its check removed, and the lock case failed with the second fetch removed. I read `review-protocol.md:11-14` and `:58-59`: `pending` and `error` start no reviewer, and a `host` answer from `review` leads to one more `route` call and then to a pending review.

CRITERION: AC-03 Without a remote named `origin` the local default branch decides, and the output names that branch. When there is no single candidate, the review stays pending and the reason names the flag that settles it.
VERDICT: met
EVIDENCE: At TARGET the "with no remote" and "with only a remote named upstream" tables in `cli.test.ts` passed. They cover `main`, `master`, a branch the flag names, both branches, neither, a flag that names only a tag, and a flag that is an expression. In my own probe a repository without an origin returned the model on `main` with `reviewer_settings` naming `local branch main`, and `--default-branch ../tags/t1` stayed pending with a reason that names the flag.

CRITERION: AC-04 When the owning repository's effective local Git configuration or a hook in effect differs after a command-route review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during the review does not leave it pending.
VERDICT: not met
EVIDENCE: At TARGET I set `core.bare=true` in the owning repository while a stub reviewer ran through `cli.ts review`. The command returned exit 2 with `{"status":"error","reason":"git status failed: fatal: this operation must be run in a work tree"}`. It stored nothing, but it was not `pending` and did not name `configuration`. `runReviewRoute` also threw instead of returning `pending` for a changed `core.worktree` in a main worktree, a worktree-level `core.bare`, `core.ignorecase=maybe` and a syntax error in an included file. The cause is `review-route.ts:589`, where `snapshot` runs its Git commands before `repositoryControls` is compared, and nothing catches their failure. The rest holds: `review-route.test.ts` passed 162 of 162, which includes the key without a value that R-2 reported, every hook case, and a sibling worktree's branch, tag, push and `branch.*` setting. Removing the `configuration` entry, the `hooks` entry, the `branch.*` exception or the new "no value" mark each made the matching tests fail.

CRITERION: AC-05 The accepted documents hold the sentences and notes this Design gives, and no other current statement in them contradicts this document. The references, the user guide, the compatibility page and the release notes state the source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
VERDICT: not met
EVIDENCE: At TARGET `docs/specs/shared-development-loop.md:357-359`, in Design, still says that a per-user file "may override `argv[0]` and nothing else; the model, the arguments and the role mapping always come from the committed file." This document's Design says that `loop.local.yaml` keeps two powers, the executable's path and the opt-in to a host review without a process boundary. The new paragraph at lines 317-322 of the same file says so too. "The committed file" also leaves out that the default branch's file decides. The same sentence was corrected in `loop-settings.md` and the user guide, but not here. The rest holds. A whitespace-folded comparison found the quoted shared-loop paragraph once, the superseded note twice, the added clause once and the macOS text once. `maintenance-reviewer-role.md` now takes the route, the model comparison, AC-02 and its test row from the default branch, and I found no sentence there that gives the reviewed commit a say in who reviews. The references, user guide, compatibility page and release notes state the listed points. `vh-adlc lint` passed on all four specs. Limitation: I did not run `tests/vh-adlc/check.test.ts`, because the dispatch excluded other test files.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:588,602`; `plugins/vh-adlc/references/loop-settings.md`, Roles; AC-01
EVIDENCE: A default-branch route of `[./tools/r.sh, ...]` or `[bash, tools/r.sh, ...]` ran the reviewed branch's version of the script, and its reply came back `ready`. A branch can therefore write its own passing review in any repository that keeps its reviewer wrapper in the tree. The references do not warn about this. Routes that name a program on PATH or by absolute path, such as the documented Codex example, are not affected.
PROPOSAL: Refuse a relative `argv[0]` that contains a slash, and refuse or take from the default branch any other argument that names a repository file. At the least, document that the reviewer's program must live outside the reviewed tree, and test both forms.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:589,621`; AC-04
EVIDENCE: A configuration change that makes Git refuse the worktree, such as `core.bare=true`, ends the review with `status: error` and a Git message, and does not name `configuration`. The reviewer's reply is lost from the output as well.
PROPOSAL: Compare `configuration` and `hooks` before the worktree snapshot, and return `pending` naming the changed entry, or `configuration` when it can no longer be read. Add `core.bare` and a broken included file to the table of cases.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/shared-development-loop.md:357-359`; AC-05
EVIDENCE: The sentence allows a per-user override of `argv[0]` "and nothing else" and names "the committed file" as the source. Lines 317-322 of the same Design allow a second override and name the default branch.
PROPOSAL: Say that the per-user file may replace `argv[0]` and opt in to a host review where no process boundary exists, and that the model, arguments and role mapping come from the default branch. Add this sentence to the edits this document's Design lists.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:115-117,237-240`; `loop-settings.md`, What the check after a review covers
EVIDENCE: I wrote `* merge=ours` to the owning repository's `.git/info/attributes` while a stub reviewer ran, and the review was `ready`. That file changes how Git merges, diffs and filters. `info/exclude` beside it is compared, and the table does not list `info/attributes` as left out.
PROPOSAL: Add `info/attributes` to the `configuration` digest, or name it under "Left out".

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: `docs/specs/maintenance-reviewer-role.md`, Design, Role and route; `plugins/vh-adlc/scripts/loop/reviewer-policy.ts:12-16`
EVIDENCE: The draft says that adding the role to `LOOP_ROLES` and `REVIEWER_ROLES` in `settings.ts` is enough. `reviewerRole` compares with the two present role names, so `route --operation "maintenance review"` would still read the working tree. The draft's planned AC-02 test starts only `review`, so it would not show this.
PROPOSAL: Let `reviewerRole` use `REVIEWER_ROLES`, or name `reviewer-policy.ts` in the draft's Design and add a `route` case to its AC-02 row.

### R-4

CRITERION: AC-01 For any reviewed commit, the reviewer that `route` names and `review` runs, its arguments, its model check and the directories left out of the check after the review are those on the branch that origin names as its default at that moment, a resumed review included, whatever the commit, the working tree or a local record of origin says. A `--default-branch` that names another branch leaves the review pending. On a command route the instruction files, project procedure and lenses are the commit's.
VERDICT: not met
EVIDENCE: At TARGET the forms R-3 reported are refused, but other `argv` forms still run the reviewed branch's program. In a scratch copy I gave the default branch a route to a script in the repository and let the reviewed branch rewrite that script. `cli.ts review --kind implementation` returned `status: ready` with the record `FINDING: BRANCH` for these forms, which neither the Design's rule nor its stated limits cover: `sh -c 'exec "tools/my r.sh"'`, `sh -c 'exec tools/@x/r.sh'`, `env "BASH_ENV=tools/my r.sh" bash -c :`, `make -s -ftools/Mk all`, `node tools/review` (which loads `review.js`), `python3 -m tools.review`, `env -C tools ./r.sh` and `env PATH=tools:/usr/bin:/bin r.sh`. The first three break the Design's own rule, because a word in an argument does name a file the commit holds; `WORD_BREAKS` at `review-route.ts:378` cuts that name at the space or the `@`. The forms with `$PWD`, `$(pwd)`, a glob, a backslash, split quotes or `cd` also ran the branch's script, but the Design states that limit, so I do not count them. The rest holds: `cli.test.ts` passed 160 of 160, including both new tables with and without an origin, and a route refused for its program started nothing. This repository's own routes and the documented Codex routes are accepted.

CRITERION: AC-02 When a repository has an origin and its default branch can't be determined or fetched, both commands report the review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says what to do when the route changes between its two calls.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/cli.test.ts` passed 160 of 160. Its failure table covers, for a host and a command route, an unreachable origin, an origin with no, an empty or a blank URL, a detached `HEAD`, a contradicting or invalid flag, a missing branch and a held lock; each is `pending` with exit 3 and no started stub. I read `review-protocol.md:11-14` and `:58-59` at TARGET: `pending` and `error` start no reviewer, and a `host` answer from `review` leads to one more `route` call and then to a pending review. The commits since R-3 change only how `reviewer-policy.ts` recognises a reviewer role. I did not repeat the removal of these older fixes that I made for R-3.

CRITERION: AC-03 Without a remote named `origin` the local default branch decides, and the output names that branch. When there is no single candidate, the review stays pending and the reason names the flag that settles it.
VERDICT: met
EVIDENCE: At TARGET the "with no remote" and "with only a remote named upstream" tables in `cli.test.ts` passed in the same run. They cover `main`, `master`, a branch the flag names, both branches, neither, a flag that names only a tag, and a flag that is an expression. The pending cases name `--default-branch` and have no `reviewer_settings` field.

CRITERION: AC-04 When the owning repository's effective local Git configuration or a hook in effect differs after a command-route review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during the review does not leave it pending.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/review-route.test.ts` passed 168 of 168. That includes the cases that failed in R-3: `core.bare` and `core.worktree` in the main worktree, `core.bare` for one worktree, a value Git refuses, and an included file that breaks the configuration. It also includes `info/attributes`, every hook case and the sibling worktree's branch, tag, push and `branch.*` setting. In my own probes during a running review, a removed configuration file, an unreadable one, and `core.bare` together with a new file each gave `pending` naming `configuration`. A removed hooks directory gave `hooks`, and a changed value together with a new hook gave both. With the comparison moved after the worktree snapshot, the catch for unreadable configuration removed, or `info/attributes` left out, the matching new cases failed. Limitation: on macOS a process outside the write profile makes the changes.

CRITERION: AC-05 The accepted documents hold the sentences and notes this Design gives, and no other current statement in them contradicts this document. The references, the user guide, the compatibility page and the release notes state the source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
VERDICT: met
EVIDENCE: At TARGET a whitespace-folded comparison found each quoted passage in its accepted document: the shared-loop paragraph once, the corrected sentence on the per-user file once, the superseded note twice, the added clause once and the macOS text once. The sentence R-3 reported is gone. I read the passages in the Design, Acceptance Criteria and Test Plan sections of the three other specs that concern the route, its source or the override, and found none that contradicts this document; F-03 names one loose sentence. `loop-settings.md`, the user guide, the compatibility page and the release notes state the source, the defaults with their cost and the operator actions, which now include the third breaking change, and what the check covers and leaves out. `vh-adlc lint` passed on all four specs. Limitation: I did not run `tests/vh-adlc/check.test.ts`, because the dispatch excluded other test files.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:378,384-401`; Design, Where the reviewer's program is; `plugins/vh-adlc/references/loop-settings.md:56-62`; AC-01
EVIDENCE: The check splits each argument into words and asks whether a word is a committed file. That misses a name with a space or `@` inside a shell command, a value attached to an option (`-ftools/Mk`), a module or extensionless name (`node tools/review`, `python3 -m tools.review`), and a changed directory or `PATH` (`env -C tools`, `env PATH=tools:...`). Each ran the branch's program in an implementation review. Two more forms are missed and not documented. `env r.sh` and `sh -c 'exec r.sh'` ran the branch's script when the user's `PATH` held the checkout's `tools` directory. An absolute path to a file in a submodule of the checkout is accepted too, which I saw only by calling the function directly. The reference names two limits, so a reader may take every other form as covered.
PROPOSAL: Turn the search around: refuse when any argument contains the path of a committed file, compared as text and with its extension optional for a path that has a slash. That covers spaces, `@`, attached options, extensionless names and most `$PWD` forms without a word list. Then state the limit in general terms, in the Design and the reference: the check catches common forms and proves nothing, so the program and everything it loads must lie outside the repository.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:399,629`; `loop-settings.md:56-59`
EVIDENCE: A route to a program outside the repository with the argument `Read AGENTS.md first.` was refused, with a reason that says the reviewer's program must live outside the repository and that the route names `AGENTS.md`. This repository's own routes pass instruction text in `developer_instructions`, so one added sentence that names a repository file would stop every review, and the reason would point to the wrong cause.
PROPOSAL: Say in the reference and the reason that instruction text in `argv` may not name a repository file either.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: `docs/specs/shared-development-loop.md:297-298`
EVIDENCE: The Design there still says "`argv` is any command with placeholders, so Copilot, Codex or another CLI needs only settings." A command from the repository is now refused. The sentence explains that the route is not tied to one CLI, so I do not read it as a contradiction that fails AC-05.
PROPOSAL: Add "whose program lies outside the repository" when that document is next revised.

### R-5

CRITERION: AC-01 For any reviewed commit, the route that `route` names and `review` uses, its arguments, its model check and the directories left out of the check after the review are those on the branch that origin names as its default at that moment, a resumed review included, whatever the commit, the working tree or a local record of origin says. A `--default-branch` that names another branch leaves the review pending. So does a route that plainly names a repository file, as Design describes, and it starts nothing. On a command route the instruction files, project procedure and lenses are the commit's.
VERDICT: not met
EVIDENCE: At TARGET one form that Design names is not refused. Design says `review` stays pending "when an argument contains the path of such a file as text". In a scratch copy I added rows to the existing table in `tests/vh-adlc/loop/cli.test.ts`, whose feature branch rewrites `tools/r.sh`. The route `sh -c '/bin/bash tools/r.sh "$1"' sh {prompt}` ran the branch's script and returned exit 0 and `ready`, for both kinds of review, with and without an origin. The same command written as `exec /bin/bash tools/r.sh "$1"` was refused. The cause is `review-route.ts:383`, which skips every argument that starts with a slash, as F-01 describes. The rest of the criterion holds. `cli.test.ts` passed 169 of 169, covering direct and resumed routes, a stale local record of origin's `HEAD`, a shallow clone, unrelated history, a contradicting flag, arguments, model check, scratch directories and the commit's three context inputs. With `review` reading the reviewed commit, `route` reading the working tree, or the flag check removed, the matching tests failed. I found no way for the reviewed branch to change the route itself, the merge of main included. This repository's own routes and the three documented Codex examples are accepted.

CRITERION: AC-02 When a repository has an origin and its default branch can't be determined or fetched, both commands report the review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says what to do when the route changes between its two calls.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/cli.test.ts` passed 169 of 169. For a host and a command route its failure table covers an unreachable origin, an origin with no, an empty or a blank URL, a detached `HEAD`, a contradicting or invalid flag, a missing branch and a held lock. Each is `pending` with exit 3, the fitting reason and no started stub. With the second fetch removed, the test for a released lock failed for both routes. I read `review-protocol.md:11-14` and `:58-59`: `pending` and `error` start no reviewer, on the host either, and a `host` answer from `review` leads to one more `route` call and then to a pending review.

CRITERION: AC-03 Without a remote named `origin` the local default branch decides, and the output names that branch. When there is no single candidate, the review stays pending and the reason names the flag that settles it.
VERDICT: met
EVIDENCE: At TARGET the "with no remote" and "with only a remote named upstream" tables in `cli.test.ts` passed in the same run. They cover `main`, `master`, a branch the flag names, both branches, neither, a flag that names only a tag, and a flag that is an expression. The deciding branch is named in `reviewer_settings`; the pending cases name `--default-branch` and have no such field. With the exact `refs/heads/` lookup replaced by `rev-parse`, the tag and expression cases failed in both tables.

CRITERION: AC-04 When the owning repository's effective local Git configuration or a hook in effect differs after a command-route review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during the review does not leave it pending.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/review-route.test.ts` passed 168 of 168. That includes changed, included and unreadable configuration, `core.bare`, `core.worktree`, `info/attributes`, `info/exclude`, every hook case under the default and a relative hooks directory, and the sibling worktree's branch, tag, push and `branch.*` setting. With the comparison of the two entries switched off, all 21 change cases failed. I read the changes to `review-route.ts` since R-4; they touch only the check of the route's `argv`. Limitation: on macOS a process outside the write profile makes the changes, and I did not run the tests on Linux.

CRITERION: AC-05 The accepted documents hold the sentences and notes this Design gives, and no other current statement in them contradicts this document. The references, the user guide, the compatibility page and the release notes state the source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
VERDICT: met
EVIDENCE: At TARGET a whitespace-folded comparison found each quoted passage in its accepted document: the shared-loop paragraph once, the sentence on the per-user file once, the superseded note twice, the added clause once and the macOS text once. I read the changed passages and searched the Design, Acceptance Criteria and Test Plan sections of the three other specs for the route, its source and the override, and found no current contradiction. `maintenance-reviewer-role.md` takes the route, the model comparison, AC-02 and its test row from the default branch. I compared the Owner summary, Design, AC-01, `loop-settings.md`, the user guide, the compatibility page and the release notes. They agree on the source, the defaults with their cost, the operator actions and the check after a review. None promises more than the branch's inability to change the route, and the Owner summary, Design, `loop-settings.md`, the user guide and the release notes say that the check on `argv` proves nothing. They describe the intended refusal, which F-01 shows the code does not fully give; I count that under AC-01. `vh-adlc lint` passed on all four specs, and the normative sections equal those accepted at `bc420f02`. Limitations: I did not run `tests/vh-adlc/check.test.ts`, because the dispatch excluded other test files. I did not run `review check`, because it needs the returned records file.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:383`; Design, Where the reviewer's program is; `plugins/vh-adlc/references/loop-settings.md:60-62`; AC-01
EVIDENCE: `mentionedFile` drops every argument for which `isAbsolute` is true. The comment says this is for a program elsewhere whose path ends the same, but a whole shell command that opens with an absolute interpreter also starts with a slash. Three forms ran the reviewed branch's script and came back `ready` with exit 0, for both kinds and with and without an origin: `sh -c '/bin/bash tools/r.sh "$1"' sh {prompt}`, `env -S "/bin/bash tools/r.sh" {prompt}`, and the absolute path of the checkout's script without its extension, appended by the shell. Calling the function directly also accepted `/usr/bin/node tools/review.js` as a shell command and the instruction text `/review and read AGENTS.md first`. Design and the reference say that an argument containing the path as text is refused and that the extension may be missing, and neither states an exception for a leading slash. Writing an interpreter by its absolute path is ordinary in a route, so this is not an exotic form. No test row covers it.
PROPOSAL: Exempt an argument only when it is one absolute path, not a command line, for example when it starts with a slash and holds no whitespace; with that one change in the scratch copy all 29 existing route tests still passed. For an absolute path inside a checkout, also compare without the extension. Add a row for each form.

### R-6

CRITERION: AC-01 For any reviewed commit, the route that `route` names and `review` uses, its arguments, its model check and the directories left out of the check after the review are those on the branch that origin names as its default at that moment, a resumed review included, whatever the commit, the working tree or a local record of origin says. A `--default-branch` that names another branch leaves the review pending. So does a route that plainly names a repository file, as Design describes, and it starts nothing. On a command route the instruction files, project procedure and lenses are the commit's.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/cli.test.ts` passed 179 of 179. In a scratch copy I ran my own rows for the R-5 F-01 forms, for both kinds, with and without an origin: `sh -c '/bin/bash tools/r.sh "$1"'`, `env -S "/bin/bash tools/r.sh"`, the checkout's absolute path without its extension, `/usr/bin/node tools/r` inside a shell command, and the instruction text `/review and read AGENTS.md first`. Each was `pending` with exit 3, named the file and started nothing. With 626ce25f taken out, 10 of the 39 route cases failed; with only its exemption rule or only its lookup without an extension taken out, 6 and 4 failed. This repository's two routes and the three documented Codex examples are accepted, and a program elsewhere whose path ends the same still runs. `reviewer-policy.ts`, `cli.ts`, `settings.ts` and `freshness.ts` are unchanged since R-5, so its finding that the reviewed branch can't change the route still holds. Limitation: F-01 names one unusual form that is still accepted; I do not count it as plainly naming a file.

CRITERION: AC-02 When a repository has an origin and its default branch can't be determined or fetched, both commands report the review as pending with the reason and start no reviewer. The review procedure starts no host reviewer either, and says what to do when the route changes between its two calls.
VERDICT: met
EVIDENCE: At TARGET the failure table in `cli.test.ts` passed in the same run of 179 tests, for a host and a command route. The code and text it rests on (`reviewer-policy.ts`, `freshness.ts`, `cli.ts` and `review-protocol.md`) are unchanged since R-5, where I read the procedure and saw the tests fail with the second fetch removed. I did not repeat that removal.

CRITERION: AC-03 Without a remote named `origin` the local default branch decides, and the output names that branch. When there is no single candidate, the review stays pending and the reason names the flag that settles it.
VERDICT: met
EVIDENCE: At TARGET the "with no remote" and "with only a remote named upstream" tables in `cli.test.ts` passed in the same run. `reviewer-policy.ts` and `cli.ts` are unchanged since R-5, where the tag and expression cases failed with the exact `refs/heads/` lookup removed. I did not repeat that removal.

CRITERION: AC-04 When the owning repository's effective local Git configuration or a hook in effect differs after a command-route review, the review stays pending, stores nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during the review does not leave it pending.
VERDICT: met
EVIDENCE: At TARGET `bun test tests/vh-adlc/loop/review-route.test.ts` passed 168 of 168. In my own probe the configuration digest changed when `info/attributes` was added and when it was edited, and returned to its first value when the file was removed, both in a main checkout and in a linked worktree. The file was at the path that `git rev-parse --git-path info/attributes` gave there. `tests/vh-adlc/docs-drift/git-process-count.test.ts` passed 35 of 35. With 2395dc86 taken out, its count test failed with 5 `rev-parse` calls instead of 4. With the attributes file left out of the digest, the attributes case in `review-route.test.ts` failed. The comparison of configuration and hooks is otherwise unchanged since R-5. Limitation: on macOS a process outside the write profile makes the changes, and I did not run the tests on Linux.

CRITERION: AC-05 The accepted documents hold the sentences and notes this Design gives, and no other current statement in them contradicts this document. The references, the user guide, the compatibility page and the release notes state the source, the three defaults with their cost, the operator actions, and what the check covers and leaves out.
VERDICT: met
EVIDENCE: At TARGET the three other accepted specs, `loop-settings.md`, `review-protocol.md`, `agents-and-roles.md`, `compatibility.md` and `configuring-a-repository.md` are unchanged since R-5, where I compared them with the Design. The Scope, Design, Acceptance Criteria, Test Plan and `covers` of this document equal those accepted at `bc420f02`. I read the updated release notes: they still state the source, the defaults with their cost, the three operator actions, what the check covers and leaves out, and that the check on `argv` proves nothing. The added part on public guides does not contradict them. `vh-adlc lint` passed on all four specs. Limitation: I did not run `tests/vh-adlc/check.test.ts`, because the dispatch limits the test files.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:384`; Design, Where the reviewer's program is; `plugins/vh-adlc/references/loop-settings.md:60-62`
EVIDENCE: An argument that starts with a slash and holds no whitespace is taken for one absolute path and is not searched. So `sh -c '/bin/bash<tools/r.sh' sh {prompt}` started the reviewed branch's script in a spec review. With any space in the command, as in `/bin/bash</dev/null tools/r.sh "$1"`, it was refused. A command without a single space is unusual and can't hand the script its prompt as an argument, so I do not expect it in a real route. Design and the reference state the rule for every argument; only the Test Plan and the code comment show the exception for an absolute path elsewhere.
PROPOSAL: No change is needed before the merge. When the reference is next revised, say that an argument that is one absolute path outside the repository is not searched for file names.
