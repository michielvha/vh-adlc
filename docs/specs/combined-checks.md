---
status: planned
status_description: "Accepted by the owner on 2026-12-25; tasks written. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "Several reviewed changes that are not features can share one run of their remaining full checks on one combined branch and land together, and when that run fails the change behind the failure is found and left out without redoing the others' reviews."
covers:
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/references/maintenance-record.md
  - plugins/vh-adlc/references/orchestrate.md
  - tests/vh-adlc/combined-checks.test.ts
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Combined checks for reviewed changes

A written procedure for putting several reviewed small changes on one branch, running their remaining full
checks once, finding the change behind a failure with Git's own bisect, and landing the rest as one unit.

## Context

### Owner summary

When many small fixes are ready at the same time, each one runs the full checks by itself and waits for a
shared machine. An adopter's operator reported ten reviewed branches with about nineteen heavy jobs queued,
each an hour or more. They were combined on one branch by hand and the checks ran twice instead. Only a
shared changelog data file conflicted. The combined run failed in four tests, all from one branch, which
was taken out while the other nine went on. This repository did the same once, for four changes to the
review route.

That worked, and nothing in the procedures says how to do it or what must hold for the result to be
trusted. Done wrong it is risky: members landed one by one after a combined pass were never checked as
landed, and a conflict resolved by hand on the combined branch is code nobody reviewed.

This feature writes the procedure down in four steps, in the lifecycle reference beside bounded
maintenance. Admit: only changes that are not features, each with a current review of the exact head that
is merged; a stack of branches counts as one member. Members that change the same file are combined only
after a reviewer has read the combined result for that overlap. Build: one merge commit per member on a branch cut
from a pinned default-branch commit, with a conflict accepted only in a file the project procedure names
as shared and settles by a fixed recipe. Verify or rebuild: the remaining full checks run once on the
combined head; on a failure Git's first-parent bisect names the member, which is left out, and the checks
run again on the rebuilt branch. Land: one pull request by merge commit, with the authority each of its
steps needs, and no member merged by itself on the combined result.

Two things you should know. A combined run is evidence for the combined head only: a member's record points
at it and never presents it as a pass of the member's own head. And combining is used only where you, or a
line in the project procedure, allowed it for that kind of change; the procedure grants no authority to
push, merge or close anything.

There is no new command. What the written rule leaves unsolved is typing the Git lines by hand; a test runs
the reference's own command blocks on a scratch repository, so they cannot drift into commands that do not
work, and a helper script is listed as deferred.

Nothing is built; the checks in the Test Plan are planned. One advisory review of record has run (R-1, 9
should-fix and 2 nit) and is applied. Accepting this document authorises implementing it on a feature
branch; merging and releasing stay separate. There is no question for you.

### Background

Harm: machine hours and waiting. Each small change that runs the full checks alone holds an exclusive
resource for the length of the run, and the queue grows with the number of sessions. In the reported case
the combination removed about seventeen full runs. Done without rules, the saving can cost the thing the
checks are for: knowing that what landed was checked.

The simplest alternative without machinery is this document: a procedure in the reference. A helper that
builds the branch and names the failing member would save typing and nothing else, because Git already
merges and bisects. A merge queue on the forge is the native feature for this where the checks run in
hosted CI; it does not apply where an adopter runs its checks locally, which is the case that produced the
queue.

Measured at `740b8bba`, and reported by an adopter's operator for 2026-12-25:

- Bounded maintenance completes a task locally "only after required checks were observed and a current
  independent review has no open findings", and "authorizes no push, PR, merge or live action"
  (`plugins/vh-adlc/references/lifecycle.md:146-207`). Nothing there or in the orchestration reference
  describes combining tasks, and a task whose remaining check is a full run cannot be complete before that
  run.
- The same reference already separates aggregation from authored work for dependency updates: "pure
  selected bot aggregation" keeps the consumer's flow, and authored repairs need "independent review ...
  before publication" (`plugins/vh-adlc/references/lifecycle.md:210-216`).
- The authority table gives bounded maintenance its local edits on "the owner's explicit maintenance
  request", keeps merge under "separate approval for that exact action", and lists every condition of a
  contract-verified merge, the operator's semantic checks included
  (`plugins/vh-adlc/references/authority.md:18`, `:31`, `:78-100`). An orchestrator's grant holds no branch
  or publication write (`:39`).
