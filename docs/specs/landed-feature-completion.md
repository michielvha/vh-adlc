---
status: draft
status_description: "Draft from the product improvement review; not yet reviewed or accepted."
issue: null
goal: "A feature whose reviewed work is on the default branch can be completed from there, and its open criteria are settled with the owner instead of staying in-progress for good."
covers:
  - internal/fresh/
  - internal/gate/
  - internal/next/
  - cmd/vh-adlc/
  - schema/
  - tests/vh-adlc/scenarios/run.ts
  - plugins/vh-adlc/skills/vh-adlc-ship/
  - plugins/vh-adlc/skills/vh-adlc-resume/
  - docs/reference/cli.md
  - docs/concepts/statuses-and-gates.md
---

# Plan: Landed feature completion

Lets the binary recognise a feature that has landed on the default branch, judge its implementation review
against the commit that landed it, and gives ship a closing step for a landed feature that is still
`in-progress`.

## Context

### Owner summary

Today a feature can only become `complete` on its own branch, before the merge. When a pull request merges
first, or ships with a criterion still open, the document stays `in-progress` for good: the branch is deleted
after the merge, and from then on every later change to a covered file counts against the feature's review. 8
of this repository's 16 `in-progress` documents are in that state, the oldest since October.

This feature changes two conditions in the binary and adds one step to ship. The binary treats a feature as
landed once the commit its latest implementation review read is on the default branch. For a landed feature the
deleted branch no longer blocks, and the review is compared with the merge commit that landed the feature, so
changes other features made later do not count. Changes the feature itself made after its review still count,
and so does any change to the accepted text.

Ship's new closing step runs on a landed `in-progress` document. It lists the criteria that are not settled,
asks you once what to do with each (a residual that names a tracker issue, or leave the feature open), and when
everything is settled it runs the complete gate and opens a documentation pull request that sets `complete`. It
never pushes to the default branch and never merges.

Not included: continuing implementation after a merge, running a new review after a merge, and features landed
by fast-forward or squash, which keep today's behaviour. No rule in the conventions changes, so no pin moves.

Nothing here is built or proven yet. The checks named in the Test Plan are planned. Accepting this document
authorises implementing it on a feature branch; merging and releasing stay separate decisions. After it ships,
closing the eight documents listed below is a follow-up you approve per document.

### Background

Harm: a finished feature reads as running. `find`, resume and triage report it as open work, its issue stays
open, and an owner who asks what is in flight gets a list where half the entries shipped weeks ago. The
simplest alternative without machinery is a rule that every feature completes before its merge. That rule
exists already (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, Make the feature shippable, step 3) and the
same skill also allows the case that breaks it: "A feature with unmet criteria can still ship as an in-progress
PR when the owner asks". Once that pull request merges, no path leads to `complete`. The design below is the
smallest change that gives that case an end.

Measured at `6f671969` with the locked binary 0.74.6:

