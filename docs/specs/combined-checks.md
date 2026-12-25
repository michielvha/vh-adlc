---
status: draft
status_description: "Draft; one advisory spec review requested."
issue: null
goal: "Several finished, separately reviewed changes that are not features can share one run of the full checks and land together, and when that run fails the change behind the failure is found and left out without redoing the others' reviews."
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

A written procedure for putting several finished small changes on one branch, running the full checks once,
finding the change behind a failure with Git's own bisect, and landing the rest as one unit.

## Context

### Owner summary

When many small fixes are finished at the same time, each one runs the full checks by itself and waits for
a shared machine. In the largest adopter's workstream, ten reviewed branches had about nineteen heavy jobs
queued, each an hour or more. The orchestrator combined the ten on one branch by hand and ran the checks
twice instead. Only a shared changelog data file conflicted. The combined run failed in four tests, all from
one branch, which was taken out while the other nine went on. This repository did the same once, for four
changes to the review route.

That worked, and nothing in the procedures says how to do it or what must hold for the result to be
trusted. Done wrong it is risky: members landed one by one after a combined pass were never checked as
landed, and a conflict resolved by hand inside the batch is code nobody reviewed.

This feature writes the procedure down, in the lifecycle reference beside bounded maintenance. A batch takes
only changes that are not features, each already reviewed at the head that is merged. It is built from the
fresh default branch with one merge commit per member, so every reviewed commit stays reachable. A conflict
is accepted only in a file the project procedure names as shared or generated; any other conflict leaves
that member out. The checks run once on the batch head. When they fail, `git bisect --first-parent` over
the merge commits, running only the failing checks, names the member; the batch is built again without it
and checked again. The batch lands as one pull request by merge commit, under the strictest authority any
member needs, and no member is merged by itself on the batch's result. A batch that holds only reviewed
heads needs no review of its own; any authored edit in it does, so authored edits are not allowed there.

There is no new command. I asked what the written rule leaves unsolved: typing the merges and the bisect
by hand. A test runs the reference's own command lines on a scratch repository, so the procedure cannot
drift into commands that do not work. A helper script is listed as deferred.

Nothing is built; the checks in the Test Plan are planned and no review has run. Accepting this document
authorises implementing it on a feature branch; merging and releasing stay separate. There is no question
for you.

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

Measured at `740b8bba`, and reported by the operator of the largest adopter's workstream for 2026-12-25:

- Bounded maintenance completes a task locally "only after required checks were observed and a current
  independent review has no open findings", and "authorizes no push, PR, merge or live action"
  (`plugins/vh-adlc/references/lifecycle.md:146-207`). Nothing there or in the orchestration reference
  describes combining finished tasks.
- The same reference already separates aggregation from authored work for dependency updates: "pure
  selected bot aggregation" keeps the consumer's flow, and authored repairs need "independent review ...
  before publication" (`plugins/vh-adlc/references/lifecycle.md:210-216`).
- "One PR per feature or child feature" and "Feature PRs land by merge commit or fast-forward, never squash,
  so the commits its Review Log cites stay reachable" (`conventions/delivery.md:102-103` at
  `vhco-pro/docs@6be2e061`).
- "Every applicable rung must pass at the commit being pushed or delivered; a result recorded at another
  commit does not count" (`plugins/vh-adlc/references/loop-settings.md`, Verification rungs).
- The orchestration reference keeps "one queue per exclusive resource" and runs "one heavy job at a time on
  each exclusive resource" (`plugins/vh-adlc/references/orchestrate.md:110`).
- This repository's own precedent is a maintenance record that combined four finished changes "so they
  share one CI run and one review", merged "each with a merge commit" and landed "with a merge commit, after
  the owner approves it" (`docs/internal/maintenance/batch-review-route.md`, Definition).
- Reported: ten reviewed branches, about nineteen queued heavy jobs replaced by two runs, one conflicting
  file (shared changelog data), four failing tests from one branch, nine members landed.