- "One PR per feature or child feature" and "Feature PRs land by merge commit or fast-forward, never squash,
  so the commits its Review Log cites stay reachable" (`conventions/delivery.md:102-103` at
  `vhco-pro/docs@6be2e061`).
- "Every applicable rung must pass at the commit being pushed or delivered; a result recorded at another
  commit does not count" (`plugins/vh-adlc/references/loop-settings.md`, Verification rungs).
- The orchestration reference keeps "one queue per exclusive resource" (`plugins/vh-adlc/references/orchestrate.md:110`)
  and already uses the word batch for sessions started together (`:18`), so this document says combined
  check and combined branch.
- This repository's own precedent is a maintenance record that combined four changes "so they share one CI
  run and one review", merged "each with a merge commit", listed its conflict edits, required a review at
  the combined head because some fixes had none of their own, and landed "with a merge commit, after the
  owner approves it" (`docs/internal/maintenance/batch-review-route.md`, Definition).
- Reported: ten reviewed branches, about nineteen queued heavy jobs replaced by two runs, one conflicting
  file (shared changelog data), four failing tests from one branch, nine members landed.
  Three of the ten were a stack, and several others changed the same handler and route files. The reviewer
  that had cleared each member read the merged result of those files for dropped or doubled guards, lock
  order and rules that disagree.
- On Git 2.56.1, in a scratch repository with three member branches merged with `git merge --no-ff` onto a
  branch, the second member adding a file that makes a check script fail: `git bisect start --first-parent
  <head> <base>` followed by `git bisect run` stopped at the second member's merge commit, whose second
  parent is that member's head, and `git bisect reset` returned to the branch with no bisect left active.
  `git bisect reset -q` is rejected.

Native feature check: this gives no agent harness a capability. It uses Git's merge and bisect as they are.

## Scope

In scope:

- A section "Combined checks" in `references/lifecycle.md` with the four steps in Design and the two command
  blocks they rest on.
- A short part of `references/maintenance-record.md` on the combined record and the pointer in a member's
  record.
- One required sentence in `references/orchestrate.md` and one field of its project procedure list.
- A test that runs the reference's command blocks on a scratch repository, a structure check, and one
  written walkthrough.
- Both plugin manifests' version.

Out of scope, by name:

- Features. A feature keeps its own branch, review and pull request, and is never a member.
- A helper script or command, and any change to the rung runner or the gates.
- A forge merge queue and hosted CI.
- Any authority. The procedure says which existing authority each step needs.
- A new review of any member. The combination read looks only at files several members changed.
- Not handled: a failure that bisect cannot pin on one member. The procedure then tries leaving members out
  one at a time, and when that does not settle it the combined check ends unresolved and its members run
  alone.
- Not handled: a check that fails by chance. A failure that does not repeat is recorded and the full run
  repeated; nothing detects a flaky check.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Member | A change that is not a feature, on its own branch, with a current independent review of its exact head that has no open finding, that has passed every check its repository requires of the change by itself |
| Stack | Branches of which each contains the one before. A stack is one member, by its tip, when every branch in it has a current review of its own head with no open finding |
| Combination read | An independent reviewer's read, through the repository's implementation review route, of the files that several members changed, as they stand at one exact combined head: whether a guard was dropped or doubled, whether lock order still holds, and whether rules now disagree. It is not a review of the members |
| Remaining checks | The full checks the repository allows a combined run to supply for its members: every applicable completion-stage verification rung, or without rungs the commands its `AGENTS.md` names for a change before it lands |
| Combined branch | A new branch cut from one pinned default-branch commit, holding one merge commit per member |
| Shared file | A file the project procedure names as appended to by every change or as generated, together with a fixed recipe that settles a conflict in it and keeps every side's entries |

### Admit

A combined check is used only for a kind of change for which the owner, or the project procedure's
`Combined checks` field, allows it. That field is plain text in the `## Orchestration` list: which kinds of
change may share one run of which checks.

