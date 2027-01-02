---
status: in-progress
status_description: "Step 1, the binary and the scope command, is being built; the conventions change and the pin moves need the owner's approval."
branch: feat/strict-gate-rules
issue: https://github.com/michielvha/vh-adlc/issues/438
goal: "A gate no longer passes on an accepted spec that changed without a newer review, an open task, a feature that delivered nothing, or a line it could not read."
covers:
  - internal/doc/
  - internal/gate/
  - internal/next/
  - internal/fresh/
  - internal/rules/
  - internal/report/codes.go
  - internal/testrepo/
  - cmd/vh-adlc/
  - schema/vh-adlc.schema.json
  - AGENTS.md
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/concepts/statuses-and-gates.md
  - docs/concepts/feature-documents.md
  - docs/concepts/reviews-and-acceptance.md
  - docs/user-guides/configuring-a-repository.md
  - docs/reference/compatibility.md
  - plugins/vh-adlc/scripts/loop/review-scope.ts
  - tests/vh-adlc/loop/review-scope.test.ts
  - tests/vh-adlc/gate-rules/
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/fixtures.test.ts
  - tests/vh-adlc/fixtures/build.ts
---

# Plan: Strict gate rules

Four rules close cases where a gate passes although the feature document does not support it. A repository gets
them when it moves its conventions pin, not from a binary update alone.

## Context

### Owner summary

A gate should pass only when the feature document supports it. Today it can pass in four cases where it does not,
and you decided on 2026-12-23 that each should stop:

- A changed spec needs a new review before you accept it again. Today one review can be used to accept any number of
  later versions.
- A feature cannot be completed while one of its tasks is open.
- A feature cannot be completed when nothing was delivered. At least one criterion must be ticked with evidence and
  found met by the implementation reviewer.
- In the four sections the gates read, only listed kinds of line are allowed. A criterion written as `AC-3` instead of
  `AC-03` is refused with its line number. Today it drops out and nobody plans, tests or reviews it.

The first rule has a limit you should know. The gate checks that a newer review read a changed version of the spec. It
cannot check that the text you accept is that version with the review's findings applied. If something unrelated was
changed after the review, the gate does not notice; today's first review has the same gap. So the message that asks for
your acceptance will name the commit the review read, and you or the agent can compare the two.