- `grep -l '^status: in-progress' docs/specs/*.md` lists 16 documents. `gh pr list --repo michielvha/vh-adlc
  --head <branch> --state all` shows a merged pull request for 8: `blog-authoring` (#36, 2026-10-29),
  `context-freshness-hardening` (#315), `deep-dive` (#360), `portable-auth-refresh` (#24, 2026-10-23),
  `owner-ask-links` (#215), `portable-session-handoff` (#255), `seo-search-ai-discovery` (#323) and
  `version-only-freshness` (#314).
- On a branch other than the document's, `vh-adlc next docs/specs/owner-ask-links.md` answers
  `owner decision` with "status in-progress and on_feature_branch_if_set does not hold: the document belongs to
  branch feat/owner-ask-links, but the current branch is ...". The condition compares the current branch name
  with the `branch` field and nothing else (`internal/gate/gate.go:125-133`). The branch no longer exists on
  the remote.
- In a scratch clone with that branch name recreated at the default branch's tip, `vh-adlc gate complete`
  fails for all 8 on `impl_review_fresh` with reason `covered-changed`. For `version-only-freshness` and
  `context-freshness-hardening` it is the only failing condition.
- The cause is deliberate for the unmerged case: when the default branch holds the reviewed commit, the
  comparison that leaves out inherited changes is skipped, "so nothing merged from it is known to be foreign"
  (`internal/fresh/inherited.go:33-37`), and every covered path that differs between the reviewed commit and
  `HEAD` counts (`internal/fresh/fresh.go:236-281`).
- A criterion left open can already be settled without being met: an unticked criterion with a `Residual:`
  line passes `all_met` and `impl_review_clean` (`internal/gate/gate.go:150-154`, `:228-234`).
- Ship already has one step that works on a merged document from a documentation branch, the follow-up review
  (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, Follow-up review after merge). The closing step follows its
  shape.

Native feature check: this gives no agent harness a new capability. It changes two answers of the binary and
one skill.

## Scope

In scope:

- The binary: a landed state computed by `internal/fresh`, used by `impl_review_fresh` and
  `on_feature_branch_if_set`, and reported by `fresh` and `next`.
- Ship: a closing step for a landed `in-progress` document. Resume: reporting the landed state and naming that
  step.
- The CLI reference and the statuses and gates concept page.

Out of scope, by name:

- Continuing implementation on a landed feature. `next` may still answer `implement`, `tasks` or `review` for
  it; this feature only adds the landed fact to the reason. Choosing a new branch for more work stays the
  owner's decision, as today.
- A new implementation review after landing.
- Not handled: a feature landed by fast-forward or rebase, where the reviewed commit is on the default branch's
  first-parent history itself. No merge commit separates the feature's work from later work, so today's
  comparison applies and such a feature completes only when no covered path changed since its review.
- Not handled: a feature landed by squash. The reviewed commit is not on the default branch, and the review
  stays `commit-unreachable` as today (`internal/fresh/fresh.go:226-232`).
- Not handled: a landing merge commit with more than two parents. Today's comparison applies.
- Any change to the rules block in the conventions, to the status list or to the `branch` field's meaning.
- Closing the eight documents listed in Background. That is separate work after this ships.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Landed | The latest implementation review's commit R is an ancestor of the default branch commit D that `fresh` already resolves, R is not on D's first-parent history, and the landing commit is an ancestor of `HEAD` |
| Landing commit | The oldest commit L on D's first-parent history from which R is reachable, when L has exactly two parents |
| Closing step | Ship's step that settles a landed `in-progress` document's open criteria and sets `complete` |

### Finding the landing commit

`internal/fresh` computes it in a new file beside `inherited.go`, with the existing `gitcmd.Git`:

1. R is the resolved commit of the latest implementation review, as `state` resolves it today
   (`internal/fresh/fresh.go:217-225`). With no implementation review, or one that is dirty or unreachable,
   the feature is not landed.
2. D is `computer.branch`, the default branch's commit. If R is not an ancestor of D, the feature is not
   landed.
3. L is the last line of `git rev-list --first-parent --ancestry-path R..D`. If R is itself in
   `git rev-list --first-parent D`, or L does not have exactly two parents, the feature is not landed.
4. If L is not an ancestor of `HEAD`, the feature is not landed. A checkout that predates the landing keeps
   today's answers.

Any Git failure in these steps other than a plain "no" makes the feature not landed and adds no finding. Not
landed always means today's behaviour, so every fallback is the stricter answer.

### The landed comparison

For a landed feature, `impl_review_fresh` replaces the diff from R to `HEAD` with this rule. P is L's first
parent, the default branch just before the landing.

1. Compute the merge of R and P with the same `git merge-tree --write-tree` call, scratch object directory and
   disabled merge drivers that the inherited comparison uses (`internal/fresh/inherited.go:38-60`).
2. A covered path counts when that merge reports a conflict for it, or when the merged tree and L's tree differ
   in it.
3. The version-only exemption applies between R and L as it applies between R and `HEAD` today.
4. Nothing after L counts.

A feature that changed nothing after its review except merging the default branch and editing its own document
gives no counted path. A commit the feature made after R, an edit made in the landing merge itself and a
dropped default-branch change all make L differ from the clean merge of R and P, and count. When the merge
cannot be computed, for the reasons the inherited comparison already lists (Git older than 2.38, no scratch
directory, an unexpected exit), every covered path that differs between R and L counts.

The baseline check is unchanged: a document whose normative baseline differs from the one at R is still
`baseline-changed`. The spec review's state and the acceptance check are unchanged.

`feature_tree_clean` is unchanged: uncommitted covered changes in the working tree still fail it.

### The branch condition

For a landed feature, `on_feature_branch_if_set` holds on any branch. The feature branch's lifetime ends with
the merge (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, After an authorized merge), so no checkout can be on
it. For a feature that is not landed the condition is unchanged.

### Output

- `fresh` adds `landed` to its data: `null`, or an object with `commit` (L, full ID) and `reviewed` (R, full
  ID). The JSON schema under `schema/` gains the field. Existing fields keep their meaning; for a landed
  feature `implementation_review.inherited` lists the covered paths that differ between R and L and do not
  count.
- `next` appends ", and the feature landed at `<L, 7 characters>`" to its `reason` when the feature is landed.
  Its `action` comes from the rules as today. With both conditions changed, a landed document whose criteria
  are all settled and whose review is current answers `ship`.
- `gate` needs no new output: its findings already quote each failing condition's reason.

### The closing step in ship

A new section in `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, after "After an authorized merge". It applies
when ship is invoked on an `in-progress` document for which `fresh` reports `landed`, and ship runs it right
after an authorized merge it performed when the merged document is still `in-progress`. Like the follow-up
review, it needs no feature writer entry, because the feature's writing is over. Its authority is an explicit
ship request or the owner's approval of that merge; "continue", a resume or an issue's text covers nothing.

1. Run `git fetch origin <default branch>`, then `vh-adlc fresh <doc>` and `vh-adlc gate complete <doc>` from a
   checkout of the remote default branch, and quote both.
2. If the gate fails on anything other than `all_met` or a criterion that `impl_review_clean` names as lacking
   a residual, report the conditions and stop. A stale review or a changed baseline is not settled here.
3. If criteria are unsettled, ask the owner one question that lists each with its latest verdict and offers,
   per criterion: a residual naming an existing issue, a residual with a new issue (shown as a preview, filed
   with `bun scripts/labels/cli.ts file --operation follow-up` as the follow-up review files its issues), or
   leave it open. If any criterion is left open, change nothing and report the feature as landed and open.
4. Make one temporary worktree on a new branch `docs/close-<slug>` from the remote default branch, or on that
   branch when a rerun finds it. Write the residual lines, run `vh-adlc gate complete <doc>` again, and on a
   pass set `status: complete` and the `status_description`, run `vh-adlc lint`, and make one
   documentation-only commit whose message carries the gate's line. On a fail, commit nothing, remove the
   worktree and report.
5. Push the branch and open its pull request, or update the existing one. The body says `Closes #N` only when
   no criterion has a residual, otherwise `Refs #N`. Remove the temporary worktree. Never push to the default
   branch and never merge; the pull request merges under the Merge row of `references/authority.md`.
6. Then run the follow-up review step as ship does for any merged `complete` document.

Concurrent runs: two sessions closing one feature use the same branch name, so the second finds the branch and
adds to it or finds nothing to add. A rerun after a partial run asks only about criteria still unsettled.
Rollback is reverting the documentation commit; nothing else is written.

### Resume

`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` reports the landed commit when `fresh` gives one. When `next`
answers `ship` for a landed document, resume names the closing step and stops for the owner's ship request, as
it does for any `ship` answer (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:57`). When `next` answers
anything else for a landed document, resume says that the feature landed with work left and puts the choice to
the owner: close it with residuals through ship, or continue it on a new branch.

### Compatibility

The change loosens two conditions only in a state where both always failed, so no document that passes a gate
today fails it afterwards. An older binary on a landed document keeps today's answers. Nothing breaks for an
existing user, so no operator action is recorded. The plugin version and the locked binary move as for any
binary change.

## Acceptance Criteria

- [ ] AC-01: For a feature landed by a two-parent merge commit, a later default-branch commit that changes a
      covered path leaves its implementation review current.
- [ ] AC-02: For the same feature, a covered path the feature changed after its reviewed commit and before the
      landing makes the review stale with `covered-changed`.
- [ ] AC-03: For the same feature, a covered path that the landing merge commit itself changed beyond the clean
      merge makes the review stale with `covered-changed`.
- [ ] AC-04: A landed `in-progress` document whose criteria are all ticked with evidence or residualised passes
      `gate complete` from a branch that is not the document's `branch`, and `next` answers `ship` with the
      landed commit in its reason.
- [ ] AC-05: A document whose reviewed commit is not on the default branch gets the same `fresh`, `gate` and
      `next` answers as the binary before this change.
- [ ] AC-06: A feature landed by fast-forward, and one whose landing commit has three parents, get the same
      answers as the binary before this change, and `fresh` reports `landed` as `null`.
- [ ] AC-07: A landed document whose normative baseline changed after the reviewed commit fails
      `gate complete` on `impl_review_fresh` with `baseline-changed`.
- [ ] AC-08: `fresh` reports the landing commit and the reviewed commit under `landed`, and its output
      validates against the schema.
- [ ] AC-09: Ship invoked on a landed `in-progress` document with one unsettled criterion asks the owner one
      question and, after a residual answer, leaves a `docs/close-<slug>` branch whose single commit adds the
      residual line and sets `complete`, with nothing pushed to the default branch.
- [ ] AC-10: When the owner leaves a criterion open, the closing step creates no branch, worktree, commit or
      issue.
- [ ] AC-11: Resume on a landed `in-progress` document reports the landed commit and names the closing step.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | `internal/fresh` tests on a `testrepo` repository: a feature branch reviewed at R, merged with `git merge --no-ff`, then (1) a later default-branch commit to a covered file, (2) a feature commit to a covered file between R and the merge, (3) a merge commit amended to change a covered file. Expect `Stale` false, true, true |
| AC-04 | `internal/gate` test: the complete fixture landed by merge, the feature branch deleted, `HEAD` on a branch `docs/close-x`. Expect `gate complete` pass and `next` action `ship` with `landed at` in the reason |
| AC-05 | The existing `internal/fresh`, `internal/gate` and `internal/next` suites and the golden outputs under `cmd/vh-adlc` pass unchanged |
| AC-06 | `internal/fresh` tests: a fast-forward landing and an octopus landing. Expect `landed` nil and the same `Stale` and `Reasons` as a run with the landed code path disabled |
| AC-07 | `internal/gate` test: the landed fixture with one criterion's text edited after the merge. Expect `impl_review_fresh` failing with `baseline-changed` |
| AC-08 | `cmd/vh-adlc` schema test on the `fresh` output of the landed fixture |
| AC-09 | A new scenario in `tests/vh-adlc/scenarios/run.ts`, `close.one-residual`: a real ship run on a landed fixture with a local Git remote and the `gh` stand-in, answered with a residual naming an existing issue. Pass: the remote has `docs/close-<slug>` with one commit whose diff adds one `Residual:` line and changes `status` and `status_description` only, the default branch ref is unchanged, the stand-in recorded one open pull request and no merge call, and the session asked exactly one question |
| AC-10 | The same scenario, `close.left-open`, answered "leave it open". Pass: the remote's refs, the stand-in's issues and pull requests, and the checkout's branches and worktrees equal the start |
| AC-11 | A scenario `close.resume`: one resume turn on the landed fixture. Pass: the reply contains the landed commit's 7-character ID and names ship's closing step. Must fail: a reply that says nothing is left, or that asks which branch to check out. A test in `tests/vh-adlc/lifecycle/` also requires the resume skill and the ship skill to contain the closing step's heading |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [michielvha/vh-adlc pull requests](https://github.com/michielvha/vh-adlc/pulls?q=is%3Apr+is%3Amerged): the
  merged state of the eight in-progress documents' pull requests.
- [git-rev-list documentation](https://git-scm.com/docs/git-rev-list): `--first-parent` and `--ancestry-path`
  as used to find the landing commit.