- `git bisect start --first-parent` follows only the first parent of merge commits, so on a branch built from
  one merge per member it stops at a member's merge commit (Git 2.29 and later; checked on 2.56.1 with
  `git bisect -h`).

Native feature check: this gives no agent harness a capability. It uses Git's merge and bisect as they are.

## Scope

In scope:

- A section "Combined checks" in `references/lifecycle.md`, with the rules in Design and the command lines
  they rest on.
- The batch's record: what `references/maintenance-record.md` asks a batch's Definition to list.
- One required sentence in `references/orchestrate.md` that lets an orchestrator use the procedure for an
  exclusive resource's queue.
- A test that runs the reference's command lines on a scratch repository, and text checks.
- Both plugin manifests' version.

Out of scope, by name:

- Features. A feature keeps its own branch, review and pull request, and is never a member.
- A helper script or command, and any change to the rung runner or the gates.
- A forge merge queue and hosted CI.
- Reviews. A member keeps the review it has; the procedure asks for no new one and replaces none.
- Not handled: a failure that appears only in combination and that no single member causes alone. Bisect
  still names the first member at which the checks fail, that member is left out, and its session
  investigates against the batch.
- Not handled: a check that fails by chance. The rule is that a failure which does not repeat is recorded and
  the full run repeated; nothing detects a flaky check.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Member | A finished change that is not a feature, on its own branch, whose head has a current independent review with no open finding and whose own focused checks were observed |
| Batch | A branch built from the default branch's fetched tip by merging each member's reviewed head with one merge commit |
| Shared file | A file the project procedure names as generated or as appended to by every change, with how a conflict in it is settled |
| Full checks | The repository's completion-stage verification: every applicable verification rung, or without rungs the commands its `AGENTS.md` names |

### The rules

`references/lifecycle.md` gains a section, Combined checks, after Bounded maintenance, with these rules.

1. **Members.** Only a member as the glossary defines it joins a batch. A feature, a change still under
   review and a change with an open finding do not. Joining a batch changes nothing about a member's own
   record or review.
2. **Build.** One session builds the batch on a new branch from the freshly fetched default-branch tip, in a
   clean worktree, by merging each member's reviewed head with a merge commit, in an order it records. It
   never squashes, cherry-picks or rebases a member, so every reviewed commit stays reachable from the batch.
3. **Conflicts.** A merge that conflicts only in shared files is completed the way the project procedure
   says for those files, and the record lists it. A merge that conflicts anywhere else is aborted and that
   member is left out. Nothing is resolved by hand inside a batch.
4. **No authored edits.** The batch holds merge commits of reviewed heads and the listed shared-file
   resolutions, nothing else. A fix for a failure goes onto the member's own branch, gets that member's
   review, and enters through a new build. Because nothing in a batch is authored, the batch needs no
   independent review of its own.
5. **Check.** The full checks run once at the batch head, in a clean worktree at that commit. The result
   counts for that head only.
6. **A failure.** The session first runs the failing checks again at the batch head. If they pass, it
   records the failure as not repeated and runs the full checks again; a partial rerun never turns a failed
   run into a pass. If they fail again, it bisects the batch's merge commits with those checks, with the
   default-branch tip as good and the batch head as bad. The member whose merge commit Git names is left
   out: the session builds the batch again without it, on a new branch, and runs the full checks at the new
   head.
7. **A member that changes.** A member whose branch moves after its head was merged leaves the batch. The
   batch is built again without it, or with its new head once that head is reviewed.
8. **Landing.** A batch lands as one pull request by merge commit, under the strictest authority any of its
   members needs: the owner's approval, unless every member falls in one contract-verified class and the
   batch head passes that class's merge check. No member is pushed for delivery or merged by itself on the
   strength of the batch's result. Each member's own pull request, where it has one, is closed with a
   pointer to the batch's. The checks after the merge run once, at the batch's merge commit.

The section ends with the command lines the rules rest on, in one fenced block:

```text
git switch -c <batch branch> origin/<default branch>
git merge --no-ff --no-edit <member head>
git bisect start --first-parent <batch head> origin/<default branch>
git bisect run <failing checks>
git bisect reset
```

