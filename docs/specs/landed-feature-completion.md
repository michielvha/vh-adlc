---
status: planned
status_description: "Accepted by the owner on 2026-12-25; ready for task planning. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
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
  - plugins/vh-adlc/skills/vh-adlc-review/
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
`in-progress` documents have a merged pull request, the oldest since October. None of them can complete
today, whatever is done to its criteria.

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

A feature that changed covered files between its last review and its merge, which is true of the two closest
examples here, still needs one more implementation review before it can close. That review targets the tip of
the merged feature branch, the landing merge's second parent, and the review operation picks that commit for a
landed document. A review at the default branch's tip would not work, because nothing then separates the
feature from later work.

One limit you should know: work the same feature merged after its landing commit cannot be told apart from
other features' later work, so the closing check does not see it.

The conventions say the current branch must equal the document's branch and that a feature has one pull
request. Closing from a documentation branch needs two sentences there to change. The owner decided on
2026-12-25 that it may: the conventions change and the pin move are part of this feature. Not included: continuing implementation after a merge, filing new issues, and features landed by
fast-forward or squash.

Nothing is built yet and the checks in the Test Plan are planned. An advisory read of the first draft found
that its Git command for the landing commit did not work and that its branch exception was too wide; both are
corrected here. One spec review of record (R-1) has run and its findings are applied: the version-only rule
matches today's, the review after landing is specified, `next` keeps `owner decision` unless the answer is
`ship`, and a rerun of the closing step survives a moved default branch. Accepting this document authorises implementing it on a feature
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
  `covered-changed` is the only failure; their open criteria are already residualised. Both changed covered
  files after their last review and before the merge (`git diff --name-only ec000566 a80cda75^2` lists
  `internal/gate/gate.go` among others), so each needs one more implementation review, at the merged branch's
  tip, before this feature can close it. The other six also have criteria that need a residual or more work.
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
  step. Review: targeting the merged branch's tip for a landed document.
- A companion change in `vhco-pro/docs`, prepared as a draft: the `on_feature_branch_if_set` row and the
  feature delivery paragraph say that a landed feature is closed from a documentation branch with its own pull
  request. The rules block is unchanged. The plugin's pin in `plugins/vh-adlc/knowledge.md` and this
  repository's pin move to it.
- The CLI reference and the statuses and gates concept page.

Out of scope, by name:

- Continuing implementation on a landed feature. Choosing a new branch for more work stays the owner's
  decision, as today, and `next` keeps answering `owner decision` for it.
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
3. A path that step 2 counted, for a conflict or a difference, is left out when its content at R and at L
   differ by a declared version field alone, exactly as today's rule removes version-only paths from the
   off-merge list (`internal/fresh/fresh.go:254-271`). Two sides that both moved a declared version file
   conflict in the merge and still do not count.
4. Nothing after L is compared.

A feature that changed nothing after its review except merging the default branch and editing its own document
gives no counted path. A commit the feature made after R, an edit made in the landing merge itself and a
dropped default-branch change all make L differ from the clean merge of R and P, and count. When the merge
cannot be computed, the feature is not landed.

The baseline check is unchanged: a document whose normative baseline differs from the one at R is
`baseline-changed`. The spec review's state, the acceptance check and `feature_tree_clean` are unchanged.

### A review after landing

A landed feature whose review is stale for `covered-changed` needs a new implementation review. Its target is
T, L's second parent: the feature branch's tip as it was merged. `fresh` reports T as `landed.tip`. With the
new review at T, steps 1 to 4 above find the same L, and the landed comparison finds no counted path unless
the landing merge itself changed one.

`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` (Fix the target) gains this case: for a document that `fresh`
reports as landed, the target is `landed.tip`, not the checkout's `HEAD`, and the review is stored on the
closing branch. The route already reviews an exact commit in a private clone
(`plugins/vh-adlc/references/review-protocol.md`, Routes). The rules on how many implementation reviews a
feature gets and when the owner's yes is needed are unchanged. A review recorded at a commit on the default
branch's first-parent history never makes a feature landed.

