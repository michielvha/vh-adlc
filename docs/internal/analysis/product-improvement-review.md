---
title: Product improvement review
type: analysis
issue: null
---

# Analysis: what to improve in vh-adlc as a whole product

Measured on 2026-12-25 against `6f671969` (origin/main), plugin 0.60.8, the locked binary 0.74.6 and conventions
`vhco-pro/docs@6be2e061`. The question: across the loop, orchestration, triage, maintenance, audit, the
documentation operations, blog and SEO, the binary and the packaging, where does vh-adlc cost its users time,
promise something no code holds, or carry more machinery than its use justifies?

This is a read-only review. Nothing was changed. Four of the improvements have a feature document, listed under
[Feature documents](#feature-documents).

## Evidence

| Source | What it is | Used for |
| --- | --- | --- |
| This repository at `6f671969` | Skills, references, scripts, the binary, its own feature documents | Every `file:line` below |
| The largest adopter's workstream log | A private log of one orchestrator, 827 entries from 2026-12-12 to 2026-12-25, up to 40 sub-sessions on three hosts | Counts of what recurred |
| The same adopter's lessons file | 210 dated entries, read in full | Which failures a prose rule did not stop |
| `gh` against `michielvha/vh-adlc` | Open issues, pull request state | What is already tracked |
| The locked binary, run in a scratch clone | `next` and `gate complete` on this repository's own documents | Finding 1 |

No saved retrospective record exists on the measuring host (`$XDG_STATE_HOME/vh-adlc` is absent), so the retro
operation contributed no evidence. That absence is finding 11.

Earlier reviews are not repeated here: [loop gate correctness](loop-gate-correctness.md),
[fresh adopter walkthrough](fresh-adopter-walkthrough.md), the procedure coherence map (branch
`docs/procedure-coherence-map`), [test value audit](test-value-audit.md) and
[checker runtime](checker-runtime.md). Where a finding below touches one of them, it says so and adds only what
is new.

## Summary

The gates are well built and getting stricter. The cost has moved to three other places:

1. **Rules that only exist as prose keep failing.** The orchestration procedure is 418 lines with no command
   behind it, and the workstream log shows its central promise, that no session waits unnoticed, broken on most
   days. The adopter's lessons file says the same about its own rules: a rule rewritten four times held only
   once a script enforced it.
2. **The product ships so often that it interrupts its own users.** 58 plugin versions reached the default
   branch in 30 days, and every one stops every running Claude Code session before its next write.
3. **A large part of the code serves no current user.** One operation holds more than half of the plugin's
   scripts and nine tenths of its CI time, and its only adopter has turned it off.

Ranked by how much owner or maintainer time a fix returns:

| Rank | Finding | Kind | Feature document |
| --- | --- | --- | --- |
| 1 | A merged feature cannot reach `complete` | Gap between procedure and binary | [landed-feature-completion](../../specs/landed-feature-completion.md) |
| 2 | Every plugin release stops every running session | Friction | [plugin-session-floor](../../specs/plugin-session-floor.md) |
| 3 | The status pass is prose, and stalls go unseen for hours or days | Missing enforcement | [workstream-check](../../specs/workstream-check.md) |
| 4 | Agents edit the feature document's structure by hand | Design simplification | [docs-drift-reduction](../../specs/docs-drift-reduction.md) | Docs-drift scans, reports and leaves corrections to one ordinary pull request |
| [recheck-approval-and-covers-additions](../../specs/recheck-approval-and-covers-additions.md) | A repository declares who approves a re-check review, and a covers list that only grew keeps the acceptance |
| [document-write-commands](../../specs/document-write-commands.md) |
| 5 | docs-drift is more than half the plugin and has no active user | Design simplification | [docs-drift-reduction](../../specs/docs-drift-reduction.md) |
| 6 | A criterion the reviewer cannot run becomes an owner question | Friction | Tracked: #373 |
| 7 | Mechanical owner approvals repeat | Friction | [recheck-approval-and-covers-additions](../../specs/recheck-approval-and-covers-additions.md) |
| 8 | A one-line gate change takes three repositories, and the test rules are not the shipped rules | Packaging | Small fixes listed |
| 9 | Four journals, five settings loaders, five approval formats | Design simplification | After Q5 |
| 10 | Helper CLIs give errors an agent cannot act on | Friction | Small fixes listed |
| 11 | Retro, docs-truth, blog and SEO promise checks that nothing runs | Missing enforcement | Small fixes listed |
| 12 | Parallel branches collide on the same generated files | Missing procedure | None proposed |

## Findings

### 1. A merged feature cannot reach `complete`

- Observed here. 16 documents under `docs/specs/` are `in-progress`. `gh pr list --head <branch> --state all`
  shows the pull request of 8 of them merged, the oldest on 2026-10-23: `blog-authoring`,
  `context-freshness-hardening`, `deep-dive`, `portable-auth-refresh`, `owner-ask-links`,
  `portable-session-handoff`, `seo-search-ai-discovery` and `version-only-freshness`.
- On the default branch, `vh-adlc next` answers `owner decision` for each, with the reason "the document belongs
  to branch feat/owner-ask-links, but the current branch is ...". The branch was deleted after the merge, as
  `skills/vh-adlc-ship/SKILL.md` (After an authorized merge) requires, so no checkout can satisfy
  `on_feature_branch_if_set` (`internal/gate/gate.go:125-133`).
- In a scratch clone with a branch of that name recreated at the default branch's tip, `gate complete` still
  fails for all 8: for 7 on `impl_review_fresh` with `covered-changed`, and `deep-dive` has no implementation
  review. Once the default branch holds the reviewed
  commit, every later change to a covered path counts, whoever made it (`internal/fresh/inherited.go:33-37`).
  For `version-only-freshness` and `context-freshness-hardening` that is the only failing condition: every
  criterion is met and reviewed, and the document can still never complete.
- The adopter's log records the same end four times ("gate complete cannot pass after merge", "spec stays
  in-progress with status note", "TODO: mark the specs complete").
- Who is hurt: every adopter whose owner merges a pull request before the completion commit, or ships a feature
  with a criterion left open. `find`, resume and triage then report finished work as running, and the linked
  issue stays open. The procedure coherence map's C-05 is the opposite case (complete before anything was
  pushed) and does not cover this.
