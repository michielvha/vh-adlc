# Grading brief

You grade independent review outputs against a ground truth. Read only. Do not edit the repository at
the repository checkout (read files at an exact commit with
`git show <commit>:<path>` run from that directory, one plain git command per call). Read only the files named
here; do not look for other files in the scratch directory.

Each grading set file holds two or more reviews of the same document at the same commit, labelled with letters.
Severity lines were removed on purpose. Grade each review on its own merits. Do not guess which process produced it.

Ground truth: ground-truth.md in this directory (the sections above Grades), plus the feature's own Review Log in
the current file (see your task) for the full text of each earlier finding and its later disposition.

Tiers:
- T1: a defect that would ship a wrong result: a code bug, an unmeetable or contradictory criterion, a
  contradiction with the repository's rules or code, a false claim an implementer would act on, a security,
  credential or data-loss gap.
- T2: a real hardening or test gap whose fix mattered (it survived into shipped text or code, or would have).
- C: valid at the time but the owner later cut that part of the scope (it did not matter to what shipped).
- Noise: re-raises an accepted limit or Deferred entry, an edge case later deferred, wording or restatement,
  process or bookkeeping (CI pending, records, authority citations).

Steps for each grading set:
1. List the known T1 and T2 defects present AT THAT COMMIT: earlier-loop findings classed REAL whose defect exists
   in the text or code at that commit (check the text at the commit; a defect introduced by a later revision is
   not present), plus known misses from the ground truth that exist at that commit. Give each an ID (GT-1...).
2. For every finding and every non-met criterion verdict in each review, assign: the GT ID it matches (same root
   cause, not just the same section), or a tier for a new finding. For a new finding, check it against the text
   or code at the commit before calling it real; if you cannot confirm it, say "unconfirmed" and treat as Noise.
   For a met verdict, note only if it is wrong (a known defect makes that criterion fail).
3. For each review: T1 caught, T2 caught, C, Noise, unconfirmed counts, and the list of GT defects it missed.
4. Note anything a review missed that another review in the same set caught.

Return a compact report per set: the GT list, a per-review table of findings (ID, match or tier, five-word
reason), the per-review totals, and the misses. Be strict and consistent; terse rows.