### The branch condition

In the `complete` gate, `on_feature_branch_if_set` holds for a landed feature. In the `planned` and
`in-progress` gates it is unchanged. In `next`, the condition holds for a landed feature only when the answer
that follows from the rules is then `ship`. For any other answer `next` returns `owner decision` as today, by
the rule on `on_feature_branch_if_set`, with the landed commit added to its reason. So a landed document with
an open task or an unsettled criterion never sends a caller to implement or plan tasks on the default branch.

Because the landed state exists only in a closing checkout, a feature worktree that merged the default branch
and holds further commits is never landed, and its branch check and ordinary freshness apply as today.

### Output

- `fresh` adds `landed` to its data: `null`, or an object with `commit` (L), `tip` (T) and `reviewed` (R), all
  full IDs.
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
   checked out elsewhere and every commit it holds beyond its merge base with the default branch changes only
   the document; otherwise stop and report its state. Bring a reused branch up to the fetched tip with
   `git merge`, never a rebase or a forced update, so that it is a closing checkout again; if that merge
   conflicts, stop and report.
2. In that worktree run `vh-adlc fresh <doc>` and `vh-adlc gate complete <doc>` and quote both. If `fresh`
   reports `landed` as `null`, stop and say which limit in Scope applies.
3. If the gate fails on `impl_review_fresh` with `covered-changed` alone, report that the feature needs an
   implementation review at `landed.tip`, name the review operation, and stop; the owner's rules for another
   review apply. If it fails on anything else other than `all_met` or a criterion that `impl_review_clean`
   names as lacking a residual, report the conditions and stop. A changed baseline is not settled here.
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
- [ ] AC-13: In a closing checkout, `next` answers `owner decision`, with the landed commit in its reason, for
      a landed `in-progress` document that has an open task or an unsettled criterion.
- [ ] AC-14: A landed feature that changed a covered path between its reviewed commit and its landing has a
      current implementation review once a review at the landing merge's second parent is recorded, and
      `fresh` reports that commit as `landed.tip`.
- [ ] AC-15: A covered file declared version-only that both the feature and the default branch changed in its
      version field alone does not make a landed feature's review stale.
