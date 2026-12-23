---
status: draft
status_description: "Written on 2026-12-23. Waits for the owner's answer to Q1, one advisory spec review and acceptance."
issue: null
goal: "The default branch decides who reviews a commit, and a review confirms that the repository's Git configuration and hooks did not change while it ran."
covers:
  - plugins/vh-adlc/scripts/loop/reviewer-policy.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/scripts/loop/freshness.ts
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

`.vh-adlc/loop.yaml` names the reviewer of a feature: this host, or a CLI such as Codex. After this change the version on
the default branch decides that for every commit. The loop fetches that branch right before it chooses the reviewer. A
change to the reviewer takes effect when it is merged, for all branches at once, older ones included.

What the reviewer checks still comes from the reviewed commit: its instruction files, project procedure and lenses. Each
user can still set the path of the reviewer's program on their own machine, and nothing else.

Three defaults cost something:

- When origin can't be reached, the review stays pending, for host reviewers too. So there are no reviews offline in a
  repository that has an origin. Using the last fetched version instead would let an outdated choice stand unnoticed.
- A repository without an origin remote uses its local default branch, and the output says so. Whoever can commit to that
  local branch can change the reviewer.
- A reviewer that exists only on an unmerged branch is never used. Merge the settings first.

A review already ends with a check that the reviewer left your working tree alone. That check now covers the repository's
local Git configuration and its hooks as well. A difference leaves the review pending and names what changed. The check
reports a change; it does not prevent or undo one. Other branches, tags, stashes and your user-wide Git configuration
stay outside it, because other sessions change them during a review.

Two complete specs say that the reviewer comes from the reviewed commit. The Design below gives their new sentences word
for word, and the one line that changes in the maintenance reviewer spec. Accepting this document accepts those edits.

One question is open: who reviews a commit that changes the reviewer settings. An earlier
implementation, with option B, exists on a local branch and its tests pass on Linux. It has had no review.

### Background

- Contract-verified merge reads its policy from the default branch (`plugins/vh-adlc/scripts/loop/merge.ts:87`). `review`
  reads all settings at the reviewed commit (`plugins/vh-adlc/scripts/loop/cli.ts:224`), and `route` reads the working
  tree (`cli.ts:142`).
- `fetchTip` fetches origin's default branch without moving any other ref, and gives a reason when it can't
  (`plugins/vh-adlc/scripts/loop/freshness.ts:38`).
- The check before and after a review compares the worktree's files, index, `HEAD` and branch
  (`plugins/vh-adlc/scripts/loop/review-route.ts:537`, `:556`). A digest of the local Git configuration already exists there
  (`:109`) and serves submodules.
- **Simplest alternative without machinery.** A written rule that an operator compares the settings with the default branch
  before each review. It costs a manual step every time, and nothing shows when it was skipped.

## Scope

In scope:

- The source of the reviewer roles and `review_scratch`, for `route` and `review`, with every reviewer role the settings
  know.
- The two additions to the check after a review.
- The changed sentences in accepted documents, the references and the user documentation.

Out of scope, by name:

- The `author` and `implementer` roles. They always run on the host and keep their present source.
- Keeping a reviewer from writing outside its clone on Linux. The reviewer's own sandbox does that, as
  `loop-settings.md` describes for Codex.

Not handled:

- A repository without an origin remote trusts its local default branch, because nothing else there is more settled.
- Lenses, instruction files and the project procedure can change in the commit under review. They are part of what the
  reviewer reads and judges.
- Changes that another process makes to the compared Git configuration or hooks during a review leave it pending too. The
  check can't tell who made them.

## Design

**What decides the reviewer.** `route`, for a reviewer's operation, and `review` read these from `.vh-adlc/loop.yaml` at the
tip of the default branch: every reviewer role with its route, model, `argv` and `model_attestation`, and
`review_scratch`. When the default branch has no settings file, the reviewers run on the host, as in any repository without
one. The lenses, instruction files and project procedure come from the reviewed commit. The working tree decides nothing.
`loop.local.yaml` keeps its two powers: the path of the executable, and the opt-in to a host review where no process
boundary exists.

