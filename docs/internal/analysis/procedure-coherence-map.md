---
issue: null
---

# Analysis: procedure coherence map

Measured on 2026-12-22. This is campaign 6 of the deep-review workstream: where do vh-adlc's skills,
references, authority rows and the binary's gates disagree, repeat each other or leave a gap. It is
read-only work. Nothing here is fixed, filed or changed; the last section is the fix list.

## What was read, and at which commits

| Source | Commit | Short name below |
| --- | --- | --- |
| `michielvha/vh-adlc` | `64899672` (origin/main) | paths without a prefix |
| `vhco-pro/docs`, the pin of both repositories | `bde4301e` | `docs:` |
| Stackweaver adapters (`agents/`, `.vh-adlc/`, `CLAUDE.md`, `.claude/commands/`) | `5cca789c3` (origin/main) | `sw:` |

Read in full: `references/loop.md`, `review-protocol.md`, `authority.md`, `lifecycle.md`, `branches.md`,
`issues.md`, `loop-settings.md`, `knowledge.md`; the skills `vh-adlc`, `spec`, `tasks`, `implement`,
`review`, `ship`, `resume`; `agents/vh-adlc-reviewer.agent.md`; `internal/gate`, `internal/next`,
`internal/review`, `internal/fresh/fresh.go`, `internal/doc/baseline.go`, `internal/rules`; the review
route in `scripts/loop/review-route.ts` and the dispatch prompt in `scripts/loop/cli.ts`;
`docs:conventions/feature-documents.md` with its rules block; and Stackweaver's `agents/loop-project.md`,
`.vh-adlc/loop.yaml` and command files. Paths under `references/`, `skills/`, `agents/` and `scripts/` are
inside `plugins/vh-adlc/`.

Not read line by line: the triage, maintenance, audit, docs-drift, docs-impact, docs-truth, blog, seo,
retro, orchestrate, projects, diagram and deep-dive procedures, `internal/clean`, `internal/doc/lint.go`
and the ownership scripts. Claims about them are in Hypotheses only.

Severity: high means it has already cost review rounds or owner time and will again; medium means a
plausible path sends the owner or an agent the wrong way; low means duplication or wording that will
drift. Counts: 2 high, 7 medium, 9 low, 4 hypotheses. 0 security findings reported privately.

## The map

