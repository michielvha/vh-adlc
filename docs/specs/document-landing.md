---
status: draft
status_description: "Draft; one advisory spec review requested."
issue: null
goal: "A session lands its documentation commits on a default branch that moved meanwhile with one command, without running its commit hook again, without bypassing it, and without resolving a generated file by hand."
covers:
  - plugins/vh-adlc/scripts/loop/land.ts
  - plugins/vh-adlc/scripts/loop/claim.ts
  - plugins/vh-adlc/scripts/loop/delivery.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/loop/land.test.ts
  - tests/vh-adlc/loop/claim.test.ts
  - tests/vh-adlc/loop/settings.test.ts
  - tests/vh-adlc/check.test.ts
  - docs/user-guides/configuring-a-repository.md
---

# Plan: Landing documents on a moving default branch

One command, `land`, brings a session's documentation commits onto the default branch when other sessions
pushed in the meantime. It retries by itself, regenerates declared generated files where they conflict, and
never rewrites a commit a review has cited.

## Context

### Owner summary

The loop puts every feature document on the default branch until the feature is claimed: the draft, the
stored review, the revision, the acceptance row, the tasks and the claim. With several sessions at work the
branch moves between a session's commit and its push. The push is rejected, and the procedure then says to
keep the commit and ask you whether to open a pull request. In practice a session fetches, merges or rebases
by hand, hits a conflict in a generated index that every document commit touches, regenerates it, commits
again, waits for the commit hook again, and finds the branch has moved once more. In the largest adopter the
default branch took 420 commits in one day, one every three and a half minutes, and its hook runs for
minutes. Several sessions ended up bypassing the hook to get a document in.

This feature adds `cli.ts land`. It accepts only outgoing commits that touch documentation paths, the same
paths that may skip CI. It fetches, puts the commits on the new tip and pushes, up to five times. Git does not
run the commit hook again for a commit it moves, which I measured, so each try takes seconds and the hook's
verdict on the document still stands. Where the only conflicts are in files the repository declares as
generated, `land` takes the default branch's version, runs the declared command and continues. Any other
conflict stops it with everything as it was. It uses no flag that skips a hook and never forces a push.

Moving a commit changes its ID, and a Review Log row names the reviewed commit by ID. So `land` merges
instead of rebasing whenever an outgoing commit is named in a Review Log, and the skills gain one ordering
rule: land a commit before you send it for review or offer it for acceptance. The claim command gets the
same retry, because a claim that loses the race today must be redone from a fresh worktree.

The new setting is optional, and without it `land` only retries. The feature also writes down the guidance
#145 asks for: shared generated and append-only files stay out of `covers` and, where a repository can
arrange it, out of document commits.

It does not make a repository's hook faster and does not regenerate files after a clean rebase. Nothing is
built; the checks in the Test Plan are planned and no review has run. Accepting this document authorises
implementing it on a feature branch; merging and releasing stay separate. There is no question for you.

### Background

Harm: a lost race costs a full hook run and a hand-made conflict resolution, on every document commit of
every session, many times a day in a busy repository. The cost made sessions skip the hook, which is the one
check those commits get. It does not heal by itself; it grows with the number of sessions.

The simplest alternative without machinery is a written rule: fetch, rebase, push, and regenerate by hand.
That is what sessions do now, each in its own way, and it is where the hand-resolved indexes, the stray merge
commits and the bypassed hooks come from. A second alternative is for every adopter to stop committing
generated files. That removes the conflicts for the adopters who can do it and is the guidance this document
adds, but it leaves the retry and the reviewed-commit hazard, and an adopter whose published docs need the
committed index cannot follow it.

Measured at `740b8bba`:

- "Until a feature document has a `branch` field, it is committed and pushed to the default branch"
  (`conventions/delivery.md:96-97` at `vhco-pro/docs@6be2e061`).
