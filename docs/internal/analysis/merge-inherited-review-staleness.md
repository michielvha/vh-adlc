---
issue: https://github.com/michielvha/vh-adlc/issues/145
---

# Analysis: implementation reviews made stale by merging the default branch

Measured on 2026-12-22 against `6ff76b00` (origin/main), with the locked binary 0.70.0 and conventions
`vhco-pro/docs@bde4301e`. The conclusions come from primary sources read in this run: `internal/fresh`, the
Git history and review logs of Stackweaver (a private adopter), and a scratch repository. The owner asked for
this kind of staleness to be prevented.

## Summary

`vh-adlc fresh` compares the reviewed commit with `HEAD` and counts every covered path that differs. It does
not ask who changed the path. When a feature branch merges the default branch, other features' changes to
covered paths make its implementation review stale.

Of the two reported incidents, one is exactly this. In the other, the merge added noise, but the review was
also stale for changes the feature branch made itself, and it stays stale under any rule that counts those.

The recommendation is to compare `HEAD` with the merge Git itself would produce from the reviewed commit and
the default-branch commit the branch contains. A covered path that equals that clean merge is the default
branch's change. Any other difference is the feature's, including an edit made inside a merge commit.

## Current behavior

For an implementation review, `state` in `internal/fresh/fresh.go` runs
`git diff --name-only <reviewed commit> HEAD` and reports each path that matches `covers` as
`covered-changed`. The only exemption is a version-only change to a file listed in `.vh-adlc/fresh.yaml`.
`complete` requires `impl_review_fresh`, and under the advisory convention a third implementation review needs
the owner's yes (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`, Rounds under the advisory convention).

The loop also requires merges: authority.md forbids rebasing a commit that a Review Log row names, so
`git merge` is the only way to bring in the default branch.

The conventions leave the decision to the binary. `feature-documents.md` (Conditions) says `vh-adlc fresh`
decides staleness from Git, and its list of stale causes does not mention covered changes. A new rule needs no
convention change.

## Incident 1: check mode (Stackweaver #1376)

| Step | Commit | Fact |
| --- | --- | --- |
| Review R-4 | `7bf78ca77` | 15 of 18 criteria met; the other 3 covered by the owner's residuals |
| Record R-4 | `d10f77d1b` | Changes the feature document |
| Merge main | `b899879ec` | Merges `7f0ff10b5`. `git show --remerge-diff` is empty: no conflict, no manual edit |
| Review R-5 | `b899879ec` | Same verdicts as R-4 |

`fresh` at `b899879ec` reports R-4 stale for one path, `scripts/changelog/data/changes.json`. The merge brought
one commit that touches it, `c23c7d4b4`, which adds a source commit to another change's existing record. The
feature had authored nothing since its review.

R-5 was the feature's fourth implementation review, so it needed the owner's approval, on a fix a client was
waiting for. Its record landed ten minutes after the merge commit. The reviewer noted that nothing the
integration tests cover had changed.

## Incident 2: client catalogue (Stackweaver #1218)

`fresh` at `5e80eb861` reports R-4 (`fd6a85846`) stale for seven covered paths. They have two origins.

| Path | Origin |
| --- | --- |
| `backend/internal/api/v2/openapi/spec.json` | Clean merge of main |
| `backend/internal/api/v2/routes/routes.go` | Clean merge of main |
| One golden error case under `routes/testdata/golden/` | Clean merge of main |
| `docs/api-reference/openapi.json` | Clean merge of main |
| `backend/internal/apiclient/client.go` | Feature commit `0fd27751a`, a comment change made after R-4 |
| `backend/internal/api/v2/openapi/stamp.txt` | Merge conflict resolved by hand |
| `backend/cmd/openapi-gen/testdata/base-operations.json` | Edited in the merge commit after a clean automatic merge |

Four of the seven are inherited. The last three are changes made on the feature branch, so this review is
correctly stale. A merge-aware rule would have cut the re-check from seven paths to three; it would not have
avoided the third review.

`base-operations.json` also shows why the rule must look inside merge commits. Git reported no conflict in that
file, and its content still differs from the automatic merge.

## How often it happens

A script replayed the recommended rule over every pair of consecutive implementation reviews in Stackweaver's
review logs whose first commit is an ancestor of the second.

| Measure | Value |
| --- | --- |
| Review pairs | 52 |
| Pairs where the branch took in main in between | 26 |
| Covered paths reported in those 26 pairs | 1,142 |
| Paths that count under the recommended rule | 552 |
| Pairs with only inherited changes | 2 |

The two are check mode R-4 to R-5 and hosted job pod resources R-47 to R-50. The second also had a spec
revision in between, which makes a review stale by itself. So the rule would have avoided one past review
completely. In 22 of the other 24 pairs it only shortens the list of changed paths, and in 2 it changes nothing.

