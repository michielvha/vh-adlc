---
status: complete
status_description: "Implementation review R-4 met 7 of 8 criteria; AC-05 has a residual (#420). The pull request waits for its merge."
issue: https://github.com/michielvha/vh-adlc/issues/145
branch: fix/merge-aware-freshness
goal: "Changes a feature branch only took in by merging the default branch never make its implementation review stale, and whatever the feature's side adds to, removes from or decides in that merge still does."
covers:
  - internal/fresh/
  - cmd/vh-adlc/fresh_inherited_test.go
  - cmd/vh-adlc/testdata/golden/fresh.json
  - docs/concepts/reviews-and-acceptance.md
  - docs/concepts/statuses-and-gates.md
  - docs/concepts/feature-documents.md
  - docs/reference/compatibility.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
---

# Plan: Merge-aware implementation review freshness

`vh-adlc fresh` judges an implementation review against Git's own merge of the default branch into the reviewed
commit. A covered path that equals that merge no longer makes the review stale; any difference from it does.

## Context

### Owner summary

An implementation review goes stale when any file the feature covers differs from the reviewed commit. Merging
main into the feature branch brings in other features' changes to shared files, so a finished feature needs
another independent review for work it did not do. From the third review on, that also waits for your approval.
This happened to Stackweaver's check-mode fix on 2026-12-22, while a client was waiting for it.

After this change, `fresh` works out what Git would produce by merging main into the reviewed commit. A covered
file that matches that result exactly is main's change and no longer makes the review stale. Everything else
counts: a commit on the feature branch, an edit slipped into a merge commit, a conflict with main, and work merged
from a branch that is not on main. `fresh` lists the files it left out, so nothing is hidden.

In one case the rule is stricter than today. A merge that throws away main's change to a covered file now makes
the review stale. Today it goes unnoticed, because the file still looks as it did when it was reviewed.

There is no setting. The rule applies in every repository that uses the binary.

The trade-off: when main and the feature both changed the same file and Git merges them without a conflict, no
new review runs. Two such changes can still break each other, and the checks ship runs on the final commit are
what catches that.