**Which tip.** The commands fetch origin's default branch with `fetchTip` each time. `--default-branch <branch>` names it,
otherwise origin's own `HEAD` does. The fetched tip counts, whatever commit is checked out.

**Unreachable origin.** When the remote exists and its default branch can't be fetched or resolved, `route` prints the role
with `status: pending` and the reason, and `review` returns `pending` with the same reason. No reviewer starts, on a command
route or on the host, and nothing is stored. The remedy is to restore the connection, or to pass `--default-branch` when
the reason says that the branch could not be resolved. `fetchTip` also gives a reason when another fetch holds the lock on
the ref, which a second attempt settles, and in a shallow clone without a common ancestor, which needs its history first.

**No remote.** Without an `origin` remote the local default branch decides: the one `--default-branch` names, otherwise
`main` or `master` when exactly one of them exists. When neither gives one branch, the review stays pending and the reason
asks for `--default-branch`. The output of both commands then has a `reviewer_settings` field that names the local branch
and says that the repository has no origin remote. A repository whose remote has another name counts as one without
`origin`.

**After the review.** The comparison of the owning worktree before and after gains two entries, on both platforms and for
both kinds of review:

| Compared | Left out |
| --- | --- |
| The local and worktree Git configuration, with the files it includes | `branch.*` keys, which another session's push or new branch writes; the user's and the system's configuration |
| Names, modes and contents in the repository's hooks directory, and in the one `core.hooksPath` names | Files a hook calls elsewhere |

As before, the worktree's files, index, `HEAD` and branch are compared, and other branches, tags, stashes and worktrees are
not. A difference leaves the review pending, stores nothing and names the entry, `configuration` or `hooks`. The values are
compared as digests, so no configuration value reaches the output.

**Accepted documents.** In `docs/specs/shared-development-loop.md`, Design, the paragraph that starts "The review policy comes
from the reviewed commit" becomes:

> The default branch decides who reviews (owner decision on 2026-12-23, `reviewer-settings-source.md`): the reviewer
> role's route and `review_scratch` are read from `.vh-adlc/loop.yaml` at the freshly fetched tip of the default branch.
> The instruction files and the lenses are read as committed at the dispatched commit, and the per-user override file is
> the only local input. An uncommitted edit to `loop.yaml` therefore cannot change which policy a review recorded against
> that commit applied.

In the same Design, "in the owning worktree it records the same except that, of its refs, only `HEAD`, `HEAD`'s symbolic
target and that branch's ref count, since other sessions move the rest" gains at its end: ", and it also records the
repository's local Git configuration without `branch.*` and its hooks".

In `docs/specs/macos-review-boundary.md`, Design, the text from "Rolling back for future commits means" to the end of that
paragraph becomes:

> Rolling back means deleting `.vh-adlc/loop.yaml` on the default branch, which returns both roles to the host for every
> commit, because the route reads the reviewer roles from the default branch (`reviewer-settings-source.md`). An older
> plugin still reads them from the reviewed commit, and stays pending on macOS when it can't start that reviewer. A local
> override can change only the executable, so the recovery there is to update the plugin.

AC-02 of `shared-development-loop.md` and its test row keep their text, because stored verdicts quote the criterion word
for word. Its clause "the route, instruction files and lenses come from `loop.yaml` at the reviewed commit" no longer holds
for the route; this document replaces it there, and the new Design paragraph links here.

`docs/specs/maintenance-reviewer-role.md` is planned and not built, so it is revised and accepted again. AC-02 starts: "The
`maintenance_reviewer` entry on the default branch decides the route of a maintenance review, whatever the reviewed commit
or the working tree holds." Its test row commits one stub CLI on the default branch and another at the reviewed commit. In
Design, Procedure, "That one call reads the settings committed there, so an uncommitted edit cannot change the reviewer"
becomes "That one call reads the reviewer from the default branch, so neither the commit nor an uncommitted edit can change
it", and "the settings at that commit" becomes "the settings on the default branch" where it speaks of the command route.