A renamed document has one more limit. The gate asks Git for its old name. If the document changed so much that Git does
not recognise it, or if several feature documents moved at once, the gate cannot be sure what you accepted. It then asks
for a review of exactly the current text. A review on 2027-01-02 showed that Git can also name a wrong document, and the
gate then passes on text nobody reviewed. So the gate stops asking Git before these rules are switched on
([issue 528](https://github.com/michielvha/vh-adlc/issues/528)).

One more fix comes along: the newest review is the one with the highest number, wherever its row stands. Until now
it was the last row.

The rules are named in the shared conventions page, and a repository reads that page at the revision it pins. So the
new binary changes nothing for a repository until that repository moves its pin, except for the newest-review fix.
The order is fixed: first the binary, then the conventions page, then the pins. An older binary refuses the new page
completely and says which rule it does not know. When this repository moves its own pin, a session that still runs the
older plugin stops at its first check until its plugin is updated. To go back, the pin is moved back first and the
plugin after it.

On 2027-01-02, 13 of the 97 documents here would fail a new rule: nine finished features, three in progress and one
planned. Four of the finished ones and the planned one fail the existing acceptance check today already. The text you
accepted said six documents. Nothing happens to a finished feature unless someone runs its gate again. The planned one,
`retro-report-quality`, needs a spec review and an acceptance at a commit that is on GitHub. The
three in progress, `owner-ask-links`, `unattended-workstream-dispatch` and `work-item-lifecycle`, each need one spec review of the text you already accepted.
In the last one, the decided question under Open Questions must also move or get the form of a question.

Some mistakes stay unseen, above all a criterion or question written as a plain paragraph. Limits lists them.

Step 1, the binary part, is built on a feature branch and has had three implementation reviews. Their findings are
answered there. A limited review of the last answers followed on 2027-01-02; what it found has to be repaired before the
rules are switched on (tasks T26 to T28). Step 3 gets a review of the whole feature. The counts come from that binary
with the drafted conventions page. The pins, skills and pages of step 3 are still to do. Accepting this
text allows building it on a feature branch. Merging, releasing, the change to the shared conventions page and each pin move need your approval separately.

### Background

Harm: a gate that passes wrongly lets a feature move on, and nobody is told. It does not heal by itself.

- A changed spec: `clean-sibling-leftovers` was accepted at `6d65f6d8`. Its Scope, Design, AC-06 and Test Plan then
  changed, and it was accepted again at `8a55cef8` on the same review, R-1, which had read neither text
  (`docs/specs/clean-sibling-leftovers.md:318-325`). The convention asks for a review of such a change; the spec skill
  says the binary does not enforce it (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:178`).
- An open task: `session-retrospective` is complete with T13 unticked (`docs/specs/session-retrospective.md:811`), and
  `personal-development-loop.spec` with T24 (`docs/specs/personal-development-loop.spec.md:1258`). The `complete` gate
  has no condition on tasks.
- Nothing delivered: with every criterion unticked and given a residual, and a review that returns `not met` and
  `untested`, `gate complete` passes. This was reproduced on a fixture
  ([analysis](../internal/analysis/loop-gate-correctness.md), F-15). No document here is in that state.
- An unread line: a criterion, task or question that misses its pattern drops out, and the gate passes on what is left
  (analysis, F-01). A review row above an older one, or with a misspelled kind, is not the latest review (F-02).

Simplest alternative without machinery: leave the rules in the convention and the skills, as now. The convention
already states the first one, and two documents still broke it. A reviewer is told not to report on format, so nobody
looks for a misspelled line. Each rule is one condition in a gate that exists, with no new command, file or
permission.

Guessing what a misspelled line meant was tried and dropped. The attempt still missed some forms and refused correct
text, as its reviewer showed. A short list of allowed lines needs no guessing.

Current state:

- The rules block lists the conditions of each gate and the `next` rules, and the binary implements the conditions
  (`internal/gate/gate.go`, `internal/rules/rules.go:76-127`).
- A block that names an unknown condition is refused (`internal/rules/rules.go:232-250`). Released binary 0.74.1, run
  against the drafted page, answers `malformed` (exit 3) for `lint`, `gate` and `next` with
  `gate complete names unknown condition "lines_known"`.
- Since [#452](https://github.com/michielvha/vh-adlc/pull/452) the latest acceptance is the one of the review with the
  highest number. The latest review of a kind is still the last row (`LatestReview` in `internal/doc/doc.go`).

What the rules would stop, counted over the 77 documents in `docs/specs/` on 2026-12-23 at `4cf1cd1a`:

| Rule | Fails and does not fail today | Also fails, but `accepted` fails already today |
| --- | --- | --- |
| `revision_reviewed` | `clean-sibling-leftovers` (complete), `owner-ask-links` (in-progress) | `blog-visual-reading`, `personal-development-loop.spec`, `shared-development-loop`, `remote-gui-reusable-profiles` (complete), `unattended-workstream-dispatch` (in-progress) |
| `tasks_done` | `personal-development-loop.spec`, `session-retrospective` (complete) | |
| `criterion_met` | none of the 51 complete features | |
| `lines_known` | `clean-sibling-leftovers`, `orchestration-session-hygiene`, `session-retrospective`, `shared-triage` (complete) | |

Two were added on the same day, when the finished binary ran over 78 documents: `shared-development-loop`, whose
Design [#453](https://github.com/michielvha/vh-adlc/pull/453) changed after the count, and
`remote-gui-reusable-profiles`, which fails only in a clone without the pull request head that holds its accepted commit.

Counted again over the 97 documents on 2027-01-02, after main was merged at `48a28579`, four things differ.
`work-item-lifecycle` (in-progress) fails `lines_known` and `revision_reviewed`, and passes `accepted` today.
`unattended-workstream-dispatch` passes `accepted` now, so `revision_reviewed` is a new failure for it.
`session-cockpit` (complete) fails `criterion_met`, and passes `accepted` today: its latest implementation review found
no criterion met. `retro-report-quality` (planned) fails `revision_reviewed` and already fails `accepted`, in every clone
without its accepted commit `2f15a22e`, which is not on GitHub.

Four documents name accepted commits that were not in the first clone. Five of those eight commits are in pull
request heads on GitHub and were read. Three are gone everywhere that was checked: `a90306d1` in `remote-gui`, which
has two later acceptances and passes, and `61bf3e65` and `5ff53199`, both acceptances of
`unattended-workstream-dispatch`. That feature fails `accepted` already for that reason.

## Scope

In scope:

- Four conditions in the binary: `revision_reviewed`, `tasks_done`, `criterion_met` and `lines_known`.
- The latest review of a kind chosen by number, in the binary and in the command that works out what a repeated spec
  review has to read.
- The commit that the latest spec review read, named when an acceptance is missing.
- `lint` reporting refused lines when the pinned rules name `lines_known`.
- The matching change to `conventions/feature-documents.md` in vhco-pro/docs, prepared as a draft.
- Moving the pins of vh-adlc and of its plugin to the page with the rules, after the binary is released and locked.
- The skills and documentation pages that describe the gates.

Not handled: text accepted after a newer review that is not that review's text with its findings applied, because no
gate can tell an edit that applies a finding from another edit, and a first review has the same gap (R-1 F-01).

Out of scope, by name:

- Changing any finished feature document so that it passes. Each stays as it is.
- Moving the pin of another repository. Its owner does that.
- An owner row for each residual. The owner chose the smaller half of that proposal.
- Finding a criterion or question that is written as a plain paragraph.
- The fence parsing the analysis lists as a hypothesis.

## Design

### The rules arrive with the pin

Each rule is a condition name that only the new page lists. A repository on an older page has gates without those
names, so a new binary gives it the same results as before. This is why the rules are conditions and not new reasons
for `malformed`: that would reach every repository with the binary, whatever it pins.

One change is not tied to the pin: the latest review of a kind is the one with the highest number. It corrects how
existing conditions read the table, as [#452](https://github.com/michielvha/vh-adlc/pull/452) did for acceptances. One
document here lists reviews out of order, `remote-gui-mobile`, and all its results stay the same.

Two readers pick the latest review: the binary, and `review-scope.ts`, which finds the previous spec review for a
repeated one and walks the rows from the bottom today. Both take the highest number, and both change in step 1 below, so
the gate and the reviewer never use different predecessors. The operator action for an older pin is the same as for a
new one: when review rows stand out of order, run the gate again.

### `revision_reviewed`

Take the last acceptance whose normative baseline differs from the document's current one, in the order of review
number and then row. If there is none, the condition holds: this is a first acceptance, or the text never changed.
Otherwise the latest spec review must have a higher number than the review that acceptance names, and the text it read
must differ from the text accepted then.

- A first review's findings can be applied and accepted without another review, as now.
- After a revision, one newer review that read a changed text is enough. Its findings can be applied and accepted too.
  The condition does not compare the accepted text with the one that review read. If R-2 read text B, the owner can
  accept a text C on it, whether C is B with the findings applied or something else.
- An acceptance whose commit no longer exists counts as another text. A review whose commit no longer exists counts
  as having read the change, because its number is the only evidence left; `accepted` tolerates that commit as well.
- A review of uncommitted work, or one whose Commit cell is not a commit ID, does not count.
- The condition reads the document's own text, not the acceptance row. So after a revision `next` names the spec
  review first and the owner's acceptance after it.

When `accepted` fails because the text differs from the accepted one, or because there is no acceptance, its reason also
names the latest spec review and the commit it read. `gate` and `next` both show that reason, so the owner can compare
that commit with the text offered.

It is a condition of its own, not a part of `accepted`, so that a repository gets it with the pin and the message can say
what is missing.

### `tasks_done` and `criterion_met`

`tasks_done` holds when no task is unticked. A task that is no longer needed is removed by re-planning, which the tasks
skill already allows for unticked tasks.

`criterion_met` holds when at least one criterion is ticked with evidence and that same criterion has the verdict `met`
in the latest implementation review. Both are in the `complete` gate only.

For `next`, an open task already gives `implement`. Without a met criterion it answers `owner decision`, but only for an
`in-progress` feature on which every earlier rule passes: no open task, a clean and current implementation review, and
every criterion settled. Every criterion then has a residual, and only the owner can say whether the feature should be
abandoned.

### `lines_known`

The condition checks four sections, by the names the standard requires: Acceptance Criteria, Tasks, Open Questions and
Review Log. The binary already knows Open Questions by name. The patterns come from the rules block, which needs no
new key.

Stored review text exists only below the `## Review Log` heading. A `### R-<n>` heading in another section is an
ordinary heading and hides nothing. Today's parser recognizes one anywhere, which already lets an open task drop out
without these rules. That is repaired separately, before this feature, and this feature keeps a test for it.

A line is checked when it is outside a fenced block and outside stored review text, and it is one of these:

- a list item, a heading, a table row or a quotation;
- a line that starts with a checkbox, with or without a list marker. A checkbox is a pair of brackets with at most one
  character inside. A link is not one.

There is one exception. A line indented by two spaces or more that has no checkbox belongs to the item above it when the
nearest line above that starts at the margin is an allowed item of that section. So `  1. AC-03: ...` below a paragraph is
checked and refused, and below a criterion it is part of that criterion.

| Section | A checked line must be |
| --- | --- |
| Acceptance Criteria | A `criterion_line` |
| Tasks | A `task_line`, or a heading of level three or lower without a checkbox |
| Open Questions | An `open_question` heading. Below one, list items without a checkbox, table rows and quotations are allowed too |
| Review Log | A line of the one table, or a `### R-<n>` heading |

Three things are refused besides:

- In Open Questions, a first line that neither starts with `None` nor is an `open_question` heading. An empty section is
  refused at its heading.
- In the Review Log table, a row with more or fewer cells than the header, acceptances included. A pipe inside a cell is
  written as `\|`. Also a row whose review ID, kind, commit or isolation does not match the rules block, and a second
  row for one review, acceptances aside.
- A second `### R-<n>` subsection for one review, and one for a review without a row.

Each refused line gives one finding with the code `lines_known`, its line number, the line and the allowed forms. `gate`
lists the condition once in `failing`. `lint` reports the same findings with the result `fail` (exit 1), and only when
the pinned rules name the condition. #437's `lint` check for a cut-off row stays for older pins; with the condition
present it is left to `lines_known`, so one row gives one message.

`next` answers `spec` for a refused line in a `draft`, `planned` or `in-progress` document, before every other rule,
because the other conditions read what is left. A `blocked` or `parked` document keeps `owner decision` and a finished one
`none`; `lint` still names the line there.

A note in Tasks that starts with a bullet is refused, for example `- R-4 fixes`. Written as a paragraph or indented
under a task it is allowed. No document here has one; one in another repository does.

### The conventions page

The draft pull request [vhco-pro/docs#153](https://github.com/vhco-pro/docs/pull/153) changes `conventions/feature-documents.md` only:

- the four names in the `planned`, `in-progress` and `complete` gates, and three `next` rules;
- a section Allowed lines, with the same table, exception and refusals as above;
- the rule for tasks, residuals, the latest review and a changed text, each in the section it belongs to, with the
  exceptions for a commit that is gone and a review of uncommitted work;
- four rows in the Conditions table, and a sentence that a binary refuses a block with a condition it does not know.

`schema` stays 1. A binary that does not know a condition refuses the page either way, and an unknown condition gives the
clearer message.

### Order of delivery

1. The binary part and `review-scope.ts` merge to main while this feature is in-progress. The release and the lock pull
   request follow as for every binary change. No pinned page names the conditions, so no gate changes except through the
   latest review.
2. The conventions page merges in vhco-pro/docs, after the lock is on main. Nobody pins that revision yet.
3. The pins move in one plugin release: `AGENTS.md` and `plugins/vh-adlc/knowledge.md`, with the skills and pages that
   describe the gates. The lock in that release already knows the conditions.
4. Another repository moves its own pin when it wants the rules, after it has the plugin release of step 3.

Mixed versions: the pin in a repository wins over the plugin's own pin (`internal/knowledge/knowledge.go:159-196`). So a
session with an older plugin that works on a checkout with the new pin gets `malformed` for every command, with the
unknown condition named. In step 3 this meets sessions that are already open on this repository: they stop as soon as
their checkout has the new `AGENTS.md`. Nothing passes wrongly. The remedy is to update the plugin and start a new
session. Before step 3 merges, every host that works on this repository is updated to a plugin whose lock knows the
conditions; step 1 already delivers that lock.

Going back has an order too: first the repository's pin, then the plugin. An older plugin under the new pin refuses every
command, while the new binary works with every older page. The configuration guide gives both orders.

A step that fails leaves a working state: after 1 nothing uses the conditions, after 2 nothing pins the page, and moving
the pin of step 3 back brings back the old gates with the new binary. Each command reads one document and Git objects
and writes nothing, so concurrent runs and retries are safe.

### Documents that fail

Finished features: nothing happens by itself. `next` answers `none` for a complete document without evaluating the
conditions, and the moves to `superseded` and `archived` have no gate. Only a repeated `gate complete` shows the new
failure. If a finished feature must be reopened, that is a new feature, as the standard says.

Features in progress when the pin moves:

- `owner-ask-links` fails `revision_reviewed`, and `next` names the spec review. One review of the current text clears it.
  The owner already accepted that text at `47a05c00`, so no new acceptance is needed when nothing changes. If the review
  leads to a change, that is a revision of an accepted text and gets its own review, as the convention says today.
- `unattended-workstream-dispatch` fails `accepted` today, because its accepted commits are gone. It needs a review and an
  acceptance at a commit that stays.

### Breaking changes

vh-adlc is on 0.x, so these are allowed and recorded. The release notes are built from commit subjects
(`.goreleaser.yml:53-70`), so they name each change. The operator actions stand in the compatibility page and in the text
of the pull request that moves the pins.

| Change | Operator action |
| --- | --- |
| The latest review is the one with the highest number, on every pin | None, unless review rows stand out of order; then run the gate again |
| With the new pin, four more conditions apply | Update the plugin on every host, then move the pin, then run `vh-adlc lint` and `vh-adlc next` on each feature in work |
| An older plugin refuses a checkout with the new pin | Update the plugin and start a new session; to go back, move the pin back before the plugin |

### Limits

These stay unseen or undecided:

- A text accepted on a newer review that did not read it. The gate checks that the review is newer and read a changed
  text. It does not check that the accepted text is the reviewed one with its findings applied.
- A criterion, task or question written as a plain paragraph, such as `AC-03: ...` without a list marker, or
  `**Q1:** Which?` after `None.` in Open Questions.
- `None, except which database?` in Open Questions, because the text starts with `None`.
- A criterion or task indented under another one as a plain bullet without a checkbox.
- A stored review that quotes the `### R-<n>` heading of another review whose records are not stored. A finding below
  that line can still be lost.
- A line inside a fenced block, and the effect of uneven fences.
- Whether a review that is newer and read the change also judged it well.

## Acceptance Criteria

- [ ] AC-01: When the normative text differs from an accepted one, `gate` for `planned`, `in-progress` and `complete` fails, and `next` names the spec review, until a spec review with a higher number has read a text that differs from the accepted one. When only the acceptance is missing, the reason in `gate` and `next` names that review and the commit it read.
- [ ] AC-02: The findings of a first review, and of a review after a revision, can be applied and the result accepted without another review.
- [ ] AC-03: `gate complete` fails while a task is unticked and passes once the task is ticked or removed.
- [ ] AC-04: `gate complete` fails when no single criterion is both ticked with evidence and `met` in the latest implementation review, and passes with one such criterion while the others have a residual. For an `in-progress` feature that is otherwise ready to ship, `next` then answers `owner decision`.
- [ ] AC-05: A line that is not allowed in Acceptance Criteria, Tasks, Open Questions or Review Log makes every gate that lists `lines_known`, and `lint`, fail with a finding that gives its line number. For a `draft`, `planned` or `in-progress` document `next` answers `spec`, whatever else fails.
- [ ] AC-06: Every allowed form passes `lines_known`: prose, indented lines, fenced examples, tables under a question, headings in Tasks and lines quoted in a stored review. A `### R-<n>` heading outside the Review Log hides no line from any gate.
- [ ] AC-07: The gates, `next`, `fresh` and the scope of a repeated spec review take the review with the highest number as the latest, whatever the order of the rows and whatever the pin.
- [ ] AC-08: With a page that does not name the four conditions, the new binary gives every document in `docs/specs/` the same `gate`, `lint`, `next` and `fresh` result as the release before it, except where AC-07 picks another review.
- [ ] AC-09: The plugin release that moves the pins works as installed: with its own lock and an empty cache, its binary answers with the new revision from the repository's pin and from the plugin's pin, and each document in `docs/specs/` fails exactly the new conditions that Background names for it.
- [ ] AC-10: The spec and tasks skills and the documentation pages describe the four rules for a repository whose pinned page has them, and tell an operator to update the plugin before moving the pin and to move the pin back before the plugin.
- [ ] AC-11: The release notes name each breaking change of this feature. The compatibility page and the text of the pull request that moves the pins name each change with its operator action.

## Test Plan

The Go tests use a second fixture page, `internal/testrepo/testdata/docs/feature-documents-strict.md`: a copy of the
drafted page, not the current fixture with additions. The current fixture still lists `spec_review_fresh` in its gates
and in `next`, which neither the real page nor the draft does, and that would block a correct AC-02. A test fails when
the rules block of this copy differs from the page the plugin pins, once step 3 has moved the pin. Each new test is
watched failing first.

`tests/vh-adlc/gate-rules/compare.ts` is a new script that takes two binaries, two pins and a list of documents. For each
document it runs `gate planned`, `gate in-progress`, `gate complete`, `lint`, `next` and `fresh`, and compares exit code,
result, failing conditions and action. Output that is missing, is not JSON or is `malformed` where the other side is not
fails the run. It prints the number of documents and commands, so a short run shows.

| Criterion | Proof |
| --- | --- |
| AC-01 | `TestRevisionReviewed` in `internal/gate/gate_test.go`: a second acceptance of a changed text on the same review, a newer review that read only the accepted text, an accepted commit that is gone, a newer review of uncommitted work and one with `HEAD` as its commit each fail that condition for all three targets. A newer review whose commit is gone passes. The reason of a missing acceptance holds the review ID and its commit. `internal/next/next_test.go` asserts `data.action`: `spec review` after a revision, and `owner acceptance` with that reason after the review. |
| AC-02 | The same test: a first acceptance after applied findings, and an acceptance after applied findings of a newer review, pass `planned`. An unrelated text accepted on that review passes as well; the test's name and comment say that this is the stated limit. A document that returned to an earlier accepted text needs a newer review. |
| AC-03 | `TestTasksDone` in `internal/gate/gate_test.go`: one open task, the same task ticked, and the same task removed. |
| AC-04 | `TestCriterionMet` in `internal/gate/gate_test.go` asserts the condition itself, not only the gate: all criteria residualised; one ticked with evidence but `not verified`; one ticked with evidence but not `met` beside another that is `met` and has a residual; and one that is both, beside a residual, which passes. `internal/next/next_test.go`: the all-residual feature with every earlier rule passing answers `owner decision`. |
| AC-05 | `TestLinesKnown` in `internal/doc/lines_test.go`: for each section a table of refused lines, each checked for its line number. It holds every wrong form the analysis lists under F-01 and F-02, except those that are plain paragraphs, which it lists as allowed. It also holds a two-space list item below a paragraph, a row with a cell too many, one with a cell too few, both for a review and for an acceptance, and each invalid cell value alone. `internal/next/next_test.go`: with a refused line and an open question, `data.action` is `spec`; for `blocked` it is `owner decision`. `cmd/vh-adlc/` runs the built binary on one refused line per section and expects exactly one finding in `lint` and `gate`, with exit 1. |
| AC-06 | `TestLinesKnown`, the allowed half: every form the criterion names, a two-space list item below a criterion, and every document in `docs/specs/` that Background does not list for this rule. `TestReviewHeadingOutsideTheLog`: with `### R-999` above an open task, `next` answers `implement` and `gate complete` fails `tasks_done`. |
| AC-07 | `TestLatestReviewHasTheHighestNumber` in `internal/doc/doc_test.go`: newest first, newest last, and a number beyond 64 bits, with both fixture pages. `tests/vh-adlc/loop/review-scope.test.ts`: with rows out of order, `previous` is the reviewed commit of the highest number that is an ancestor. |
| AC-08 | `compare.ts` with the binary of the release before the change and the new one, both with the current pin, on every document in `docs/specs/`: 6 results per document. Any difference must come from a document whose review rows stand out of order. |
| AC-09 | In an empty home, the package of the pin-moving commit is installed as a user installs it, and its installer fetches the binary of its own unchanged lock. `vh-adlc knowledge` reports the new revision with source `repository` in this repository, and with source `plugin` in a repository without a pin. `compare.ts` against the previous pin then gives the new failing conditions for each document, and that list must equal the table in Background, updated for documents added since. |
| AC-10 | `tests/vh-adlc/direct-operation-compatibility.test.ts` requires the rule texts in both skills. A person reads the documentation pages against the Conditions table and both orders, and records what was compared. |
| AC-11 | Two checks, each recorded with the text found: a person compares the published release notes with the first column of the table in Breaking changes, and the compatibility page and the pull request text with both columns. A missing change or action fails. |

## Tasks

### Step 1: the binary and the scope command

- [x] T1 `internal/doc/doc.go`, `internal/doc/doc_test.go` - `LatestReview` takes the row with the highest number, compared without a size limit; `TestLatestReviewHasTheHighestNumber` fails before the change and passes after (AC-07)
      Evidence: `go test ./internal/doc -run TestLatestReviewHas`, this commit, four of eight cases failed before the change and all pass after; `go test` of `internal/doc`, `gate`, `next`, `fresh` and `review` passes, none
- [x] T2 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `tests/vh-adlc/loop/review-scope.test.ts` - the previous spec review is the highest number whose commit is an ancestor; the case with rows out of order fails before the change and passes after (AC-07)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts`, this commit, the new case failed before the change and all 18 pass after, none
- [x] T3 `internal/testrepo/testdata/docs/feature-documents-strict.md`, `internal/testrepo/testrepo.go`, `internal/report/codes.go`, `schema/vh-adlc.schema.json`, `internal/rules/rules_test.go` - the copy of the drafted page, and the four names known to the rules reader and the schema; a test that parses the copy fails before the change with `rules-condition-unknown` and passes after, and until T4 to T6 evaluating a new condition is an error, never a pass (AC-03, AC-04, AC-05)
      Evidence: `go test ./internal/rules -run TestParseStrict`, this commit, failed before the change with `rules-condition-unknown` and passes after, as do the schema tests; evaluating a new name is an error until T4 to T6, none
- [x] T6 `internal/doc/lines.go`, `internal/doc/lines_test.go`, `internal/gate/gate.go` - `lines_known` with one finding for each refused line; both halves of `TestLinesKnown` pass, and the refused forms fail their cases before the change (AC-05, AC-06)
      Evidence: `go test ./internal/doc -run LinesKnown`, this commit, 78 cases pass; with the check returning nothing all 61 refused forms fail, and five other mutations each fail at least three cases, none
- [x] T13 `internal/gate/gate.go`, `internal/gate/gate_test.go`, `internal/next/next_test.go` - `revision_reviewed`, `tasks_done`, `criterion_met`, and the latest spec review with its commit in the reason of a failed `accepted`; `TestRevisionReviewed`, `TestTasksDone`, `TestCriterionMet`, `TestReviewHeadingOutsideTheLog` and the `next` cases of AC-01 and AC-04 fail before the change and pass after (AC-01, AC-02, AC-03, AC-04, AC-06)
      Evidence: `go test ./internal/gate ./internal/next`, this commit, the new cases failed before the change with an unknown condition and pass after; the other Go suites fail only what fails on main on this host, none
- [x] T7 `internal/doc/lint.go`, `internal/rules/rules.go`, `internal/next/next_test.go`, `cmd/vh-adlc/main_test.go` - `lint` reports the same findings when the rules name the condition and leaves the cut-off row to it; the built binary gives exactly one finding per refused line in `lint` and `gate` with exit 1, and `next` answers as the AC-05 row says (AC-05)
      Evidence: `go test ./cmd/vh-adlc ./internal/next -run "TestRefusedLines|TestStrictRules"`, this commit, the five built-binary cases failed before the change and pass after; the two new `next` cases passed already, because T6 and T13 cover them, none
- [x] T8 `tests/vh-adlc/gate-rules/compare.ts`, `tests/vh-adlc/gate-rules/compare.test.ts` - the comparison script; its test shows that a changed result, missing output, output that is not JSON and a one-sided `malformed` each fail the run, and a run on every document in `docs/specs/` against the last release gives no unexplained difference (AC-08)
      Evidence: `bun test tests/vh-adlc/gate-rules`, this commit, 10 pass; `compare.ts` with the current pin gives 0 differences over 78 documents and 468 commands against release 0.74.1 and against main with #456; with the drafted page the complete features that newly fail are those Background names, plus `shared-development-loop`, which #453 changed after the count, and `remote-gui-reusable-profiles`, whose accepted commit is only in a pull request head; both fail `accepted` already, none
- [x] T14 `internal/fresh/fresh.go`, `internal/fresh/fresh_test.go` - a Commit cell that names a file or a tree is no commit that has disappeared, and a review without a readable number is never current, on every page; both tests fail before the change and pass after (R-2, AC-01, AC-07)
      Evidence: `go test ./internal/fresh`, this commit, `TestResolveCommitNamesTheProblem` and `TestUnreadableReviewIDIsStale` failed before the change and pass after, none
- [x] T15 `internal/gate/gate.go`, `internal/gate/gate_test.go`, `internal/doc/lines.go`, `internal/doc/lines_test.go`, `internal/doc/lint.go`, `internal/doc/doc.go`, `internal/testrepo/testdata/docs/feature-documents-strict.md` - after a rename the newer review must have read the current text; an empty heading is a heading and a defined one-letter link is no checkbox; the review to compare with is named only on a page with `revision_reviewed`; a review row in another section is still reported (R-2 F-02, AC-01, AC-05, AC-06, AC-08)
      Evidence: `go test ./internal/doc ./internal/gate`, this commit, the new cases failed before the change and pass after, none
- [x] T16 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `tests/vh-adlc/loop/review-scope.test.ts` - the scope reads only the review table below the Review Log heading; a quoted row in a fence, in a stored review, in another section and one cut off from the table are not read (R-2, AC-07)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts`, this commit, the new case failed before the change and all 19 pass after, none
- [x] T17 `tests/vh-adlc/gate-rules/compare.ts`, `tests/vh-adlc/gate-rules/compare.test.ts` - findings, reasons and all other data are compared, and a pair of errors is no comparison (R-2 F-01, AC-08)
      Evidence: `bun test tests/vh-adlc/gate-rules`, this commit, 20 pass; `compare.ts` with the current pin gives 0 differences over 78 documents and 468 commands against release 0.74.4 and against main at `56406d16`; against 0.74.1 six messages differ, which #452 changed, none
- [x] T18 `internal/fresh/fresh.go`, `internal/fresh/fresh_test.go`, `internal/gate/gate.go`, `internal/gate/gate_test.go` - the ID of a tag object is no commit; after a rename the texts are compared under the old name Git finds, and only without one must the review have read the current text (R-3, AC-01, AC-02)
      Evidence: `go test ./internal/fresh ./internal/gate`, this commit, the new cases failed before the change and pass after, none
- [x] T19 `internal/doc/lines.go`, `internal/doc/lines_test.go`, `internal/testrepo/testdata/docs/feature-documents-strict.md` - an underlined text line is a heading, and a defined link in a heading is no checkbox (R-3, AC-05, AC-06)
      Evidence: `go test ./internal/doc`, this commit, seven new cases failed before the change and pass after, none
- [x] T20 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `plugins/vh-adlc/references/review-protocol.md`, `tests/vh-adlc/loop/review-scope.test.ts` - one fence-aware reader finds the rows and the lines to leave out of the diff, doubt about the log gives a full pass, and one table of 18 fixtures holds the script to the built binary (R-3 F-02, AC-07)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts`, this commit, eight cases failed before the change and all 38 pass after; over the 78 documents here the script starts from the review `fresh` names wherever that commit is an ancestor, and none is in doubt, none
- [x] T21 `tests/vh-adlc/gate-rules/compare.ts`, `tests/vh-adlc/gate-rules/compare.test.ts` - a rules page that does not load is no comparison (R-3 F-01, AC-08)
      Evidence: `bun test tests/vh-adlc/gate-rules`, this commit, 22 pass; `compare.ts` gives 0 differences over 78 documents and 468 commands against release 0.74.4 and against main at `56406d16`, none
- [x] T22 `internal/gate/gate.go`, `internal/gate/gate_test.go` - a reviewed text is found under the old name too, and Git's pairing is not trusted when more than one feature document left its path (R-4, AC-01, AC-02)
      Evidence: `go test ./internal/gate`, this commit, the case of two moved documents passed the condition before the change and is refused after; the case of a rename while findings are applied failed before and passes after, none
- [x] T23 `internal/doc/lines.go`, `internal/doc/lines_test.go`, `internal/testrepo/testdata/docs/feature-documents-strict.md` - a heading in Tasks may have up to three leading spaces, and a link definition needs a destination (R-4, AC-05, AC-06)
      Evidence: `go test ./internal/doc`, this commit, both cases failed before the change and pass after, a destination on the next line is not read (D-03)
- [x] T24 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `tests/vh-adlc/loop/review-scope.test.ts` - a repeated review number, a Commit cell that is no plain commit ID and the ID of a tag object give a full pass (R-4, AC-07)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts`, this commit, five new cases failed before the change and all 43 pass after; none of the 78 documents here is in doubt, and `compare.ts` gives 0 differences on 468 commands against releases 0.74.4 and 0.74.5, none

- [x] T25 `internal/doc/lines_test.go`, `internal/doc/testdata/finished-features.txt` - the check of the documents here fails only for the features finished on 2027-01-02, and logs any other document with a refused line, so a rule that is not in force stops no change (AC-06, AC-08)
      Evidence: `go test ./internal/doc -run LinesKnownInThisRepository -v`, this commit, passes and logs `work-item-lifecycle` only, which Background lists; with main merged at `48a28579`, `compare.ts` with the current pin gives 0 differences over 97 documents and 582 commands against release 0.83.0 and against main, none

### Step 3: the pins, skills and pages

These start when the owner has approved the conventions change, that page is merged, and the binary of step 1 is
released and locked.

A [limited review](../internal/analysis/strict-gate-rules-limited-review.md) of step 1 found what T26 to T28 repair.
[Issue 528](https://github.com/michielvha/vh-adlc/issues/528) has the reproductions. No pin moves before it is closed.

- [ ] T26 `internal/gate/gate.go`, `internal/gate/gate_test.go` - the gate follows no renamed document: one that is missing at the accepted or reviewed commit fails `revision_reviewed` with that reason, and a new review or acceptance at the new path solves it; each of the five cases in issue 528 passes the gate before the change and fails it after; where AC-02 promises more, a revision is proposed to the owner first (AC-01, AC-02)
- [ ] T27 `internal/doc/lines_test.go`, `internal/doc/testdata/finished-features.txt` - in the change that moves the pin, the test fails again for every document in `docs/specs/` that Background does not list, and the list of finished features is gone (AC-06)
- [ ] T28 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `tests/vh-adlc/loop/review-scope.test.ts` - a newest row that names a file or a tree, has an unknown kind, or has a short ID that is also a tag gives a full pass (AC-07)
- [ ] T9 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts` - the four rules in both skills; the test that requires their texts fails before the change and passes after (AC-10)
- [ ] T10 `docs/concepts/statuses-and-gates.md`, `docs/concepts/feature-documents.md`, `docs/concepts/reviews-and-acceptance.md`, `docs/user-guides/configuring-a-repository.md`, `docs/reference/compatibility.md` - the rules, both orders for the pin and the plugin, and each breaking change with its operator action; every row of the Conditions table and of Breaking changes is found in the pages (AC-10, AC-11)
- [ ] T11 `AGENTS.md`, `plugins/vh-adlc/knowledge.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `tests/vh-adlc/fixtures.test.ts`, `tests/vh-adlc/fixtures/build.ts` - both pins and the plugin version, with a test that the strict fixture's rules block equals the pinned page's; the test fails when the fixture differs, and `bun test tests/vh-adlc` passes in CI (AC-09)
- [ ] T12 `docs/specs/strict-gate-rules.md` - the evidence for the installed package, for each document's failing conditions and for the release notes, each recorded as its Test Plan row says (AC-09, AC-11)

## Open Questions

None. The owner chose the four rules on 2026-12-23. The remaining choices follow from that decision or from recorded
rules, and Design gives the reason for each.

## Deferred

- D-01: A way for a gate to tell whether an accepted text is the reviewed one with its findings applied. From: R-1 F-01, stated limit. Verdict: pending.
- D-02: Reading the accepted text of a renamed document whose old name Git does not find, or that moved together with another feature document; until then it needs a review of exactly the current text. From: author cut. Verdict: pending.
- D-03: A one-letter link whose destination stands on the line below its label; `lines_known` takes it for a checkbox and refuses the line. Rare. From: author cut. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-23 | R-1 | spec | `2e9279fc` | gpt-6.2-sol | procedural | Eleven should-fix findings: ten applied, F-01 answered with a stated limit; run on the owner's fallback route while Codex had no allowance |
| 2026-12-23 | R-1 | spec | `a62dc08b2e6f7a58ab25d7b91d64ffb95321229a` | n/a | n/a | accepted by owner |
| 2026-12-23 | R-2 | implementation | `419743cd4d7a17403cc31165712b5368f8513586` | gpt-6.2-sol | procedural | Step 1: AC-02 to AC-04 met, AC-01 and AC-05 to AC-08 not met, AC-09 to AC-11 not verified because step 3 is not built; two should-fix findings; run on the owner's fallback route while Codex had no allowance |
| 2026-12-23 | R-3 | implementation | `0c0881c3c0b9690326e3c8e2d61f0c9ff0933e54` | gpt-6.2-sol | procedural | Step 1, second round: AC-03, AC-04 and AC-08 met, AC-01, AC-02 and AC-05 to AC-07 not met, AC-09 to AC-11 not verified because step 3 is not built; two should-fix findings; run on the owner's fallback route while Codex had no allowance |
| 2026-12-23 | R-4 | implementation | `5aa946a711b10590926945fc5d28554e92197b55` | gpt-6.2-sol | procedural | Step 1, third round: AC-03, AC-04 and AC-08 met, AC-01, AC-02 and AC-05 to AC-07 not met, each on a rarer input than before, AC-09 to AC-11 not verified because step 3 is not built; no other finding; run on the owner's fallback route while Codex had no allowance |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design / revision_reviewed; AC-01, AC-02 and their Test Plan rows; docs PR 153 / Acceptance and Conditions
EVIDENCE: If R-1 reviewed and the owner accepted A, then R-2 reviewed B, the proposed condition permits accepting unrelated C on R-2: B differs from A, and R-2 is newer. The existing `accepted` check compares the acceptance commit with C, not the review commit (`internal/gate/gate.go:165-201`). The scratch fixture confirmed that `accepted` supplies no missing check. The draft page also omits the spec's exception for a missing reviewed commit and its exclusion of dirty or non-commit targets.
PROPOSAL: Bind a revision's acceptance to a review of that revision, with an explicit way to record edits that apply its findings. Preserve and document the missing-reviewed-commit exception, and test that R-2 permits findings-derived edits to B but not an unrelated C.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / lines_known; AC-03, AC-05, AC-06 and their Test Plan rows; docs PR 153 / Allowed lines
EVIDENCE: `### R-999` is an allowed Tasks heading as written. The current parser recognizes review subsections throughout the document (`internal/doc/doc.go:487-514`), so that heading marks the tasks below it as stored review text. In a scratch fixture, inserting only that heading changed `next` from `implement` to `review`; `lint` still passed. The proposed exception for stored review text leaves those tasks unchecked unless parsing is also scoped.
PROPOSAL: Recognize stored review text only inside Review Log. Add a fixture in which a review-shaped Tasks heading leaves the open task visible to `next` and `gate complete`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / The rules arrive with the pin and Order of delivery; Owner summary; AC-09, AC-10 and their Test Plan rows
EVIDENCE: Step 3 moves this repository's `AGENTS.md` pin as well as the plugin fallback pin. An existing session using the old plugin can reach the new repository commit without refreshing the plugin; the repository pin takes precedence (`internal/knowledge/knowledge.go:159-196`). This is not a consumer opting into step 4 before upgrading. In the offline probe, the pre-feature binary returned `malformed` for `lint`, `gate` and `next` against the draft page. Reverting the plugin alone would likewise leave a repository pin active.
PROPOSAL: Document the mixed-version state and the recovery order: restore the repository pin before downgrading the plugin. Verify both pin sources with the installed binary and make the upgrade prerequisite explicit for existing sessions on this repository.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / lines_known; AC-05, AC-06 and their Test Plan rows; docs PR 153 / Allowed lines
EVIDENCE: A standalone numbered criterion with two leading spaces, `  1. AC-03: ...`, is a Markdown list item, not a paragraph or a bullet nested under another criterion. It falls outside the spec's one-space cutoff, has no checkbox, and is ignored by the criterion parser. The draft page does not state that cutoff. Conversely, AC-05's proof requires every F-01 form, including `**Q1:** Which?`, a standalone paragraph with bold text that neither proposed rule recognizes.
PROPOSAL: Distinguish standalone Markdown items from continuation lines and use the same boundary in both documents. Reconcile the F-01 proof with the accepted paragraph limit, and test a standalone two-space list next to a genuinely nested continuation.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / lines_known; AC-05 and its Test Plan row; docs PR 153 / Allowed lines
EVIDENCE: The proposed Review Log checks do not require the table's column count. `parseTables` reads the named columns and ignores extras (`internal/doc/doc.go:430-475`). An otherwise valid acceptance row with an extra cell after `accepted by owner` can therefore be used as an acceptance while passing all four prescribed cell checks, despite the draft's requirement for a well-formed row.
PROPOSAL: Define and check the row width against the pinned header, including acceptance rows. Test extra and missing cells separately from invalid cell values.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / lines_known, tasks_done and criterion_met, and Documents that fail; AC-04, AC-05 and their Test Plan rows; docs PR 153 / `next`
EVIDENCE: AC-05 promises `next: spec` for a refused line, but the draft rule covers only `draft`, `planned` and `in-progress`; `blocked` and `parked` still yield `owner decision`. Conversely, `criterion_met` routes to `owner decision` only after earlier checks pass, not whenever no criterion is met. A wrong binary could return one diagnostic but retain the old action and still pass AC-05's exit-code-and-finding check. AC-04 never checks `next`.
PROPOSAL: State the intended statuses and precedence explicitly. Assert `data.action` for a refused line alongside an earlier competing condition, and assert `owner decision` for an otherwise shippable feature with only residuals.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / fixture setup, AC-01 and AC-02
EVIDENCE: The plan says to extend the current fixture with the new rules. That fixture already requires `spec_review_fresh` in all three gates and routes `next` through it (`internal/testrepo/testdata/docs/feature-documents.md:245-253`); the real pin and draft do not. If retained, that check rejects a correct AC-02 flow after applying review findings and can send AC-01 back to review instead of owner acceptance.
PROPOSAL: Base the strict fixture on the actual draft rules block, or assert it matches the draft's gate and `next` lists before running the lifecycle cases.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 and its Test Plan row
EVIDENCE: A wrong `criterion_met` that looks only for a tick with evidence can pass the specified proof. The all-residual case still fails, the ticked `not verified` case already fails `impl_review_clean`, and the positive case passes.
PROPOSAL: Assert the `criterion_met` result itself for the negative case. Include one ticked, evidenced criterion that is not `met` beside a different, residualized criterion marked `met`, so the test proves the properties must belong to the same criterion.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / The rules arrive with the pin and Breaking changes; AC-07, AC-08 and their Test Plan rows; docs PR 153 / Review log
EVIDENCE: AC-07 and the draft say “latest review of a kind” is numeric regardless of pin, but the planned test only exercises Go's `LatestReview`. Scoped spec dispatch independently walks spec rows in reverse table order (`plugins/vh-adlc/scripts/loop/review-scope.ts:92-104`). An out-of-order table can therefore make the gate and the scoped reviewer use different predecessors. The fixture and local corpus comparison do not cover that distinction.
PROPOSAL: Define which readers use numeric order and test scoped dispatch with out-of-order rows. If numeric order ships before the pin, state the old-pin behavior and operator action explicitly; otherwise enable it with the pin.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: AC-08, AC-09 and their Test Plan rows
EVIDENCE: The recorded historical comparison is a three-target gate sweep, not evidence for `lint`, `next` or `fresh`. The fixture builder installs the real locked binary, but the fixture plugins replace `knowledge.md` and the lock with synthetic values (`tests/vh-adlc/fixtures/build.ts:287-321,341-365`). A fixture-only success does not prove that the released package selects and activates the new page. The proposed corpus check compares documents that fail, not the exact conditions per document named by the criterion.
PROPOSAL: Specify the full AC-08 command matrix. For AC-09, install from the pin-moving package's unchanged lock, check both repository-pin and plugin-fallback resolution, assert the reported revision and per-document condition sets, and reject malformed or missing output.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design / Breaking changes; AC-11 and its Test Plan row
EVIDENCE: AC-11 requires both published binary release notes and the pin PR to name each breaking change and operator action. The design puts operator actions in commit bodies and the PR, but the configured Git changelog selects commit subjects (`.goreleaser.yml:53-70`). Following the design can publish notes without the required action even when the pin PR is correct.
PROPOSAL: Put the operator actions in the actual release-note input. Verify the change and action separately in both artifacts; recording the links alone is not a pass.

CHECKS RUN

- `git rev-parse HEAD`, `git status --short --branch`, `git log`, `git ls-tree`, and cited-commit `git rev-parse --verify`: confirmed the exact detached target, a clean checkout, 77 Markdown specs at the cited base and 78 at the target. Three cited abbreviated commits resolved locally; `61bf3e65`, `5ff53199` and `a90306d1` did not.
- `cat`, `sed`, `nl` and `rg`: read the review protocol, spec reviewer instructions, pinned convention, full feature document and PR 153 diff; traced the Go parser, gate and `next`, review scoping, fixture installer, and release workflow.
- `go build -o "$TMPDIR/spec-gate-review-vh-adlc" ./cmd/vh-adlc` with offline dependency settings and a 240-second deadline: succeeded.
- Built binary `lint`, `gate planned`, `next` and `fresh` on `strict-gate-rules.md`: lint passed; the gate failed on `spec_review_clean` and `accepted`; `next` named `spec review`; freshness reported no reviews. Read-only Python corpus and gate probes counted 51 complete features and confirmed that `unattended-workstream-dispatch` failed `accepted` on the missing commit. Detached-branch checks also affected existing feature results.
- `patch -o` in scratch, then built binary `lint`, `gate planned` and `next` with `--offline` and a scratch `HOME`: all returned exit 3, `rules-condition-unknown` for `lines_known`. An initial probe with unsupported `--cache-dir` returned exit 2; `settings read --stdin` answered without loading conventions.
- Scratch Git fixture with built binary `gate planned`, `next` and `lint`: the current gate accepted C with a review of distinct B; the Tasks heading changed `next` from `implement` to `review`, with lint still passing. Scratch artifacts were removed and the checkout remained unchanged.
- Not checked: the historical release asset, remote PR heads, published release notes, or the exact proposed failure inventory on a strict-capable locked binary. The target contains the specification, not that implementation. No excluded tests were run.

### R-2

CRITERION: AC-01 When the normative text differs from an accepted one, `gate` for `planned`, `in-progress` and `complete` fails, and `next` names the spec review, until a spec review with a higher number has read a text that differs from the accepted one. When only the acceptance is missing, the reason in `gate` and `next` names that review and the commit it read.
VERDICT: not met
EVIDENCE: `TestRevisionReviewed` and `TestStrictRules` passed, including the missing-acceptance message. A built-binary fixture accepted text A under the original filename, renamed the document without changing A, recorded R-2 as reviewing A, then accepted changed text B on R-2. `gate planned` passed. `internal/gate/gate.go:224` reads the old acceptance at the current path and treats the missing file as an unknown baseline, so R-2's unchanged text counts as different. A separate fixture also passed with an existing Git blob in R-2's Commit cell: `ResolveCommit` classified it as a missing commit rather than a non-commit object.

CRITERION: AC-02 The findings of a first review, and of a review after a revision, can be applied and the result accepted without another review.
VERDICT: met
EVIDENCE: At TARGET, `TestRevisionReviewed` passed `gate planned` both after editing the first reviewed text and accepting it on R-1, and after editing a revised text reviewed by R-2 and accepting the result on R-2. Neither case added a further review.

CRITERION: AC-03 `gate complete` fails while a task is unticked and passes once the task is ticked or removed.
VERDICT: met
EVIDENCE: At TARGET, `TestTasksDone` passed the unticked, ticked and removed cases. The built binary independently failed `gate complete` on `tasks_done` alone when T1 was open and passed with T1 ticked.

CRITERION: AC-04 `gate complete` fails when no single criterion is both ticked with evidence and `met` in the latest implementation review, and passes with one such criterion while the others have a residual. For an `in-progress` feature that is otherwise ready to ship, `next` then answers `owner decision`.
VERDICT: met
EVIDENCE: At TARGET, `TestCriterionMet` passed, including the case where the tick and `met` verdict belong to different criteria. On an otherwise shippable built-binary fixture, all residuals failed only `criterion_met` and gave `next: owner decision`; one ticked, evidenced and `met` criterion alongside a residual passed `gate complete` and gave `next: ship`.

CRITERION: AC-05 A line that is not allowed in Acceptance Criteria, Tasks, Open Questions or Review Log makes every gate that lists `lines_known`, and `lint`, fail with a finding that gives its line number. For a `draft`, `planned` or `in-progress` document `next` answers `spec`, whatever else fails.
VERDICT: not met
EVIDENCE: `TestLinesKnown`, `TestLinesKnownGate` and `TestRefusedLines` passed at TARGET, but the built binary accepted a bare `###` ATX heading in Acceptance Criteria. `gate planned` and `lint` exited 0 with no finding, and `next` on the planned document answered `implement`. `internal/doc/lines.go:20` requires whitespace after the heading marker and misses an empty heading.

CRITERION: AC-06 Every allowed form passes `lines_known`: prose, indented lines, fenced examples, tables under a question, headings in Tasks and lines quoted in a stored review. A `### R-<n>` heading outside the Review Log hides no line from any gate.
VERDICT: not met
EVIDENCE: The built binary rejected `[a]`, a valid Markdown shortcut reference link with a matching `[a]: https://example.invalid/` definition, in Acceptance Criteria. Both `gate planned` and `lint` reported `lines_known` at line 38 because `internal/doc/lines.go:24` treated the link as a checkbox. The separate heading case passed: with open T1 below `### R-999` in Tasks, `gate complete` failed `tasks_done` and `next` answered `implement`.

CRITERION: AC-07 The gates, `next`, `fresh` and the scope of a repeated spec review take the review with the highest number as the latest, whatever the order of the rows and whatever the pin.
VERDICT: not met
EVIDENCE: The numeric-order Go and Bun tests passed at TARGET, and an old-pin fixture with R-12 above R-2 made `fresh` select R-12. But a fenced example inside R-12's stored records contained a quoted R-999 table row. `reviewScope()` chose the quoted row's commit instead of the real R-12 commit because `review-scope.ts:25-33` scans beyond the table. In a separate old-pin fixture, a final `R-bad` row displaced R-12: the gate refused it, but `fresh` reported `R-bad` with `stale: false`.

CRITERION: AC-08 With a page that does not name the four conditions, the new binary gives every document in `docs/specs/` the same `gate`, `lint`, `next` and `fresh` result as the release before it, except where AC-07 picks another review.
VERDICT: not met
EVIDENCE: A full JSON and exit-status comparison against locally built v0.74.4 at the current pin covered 78 documents and 468 command pairs. It found 17 differences: 15 `gate` finding messages and two `next` reasons. Exit codes, result labels, failing conditions and actions did not change. For example, `agent-document-writing.md` has R-1 through R-4 in order; the target adds R-4 and its commit to the missing-acceptance message because `internal/gate/gate.go:183-217` adds that detail on old pins too.

CRITERION: AC-09 The plugin release that moves the pins works as installed: with its own lock and an empty cache, its binary answers with the new revision from the repository's pin and from the plugin's pin, and each document in `docs/specs/` fails exactly the new conditions that Background names for it.
VERDICT: not verified
EVIDENCE: The draft conventions patch applied to a scratch copy of the pinned page and supplied the strict rules for binary fixtures. The step-3 release, installed lock, empty-cache pin resolution and per-document comparison for that installed release were not available at TARGET.

CRITERION: AC-10 The spec and tasks skills and the documentation pages describe the four rules for a repository whose pinned page has them, and tell an operator to update the plugin before moving the pin and to move the pin back before the plugin.
VERDICT: not verified
EVIDENCE: The step-3 skill and documentation changes were not built at TARGET. The draft conventions page does not establish what the installed skills and documentation will say.

CRITERION: AC-11 The release notes name each breaking change of this feature. The compatibility page and the text of the pull request that moves the pins name each change with its operator action.
VERDICT: not verified
EVIDENCE: The step-3 release notes, compatibility update and pin-moving pull request text were not available for comparison at TARGET.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/gate-rules/compare.ts:23-42`
EVIDENCE: With both real binaries and a nonexistent document passed explicitly, the harness exited 0 and printed `1 documents, 6 commands: 0 differ, 0 cannot be compared`. Direct `lint` returned exit 4, `result: error`, and `data: null`. The comparator treats matching errors as successful comparisons and also omits the findings and reasons that exposed the AC-08 differences.
PROPOSAL: Count paired operational errors as uncomparable, and compare command-specific output including findings and reasons.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `internal/doc/lint.go:66-74`, `internal/doc/lint.go:178-198` and `internal/doc/lines.go:122-135`
EVIDENCE: A review row cut off from the table and left below `## Sources` produced `review-row-malformed` at line 68 on the current pin. With `lines_known` enabled, the same built binary returned `lint: pass` with no findings. The replacement checks only inside the Review Log section, but enabling it disables the old scan entirely.
PROPOSAL: Retain the cut-off-row check where `lines_known` does not inspect, without duplicating findings inside the Review Log or flagging quoted review records.

CHECKS RUN

| Command | Observed result |
| --- | --- |
| `git rev-parse HEAD refs/review/main`; `git diff --check <base> <target>`; `git status --porcelain=v1` | Exact requested revisions, no whitespace errors, checkout unchanged. |
| `go test ./cmd/vh-adlc ./internal/{doc,gate,next,report,rules,testrepo}` | Internal packages passed. CLI package failed four test groups on Linux-only `clean`/`env` behavior; the same groups failed in the v0.74.4 source on macOS. |
| `go test -count=1 -run 'Test.*(Strict\|RevisionReviewed\|TasksDone\|CriterionMet\|LinesKnown\|ReviewHeading\|LatestReview)' -v ./cmd/vh-adlc ./internal/{doc,gate,next,rules}`; `go test -count=1 -run '^TestRefusedLines$' ./cmd/vh-adlc` | All selected tests passed. The second command explicitly ran the CLI fixture. |
| `go vet ./...`; `golangci-lint config verify`; `golangci-lint run --timeout=4m45s` | All exited 0. Lint reported zero issues and sandbox warnings when persisting cache facts. |
| `bun test tests/vh-adlc/gate-rules tests/vh-adlc/loop/review-scope.test.ts` | 26 passed, two failed: the comparison test found an extra `xcrun_db` file in scratch, and the command-route test could not establish the required process boundary. |
| `bun test tests/vh-adlc/loop/review-scope.test.ts -t 'takes the highest review number'` | One passed. No other Bun test files ran. |
| `go build -o "$TMPDIR/strict-review-target" ./cmd/vh-adlc`; `git archive v0.74.4` and `go build -o "$TMPDIR/strict-review-base" ./cmd/vh-adlc` from the extracted source; `git apply "$TMPDIR/docs-pr-153.diff"` in the scratch docs repo | Both builds succeeded, and the draft patch applied to the pinned page. `knowledge --offline` confirmed the repository pin. |
| `bun tests/vh-adlc/gate-rules/compare.ts --old <v0.74.4 binary> --new <target binary> --old-pin <current pin> --new-pin <current pin> --repo .` | Reported zero differences over 468 pairs. Repeating with a missing document incorrectly reported six comparable pairs and exited 0. |
| Independent `python3` comparison of `gate planned`, `gate in-progress`, `gate complete`, `lint`, `next` and `fresh` with `--offline` | First attempt hit a per-call timeout. The repeat completed all 468 pairs and found 17 full-output differences. |
| Scratch fixtures using the built binary's `gate`, `lint`, `next` and `fresh`, and `bun -e` calling `reviewScope()` | Observed the line, rename, Git-object, review-order, task and residual results above. |

Hosted CI, Linux-only CLI behavior, the isolated Bun command route, other repositories and the step-3 release checks were not verified.

### R-3

CRITERION: AC-01 When the normative text differs from an accepted one, `gate` for `planned`, `in-progress` and `complete` fails, and `next` names the spec review, until a spec review with a higher number has read a text that differs from the accepted one. When only the acceptance is missing, the reason in `gate` and `next` names that review and the commit it read.
VERDICT: not met
EVIDENCE: At TARGET, the built binary refused all three gates after a rename when R-2 had read only the old text, and `next` answered `spec review`. Once R-2 named the current text, both `gate` and `next` named R-2 and its commit while acceptance was missing; accepting that text passed `gate planned`. Blob and tree IDs were refused, and a missing reviewed commit was tolerated on an unrenamed document as specified. But substituting an annotated tag object's own ID for the reviewed commit passed `gate planned`, and `fresh` did not mark the spec review stale. `internal/fresh/fresh.go:176-184` peels the tag to a commit before checking the type of the object actually named.

CRITERION: AC-02 The findings of a first review, and of a review after a revision, can be applied and the result accepted without another review.
VERDICT: not met
EVIDENCE: At TARGET, `TestRevisionReviewed` passed both ordinary findings-and-acceptance flows. In the built-binary rename fixture, R-1 accepted A under the old path, R-2 read the revised text B under the new path, and the owner accepted C after the author applied R-2's recorded finding. `gate planned` failed on `revision_reviewed` alone and `next` asked for another spec review. Accepting B unchanged passed. `internal/gate/gate.go:307-309` requires an exact match to the reviewed text on that first acceptance after a rename.

CRITERION: AC-03 `gate complete` fails while a task is unticked and passes once the task is ticked or removed.
VERDICT: met
EVIDENCE: At TARGET, `TestTasksDone` passed all three cases. In an otherwise shippable built-binary fixture, open T1 was the sole reason `gate complete` failed; ticking or removing it made the gate pass.

CRITERION: AC-04 `gate complete` fails when no single criterion is both ticked with evidence and `met` in the latest implementation review, and passes with one such criterion while the others have a residual. For an `in-progress` feature that is otherwise ready to ship, `next` then answers `owner decision`.
VERDICT: met
EVIDENCE: At TARGET, `TestCriterionMet` passed, including when the tick and `met` verdict belong to different criteria. On the built binary, an otherwise shippable feature with all residuals failed only `criterion_met` and gave `next: owner decision`. With one ticked, evidenced and `met` criterion alongside a residual, it passed `gate complete` and gave `next: ship`.

CRITERION: AC-05 A line that is not allowed in Acceptance Criteria, Tasks, Open Questions or Review Log makes every gate that lists `lines_known`, and `lint`, fail with a finding that gives its line number. For a `draft`, `planned` or `in-progress` document `next` answers `spec`, whatever else fails.
VERDICT: not met
EVIDENCE: At TARGET, `TestRefusedLines` passed and the built binary now reports a bare `###` by line number; `next` answered `spec` in all three statuses even with an open question. But in an otherwise valid accepted document, a Setext heading written as `Setext heading` followed by `==============` in Acceptance Criteria passed `gate planned` and `lint` without findings, and `next` answered `implement`. `internal/doc/lines.go:19-21` recognizes ATX headings only.

CRITERION: AC-06 Every allowed form passes `lines_known`: prose, indented lines, fenced examples, tables under a question, headings in Tasks and lines quoted in a stored review. A `### R-<n>` heading outside the Review Log hides no line from any gate.
VERDICT: not met
EVIDENCE: At TARGET, the built binary still found open T1 below `### R-999` in Tasks. It let an indented `[a]` shortcut link through while rejecting a neighboring malformed `- [x]` task. But with a valid `[x]: https://example.invalid/x` definition, `### [x] linked heading` in Tasks failed both `lint` and `gate planned` on `lines_known` at line 35. `internal/doc/lines.go:60-66` treats a shortcut link labeled `x` as a ticked box in a heading, where it is not a task checkbox.

CRITERION: AC-07 The gates, `next`, `fresh` and the scope of a repeated spec review take the review with the highest number as the latest, whatever the order of the rows and whatever the pin.
VERDICT: not met
EVIDENCE: At TARGET, on both pins, `fresh` and `review-scope` chose R-12 over R-2 in either order and ignored a fenced R-999 row. With the valid Markdown heading `##  Review Log`, `fresh` still selected R-12 but `review-scope` returned a full pass with no predecessor. In a separate fixture with a header-like excerpt lacking a Markdown table separator before the real table, `fresh` selected R-12 but `review-scope` selected the excerpt's R-999 commit. `review-scope.ts:35-41` requires exact heading spacing but does not check the separator.

CRITERION: AC-08 With a page that does not name the four conditions, the new binary gives every document in `docs/specs/` the same `gate`, `lint`, `next` and `fresh` result as the release before it, except where AC-07 picks another review.
VERDICT: met
EVIDENCE: At TARGET, I compared full JSON and exit status from locally built v0.74.4 and TARGET on the unchanged checkout at pin `6be2e0614b4d69c778986319dc45a211855e3800`. All 468 command pairs across 78 documents matched, including findings and `next` reasons. No pair returned an operational error or malformed report.

CRITERION: AC-09 The plugin release that moves the pins works as installed: with its own lock and an empty cache, its binary answers with the new revision from the repository's pin and from the plugin's pin, and each document in `docs/specs/` fails exactly the new conditions that Background names for it.
VERDICT: not verified
EVIDENCE: At TARGET, the draft conventions patch applied to a scratch copy of the pinned page and enabled the four rules in the built-binary fixtures. The step-3 plugin release and its installed lock were not built, so I did not verify empty-cache pin resolution or the corpus against that installed release.

CRITERION: AC-10 The spec and tasks skills and the documentation pages describe the four rules for a repository whose pinned page has them, and tell an operator to update the plugin before moving the pin and to move the pin back before the plugin.
VERDICT: not verified
EVIDENCE: The step-3 skill and documentation changes were not built at TARGET. The drafted conventions page does not verify what those skills and pages will tell operators.

CRITERION: AC-11 The release notes name each breaking change of this feature. The compatibility page and the text of the pull request that moves the pins name each change with its operator action.
VERDICT: not verified
EVIDENCE: The step-3 release notes, compatibility-page update and pin-moving pull request text were not available at TARGET.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/gate-rules/compare.ts:19-49`
EVIDENCE: The previous nonexistent-document case is fixed: the comparator exited 2 with all six pairs uncomparable. With both real binaries pointed at the same cached page containing an unknown condition, direct `lint` returned exit 3, `rules-condition-unknown` and `knowledge: null`. The comparator nevertheless exited 0 with `1 documents, 6 commands: 0 differ, 0 cannot be compared`. Neither binary reached the document.
PROPOSAL: Treat rules-load failures as uncomparable even when both reports match. Distinguish them from malformed documents evaluated under a successfully loaded page.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-scope.ts:60-67,124-129`
EVIDENCE: With a fenced example containing `## Review Log` in Context, `review-scope` selected the correct R-12 predecessor but included the real `## Review Log`, R-12 row and R-12 record heading in its diff. `withoutReviewLog` removed the fenced example's heading and body instead of the real log.
PROPOSAL: Use the same fence-aware section locator to find the Review Log for row selection and for diff exclusion.

CHECKS RUN

- `git status --short`, `git rev-parse HEAD refs/review/main`, and both requested `git diff` ranges: confirmed TARGET and base, inspected the second-round changes including the merge, and left the checkout clean. `git diff --check` passed for both ranges.
- `go test -count=1 ./cmd/vh-adlc ./internal/{doc,fresh,gate,next,report,rules,testrepo}`: `doc`, `gate`, `next`, `rules` and `testrepo` passed; `report` has no tests. The CLI suite failed on Linux-only `clean` and `env` behavior on macOS. `fresh` failed when an `xcrun_db` file remained in a scratch directory. The focused reruns, `go test -count=1 -v -run '^TestRefusedLines$' ./cmd/vh-adlc` and `go test -count=1 -v -run '^(TestResolveCommitNamesTheProblem|TestUnreadableReviewIDIsStale)$' ./internal/fresh`, passed.
- `go vet ./cmd/vh-adlc ./internal/{doc,fresh,gate,next,report,rules,testrepo}` and `golangci-lint config verify`: passed. `golangci-lint run --timeout=4m ./cmd/vh-adlc ./internal/{doc,fresh,gate,next,report,rules,testrepo}` exited 0 with zero issues; the sandbox denied writes to the linter cache.
- `bun test tests/vh-adlc/gate-rules tests/vh-adlc/loop/review-scope.test.ts`: 38 passed, 1 failed. The command-route integration test returned `pending` because the sandbox could not supply the required process boundary. No other Bun suites ran.
- `go build -o <scratch-binary> ./cmd/vh-adlc` at TARGET and from a scratch export of `v0.74.4`: both passed offline. Independent fixtures ran the built binary's `gate`, `lint`, `next` and `fresh`, plus `bun plugins/vh-adlc/scripts/loop/cli.ts review-scope`. The strict-pin lint fixture reported exactly one cut-off row under Sources and none for either quoted row.
- Full corpus comparison: the first driver attempt timed out on a child process. The rerun with `--offline` and a longer bounded child timeout completed all 468 pairs with zero differences. `bun tests/vh-adlc/gate-rules/compare.ts` exited 2 for paired missing-document errors but exited 0 for paired rules-load failures.
- Not checked: Linux-only behavior, command-route review execution across the required process boundary, and the unbuilt step-3 release, pin moves and documentation.

### R-4

CRITERION: AC-01 When the normative text differs from an accepted one, `gate` for `planned`, `in-progress` and `complete` fails, and `next` names the spec review, until a spec review with a higher number has read a text that differs from the accepted one. When only the acceptance is missing, the reason in `gate` and `next` names that review and the commit it read.
VERDICT: not met
EVIDENCE: At TARGET, the built binary refused all three gates for an ordinary unreviewed revision. After R-2 read the changed text, both `gate` and `next` named R-2 and its commit while acceptance was missing. The annotated tag object's own ID was correctly refused by `gate`, and `fresh` marked that review stale. But when two similar documents moved together, Git paired the changed feature with the other document's old path. `internal/gate/gate.go:248-256,290-319` used that other document's baseline and found no revision. Before a new acceptance, `next` asked for owner acceptance instead of a spec review; after another acceptance on R-1, all three gates passed in their respective fixtures and the otherwise shippable fixture answered `ship`. This is rare: it requires a batch move of similar documents, a wrong Git pairing whose old baseline matches the changed text, and a repeated acceptance to pass the gate. It is not D-02: Git found a path, but it was the wrong one.

CRITERION: AC-02 The findings of a first review, and of a review after a revision, can be applied and the result accepted without another review.
VERDICT: not met
EVIDENCE: At TARGET, `TestRevisionReviewed` passed both ordinary findings-and-acceptance flows, and the built binary passed when the document was renamed before R-2 read it. When R-2 read revised text B at the old path and the author renamed the document while applying its findings to produce C, `gate planned` failed on `revision_reviewed` alone after C was accepted. Git found the old name (`R070`), but `internal/gate/gate.go:339-344` looked for the reviewed text only at the current path. D-02 does not cover this case. Renaming during a findings edit is uncommon but plausible when the review prompts a title or location cleanup.

CRITERION: AC-03 `gate complete` fails while a task is unticked and passes once the task is ticked or removed.
VERDICT: met
EVIDENCE: At TARGET, `TestTasksDone` passed. In an otherwise shippable built-binary fixture, open T1 was the sole reason `gate complete` failed. Ticking or removing T1 made the gate pass.

CRITERION: AC-04 `gate complete` fails when no single criterion is both ticked with evidence and `met` in the latest implementation review, and passes with one such criterion while the others have a residual. For an `in-progress` feature that is otherwise ready to ship, `next` then answers `owner decision`.
VERDICT: met
EVIDENCE: At TARGET, `TestCriterionMet` passed, including when the tick and `met` verdict belonged to different criteria. On the built binary, an otherwise shippable feature with all residuals failed only `criterion_met` and answered `owner decision`. One ticked, evidenced and `met` criterion alongside a residual made `gate complete` pass and `next` answer `ship`, with R-12 listed above older R-2.

CRITERION: AC-05 A line that is not allowed in Acceptance Criteria, Tasks, Open Questions or Review Log makes every gate that lists `lines_known`, and `lint`, fail with a finding that gives its line number. For a `draft`, `planned` or `in-progress` document `next` answers `spec`, whatever else fails.
VERDICT: not met
EVIDENCE: At TARGET, `TestRefusedLines` passed and the built binary reported the previously missed Setext heading at its text line; `next` answered `spec`. But a Tasks line `[a] Finish the fixture` passed `lint` and `gate planned` without a finding, and `next` answered `implement`, when Context contained `[a]:` followed by a blank line. With no destination, that is not a link definition. `internal/doc/lines.go:27,39-43,62-68` nevertheless treats it as one and lets the malformed checkbox disappear. This combination is rare in a finished document, but a half-written reference beside a mistyped checkbox is plausible in a draft.

CRITERION: AC-06 Every allowed form passes `lines_known`: prose, indented lines, fenced examples, tables under a question, headings in Tasks and lines quoted in a stored review. A `### R-<n>` heading outside the Review Log hides no line from any gate.
VERDICT: not met
EVIDENCE: At TARGET, the allowed-form tests passed, including a defined `[x]` link in a Tasks heading. `TestReviewHeadingOutsideTheLog` still found the open task below `### R-999`. But the built binary rejected ` ### Phase 1` in Tasks at line 47 in both `lint` and `gate planned`, with `lines_known` the sole gate failure. One leading space still makes this a level-three Markdown heading; `internal/doc/lines.go:21,29,49-52` recognizes it as a heading to check but not as an allowed Tasks heading. A stray space in a pasted heading is plausible, although the repository template starts headings at the margin.

CRITERION: AC-07 The gates, `next`, `fresh` and the scope of a repeated spec review take the review with the highest number as the latest, whatever the order of the rows and whatever the pin.
VERDICT: not met
EVIDENCE: At TARGET, the shared fixtures passed for row order, extra heading space, the header excerpt without a separator, and the fenced Review Log heading. The fenced example stayed in the diff and the actual log was excluded. But on both pins `fresh` rejected a reviewed annotated tag object's ID, while `review-scope` peeled it and returned a scoped pass from the tagged commit. A duplicate R-12 also produced a scoped pass despite `lint` flagging it on both pins, and a Commit cell with an interior backtick was rejected by `fresh` but accepted by scoping. `plugins/vh-adlc/scripts/loop/review-scope.ts:64-77,138-149` checks too little before narrowing the review. Mistaking a tag object's ID for a commit or inserting an interior backtick is rare; duplicate review numbers are plausible when concurrent edits to a Review Log are combined.

CRITERION: AC-08 With a page that does not name the four conditions, the new binary gives every document in `docs/specs/` the same `gate`, `lint`, `next` and `fresh` result as the release before it, except where AC-07 picks another review.
VERDICT: met
EVIDENCE: At TARGET, local builds of v0.74.4 and TARGET at pin `6be2e0614b4d69c778986319dc45a211855e3800` produced identical full JSON reports and exit statuses for all 468 command pairs across 78 documents. The repository comparator also reported zero differences and zero uncomparable pairs. With both real binaries pointed at a cached rules page containing an unknown condition, it returned exit 2 and counted all six pairs as uncomparable, closing the previous finding.

CRITERION: AC-09 The plugin release that moves the pins works as installed: with its own lock and an empty cache, its binary answers with the new revision from the repository's pin and from the plugin's pin, and each document in `docs/specs/` fails exactly the new conditions that Background names for it.
VERDICT: not verified
EVIDENCE: At TARGET, the draft conventions patch applied to a scratch copy of the pinned page, its rules block matched the strict fixture, and the built binary loaded those rules. The step-3 plugin release and installed lock were not built, so I did not verify installation with an empty cache, either installed pin source, or the corpus under that release.

CRITERION: AC-10 The spec and tasks skills and the documentation pages describe the four rules for a repository whose pinned page has them, and tell an operator to update the plugin before moving the pin and to move the pin back before the plugin.
VERDICT: not verified
EVIDENCE: At TARGET, step 3 had not delivered the skill and documentation changes. The drafted conventions page alone does not establish what both skills and the operator documentation will say.

CRITERION: AC-11 The release notes name each breaking change of this feature. The compatibility page and the text of the pull request that moves the pins name each change with its operator action.
VERDICT: not verified
EVIDENCE: At TARGET, the step-3 release notes, compatibility-page update and pin-moving pull request text were not available to compare with the Breaking changes table.

CHECKS RUN

- `git rev-parse HEAD refs/review/main`, `git status --porcelain=v1`, and `git diff --check 56406d167c9a7fd45f4e2cdc231c86c52838837a HEAD`: exact target and base confirmed, no checkout changes, no whitespace errors. Read both the base diff and `git diff 0c0881c3 HEAD`.
- `go test -count=1 -timeout=250s ./cmd/vh-adlc ./internal/{doc,fresh,gate,next,report,rules,testrepo}`: `doc`, `gate`, `next`, `rules` and `testrepo` passed; `report` had no tests. The CLI suite failed Linux-only `clean`/`env` tests on macOS, and `fresh` failed `TestMergeLeavesNoTrace/read-only_objects` because macOS left `xcrun_db` in scratch. Both failures reproduced with the same tests on v0.74.4. The focused feature tests in `cmd/vh-adlc`, `doc`, `fresh`, `gate` and `next` all passed.
- `go vet ./...`, `golangci-lint config verify`, `golangci-lint run`, and `go build -o <scratch-binary> ./cmd/vh-adlc` at TARGET and from the v0.74.4 archive: passed; lint reported zero issues.
- `bun test tests/vh-adlc/gate-rules tests/vh-adlc/loop/review-scope.test.ts`: 59 passed, one failed. The command-route handoff test returned `pending` because the sandbox could not supply the required process boundary. I could not verify the reviewer prompt end to end; the direct `review-scope` fixtures ran.
- `bun tests/vh-adlc/gate-rules/compare.ts --old <v0.74.4-binary> --new <target-binary> --old-pin <pinned-revision> --new-pin <pinned-revision>` and `python3 review-exact-corpus.py` from the supplied scratch directory: 468 pairs, zero differences.
- `python3 review-fixtures.py` and `python3 review-completion.py` from the supplied scratch directory: exercised the drafted rules with the built binary, reproduced the failures above, and verified the task, residual, and unloaded-rules outcomes. The step-3 install and release checks were unavailable.

## Sources

- [Loop gate correctness review](https://github.com/michielvha/vh-adlc/blob/main/docs/internal/analysis/loop-gate-correctness.md): findings F-01, F-02, F-04, F-14 and F-15, which these rules answer.
- [Feature documents at the current pin](https://github.com/vhco-pro/docs/blob/6be2e0614b4d69c778986319dc45a211855e3800/conventions/feature-documents.md): the gates, `next` rules and conditions this feature extends.
