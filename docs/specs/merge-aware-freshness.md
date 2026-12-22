---
status: draft
status_description: "Being written; not yet reviewed."
issue: https://github.com/michielvha/vh-adlc/issues/145
goal: "Changes a feature branch only took in by merging the default branch never make its implementation review stale, and every change made on the feature's side still does."
covers:
  - internal/fresh/
  - cmd/vh-adlc/fresh_inherited_test.go
  - cmd/vh-adlc/testdata/golden/fresh.json
  - docs/concepts/reviews-and-acceptance.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
---

# Plan: Merge-aware implementation review freshness

`vh-adlc fresh` stops counting a covered path against an implementation review when its content is exactly what
Git's own clean merge of the default branch produces. Every other difference still counts.

## Context

### Owner summary

An implementation review goes stale when any file the feature covers differs from the reviewed commit. Merging
main into the feature branch brings in other features' changes to shared files, so a finished feature needs
another independent review for work it did not do. From the third review on, that also waits for your approval.
This happened to Stackweaver's check-mode fix on 2026-12-22, while a client was waiting for it.

After this change, `fresh` works out what Git would produce by merging main into the reviewed commit. A covered
file that matches that result exactly is main's change and no longer makes the review stale. Everything else
counts as before: a commit on the feature branch, an edit slipped into a merge commit, a conflict resolved by
hand, and work merged from a branch that is not on main. `fresh` lists the files it left out, so nothing is
hidden.

There is no setting. The rule applies in every repository that uses the binary.

The trade-off: when main and the feature both changed the same file and Git merges them without a conflict, no
new review runs. Two such changes can still break each other, and the checks ship runs on the final commit are
what catches that.

