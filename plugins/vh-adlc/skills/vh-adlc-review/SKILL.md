---
name: vh-adlc-review
description: Run an independent implementation review of a vh-adlc feature at an exact commit, store the reviewer's criterion records as returned, and untick what was not met. Use only when the owner invokes /vh-adlc-review or a resumed vh-adlc feature's next step is review; for a spec review use /vh-adlc-spec review. Generic vh-adlc requests use lifecycle intake.
---

# vh-adlc-review

## Generic intake

For generic vh-adlc requests without an operation name, follow `references/lifecycle.md`; then continue here.

The plugin directory is two levels above this skill's own directory. Every path below that starts
with `references/` or `scripts/`, and `knowledge.md`, is in that directory.

Input: a feature document, its issue, or its slug, and optionally the model to review with. Follow
`references/loop.md`, `references/authority.md` and `references/review-protocol.md`.

## Loop routes

Before recording findings or editing the feature document, follow
[feature writer entry](../../references/authority.md#feature-writer-entry) in its owning checkout.
Independent read-only review does not acquire a reservation.

This operation's loop role and route come from `.vh-adlc/loop.yaml` through
`bun scripts/loop/cli.ts route` (`references/loop-settings.md`); without the file, every role keeps the
host default. Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names: the repository's instruction
files and its project procedure, whose local rules apply alongside this procedure. If its `plugin.stale` is true, stop before any write and report its `warning`: the session runs an older plugin than the host has installed. If it reports `plugin.binary_warning`, run only the binary `scripts/ensure-vh-adlc.sh` prints, never a `vh-adlc` found on PATH. A reviewer role's `command` route runs through `bun scripts/loop/cli.ts review` in place
of the host dispatch described below, as `references/review-protocol.md` (Routes) describes: a `ready`
outcome is stored like a host reviewer's records, and a `pending` outcome leaves the review pending. A
`host` route that names a model dispatches with it as a requested model.

## Start

1. Get the binary and run `vh-adlc knowledge` with `conventions/feature-documents.md`,
   `conventions/delivery.md` and `guides/humanize-prose.md`. Report the one-line result and read the pages
   from the cache.
2. Run `vh-adlc find`, then work in the feature's owning worktree. The handoff rule in
   `references/authority.md` applies before you record anything.
3. Run `git fetch origin <default branch>`, then `vh-adlc fresh <doc>`, and quote it.

## Fix the target

A review that can complete the feature targets an exact commit with nothing relevant left uncommitted.

- If `fresh` reports `feature_tree` not clean, the paths it lists are relevant changes. Do not review yet:
  the next step is `/vh-adlc-implement`, which commits only those changes. Never stash, discard or commit
  someone else's unrelated work to get a clean tree.
- Only when the owner asks for a diagnostic review of uncommitted work, review the working tree, with its
  relevant untracked files, and record the commit as `<sha>+dirty`. Such a review never counts as current.
- Otherwise the target is the owning worktree's `HEAD`. Call it X.

## Dispatch

Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes, with kind `implementation`,
commit X, the repository directory, the document, the docs revision, the binary path and the plugin pin.

- With no reviewer model named, omit the model override on every host and inherit its configured
  default, as the protocol describes.
- With a model named, pass it as given. If the host refuses it, do not fall back: leave the review pending
  and list the models the host offers.
- If the reviewer cannot be dispatched at all, write a self-contained handoff (the document, X, the record
  format the standard gives at the revision, and the commands that establish each criterion) for the owner
  to run elsewhere, and leave the review visibly pending. Never review it yourself and call that
  independent.

## Store and apply

1. Apply the model eligibility rules in `references/review-protocol.md`. A requested model must match.
   An unrequested default may report `MODEL: unknown`; record `unknown` and report that
   model identity was not attested, without claiming a match. Never infer it from the main session.
   When the protocol leaves the review pending, store nothing: report the pending handoff and stop.
2. Otherwise store the returned text after its `MODEL:` line, byte for byte, under the next `### R-<n>`,
   with a Review Log row at X recording the kind, the model that valid header names and the
   isolation (`procedural` unless the host is verified to enforce the reviewer's restrictions). Run
   `vh-adlc review check <doc> --review R-<n> --returned <file>` and quote its result. On a command route
   `<file>` is the outcome's `records_file`, unchanged. On a host route, save the returned text to a scratch
   file outside the repository before you store it, and use that file.
3. For every criterion the review did not return as `met`, untick it and add an evidence line naming
   `R-<n>` and the verdict. Leave a criterion it returned as `met` as it is, with its own evidence line.
4. Run `vh-adlc lint <doc>`, edit the commit message and the Review Log outcome with
   `guides/humanize-prose.md` at the resolved revision, stage the document alone and commit on the feature
   branch. Do not push.
5. Run `vh-adlc next` and report where it routes the feature: usually `/vh-adlc-tasks` for the criteria
   that are not met, or `/vh-adlc-ship` when everything is met.

Never edit a returned record, never change a verdict, and never tick a criterion the review did not return
as `met`.

## Rounds under the advisory convention

When the resolved `conventions/feature-documents.md` contains `A spec review is one advisory pass.`, these rules
bound the implementation reviews:

- Findings are advice: they never untick a criterion or start a review. List them in the report as follow-up
  candidates; filing an issue for one keeps the authority rules in `references/authority.md`.
- When a criterion is not `met` and the author has fixed it, one re-check review runs. Dispatch it with
  `--recheck <AC-NN,...>` naming those criteria and `--since <commit>` naming the commit before the fix, or pass
  the same two values in a host dispatch. It still returns every record.
- A third implementation review needs the owner's yes before a third dispatch. Without it, report the criteria that
  are still not `met` and ask the owner to residualise them or let the work wait.

Under a convention without that sentence, the steps above apply as they stand, with no limit on reviews.

## Report

The knowledge line; `fresh` and `review check`, quoted; the target commit; the model that ran and the
isolation, or the `review pending` line the review protocol describes; each criterion's verdict; what was unticked; the commit; the page
and revision used to edit the prose; and the next step.