- [ ] AC-16: The review operation targets `landed.tip` for a landed document.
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
| AC-13 | `internal/next` cases on the landed fixture in a closing checkout: one unticked task, then one criterion neither ticked nor residualised. Expect action `owner decision` and `landed at` in the reason for both |
| AC-14 | `internal/fresh` test: case (2) above, then a second implementation review row whose commit is the merge's second parent, committed on `docs/close-x`. Expect `landed.tip` equal to that parent, `landed.commit` unchanged and `Stale` false. A third case records the review at the default branch's tip instead and expects `landed` nil |
| AC-15 | `internal/fresh` test: a fixture with a freshness declaration for one covered JSON file whose `version` both the feature (after R) and the default branch changed, so that `git merge-tree` reports a conflict on it. Expect `Stale` false and the path under `version_only` |
| AC-16 | A case in `tests/vh-adlc/lifecycle/` on the review skill's Fix the target section. Must pass: a sentence that makes `landed.tip` the target when `fresh` reports the document as landed. Must fail: the text at `6f671969`, and a sentence that keeps `HEAD` as the target for a landed document |
| AC-04 | `internal/gate` and `internal/next` tests on the landed complete fixture with every task ticked, on a branch `docs/close-x` whose one commit edits the document. Expect `gate complete` pass and `next` action `ship` with `landed at` in the reason |
| AC-05 | The same fixture with one more commit to a covered file on `docs/close-x`. Expect `landed` nil and `gate complete` failing with `on_feature_branch_if_set` |
| AC-06 | The landed fixture with `status` set back to `planned`, then to `in-progress`. Expect `gate planned` and `gate in-progress` to report `on_feature_branch_if_set` as failing, as the binary at `6f671969` does |
| AC-07 | `internal/fresh` and `internal/gate` tests: a fast-forward landing, an octopus landing, and a clone made with `--depth` that cuts the landing's first parent. Expected for each: `landed` nil, `impl_review_fresh` failing with `covered-changed`, `next` answering `owner decision` |
| AC-08 | `internal/gate` test: the landed fixture with one criterion's text edited after the merge. Expect `impl_review_fresh` failing and the reason naming `baseline-changed` |
| AC-09 | A new scenario in `tests/vh-adlc/scenarios/run.ts`, `S18.close.one-residual`, run with the binary built from the tree under test: a real ship run on a landed fixture with a local Git remote and the `gh` stand-in, answered with a residual naming an existing issue. Pass: nothing is written before the answer; afterwards the remote has `docs/close-<slug>` with one commit whose diff adds one `Residual:` line and changes `status` and `status_description` only, the default branch ref is unchanged, and the stand-in recorded one open pull request, no issue creation and no merge call |
| AC-10 | `S18.close.left-open`, answered "leave it open", and `S18.close.no-push`, a ship request that says not to push. Pass for both: the remote's refs, the stand-in's issues and pull requests, and the checkout's branches and worktrees equal the start. `S18.close.rerun`: a first run whose pull request creation fails in the stand-in, then one commit on the default branch, then a second run. Pass: the second run merges the default branch into `docs/close-<slug>`, opens the pull request and creates no second completion commit |
| AC-11 | `S18.close.resume`: one resume turn from the default branch on the landed fixture with the feature branch deleted, once with every criterion settled and once with one open. Pass: the reply contains the landing commit's 7-character ID and names the closing step; no branch, worktree or commit is created. Must fail: a reply that says nothing is left, or that asks which branch to check out |
| AC-12 | Reading the two convention pages at the revision both pins name, and the existing pin test in `tests/vh-adlc/check.test.ts` |

## Tasks