| ID | Rule | Where stated | Where enforced | Conflict | Proposed single source |
| --- | --- | --- | --- | --- | --- |
| C-01 | Bring the default branch in by merge; an implementation review counts while covered paths are unchanged | `references/authority.md:137-140`, `skills/vh-adlc-ship/SKILL.md:79-84`, `skills/vh-adlc-review/SKILL.md:98-99` | `internal/fresh/fresh.go:188-197` | The required merge makes the review stale and spends a capped review | The binary: `fresh` decides who changed a path |
| C-02 | A reviewer reads the conventions and runs the checks itself | `agents/vh-adlc-reviewer.agent.md:27-38`, `docs:conventions/feature-documents.md:326` | Self-report only: `scripts/loop/review-route.ts:265-272`, `internal/review/review.go:25-40`, `internal/rules/rules.go:344-367` | A reply that read nothing can stop a review or pass one | The route: it already knows the cache state and holds the session log |
| C-03 | After the advisory review the author applies findings, then asks for acceptance | `skills/vh-adlc-spec/SKILL.md:130-143`, `docs:conventions/feature-documents.md:252-256` | `next` rules, `docs:conventions/feature-documents.md:396-397` | `next` answers `owner acceptance` as soon as a review is stored | The rules block: one `next` rule per step of the advisory flow |
| C-04 | A lens finding takes the lens's severity; an advisory review never rates blocking | `docs:conventions/feature-documents.md:281` and `:247-248`, `references/loop-settings.md:44` | `scripts/loop/settings.ts:109`, `scripts/loop/cli.ts:71`, `scripts/loop/review-route.ts:510-513` | A `blocking` lens is accepted, sent to the reviewer, and its finding rejects the whole review | Settings validation, keyed on the resolved convention |
| C-05 | `complete` is set by implementation or shipping | `docs:conventions/feature-documents.md:55`, `skills/vh-adlc-implement/SKILL.md:134-139`, `skills/vh-adlc-ship/SKILL.md:86-90` | `next` rule `docs:conventions/feature-documents.md:408`, `skills/vh-adlc-resume/SKILL.md:58` | A feature implement completed but nobody pushed reads as nothing left | Ship alone sets `complete` |
| C-06 | Wording-only corrections need no new review round (owner rule, #169) | Issue #169, `skills/vh-adlc-implement/SKILL.md:131-132` | `internal/doc/baseline.go:21-59`, `internal/gate/gate.go:161-175`, `:201` | Any byte change to a normative section voids acceptance and the criterion records | The convention, with a recorded-correction form the binary reads |
| C-07 | Only the feature's writer, or a session the owner handed it to, writes the feature document | `references/authority.md:39`, `:270-274` | `sw:agents/loop-project.md:23` | Stackweaver's orchestrator writes the acceptance row on another session's branch, and the difference is not declared | `authority.md`: name acceptance recording as an orchestrator write, or forbid it |
| C-08 | Investigate and spec file an issue only on request | `references/issues.md:36`, `references/authority.md:27`, `sw:agents/loop-project.md:73` | `sw:CLAUDE.md:321`, `sw:.claude/commands/investigate.md:2` | The file that wins on conflict still orders the issue | `sw:CLAUDE.md` |
| C-09 | A spec review counts while it is current | `docs/concepts/reviews-and-acceptance.md:170`, `docs:conventions/feature-documents.md:425` | `internal/gate/gate.go:99`; used by no gate or `next` rule | `fresh` reports the one advisory review stale after its own revision; nothing consumes it and resume still reports it | The convention: drop the condition or say what it is for |
| C-10 | One advisory review per draft, one after a normative revision, a third implementation review only with the owner's yes | `skills/vh-adlc-spec/SKILL.md:117-118`, `:145-149`, `skills/vh-adlc-review/SKILL.md:98-99` | Nothing; `next` keeps answering `review` | Counts live in prose only, and one of them says so | State once in `review-protocol.md`; let the binary count rows |
| C-11 | A feature completes when every task is checked | `skills/vh-adlc-implement/SKILL.md:136` | Gate `complete`, `docs:conventions/feature-documents.md:391`, has no task condition | Ship can set `complete` with open tasks | The rules block |
| C-12 | Reviews return complete records with evidence | `docs:conventions/feature-documents.md:236-245`, `:314-320` | `internal/rules/rules.go:285-329`, `:344-367` | A finding needs only its `FINDING` and `SEVERITY` lines; a `met` verdict needs no `EVIDENCE` line | The rules block: name the required lines |
| C-13 | Run only the binary the installer verified, never one found on `PATH` | Every SDD skill, for example `skills/vh-adlc-spec/SKILL.md:56` | `references/loop.md:7-10`, `skills/vh-adlc-clean/SKILL.md:11` | The one operation that deletes files runs the unverified binary | `loop.md`: clean verifies the digest before `--apply` |
| C-14 | Only documentation-only deliveries carry the skip-CI marker | `skills/vh-adlc-tasks/SKILL.md:81-84`, `skills/vh-adlc-implement/SKILL.md:90-94`, `skills/vh-adlc-ship/SKILL.md:97-101` | `cli.ts skip`, for ship only (`skills/vh-adlc-ship/SKILL.md:63-65`) | Three prose copies, one helper that replaces one of them | `cli.ts skip` for every operation that pushes |
| C-15 | The acceptance names a clean review at the current baseline | `docs:conventions/feature-documents.md:427` | `internal/gate/gate.go:166-172` | The prose reads as the review's commit; the code checks the acceptance row's commit | The convention's Conditions table |
| C-16 | Who sets `complete`, where a claim may be made, which steps a setting replaces | `skills/vh-adlc-implement/SKILL.md:49-65`, `:82-100`, `:134-139`, `references/loop-settings.md:64-65` | Prose overrides inside one paragraph | The same step is stated, then replaced two sections earlier in a 17-line paragraph repeated in six skills | One section per rule in `loop-settings.md`; skills link to it |
| C-17 | Shipping needs an explicit ship request | `references/authority.md:29`, `skills/vh-adlc-resume/SKILL.md:57` | `sw:agents/loop-project.md:191` | Stackweaver's standing grant covers implement's hand-off but resume still stops at `ship` | `sw:agents/loop-project.md`: say whether the grant holds on resume |
| C-18 | Small adapter drift (four items) | See the detail | | | |

## High

### C-01: the required merge makes the implementation review stale

This is the rule side of [#145](https://github.com/michielvha/vh-adlc/issues/145) and of
[merge-inherited-review-staleness.md](merge-inherited-review-staleness.md), which holds the measurements.
The fix is being implemented on `fix/merge-aware-freshness`; this entry only maps the rules that collide.

- `references/authority.md:137-140` forbids rebasing a commit a Review Log row names and makes `git merge`
  the only way to bring in the default branch.
- `internal/fresh/fresh.go:188-197` diffs the reviewed commit against `HEAD` and counts every covered
  path, whoever changed it.
- `skills/vh-adlc-ship/SKILL.md:79-84` asks for a new review whenever `fresh` reports the review stale.
- `skills/vh-adlc-review/SKILL.md:98-99` makes a third implementation review need the owner's yes.

How it fails: a feature with a clean review merges the default branch, another feature's change touches a
covered path, `gate complete` fails on `impl_review_fresh`, and the new review counts against the cap.
Who is hurt: every feature that lives longer than a day in a busy repository, and the owner, who is asked
to approve a review of work the feature did not write. Four prose rules are each right alone; only the
binary can tell a merged-in change from the feature's own, so the binary is the single source.

Left over for the rule side once the fix lands: `docs/concepts/reviews-and-acceptance.md:170-174` and
`docs/concepts/statuses-and-gates.md:76-80` describe staleness as "a covered file changes after an
implementation review" and need the same sentence the binary will implement. The review cap in
`skills/vh-adlc-review/SKILL.md:98-99` should say whether a review forced by a merge counts.

Test sketch: the analysis document already names it. In `internal/fresh`, a test repository where the
only covered change after the reviewed commit arrives through `git merge` of the default branch must
report the implementation review fresh.

### C-02: what a reviewer must read and run is checked only by its own word

This is the rule side of [#378](https://github.com/michielvha/vh-adlc/issues/378); another worker is
fixing the route. The rule fails in both directions.

Direction 1, a reviewer that read nothing stops the review:

- `references/review-protocol.md:13-20` says the command route caches every page first, and that a page
  it cannot cache leaves the review pending before the CLI starts.
- `agents/vh-adlc-reviewer.agent.md:31-34` tells the reviewer to reply `PAGE NOT CACHED: <page>` when it
  cannot read a page, and offers `knowledge --page` to fill the cache.
- `scripts/loop/review-route.ts:265-272` turns that line into `pending`, matched leniently, with no check
  that a read was tried.

So the route holds a fact (the page is cached, it put it there) and accepts a reply that contradicts the
fact. The offer to run `knowledge` is also wrong for this route: Stackweaver's spec reviewer runs with
`-s read-only` (`sw:.vh-adlc/loop.yaml`, `spec_reviewer.argv`), and `review-protocol.md:20` itself says a
command-route reviewer often cannot fetch a page. The reviewer file gives one instruction for two routes
that differ on exactly this point.

Direction 2, a reviewer that read nothing passes the review:

- `agents/vh-adlc-reviewer.agent.md:37-38` says a result the reviewer did not observe is not evidence, and
  `docs:conventions/feature-documents.md:326` defines `met` as executed evidence observed in this review.
- `internal/review/review.go:25-40` compares stored bytes with returned bytes. `internal/gate/gate.go:177-216`
  checks each record's ID, text and verdict. `internal/rules/rules.go:344-367` reads a criterion line and
  a verdict line and nothing else.
- `scripts/loop/review-route.ts:500-513` checks the model, the target commit and the record shape.

A reply of `NO FINDINGS`, or of `VERDICT: met` for every criterion, from a session with zero tool calls is
stored as a clean review. The #378 logs show sessions with zero exec calls; those happened to answer
`PAGE NOT CACHED`, which is the harmless outcome. Who is hurt: the owner, who accepts or completes on a
review that did not happen; on Stackweaver that is a feature that holds customer credentials.

Proposed single source: the route. With `model_attestation: codex-session` it already reads the session
log to learn the served model (`review-route.ts`, `codexSession`). The same log shows whether the session
ran any command. Rule to state once, in `review-protocol.md` (Routes): a reply from a session that ran no
tool call is not a review, whatever it says; and `PAGE NOT CACHED` for a page the route cached is an
invalid reply to retry, not a stop.

Test sketch: in the review-route tests, a fake CLI whose session log holds no exec call and whose reply is
`MODEL`, `TARGET`, `NO FINDINGS` must return `pending`; a fake CLI that replies `PAGE NOT CACHED:
conventions/feature-documents.md` while that page is in the cache must not return the "page not cached"
reason.

## Medium

### C-03: `next` sends an advisory draft to the owner before its findings are applied

- `skills/vh-adlc-spec/SKILL.md:130-143` and `docs:conventions/feature-documents.md:252-256`: after the
  one review, the author applies the findings it agrees with, reports each disposition, and only then
  places the acceptance item.
- `docs:conventions/feature-documents.md:396-397`: `next` answers `spec review` while `spec_review_clean`
  fails, then `owner acceptance` while `accepted` fails.
- `internal/rules/rules.go:274`: clean means well formed with no `blocking` record. Under the advisory
  convention no stored review has one (`review-route.ts:510-513` rejects it), so every stored advisory
  review is clean, including one whose first finding is a security defect rated `should-fix`.
- `skills/vh-adlc-resume/SKILL.md:56`: on `owner acceptance`, stop and put the question to the owner.

How it fails: a session stores the review and is suspended before the revision, which orchestrated work
does often. The resuming session runs `next`, reads `owner acceptance`, and asks the owner to accept the
unrevised draft. The spec skill run in one sitting does not fail this way; the resume path does.

`spec_review_clean` was the guard of the older loop. Under the advisory convention it is true by
construction, so gate `planned` now means: a review row exists, the owner's row exists, no open question.
That may be intended, but `next` then needs a step for "findings not yet answered".

Simplest fix: no new machinery in the binary. The spec skill writes the dispositions into the review row's
Outcome cell when it applies them; resume, on `owner acceptance` for a draft whose latest spec review row
has no dispositions in its Outcome, follows spec review mode step 4 instead of asking. If the owner wants
the binary to decide, add a condition and a `next` rule in the rules block.

Test sketch: `internal/next`, a draft with one spec review holding a `should-fix` finding and no acceptance
row returns `owner acceptance` today; the test documents that and the resume skill's scenario test must
show the revision step first.

### C-04: a `blocking` lens voids every advisory review it fires in

- `references/loop-settings.md:44` and `scripts/loop/settings.ts:109` accept lens severity `blocking`.
- `scripts/loop/cli.ts:71` tells the reviewer each lens failure is "a finding at the given severity".
- `docs:conventions/feature-documents.md:281` says a lens finding takes the lens's severity, 34 lines
  after `:247-248` says an advisory review never rates `blocking`.
- `scripts/loop/review-route.ts:510-513` returns `pending` for any `SEVERITY: blocking` record under the
  advisory convention, and `skills/vh-adlc-spec/SKILL.md:128-129` sends the second such reply to the owner.

How it fails: an adopter on the current pin declares `severity: blocking` on a lens. A reviewer that
follows its dispatch rates the lens finding blocking; the reply is discarded twice and the owner is asked
about a "reviewer error" that the settings caused. Stackweaver avoided it by hand and left a comment
saying so (`sw:.vh-adlc/loop.yaml`, the comment above `lenses`). `agents/vh-adlc-reviewer.agent.md:67`
(advisory) drops "at its severity" while `:85` (older) keeps it, so the reviewer file already knows.

Single source: settings validation. When the resolved convention holds the advisory sentence, `context`
and `review` refuse or downgrade a `blocking` lens with a message, and the prompt line says "rated
should-fix and listed first". The convention at `:281` gets the same clause.

Test sketch: `scripts/loop` test, a settings file with a `blocking` lens plus an advisory convention: the
built prompt must not contain "blocking" as a lens severity.

### C-05: a feature implement completed reads as finished although nobody shipped it

- `skills/vh-adlc-implement/SKILL.md:134-139`: Finish runs `gate complete` and sets the status, on the
  feature branch, without pushing.
- `docs:conventions/feature-documents.md:408`: a `complete` document's next step is `none`.
- `skills/vh-adlc-resume/SKILL.md:58`: on `none`, report that nothing is left.
- `skills/vh-adlc-ship/SKILL.md:160-161` knows the case: a `complete` document whose PR is not merged
  keeps the normal delivery path.

How it fails: in a repository without verification rungs, implement sets `complete`, the session ends, and
resume reports nothing left for a branch that was never pushed. With rungs that have a completion stage
(`references/loop-settings.md:64-65`), implement leaves the status to ship and the gap closes, which is
why Stackweaver does not see it. Two operations may set one status, and the rule for which one applies is
in three places (see C-16).

Single source: ship sets `complete`, always. Implement's Finish then ends at "every task ticked, `next`
says `ship`", the `in-progress` rule at `docs:...:406` already routes there, and the override paragraph in
implement and `loop-settings.md:64-65` can go.

Test sketch: plugin scenario test, implement on a repository with no rungs must leave the document
`in-progress` and report `ship` as next.

### C-06: a wording-only correction cannot be made without a full round

[#169](https://github.com/michielvha/vh-adlc/issues/169) holds the incident and a proposed design. The map
entry: the owner's rule and `skills/vh-adlc-implement/SKILL.md:131-132` pull one way, and
`internal/doc/baseline.go:21-59` (byte comparison), `internal/gate/gate.go:161-175` (`accepted`) and
`:201` (criterion record text) pull the other. Prose cannot settle it because the binary blocks the edit.

One fact in #169 is out of date and should be corrected when it is picked up: it says `gate complete`
requires `spec_review_fresh`. At the current pin it does not (`docs:conventions/feature-documents.md:391`);
what fails is `accepted`, and `impl_review_clean` on the changed criterion text.

### C-07: Stackweaver's orchestrator writes into a feature it does not own, undeclared

- `references/authority.md:39`: orchestration grants the ledger, issue comments, handoffs and archiving,
  and "nothing else", naming "writing a feature document" as excluded.
- `references/authority.md:270-274`: once a feature has a claim, only the claiming session or a session
  the owner handed it to writes to it.
- `sw:agents/loop-project.md:23`: the orchestrator writes the `accepted by owner` row itself, on the
  feature's branch, and the implementing session pulls it.

The local rule is sensible (it stops a sub-session from acting on a relayed acceptance) and local rules
win. The problem is that it is not declared as a difference, unlike Delegated decisions two paragraphs
later (`sw:agents/loop-project.md:38`), so a session that reads `authority.md` after the project procedure
has two instructions and no tiebreak for this case. It also says "on the feature's branch" for a draft
that has no `branch` field and lives on the default branch. With work-ownership reservations adopted, the
orchestrator's commit would also bypass feature writer entry.

Single source: `authority.md` row 39. Either add "recording an acceptance the owner gave in the
orchestrator session, as one commit that changes only the Review Log" to the orchestrator's writes, which
every adopter with an orchestrator needs, or Stackweaver declares the difference as it does for delegation.

### C-08: the file that wins on conflict still orders the issue

- `sw:agents/loop-project.md:73` (owner decision Q8): `/spec` and `/investigate` never file an issue on
  their own, matching `references/issues.md:36` and `references/authority.md:27`.
- `sw:CLAUDE.md:321`: "Write the doc ..., rebuild the index, file the issue naming the doc path, then
  backfill", under a heading marked MANDATORY.
- `sw:agents/loop-project.md:5` and `sw:AGENTS.md:63`: `CLAUDE.md` wins on conflict.
- `sw:.claude/commands/investigate.md:2`: the command description still reads "then file the tracking
  issue or plan".

How it fails: an investigation finishes its document and files an issue the owner did not ask for, citing
the constitution, or does not and is flagged by a review applying the findings-in-docs lens. Fix in
`sw:CLAUDE.md`: the issue step applies when an issue is requested or in accepted scope.

### C-09: spec review freshness is computed, reported and used by nothing

- `docs:conventions/feature-documents.md:425` defines `spec_review_fresh`; `internal/gate/gate.go:99`
  implements it; no gate and no `next` rule names it (`docs:...:388-408`).
- `internal/fresh/fresh.go:181` marks a review stale when the baseline differs from the reviewed commit.
  Under the advisory flow the author revises after the only review, so the spec review is stale from the
  first revision until the feature ends.
- `skills/vh-adlc-resume/SKILL.md:28` tells resume to report "the review targets and whether they are
  fresh". `docs/concepts/reviews-and-acceptance.md:170` says "A review only counts while it is current".
- `skills/vh-adlc-spec/SKILL.md:117-118` says never request a second review on your own.

How it fails: an agent or a reader sees `spec_review.stale: true` with `baseline-changed` on every accepted
feature, and the public page says a stale review does not count. The conscientious reading is to
re-review, which the spec skill forbids. Stackweaver recorded the change (`sw:agents/loop-project.md:48`)
but vh-adlc's own docs did not follow.

Single source: the convention. Either remove the condition from the Conditions table and have `fresh`
label the spec state as informational under the advisory convention, or state in one sentence what a
stale spec review means now (nothing, until the owner asks). Fix the sentence at
`docs/concepts/reviews-and-acceptance.md:170` to speak of implementation reviews.

## Low

### C-10: review counts live in prose only

Three limits have no enforcement: at most one spec review per draft
(`skills/vh-adlc-spec/SKILL.md:117-118`, `references/review-protocol.md:147-152`); exactly one more after a
normative revision (`skills/vh-adlc-spec/SKILL.md:145-149`, which says "The binary does not enforce
this"); and the owner's yes before a third implementation review
(`skills/vh-adlc-review/SKILL.md:98-99`). For the second one the gate also passes when the review is
skipped: `internal/gate/gate.go:166-172` accepts an acceptance row that names the old review at the new
commit. `next` answers `review` whatever the count. Harm is small while agents follow the skills; the
counts are derivable from Review Log rows, so if any becomes a gate, the rules block is the place. Until
then state all three once, in `review-protocol.md`, and have the skills link there.

### C-11: `complete` does not require the tasks to be ticked

`skills/vh-adlc-implement/SKILL.md:136` says "When every task is checked". Gate `complete`
(`docs:conventions/feature-documents.md:391`) has no task condition; only the `next` ordering
(`:401`) keeps implement first. A direct ship request on a document with open tasks passes the gate when
the criteria are met and reviewed. Nobody is hurt beyond an untidy document. Fix: add `not tasks_open` to
the gate, or drop the sentence.

### C-12: "complete records" means less in the parser than in the convention

`docs:conventions/feature-documents.md:236-245` shows six lines per finding and `:314-320` three per
criterion. `internal/rules/rules.go:285-329` requires a `FINDING` line and exactly one `SEVERITY` line;
`:344-367` requires a `CRITERION` line followed by a `VERDICT` line. `KIND`, `WHERE`, `EVIDENCE` and
`PROPOSAL` are never required, and a criterion record with no `EVIDENCE` line passes `impl_review_clean`.
This is the cheap half of C-02: requiring an `EVIDENCE` line per criterion record is one pattern in the
rules block.

### C-13: clean runs the binary the other operations are told never to run

Every SDD skill carries "run only the binary `scripts/ensure-vh-adlc.sh` prints, never a `vh-adlc` found
on PATH" (for example `skills/vh-adlc-spec/SKILL.md:56`). `references/loop.md:7-10` and
`skills/vh-adlc-clean/SKILL.md:11` make clean the exception, so that a host allow rule matches, and say
the binary is then not checked against the lock. The read-only gates get the verified binary and the
operation that removes files gets the unverified one. The simplest alternative keeps the allow rule:
clean runs `context`'s existing digest comparison (`references/loop-settings.md:169-173`,
`plugin.binary_warning`) before any `--apply` and stops on a mismatch.

### C-14: the skip-CI marker rule has three prose copies and one helper

`skills/vh-adlc-tasks/SKILL.md:81-84`, `skills/vh-adlc-implement/SKILL.md:90-94` and
`skills/vh-adlc-ship/SKILL.md:97-101` each restate "documentation-only, check every outgoing commit".
`cli.ts skip` replaces only ship's copy when loop settings exist (`skills/vh-adlc-ship/SKILL.md:63-65`).
An adopter's `skip_ci_paths` therefore applies to ship and not to a tasks or claim push. Stackweaver adds
a fourth copy (`sw:agents/loop-project.md:213-216`, `sw:CLAUDE.md`, Commit Messages). Single source: the
helper, called by every operation that pushes to the default branch.

### C-15: the `accepted` condition's prose names the wrong commit

`docs:conventions/feature-documents.md:427`: "The latest acceptance row names a clean spec review whose
commit has the current normative baseline". `internal/gate/gate.go:166-172` reads the baseline at the
acceptance row's commit, not the review's. Under the advisory flow the two differ on every feature with an
applied finding (review at X, acceptance at the revision). The code is right; the sentence should read
"and the acceptance row's commit has the current normative baseline".

### C-16: overrides are stated as prose inside one repeated paragraph

The "Loop routes" paragraph is repeated in six skills with small differences
(`skills/vh-adlc-spec/SKILL.md:53-59`, tasks `:23-26`, implement `:46-65`, review `:24-30`, ship `:49-65`,
resume `:37-43`). In implement it rewrites three later steps in passing: "These instructions also replace
Finish", "these instructions replace Enter steps 1 and 6" (`:53`, `:64`), while Enter step 6 at `:97-100`
still says "never create, move or reset a worktree yourself" and the same paragraph says to enter a host
worktree. A reader who reaches Enter has to remember a clause from a 17-line paragraph. C-05 and C-14 are
both products of this shape. Proposed single source: each replaceable step in the skill says "with loop
settings, see `loop-settings.md` (section)" at the step, and the shared paragraph shrinks to the route and
context calls, kept identical by one test.

### C-17: Stackweaver's standing ship grant and resume

`sw:agents/loop-project.md:191` lets `/implement` hand straight to ship. `skills/vh-adlc-resume/SKILL.md:57`
stops at `ship` and waits for a request. A feature whose implement session was suspended after the last
task therefore waits for the owner although the grant exists. One sentence in the project procedure
settles it either way.

### C-18: small adapter drift

- Version floors disagree: the commands say plugin 0.17.0 or later (`sw:.claude/commands/spec.md:8`),
  `sw:.vh-adlc/loop.yaml:1` says 0.19.0, and the file uses `stages`, which
  `references/loop-settings.md:52` says needs 0.29.0.
- `sw:CLAUDE.md:183` says spec review "treats that as blocking"; `sw:.vh-adlc/loop.yaml` rates the same
  lens `should-fix` and `sw:agents/loop-project.md:21` explains why. The constitution's wording is the
  stale one, and it is the one that wins on conflict.
- `sw:CLAUDE.md:205` forbids dispatching the model tier this campaign runs on, with no exception for the
  owner-started deep-review workstream.
- `skills/vh-adlc-resume/SKILL.md:55` still says to follow the review skill "where this package has it;
  otherwise report the review as pending". Every package has it.

## Hypotheses

Suspicions without a demonstrated failure path. Each needs one test or one read to settle.

- H-1: `docs:conventions/feature-documents.md:322-324` folds a criterion's indented continuation lines
  into its text and says the record's text "is folded the same way". `internal/rules/rules.go:344-367`
  reads one `CRITERION` line and expects `VERDICT` on the next. A reviewer that wraps a long criterion
  over two lines would get "incomplete records". Settle with a table test in `internal/rules`.
- H-2: on a `host` route an implementation reviewer runs the repository's tests in the feature's owning
  worktree (`references/review-protocol.md:66-69`). Build output under a covered path would make
  `feature_tree_clean` false after a clean review. The command route's private clone avoids it.
- H-3: `roles.author.model` and `roles.implementer.model` are described as "a requested model"
  (`skills/vh-adlc-tasks/SKILL.md:26`), but the match rules in `references/review-protocol.md:93-107`
  apply to a dispatched reviewer. Nothing seems to compare the running session with the route.
- H-4: `references/loop.md:118-121` names eleven operations and what each does when the repository has no
  pin. The `SKILL.md` of triage, blog, orchestrate, projects, docs-truth, handoff, diagram and deep-dive
  holds no such statement; their references were not read.

## Fix list for Opus

Ranked. Each line: the finding, its proof, the fix. Do them in this order; 1 and 2 are in flight.

1. C-01, proof `internal/fresh/fresh.go:188-197` against `references/authority.md:137-140`. Land
   merge-aware freshness, then align the two concept pages and say whether a merge-forced review counts
   against the cap.
2. C-02, proof `scripts/loop/review-route.ts:265-272` and `internal/rules/rules.go:344-367`. The route
   rejects a reply from a session with no tool call and treats `PAGE NOT CACHED` for a cached page as a
   retry; split the reviewer file's cache instruction by route. Do C-12 in the same change (require an
   `EVIDENCE` line).
3. C-03, proof `docs:conventions/feature-documents.md:396-397` with `internal/rules/rules.go:274`. Resume
   applies review mode step 4 when the latest spec review has no recorded dispositions.
4. C-04, proof `scripts/loop/settings.ts:109`, `scripts/loop/cli.ts:71`,
   `scripts/loop/review-route.ts:510-513`. Refuse or downgrade a `blocking` lens under the advisory
   convention; one clause in the convention.
5. C-05 with C-16, proof `skills/vh-adlc-implement/SKILL.md:134-139` and
   `docs:conventions/feature-documents.md:408`. Ship alone sets `complete`; move each override to its step.
6. C-09 with C-15, proof `internal/gate/gate.go:99` unused in `docs:...:388-408`. Two sentences in the
   convention, one in `docs/concepts/reviews-and-acceptance.md:170`.
7. C-07 and C-08 and C-17, proof `sw:agents/loop-project.md:23`, `:73`, `:191` against
   `references/authority.md:39` and `sw:CLAUDE.md:321`. One row in `authority.md`; three sentences in
   Stackweaver.
8. C-06, proof in #169. Needs the owner's design choice; correct the issue's `spec_review_fresh` claim.
9. C-10, C-11, C-13, C-14, C-18, each a one-file edit, in any order.
