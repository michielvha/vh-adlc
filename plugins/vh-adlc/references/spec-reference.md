# Spec review under older conventions, drift re-reviews, and owner summary checklist

Read this reference from `skills/vh-adlc-spec/SKILL.md` when working against an older convention without `A spec review is one advisory pass.`, during drift re-reviews, or when preparing the owner-facing conversation summary.

## Older-convention review steps 1 and 2

1. Commit the document first; a review targets an exact commit. Call it X. When `vh-adlc fresh` shows the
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