- The spec skill: "A rejected push is a partial result: keep the commit and ask whether to open a PR instead"
  (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:345`). The tasks skill says the same
  (`plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:83`).
- The claim refuses a worktree that is not at the fetched tip (`plugins/vh-adlc/scripts/loop/claim.ts:113`),
  commits, and on a rejected push reports the claim pending: "Retry from a worktree at the new tip"
  (`plugins/vh-adlc/scripts/loop/claim.ts:138`). The commit's hook runs between the tip check and the push.
- Git 2.56.1 does not run the `pre-commit` hook when it moves a commit. In a scratch repository with a hook
  that appends a line to a log, one `git commit` left 1 line; `git rebase origin/main` with a conflict,
  resolved and finished with `git rebase --continue`, left 1 line; a second commit left 2; a clean
  `git rebase origin/main` left 2.
- "a feature branch ... is never amended, rebased or force-pushed once a review has cited its commits"
  (`conventions/delivery.md:102-105`), because "an unreachable reviewed commit is stale"
  (`conventions/feature-documents.md`, Conditions). Nothing states the same for a document that is still on
  the default branch, where a local reviewed commit can be rebased before it is pushed.
- The skip rule already defines which paths are documentation: Markdown under the feature root, the
  onboarding files and the declared `skip_ci_paths` (`plugins/vh-adlc/scripts/loop/delivery.ts:48-53`).
- The loop settings have no key for generated files (`plugins/vh-adlc/scripts/loop/settings.ts:62`).
- In the largest adopter (private), `git log origin/main --since="24 hours ago"` on 2026-12-25 lists 420
  commits, 238 of them documentation commits and 127 merge commits, and its briefs tell every spec session to
  land with the "index rebuilt".
- #145 asks that shared append-only and generated files stay out of `covers`, after two features needed a
  new review and acceptance in one day only because other sessions appended to such files.

Native feature check: no supported harness lands commits. Git itself offers `merge=union` in
`.gitattributes` for line-based append-only files, and the guidance names it instead of building a resolver.

## Scope

In scope:

- `cli.ts land` for documentation-only outgoing commits, with its retry, its choice between rebase and
  merge, and regeneration of declared generated files on conflict.
- The optional `document_landing` loop setting.
- The same retry inside `cli.ts claim`.
- The spec, tasks and implement skills using `land` and stating the ordering rule.
- Guidance in the spec skill and the configuring guide on shared generated and append-only files, which is
  the required item of #145.

Out of scope, by name:

- Commits that touch code. They go through a branch and a pull request as today, and `land` refuses them.
- Feature branches. A claimed feature's document is edited on its branch and lands with its pull request.
- How long a repository's hook takes, and what it checks.
- A `vh-adlc lint` warning for a `covers` entry that names a shared file, the optional item of #145.
- Not handled: a generated file that is stale after a rebase with no conflict. Git's own merge of the file
  stands; a repository that needs more runs its generator in its hook or its CI.
- Not handled: a conflict in an append-only data file that is not line-based. The guidance is to keep one
  record per file, and until then such a conflict stops `land` like any other.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Outgoing commits | The commits in `origin/<default branch>..HEAD` after a fetch |
| Documentation path | A path the skip rule calls eligible (`eligible` in `plugins/vh-adlc/scripts/loop/delivery.ts`), or one a `document_landing.generated` entry matches |
| Cited commit | An outgoing commit whose ID starts with the text of a `Commit` cell in the Review Log of a feature document, read at `HEAD` |
| Generated file | A file a declared command rebuilds from other files in the tree |

### The setting

`.vh-adlc/loop.yaml` gains an optional key:

```yaml
document_landing:
  attempts: 5
  generated:
    - paths: ["docs/**/README.md"]
      command: node scripts/build-docs-index.js
```

`attempts` is a whole number from 1 to 20, default 5. `generated` is a list, default empty; each entry has a
non-empty list of globs and a shell command, run from the worktree like a rung's command. Unknown keys are
refused, as for every other block. The settings are read from the working tree, as `rungs` reads them.

### The command

`bun scripts/loop/cli.ts land --repo <dir> --default-branch <branch> --feature-root <dir> --docs-revision <sha>`
prints one JSON object and exits 0 only for `landed`.

Before it changes anything it refuses, with the reason, when:

- a rebase, merge or cherry-pick is already in progress in the worktree;
- a tracked file has a staged or unstaged change;
- the fetch of the default branch fails;
- there are no outgoing commits;
- an outgoing commit touches a path that is not a documentation path, naming the commit and the path. The
  two flags after the branch feed the same eligibility function `cli.ts skip` uses.

Then it tries up to `attempts` times:

1. If the fetched tip is an ancestor of `HEAD`, go to step 3.
2. Otherwise bring the outgoing commits onto the tip. With no cited commit among them it runs
   `git rebase origin/<branch>`. With one or more it runs `git merge --no-edit origin/<branch>`, so the cited
   commit keeps its ID and stays reachable.
3. `git push origin HEAD:refs/heads/<branch>`. On success the result is `landed`. When the push is rejected
   because the branch moved, fetch again and start the next try. Any other push failure, a failing
   `pre-push` hook included, ends the command with `failed` and the push's message: a hook's refusal is
   never retried around.

After the last try the result is `pending`: the commits stay local, already rebased or merged onto the last
tip seen.

`land` passes no `--no-verify`, `--force` or `--force-with-lease`, and sets no environment variable that a
hook reads. The result names `status`, the landed `commit`, `attempts`, `method` (`fast-forward`, `rebase` or
`merge`), any `regenerated` paths and, for a merge, the cited commits that caused it.

### Conflicts

When step 2 stops on conflicts, `land` lists the unmerged paths.

- If every one matches a `generated` entry, it restores each to the default branch's version, runs the
  command of every entry that matched, in the declared order, stages the paths those entries name, and
  continues the rebase or concludes the merge. `regenerated` lists the paths. A rebase of several commits
  repeats this at each stop.
- If any unmerged path matches no entry, or a command exits nonzero, it aborts the rebase or merge, which
  returns `HEAD`, the index and the worktree to their state before the try, and ends with `conflict`, naming
  the paths or the command and the end of its output.

The regenerated file is not checked again by a hook, because Git runs none there. The repository's generator
produced it from the tree being landed, which is what a session did by hand before.

### The claim

`claim` (`plugins/vh-adlc/scripts/loop/claim.ts`) keeps every refusal it has. When its push is rejected
because the branch moved, it now fetches, rebases the one claim commit onto the new tip and pushes again, up
to `attempts` times, before it creates the feature branch at the landed claim commit. The claim commit is
never a cited commit: it is made in the same call. A conflict means another session changed the document;
the rebase is aborted and the claim is `pending` as today, with the local commit kept.

### The skills

- The spec and tasks skills replace "A rejected push is a partial result: keep the commit and ask whether to
  open a PR instead" with: land documentation commits with `cli.ts land`; report `pending` and `conflict` as
  partial results with the command's reason; never skip a hook to land.
- The spec skill's review steps gain the ordering rule: a commit is on the default branch before it is sent
  for review or named in an acceptance item. For a document with a `branch` field nothing changes.
- The implement skill's claim text says the claim retries by itself and when it reports `pending`.
- The spec skill's `covers` step says: leave out every path a `document_landing.generated` entry matches and
  every shared file that other features append to, such as a changelog data file; a feature that adds an
  entry to such a file names it in its Tasks.

### The guide

`docs/user-guides/configuring-a-repository.md` gains a short section for repositories where several
sessions land documents: what `document_landing` does; that the cheapest fix for a generated file is to
build it at publish time instead of committing it; that a line-based append-only file can use Git's
`merge=union` attribute; that an append-only data file in another format conflicts less as one file per
record; and that a hook should be quick for a documentation-only commit, because `land` removes the repeat
and not the first run.

### Failure paths

Two sessions landing at once: one push wins, the other is rejected and retries on the new tip. A `land`
that is killed can leave a rebase or merge in progress; the next call refuses and names
`git rebase --abort` or `git merge --abort`, and never aborts work it did not start. A fetch that fails
mid-run ends the command with `failed` and the commits as the last completed step left them. `land` never
resets, stashes or discards anything.

### Compatibility

Nothing breaks for an existing user. Without the setting, `land` and the claim only retry. A session on an
older plugin keeps today's behaviour. The claim's result gains no new status.

## Acceptance Criteria

- [ ] AC-01: With documentation-only outgoing commits and a default branch that has not moved, `land` pushes
      them and reports `landed` with method `fast-forward`.
- [ ] AC-02: When the default branch moved in other files, one `land` call ends with the outgoing commits on
      top of the new tip on the remote, method `rebase`, and a `pre-commit` hook in the repository has not run
      during the call.
- [ ] AC-03: When the default branch moves again before every push, `land` stops after the declared number of
      tries with `pending`, and the local commits are kept.
- [ ] AC-04: When an outgoing commit is named in the Review Log of a feature document, `land` merges, and
      that commit is an ancestor of the landed tip under its original ID.
- [ ] AC-05: When the only conflicts are in declared generated files, `land` lands, and each such file on the
      landed tip equals what the declared command writes from that tip's tree.
- [ ] AC-06: A conflict in any other path, or a generator that fails, ends with `conflict`, and `HEAD`, the
      index and the worktree are what they were before the call.
- [ ] AC-07: `land` changes nothing and refuses when an outgoing commit touches a path that is not a
      documentation path, when a tracked file is modified, when a rebase or merge is in progress, or when
      nothing is outgoing; and a `pre-push` hook that fails ends it with `failed` and nothing pushed.
- [ ] AC-08: A claim whose first push is rejected because the default branch moved in other files ends
      `claimed`, with the feature branch at a claim commit that is on the remote default branch; a claim whose
      document changed on the default branch ends `pending` with the local commit kept and no feature branch.
- [ ] AC-09: Loop settings accept `document_landing` as Design describes and refuse an unknown key, an
      `attempts` outside 1 to 20, an entry without paths and an entry without a command.
- [ ] AC-10: The spec, tasks and implement skills tell a session to land with `cli.ts land`, never to skip a
      hook, and to land a commit before it is reviewed or offered for acceptance; the spec skill's `covers`
      step and the configuring guide carry the guidance on shared generated and append-only files.

## Test Plan

Every `land.test.ts` case uses a bare repository as `origin` and two clones, one acting as the other
session.

| Criterion | Proof |
| --- | --- |
| AC-01 | A case in `tests/vh-adlc/loop/land.test.ts`: one commit adding `docs/specs/a.md`; expect `landed`, `fast-forward`, and `origin`'s tip equal to the local `HEAD` |
| AC-02 | A case with a `pre-commit` hook that appends a line to a log outside the repository: the other clone pushes a commit to another file first; expect `landed`, `rebase`, the other session's commit as the parent of the landed one, and the log's line count unchanged by the call |
| AC-03 | A case that uses a test seam before each push to make the other clone push again, with `attempts: 2`: expect `pending`, `attempts` 2, the local commit present on top of the last fetched tip, and `origin` without it |
| AC-04 | A case whose first outgoing commit adds a feature document and whose second adds a Review Log row naming the first by its 7-character ID, with the default branch moved: expect `landed`, `merge`, the first commit's full ID an ancestor of `origin`'s tip, and the result naming it |
| AC-05 | A case with `generated` set to an index file and a command that writes the sorted names under `docs/specs/` into it: both clones add a document and their own index; expect `landed`, the index in `regenerated`, and its content on `origin` equal to the command's output run in a checkout of that tip |
| AC-06 | Two cases: both clones change the same line of one document; and the AC-05 setup with a command that exits 1. Expect `conflict` naming the path or the command, `git status --porcelain` empty, `HEAD` equal to its value before the call, and no rebase or merge directory under the Git directory |
| AC-07 | Cases: an outgoing commit that also changes `src/main.go`; an unstaged change to a tracked file; a rebase left in progress; no outgoing commit. Expect a refusal that names the cause, exit 3, and `origin` and `HEAD` unchanged. One more case with a `pre-push` hook that exits 1: expect `failed`, one try, and `origin` unchanged |
| AC-08 | Cases in `tests/vh-adlc/loop/claim.test.ts` using the existing `beforePush` seam to push from the other clone: a commit to another file, expecting `claimed`, the feature branch at a commit that `origin`'s default branch contains, and the document claimed there; and a commit that edits the document, expecting `pending`, no feature branch, and the claim commit still local |
| AC-09 | Cases in `tests/vh-adlc/loop/settings.test.ts`: the example in Design; no key; `attempts: 0` and `21`; an unknown key under `document_landing`; an entry with `paths: []`; an entry without `command` |
| AC-10 | Cases in `tests/vh-adlc/check.test.ts` on the three skills and the guide. Must pass: text that names `cli.ts land`, forbids skipping a hook to land, and states the ordering rule for review and acceptance; a `covers` step that excludes declared generated paths and shared append-only files; a guide section that names `merge=union` and one file per record. Must fail: the files at `740b8bba`; a spec skill that still tells the session to ask about a pull request after a rejected push; an ordering rule that covers review and not acceptance |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `3d3ba578` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 16 should-fix, 1 nit. |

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