and one sentence each on what they do: the merge is repeated once per member; `--first-parent` makes the
bisect step over merge commits only, so the first bad commit it reports is one member's merge.

### The record

A batch is recorded like a bounded maintenance task, in one record under the repository's maintenance
location. `references/maintenance-record.md` gains a short part, A batch of reviewed changes, that says its
Definition lists: each member with its branch, its reviewed head in full and where its review is stored;
the order of the merges; each shared-file conflict and how it was settled; each member left out and why;
the full checks and their result at the batch head; and the landing. It also says what the record is not:
it is no review, and it replaces no member's record.

### The orchestration sentence

`references/orchestrate.md` (Admission) gains one required sentence:

- S-98: When several finished changes that are not features wait in one exclusive resource's queue, the orchestrator may have one sub-session combine them as `references/lifecycle.md` (Combined checks) describes, and the batch then holds one place in that queue in their stead.

The orchestrator admits that sub-session like any other and records the batch and its members in the
workstream ledger. It builds nothing itself.

### Failure paths

A build that is interrupted leaves a branch with some merges; the session builds again on a new branch
rather than continuing an unknown state. A bisect that is interrupted is ended with `git bisect reset`
before anything else. The default branch may move while the checks run: the result still counts for the
batch head, and the existing check at the merge commit covers what the forge merges.

### Compatibility

Nothing breaks for an existing user. The procedure is optional and changes no existing rule: a change may
still run its full checks and land by itself.

## Acceptance Criteria

- [ ] AC-01: The lifecycle reference has a Combined checks section that states the eight rules Design gives
      and holds the fenced command lines.
- [ ] AC-02: Run as written on a repository with three member branches, the reference's command lines build
      a batch whose first-parent history has one merge commit per member and from which every member's head is
      reachable; and when one member makes a check fail, the bisect commands report that member's merge
      commit as the first bad commit.
- [ ] AC-03: The maintenance record reference describes a batch's Definition with the six items Design
      lists, and says that the record is no review and replaces no member's record.
- [ ] AC-04: The orchestration reference states S-98 exactly, on one line under Admission.
- [ ] AC-05: Both plugin manifests carry the same new version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | A case in `tests/vh-adlc/check.test.ts` on the section. Must pass: text that limits members to reviewed changes that are not features; builds from the fetched tip with one merge commit per member; allows a conflict only in shared files and leaves the member out otherwise; forbids authored edits in the batch; counts the result for the batch head only; reruns the failing checks before bisecting and the full checks after a rebuild; and lands the batch as one unit by merge commit. Must fail: the file at `740b8bba`; a section that lets a member be merged by itself after the batch passed; one that lets a conflict in code be resolved in the batch; one that accepts a rerun of only the failing checks as a pass |
| AC-02 | `tests/vh-adlc/combined-checks.test.ts` reads the fenced block from the reference, fills its placeholders, and runs the lines in a temporary repository with a default branch and three member branches that each add one file, the second adding a file that makes a check script exit 1. Expect: three merge commits on the batch's first-parent history; `git merge-base --is-ancestor` true for each member head; `git bisect run` with the check script ending with the second member's merge commit as the first bad commit; and a batch built again from the first and third members passing the script. The test fails when a line of the block is removed or changed to one Git rejects |
| AC-03 | A case in `tests/vh-adlc/check.test.ts` on the new part of `references/maintenance-record.md`. Must pass: the six items and both statements. Must fail: the file at `740b8bba`; a part that omits the members' reviewed heads |
| AC-04 | The merged sentence check in the same file, with this document among those `requiredSentences()` reads, matches S-98 verbatim under Admission; a copy of the reference without it reports `["S-98"]` |
| AC-05 | The existing manifest and version-change checks in the same file, with `origin/main` fetched |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Deferred

- D-01: A helper that builds the batch branch from a list of members and reports the member behind a failing check, for when the written commands are seen to be typed wrong. From: author cut. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `0261616d` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 9 should-fix, 2 nit. |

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

