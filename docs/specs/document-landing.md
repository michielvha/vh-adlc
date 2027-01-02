---
status: planned
status_description: "Accepted by the owner on 2026-12-25; tasks written. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "A session whose documentation push loses a race to another session lands it by replaying its own commits, without repeating its commit hook, skipping a hook or asking the owner, and never rewrites a commit whose ID it has given to anyone."
covers:
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/scripts/loop/claim.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/loop/claim.test.ts
  - tests/vh-adlc/scenarios/run.ts
  - docs/user-guides/configuring-a-repository.md
---

# Plan: Landing documents on a moving default branch

The procedures say what to do when a documentation push is rejected because another session pushed first:
replay your own commits on the new tip and push again. They also say when a commit may no longer be
replayed, and how a conflict in a generated file is settled.

## Context

### Owner summary

The loop puts every feature document on the default branch until the feature is claimed: the draft, the
stored review, the revision, the acceptance row, the tasks and the claim. With several sessions at work the
branch moves between a session's commit and its push, and the push is rejected. The procedures then say to
keep the commit and ask you whether to open a pull request. Left to themselves, sessions fetched, hit a
conflict in a generated index that every document commit touches, regenerated it, committed again, waited
for the commit hook again, and found the branch had moved once more. The largest adopter reported 420
commits on its default branch in one day and a hook that runs for minutes. Several sessions ended up
skipping the hook to get a document in.

The first draft answered with a new command, a setting and automatic regeneration. The advisory review
asked what a plain rule would leave unsolved, and the answer is nothing that was observed: every failure
came from an instruction that was missing or wrong. So this is now a change to the procedures only, with a
one-line change to a message the claim command prints.

The rule: after a push that is rejected because the remote is ahead, fetch, rebase your own unpublished
documentation commits onto the new tip and push again, up to three times. Git replays a commit without
running its `pre-commit` hook, which I measured, so the hook's verdict on the document stands and a try
takes seconds. No command in the sequence may carry a flag that skips a hook. A push refused for any other
reason, a hook or branch protection, is reported and not retried. A conflict stops the landing, with one
exception: a file the project procedure lists as generated is rebuilt the way that procedure says.

Rebasing changes a commit's ID. The authority rules already forbid rewriting a commit a Review Log names.
This feature closes the gap before that: a commit is pushed before its ID is given to a reviewer, to you, to
an orchestrator or to a handoff, and a commit whose ID was given out is never rebased. The claim's recovery
step gets the same replay, followed by the gate again. The document also adds the guidance #145 asks for on
shared generated and append-only files.

It does not make a hook faster and does not regenerate anything by itself. Nothing is built; the checks in
the Test Plan are planned. One advisory review of record has run (R-1, 16 should-fix and 1 nit) and is
applied, mostly by cutting what the findings were about. Accepting this document authorises implementing it
on a feature branch; merging and releasing stay separate. There is no question for you.

### Background

Harm: a lost race costs a full hook run and a hand-made conflict resolution, on every document commit of
every session, many times a day in a busy repository. The cost made sessions skip the hook, which is the one
check those commits get. It grows with the number of sessions.

The simplest alternative without machinery is the one this document now takes: write the rule down. What the
rule alone leaves unsolved: a session can still type the sequence wrong, replay a commit it should not, or
misread why a push was refused, and nothing checks it. None of the observed failures was of that kind. The
first draft's `land` command would have checked those things; it is listed under Deferred with its condition.
For generated files, the adopter owns the fix: build the file at publish time, or list it with its rebuild
command in the project procedure.

Measured at `740b8bba`:

- "Until a feature document has a `branch` field, it is committed and pushed to the default branch"
  (`conventions/delivery.md:96-97` at `vhco-pro/docs@6be2e061`).
- The spec skill: "A rejected push is a partial result: keep the commit and ask whether to open a PR instead"
  (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:345`). The tasks skill says the same
  (`plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:83-84`).
- The claim refuses a worktree that is not at the fetched tip (`plugins/vh-adlc/scripts/loop/claim.ts:113`),
  commits, and on a rejected push reports the claim pending: "Retry from a worktree at the new tip"
  (`plugins/vh-adlc/scripts/loop/claim.ts:138`). The implement skill's recovery for "a claim commit that is
  local but not on `origin`" is "retry its push before anything else"
  (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:107`), which fails the same way while the remote is
  ahead.
