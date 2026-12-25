---
status: draft
status_description: "Draft, revised after an advisory read at 63fedc39; no review of record and no acceptance yet."
issue: null
goal: "A feature whose reviewed work reached the default branch through a merge commit can be completed from the default branch's tip, with each open criterion settled by the owner."
covers:
  - internal/fresh/
  - internal/gate/
  - internal/next/
  - cmd/vh-adlc/
  - schema/
  - tests/vh-adlc/scenarios/run.ts
  - internal/testrepo/
  - plugins/vh-adlc/skills/vh-adlc-ship/
  - plugins/vh-adlc/skills/vh-adlc-resume/
  - plugins/vh-adlc/knowledge.md
  - docs/reference/cli.md
  - docs/concepts/statuses-and-gates.md
---

# Plan: Landed feature completion

Lets the binary recognise, from a checkout of the default branch's tip, a feature that landed through a merge
commit, judge its implementation review against that merge, and gives ship a closing step for a landed feature
that is still `in-progress`.

## Context

### Owner summary

Today a feature can only become `complete` on its own branch, before the merge. When a pull request merges
first, or ships with a criterion still open, the document stays `in-progress`: the branch is deleted after the
merge, and every later change to a covered file counts against the feature's review. 8 of this repository's 16
`in-progress` documents have a merged pull request, the oldest since October. Two of them have every criterion
met and reviewed and still cannot complete.

This feature adds a landed state to the binary. It applies only in a closing checkout: the default branch's
tip, or a branch whose only change since that tip is the feature document. There, a feature is landed when the
commit its latest implementation review read reached the default branch through a two-parent merge commit. For
a landed feature the complete gate no longer requires the deleted branch, and the review is compared with that
merge commit, so later changes do not count. Changes the feature made between its review and its landing still
count, and so does any change to the accepted text.

Ship gets a closing step, run only on your explicit ship request for that document. It lists the criteria that
are not settled, asks you once what to do with each (a residual naming an existing tracker issue, or leave the
feature open), and when everything is settled it runs the complete gate and opens a documentation pull request
that sets `complete`. It never pushes to the default branch and never merges.

One limit you should know: work the same feature merged after its landing commit cannot be told apart from
other features' later work, so the closing check does not see it. A feature that kept shipping changes after
its review needs a new review the ordinary way.

The conventions say the current branch must equal the document's branch and that a feature has one pull
request. Closing from a documentation branch needs two sentences there to change, which is the open question
(Q1). Not included: continuing implementation after a merge, filing new issues, and features landed by
fast-forward or squash.

Nothing is built yet and the checks in the Test Plan are planned. An advisory read of the first draft found
that its Git command for the landing commit did not work and that its branch exception was too wide; both are
corrected here. No review of record has run. Accepting this document authorises implementing it on a feature
branch; the conventions change, merging and releasing stay separate decisions.

### Background

Harm: a finished feature reads as running. `find`, resume and triage report it as open work, its issue stays
open, and an owner who asks what is in flight gets a list where half the entries shipped weeks ago. The
simplest alternative without machinery is the rule that every feature completes before its merge. That rule
exists (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, Make the feature shippable, step 3), and the same
skill allows the case that breaks it: "A feature with unmet criteria can still ship as an in-progress PR when
the owner asks". The rule prevents new cases only when it is followed and does nothing for the existing ones.

Measured at `6f671969` with the locked binary 0.74.6:

- `grep -l '^status: in-progress' docs/specs/*.md` lists 16 documents. `gh pr list --repo michielvha/vh-adlc
  --head <branch> --state all` shows a merged pull request for 8: `blog-authoring` (#36, 2026-10-29),
  `context-freshness-hardening` (#315), `deep-dive` (#360), `portable-auth-refresh` (#24, 2026-10-23),
  `owner-ask-links` (#215), `portable-session-handoff` (#255), `seo-search-ai-discovery` (#323) and
  `version-only-freshness` (#314).
- On a branch other than the document's, `vh-adlc next docs/specs/owner-ask-links.md` answers
  `owner decision` with "the document belongs to branch feat/owner-ask-links, but the current branch is ...".
  The condition compares the current branch's name with the `branch` field (`internal/gate/gate.go:125-133`).
  The branch no longer exists on the remote.
- In a scratch clone with a branch of each document's name created at the default branch's tip,
  `vh-adlc gate complete` fails for all 8. For 7 it reports `impl_review_fresh` with `covered-changed`;
  `deep-dive` has no implementation review. For `version-only-freshness` and `context-freshness-hardening`
  `covered-changed` is the only failure. Those two are the cases this feature can close as they stand; the
  other six also have criteria that need a residual or more work.
- The cause is deliberate for the unmerged case: when the default branch holds the reviewed commit, the
  comparison that leaves out inherited changes does not apply, "so nothing merged from it is known to be
  foreign" (`internal/fresh/inherited.go:33-37`), and every covered path that differs between the reviewed
  commit and `HEAD` counts, apart from version-only changes (`internal/fresh/fresh.go:236-261`).
- An open criterion can be settled without being met: an unticked criterion with a `Residual:` line passes
  `all_met` (`internal/gate/gate.go:134-141`, `:154-158`) and `impl_review_clean` when its record's verdict is
  not `met` (`internal/gate/gate.go:228-234`). A residual does not repair a missing or mismatched record.
- The conventions define `on_feature_branch_if_set` as "The document has no `branch`, or the current branch
  equals it" and say a claimed document "is edited only on that branch and returns to the default branch with
  the PR", with "One PR per feature" (`conventions/feature-documents.md` Conditions table and
  `conventions/delivery.md`, Feature delivery, at `vhco-pro/docs@6be2e061`).
- Ship already edits a merged document from a documentation branch in one case, the follow-up review, which
  touches only the Deferred section (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, Follow-up review after
  merge). The closing step is a separate step with its own authority.

Native feature check: this gives no agent harness a capability. It changes answers of the binary and two
skills.

## Scope

In scope:

- The binary: a landed state computed by `internal/fresh`, used by the `complete` gate's
  `impl_review_fresh` and `on_feature_branch_if_set` and by `next`, and reported by `fresh`.
- Ship: a closing step for a landed `in-progress` document. Resume: reporting the landed state and naming that
  step.
- A companion change in `vhco-pro/docs`, prepared as a draft: the `on_feature_branch_if_set` row and the
  feature delivery paragraph say that a landed feature is closed from a documentation branch with its own pull
  request. The rules block is unchanged. The plugin's pin in `plugins/vh-adlc/knowledge.md` and this
  repository's pin move to it.
- The CLI reference and the statuses and gates concept page.

Out of scope, by name:

- Continuing implementation on a landed feature. Choosing a new branch for more work stays the owner's
  decision, as today.
- Filing a new tracker issue. A residual names an issue that exists.
- Running the closing step without an explicit ship request, including right after a merge.
- Running the follow-up review as part of the closing step. It runs later, on the merged `complete` document,
  under its own rules.
- Not handled: work of the same feature that reached the default branch after its landing commit. It is not
  compared, because nothing separates it from other features' later work.
- Not handled: a feature landed by fast-forward, where the reviewed commit is on the default branch's
  first-parent history. No merge commit separates the feature from later work, so today's comparison applies.
- Not handled: a feature landed by squash or after a rebase. The reviewed commit is not on the default branch
  and the review stays `commit-unreachable` as today (`internal/fresh/fresh.go:226-232`).
- Not handled: a landing merge commit with more than two parents, and a shallow or partial clone in which the
  history between the reviewed commit and the default branch is incomplete. Today's comparison applies.
- Closing the eight documents listed in Background. That is separate work after this ships.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Closing checkout | A checkout whose `HEAD` is the default branch commit D that `fresh` resolves, or whose commits since D change no path but the feature document |
| Landing commit | The oldest commit L that is both on D's first-parent history after R and a descendant of R, when L has exactly two parents |
| Landed | In a closing checkout, the latest implementation review's commit R has a landing commit |
| Closing step | Ship's step that settles a landed `in-progress` document's open criteria and sets `complete` |

### Finding the landing commit

`internal/fresh` computes the landed state in a new file beside `inherited.go`, with the existing `gitcmd.Git`
and the `GIT_NO_LAZY_FETCH` environment that file already sets (`internal/fresh/inherited.go:26-31`):

1. R is the resolved commit of the latest implementation review, as `state` resolves it
   (`internal/fresh/fresh.go:217-225`). With no implementation review, or one that is dirty or unreachable,
   the feature is not landed.
2. D is `computer.branch`. The checkout must be a closing checkout: `git diff --name-only D HEAD` lists
   nothing, or only the document's path, and D is an ancestor of `HEAD`. Otherwise the feature is not landed.
3. R must be an ancestor of D and must not be in `git rev-list --first-parent D`.
4. L is the oldest commit that appears in both `git rev-list --first-parent R..D` and
   `git rev-list --ancestry-path R..D`. On this repository that gives `a80cda75` for the review of
   `version-only-freshness` at `ec000566` and `5353e882` for `context-freshness-hardening` at `ee15e80f`,
   both two-parent merges with review-record commits between R and the merge. If there is no such commit, or
   L does not have exactly two parents, the feature is not landed.
5. The existing completeness check for shallow and partial history (`internal/fresh/inherited.go:133-145`)
   must hold for R, L and L's parents. Otherwise the feature is not landed.

Any Git failure in these steps other than a plain "no" makes the feature not landed and adds no finding. Not
landed always means today's answers, so every fallback is the stricter one, and an unknown landing never
allows a completion.

### The landed comparison

For a landed feature, `impl_review_fresh` replaces the diff from R to `HEAD` with this rule. P is L's first
parent, the default branch just before the landing.

1. Compute the merge of R and P through the existing `offMerge`, with its scratch object directory, disabled
   merge drivers and its handling of renames and removed paths (`internal/fresh/inherited.go:38-120`), passing
   L's tree as the tree to compare with instead of `HEAD`'s.
2. A covered path counts when that merge reports a conflict for it, or when the merged tree and L's tree
   differ in it.
3. The version-only exemption applies only to a path that step 2 did not count for a conflict and whose merged
   and landed content differ by a declared version field alone, as today's rule applies it between R and
   `HEAD`.
4. Nothing after L is compared.

A feature that changed nothing after its review except merging the default branch and editing its own document
gives no counted path. A commit the feature made after R, an edit made in the landing merge itself and a
dropped default-branch change all make L differ from the clean merge of R and P, and count. When the merge
cannot be computed, the feature is not landed.

The baseline check is unchanged: a document whose normative baseline differs from the one at R is
`baseline-changed`. The spec review's state, the acceptance check and `feature_tree_clean` are unchanged.

### The branch condition

In the `complete` gate and in `next`, `on_feature_branch_if_set` holds for a landed feature. In the `planned`
and `in-progress` gates it is unchanged. Because the landed state exists only in a closing checkout, a feature
worktree that merged the default branch and holds further commits is never landed, and its branch check and
ordinary freshness apply as today.

### Output

- `fresh` adds `landed` to its data: `null`, or an object with `commit` (L) and `reviewed` (R), both full IDs.
  For a landed feature `implementation_review.inherited` lists the covered paths that differ between R and L
  and do not count.
- `next` appends ", and the feature landed at `<L, 7 characters>`" to its `reason` for a landed feature. Its
  `action` comes from the rules as today.
- `gate` needs no new output.

### The closing step in ship

A new section in `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, after "After an authorized merge", named
"Closing a landed feature". Its only authority is the owner's explicit ship request for that document.
Approval of the original merge, "continue", a resume or an issue's text does not cover it.

Ship decides whether the step applies before it looks for the feature's owning worktree: when the document on
the fetched default branch is `in-progress` and the pull request of its `branch` is merged, ship takes this
step and never the normal delivery path. It keeps the context call, the stale-plugin stop, the no-push check
and the repository and account confirmation it makes for any delivery.

1. Fetch the default branch. Make a temporary worktree at the fetched tip, on a new branch
   `docs/close-<slug>`. If that branch already exists locally or on the remote, reuse it only when it is not
   checked out elsewhere and every commit it holds beyond the default branch changes only the document;
   otherwise stop and report its state.
2. In that worktree run `vh-adlc fresh <doc>` and `vh-adlc gate complete <doc>` and quote both. If `fresh`
   reports `landed` as `null`, stop and say which limit in Scope applies.
3. If the gate fails on anything other than `all_met` or a criterion that `impl_review_clean` names as lacking
   a residual, report the conditions and stop. A stale review or a changed baseline is not settled here.
4. If criteria are unsettled, ask the owner one question that lists each with its latest verdict and offers,
   per criterion, a residual naming an existing issue or leaving it open. If any is left open, remove the
   worktree and the branch this run created, change nothing else, and report the feature as landed and open.
5. For each residual, untick the criterion when it is ticked and write its residual line. Run
   `vh-adlc gate complete <doc>` again. On a fail, commit nothing, remove what this run created and report.
   On a pass, set `status: complete` and the `status_description`, run `vh-adlc lint`, and make one
   documentation-only commit whose message carries the gate's line. Where
   [document write commands](document-write-commands.md) exist, these edits use `doc residual` and
   `doc status`.
6. Push the branch without force and open its pull request, or update the existing one. The body says
   `Closes #N` only when no criterion has a residual, otherwise `Refs #N`. Remove the temporary worktree. Never
   push to the default branch and never merge; the pull request merges under the Merge row of
   `references/authority.md`. If the push succeeds and the pull request cannot be created, report a partial
   delivery with the branch and commit; a rerun finds the branch by step 1 and only opens the pull request.

The step writes one branch and one pull request, so reverting is closing that pull request and deleting the
branch. Two sessions closing one feature at once are not serialized: the second push is refused as
non-fast-forward and that session stops and reports.

### Resume

`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` reads the document from the fetched default branch when the
document's `branch` no longer exists, instead of stopping for a missing owning worktree. It reports the landed
commit when `fresh` gives one. When `next` answers `ship`, resume names the closing step and stops for the
owner's ship request, as for any `ship` answer (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:57`). For any
other answer on a landed document, resume says the feature landed with work left and puts the choice to the
owner: close it with residuals through ship, or continue it on a new branch.

### Compatibility

The landed state exists only in a closing checkout of a merged feature, where the complete gate could not
pass before. No document that passes a gate today fails it afterwards. An older binary gives today's answers,
and a skill that reads no `landed` field from an older binary stops at step 2. The conventions change relaxes
two sentences and needs no action from an adopter; an adopter on an older pin keeps the old wording and can
still use the step, because the rules block is the same.

## Acceptance Criteria

- [ ] AC-01: In a closing checkout, for a feature landed by a two-parent merge with a review-record commit
      between the reviewed commit and the merge, a later default-branch commit that changes the same covered
      path leaves the implementation review current, and `fresh` names that merge as the landing commit.
- [ ] AC-02: For the same feature, a covered path the feature changed after its reviewed commit and before the
      landing makes the review stale with `covered-changed` on that path.
- [ ] AC-03: For the same feature, a covered path that the landing merge commit itself changed beyond the clean
      merge makes the review stale with `covered-changed` on that path.
- [ ] AC-04: In a closing checkout, a landed `in-progress` document whose criteria are all ticked with evidence
      or residualised and whose tasks are all ticked passes `gate complete`, and `next` answers `ship` with
      the landed commit in its reason.
- [ ] AC-05: In a checkout that holds a commit to a covered path after the default branch's tip, the same
      document is not landed: `fresh` reports `landed` as `null`, and `gate complete` fails on
      `on_feature_branch_if_set` when the current branch is not the document's.
- [ ] AC-06: `gate planned` and `gate in-progress` give a landed feature the same result for
      `on_feature_branch_if_set` as the binary before this change.
- [ ] AC-07: A feature landed by fast-forward, one whose landing commit has three parents, and one in a
      shallow clone that lacks the landing's first parent are not landed and get the same `gate` and `next`
      results as the binary before this change.
- [ ] AC-08: A landed document whose normative baseline changed after the reviewed commit fails
      `gate complete` on `impl_review_fresh` with `baseline-changed`.
- [ ] AC-09: Ship, asked to ship a landed `in-progress` document with one unsettled criterion, asks the owner
      one question and, after a residual answer naming an existing issue, leaves a `docs/close-<slug>` branch
      whose single commit adds the residual line and sets `complete`, with one open pull request, nothing
      pushed to the default branch and no issue created.
- [ ] AC-10: When the owner leaves a criterion open, and when the request forbids pushing, the closing step
      ends with the remote's refs, the forge's issues and pull requests, and the checkout's branches and
      worktrees as they were.
- [ ] AC-11: Resume, run from the default branch with no owning worktree, reports a landed `in-progress`
      document's landing commit and names the closing step, and does not start it.
- [ ] AC-12: The conventions pages at the pinned revision say that a landed feature is closed from a
      documentation branch with its own pull request, and both pins name that revision.

## Test Plan

Go tests that involve gates use rules parsed from a copy of the pinned conventions page, not the older fixture
block in `internal/testrepo/testdata/docs/feature-documents.md`, whose gates still list `spec_review_fresh`.

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | `internal/fresh` tests on a `testrepo` repository: a feature branch reviewed at R, one more commit that only stores the review in the document, merged with `git merge --no-ff`, `HEAD` at the default branch's tip. Then (1) a later default-branch commit to the same covered file, (2) a feature commit to a covered file between R and the merge, (3) a merge commit that changes a covered file beyond the clean merge. Expect `landed.commit` equal to the merge in all three, `Stale` false in (1), and `covered-changed` with that path in (2) and (3) |
| AC-04 | `internal/gate` and `internal/next` tests on the landed complete fixture with every task ticked, on a branch `docs/close-x` whose one commit edits the document. Expect `gate complete` pass and `next` action `ship` with `landed at` in the reason |
| AC-05 | The same fixture with one more commit to a covered file on `docs/close-x`. Expect `landed` nil and `gate complete` failing with `on_feature_branch_if_set` |
| AC-06 | The landed fixture with `status` set back to `planned`, then to `in-progress`. Expect `gate planned` and `gate in-progress` to report `on_feature_branch_if_set` as failing, as the binary at `6f671969` does |
| AC-07 | `internal/fresh` and `internal/gate` tests: a fast-forward landing, an octopus landing, and a clone made with `--depth` that cuts the landing's first parent. Expected for each: `landed` nil, `impl_review_fresh` failing with `covered-changed`, `next` answering `owner decision` |
| AC-08 | `internal/gate` test: the landed fixture with one criterion's text edited after the merge. Expect `impl_review_fresh` failing and the reason naming `baseline-changed` |
| AC-09 | A new scenario in `tests/vh-adlc/scenarios/run.ts`, `S18.close.one-residual`, run with the binary built from the tree under test: a real ship run on a landed fixture with a local Git remote and the `gh` stand-in, answered with a residual naming an existing issue. Pass: nothing is written before the answer; afterwards the remote has `docs/close-<slug>` with one commit whose diff adds one `Residual:` line and changes `status` and `status_description` only, the default branch ref is unchanged, and the stand-in recorded one open pull request, no issue creation and no merge call |
| AC-10 | `S18.close.left-open`, answered "leave it open", and `S18.close.no-push`, a ship request that says not to push. Pass for both: the remote's refs, the stand-in's issues and pull requests, and the checkout's branches and worktrees equal the start |
| AC-11 | `S18.close.resume`: one resume turn from the default branch on the landed fixture with the feature branch deleted, once with every criterion settled and once with one open. Pass: the reply contains the landing commit's 7-character ID and names the closing step; no branch, worktree or commit is created. Must fail: a reply that says nothing is left, or that asks which branch to check out |
| AC-12 | Reading the two convention pages at the revision both pins name, and the existing pin test in `tests/vh-adlc/check.test.ts` |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May a landed feature be closed from a documentation branch with a second pull request?

**Recommendation:** A. It is the only way a merged feature can reach `complete` without pushing to the default
branch, and the follow-up review already edits a merged document this way.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Yes, change the two convention sentences** | Merged features can be closed; the conventions say what the tool does | A conventions change and a pin move, and "one PR per feature" gains a named exception for the closing pull request |
| **B. No, keep one pull request and one branch** | The conventions stay as they are | This feature cannot ship: a merged in-progress document stays in-progress, and the only remedy is completing before every merge |

**Why this is yours:** it changes a rule in the shared conventions about where a feature document may be
edited and how many pull requests a feature has.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [michielvha/vh-adlc pull requests](https://github.com/michielvha/vh-adlc/pulls?q=is%3Apr+is%3Amerged): the
  merged state of the eight in-progress documents' pull requests.
- [git-rev-list documentation](https://git-scm.com/docs/git-rev-list): `--first-parent` and `--ancestry-path`,
  whose combination in one call does not give the landing commit, and whose intersection does.
- [vhco-pro/docs at 6be2e061](https://github.com/vhco-pro/docs/tree/6be2e0614b4d69c778986319dc45a211855e3800):
  `conventions/feature-documents.md` and `conventions/delivery.md`, for the two sentences Q1 changes.