A change joins only as a member. Membership does not waive any check the repository requires of the change
by itself, and it does not make the change complete: its remaining checks are the ones the combined run
supplies. A stack joins as one member, by its tip. `git diff --name-only` of each member against the pinned
base shows before the build which files outside the shared files several members change. Such members are
combined only with a combination read of those files, made after the build; without one they are kept
apart, and one of them waits for the next combined check or runs alone. A member whose head moves after
admission leaves; it may join again with its new head once that head is reviewed.

### Build

One session builds, in a clean worktree of its own with no operation in progress. Member branches and their
worktrees stay with their owners and are never written.

```sh
test -z "$(git status --porcelain)"
git fetch origin "$default_branch"
base=$(git rev-parse "origin/$default_branch")
git switch -c "$combined_branch" "$base"
for head in $member_heads; do
  if git merge-base --is-ancestor "$head" HEAD; then echo "already included: $head" >&2; exit 1; fi
  git merge --no-ff --no-edit "$head"
  test "$(git rev-parse HEAD^2)" = "$head"
done
```

The block stops at the first line that fails. Every merge must add exactly one commit whose second parent
is the member's reviewed head; a head that is already reachable is not a member. Nothing is squashed,
cherry-picked or rebased, so every reviewed commit stays reachable from the combined branch. Hooks run as
they do for any merge.

A merge that stops on a conflict is completed only when every conflicted path is a shared file: the session
applies that file's recipe, commits the merge, and records the resulting change to the file. A conflict
anywhere else, or one whose recipe needs a judgement, is ended with `git merge --abort`, and that member is
left out. The combined branch holds merge commits and recorded recipe results, and nothing authored. A fix
goes onto the member's own branch, gets that member's review and enters through a new build.

Before the checks run, the session reads what each merge brought in, `git diff <merge>^1 <merge>`, and
compares its paths with the member's own. A path no member's review saw ends the build for that member.
For every file several members changed, it dispatches the combination read at the combined head and
records the reviewer, that head, the files and the result. A read that finds the combination unsound names
the member to leave out, and the build starts again without it. Where the repository requires a review of
what lands, the combined head gets that review too; the members' own reviews are not repeated.

An interrupted build is ended with `git merge --abort` in that worktree, and the build starts again on a
new branch name.

### Verify or rebuild

The remaining checks run once at the combined head, in a clean worktree at that commit. The result is
evidence for that commit and for no other: a rebuilt or reordered branch starts over.

On a failure the session reduces it to a command that runs only the failing checks and exits 0 on a pass,
125 when it cannot run at a commit, and anything else on a failure. It confirms that this command passes at
the pinned base. If it does not pass there, the failure is not a member's and the combined check stops.
Then:

```sh
if sh -c "$failing_check"; then echo "the failure did not repeat" >&2; exit 1; fi
git bisect start --first-parent "$combined_head" "$base"
git bisect run sh -c "$failing_check"
suspect=$(git rev-parse refs/bisect/bad^2)
git bisect reset
echo "suspect: $suspect"
```

A failure that does not repeat at the combined head is recorded as not repeated and the remaining checks
run again in full; a rerun of only the failing checks never turns a failed run into a pass. Otherwise
`--first-parent` makes the bisect step over the merge commits only, so the commit it ends on is one
member's merge and its second parent is that member's head. The session builds again without that member,
on a new branch from the same base, and runs the remaining checks in full at the new head. A combination
read stays valid for the rebuilt branch when the members it covered are all still in, with the same heads,
and `git diff <read head> <new head> -- <those files>` prints nothing, or the reviewer confirms it; otherwise
it is made again. When the rebuilt
branch fails the same checks, the suspect was wrong: the session leaves members out one at a time, and when
that does not settle it, it ends the combined check as unresolved and the members run alone.

### Land

The combined branch lands as one pull request by merge commit. Pushing it, opening the pull request,
merging it and closing a member's own pull request each need the authority `references/authority.md` gives
for that action; the contract-verified route applies only when the combined pull request meets every one of
its conditions, the operator's semantic checks included. No member is pushed for delivery or merged by
itself on the strength of the combined result.