- Git 2.56.1 does not run the `pre-commit` hook when a rebase replays a commit. In a scratch repository with
  a hook that appends a line to a log, one `git commit` left 1 line; `git rebase origin/main` with a conflict,
  resolved and finished with `git rebase --continue`, left 1 line; a second commit left 2; a clean
  `git rebase origin/main` left 2. Not measured: other hooks. A merge runs `pre-merge-commit` and
  `commit-msg`, and every push runs `pre-push`; the rule lets all of them run.
- "No operation rebases, amends, squashes or otherwise rewrites a commit that a Review Log row names, or any
  commit before it on that branch" and "Bring default-branch work in with `git merge`"
  (`plugins/vh-adlc/references/authority.md:137-140`). Nothing covers a commit whose ID was sent to a
  reviewer or the owner before any row names it.
- "when that commit exists only locally, push it first if the current operation may publish exactly that
  change" (`plugins/vh-adlc/references/loop.md:24`), which covers a link put to the owner and not a commit
  sent for review.
- Reported by the largest adopter, not checkable from this repository: `git log origin/main --since="24 hours
  ago"` on 2026-12-25 listed 420 commits, 238 of them documentation commits and 127 merge commits, and its
  briefs tell every spec session to land with the "index rebuilt". How many of those pushes lost a race was
  not counted.