The script takes the newest first-parent commit of main contained in the later review as the merged commit,
because the remote ref's position at the time is not recorded.

The exposure is larger than that count. Main took 124 first-parent commits from 2026-12-15 to 2026-12-22, and
15 of them touched `changes.json`. A finished feature that covers that file is likely to go stale whenever it
merges main before shipping.

## Harm and the simplest alternative

**Harm.** A feature with a clean review pays for another independent review with no change of its own, and from
the third review on it also waits for the owner. It does not heal: each later merge of main can trigger it
again. It falls on finished work about to ship.

**Alternatives without machinery.**

- Keep shared append-only files out of `covers`
  ([#145](https://github.com/michielvha/vh-adlc/issues/145)). This would have avoided incident 1. It
  contradicts the definition of `covers` as every path whose change can affect the feature, because a check
  mode criterion judges that feature's own changelog record. It does nothing for shared source such as
  `routes.go`.
- Merge main only just before the review. Main moved about 15 times a day here, so ship merges it again.
- Give a standing approval for such reviews. The owner stops waiting, and the review still runs.

None of these prevents the harm. The change below is one Git command and one comparison in the function that
already decides freshness, with no new setting, so it beats them.

## Options for the rule

| Option | Result |
| --- | --- |
| A. Ignore a path that the default branch also changed | Rejected: a feature edit to the same file would be hidden |
| B. Walk the commits since the review that are not on the default branch, and inspect each merge with `--remerge-diff` | Works, but counts a change that a later commit reverted, and needs separate logic for merges |
| C. Compare `HEAD` with a clean three-way merge of the reviewed commit and the merged default-branch commit | Recommended: one comparison of content, whatever the shape of the history |

### Option C

With R the reviewed commit, D the default branch and M the merge base of `HEAD` and D:

1. List the covered paths that differ between R and `HEAD`, as today.
2. Compute the merge of R and M with `git merge-tree --write-tree`.
3. Report a covered path as `covered-changed` when that merge has a conflict in it, or when its mode or content at
   `HEAD` differs from the merge's.
4. Leave out the remaining paths from step 1.

Step 3 looks at every covered path, not only those from step 1. A merge commit that drops main's change to a file
leaves it equal to R, so step 1 alone would miss it. The spec review found this; one review pair in the replay has
such a path.

Results in a scratch repository where the feature changed `f`, main changed `f` and `g`, and the review sits on
the feature commit:

| Case | Paths that still count |
| --- | --- |
| Clean merge of main | none |
| Merge that drops main's change to `g` | `g` |
| An extra edit to `f` made inside the merge commit | `f` |
| A feature commit to `g` after the merge | `g` |
| Merge of a sibling branch that edited `g` and is not on main | `g` |
| Reviewed commit already on main, then an edit to `f` on main | none, which is wrong |

On the real incidents the rule gives no path for check mode and the three expected paths for the client
catalogue.

### What the design must handle

- **Reviewed commit already on the default branch.** M then contains the feature's own later commits, so the rule
  would hide them, as the last row shows. The rule must apply only when R is not reachable from D, and
  otherwise keep today's comparison.
- **Conflicts.** A conflicted path always counts, even if the resolution equals one side, because a person chose it.
- **No writes.** `git merge-tree --write-tree` writes objects. `fresh` is a read-only command that reviewers run
  where the Git directory may be write-protected, so the objects need a temporary directory.
- **Old Git.** `git merge-tree --write-tree` needs Git 2.38 and the binary supports 2.35. An older Git, more than
  one merge base or a failed merge must fall back to today's comparison.
- **A stale default-branch ref.** If the ref is behind what the branch merged, the extra changes count. The
  operations already fetch first.
- **Visibility.** `fresh` should list the paths it left out, as it does for `version_only`.

### What the rule gives up

Two changes can merge cleanly and still break each other. Today such a merge gets a review only when it touches
a covered path. With this rule it relies on the checks ship runs at the head commit. That is a real loss for a
file both sides edited, such as `routes.go`, and the spec should put it in front of the owner.

A change that reaches the default branch by another route, such as a direct push, also counts as inherited. The
default branch's own controls apply to it.

Spec review freshness stays as it is: it deliberately measures what the default branch changed.

## Verdict

Act now, with option C, through a feature document under `docs/specs/`. The guidance proposed in #145 stays
useful for spec reviews and is a separate change.

## Sources

- [git-merge-tree](https://git-scm.com/docs/git-merge-tree): `--write-tree` creates tree objects, exits 0 for a clean
  merge, 1 for conflicts and another code when it cannot complete. The behavior above was observed with Git 2.56.0.
- [Git 2.38 release notes](https://github.com/git/git/blob/v2.38.0/Documentation/RelNotes/2.38.0.txt): `git merge-tree`
  gained the mode that computes a merge and writes its result as a tree.