The effect has limits. Replayed over 51 past review pairs in Stackweaver, the rule would have avoided one review
completely and shortened the list of changed files in 22 others. The second incident you reported, the client
catalogue (#1218), stays stale under this rule, because its branch had three changes of its own after the
review.

Not included: spec review freshness, guidance on what to list in `covers`, and what a repeated review looks at.
A Git older than 2.38 keeps today's behavior.

Nothing is implemented yet. A prototype gave the expected answer on both incidents; the Test Plan lists the
planned checks. Acceptance authorizes implementation on a feature branch. Opening the pull request follows the
ship request already given; merging needs separate approval, and the release follows the merge.

### Background

**Harm.** A feature with a clean review pays for another review with no change of its own, on work about to
ship, and waits for the owner from the third review on
(`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:98`). It does not heal: each later merge of the default branch
can cause it again. Merging is the only way to bring that branch in, because a reviewed commit may not be
rebased (`plugins/vh-adlc/references/authority.md:137`).

**Simplest alternative without machinery.** Keep shared files out of `covers`, as
[#145](https://github.com/michielvha/vh-adlc/issues/145) proposes. That would have avoided the check-mode
review. It goes against the standard, which defines `covers` as every path whose change can affect the feature,
and it cannot help with shared source files. This design adds one Git merge and one comparison to the function
that already decides freshness, with no setting, so it beats that alternative.

Current state:

- `state` diffs the reviewed commit against `HEAD` for an implementation review and counts every changed covered
  path except a version-only change (`internal/fresh/fresh.go:150`, `:197`, `:205`).
- `defaultBranch` already resolves the ref the comparison needs: `origin/HEAD`, or the local default branch when
  there is no remote (`internal/fresh/fresh.go:105`).
- The binary supports Git 2.35 (`internal/gitcmd/gitcmd.go:20`). `CheckMinVersion` checks a higher floor for one
  operation (`internal/gitcmd/gitcmd.go:112`).
- The pinned conventions leave staleness to `vh-adlc fresh` (`conventions/feature-documents.md`, Conditions), so
  they need no change.

The [analysis](../internal/analysis/merge-inherited-review-staleness.md) holds both incidents, the replay and
the rejected options.

## Scope

In scope:

- Leaving inherited changes out of the covered changes of an implementation review, and so out of
  `impl_review_fresh` in `gate` and `next`.
- An `inherited` list in each review's state in the `fresh` output.
- The public documentation of freshness and of the Git version it needs.

Out of scope, by name:

- Spec review freshness, which measures what the default branch changed on purpose.
- Guidance on shared files in `covers`, the rest of #145.
- The scope of a repeated implementation review.
- A setting to turn the rule off.

Not handled: a covered path the default branch renamed after the feature edited it counts whenever Git reports a
conflict for it, because a conflict always counts.

Not handled: a change pushed directly to the default branch and then merged counts as inherited, because the
default branch's own controls decide what lands there.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Inherited change | A covered path whose mode and content at `HEAD` equal the clean merge of the reviewed commit and the default-branch commit the feature branch contains |

### The rule

For an implementation review with reviewed commit R, let D be the default branch's commit and M the merge base of
`HEAD` and D. The changed covered paths are found as today. A version-only change is left out first, as today.
For the remaining paths:

1. If R is reachable from D, or M is reachable from R, every path counts. In the first case the default branch may
   hold the feature's own later commits. In the second the branch took nothing in.
2. Otherwise compute the merge of R and M with `git merge-tree --write-tree`.
3. A path is inherited when that merge reports no conflict for it and the merged tree and `HEAD` do not differ in
   it. It is left out of the stale reasons and listed in `inherited`.
4. Every other path counts as `covered-changed`.

The rule compares content, so the shape of the history does not matter. An edit made while committing a merge
makes the path differ from the clean merge. So does content from a branch that is not on D. The conflict list is
read as well as the tree, because for some conflicts the tree holds one side's version unchanged.

A file both sides changed is inherited when Git merges it cleanly. The analysis explains why the opposite choice
would bring the problem back for shared files.

### Running the merge

`fresh` stays read-only:

- Git writes the merge's objects to a temporary directory, set with `GIT_OBJECT_DIRECTORY`, with the repository's
  own object directory as an alternate. The directory is removed before the command returns. A reviewer may run
  `fresh` where the Git directory is write-protected.
- `git merge-tree` runs merge drivers configured on the host. A driver is an arbitrary command, and its result
  would depend on the machine. `fresh` replaces every configured `merge.<name>.driver` with `false` for this one
  call, so a path that needs one is reported as a conflict and counts.

The new code lives in `internal/fresh`, in its own file, and uses the existing `gitcmd.Git` with extra
environment entries.

### When the merge is not available

Every path counts, as today, when Git is older than 2.38, when `HEAD` and D have no merge base or more than one,
when the temporary directory cannot be created, or when `git merge-tree` exits with anything but 0 or 1. The answer stays `answered`; a stale
verdict is the safe one, and the finding for each path already says what to look at.

If the local copy of D is behind what the branch merged, the newer changes count. The operations fetch D before
they call `fresh` (`docs/reference/cli.md`).

### Output

`State` gains `inherited`, the sorted paths left out, always present and `[]` when empty. It is always empty for a
spec review. No finding code, setting or exit code changes.

### Concurrency, release and rollback

`state` resolves every commit once before comparing, so a concurrent fetch cannot mix two versions of D. There is
no stored state: each run computes its answer from Git, so upgrading or rolling back the binary only changes the
next answer. The change ships in the `vh-adlc` binary by the normal release and lock workflows after merge.

## Acceptance Criteria

- [ ] AC-01: After a feature branch merges the default branch without conflicts and without other changes, its implementation review stays current even though the merge changed covered paths, including a covered path both sides had changed, and `vh-adlc fresh` lists those paths under `inherited`.
- [ ] AC-02: A covered path changed on the feature's side after the review makes the implementation review stale when the change is a commit after the merge, an edit made inside the merge commit, a conflict resolved by hand, including to one side's version, or content merged from a branch that is not on the default branch.
- [ ] AC-03: When the reviewed commit is already on the default branch, every later change to a covered path makes the implementation review stale.
- [ ] AC-04: With a Git older than 2.38, several merge bases, or a merge Git cannot complete, `vh-adlc fresh` still answers and every changed covered path counts.
- [ ] AC-05: `vh-adlc fresh` answers correctly when the repository's object directory is read-only, leaves no new object or temporary directory behind, and never runs a merge driver configured on the host.
- [ ] AC-06: Spec review freshness and version-only changes give the same answer as before, and every review state in the output has an `inherited` list.
- [ ] AC-07: On the two reported Stackweaver merges, the check-mode review is current with `changes.json` listed as inherited, and the client catalogue review is stale for exactly the three paths its branch changed.
- [ ] AC-08: The public documentation says which merged changes leave a review current, which still make it stale, what `inherited` lists, and that this needs Git 2.38, using "inherited" as the glossary defines it.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `TestInheritedChanges` in `internal/fresh`: a clean merge changing one covered file only on main and one on both sides, each listed in `inherited`, review current; `TestFreshInherited` in `cmd/vh-adlc` runs the built command on the same history and checks its JSON, and that `gate complete` does not name `impl_review_fresh` |
| AC-02 | `TestFeatureSideChanges` in `internal/fresh`: one case each for a later commit, an edit inside the merge commit, a conflict resolved to new text, a conflict resolved to one side, and a merged sibling branch; each case expects `covered-changed` for that path and still lists the untouched merged path as inherited |
| AC-03 | `TestReviewedCommitOnDefaultBranch` in `internal/fresh`: the reviewed commit is pushed to the default branch, a covered path changes there, and the review is stale |
| AC-04 | `TestMergeUnavailable` in `internal/fresh`: a `git` wrapper on `PATH` reporting 2.37, a wrapper whose `merge-tree` exits 128, and a criss-cross history; each answers and counts the path |
| AC-05 | `TestMergeLeavesNoTrace` in `internal/fresh`: with the object directory read-only and `TMPDIR` set to an empty directory, the clean merge is still inherited, the list of object files is unchanged and `TMPDIR` is empty; a configured driver that would create a marker file creates none, and its path counts |
| AC-06 | The existing `internal/fresh` tests pass unchanged; the golden `fresh.json` shows `inherited` as `[]` in both states |
| AC-07 | Manual procedure: in a scratch clone of Stackweaver, check out `b899879ec` and then `5e80eb861`, set the origin default-branch ref to `7f0ff10b5` and then `bfd2c182d`, run the built binary's `fresh` on each feature document, and compare with the two tables in the analysis |
| AC-08 | Read `docs/concepts/reviews-and-acceptance.md`, `docs/reference/cli.md` and `docs/get-started/installation.md` against the Design and the glossary |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [git-merge-tree](https://git-scm.com/docs/git-merge-tree): what `--write-tree` returns, and its exit codes 0 and 1.
- [Git 2.38 release notes](https://github.com/git/git/blob/v2.38.0/Documentation/RelNotes/2.38.0.txt): the release that
  added this mode.
