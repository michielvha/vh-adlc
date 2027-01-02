# Spec reference: saved owner summary, the guide line, older-convention review, drift re-reviews, and owner summary checklist

Read this reference from `skills/vh-adlc-spec/SKILL.md` for saved owner summary rules, for the guide line of a project with feature guides, when working against an older convention without `A spec review is one advisory pass.`, during drift re-reviews, or when preparing the owner-facing conversation summary.

## Saved owner summary

- When the resolved template includes `### Owner summary` inside Context, write that subsection for
  the owner before the background detail. Use its guidance rather than creating a second template.
  On a normative revision, refresh it against the changed scope; before acceptance, reconcile its
  decisions and proof wording with the current document. Keep planned checks distinct from observed
  results. Summary-only corrections do not create acceptance or change the normative baseline.
- Keep the conversation summary below even when the document already contains its saved summary.
  Untouched historical documents need no summary backfill; preserve returned review records exactly.

## The guide line

This section applies only when `cli.ts context` prints `feature_guide` as `required`.

Answer one question: after this feature, can a user of the product do something new, or must they do something
differently? If yes, the feature needs a guide. Look for an existing page to extend before you name a new one. Then
write one line in Scope, in one of these forms:

- `Guide: <page>; <what the reader can do with it>; images: <each image and its place, or none>.`
- `Guide: none, <reason>.`

Say the same in the Owner summary, so the owner sees the answer before accepting. Accepting the document is the
owner's request for the images that the line names, including screenshots and diagrams, at that page only.

The guide is no acceptance criterion and no task, because the loop finishes both before the review. Ship has it
written after it has delivered the feature PR.

## Older-convention review steps 1 and 2

1. Do Before each review in `skills/vh-adlc-spec/SKILL.md`, then commit the document; a review targets an exact
   commit. Call it X. When `vh-adlc fresh` shows the
   spec review stale from drift alone (covered changes on the default branch, an unchanged baseline),
   first bring that work in. With a `branch` field, run `git merge origin/<default branch>` on the feature
   branch in its owning worktree; without one, run `git merge --ff-only origin/<default branch>` on the
   default branch. Git keeps unrelated uncommitted work through either. Let Git decide whether it can: if
   it refuses, report its message and stop, never stash or discard anything to get past it. If the merge
   changes the normative baseline, revise instead, as below. X is then the resulting commit. If drift
   alone prompted the re-review of a `planned` or `in-progress` spec, follow the drift re-review limit below.
2. Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes, with the document, X, kind
   `spec`, the docs revision, the binary path, the plugin pin and the scope
   `bun scripts/loop/cli.ts review-scope` prints for X. If dispatch is impossible, write the handoff and leave
   the review pending.

## Older-convention nit rule

The nit rule applies when the resolved `conventions/feature-documents.md` states it: its Review log
section says that a baseline nit alone never triggers a revision. A page that only
lists `nit` as a record value does not state it. When it applies, follow it in that same commit: fix
every nit of the pass, factual or judgement and in any section, only when the pass's blocking or
should-fix findings change the normative baseline, and never a free-text widening nit. Raise no nit as an Open Question. List every nit you did not apply, from every pass this run
handled, with its review and finding IDs and one line, in your report and the owner-facing summary, not
in the document; under severity by consequence in `skills/vh-adlc-spec/SKILL.md` the summary triages
them as that section says. When the resolved page does not state it, apply a factual nit like any other factual
finding and turn a judgement nit into an Open Question, as before the rule, and say in the report that
the nit rule needs the plugin's own pin from `knowledge.md`.

## Drift re-reviews

This section applies only under a convention without the advisory sentence.

If a clean re-review leaves the accepted baseline intact, keep the acceptance and finish the review.
When a blocking finding requires a revision, revise once against the accepted scope. Limit edits to
what the default-branch changes affect and to defects a finding shows in the feature's behavior or
proof. Apply the same limit to nits.

If a finding calls for a new mechanism or guidance beyond the feature, leave it out of the revision.
This includes new release or publication checks, tool pins and extra procedures. Ask the owner one
question about the extra work and recommend dropping or deferring it. If there is no fix within scope
for a blocking finding, wait for the owner before requesting another review.

After the revision, request one independent follow-up. If it is clean, follow the acceptance step for
any changed baseline. If it still has a blocking finding, record the pass and stop. Wait for the owner
before revising or requesting another review. Say what the feature does, why it is blocked and what
you propose. Usually that means returning to the accepted text with only the fixes the feature needs.
Use plain feature terms in this report, without review IDs, finding codes or convention names.

## Owner-facing summary checklist

Whenever you finish spec work, summarize the current spec in the conversation. Before each acceptance
or renewed acceptance request, give the owner enough information to decide without reading the document
end to end or reopening earlier progress updates. Scale the summary to the feature; use plain language
and a few short paragraphs or bullets covering:

- The problem, intended outcome and proposed user-visible behavior.
- What is included, what stays unchanged or local, and what is excluded.
- Significant defaults, side effects, permissions and trade-offs.
- Migration, compatibility and rollback when relevant.
- The validation plan, current review result, and remaining blockers, limitations or deferred tests.
- Exactly what acceptance authorizes and which later actions still need separate approval.

For a revised spec, explain what changed since the last accepted version. Distinguish planned checks
from executed checks and spec review from implementation verification. Link the full document for
details; a link, review verdict or list of criterion IDs does not replace the summary. The document
remains the canonical scope and the existing acceptance and status gates still apply.
