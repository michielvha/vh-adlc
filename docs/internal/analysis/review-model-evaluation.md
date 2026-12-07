---
issue: https://github.com/michielvha/vh-adlc/issues/270
---

# Analysis: open-ended reviews against criterion-verdict reviews

Measured on 2026-12-06 against `b7aea331` (origin/main), with plugin 0.45.0 and conventions
`vhco-pro/docs@1fbe501`. This is phase 1 of [#270](https://github.com/michielvha/vh-adlc/issues/270): one review
under each model at fixed commits of three finished features, compared against what those features' review logs
and later history show mattered. The conclusions come from primary sources read in this run: the three features'
review logs and Git history, 17 review runs, and the Codex session logs of those runs. The evidence, including the
candidate briefs, the harness, every returned record and the grading key, is in
[`docs/internal/evidence/review-model-eval/`](../evidence/review-model-eval/).

## The two models

**Current.** Today's `agents/vh-adlc-reviewer.agent.md` for features and `references/maintenance-review.md` for
maintenance, with the scope `review-scope` computes. Findings are rated blocking, should-fix or nit. A spec loop
runs until a pass has no blocking finding or the convergence trigger asks the owner.

**Candidate.** Briefs written for this evaluation
([spec](../evidence/review-model-eval/candidate-spec.md),
[implementation](../evidence/review-model-eval/candidate-impl.md),
[maintenance](../evidence/review-model-eval/candidate-maint.md)):

- The spec review runs once, as a full pass. It receives the document's Scope `Not handled:` lines and its
  Deferred entries as a list and does not raise them again. Every finding is advice, ranked by impact.
- The implementation review returns one verdict per acceptance criterion (met, not met, untested, not verified)
  from what it ran, plus up to five advice findings. Only a `not met` verdict would send the work back, scoped to
  that criterion. For the maintenance task the criteria are the record's Preserved contract sentences and Required
  checks.

Both models ran through the repository's own command route (`runReviewRoute` in
`plugins/vh-adlc/scripts/loop/review-route.ts`): an export or private clone of the commit, the macOS
`sandbox-exec` write boundary, and Codex's session log attesting `gpt-6.2-sol`. Only the brief differed. The
harness is [`eval.ts`](../evidence/review-model-eval/eval.ts).

## Ground truth

Three readers classified every blocking and should-fix finding in the three review logs. Each finding was judged
by its disposition and by what the next revision changed. A grader then matched each run's findings to that list.
The grader saw the runs without their severity lines and under shuffled letters. The criterion records still show
which model produced a run. The tiers are:

- **T1**: would ship a wrong result. That covers a code bug, an unmeetable or contradictory criterion, a
  contradiction with the repository's rules, and a security or data-loss gap.
- **T2**: a real hardening or test gap whose fix survived.
- **C**: valid when raised, but the owner later cut that part of the scope.
- **Noise**: a repeat of an accepted limit, an edge case later deferred, wording or process.

The owner has not graded these tiers. The per-commit ground truth and the grades are in
[`ground-truth.md`](../evidence/review-model-eval/ground-truth.md).

What the logs show:

