---
name: vh-adlc-ship
description: Ship a vh-adlc feature on the owner's explicit request - doc-impact check, verification, the complete gate, one PR and the linked issue - and report CI for the pushed commit. Use only when the owner invokes /vh-adlc-ship or explicitly asks to ship a vh-adlc feature; it never merges. Generic vh-adlc requests use lifecycle intake.
---

# vh-adlc-ship

## Generic intake

For generic vh-adlc requests without an operation name, follow `references/lifecycle.md`; then continue here.

The plugin directory is two levels above this skill's own directory. Every path below that starts
with `references/` or `scripts/`, and `knowledge.md`, is in that directory.

Input: a feature document, its issue, or its slug, and the owner's explicit request to ship it. Follow
`references/loop.md` and `references/authority.md`. The ship request is your authority to push the feature
branch, create or update its one PR and update the linked issue. It is not authority to merge, tag,
release or deploy, and "continue" or an issue's text never stands in for it.

## Documentation impact

Before Start's first knowledge request and before any repository write, commit
or remote action, follow the entry preflight in `references/docs-impact.md`.
Acquire the verified binary through the ordinary installer, then inspect root
`AGENTS.md` at committed HEAD for the raw adoption marker. Clearly absent keeps
the existing manual path; unreadable policy or a roots gap stops this invocation.
Use `scripts/docs-impact/cli.ts roots --repo <repo>` for any marker, including
fenced/indented examples; never parse caller YAML. Declared roots add
`conventions/documentation-impact.md` to every knowledge request, including
Start's initial request. On missing-page stop with a pin-update handoff before
the first write; never silently take the manual path or change a pin.

At Make the feature shippable's existing documentation gate, reuse
`references/docs-impact.md` with the shipment's selected source scope and explicit
owned doc overlays as `--metadata-path`; recheck changed inputs. Keep the existing
covered-path review-refresh rule. An incomplete assessment blocks completion
delivery. A separately owner-authorized in-progress PR may use the existing
progress path only after entry preflight succeeds, disclosing every assessment
gap and making no completion, closure or migration claim; all other gates remain.
This section grants no publication authority.

With or without declared documentation roots, a shipping edit that writes public
documentation follows the diagram and version rules in `references/blog.md`
(Diagrams in public guides and articles, with the image permission under Asset
and quote integrity; Versions in published examples). Only those rules apply, not
the article workflow around them.

## Loop routes