- Simplest fix: from the default branch's tip, the binary recognises a feature that landed through a merge
  commit. Its review is judged against that merge, the dead branch no longer blocks the complete gate, and ship
  gains a closing step that settles each open criterion with the owner. See the feature document.

### 2. Every plugin release stops every running session

- `scripts/loop/plugin-version.ts:59-62` sets `plugin.stale` whenever the installed version differs from the
  running one. Eight skills turn that into a stop before any write (for example
  `skills/vh-adlc-ship/SKILL.md`, Loop routes), and `references/orchestrate.md:311-316` suspends a stale
  sub-session at once.
- `git log -p -- plugins/vh-adlc/plugin.json` since 2026-11-25 shows 53 version changes, and the default
  branch's first-parent history holds 58 distinct plugin versions in 30 days: about two a day. 22 commits in
  that time exist only to lock a binary or set a version number.
- The workstream log reports 9 sub-sessions archived and restarted through a handoff with a new plugin version
  as the stated reason, on 2026-12-13, 12-14 (twice), 12-22 (three times) and 12-23 (three times). Whether each
  of those releases mattered to its session was not checked.
- The old version stays on disk (23 version directories in the host's plugin cache), and a session keeps
  running its own skills, scripts and locked binary together. A stale session is consistent with itself. What
  it lacks is whatever the newer release fixed, which matters for a gate or authority fix and not for a blog
  wording change.
- Simplest fix: each release names the oldest plugin version that may keep writing. A session below that floor
  stops as today. A session at or above it continues and is told a newer version exists. See the feature
  document.

### 3. The status pass is prose, and stalls go unseen

`references/orchestrate.md:163-166` promises: "The owner should never have to ask why a session is still open."
The workstream orchestration feature kept every helper out of scope by name ("Any new binary command, settings
file, schema or helper script", `docs/specs/workstream-orchestration.md`, Scope). The log shows what the prose
did not catch:

| Date | What sat unnoticed | For how long |
| --- | --- | --- |
| 2026-12-22 | 13 sessions created and never started | 2 h 15 min |
| 2026-12-22 | A session waiting on a permission prompt | 6 h |
| 2026-12-22 | A second session waiting on a permission prompt | More than 11 h |
| 2026-12-19 to 12-22 | An accepted, reviewed pull request in conflict with the default branch | 3 days |
| 2026-12-20 to 12-22 | Two idle sub-sessions holding test slots | 1 and 2 days |
| 2026-12-22 to 12-23 | A fix session that never started | About 19 h |
| 2026-12-19 | 11 unpushed commits of an archived session, found by accident in an old worktree | 10 days |

- The same log has 38 entries about a pull request found in conflict or merged again, and 12 about unpushed or
  uncommitted work found late.
- Every one of these states is readable without judgement: the forge knows a pull request's merge state, Git
  knows a worktree's unpushed commits, and the host's session list knows a pending session.
- The rule that "nothing overrides a blocked capacity check, an owner instruction included"
  (`references/orchestrate.md:71`) was also set aside once under owner pressure (log, 2026-12-22). It has no
  enforcement either.
- Simplest fix: one read-only command that takes the ledger's entries, reads the forge and each entry's
  worktree, and prints every entry whose recorded state disagrees with what it finds. The status pass runs it
  after its context call. It sees only what the ledger names. See the feature document. It is a check, not the dispatcher that
  [unattended workstream dispatch](../../specs/unattended-workstream-dispatch.md) builds.

### 4. Agents edit the feature document's structure by hand

- The binary reads the document and never writes it (`docs/specs/personal-development-loop.spec.md:409`). Every
  structural edit is the agent's: the status move, the Review Log row, the stored records, the acceptance row,
  each tick with its evidence line, each untick after a review. The skills name ten such edits
  (`skills/vh-adlc-spec/SKILL.md`, review mode steps 3 and 5; `skills/vh-adlc-review/SKILL.md`, Store and
  apply; `skills/vh-adlc-implement/SKILL.md`, Finish).
- Most of the 17 findings in the gate correctness review are a hand edit the parser then misread: a row in the
  wrong place, a kind misspelled, a `HEAD` in a commit cell, a criterion with the wrong marker. The repair
  under way ([strict gate rules](../../specs/strict-gate-rules.md)) makes the reader stricter. It does not
  remove the hand edit.
- The adopter wrote its own script to append acceptance rows and had to fix it once because it wrote outside
  the table (log, 2026-12-22). Two entries of its lessons file record an evidence note written in the wrong
  shape that became criterion text and cost one more acceptance and one more review each.
- A status can be set without the gate. The gate's line in the commit message is the only link, and nothing
  reads it (`internal/gate/gate.go:293` writes it; no script parses it).
- The one writer that exists, `cli.ts claim`, is in TypeScript and edits frontmatter with regular expressions
  (`scripts/loop/claim.ts:39-79`). The Review Log is parsed a second time in TypeScript by column position
  (`scripts/loop/review-scope.ts:25-33`), while the binary reads columns by name from the rules.
- Simplest fix: the binary gains four write commands, for the status, a review, an acceptance and a criterion's
  annotation. Each applies one edit to the working file, runs the same lint and gate code on the result and
  refuses a result that does not pass. It never commits. See the feature document; whether the binary may write at all is its open question.

### 5. docs-drift is more than half the plugin and has no active user

- Size: `scripts/docs-drift/` is 110 files and 17,108 lines of the plugin's 31,932. Its tests are 25,577 lines
  of 76,279. The two test reviews already measured it at 91.6% of CI test time and did not ask whether the
  operation should be this large.
- What it does: the scanner belongs to the adopter (`skills/vh-adlc-docs-drift/SKILL.md:23`). The plugin wraps
  it in a run, publication, closure and recovery protocol. Scanning and source handling are about 1,200 lines;
  publication, delivery and protection about 3,050; closure and resolution about 1,840; recovery and trials
  about 2,180; history about 1,090; native role launch and transport about 1,550.
- 1,153 lines in the shipped plugin are reached only by tests: the eight `trial-*.ts` modules and the two
  `collector-*.ts` modules. Two test files that exercise them take about 11% of CI test time.
- Use: the only adopter disabled the hosted workflows and runs a local audit script of its own. The feature
  document still says `status: complete` and "adopted". It took 247 commits, a 5,010-line feature document and
  150 review rows to build; 6 commits touched it in the last 30 days.
- A single `publish` on a two-document fixture starts 3,892 Git processes
  (`docs/internal/maintenance/docs-drift-git-calls.md`).
- Who is hurt: the maintainer, on every CI run and every change to shared code, and any adopter who reads 749
  lines of reference and writes four settings files to get a pull request with stale-documentation candidates.
- This needs the owner's decision before a feature document (Q5): cut the operation to scan, report and one
  pull request, moving the trial and collector code under `tests/`; or freeze it as it is and take it out of
  the default CI run.

### 6. A criterion the reviewer cannot run becomes an owner question

- The log has 34 entries where an implementation review returned `not verified` for criteria that need a
  database, a container engine, a browser or a cluster, followed by a question to the owner to accept those
  criteria on the implementer's recorded evidence. The owner said yes every time.
- [#373](https://github.com/michielvha/vh-adlc/issues/373) tracks giving the reviewer a test database. It will
  not cover a browser or a cluster.
- New here: `cli.ts rungs` already runs each declared check at an exact commit and refuses a dirty tree
  (`scripts/loop/rungs.ts:58-74`), and then discards the result. `RungResult` goes to standard output and
  nowhere else. A record of each run, written by the command with the commit, the exit code and a digest of the
  output, would give the reviewer and the owner the same evidence without a second environment, and would stop
  the repeated full runs the adopter's owner corrected ("never rerun proof whose answer the evidence already
  gives").
- Not specified here, because it changes what `met` means in the conventions, and
  [reproducible agent proofs](../../specs/reproducible-agent-proofs.md) was parked on a neighbouring question.
  Raise it when #373 lands and the count of `not verified` criteria is known again.

### 7. Mechanical owner approvals repeat

- The log has 36 entries about a third, fourth or fifth implementation review or a re-check, each needing the
  owner's yes (`skills/vh-adlc-review/SKILL.md`, Rounds under the advisory convention). The owner approved all
  of them and on 2026-12-23 delegated the approval to the orchestrator in standing words.
- It has 24 entries about accepting a revised document again. Most follow a real design change. One followed a
  test file that moved, which changed only `covers`.
- Relayed approvals fail in a third way: a sub-session, or the host's permission layer, refuses an approval the
  owner typed in the orchestrator's session (13 entries), so the owner has to type it again in the right
  session. The storing of two finished reviews waited 17 hours on that.
- Proposed (Q6): the loop settings may name who approves a re-check review, with the owner as the default, so
  a delegation is declared once instead of asked each time. A `covers` change that only adds paths should keep
  the acceptance, because it can only widen what a review looks at. The relayed-approval case is tracked in
  [#191](https://github.com/michielvha/vh-adlc/issues/191).

### 8. A gate change crosses three repositories, and the test rules are not the shipped rules

- The gate rules live in a block in `vhco-pro/docs`. A new condition needs a binary release and lock first,
  because the binary refuses a condition it does not know (`internal/rules/rules.go:237-243`), then the
  conventions change, then a pin commit here with a version bump, then a pin commit in every adopter. The
  strict gate rules feature is in the middle of exactly that sequence.
- The Go tests read their rules from `internal/testrepo/testdata/docs/feature-documents.md`, last changed on
  2026-10-18. Its gates still list `spec_review_fresh`, which the pinned rules dropped, and it has a `next`
  rule the pinned rules do not. The gate correctness review reported this as part of F-04. It is still so, and
  no test compares the two blocks. The only pin test compares two pin lines
  (`tests/vh-adlc/check.test.ts:1258-1264`).
- A fix to the binary reaches an adopter after about four commits and two releases: the fix, the tag, the lock
  pull request with its merge, and a session restart. Plugin tests on the fix's own pull request run the old
  locked binary (`docs/internal/releasing.md:57`).
- Adopter pin skew is silent: `internal/knowledge/knowledge.go:159-196` picks the repository's pin when there
  is one and says nothing when it is older than the plugin's.
- Small fixes: a test that fails when the fixture's `gates` and `next` differ from the pinned page's, or that
  runs the gate tests against both; one line in the `knowledge` result when the repository pin is behind the
  plugin's; and the plugin version set only by the release workflow, which also closes
  [#444](https://github.com/michielvha/vh-adlc/issues/444).
- Larger question, not proposed now: whether the rules block should ship inside the plugin and be overridden
  by the conventions page, which would turn most gate changes into one pull request.
  [Conventions source](../../specs/conventions-source.md) is in progress next to it.

### 9. Shared plumbing is copied per operation

- Four hash-chained journals: `maintenance/journal.ts` (207 lines), `audit/journal.ts` (364),
  `docs-drift/journal.ts` (587) and `triage/execution-history.ts` (123). `syncDirectory` and `canonicalJSON`
  are each defined twice.
- Five settings loaders and about 1,460 lines of settings validation in TypeScript on top of the binary's YAML
  reader.
- Five formats for "the owner approved this exact batch": `--approved-digest` (branches, labels, projects), an
  approval file with `batch_hash` and `owner_statement` (triage), an echoed `confirm` value (retro), a
  `--request` file (audit, maintenance) and `approval.yaml` (docs-drift).
- `triage/settings.ts` has become the shared library by accident: 15 files in other operations import `git`,
  `origin` and `resolveInside` from it.
- The audit and maintenance journals record `push`, `pull` and `merge` intents, but no code in those operations
  performs or observes a remote write. The "observed" outcome is the agent's own statement passed as
  `--observation-confirmed true` (`scripts/audit/cli.ts:98`).
- Fix order: decide finding 5 first, because docs-drift holds the largest copy of each. Then move one journal,
  one canonical-JSON module and one run-directory module beside `scripts/git-read.ts`, and pick
  `--approved-digest` as the one approval form.

### 10. Helper CLIs give errors an agent cannot act on

The fresh adopter walkthrough reported the binary and the maintenance helper. The same holds for the rest:

- `audit/cli.ts --help` prints `unknown audit helper operation` with no list (`scripts/audit/cli.ts:39`).
- A bad flag is never named: `invalid-triage-argument` (`scripts/triage/cli.ts:22`), `maintenance invalid or
  duplicate argument` (`scripts/maintenance/cli.ts:39`), `invalid audit helper options`
  (`scripts/audit/cli.ts:43`), `Unknown, duplicate or incomplete run option.` (`scripts/docs-drift/run-cli.ts:52`).
- `loop/cli.ts` takes only `--flag value` pairs, so a boolean is the string `true`, and its usage header omits
  `merge-eligibility`, `--recheck` and `--since`.
- Exit code 3 means `malformed` in the binary and "refused, pending or not eligible" in `loop/cli.ts`.
- Missing settings behave three ways: triage and maintenance run on defaults, audit and projects throw, and
  docs-drift returns `setup-required`. No command writes a starting settings file; the adopter needed ten files
  under `.vh-adlc/`.
- `docs-impact/cli.ts`, `branches/cli.ts` and `labels/cli.ts` already do this well with `util.parseArgs` and a
  usage string. Use them as the model for the others.

### 11. Operations that promise checks nothing runs

- Retro: its purpose is to find what recurs. No saved record exists on the host that ran more than a hundred
  sessions in two weeks, and three open issues question its output
  ([#214](https://github.com/michielvha/vh-adlc/issues/214),
  [#228](https://github.com/michielvha/vh-adlc/issues/228),
  [#272](https://github.com/michielvha/vh-adlc/issues/272)). The adopter keeps a lessons file of 210 entries by
  hand instead. Either retro reads such a file as its history, or the orchestration close-out asks for a retro
  before archiving; today nothing prompts one.
- docs-truth has no script. The settings file it validates (`references/docs-truth.md:10-14`) is checked by the
  model's reading alone.
- SEO says so itself: "These rules are instructions, not enforcement" (`references/seo.md:10-11`). A separate
  review covers the SEO agent in depth. At the product level the point is that its run directory, like the
  blog's rehearsal and rendered checks, is validated only by graders someone runs by hand under `tests/`.
- Maintenance: "Check stale branches in every sweep" (`skills/vh-adlc-maintenance/SKILL.md:52`) has no field in
  the report the scripts validate (`scripts/maintenance/security-io.ts:34`), so a sweep that skipped it passes.
- Triage: outside the Linux-only controller, owner approval is any non-empty `owner_statement` in a file the
  agent writes (`scripts/triage/execute.ts:39`, `:254-256`).
- These are small. Each is one validation added to a script that already exists, or one sentence removed.

### 12. Parallel branches collide on the same generated files

- The log has 38 conflict entries. Most are the same few files: a changelog data file, a schema version number,
  generated fixtures. The adopter ended up writing its own merge-train script, and several branches took the
  same schema number and renumbered at merge time.
- This repository has the same shape with the plugin version
  ([#444](https://github.com/michielvha/vh-adlc/issues/444), now refused at release by `6b97de54`).
- vh-adlc's part is small and already half present: the ledger's merge order (`references/orchestrate.md:17`)
  is prose. The forge's native merge queue is the mechanism to prefer, as the repository's own rule on native
  harness features says. No feature document is proposed. A line in `orchestrate.md` that names append-only
  shared files and counters as an exclusive resource with a queue would cover the rule side.

## Instruction size

Not ranked, because [#80](https://github.com/michielvha/vh-adlc/issues/80) and
[agent document writing](../../specs/agent-document-writing.md) already track it. One measurement to add: the
procedure text is 8,799 lines, and an implement run is told to read `skills/vh-adlc-implement/SKILL.md` (146
lines), `references/loop.md` (242), `references/authority.md` (444), `references/loop-settings.md` (351) and
`references/review-protocol.md` (183) before its first action: 1,366 lines, before the conventions pages and
the repository's own instructions. `references/orchestrate.md` carries single sentences of more than 120
words. Every finding above that moves a rule from prose into a command also removes text from this load, which
is the main reason findings 1 to 4 are ranked first.

The feature documents show the same weight on the owner's side: 79 documents hold 86,781 lines, and five have
more than 40 review rows. Stored review records are most of it. A reader who wants the design has to scroll
past them; moving records to a sibling file would be a conventions change and is left as a hypothesis.

## Status of the gate correctness findings

For whoever picks up [#438](https://github.com/michielvha/vh-adlc/issues/438): at `6f671969`, F-03, F-05 to
F-12 and F-17 are fixed with tests, F-16 was closed without a change, and F-01, F-02, F-04, F-13, F-14 and F-15
are open, waiting for [#462](https://github.com/michielvha/vh-adlc/pull/462) or
[#205](https://github.com/michielvha/vh-adlc/issues/205). `scripts/loop/review-scope.ts:96` still takes the
last row as the latest review, the same logic as F-02, on the TypeScript side.

## Hypotheses

Not reproduced. Each needs the named check.

- `review-scope.ts` finds Review Log columns by position. Reordering the columns in the rules block would break
  scoped re-reviews while the binary keeps working. Check: a rules fixture with two columns swapped.
- A hand-set `status: complete` with no gate run would pass everything in an adopter's repository, because the
  scenario tests that would catch it run only in this repository's CI. Check: `lint` on such a document.
- The audit and maintenance journals could be removed with no loss of safety, since they record the agent's
  claims. Check: list what each journal's reader does with an entry that is false.
- The 13 never-started sessions of finding 3 were a host limit, not a vh-adlc fault. The check command would
  still have shown them; whether admission should count pending sessions per host needs the host's numbers.

## Feature documents

Each is a draft, grounded at `6f671969` and revised once after an advisory read by a second model. None has a
review of record or an acceptance yet.

| Document | Goal |
| --- | --- |
| [landed-feature-completion](../../specs/landed-feature-completion.md) | A feature that landed through a merge commit can be completed from the default branch's tip |
| [plugin-session-floor](../../specs/plugin-session-floor.md) | A session stops for a newer plugin only when the release says an older session must not write |
| [workstream-check](../../specs/workstream-check.md) | One command reports each ledger entry whose recorded state the forge, its worktree or a session list contradicts |
| [document-write-commands](../../specs/document-write-commands.md) | The loop's operations make status moves, review records, acceptances and criterion annotations through commands that write only what the gates read correctly |

## Questions for the owner

Answered on 2026-12-25:

- Q1 to Q4: the owner accepted the first four feature documents, with the recommended answer to each open
  question. They are `planned`.
- Q5: docs-drift is cut to scan, report and one pull request. The feature document is drafted and reviewed.
- Q6: yes to both. The feature document is drafted and reviewed.

## Fix list

In order. Items 1 to 4 need acceptance of their documents. The rest are single commits.

1. Landed feature completion, then close the eight merged documents here with it.
2. Plugin session floor.
3. Workstream check.
4. Document write commands, after strict gate rules lands, so both read one parser.
5. The fixture rules test of finding 8.
6. Usage and named-flag errors in the triage, maintenance, audit and docs-drift helpers (finding 10).
7. The four validations of finding 11.
8. One shared journal and one approval form (finding 9), after Q5.

## Sources

- [michielvha/vh-adlc issues](https://github.com/michielvha/vh-adlc/issues): the open issues cited above, read
  on 2026-12-25 to separate tracked work from new findings.
- [michielvha/vh-adlc pull requests](https://github.com/michielvha/vh-adlc/pulls?q=is%3Apr): the state of each
  in-progress document's pull request, for finding 1.
- The adopter's workstream log and lessons file are private and are quoted only as counts and short phrases.