Nothing is committed to the combined branch after the checked head. The result goes into the pull request's
description. After the merge, the session that built the branch runs every applicable completion check at
the actual merge commit and records it; until that passes, delivery is not verified. When the default
branch moved before the merge, the earlier result still belongs to the checked head, and the repository's
own rule for a branch that is behind decides whether a new build and run are needed first.

### The record

The combined check has one record under the repository's maintenance location, written when it is built and
completed after the merge on the default branch. `references/maintenance-record.md` gains a short part that
says it lists: the pinned base in full; each member with its branch, its reviewed head in full and where
its review is stored, in merge order; each shared-file conflict with its recipe and the resulting change;
each combination read with its reviewer, head, files and result; each member left out and why; the checked combined head with the result of the remaining checks; and the
actual merge commit with the result of the checks run there. The same part says that a member's own record
gains one line pointing at the combined record, as append-only bookkeeping, that the combined record is no
review and replaces no member's record, and that its result is never quoted as a pass of a member's head.

### Required sentences

Stated exactly in the orchestration reference, on one line, under the section its heading names.

**Admission** (`## Admission`):

- S-98: When changes that are not features wait in one exclusive resource's queue and the owner or the project procedure's `Combined checks` field allows a combined check for them, the orchestrator may have one sub-session build and verify it as `references/lifecycle.md` (Combined checks) describes, in a worktree of its own, and the combined check then holds one place in that queue in their stead.

The orchestrator admits that sub-session like any other and records the combined check and its members in
the workstream ledger. It builds nothing itself, and S-98 grants no push, pull request or merge.

### Compatibility

Nothing breaks for an existing user. The procedure is optional: a change may still run its full checks and
land by itself, and without the owner's word or the `Combined checks` field nothing is combined.

## Acceptance Criteria

- [ ] AC-01: The lifecycle reference has a Combined checks section with the four steps Admit, Build, Verify
      or rebuild and Land, and the two command blocks Design gives.
- [ ] AC-02: Run as written on a repository with three member branches, the reference's build block produces
      a combined branch with one merge commit per member whose second parent is that member's head, and
      leaves the member branches unchanged; on a checkout with an uncommitted file it stops before creating
      the branch.
- [ ] AC-03: Run as written when one member makes a check fail, the reference's second block reports that
      member's head, returns to the combined branch and leaves no bisect active; and a combined branch built
      again without that member passes the check.
- [ ] AC-04: A reader who follows the section through a case with a stack, two members that change one file,
      a member whose head moved, a conflict in code, a failing member and a rebuild reaches the outcomes
      Design gives, and finds nothing in the section
      or the record part that lets a combined result count as a pass of a member's own head or lets a member
      land by itself.
- [ ] AC-05: The maintenance record reference describes the combined record with the seven items Design lists
      and the pointer line in a member's record.
- [ ] AC-06: The orchestration reference states S-98 exactly, on one line under Admission, and its project
      procedure list has the `Combined checks` field.
- [ ] AC-07: Both plugin manifests carry the same version, and it differs from the version on the default
      branch before this change.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | A case in `tests/vh-adlc/check.test.ts` that finds the section in the reference, its four step headings in order, and two fenced `sh` blocks, the first holding a `git merge --no-ff` line and the second a `git bisect start --first-parent` line. It fails on the file at `740b8bba` and on a copy with a step heading removed |