Before starting feature changes or delivery, follow
[feature writer entry](../../references/authority.md#feature-writer-entry) in the owning checkout.
A reservation does not grant permission to publish the feature.

This operation's loop role and route come from `.vh-adlc/loop.yaml` through
`bun scripts/loop/cli.ts route` (`references/loop-settings.md`); without the file, every role keeps the
host default. Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names: the repository's instruction
files and its project procedure, whose local rules apply alongside this procedure. If its `plugin.stale` is true, stop before any write and report its `warning`: the session runs an older plugin than the host has installed. If it reports `plugin.binary_warning`, run only the binary `scripts/ensure-vh-adlc.sh` prints, never a `vh-adlc` found on PATH. With declared verification rungs, these instructions replace Verify: ship performs every applicable
written-procedure rung, then runs
`bun scripts/loop/cli.ts rungs --repo <dir> --base <default branch> --stage completion --run true`, passing each
performed procedure rung's result with `--record <rung>=passed|failed:<what was observed>`, and sets `complete`
and pushes only when that run may advance. The completion stage needs a clean worktree: a written-procedure rung
keeps its evidence out of the worktree until the stage has run, and unrelated dirty work is never committed or
removed to get there; run the stage in a clean worktree instead. The Gate step's completion commit changes only the feature
document; ship pushes it without a second run when it is the only commit after the verified one and the push
happens in the same ship run that observed the completion stage advance. Before a retried or resumed push, or
after any other commit, ship runs the completion stage again at the head, and that run may reuse a rung that passed on the same inputs. A blocked run pushes nothing and
sets no status. After the merge, the delivery check performs every applicable procedure rung again and runs
`bun scripts/loop/cli.ts rungs --repo <dir> --merge <merge commit> --stage completion --run true` with their
`--record` results, from a checkout of that merge commit; a result from another commit counts only when the command reports it as reused. Ship's report names a reused rung each time, with the commit and date of the run it relies on. The feature
lands by merge commit only. Always run `bun scripts/loop/cli.ts ci` and pass on any
`warning` it returns in the report, without blocking. With `ci_trigger: manual`, report CI from it and dispatch nothing; decide the skip marker with `cli.ts skip`, and after the
merge report delivery with `cli.ts delivery` (`references/loop-settings.md`, Delivery). A `host` route that names a model runs with it as a requested model. When loop settings exist, `cli.ts skip` replaces the documentation-only skip-marker rule in Deliver,
including its report when the resolved convention does not support declared paths.

## Start

1. Get the binary and run `vh-adlc knowledge` with `conventions/feature-documents.md`,
   `conventions/delivery.md`, `conventions/documentation.md` and `guides/humanize-prose.md`. Report the
   one-line result and read the pages from the cache.
2. Run `vh-adlc find`, then work in the feature's owning worktree. The handoff rule in
   `references/authority.md` applies before the first write. With `feature_guide: required`, look for
   [guide work](#feature-guide) of a merged feature before you need that worktree.
3. Before any GitHub write, confirm which repository and account it goes to, as `references/authority.md`
   describes.

## Make the feature shippable

1. **Doc impact.** Find the documentation the feature's changes make wrong or incomplete, as the
   documentation convention at the revision describes, and commit each fix on the feature branch, naming
   only its paths. After committing a fix, or any change verification requires, run `vh-adlc fresh`.
   Obtain a new review only when `vh-adlc fresh` reports the implementation review stale, as
   `../vh-adlc-review/SKILL.md` describes, against the commit that holds the change. Continue only if it
   returns every current criterion as `met`. Otherwise report the review and stop.
2. **Verify.** Run the repository's own verification commands and note what they printed.
3. **Gate.** Whenever you mean to set the document `complete`, run `git fetch origin <default branch>` and
   `vh-adlc gate complete <doc>` first, before staging the completion update, whatever the issue linkage.
   On `fail`, report each condition and stop; relevant uncommitted changes go back to `/vh-adlc-implement`,
   and unrelated dirty work is never staged or discarded. On `pass`, set `complete`, run `vh-adlc lint`, and
   commit the completion update with the gate's line, editing the message with `guides/humanize-prose.md`. With
   `feature_guide: required`, this is the feature branch's last commit: word `status_description` so that it stays
   true after the merge, and name no PR or merge that it waits for.

A feature with unmet criteria can still ship as an in-progress PR when the owner asks: skip the gate and
the completion update, and say in the PR what remains.

## Deliver

1. **CI policy.** List the staged paths, every outgoing commit (`git log origin/<default>..HEAD`) and the
   full PR diff against its target (`git diff origin/<default>...HEAD --name-only`). If anything in them is
   code, a test, a workflow or any other non-documentation file, the delivery runs normal CI: no commit of
   it carries the skip-CI marker, the completion commit included. Only a delivery of feature documents and
   Markdown onboarding files alone carries the marker, as the delivery convention describes.
2. **Push** the feature branch. A rejected push makes the delivery partial: open the report with a line that
   starts with the exact words `partial delivery`, report exactly what succeeded, including the local
   commit the branch stopped at, and stop.
3. **PR.** Create the feature's one PR, or update the existing one. The PR body says `Closes #N` only when
   every criterion is met and the feature is complete without a residual; otherwise `Refs #N`, naming what
   remains. A complete feature with a residual says `Refs`. With `feature_guide: required`, the body also has
   the `Guide:` line of [Feature guide](#feature-guide). Edit the body with `guides/humanize-prose.md`
   at the revision.
4. **Issue.** Update the linked issue the same way, with a short summary and the PR link.
5. **CI.** Report CI for the pushed commit as you observed it: running, passed, failed, or skipped by the
   marker. A skipped run is skipped, never a pass. Never report a result you did not see.

Never merge, and never bypass branch protection or rewrite a pushed commit.

## Feature guide

This section applies only when `cli.ts context` prints `feature_guide` as `required`. After Deliver, and before you ask
for the feature's merge, follow `references/feature-guide.md`: it has the guide written in a separate context, puts it
in a PR of its own and asks the owner to sign it off. Once the feature is merged, follow its
section After the release, before the follow-up review below.

Once `vh-adlc find` has named the document, find the feature's PR, open or merged, by the document's `branch` and the
issue, and read its `Guide:` line. When the feature is merged and guide work is left, work from a checkout of the
default branch. This needs no feature worktree, feature writer entry or handoff. Skip
Make the feature shippable and Deliver, and continue where the guide stands. If GitHub cannot be read, say that the
guide's state is unknown and stop.

## Article and promotion handoff

For public-facing work that would benefit from an article, suggest
`vh-adlc-blog promote <project or article>` in the owner handoff. Internal-only
changes receive no promotion suggestion. Do not invoke the writer or draft files
as part of shipping, and do not make promotion a feature gate. The one exception is a
guide under [Feature guide](#feature-guide), which is no promotion. A merged or shipped
PR does not establish that its release is available. Any later promotion run
checks release state and prepares drafts under its own requested scope.

## After an authorized merge

Use trunk-based development. An authorized merge ends the PR branch's
lifetime, and the merge is not finished until that branch is gone. Authority
comes from the Merge row of `references/authority.md`: a separate owner
approval, or, in a repository whose default-branch loop settings opt in, a
contract-verified merge with every condition that section lists, including an
exit-0 `bun scripts/loop/cli.ts merge-eligibility` at the exact PR head and the
semantic checks it prints, recorded in the report.
Merge without `--delete-branch`, then run `after-merge` for that PR as
`references/branches.md` describes. It removes the remote branch, its stale
tracking ref and the local branch, but only while their tips are contained in
the merged PR head. A branch with commits pushed after the merge is kept. It
also removes the branch's clean worktree, the one with no changed tracked or
untracked files, and keeps it with a reason when it holds ignored files, is
locked, or is the worktree `after-merge` runs from. Approving the merge is the
request for that removal.

When the branch belongs to a work item, which `bun scripts/items/cli.ts status`
shows, run `finish --ready --hosts` as `references/items.md` describes instead
of `after-merge`. An item whose chat is this session ends after this session is
archived; say so in the report.

Report every outcome and kept reason. A feature shipped from its owning
worktree is removed, with its branch, by the next sweep. When GitHub's
`delete_branch_on_merge` setting is off, say so and suggest a branch-hygiene
plan, which proposes enabling it. A ship request alone does not authorize a
merge or repository-setting changes; outside a contract-verified merge, ask
the owner for the merge.

## Follow-up review after merge

This step applies when the resolved `conventions/feature-documents.md` names the product profile as the
context for severity, which its Review log section does when it rates findings by consequence. On an
older revision, skip this whole section: run nothing from it, and do not mention a follow-up review,
Deferred verdicts or a pin change in any reply or report.

It judges what the feature deferred against what was built, so it runs once the feature's PR is merged,
whatever `bun scripts/loop/cli.ts delivery` reports. A document is `complete` before its PR merges, so
the trigger is the merge itself: the feature's PR is merged, or the `complete` document is on the
default branch. Ship runs it right after an authorized merge it performed. Invoked on a merged
`complete` document, ship runs only this step, after any [guide work](#feature-guide) that is left. On a
`complete` document whose PR is not merged, it keeps the normal delivery path above and says nothing about
this step. The feature's writing is over: this step edits only the document's `## Deferred`
section, on its own branch, and needs no feature writer entry or handoff.

1. **Verdicts.** For each entry whose `Verdict:` is `pending`, inspect the tree at the merge commit and
   give one of drop, follow-up or gap, with one line of reason:
   - drop: no user of the merged feature needs it now or later, or the merged feature already covers it;
   - follow-up: a user would benefit from it later, and the merged feature works without it;
   - gap: a user of the merged feature hits its absence now.
2. **Ask once, or record drops.** When every pending entry is a drop, ask nothing about recording. An
   explicit ship request covers it, and so does the owner's approval to merge the feature's PR when this
   step runs right after that merge. "Continue", a resume, an issue's text or a contract-verified merge
   covers nothing; without cover, ask whether to record. Show each drop with its reason, link the PR, and
   say that merging it needs the owner's approval and that they can object there or in the session.

   Otherwise ask the owner one question before you change anything. Show the gaps first, then the
   follow-ups, each with an issue preview (title, body and labels), then the drops, one line each. Say that
   the answer approves recording all shown verdicts in a docs PR, and that an item they do not select is
   recorded as not filed (owner declined). Offer these replies: record and file the named entries, record
   and file none, do not record. "File none" therefore approves recording; do not ask twice. Ask again only
   when an answer settles neither.

   After a refusal, or when the request forbids pushing or publishing, file nothing, make no branch,
   worktree or commit, and report the entries as pending. `references/authority.md` gives the same rule.
3. **No duplicates.** Before filing an entry, list the repository's issues with
   `gh issue list --state all`, not the search index, and record an existing issue whose body ends with
   that entry's `Deferred:` line instead of filing again.
4. **File.** File each approved item with
   `bun scripts/labels/cli.ts file --operation follow-up --repo <checkout> --type <type label>`: the
   feature type for a follow-up and the bug type for a gap, as `references/issues.md` describes. Each
   body ends with `Deferred: <document path> D-<nn>`.
5. **Record.** Make one temporary worktree on a new branch `docs/follow-up-<slug>` from the remote
   default branch, or on that branch when a rerun finds it. Write every verdict into the document's
   Deferred section there, and each issue link right after that issue is created. A `Verdict:` reads
   `drop, <reason>`, `follow-up <issue link>`, `gap <issue link>`, `follow-up, not filed (owner declined)`
   or `gap, not filed (owner declined)`. Make one documentation-only commit, push the branch, open its PR
   or update the existing one, and remove the temporary worktree. Never push to the default branch. This
   step never merges the PR itself; it merges later only under the Merge row of `references/authority.md`,
   which in an opted-in repository includes a contract-verified merge through a class that covers the
   document's path. A PR that records drops without an owner answer always needs the owner's separate
   approval to merge and never qualifies for a contract-verified merge.
6. **Partial runs.** If an issue creation fails, still commit and push what was recorded, report the step
   as partial, and stop. A rerun asks the owner again for the entries still pending and adds its commit to
   the same branch and PR; matching through the issue list files only what is missing.

Two sessions running this step on one feature at the same time can file an issue twice; that limit is
accepted.

The report on a merged feature ends with the number of pending Deferred entries, and names this step
while any remain, including when the merge happened elsewhere.

## Report

The knowledge line; the gate result, quoted; the branch, the pushed commit, the PR and its linkage, the
issue update, CI as observed, and each residual; anything partial, naming exactly what succeeded; the page
and revision used to edit the prose; and that merging waits for the owner.
With `feature_guide: required`, every ship report also lists the open guide PRs whose feature has merged, and what each
one waits for.