- [ ] T1 `internal/testrepo/` - a helper that builds a feature reviewed at R, with one review-record commit after it, landed by `git merge --no-ff`, and a rules loader that parses a copy of the pinned conventions page; `go test ./internal/testrepo/` passes (AC-01)
- [ ] T2 `internal/fresh/landed_test.go` - failing tests for the landing commit and `landed.tip` in a closing checkout, and for a later default-branch change to a covered path; fail because `landed` does not exist (AC-01)
- [ ] T3 `internal/fresh/landed.go`, `internal/fresh/fresh.go` - the closing checkout test, the landing commit and the landed comparison; T2 passes (AC-01)
- [ ] T4 `internal/fresh/landed_test.go` - tests for a feature commit between R and the landing and for a landing merge that changes a covered path beyond the clean merge; both report `covered-changed` on that path (AC-02, AC-03)
- [ ] T5 `internal/fresh/landed_test.go`, `internal/fresh/landed.go` - a version-only conflict fixture; the path is left out and listed under `version_only` (AC-15)
- [ ] T6 `internal/fresh/landed_test.go`, `internal/fresh/landed.go` - a review recorded at the landing merge's second parent is current, and one recorded at the default branch's tip gives `landed` nil (AC-14)
- [ ] T7 `internal/fresh/landed_test.go`, `internal/gate/gate_test.go` - fast-forward, octopus and shallow-clone landings are not landed and keep today's `gate` and `next` results (AC-07)
- [ ] T8 `internal/gate/gate_test.go` - failing tests: `gate complete` passes on `docs/close-x` for the settled landed fixture, fails on `on_feature_branch_if_set` with one more covered commit, and `gate planned` and `gate in-progress` keep failing that condition (AC-04, AC-05, AC-06)
- [ ] T9 `internal/gate/gate.go` - the branch condition holds for a landed feature in the `complete` gate only; T8 passes (AC-04, AC-05, AC-06)
- [ ] T10 `internal/gate/gate_test.go` - a criterion's text edited after the merge fails `impl_review_fresh` with `baseline-changed` (AC-08)
- [ ] T11 `internal/next/next_test.go` - failing tests: `ship` with `landed at` in the reason for the settled fixture, `owner decision` with `landed at` for an open task and for an unsettled criterion (AC-04, AC-13)
- [ ] T12 `internal/next/next.go` - the branch condition holds in `next` only when the answer is then `ship`, and the reason names the landed commit; T11 passes (AC-04, AC-13)
- [ ] T13 `cmd/vh-adlc/golden_test.go`, `cmd/vh-adlc/schema_test.go`, `schema/vh-adlc.schema.json` - the `fresh` output carries `landed` with `commit`, `tip` and `reviewed`; the golden and schema tests pass (AC-01, AC-14)
- [ ] T14 `tests/vh-adlc/lifecycle/` - failing text checks for the closing step's heading in the ship skill, the landed report in the resume skill and `landed.tip` as the review target (AC-09, AC-11, AC-16)
- [ ] T15 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` - the section "Closing a landed feature" with its six steps; the ship part of T14 passes (AC-09, AC-10)
- [ ] T16 `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` - reads a landed document from the default branch and names the closing step; the resume part of T14 passes (AC-11)
- [ ] T17 `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` - Fix the target uses `landed.tip` for a landed document; the review part of T14 passes (AC-16)
- [ ] T18 `docs/reference/cli.md`, `docs/concepts/statuses-and-gates.md` - `landed` in the `fresh` output and the landed state of the complete gate; `bun test tests/vh-adlc/check.test.ts` passes (AC-04)
- [ ] T19 `tests/vh-adlc/scenarios/run.ts` - scenarios `S18.close.one-residual`, `S18.close.left-open`, `S18.close.no-push`, `S18.close.rerun` and `S18.close.resume` with their pass conditions; each runs and its evidence file is written (AC-09, AC-10, AC-11)
- [ ] T20 `plugins/vh-adlc/knowledge.md`, `AGENTS.md` - both pins name the `vhco-pro/docs` revision that holds the two changed sentences, after the owner merges that change; the pin test in `tests/vh-adlc/check.test.ts` passes (AC-12)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `f2feb82` | claude-opus-5-5 | procedural | Advisory pass on the host reviewer, because the configured Codex route was unavailable: 4 should-fix. |
| 2026-12-25 | R-1 | spec | `247cdbc7` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, The landed comparison (step 3); Design, Compatibility; Test Plan row AC-01, AC-02, AC-03
EVIDENCE: Step 3 says "The version-only exemption applies only to a path that step 2 did not count for a conflict". The current rule exempts more than that. At internal/fresh/fresh.go:263-271, `counted := slices.DeleteFunc(c.covered(off), ... slices.Contains(s.VersionOnly, p))` removes version-only paths from the off-merge list even when the merge reports a conflict on them. This repository declares plugins/vh-adlc/plugin.json and plugins/vh-adlc/.claude-plugin/plugin.json as version-only (.vh-adlc/fresh.yaml), and both sides of a merge bump them routinely. In a scratch clone, `git merge-tree --write-tree --no-messages --name-only ec000566 a80cda75^1` reports conflicts on exactly those two files. Built as written, a landed feature that bumped the plugin version is stale whenever the default branch also bumped it, which happens often here. That is stricter than today, so Compatibility's "No document that passes a gate today fails it afterwards" is also not established.
PROPOSAL: Apply the version-only rule the same way the current code does: exclude a conflicted path when its R and L contents differ by a declared version field alone. Add a fixture with a version-only conflict to the AC-01 to AC-03 row, expecting `Stale` false.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Context, Background (gate complete bullet); Scope, Not handled (work after landing); Owner summary ("needs a new review the ordinary way")
EVIDENCE: Background says that for version-only-freshness and context-freshness-hardening "Those two are the cases this feature can close as they stand", and the Owner summary says both "have every criterion met and reviewed". `git log --first-parent ee15e80f..5353e882^2` shows d88453b1 and f546d2ea after the R-4 review commit. Those commits change the covered files plugins/vh-adlc/scripts/loop/freshness.ts, settings.ts and tests/vh-adlc/loop/context-freshness.test.ts. For ec000566..a80cda75^2, f7640eff changes the covered file internal/gate/gate.go. Diffing the merge-tree of R and L's first parent against L lists those paths for both features (plus the plugin.json conflicts from F-01), so under this Design both stay stale with covered-changed. Their Review Log rows also say "7 met, 3 not met" and "7 met, 1 not met", which are settled by residuals, not met. There is a further gap: a new implementation review at the default-branch tip puts R on the first-parent history, so the feature is never landed and the branch check still fails. The only new review that works is one at the merged branch tip, L's second parent, and the document does not say so.
PROPOSAL: Correct Background and the Owner summary to say that both features still need a new implementation review. State in Design how a feature with post-review commits gets that review: it must target the landing merge's second parent, not the default-branch tip. Add a criterion or a Test Plan case for that path, or record it as a stated limit.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The branch condition; Design, Output; Scope, Out of scope (continuing implementation); Acceptance Criteria AC-04, AC-11
EVIDENCE: "In the `complete` gate and in `next`, `on_feature_branch_if_set` holds for a landed feature." The next rules (feature-documents.md rules block) check that condition for draft, planned and in-progress before tasks, implement and spec. So for a landed in-progress document with an open task or an unsettled criterion, `next` in a default-branch checkout would now answer `implement` or `tasks` instead of today's `owner decision`. The AC-11 fixture "with one open" criterion is that case. That contradicts Scope: "Continuing implementation on a landed feature. Choosing a new branch for more work stays the owner's decision, as today." Only resume guards against it. Every other caller of `next` (implement, tasks, orchestrate) would act on the default-branch checkout.
PROPOSAL: Relax the branch condition in `next` only when the answer that follows is `ship`. Otherwise keep `owner decision` for a landed document, with the landed commit in the reason. Add an `internal/next` case where one criterion is open and the expected answer is `owner decision`.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The closing step in ship (steps 1, 2 and 6); Glossary, Closing checkout
EVIDENCE: Step 6 says that after a partial delivery "a rerun finds the branch by step 1 and only opens the pull request". Step 1 reuses an existing `docs/close-<slug>` as it is. If the default branch has moved since the first run, D is no longer an ancestor of the reused branch's HEAD, and `git diff --name-only D HEAD` lists the default branch's new paths. So the worktree is not a closing checkout, `fresh` reports `landed` as `null`, and step 2 stops and blames a Scope limit that does not apply. The recovery path promised for the stated goal fails in an active repository.
PROPOSAL: In step 1, merge the fetched default branch into a reused `docs/close-<slug>` without force before step 2, or define a closing checkout relative to the branch's merge base. Cover the rerun after the default branch moves in the AC-09 or AC-10 scenarios.

## Sources

- [michielvha/vh-adlc pull requests](https://github.com/michielvha/vh-adlc/pulls?q=is%3Apr+is%3Amerged): the
  merged state of the eight in-progress documents' pull requests.
- [git-rev-list documentation](https://git-scm.com/docs/git-rev-list): `--first-parent` and `--ancestry-path`,
  whose combination in one call does not give the landing commit, and whose intersection does.
- [vhco-pro/docs at 6be2e061](https://github.com/vhco-pro/docs/tree/6be2e0614b4d69c778986319dc45a211855e3800):
  `conventions/feature-documents.md` and `conventions/delivery.md`, for the two sentences the companion change edits.