| AC-02 | `tests/vh-adlc/combined-checks.test.ts` extracts the first block from the reference and runs it with `bash -eu` in a temporary clone of a bare repository with a default branch and three member branches that each add one file, as `tests/vh-adlc/docs-drift/authority.test.ts` runs a reference block. Expect exit 0; three commits on the combined branch's first-parent history above the base; for each, `HEAD^2` of that merge equal to the member's head; and `git for-each-ref` for the member branches unchanged. A second run in a clone with an untracked file expects a nonzero exit and no combined branch |
| AC-03 | The same file runs the second block on the branch AC-02 built, where the second member's file makes a check script exit 1. Expect the printed suspect equal to the second member's head, the current branch equal to the combined branch, no `BISECT_LOG` in the Git directory, and a branch built with the first block from the first and third members passing the script. One more run with a check script that passes expects a nonzero exit and the message that the failure did not repeat |
| AC-04 | A written walkthrough by the implementation reviewer, recorded in its evidence, on the reference at the reviewed commit. It reads the section and the record part for six cases and writes down the outcome the text leads to: three branches of which each contains the one before (one member, by its tip); two members that change the same source file (combined only with a combination read at the combined head, and after a rebuild that read holds only while those files are unchanged); a member whose branch gained a commit after admission (it leaves); a merge that conflicts in a source file (aborted, member left out); a combined run that fails in one member's tests (bisect, rebuild without it, full run again at the new head); and the same after the default branch moved (the result stays with the checked head). It fails when any outcome differs from Design, and when any sentence lets a combined result stand for a member's own head or lets a member be merged by itself |
| AC-05 | A case in `tests/vh-adlc/check.test.ts` on the new part of `references/maintenance-record.md`: it names the pinned base, the members' reviewed heads, the conflicts with their recipe, the combination reads, the members left out, the checked combined head and the merge commit, and the pointer line. It fails on the file at `740b8bba` and on a copy that omits the checked combined head |
| AC-06 | In the same file: this document's list parsed by `sentencesFrom` holds exactly S-98 under the Admission marker; `misspelledSentences` returns none for it in the reference; a copy with S-98 moved under another heading, and one with it wrapped over two lines, each report it; and the project procedure list check expects one more field, `Combined checks` |
| AC-07 | A case in the same file that reads both manifests, expects equal versions, and compares them with `git show origin/main:plugins/vh-adlc/plugin.json`, failing when that base cannot be read or the versions are equal |

## Tasks

Build order across the five loop features accepted on 2026-12-25, because several edit the same files. Two
lanes can run side by side: withheld review records and then run records for implementation reviews (both
edit `cli.ts`, the review protocol, the reviewer's instructions, the review skill, the reviews concept page
and the pins); and the orchestration relay and stop rules and then combined checks (both edit the
orchestration reference and its sentence checker). Landing documents can be built beside either lane; it
shares only `references/authority.md`, the spec skill and `tests/vh-adlc/check.test.ts` with them, in other
sections. Merge order: landing documents, orchestration rules, combined checks, withheld review records,
run records. Every feature takes the next plugin version above the default branch when it merges it in, and
`tests/vh-adlc/check.test.ts` is merged by hand each time.

- [ ] T1 `tests/vh-adlc/combined-checks.test.ts` - failing cases that extract the two command blocks from the lifecycle reference and run them on a temporary clone: the build with three members, the refusal on an unclean checkout, the suspect for a failing member, the return to the combined branch with no bisect active, the rebuilt branch passing, and the message when the failure does not repeat; they fail because the section does not exist (AC-02, AC-03)
- [ ] T2 `tests/vh-adlc/check.test.ts` - failing checks: the section's four step headings and two `sh` blocks, the record part's items and pointer line, this document's S-98 read by `requiredSentences()` with the exact-line, moved and wrapped cases, and one more field in the project procedure list (AC-01, AC-05, AC-06)
- [ ] T3 `plugins/vh-adlc/references/lifecycle.md` - the Combined checks section with Admit, Build, Verify or rebuild and Land and the two command blocks as Design gives them; T1 and the section check of T2 pass (AC-01, AC-02, AC-03, AC-04)
- [ ] T4 `plugins/vh-adlc/references/maintenance-record.md` - the part on the combined record with its seven items, the pointer line in a member's record and what the record is not; its check of T2 passes (AC-05)
- [ ] T5 `plugins/vh-adlc/references/orchestrate.md` - S-98 under Admission and the `Combined checks` field of the project procedure list; the rest of T2 passes (AC-06)
- [ ] T6 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - the case that compares both manifests with the default branch's, unless the orchestration rules feature already added it, then both manifests at the next version; the case passes (AC-07)

## Open Questions

None.

## Deferred