**Upgrade and rollback.** No settings field or stored format changes. The compatibility page gives the plugin version and
the two changes an adopter can notice: a reviewer that exists only on a branch is no longer used, and a review needs
origin. Going back to an older plugin restores the former source; nothing has to be converted.

## Acceptance Criteria

- [ ] AC-01: For any reviewed commit, the reviewer that `route` names and `review` runs, its arguments, its model check and
      the directories left out of the check after the review are those of the freshly fetched default branch, whatever the
      commit or the working tree holds. The instruction files, project procedure and lenses are the commit's.
- [ ] AC-02: When a repository has an origin remote and its default branch can't be fetched or resolved, both commands
      report the review as pending with the reason and start no reviewer, on the host too.
- [ ] AC-03: Without an origin remote the local default branch decides, and the output names that branch. When there is no
      single candidate, the review stays pending and the reason names the flag that settles it.
- [ ] AC-04: When the repository's local Git configuration or its hooks differ after a review, the review stays pending, stores
      nothing and names which of the two changed. Another session's new branch, push, tag or `branch.*` setting during
      the review does not leave it pending.
- [ ] AC-05: The accepted documents hold the sentences this Design gives. The references, the user guide and the
      compatibility page state the source, the three defaults with their cost, and what the check covers and leaves out.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/cli.test.ts` with a bare origin and one stub CLI per version of the settings. The commit, the working tree and a stale remote-tracking branch each name another reviewer, model or `review_scratch` than origin's default branch; `route` and `review` use origin's every time. The same with a command route only on the default branch, and only at the commit, where the host reviews. The prompt holds the commit's lens and instruction file |
| AC-02 | `tests/vh-adlc/loop/cli.test.ts`: origin points to a path that does not exist, once with a command route and once without settings. Both commands return `pending` with the fetch error, exit with 3, and the stub CLI leaves no file |
| AC-03 | `tests/vh-adlc/loop/cli.test.ts` without a remote: `main` only, `master` only, and another name with `--default-branch` each decide and are named in `reviewer_settings`; `main` beside `master`, neither, and a named branch that does not exist are `pending` |
| AC-04 | `tests/vh-adlc/loop/review-route.test.ts` with stub reviewers that change, in the owning repository, a configuration value, an included file, `core.hooksPath`, a hook's content, a hook's mode, and add a hook: each is `pending`, names the entry and prints no configured value. A stub that creates a branch and a tag and sets a `branch.*` key is `ready`. On macOS the write profile already refuses these writes, so there a process outside it makes them |
| AC-05 | Manual procedure: the implementation reviewer compares the quoted sentences of this Design with the accepted documents, and reads `loop-settings.md`, `review-protocol.md`, `agents-and-roles.md`, `compatibility.md` and `configuring-a-repository.md` for each statement the criterion lists and for a sentence that contradicts it. `bun test tests/vh-adlc/check.test.ts` passes |

## Tasks

None yet. They follow acceptance.

## Open Questions

### Q1: Who reviews a commit that changes the reviewer settings themselves?

**Recommendation:** A. The reviewer that decides is settled before the change, so it is as independent as for any commit.

| Option | You get | It costs |
| --- | --- | --- |
| **A. The default branch's reviewer** | One rule for every commit, and settings changes are reviewed like the rest | The new reviewer settings run for the first time after the merge |
| **B. Nobody until you name one** | You look at every change of reviewer before it is reviewed | Each such change, and each branch that carries one, waits for you, and the loop needs a comparison with the merge base |

**Why this is yours:** it decides how much a change of reviewer needs you personally. In both options the merge still needs
you when a repository uses contract-verified merge, because the settings file is a gate path.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