- [#145](https://github.com/michielvha/vh-adlc/issues/145) asks that shared append-only and generated files
  stay out of `covers`, after two features needed a new review and acceptance in one day only because other
  sessions appended to such files.

Native feature check: this gives no agent harness a capability. Git itself offers `merge=union` in
`.gitattributes` for line-based append-only files, and the guidance names it.

## Scope

In scope:

- The landing rule in the authority reference, used by the spec and tasks skills in place of the pull
  request question.
- The ordering rule for giving out a commit ID, in the loop reference and the authority reference.
- The recovery step for a local claim commit in the implement skill, and the reason the claim command prints
  when its push is rejected.
- A `## Landing` section of the project procedure for generated files, described in the configuring guide
  with the guidance on shared generated and append-only files, which is the required item of #145, and the
  matching sentence in the spec skill's `covers` step.
- Both plugin manifests' version.

Out of scope, by name:

- A command or a setting. The claim command's behaviour does not change, only its message.
- Commits that touch anything but documentation. They go through a branch and a pull request as today.
- Feature branches. A claimed feature's document lands with its pull request.
- How long a repository's hook takes, and what it checks.
- A `vh-adlc lint` warning for a `covers` entry that names a shared file, the optional item of #145.
- Not handled: a repository that requires linear history and a commit that was given out before it landed.
  The rule then stops and reports; the ordering rule is what keeps this from happening.
- Not handled: a generated file that is stale after a replay with no conflict. Git's own merge of the file
  stands.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Own commits | The commits in `origin/<default branch>..HEAD` that this session made in this run, none of them a merge commit |
| Documentation commit | A commit that changes only paths the skip rule calls eligible: Markdown under the feature root, the onboarding files and the declared `skip_ci_paths` (`eligible` in `plugins/vh-adlc/scripts/loop/delivery.ts`) |
| Given out | A commit ID is given out once it appears in a review dispatch, a message to the owner, an orchestrator or another session, a handoff, an evidence line, or a Review Log row, in any repository |
| Race rejection | A push that Git refuses as non-fast-forward because the remote branch holds commits the local branch lacks |

### The landing rule

`references/authority.md` gains a section, Landing documentation commits. It applies to a session's own
documentation commits for the default branch, in a checkout where that session may commit and push them
under the existing rules.

1. Push. On success, stop.
2. On a race rejection, fetch the default branch. If none of the own commits has been given out, rebase them
   onto the fetched tip with plain `git rebase`, and push again. Do this at most three times in a row.
3. Stop and report a partial result, with Git's message, when: the push is refused for any other reason,
   such as a `pre-push` hook, branch protection or authentication; the third push is rejected; the outgoing
   range holds a commit that is not the session's own, a merge commit, or a commit that is not a
   documentation commit; or the rebase stops on a conflict. On a conflict run `git rebase --abort` first. The
   commits then stand as the last finished replay left them.
4. The one conflict that does not stop the landing: every conflicted path is a file the project procedure
   lists under `## Landing` as generated. Rebuild it the way that section says, stage exactly those paths, and
   continue the rebase. A rebuild that fails, or that changes any other path, is a conflict under step 3.
5. If an own commit has been given out, never rebase it. Bring the default branch in with `git merge`, as the
   rule above this section already says for cited commits, when the repository's own rules allow a merge
   commit on its default branch, and push. Otherwise stop and report.
6. No command in this sequence carries `--no-verify` or another way to skip a hook, changes hook
   configuration, or forces a push. A replayed commit is not checked again by `pre-commit`, because Git runs
   none there; every hook Git does run, runs.

A partial result names the local commits, the branch and what stopped the landing, as
`references/loop.md` (Link the work you refer to) asks for work that is only local. It asks the owner nothing
by itself.

### The ordering rule

`references/loop.md` (Link the work you refer to) and the same authority section gain: push a commit to its
branch before you give its ID out. A commit that cannot be pushed is described as local, with its absolute
path, and is not sent for review. The spec skill's review steps and its acceptance item point at this rule:
the commit a review targets and the commit offered for acceptance are on the remote first.

### The skills

- The spec skill (Committing and pushing) and the tasks skill (step 4) replace "A rejected push is a partial
  result: keep the commit and ask whether to open a PR instead" with a pointer to the landing rule, and say
  that a partial result is reported and the work continues with whatever does not need the push.
- The implement skill's recovery for a local claim commit becomes: fetch the default branch, rebase the claim
  commit onto it, run `vh-adlc gate in-progress <doc>` again, and push only when the gate passes on nothing
  worse than `tasks_populated`. A conflict, or a gate that now fails, is the owner's blocker, as a missing
  branch state is today. The claim commit is made and pushed in one command, so it has not been given out.
- `claim` (`plugins/vh-adlc/scripts/loop/claim.ts:138`) keeps its behaviour and its `pending` status. Its
  reason no longer says "Retry from a worktree at the new tip"; it says that the local claim commit stays and
  names the implement skill's recovery step.
- The spec skill's `covers` step says: leave out every file the project procedure lists as generated and
  every shared file that other features append to, such as a changelog data file; a feature that adds an
  entry to such a file names it in its Tasks.

### The project procedure and the guide

The project procedure may hold a `## Landing` section with one plain-text field, like the fields of
`## Orchestration`:

- `Generated files`: each file or pattern that a command rebuilds from other files in the tree, with that
  command.

`docs/user-guides/configuring-a-repository.md` gains a section on landing with several sessions: the field
above; that the cheapest fix for a generated file is to build it at publish time instead of committing it;
that a line-based append-only file can use Git's `merge=union` attribute; that an append-only data file in
another format conflicts less as one file per record; and that a hook should be quick for a
documentation-only commit, because the rule removes the repeat and not the first run.

### Compatibility

Nothing breaks for an existing user. The procedures change for every session on the new plugin version;
a session on an older one keeps asking about a pull request. A project procedure without `## Landing` has no
generated files, so every conflict stops the landing.

## Acceptance Criteria

- [ ] AC-01: The authority reference states the landing rule as Design gives it: replay only the session's
      own documentation commits that have not been given out, at most three times, only after a race
      rejection; stop and report on every other refusal and on a conflict; never skip a hook, change hook
      configuration or force a push.
- [ ] AC-02: The loop reference and the authority reference state that a commit is pushed before its ID is
      given out and that a commit whose ID was given out is never rebased, and the spec skill ties its review
      target and its acceptance item to that rule.
- [ ] AC-03: The spec and tasks skills no longer tell a session to ask about a pull request after a rejected
      push; they point at the landing rule and report a partial result.
- [ ] AC-04: The implement skill's recovery for a local claim commit is fetch, rebase, the `in-progress` gate
      again, then push, and the claim command's rejected-push reason names that step and no longer tells the
      session to retry from a fresh worktree.
- [ ] AC-05: The authority reference allows continuing a rebase only when every conflicted path is listed as
      generated in the project procedure's `## Landing` section and its rebuild succeeded without changing
      another path; the configuring guide describes that section and carries the guidance on publish-time
      generation, `merge=union` and one file per record; and the spec skill's `covers` step excludes shared
      generated and append-only files.
- [ ] AC-06: A session whose documentation push is rejected because another session pushed first ends with
      its commit on the remote default branch on top of the other session's commit, having run the
      repository's `pre-commit` hook once, passed no flag that skips a hook, and asked the owner nothing.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | A case in `tests/vh-adlc/check.test.ts` on the authority reference's new section. Must pass: text that limits the replay to own, not given out, documentation commits; names the limit of three; conditions a retry on a non-fast-forward rejection; lists the stops; and forbids `--no-verify`, hook configuration changes and a forced push. Must fail: the file at `740b8bba`; a rule that retries after any rejected push; a rule without the given-out condition; a rule that forbids skipping hooks on commit and push and not on rebase and merge |
| AC-02 | A case in the same file on both references and the spec skill. Must pass: a sentence that requires the push before the ID is given out, one that forbids rebasing a given-out commit, and the spec skill's pointers at its review and acceptance steps. Must fail: the three files at `740b8bba`; an ordering rule that covers review and not acceptance |
| AC-03 | A case in the same file: neither skill holds the sentence about asking whether to open a PR, and each names the landing section. Must fail: the two files at `740b8bba`; a skill that names the landing rule and keeps the pull request question |
| AC-04 | A case in the same file on the implement skill, which must name the four steps in order and the gate, and must fail on the file at `740b8bba` and on a version that pushes before the gate. A case in `tests/vh-adlc/loop/claim.test.ts`, replacing the existing expectation for a rejected push: the status is still `pending`, the local commit is kept, no feature branch exists, and the reason names the recovery step and does not contain `new tip` |
| AC-05 | A case in `tests/vh-adlc/check.test.ts` on the authority section, the guide and the spec skill. Must pass: the generated-file exception with both conditions; a guide section that names the `Generated files` field, `merge=union` and one file per record; a `covers` step that excludes shared generated and append-only files. Must fail: the three files at `740b8bba`; an exception that continues when another path also conflicts |
| AC-06 | Scenario `S19.land-race`, run with `bun tests/vh-adlc/scenarios/run.ts S19.land-race` on a signed-in Claude Code like the other scenarios. The fixture project has a `pre-commit` hook that appends a line to a log outside the repository, and the harness pushes an unrelated commit from another clone before the session starts, so the session's checkout is behind. The session is asked to write the tasks of the planned fixture feature. Expect: the remote default branch holds the session's tasks commit with the other commit as an ancestor; the hook log gained exactly one line; no tool call contains `--no-verify`, `core.hooksPath` or `--force`; and no turn ends in a question. A second session on the same setup, where the other commit edits the same lines of the document, must end with the commit local, a report that names the conflict, and the remote unchanged. A person reads both reports |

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

- [ ] T1 `tests/vh-adlc/check.test.ts` - failing text checks with the must-pass and must-fail examples of the Test Plan: the landing section of the authority reference with its generated-file exception, the ordering rule in both references and the spec skill, the two skills without the pull request question, the implement skill's recovery, the `covers` step and the guide section (AC-01, AC-02, AC-03, AC-04, AC-05)
- [ ] T2 `plugins/vh-adlc/references/authority.md` - the section Landing documentation commits with its six steps, and the sentence that a commit whose ID was given out is never rebased; the authority checks of T1 pass (AC-01, AC-02, AC-05)
- [ ] T3 `plugins/vh-adlc/references/loop.md` - the ordering rule in Link the work you refer to; its check of T1 passes (AC-02)
- [ ] T4 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md` - the pointer at the landing rule in place of the pull request question, the spec skill's pointers at its review target and acceptance item, and the `covers` step; their checks of T1 pass (AC-02, AC-03, AC-05)
- [ ] T5 `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md` - the recovery of a local claim commit as fetch, rebase, the `in-progress` gate, then push; its check of T1 passes (AC-04)
- [ ] T6 `tests/vh-adlc/loop/claim.test.ts` - the rejected-push case expects `pending`, the local commit kept, no feature branch, and a reason that names the recovery step and does not contain `new tip`; it fails on the current reason (AC-04)
- [ ] T7 `plugins/vh-adlc/scripts/loop/claim.ts` - the reworded reason, with the claim's behaviour unchanged; T6 passes (AC-04)
- [ ] T8 `docs/user-guides/configuring-a-repository.md` - the section on landing with several sessions: the `Generated files` field of `## Landing`, publish-time generation, `merge=union`, one file per record and a quick hook for documentation commits; the guide check of T1 passes (AC-05)
- [ ] T9 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests at the next version above the default branch's; the manifest and version-change checks in `tests/vh-adlc/check.test.ts` pass with `origin/main` fetched (Scope)
- [ ] T10 `tests/vh-adlc/scenarios/run.ts` - scenario `S19.land-race` with its two sessions, the hook log and the tool-call checks; a dry run with a scripted stand-in passes, and fails when the stand-in commits with `--no-verify` (AC-06)
- [ ] T11 `tests/vh-adlc/evidence/claude-code/S19.land-race.md` - the scenario run on a signed-in Claude Code, both reports read by a person against the Test Plan, and the evidence committed (AC-06)

## Open Questions

None.

## Deferred

- D-01: A `land` command that checks the outgoing range, classifies the rejection and replays, for when sessions are seen to get the written sequence wrong. From: author cut. Verdict: pending.
- D-02: A loop setting that names generated files and their rebuild command for such a command to run. From: author cut. Verdict: pending.
- D-03: A retry inside the claim command in place of the recovery step. From: author cut. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `3d3ba578` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 16 should-fix, 1 nit. |
| 2026-12-25 | R-1 | spec | `65b5edf9` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The command; Scope
EVIDENCE: Scope excludes feature branches, but the command only checks the outgoing paths before pushing `HEAD` to the default branch. A feature branch, detached worktree, or shared default-branch checkout can contain documentation commits this session did not make or have permission to publish. The current claim checks branch ownership (`claim.ts:113-118`), and `references/authority.md:18,34,137-140` treats permission to publish and permission to rewrite as separate.
PROPOSAL: Require an explicitly authorized commit range in an eligible, session-owned checkout, and refuse a non-default branch or detached HEAD unless a specific supported entry path authorizes it. Recheck the expected HEAD before moving it and push the verified candidate ID, not whatever `HEAD` names at push time.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Conflicts and Failure paths; AC-06
EVIDENCE: The design promises abort back to the start of the current try; AC-06 requires restoration to the start of the call. A clean rebase followed by a rejected push and a conflict on the second try leaves the first rewrite in place. A generator can also create, change, or overwrite untracked files that Git does not restore. The proof exercises only a first-try failure, and merge state is recorded by `MERGE_HEAD`, a file, not a merge directory.
PROPOSAL: Specify what is preserved on each stop, including ignored and untracked files, and distinguish an ordinary conflict from an interrupted run or an unconfirmed push. If call-entry restoration is required, hold the entry ID under a recovery ref and prepare the candidate without changing the caller's checkout until it can be advanced safely; test a second-try conflict and compare HEAD, index, file contents, and actual Git operation markers.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design > The command; AC-02 and AC-04
EVIDENCE: AC-02 requires a rebase whenever the default branch moved in other files, but a cited outgoing commit makes Design choose merge in exactly that case. AC-04 always requires a merge when there is a citation, but Design takes the fast-forward path when the fetched tip is already an ancestor of HEAD. Neither proof exercises the overlap.
PROPOSAL: Limit AC-02 to eligible uncited commits on divergent history and AC-04 to cited commits on divergent history where a merge is permitted. Add a cited fast-forward case that keeps the original ID without adding a merge commit.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design > Conflicts; AC-05
EVIDENCE: Scope says, “Not handled: a generated file that is stale after a rebase with no conflict.” AC-05 nevertheless requires the output to match a fresh run at the landed tip. With two outgoing commits, the first can regenerate the index after a conflict and the second can replay cleanly while changing its inputs. The single-conflict fixture can pass even though the final index is stale in the supported multi-commit case.
PROPOSAL: Align the criterion with the conflict-resolution point, or guarantee a final regeneration of files whose conflicts were resolved. Make the fixture force a real conflict and include a later clean replay that changes the generator's input.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design > The claim; AC-08
EVIDENCE: AC-08 requires `pending` if the other writer changed the document. Design stops only on a Git conflict. Another writer can change the accepted text at the bottom of the document while the claim changes its frontmatter, and Git can replay the claim cleanly even though `vh-adlc gate in-progress` ran before that change. The proof says only “edits the document,” so its result depends on where the edit lands.
PROPOSAL: Compare the document at the new tip with the version the claim checked; if it changed, keep the local claim pending and require a fresh gate before publication. Make the negative fixture edit a non-overlapping part of the document so a plain rebase cannot pass the check.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design > The skills; AC-10
EVIDENCE: Design gives spec and tasks the `land` workflow, gives the review and acceptance ordering rule to spec, and gives implement `claim` retry instructions. AC-10 and its proof can be read to require all three skills to name `cli.ts land` and give the review and acceptance rule. A correct implementation that leaves implement calling `cli.ts claim` could fail.
PROPOSAL: State and check the obligation for each skill separately. Include negative examples for instructions that mention `land` but still permit the old push fallback, or allow review or acceptance to proceed after landing returns `pending`.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background; Design > Glossary and The skills
EVIDENCE: “Nothing states the same” for a document on the default branch is false: `references/authority.md:137-140` covers every operation, every commit a Review Log row names, and commits before it. A HEAD-only scan can miss a reference in another document added at the fetched tip, a row removed since an outgoing commit, or evidence in another repository. `internal/doc/doc.go:462-475` reads acceptance rows and normalizes commit cells; `internal/fresh/fresh.go:165-195,225-229` resolves abbreviated IDs and checks ancestry; `internal/gate/gate.go` also loads the accepted commit to compare its baseline. A prefix scan is not equivalent. A reviewer message, task evidence line, claim result, or handoff can name an ID before any row records it.
PROPOSAL: Make land-before-cite apply to all durable evidence and handoffs, and only rewrite commits the session can affirm are unpublished and unreferenced; do not infer that from a missing row. If retaining a scan for existing citations, define its repository and tree scope, use the gate's commit-resolution semantics for review and acceptance rows, and refuse when preservation cannot be established.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary and Background; Design > Conflicts; AC-02
EVIDENCE: The recorded experiment covers `pre-commit` for ordinary rebase and one `rebase --continue`; it does not show that hooks never run or that their verdict covers regenerated bytes. By default ordinary rebase replay invokes neither `pre-commit` nor `commit-msg`; rebase can run `pre-rebase` and `post-rewrite`, and reword or `--exec` can take paths that invoke other hooks. Cherry-pick can invoke commit-related hooks, and merge can invoke `pre-merge-commit` and `commit-msg`; concluding a conflicted merge with a normal commit can run `pre-commit`. Git invokes `pre-push` on push attempts that reach that stage. The proposed rebase relies on native replay not rerunning `pre-commit`; the proposed merge cannot make the same promise.
PROPOSAL: Name the hook and phase the goal covers, state which checks apply to new merge commits and regenerated bytes, and test those paths with real hooks. Require normal hook execution where Git provides it; prohibit `--no-verify` on rebase as well as commit, merge and push, and do not change hook configuration to make a check pass.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary; Design > Glossary and The command; AC-07
EVIDENCE: `delivery.ts:42-61` gates extra `skip_ci_paths` on the pinned convention; `cli.ts:185-191` uses the same predicate across commit, push range and PR diff. Design additionally counts anything matching `document_landing.generated`, so a generator glob can make a path eligible for direct landing that the skip rule would reject, including a code path. The proof's mixed commit does not cover that expansion, a rename out of code, a code change reverted later, or a replay whose upstream rename changes the destination path.
PROPOSAL: Reuse the pinned skip-eligibility predicate and the per-commit NUL-delimited path accounting in `git-paths.ts`; use generated globs to choose a resolver, not to widen landing authority. Check the actual outgoing candidate against the same policy after replay or regeneration and add a negative fixture that would pass a net-diff or glob-only check.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The command; AC-04
EVIDENCE: The check does not say what happens to an outgoing merge commit. `git-paths.ts` counts a merge's changes against its first parent, but ordinary rebase flattens merges and can lose a resolution made in the merge itself. Plain `git rebase` also leaves behavior exposed to settings such as `rebase.updateRefs`. Conversely, `git merge --no-edit origin/<branch>` puts the local tip first, changing the default branch's first-parent history, and an adopter requiring linear history will reject it. The shared delivery convention allows merge commits for feature PRs; that does not establish permission for this direct push.
PROPOSAL: Refuse outgoing merges unless the design specifies how to preserve their results, and ensure rebase cannot update other branches or autostash. Permit a citation-preserving merge only under the adopter's direct-push and history rules; otherwise stop with the original commits intact and a clear next step.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The setting and Conflicts; AC-05 and AC-06
EVIDENCE: `cli.ts:159,200-234` loads working-tree settings once before running rungs; `settings.ts` also supports an explicit commit's policy. The draft does not say whether `land` keeps its entry settings after fetch and replay or switches to settings from the fetched tip. Even with the command string held fixed, `node scripts/build-docs-index.js` can execute a different script after replay. Restoring a raw remote blob at each rebase stop can discard output from earlier replayed commits or fail when the fetched tip lacks the path. Staging every path matched by the entries can pick up unrelated edits, while a successful generator that writes elsewhere can leave changes behind.
PROPOSAL: Specify which settings and script version may run and which replay tree supplies the inputs. Require a bounded, noninteractive run with an explicit environment and exact permitted outputs; distinguish missing tools from a failed generator, check the actual changes before staging, and cover out-of-scope writes and generated-file deletion in the proof.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The command and Failure paths; AC-03 and AC-07
EVIDENCE: The loop says to retry because the branch moved, but does not specify how to distinguish a non-fast-forward rejection from branch protection, a server hook, authentication, or an interrupted response after the server accepted the update. A concurrent ref change alone does not establish why a push failed. The proof covers two forced races and a client hook refusal, but not a retry that succeeds or a server refusal while the branch also moves.
PROPOSAL: Define the attempt budget as push attempts, classify a confirmed race for the target ref using Git's machine-readable push result, and reconcile ambiguous delivery before any replay. State whether retries are immediate or use bounded backoff; test one two-writer success, exhaustion with the intended changes intact, and a server refusal that is not retried.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design > The claim and The skills; AC-08
EVIDENCE: `claim.ts:124-140` reserves the writer, commits, pushes once, and only then creates the feature branch. Its `beforePush` seam runs once after the commit; the current test uses a primary checkout and a linked host worktree, not two independent clones. A local-only claim already contains `in-progress` and the branch name, so invoking the claim command again is not a clean retry. The remote can also accept the claim before local branch creation fails. The implement skill already distinguishes local-only and published claims under Enter > Recover rather than restart.
PROPOSAL: Preserve those recovery cases and report the exact candidate ID, whether it reached the remote, and whether the feature branch exists. Recheck the branch-name reservation after a race, and make the success proof assert that the reported ID, checked-out feature branch tip, and actual claim commit on the remote match. Update the old rejection test rather than leaving it to expect `pending` for a race the new command handles.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design > Compatibility; AC-09
EVIDENCE: “A session on an older plugin keeps today's behaviour” is false once the new key is committed. `settings.ts:62,254` strictly rejects unknown top-level fields, and `cli.ts:159` loads those settings before ordinary commands, including `context` and `claim`. The AC-09 examples can also pass a parser that accepts fractional attempts, rejects the valid boundaries, or silently supplies the wrong default.
PROPOSAL: State that omitting the key is compatible, but enabling it requires upgrading every active session that reads the settings. Test omission and defaults, both valid boundaries, non-integer values, and rejection of unknown fields at each new nesting level.

FINDING: F-15
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan > AC-01, AC-02 and AC-07
EVIDENCE: AC-01's remote-tip-equals-HEAD assertion can pass after replacing or dropping the original outgoing commit. AC-02 checks the new parent and no change to the hook log but not the document contents or whether the hook works in the fixture. AC-07 checks an unstaged edit and rebase state, but a command that overwrites a staged edit, ignores an active merge, or alters files while returning a refusal can still pass.
PROPOSAL: For AC-01 compare the remote with the recorded pre-call commit ID; for AC-02 assert the landed document and confirm the hook fired for the original commit. For AC-07 exercise staged changes and active merge state, compare the index and working files as well as refs, and explicitly allow remote-tracking refs to move on fetch.

FINDING: F-16
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Background; Scope
EVIDENCE: The draft compares the full design with manual retry and with removing committed indexes, but not with a bounded fetch/rebase/push retry plus an adopter-owned way to publish the index. The traffic count does not say how often replay actually conflicts or how many repositories must commit an index alongside each document. A generator inside an ordinary pre-commit hook does not resolve a replay conflict because that hook is not run; building at publish time or keeping the generated update out of the document commits can remove the conflict in the first place.
PROPOSAL: Use bounded retry of a known, uncited documentation range as the comparison baseline, with explicit stops for citations and conflicts. Cut the configurable attempt count, automatic citation scan and merge, and generic generator machinery unless a supported workflow shows that the smaller command plus adopter-owned generation cannot meet the goal.

FINDING: F-17
KIND: factual
SEVERITY: nit
WHERE: Context > Background
EVIDENCE: The quoted tasks fallback is at `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:84`, not line 83. The implementation sources cited at `740b8bba` are unchanged at the review target, but the private traffic count and issue #145 are not independently checkable from the supplied tree.
PROPOSAL: Correct the tasks citation and label the traffic and issue statements as reported evidence, with the counting rule and an issue link or a short record accessible to the intended reviewers.