- D-01: A helper that builds the combined branch from a list of members and reports the member behind a failing check, for when the written commands are seen to be typed wrong. From: author cut. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `0261616d` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 9 should-fix, 2 nit. |
| 2026-12-25 | R-1 | spec | `a7751e43` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, rules 2 and 8; The orchestration sentence
EVIDENCE: S-98 lets the orchestrator assign a combine job based on queue state alone. `references/authority.md:18,29-39` grants scoped local maintenance on the owner's request, gives orchestration no general write or publication authority, and separates merge from other remote actions. The handoff at `authority.md:268-290` is for resuming the same feature, not taking over workers' maintenance branches. Rule 8's class and merge-check shorthand also omits the semantic checks and current restrictions in `authority.md:83-100`.
PROPOSAL: Make S-98 a queueing pointer for a batch already authorized by the owner or an applicable existing grant; assign one worker to a separate batch worktree and leave member branches and worktrees under their current owners. Require authority for the exact push, PR, merge and any member-PR closures; the contract-verified route must satisfy the full authority rule for the batch PR, not just pass the helper.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 and Test Plan
EVIDENCE: `tests/vh-adlc/check.test.ts:581-625` reads only `### Required sentences` and requires a section marker such as `**Admission** (` followed by the backticked heading. Simply registering this document, as the row directs, throws before it checks a correct reference: S-98 is under `### The orchestration sentence` with no marker. The normalized `missingSentences()` helper at lines 635-639 can also accept a wrapped or embedded copy, whereas `misspelledSentences()` at lines 660-663 checks exact lines.
PROPOSAL: Put S-98 in the existing required-sentence format and use the exact-line helper for the verbatim claim. Keep the removal case and show that a copy outside Admission or in a wrapped paragraph does not satisfy this text-presence check.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, rules 3 and 4; Owner summary
EVIDENCE: Rule 3 allows shared-file resolutions, but rule 4 treats their result as unauthored. A project recipe can still produce a new lockfile, omit a changelog entry or require a choice neither member reviewer saw. Even a conflict-free merge can change how two reviewed edits work together. `skills/vh-adlc-review/SKILL.md:41-55` fixes review to a particular commit; the cited `docs/internal/maintenance/batch-review-route.md` explicitly required a batch review and recorded combined behavior and conflict edits outside the individual reviews.
PROPOSAL: Have the batch worker inspect the merge result against the reviewed inputs, including clean merges. Permit only named, reproducible shared-file resolutions that preserve the reviewed changes; record and inspect the resulting delta, and leave the member out if resolution needs judgment or adds unreviewed behavior. Preserve any independent review the repository requires at the batch head without repeating unchanged member reviews.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, rule 6 and fenced commands
EVIDENCE: `origin/<default branch>` is a moving ref, and a fetched base is not necessarily good for the failing check. First-parent bisect searches prefixes between a known-good base and known-bad head; a check can fail on the base, disappear and return, or be unavailable on an earlier prefix. `scripts/loop/rungs.ts` distinguishes failed from not run, supports written procedures and treats exit 125 as failure, while `git bisect run` treats 125 as skip. Passing an aggregate rung command to bisect can also mistake a not-run result for a bad commit or a path-filtered no-op for a good one.
PROPOSAL: Pin the build base and bad head by SHA, observe the same runnable failure predicate pass on the base, and use bisect only when its results can distinguish pass, reproduced failure and unavailable. Confirm that removing the suspect resolves the failure; if the search is inconclusive, try removing members explicitly or stop with attribution unresolved, and always run all applicable checks on the rebuilt head.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, rule 2, fenced commands and Failure paths
EVIDENCE: `git switch -c` works from a clean detached checkout and refuses an existing branch name, but it can carry nonoverlapping dirty changes. If an agent continues after it fails, `git merge` operates on the branch already checked out. `git merge --no-ff` also succeeds without creating a commit when a selected head is already reachable, contrary to the one-merge-per-member mapping. Starting over on a new branch does not end an interrupted merge in the old worktree.
PROPOSAL: In an owned clean worktree with no operation in progress, fetch and pin the base, stop on a failed switch, and confirm each successful merge advanced the batch by one commit with the expected second parent; exclude already-reachable heads. On interruption, abort only the batch worker's own merge or reset its bisect before reusing the worktree; keep hooks enabled and leave member and shared branches untouched.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design, rules 5, 7 and 8; Failure paths; The record
EVIDENCE: Rule 5 correctly limits a pass to the batch head, and rule 8 correctly forbids landing members separately. But the record does not require the full base, checked head or final merge SHA, or give a member a pointer to its batch evidence. It also does not say where to write the result: committing the record afterward changes the head to be pushed. The document assumes an existing post-merge check even though `skills/vh-adlc-ship/SKILL.md:51-65` provides that path for features, which are excluded here. `conventions/testing.md` binds evidence to one commit, and the rung runner selects post-merge checks from the actual merge's first-parent diff.
PROPOSAL: Record the base, ordered reviewed heads, conflict resolutions, checked batch SHA and actual merge SHA; give each member a pointer to that record without rewriting its review or presenting the pass as standalone evidence. Keep evidence writes from changing the checked head, invalidate the pass for any rebuilt or reordered candidate, and name the worker who runs and records all applicable completion checks at the actual one-PR merge commit, with delivery unverified until they pass; if the base moved, keep the old result attributed to the old candidate and follow the repository's pre-merge requirements for the new base.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, rule 1 and Member glossary; Compatibility
EVIDENCE: The glossary requires observed focused checks and a current review before batching; the savings assume the full run can still be pending. At `references/lifecycle.md:182-201`, bounded maintenance is locally complete only after its required checks and review. If a repository requires full checks for each task's local completion, requiring finished members under the unchanged rule either repeats the checks or treats incomplete tasks as complete.
PROPOSAL: Define admission as reviewed and ready for combined completion checks, not necessarily locally complete. Say which checks a member must already have passed, and use batching only when the repository permits it to satisfy the remaining checks; it does not waive a required member-local check.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: AC-01 and AC-03; Test Plan
EVIDENCE: Both rows claim text presence, not procedure behavior. AC-01 names eight rules, but the checks omit rule 7 entirely; deletion can pass, and required phrases can coexist with a contradictory instruction. AC-03 can find all six items and the two disclaimers while the text still lets the operator attribute a batch result to individual heads. Neither criterion requires exact prose, so a pattern can also reject a correct paraphrase if the must-pass set contains only the draft wording.
PROPOSAL: Keep automated checks for stable text or structure and give any prose patterns explicit acceptable variants. Add one written walkthrough with observable outcomes that exercises member-head drift, rejected conflicts, rebuild and fresh verification, and correct attribution in the batch and member records.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: AC-02 and Test Plan
EVIDENCE: The three-file fixture proves real Git outcomes for one clean graph, not that the procedure stops safely or makes the right delivery decision. The row promises any removed line fails, but deleting `git bisect reset` can leave the listed assertions green if the rebuild switches branches and the fixture never checks the restored checkout or bisect state. A line-count or literal-command assertion would instead reject equivalent Git commands that satisfy the claimed behavior. `tests/vh-adlc/docs-drift/authority.test.ts:97-113` provides prior art for running a reference block and asserting preserved Git state.
PROPOSAL: Execute the reference block in the disposable fixture and assert the parent mapping, the reported bad merge, reset to the original batch branch with no active bisect, and unchanged member refs. Assert that the rebuilt batch excludes the bad head and passes the fixture check; use observable outcomes, not a prescribed number of lines, and cover one failed build precondition without turning the test into a second implementation of the procedure.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: AC-05 and Test Plan
EVIDENCE: The manifest check at `tests/vh-adlc/check.test.ts:175-185` proves version format and parity; the check at lines 232-239 proves inequality only when it sees a package delta and can read the baseline manifest. It can return without making that comparison and does not prove an increase if “new” means a bump.
PROPOSAL: State the intended version rule and compare both manifests against the fetched pre-change baseline in a check that confirms the comparison ran. Keep this as metadata evidence, separate from the procedure.

FINDING: F-11
KIND: judgement
SEVERITY: nit
WHERE: Background; Design, The rules and The orchestration sentence
EVIDENCE: The local queue example supports a written procedure, and the rules name no adopter-specific lane or host. Eight separately checked rules are not necessary: member admission and changed-head handling govern the same inputs, and conflict handling and the ban on batch edits govern the same merge step. S-98 also reuses “batch” where `references/orchestrate.md:18` already means a group of sessions admitted together.
PROPOSAL: Organize the procedure around admit, build, verify or rebuild, and land, each with a completion condition. Fold rules 1 and 7 together and rules 3 and 4 into Build; keep one orchestration pointer using “combined check” to distinguish it from an admission batch.