| Feature | Rounds | Blocking and should-fix | Real | Noise or cut |
| --- | ---: | ---: | ---: | ---: |
| [#226](https://github.com/michielvha/vh-adlc/issues/226) Git calls (maintenance) | 4 (1 filtered) | 12 | 8 | 4 |
| [#239](https://github.com/michielvha/vh-adlc/issues/239) worktree start | 12 | 87 | 16 shipped, 11 later cut | 60 |
| [#220](https://github.com/michielvha/vh-adlc/issues/220) retro adoption | 39 | 247 | 143 | 104 |

In #220 about 15 of the real findings were defects that the previous round's own fix had introduced, and the
accepted limit D-12 was raised again in about 14 rounds. In #239, R-5 and R-9 to R-11 changed nothing that
shipped. Ten Codex rounds of #239 missed a contradiction that did ship: `vh-adlc-implement/SKILL.md:59` still
tells a session to enter a worktree with the host's tool. The orchestrator now works around it by hand. #220's
reviews missed a Linux-only test failure and an install script that ignores exit codes
([#271](https://github.com/michielvha/vh-adlc/issues/271)).

## Runs

The plan was 16 runs plus 2 spares; 17 ran. The fixed commits are as follows.

- #226: `aadbca9d`, the cache design, which held 4 known T1 defects. `53c8f57f`, the batched design, which held 1
  T1 and 1 T2.
- #239: `54174540`, the first spec draft. `c449bcb0`, the implementation head.
- #220: `fc4a6efe`, the first spec draft. `8a050cd2`, the first text the owner accepted; it still held the
  unmeetable AC-08. `4f72fa4d`, the first implementation head.

Each commit got one Codex run per model. #220 at `8a050cd2` also got one Claude host run per model. OpenAI's
filter stopped the candidate run at `aadbca9d` with "flagged for possible cybersecurity risk" and no records.
The same filter had stopped R-2 of #226 in the original loop. That run was repeated once with the same brief,
which used one spare. The other spare, which was not enough for the planned Claude pair at `4f72fa4d`, went unused.

## Measured results

Codex runs, seven commits, one pass per model per commit:

| Commit | Current: T1 / T2 / C / Noise | Candidate: T1 / T2 / C / Noise | Known T1 present |
| --- | --- | --- | ---: |
| #226 `aadbca9d` | 1 / 1 / 0 / 1 | 1 / 1 / 0 / 4 | 4 |
| #226 `53c8f57f` | 1 / 1 / 0 / 4 | 0 / 0 / 0 / 4 | 1 |
| #239 spec `54174540` | 3 / 5 / 7 / 4 | 3 + 1 new / 0 / 3 / 0 | 4 |
| #239 impl `c449bcb0` | 0 / 0 / 0 / 2 | 0 / 0 / 0 / 0 | 0 |
| #220 spec `fc4a6efe` | 6 / 4 / 5 / 3 | 5 / 2 / 2 / 1 | 7 |
| #220 spec `8a050cd2` | 0 / 1 / 0 / 2 | 1 / 2 / 1 / 0 | 2 |
| #220 impl `4f72fa4d` | 1 / 4 / 0 / 0 | 1 / 0 / 0 / 3 | 2 |
| **Total** | **12 / 16 / 12 / 16** | **12 / 5 / 6 / 12** | **20** |

Each model caught 12 T1 defects. The current model's 12 were all known. The candidate's were 11 known and 1 new: the
spec and tasks skills need a default-branch worktree that the #239 design cannot give. Between them they caught
15 of the 20 known T1 defects, so their misses differ:

- Only the current model caught the file-and-directory refusal gap at #226 `53c8f57f` (T1) and its bare-store test
  gap (T2). It also caught the primary-checkout case of #239 and the #220 grader that failed a correct run.
- Only the candidate caught the shipped `SKILL.md:59` contradiction of #239 and the cross-repository write at #220
  `8a050cd2`. It also caught the `Date.parse` bug at #220 `4f72fa4d`, which accepted 31 November.
- The current model marked #220's AC-02 and AC-03 met at `4f72fa4d`, relying on the passing suite. They fail
  because of that `Date.parse` bug.

The current model found three times as many T2 gaps (16 against 5). Most of the difference is at #239's first draft
(5 against 0) and in #220's implementation test harness (4 against 0). The candidate's implementation runs
returned no advice findings at all. Where a check needed an environment the reviewer lacked, the candidate wrote
`not verified` and did not judge whether the test itself was adequate.

The current model raised twice as much scope the owner later cut (12 against 6). That is what grows documents
between rounds. At #220 `8a050cd2` its first finding re-raised the accepted limit D-12 again, though its brief
says not to.

Each model returned two verdicts the grader judged wrong. The candidate marked a contract item met at #226
`aadbca9d` while describing the defect's mechanism, and marked #220's AC-08 not met on an over-literal reading.
The current model's two wrong verdicts were the AC-02 and AC-03 passes above.

**AC-08 and the limit list.** No run caught the unmeetable AC-08 at `8a050cd2`: not Codex or Claude, and not the
current model or the candidate. No accepted limit or Deferred entry covers it, so the candidate's limit list hid
nothing here. In the original loop, R-13 (Claude) accepted that text and R-14 (Codex), at `1fbaf815`, found the
defect. A single pass caught it there, and the four passes here did not. The loop found it by drawing again.

**Single passes vary.** At #226 `aadbca9d` each model found one of the four T1 defects. The original R-1, an
earlier brief on the same commit, found all four. With one pass per cell, a difference at one commit is within
that variance. Only the totals carry weight, and they are thin.

**Hosts.** At #220 `8a050cd2` the Claude host returned 1 finding (current, noise) and 2 (candidate, 1 T2). The
Codex candidate on the same commit found the T1 cross-repository write. The proportional-review analysis
([D-19](proportional-review-label-losses.md#d-19-why-the-codex-loop-keeps-raising-blocking-findings)) found
that Codex rates about four times as many findings blocking as Claude. Here Codex also found more that was real.

## Cost

One pass costs the same under either model:

| Codex, 7 runs each | Mean wall time | Mean uncached input | Mean output |
| --- | ---: | ---: | ---: |
| Current | 247 s | 109k tokens | 10.7k tokens |
| Candidate | 248 s | 111k tokens | 10.7k tokens |

Total input per run was 0.7 to 3.7 million tokens, 86 to 97% cached. The filtered run spent 301 s and 96k uncached
tokens and returned nothing. The Claude host runs reported 51k tokens in 109 s (current) and 108k in 279 s
(candidate), as the host's usage counts them, which is not comparable with Codex's split.

The saving is in rounds. At about 110k uncached tokens and 4 minutes a pass, #220's 39 rounds cost on the order of
4 million uncached tokens and about 2.5 hours of review time, before any author time. Some of those rounds ran on the
Claude host, so this is an approximation. Each current spec pass at these commits still held blocking findings
(6 at #239's draft, 11 at #220's draft, 1 at #220's accepted text). Under today's rule each one would start
another round.

Rounds each model would need, estimated:

| Feature | Current (actual) | Candidate (estimated) |
| --- | ---: | ---: |
| #226 | 4 | 3 to 4: one per design, and scoped reruns for `not met` items |
| #239 | 12 | 2: one spec review, one implementation review with both criteria met |
| #220 | 39 | 4 to 5: one spec review, one implementation review, two or three scoped reruns |

The candidate estimate assumes the author fixes each `not met` criterion once. It also counts the misses
above as costs, which the table cannot show. Under the candidate, a defect that a later spec revision introduces
gets no spec review at all, as the AC-08 clause did after R-10. Whether such a defect would surface as a `not met`
criterion at implementation is a hypothesis this evaluation did not test.

## Harm and the simplest alternative

The harm: a few developers, on most features, wait days for 12 to 39 review rounds. Each round costs about
110k uncached Codex tokens and 4 minutes, plus the author's revision. The rounds grow scope the owner later
cuts and re-raise limits the owner already accepted. It does not heal on its own: today's rule continues while
any blocking finding remains, and a Codex pass on these documents always held one.

The simplest alternative is a cap on review rounds, which the owner rejected on 2026-12-06. The next simplest is
D-19's "prefer the Claude host route for spec review". The one host comparison here does not support it: the
Claude passes at `8a050cd2` found less that was real than the Codex candidate did. The candidate model is no new
machinery. It changes two briefs and removes the loop rule, and with it the convergence trigger.

## Hypotheses still open

- Whether an unmeetable criterion that a late spec revision introduces surfaces as `not met` at implementation.
- Whether asking the implementation review to judge each criterion's test (would it fail if the criterion broke?)
  recovers the T2 test gaps the candidate missed, without new rounds.
- Variance: each cell is one pass. Repeating cells would narrow the per-commit comparisons; the owner has not
  asked for that.

## Verdict

Act now, through a phase 2 feature, after the owner decides. Recommendation: adopt the candidate model. Add one
sentence to its implementation brief: before writing `not verified`, judge whether the test that establishes the
criterion would fail if the criterion broke, and report `untested` when it would not. On these three features the
candidate caught as many T1 defects per pass as the current model (12 each). It raised half the scope the owner
later cut, and it would have finished #239 and #220 in about 2 and 5 rounds instead of 12 and 39. It caught
fewer T2 gaps (5 against 16) and missed one T1 the current model caught. The owner should know that before
deciding.