The effect has limits. Replayed over 52 past review pairs in Stackweaver, the rule would have avoided one review
completely and shortened the list of changed files in 22 others. The second incident you reported, the client
catalogue (#1218), stays stale under this rule, because its branch had three changes of its own after the
review.

Not included: spec review freshness, guidance on what to list in `covers`, and what a repeated review looks at.
A Git older than 2.38 keeps today's behavior.

You accepted this scope on 2026-12-22. It is implemented, its Go tests pass, and the built binary gives the expected
answer on both incidents; the criteria below hold the evidence. The advisory spec review found three gaps and a nit,
all fixed before you accepted; the first version missed the thrown-away change above. Merging needs your separate
approval, and the release follows the merge.

One limit remains, which you accepted on 2026-12-22 ([#420](https://github.com/michielvha/vh-adlc/issues/420)). The
new comparison runs no command configured on the host, but the `git status` call `fresh` already made can still run a
clean filter, as in 0.70.0.

The built rule is stricter than Design step 4 in one case. When main deleted or moved a covered file, that file is
inherited only while the merge has no conflict and the feature changed no other file after its review, this document
aside. Git cannot always say where a moved file went, and guessing wrong would call an outdated review current. The
cost is an occasional review that turns out unnecessary.

One gap remains, which 0.70.0 does not have. If main moves a covered file and then puts a different file at its old
path, and the feature later edits the moved file outside `covers`, the review stays current. Closing it would mean
either guessing where content moved or counting every file main changed, which undoes this feature. The public page
names the case and says to add the new path to `covers`.

Asked about both, the stricter rule and this gap, you answered "merge-aware freshness: edges ok" on 2026-12-22.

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

Not handled: a covered path that ends up exactly as the clean merge leaves it is inherited however it got there,
for example when a later feature commit conflicts with the default branch and the resolution takes the default
branch's version. Nothing the feature added to that path is left to review (R-1 F-01).

Not handled: a change pushed directly to the default branch and then merged counts as inherited, because the
default branch's own controls decide what lands there.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Inherited change | A covered path whose mode and content at `HEAD` equal the clean merge of the reviewed commit and the default-branch commit the feature branch contains |

### The rule

For an implementation review with reviewed commit R, let D be the default branch's commit and M the merge base of
`HEAD` and D.

1. If R is reachable from D, or M is reachable from R, use today's comparison: every covered path that differs
   between R and `HEAD` counts. In the first case the default branch may hold the feature's own later commits. In
   the second the branch took nothing in.
2. Otherwise compute the merge of R and M with `git merge-tree --write-tree`.
3. A covered path counts when that merge reports a conflict for it, or when the merged tree and `HEAD` differ in
   it.
4. A covered path that differs between R and `HEAD` and does not count under step 3 is inherited. It is listed in
   `inherited`.

A version-only change between R and `HEAD` is left out first in both cases, as today. Every path that counts is
reported as `covered-changed`. When its content still equals R's, the message says that the branch did not take
the default branch's change to it.

The rule compares content, so the shape of the history does not matter. A feature commit before or after the
merge makes the path differ from the clean merge of R. So do an edit made while committing the merge, a dropped
default-branch change and content from a branch that is not on D. The conflict list is read as well as the tree,
because for some conflicts the tree holds one side's version unchanged.

A file both sides changed is inherited when Git merges it cleanly. The analysis explains why the opposite choice
would bring the problem back for shared files.

### Running the merge

`fresh` stays read-only:

- Git writes the merge's objects to a temporary directory, set with `GIT_OBJECT_DIRECTORY`, with the repository's
  own object directory as an alternate. The directory is removed before the command returns. A reviewer may run
  `fresh` where the Git directory is write-protected.
- `git merge-tree` runs merge drivers configured on the host. A driver is an arbitrary command, and its result
  would depend on the machine. `fresh` replaces every configured `merge.<name>.driver` with `false` for this one
  call, so a path that needs one is reported as a conflict and counts. It also sets `merge.renormalize=false`,
  because renormalizing runs the host's clean filters.

The new code lives in `internal/fresh`, in its own file, and uses the existing `gitcmd.Git` with extra
environment entries.

### When the merge is not available

Today's comparison applies when Git is older than 2.38, when `HEAD` and D have no merge base or more than one,
when the temporary directory cannot be created, or when `git merge-tree` exits with anything but 0 or 1. The
answer stays `answered`; a stale verdict is the safe one, and the finding for each path already says what to look
at.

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

- [x] AC-01: After a feature branch merges the default branch without conflicts and without other changes, its implementation review stays current even though the merge changed covered paths, including a covered path both sides had changed, and `vh-adlc fresh` lists those paths under `inherited`.
      Evidence: `go test -count=1 ./internal/fresh ./cmd/vh-adlc` at `787774eb` passes `TestInheritedChanges` (one and two clean merges, a path both sides changed, a deleted path) and `TestFreshInherited`; with the comparison switched off, both fail.
- [x] AC-02: After a merge of the default branch, a covered path makes the implementation review stale when its content at `HEAD` differs from the clean merge of the reviewed commit and the merged default-branch commit, or when that merge has a conflict in it. This holds for a feature commit before or after the merge, an edit made inside the merge commit, a dropped default-branch change, a conflict resolved to new text or to either side, and content merged from a branch that is not on the default branch.
      Evidence: `TestFeatureSideChanges` passes at `787774eb` for commits before and after the merge, an edit and a mode change inside it, a dropped main change, text conflicts resolved three ways, a binary conflict and a sibling branch. Ignoring the conflict list fails the binary case.
- [x] AC-03: When the reviewed commit is already on the default branch, every later change to a covered path makes the implementation review stale.
      Evidence: `TestReviewedCommitOnDefaultBranch` passes at `787774eb` and fails without the reachability guard.
- [x] AC-04: With a Git older than 2.38, several merge bases, or a merge Git cannot complete, `vh-adlc fresh` still answers and every changed covered path counts.
      Evidence: `TestMergeUnavailable` passes at `787774eb` for Git 2.37, a failing `merge-tree`, no temporary directory and two merge bases. The Git 2.37 case uses a wrapper that reports the version, not an old Git.
- [ ] AC-05: `vh-adlc fresh` answers correctly when the repository's object directory is read-only, leaves no new object or temporary directory behind, and never runs a merge driver or clean filter configured on the host.
      Residual: https://github.com/michielvha/vh-adlc/issues/420
- [x] AC-06: Spec review freshness and version-only changes give the same answer as before, and every review state in the output has an `inherited` list.
      Evidence: `go test -count=1 ./...` passes at `787774eb` with the earlier `internal/fresh` tests unchanged; the golden `fresh.json` failed until both states carried `inherited`.
- [x] AC-07: On the two reported Stackweaver merges, the check-mode review is current with `changes.json` listed as inherited, and the client catalogue review is stale for exactly the three paths its branch changed.
      Evidence: the binary built at `7ef63b8b`, run in a scratch clone of Stackweaver: at `b899879ec` with main at `7f0ff10b5`, R-4 is current with `scripts/changelog/data/changes.json` inherited; at `5e80eb861` with main at `bfd2c182d`, R-4 is stale for `base-operations.json`, `stamp.txt` and `client.go` alone, with the other four paths inherited. Stackweaver is private, so only its owner can repeat this.
- [x] AC-08: The public documentation says which merged changes leave a review current, which still make it stale, what `inherited` lists, and that this needs Git 2.38, using "inherited" as the glossary defines it.
      Evidence: read the six pages at `787774eb` against Design and the glossary, and searched the public docs for other statements about covered changes and Git versions; none contradicts the rule.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `TestInheritedChanges` in `internal/fresh`: a clean merge changing one covered file only on main and one on both sides, each listed in `inherited`, review current; `TestFreshInherited` in `cmd/vh-adlc` runs the built command on the same history and checks its JSON, and that `gate complete` does not name `impl_review_fresh` |
| AC-02 | `TestFeatureSideChanges` in `internal/fresh`: one case each for a feature commit between the review and the merge, a feature commit after the merge, an edit inside the merge commit, a merge commit that restores the reviewed version of a path main changed, a conflict resolved to new text, to the feature's side and to main's side, and a merged sibling branch. Each case expects `covered-changed` for that path and still lists the untouched merged path as inherited |
| AC-03 | `TestReviewedCommitOnDefaultBranch` in `internal/fresh`: the reviewed commit is pushed to the default branch, a covered path changes there, and the review is stale |
| AC-04 | `TestMergeUnavailable` in `internal/fresh`: a `git` wrapper on `PATH` reporting 2.37, a wrapper whose `merge-tree` exits 128, and a criss-cross history; each answers and counts the path |
| AC-05 | `TestMergeLeavesNoTrace` in `internal/fresh`: with the object directory read-only and `TMPDIR` set to an empty directory, the clean merge is still inherited, the list of object files is unchanged and `TMPDIR` is empty; a configured driver and, with `merge.renormalize=true`, a configured clean filter that would each create a marker file create none, and the driver's path counts |
| AC-06 | The existing `internal/fresh` tests pass unchanged; the golden `fresh.json` shows `inherited` as `[]` in both states |
| AC-07 | Manual procedure: in a scratch clone of Stackweaver, check out `b899879ec` and then `5e80eb861`, set the origin default-branch ref to `7f0ff10b5` and then `bfd2c182d`, run the built binary's `fresh` on each feature document, and compare with the two tables in the analysis |
| AC-08 | Read the six documentation pages in `covers` against the Design and the glossary, and search `docs/concepts`, `docs/reference`, `docs/get-started` and `docs/user-guides` for any other statement about covered changes or the required Git version |

## Tasks

- [x] T1 `internal/fresh/fresh.go`, `cmd/vh-adlc/testdata/golden/fresh.json` - every review state carries `inherited`, `[]` when empty; the golden `fresh` case passes after failing on the missing field, and the existing `internal/fresh` tests pass unchanged (AC-06)
      Evidence: `go test -count=1 ./cmd/vh-adlc -run Golden` failed on the missing field first; with it, `./cmd/vh-adlc` and `./internal/fresh` pass.
- [x] T2 `internal/fresh/inherited.go`, `internal/fresh/fresh.go`, `internal/fresh/inherited_test.go` - the clean-merge comparison with its guard for a reviewed commit already on the default branch; `TestInheritedChanges`, `TestFeatureSideChanges` and `TestReviewedCommitOnDefaultBranch` pass after the first two fail on today's comparison (AC-01, AC-02, AC-03)
      Evidence: `go test -count=1 ./internal/fresh -run 'TestInheritedChanges|TestFeatureSideChanges|TestReviewedCommitOnDefaultBranch'` failed on every inherited and dropped-change case before the comparison and passes with it, as does the whole package. `TestReviewedCommitOnDefaultBranch` fails without the reachability guard, and the binary conflict case fails when the conflict list is ignored.
- [x] T3 `internal/fresh/inherited.go`, `internal/fresh/inherited_test.go` - temporary object storage, no host commands and the fallback to today's comparison; `TestMergeLeavesNoTrace` and `TestMergeUnavailable` pass, each guard seen failing when it is removed (AC-04, AC-05)
      Evidence: `go test -count=1 ./internal/fresh -run 'TestMergeUnavailable|TestMergeLeavesNoTrace'` failed for an old Git, a missing temporary directory, read-only objects and the host commands before the change; the package passes with it. Removing the version check, the scratch cleanup, the scratch object directory, the driver override or the renormalize override each fails a case. The merge-tree failure and several-merge-bases cases already held after T2.
- [x] T4 `cmd/vh-adlc/fresh_inherited_test.go` - `TestFreshInherited` runs the built command's `fresh` and `gate complete` on a merged history and passes (AC-01)
      Evidence: `go test -count=1 ./cmd/vh-adlc -run TestFreshInherited` passes, and fails on both answers when the comparison is switched off.
- [x] T5 `docs/concepts/`, `docs/reference/`, `docs/get-started/installation.md` - the six pages in `covers` state the rule and Git 2.38, and a search of the public docs finds no contradicting statement (AC-08)
      Evidence: read the six pages against Design and the glossary; `grep` over `docs/concepts`, `docs/reference`, `docs/get-started` and `docs/user-guides` for covered changes, staleness and Git versions found no other statement the rule contradicts.
- [x] T6 `docs/specs/merge-aware-freshness.md` - the two Stackweaver merges replayed with the built binary, with the results recorded as evidence (AC-07)
      Evidence: see AC-07.
- [x] T7 `internal/fresh/inherited.go`, `internal/fresh/fresh.go`, `internal/fresh/inherited_test.go` - conflicts in renamed files, submodule changes hidden by configuration, replaced, grafted or shallow history and partial clones; each case fails before its fix (AC-02, AC-03, AC-04)
      Evidence: a diff review of the pull request at `ad0b9be5` raised these cases. The new tests failed on that code and pass at `f30dba0c`; removing any one of the fixes fails its test. Both Stackweaver replays give the same answer as before.
- [x] T8 `docs/concepts/reviews-and-acceptance.md` - the page states the conflict rule as Scope limits it, and names several merge bases, shallow and partial clones (AC-08)
      Evidence: read against Scope and Design at `f30dba0c`.
- [x] T9 `internal/fresh/inherited.go`, `internal/fresh/fresh.go`, `internal/fresh/inherited_test.go`, `docs/concepts/reviews-and-acceptance.md` - a covered path that is gone at `HEAD` counts next to any conflict, and otherwise unless the file at its new path is what the clean merge gives; all of `fresh` ignores replacement objects and grafts (AC-02, AC-03, AC-08)
      Evidence: the cases the follow-up diff review at `0b6da580` described, and an edit to a file main had moved out of `covers`, failed on that code and pass at `cf1a7a54`; removing any guard fails its test. Both Stackweaver replays give the same answer as before.
- [x] T10 `internal/fresh/inherited.go`, `internal/fresh/inherited_test.go`, `docs/concepts/reviews-and-acceptance.md` - a covered path that is gone at `HEAD` is inherited only when the merge is clean and the feature changed no other file after the review, the feature document aside; this replaces T9's rename pairing (AC-02, AC-08)
      Evidence: two cases from the diff review at `9bdb81eb` and one a fuzz run found failed on the earlier rules and pass at `df261d1a`; removing any guard fails its test. The fuzz test, not committed, built 1,800 random histories with tracked edits, moves, deletions and merges: 498 ended current, none of them wrongly. It does catch the defects in the code at `0b6da580`. Both Stackweaver replays give the same answer as before.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `a6516406` | claude-opus-5-6 | procedural | 3 should-fix, 1 nit. Run by the host reviewer: the configured Codex route failed because `gpt-6.2-sol` was not available to the account, and the owner's fallback holds while vh-adlc#378 is open |
| 2026-12-22 | R-1 | spec | `1c9e719a` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | implementation | `3a358e4e` | claude-opus-5-6 | procedural | 7 of 8 met. AC-05 not met: the `git status` call `fresh` already made can run a host clean filter, as in 0.70.0; the new merge step does not. 1 nit. Run by the host reviewer, as R-1 was |
| 2026-12-22 | R-3 | implementation | `0b6da580` | claude-opus-5-6 | procedural | Re-check of AC-02, AC-03, AC-04 and AC-08 since `ad0b9be5`: 7 of 8 met; AC-05 not met, as the accepted residual says. 2 nits. Run by the host reviewer. A separate diff review at the same commit found two cases this one did not, so T9 follows |
| 2026-12-22 | R-4 | implementation | `21ce70a9` | claude-opus-5-6 | procedural | 7 of 8 met; AC-05 not met, as its residual (#420) says. 1 nit. Third implementation review, run by the host reviewer because it has to run the tests |

### R-1

TARGET: a65164060857730a523e5cc063f00b5e6ef3d0b8

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-02; Test Plan AC-02 row; Design, The rule (step list, step 3, and the paragraph after it); Context, Owner summary; frontmatter goal
EVIDENCE: AC-02 says a conflict resolved by hand, "including to one side's version", and an edit made inside the merge commit make the review stale. A correct implementation of The rule does not do that in three cases, each reproduced in a scratch repository with Git 2.56.0. (1) A conflict in `f` resolved to the feature's side: `f` at `HEAD` equals `f` at R, so `git diff R HEAD` does not list it. Design says the changed paths "are found as today", so the conflict list is never consulted for `f` and nothing counts. (2) A clean merge where the merge commit restores the feature's old `g` and so drops main's change: `g` equals R, is not listed, and nothing counts. (3) R, then a feature commit to `f`, then a merge that conflicts in `f` and is resolved to main's side: the merge of R and M is clean for `f` and equals `HEAD`, so `f` is listed as inherited although a person resolved a conflict in it. The Test Plan case "a conflict resolved to one side" passes for main's side with the feature edit already in R, and fails a correct implementation for the feature's side.
PROPOSAL: Limit AC-02 to a covered path whose content at `HEAD` differs from both the reviewed commit and the clean merge, plus a conflict in the merge of R and M resolved to the default branch's version. Say in Design that a path ending at its reviewed content does not count, as today, and that a path ending at the clean merge's content is inherited however it got there, then name the side in the Test Plan case and align the Owner summary's "a conflict resolved by hand". If dropping main's change should count, Design needs a further step that also examines paths equal to R.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-02; Test Plan AC-02 row
EVIDENCE: The criterion lists "a commit after the merge" and the test lists "a later commit". Neither covers a feature commit made after the review and before the merge. That is what happened to `backend/internal/apiclient/client.go` in the second incident (`0fd27751a`, the first parent of merge `5e80eb861`). In a scratch repository, a wrong implementation that compares `HEAD` with the merge of the merge commit's own two parents reported nothing for such a commit, while the merge of R and M reported the path. That wrong implementation would hide unreviewed feature work, and only the one-time manual AC-07 procedure would notice.
PROPOSAL: Change AC-02 to "a commit on the feature branch before or after the merge" and add the before-the-merge case to `TestFeatureSideChanges`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: frontmatter covers; Scope (public documentation item); Acceptance Criteria AC-08; Test Plan AC-08 row
EVIDENCE: Two other public pages state the rule this feature changes, and neither is in `covers` or the AC-08 proof. `docs/concepts/statuses-and-gates.md:77-79` says an implementation review "also goes stale when a `covers` path changes after it, unless the change is a version bump", which becomes false. `docs/concepts/feature-documents.md:61-62` says "A covered change on the feature branch makes the implementation review stale", which a reader cannot apply to a merge. `docs/reference/compatibility.md:130` also says the other commands need Git 2.35, with no mention of the 2.38 this rule needs. AC-08 could be ticked while the gates page contradicts the binary.
PROPOSAL: Add `docs/concepts/statuses-and-gates.md`, `docs/concepts/feature-documents.md` and `docs/reference/compatibility.md` to `covers` and to the AC-08 proof.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Design, Running the merge
EVIDENCE: The section disables merge drivers because a driver is an arbitrary host command whose result depends on the machine. Drivers are not the only such command. With `merge.renormalize=true` and a configured `filter.<name>.clean`, `git merge-tree --write-tree` ran the filter command in a scratch repository (Git 2.56.0, marker file created). Few users set this, and the filter is their own configuration.
PROPOSAL: Pass `-c merge.renormalize=false` on the same call and say so in the bullet.

### R-2

TARGET: 3a358e4ee92e91afca9f479a2be4c3a2800c12be

CRITERION: AC-01 After a feature branch merges the default branch without conflicts and without other changes, its implementation review stays current even though the merge changed covered paths, including a covered path both sides had changed, and `vh-adlc fresh` lists those paths under `inherited`.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` and `go test -count=1 -v ./cmd/vh-adlc -run 'Fresh|Golden'` in a scratch clone at 3a358e4e with Git 2.56.0: `TestInheritedChanges` (one merge, two merges, a path main deleted; `src/both.go` was changed by both sides) and `TestFreshInherited` (built binary, `fresh` and `gate complete`) pass. With the comparison switched off in a scratch copy, all three `TestInheritedChanges` cases fail. An extra probe where main renamed the file both sides changed also left the review current, with the old and new paths inherited.

CRITERION: AC-02 After a merge of the default branch, a covered path makes the implementation review stale when its content at `HEAD` differs from the clean merge of the reviewed commit and the merged default-branch commit, or when that merge has a conflict in it. This holds for a feature commit before or after the merge, an edit made inside the merge commit, a dropped default-branch change, a conflict resolved to new text or to either side, and content merged from a branch that is not on the default branch.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 3a358e4e: all ten `TestFeatureSideChanges` cases pass, covering every case the criterion names plus a mode change and a binary conflict. Two mutations in a scratch copy were caught: ignoring the conflict list fails the binary conflict case, and merging from `HEAD^1` instead of the reviewed commit fails the case with a feature commit before the merge.

CRITERION: AC-03 When the reviewed commit is already on the default branch, every later change to a covered path makes the implementation review stale.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 3a358e4e: `TestReviewedCommitOnDefaultBranch` passes with both changed paths counted and none inherited. Removing the guard for a reviewed commit reachable from the default branch, in a scratch copy, makes it fail.

CRITERION: AC-04 With a Git older than 2.38, several merge bases, or a merge Git cannot complete, `vh-adlc fresh` still answers and every changed covered path counts.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 3a358e4e: the four `TestMergeUnavailable` cases pass (Git reporting 2.37.9, `merge-tree` exiting 128, no temporary directory, two merge bases). Lowering the version floor fails the old Git case, and reading only the first merge base fails the several-bases case. The old Git case is a wrapper around Git 2.56.0 that reports the version; no real Git older than 2.38 was run.

CRITERION: AC-05 `vh-adlc fresh` answers correctly when the repository's object directory is read-only, leaves no new object or temporary directory behind, and never runs a merge driver or clean filter configured on the host.
VERDICT: not met
EVIDENCE: The clean filter part is contradicted. In a scratch clone of Stackweaver at `b899879ec` with main at `7f0ff10b5`, I set `filter.mark.clean` to a command that creates a marker file, assigned that filter to `scripts/changelog/data/changes.json` in `.git/info/attributes`, and ran the binary built at 3a358e4e: `vh-adlc fresh docs/internal/plans/features/ansible/check-mode-on-agent-pool-projects.md`. The marker was created, both with the file untouched and after `touch`. A probe test calling `Compute` on the `diverged` fixture gave the same result. The likely cause is `git status --porcelain=v1` in `tree()` in `internal/fresh/fresh.go`, which runs clean filters itself. `TestMergeLeavesNoTrace` does not show this: its filter case calls `offCleanMerge` directly, and its comment says `git status`, "which Compute also runs, may use a clean filter on its own". The locked binary 0.70.0 also runs the filter in the same setup, so this is not a regression. The new merge step itself does not run it. The other parts hold: the read-only object directory case passes, the object file list was unchanged, the temporary directory was empty, and a configured merge driver did not run and its path counted. Removing the scratch object directory, the cleanup or the renormalize override each fails a case. Limitation: Linux only. The Design promises this protection only for the `merge-tree` call, so the criterion's wording is wider than the design.

CRITERION: AC-06 Spec review freshness and version-only changes give the same answer as before, and every review state in the output has an `inherited` list.
VERDICT: met
EVIDENCE: `go test -count=1 ./...` in a scratch clone at 3a358e4e exits 0 for every package. The feature's diff against origin/main leaves the earlier `internal/fresh` tests unchanged, and they pass, including the drift and version-only tests. `TestGolden/fresh` passes with `"inherited":[]` in both states. On both Stackweaver commits, the built binary and 0.70.0 listed the same `covered-drift` paths for the spec review.

CRITERION: AC-07 On the two reported Stackweaver merges, the check-mode review is current with `changes.json` listed as inherited, and the client catalogue review is stale for exactly the three paths its branch changed.
VERDICT: met
EVIDENCE: Binary built at 3a358e4e, run in a scratch `git clone --shared --no-checkout` of Stackweaver with `origin/main` and `origin/HEAD` set as the Test Plan says. At `b899879ec` with main at `7f0ff10b5`, R-4 (`7bf78ca77`) is current and `inherited` is `scripts/changelog/data/changes.json` alone. At `5e80eb861` with main at `bfd2c182d`, R-4 (`fd6a85846`) is stale, with `covered-changed` for `base-operations.json`, `stamp.txt` and `client.go` only and the other four paths inherited. Binary 0.70.0 reports one and seven `covered-changed` paths on the same commits, which matches the analysis. Limitation: Stackweaver is private.

CRITERION: AC-08 The public documentation says which merged changes leave a review current, which still make it stale, what `inherited` lists, and that this needs Git 2.38, using "inherited" as the glossary defines it.
VERDICT: met
EVIDENCE: Read the feature's changes to the six pages at 3a358e4e against the Design, the glossary and the behavior observed above. `docs/concepts/reviews-and-acceptance.md` states what stays current, the four causes that still make a review stale, what `inherited` lists and the 2.38 floor. `statuses-and-gates.md`, `feature-documents.md` and `cli.md` agree and link to it, and `compatibility.md` and `installation.md` state Git 2.38. A search of `docs/concepts`, `docs/reference`, `docs/get-started`, `docs/user-guides` and `README.md` for stale, covered paths, inherited and Git 2.35 or 2.38 found no statement that contradicts the inherited rule. One omission is recorded as F-01.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: docs/concepts/reviews-and-acceptance.md, Changes merged from the default branch
EVIDENCE: The closing paragraph lists when every covered change counts: the reviewed commit is on the default branch, Git is older than 2.38, or Git cannot compute the merge. It leaves out a branch and default branch with more than one merge base, where `offCleanMerge` in `internal/fresh/inherited.go` also falls back, although Git can compute that merge. Someone who merged part of the feature into main earlier would see an empty `inherited` list that the page does not explain.
PROPOSAL: Add "when the two branches have more than one merge base" to that sentence.

### R-3

TARGET: 0b6da5807f12936424dae40249b934403dbd1a8e

CRITERION: AC-01 After a feature branch merges the default branch without conflicts and without other changes, its implementation review stays current even though the merge changed covered paths, including a covered path both sides had changed, and `vh-adlc fresh` lists those paths under `inherited`.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` and `go test -count=1 -v ./cmd/vh-adlc -run 'Fresh|Golden/fresh'` in a scratch clone at 0b6da580 with Git 2.56.0: all five `TestInheritedChanges` cases pass (one merge, two merges, a path both sides changed that main renamed, a moved submodule, a deleted path), and so does `TestFreshInherited` with the built binary. With the comparison switched off in a scratch copy, all five cases fail. Extra probes with `diff.relative`, `merge.renames=false`, `diff.renames=false`, `merge.directoryRenames=true`, `diff.external` and `merge.conflictStyle=zdiff3` configured gave the same current answer.

CRITERION: AC-02 After a merge of the default branch, a covered path makes the implementation review stale when its content at `HEAD` differs from the clean merge of the reviewed commit and the merged default-branch commit, or when that merge has a conflict in it. This holds for a feature commit before or after the merge, an edit made inside the merge commit, a dropped default-branch change, a conflict resolved to new text or to either side, and content merged from a branch that is not on the default branch.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 0b6da580: all 13 `TestFeatureSideChanges` cases pass, covering every case the criterion names plus a mode change, a binary conflict, a conflict in a file main renamed out of `covers`, and two submodule changes hidden by `diff.ignoreSubmodules`. `TestLocalHistory/replaced_commit` passes. Mutations in a scratch copy were each caught: ignoring the conflict list fails the binary case, skipping the second merge without rename detection fails the renamed-file case, dropping `--ignore-submodules=none` from the merge comparison fails both submodule cases, and dropping `GIT_NO_REPLACE_OBJECTS` fails the replaced-commit case. Extra probes for a rename conflict between two covered paths, renamed by main and renamed by the feature, counted both the old and the new path.

CRITERION: AC-03 When the reviewed commit is already on the default branch, every later change to a covered path makes the implementation review stale.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 0b6da580: `TestReviewedCommitOnDefaultBranch` and `TestLocalHistory/grafted_commit` pass, with both changed paths counted and none inherited. In a scratch copy, removing the reachability guard fails both, and removing the `GIT_GRAFT_FILE` override fails the grafted case.

CRITERION: AC-04 With a Git older than 2.38, several merge bases, or a merge Git cannot complete, `vh-adlc fresh` still answers and every changed covered path counts.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/fresh` in a scratch clone at 0b6da580: the four `TestMergeUnavailable` cases, `TestLocalHistory/shallow_history` and `TestPartialCloneFetchesNothing` pass. In a scratch copy, removing the version check, using only the first merge base, removing the shallow check, removing `GIT_NO_LAZY_FETCH` or treating a partial clone as complete on Git 2.44 each fails its test. The partial clone test calls the comparison directly, so I also ran `Compute` in a real `--filter=blob:none` clone: it answered, counted both changed paths and inherited none. Limitation: the Git 2.37 and 2.44 cases use a wrapper around Git 2.56.0 that reports the version; no real older Git was run.

CRITERION: AC-05 `vh-adlc fresh` answers correctly when the repository's object directory is read-only, leaves no new object or temporary directory behind, and never runs a merge driver or clean filter configured on the host.
VERDICT: not met
EVIDENCE: The clean filter part is still contradicted, as the accepted residual https://github.com/michielvha/vh-adlc/issues/420 says. In a scratch clone of Stackweaver at `5e80eb861` I set `filter.mark.clean` to a command that creates a marker file, assigned it to a tracked file in `.git/info/attributes`, touched that file and ran the binary built at 0b6da580: `vh-adlc fresh` created the marker. The source is the `git status` call in `tree()` in `internal/fresh/fresh.go`, which this feature did not add. The other parts hold: the three `TestMergeLeavesNoTrace` cases pass (read-only objects, host merge driver, host clean filter during the merge step), and an extra probe through `Compute` left the object file list unchanged and the temporary directory empty. Limitation: Linux only.

CRITERION: AC-06 Spec review freshness and version-only changes give the same answer as before, and every review state in the output has an `inherited` list.
VERDICT: met
EVIDENCE: `go test -count=1 ./...` in a scratch clone at 0b6da580 passes for every package. The feature's diff against origin/main leaves the earlier `internal/fresh` tests unchanged, and the drift and version-only tests pass. `TestGolden/fresh` passes with `inherited` in both states. The new submodule option is added only for an implementation review, so the spec review's diff is unchanged. At `5e80eb861` the built binary and 0.70.0 both reported 64 `covered-drift` paths, and at `b899879ec` they listed the same `covered-drift` paths.

CRITERION: AC-07 On the two reported Stackweaver merges, the check-mode review is current with `changes.json` listed as inherited, and the client catalogue review is stale for exactly the three paths its branch changed.
VERDICT: met
EVIDENCE: Binary built at 0b6da580, run in a scratch `git clone --shared --no-checkout` of Stackweaver with `origin/main` and `origin/HEAD` set as the Test Plan says. At `b899879ec` with main at `7f0ff10b5`, R-4 (`7bf78ca77`) is current and `inherited` is `scripts/changelog/data/changes.json` alone. At `5e80eb861` with main at `bfd2c182d`, R-4 (`fd6a85846`) is stale, with `covered-changed` for `base-operations.json`, `stamp.txt` and `client.go` only and the other four paths inherited. Binary 0.70.0 reports one and seven `covered-changed` paths on the same commits. Limitation: Stackweaver is private.

CRITERION: AC-08 The public documentation says which merged changes leave a review current, which still make it stale, what `inherited` lists, and that this needs Git 2.38, using "inherited" as the glossary defines it.
VERDICT: met
EVIDENCE: Read the six pages at 0b6da580 against the Design, Scope, the glossary and the behavior observed above. `docs/concepts/reviews-and-acceptance.md` states what stays current, the four causes that still make a review stale, the final-content rule, what `inherited` lists, and when every change counts, now including several merge bases, shallow clones and partial clones. The conflict bullet now matches Design step 3. `statuses-and-gates.md`, `feature-documents.md` and `cli.md` agree with it, and `compatibility.md` and `installation.md` state Git 2.38. A search of `docs/concepts`, `docs/reference`, `docs/get-started`, `docs/user-guides` and `README.md` for stale, inherited and Git 2.35 or 2.38 found no statement that contradicts the rule. Two edge cases the page words inexactly are recorded as F-01 and F-02.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: docs/concepts/reviews-and-acceptance.md, Changes merged from the default branch, last sentence; internal/fresh/fresh.go, `state`
EVIDENCE: The page explains the partial clone case with "because `fresh` never fetches". In a `--filter=blob:none` clone, `fresh` does fetch. A probe that ran `Compute` there with a marker on `remote.origin.uploadpack` created the marker, and a Git trace showed `git show 9e401c3:docs/f.md`, which `state` runs to read the document at the reviewed commit, followed by a lazy `git fetch origin --filter=blob:none --stdin`. Only the new comparison sets `GIT_NO_LAZY_FETCH`. `TestPartialCloneFetchesNothing` does not show this, because it calls `offCleanMerge` directly. That call is not new in this feature, and the freshness answer in the probe was correct.
PROPOSAL: Say that the comparison does not fetch, instead of `fresh`. If the whole command should not fetch, set `GIT_NO_LAZY_FETCH=1` for every call and report the missing object.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: docs/concepts/reviews-and-acceptance.md, Changes merged from the default branch; docs/specs/merge-aware-freshness.md, Scope and Design, The rule; internal/fresh/inherited.go, `offCleanMerge`
EVIDENCE: When any path conflicts, `offCleanMerge` also merges without rename detection and counts what differs in either result. A covered file that both sides changed and main renamed then counts even when it merged cleanly and the only conflict was in an unrelated, uncovered file. In a probe with a conflict in `other.txt` and a clean rename of `src/both.go` to `src/renamed.go`, `src/both.go` was reported as `covered-changed`. The page says a covered file that equals Git's clean merge is inherited, and the Scope limit covers a renamed path only "whenever Git reports a conflict for it". The error is on the safe side: it can cost an extra review, never hide a change.
PROPOSAL: Add one sentence to the page saying that when the merge has any conflict, a file the default branch renamed after the feature changed it also counts.

### R-4

TARGET: 21ce70a9fbdb2cff10c9fcb61243189798a4e2e6

CRITERION: AC-01 After a feature branch merges the default branch without conflicts and without other changes, its implementation review stays current even though the merge changed covered paths, including a covered path both sides had changed, and `vh-adlc fresh` lists those paths under `inherited`.
VERDICT: met
EVIDENCE: `go test -count=1 ./internal/fresh -v` and `go test -count=1 ./cmd/vh-adlc -run 'TestFreshInherited|Golden' -v`, run in a scratch clone at 21ce70a9, pass, including all seven `TestInheritedChanges` cases and the built-command test. With the comparison switched off, all seven cases fail. Removing the exception for the feature document fails the four cases where main renamed or deleted a file. I also ran an uncommitted probe over 160 random histories: in the 70 where HEAD equalled the clean merge apart from the document, the review was current and every changed covered path was in `inherited`. The stricter rule for deleted and moved files does not make this criterion unmet. It applies only when the merge has a conflict or another file differs from the clean merge, and the criterion excludes both. Limitation: Git 2.56.0 on Linux only.

CRITERION: AC-02 After a merge of the default branch, a covered path makes the implementation review stale when its content at `HEAD` differs from the clean merge of the reviewed commit and the merged default-branch commit, or when that merge has a conflict in it. This holds for a feature commit before or after the merge, an edit made inside the merge commit, a dropped default-branch change, a conflict resolved to new text or to either side, and content merged from a branch that is not on the default branch.
VERDICT: met
EVIDENCE: All `TestFeatureSideChanges` cases pass at 21ce70a9 and cover every situation the criterion names. Six separate mutations each fail at least one case: ignoring the conflict list, ignoring the tree difference, dropping the rule for removed files on a clean merge, dropping it on a conflict, dropping the second merge without rename detection, and switching the comparison off. In the 160 random histories (44 with a conflict or an edit inside the merge), I computed the expected paths separately with `git merge-tree` and `git ls-tree`. No covered path that differed or conflicted was missed. Neither disclosed difference makes this criterion unmet. The rule for deleted and moved files only counts more paths. In the gap where main moves a covered file and puts another at its old path, a probe confirmed that a later edit to the moved file leaves the review current. The edited file is then outside `covers`, and the covered path still equals the clean merge, so the criterion's text holds.

CRITERION: AC-03 When the reviewed commit is already on the default branch, every later change to a covered path makes the implementation review stale.
VERDICT: met
EVIDENCE: `TestReviewedCommitOnDefaultBranch` passes at 21ce70a9. With the reachability guard removed, it fails with both paths reported as inherited and the review current. The grafted-commit case in `TestLocalHistory` also passes, so a local graft does not hide that the reviewed commit is on main.

CRITERION: AC-04 With a Git older than 2.38, several merge bases, or a merge Git cannot complete, `vh-adlc fresh` still answers and every changed covered path counts.
VERDICT: met
EVIDENCE: `TestMergeUnavailable` passes at 21ce70a9 for Git 2.37, a `merge-tree` that exits 128, a missing temporary directory and two merge bases. Removing the version check or the several-bases guard fails its case. Ignoring the exit code alone fails nothing, because the empty output is rejected by the next check, so the answer stays correct. The shallow-history and partial-clone tests also pass. Limitation: the old Git is a wrapper that reports 2.37.9 around Git 2.56.0, not a real old Git.

CRITERION: AC-05 `vh-adlc fresh` answers correctly when the repository's object directory is read-only, leaves no new object or temporary directory behind, and never runs a merge driver or clean filter configured on the host.
VERDICT: not met
EVIDENCE: I built the binary at 21ce70a9 and ran `fresh` in a scratch clone with a configured `filter.mark.clean`, an attribute applying it to `*.go`, and one Go file touched. The filter's marker file was created, so the command ran a clean filter configured on the host. This is the residual the owner accepted, https://github.com/michielvha/vh-adlc/issues/420, which is open and describes the `git status` call. The other parts hold: `TestMergeLeavesNoTrace` passes for read-only objects, no leftover objects or scratch directory, and no merge driver or clean filter run by the comparison itself.

CRITERION: AC-06 Spec review freshness and version-only changes give the same answer as before, and every review state in the output has an `inherited` list.
VERDICT: met
EVIDENCE: `go test -count=1 ./...` passes for every package at 21ce70a9. `git diff` from the merge base with origin/main shows no change to `internal/fresh/fresh_test.go` or `internal/fresh/version_test.go`. The golden `fresh` case passes with `inherited` as `[]` in both states. In both Stackweaver replays the spec findings were the same from this build and from 0.70.0.

CRITERION: AC-07 On the two reported Stackweaver merges, the check-mode review is current with `changes.json` listed as inherited, and the client catalogue review is stale for exactly the three paths its branch changed.
VERDICT: met
EVIDENCE: I ran the binary built at 21ce70a9 in a scratch shared clone of Stackweaver, with origin/main set as the Test Plan says. At `b899879ec` with main at `7f0ff10b5`, R-4 is current and `inherited` is `scripts/changelog/data/changes.json` alone. At `5e80eb861` with main at `bfd2c182d`, R-4 is stale for exactly `backend/cmd/openapi-gen/testdata/base-operations.json`, `backend/internal/api/v2/openapi/stamp.txt` and `backend/internal/apiclient/client.go`, and the other four paths are inherited. Binary 0.70.0 on the same commits counts one and seven paths, matching the analysis. Limitation: the repository is private.

CRITERION: AC-08 The public documentation says which merged changes leave a review current, which still make it stale, what `inherited` lists, and that this needs Git 2.38, using "inherited" as the glossary defines it.
VERDICT: met
EVIDENCE: I read the Freshness section of `docs/concepts/reviews-and-acceptance.md` and the feature's changes to the other five pages at 21ce70a9, and compared them with the glossary and the code. The main page defines an inherited change as the glossary does. It lists what still counts, including the stricter rule for deleted or moved files and the any-conflict rule, and names the moved-and-replaced gap with its remedy. `cli.md` says what `inherited` lists, and three pages name Git 2.38. A search of `docs/concepts`, `docs/reference`, `docs/get-started`, `docs/user-guides` and the README for covered changes, staleness and Git versions found no contradicting statement.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Design, The rule, steps 3 and 4; Glossary
EVIDENCE: Step 4 says a covered path that differs between the reviewed commit and `HEAD` "and does not count under step 3 is inherited". `offCleanMerge` in `internal/fresh/inherited.go` also counts a covered path that is gone at `HEAD` when the merge has any conflict or when any file other than the feature document differs from the clean merge. In my 160 random histories, 40 paths counted this way without counting under step 3. The Owner summary and the public page state the real rule, but the normative section does not. The stricter rule never hides a change, and no criterion fails because of it.
PROPOSAL: Once the owner answers the pending confirmation, record that answer in the document. If a normative revision happens for any reason, state the rule for removed files in step 3 as well.

## Sources

- [git-merge-tree](https://git-scm.com/docs/git-merge-tree): what `--write-tree` returns, and its exit codes 0 and 1.
- [Git 2.38 release notes](https://github.com/git/git/blob/v2.38.0/Documentation/RelNotes/2.38.0.txt): the release that
  added this mode.
