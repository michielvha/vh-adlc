---
status: draft
status_description: "Being written; the owner chose the four rules on 2026-12-23 and has not accepted this text."
issue: https://github.com/michielvha/vh-adlc/issues/438
goal: "A gate no longer passes on a changed spec nobody reviewed, an open task, a feature that delivered nothing, or a line it could not read."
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
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/fixtures.test.ts
  - tests/vh-adlc/fixtures/build.ts
---

# Plan: Strict gate rules

Four rules close cases where a gate passes although the feature document does not support it. A repository gets
them when it moves its conventions pin, never from a binary update alone.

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

One more fix comes along: the newest review is the one with the highest number, wherever its row stands. Until now
it was the last row.

The rules are named in the shared conventions page, and a repository reads that page at the revision it pins. So the
new binary changes nothing for a repository until that repository moves its pin, except for the newest-review fix.
Moving the pin back undoes the rules. The order is fixed: first the binary, then the conventions page, then the
pins. A binary that is too old refuses the new page completely and says which rule it does not know.

Six of the 77 documents here would fail a new rule: five finished features and `owner-ask-links`, which is still being
built. Nothing happens to a finished feature unless someone runs its gate again. `owner-ask-links` needs one spec
review of the text you already accepted.

Some mistakes stay unseen, above all a criterion or question written as a plain paragraph. Limits lists them.

Nothing is built yet. The counts below were made with a script that uses the binary's own parser; everything in the
Test Plan is still to do. Accepting this text allows building it on a feature branch. Merging, releasing, the change
to the shared conventions page and each pin move need your approval separately.

### Background

Harm: a gate that passes wrongly lets a feature move on, and nobody is told. It does not heal by itself.

- A changed spec: `clean-sibling-leftovers` was accepted at `6d65f6d8`. Its Scope, Design, AC-06 and Test Plan then changed, and it
  was accepted again at `8a55cef8` on the same review, R-1, which had read neither text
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
| `revision_reviewed` | `clean-sibling-leftovers` (complete), `owner-ask-links` (in-progress) | `blog-visual-reading`, `personal-development-loop.spec` (complete), `unattended-workstream-dispatch` (in-progress) |
| `tasks_done` | `personal-development-loop.spec`, `session-retrospective` (complete) | |
| `criterion_met` | none of the 51 complete features | |
| `lines_known` | `clean-sibling-leftovers`, `orchestration-session-hygiene`, `session-retrospective`, `shared-triage` (complete) | |

Four documents name accepted commits that were not in the first clone. Five of those eight commits are in pull
request heads on GitHub and were read. Three are gone everywhere that was checked: `a90306d1` in `remote-gui`, which
has two later acceptances and passes, and `61bf3e65` and `5ff53199`, both acceptances of
`unattended-workstream-dispatch`. That feature fails `accepted` already for that reason.

## Scope

In scope:

- Four conditions in the binary: `revision_reviewed`, `tasks_done`, `criterion_met` and `lines_known`.
- The latest review of a kind chosen by number.
- `lint` reporting refused lines when the pinned rules name `lines_known`.
- The matching change to `conventions/feature-documents.md` in vhco-pro/docs, prepared as a draft.
- Moving the pins of vh-adlc and of its plugin to the page with the rules, after the binary is released and locked.
- The skills and documentation pages that describe the gates.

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

### `revision_reviewed`

Take the last acceptance whose normative baseline differs from the document's current one, in the order of review
number and then row. If there is none, the condition holds: this is a first acceptance, or the text never changed.
Otherwise the latest spec review must have a higher number than the review that acceptance names, and the text it read
must differ from the text accepted then.

- A first review's findings can be applied and accepted without another review, as now.
- After a revision, one newer review that read the change is enough. Its findings can be applied and accepted too.
- An acceptance whose commit no longer exists counts as another text. A review whose commit no longer exists counts
  as having read the change, because its number is the only evidence left; `accepted` tolerates that commit as well.
- A review of uncommitted work, or one whose Commit cell is not a commit ID, does not count.
- The condition reads the document's own text, not the acceptance row. So after a revision `next` names the spec
  review first and the owner's acceptance after it.

It is a condition of its own, not a part of `accepted`, so that a repository gets it with the pin and the message can say
what is missing.

### `tasks_done` and `criterion_met`

`tasks_done` holds when no task is unticked. A task that is no longer needed is removed by re-planning, which the tasks
skill already allows for unticked tasks.

`criterion_met` holds when at least one criterion is ticked with evidence and has the verdict `met` in the latest
implementation review. Both are in the `complete` gate only. An open task already makes `next` answer `implement`.
Without a met criterion `next` answers `owner decision`, because every criterion then has a residual and only the
owner can say whether the feature should be abandoned.

### `lines_known`

The condition checks four sections, by the names the standard requires: Acceptance Criteria, Tasks, Open Questions and
Review Log. The binary already knows Open Questions by name. The patterns come from the rules block, which needs no
new key.

A line is checked when it is outside a fenced block and outside a stored review, and it is one of these:

- a list item, a heading, a table row or a quotation that starts a line, with at most one space before it;
- a line that starts with a checkbox at any indentation, with or without a list marker. A checkbox is a pair of brackets
  with at most one character inside. A link is not one.

| Section | A checked line must be |
| --- | --- |
| Acceptance Criteria | A `criterion_line` |
| Tasks | A `task_line`, or a heading of level three or lower without a checkbox |
| Open Questions | An `open_question` heading. Below one, list items without a checkbox, table rows and quotations are allowed too |
| Review Log | A row of the one table, or a `### R-<n>` heading |

Three things are refused besides:

- In Open Questions, a first line that neither starts with `None` nor is an `open_question` heading. An empty section is
  refused at its heading.
- In the Review Log table, a row whose review ID, kind, commit or isolation does not match the rules block, and a second
  row for one review, acceptances aside.
- A second `### R-<n>` subsection for one review, and one for a review without a row.

Each refused line gives one finding with the code `lines_known`, its line number, the line and the allowed forms. `gate`
lists the condition once in `failing`. `lint` reports the same findings with the result `fail` (exit 1), and only when
the pinned rules name the condition. #437's `lint` check for a cut-off row stays for older pins; with the condition
present it is left to `lines_known`, so one row gives one message.

`next` names `spec` for a refused line, before any other rule, because every other condition reads what is left.

A note in Tasks that starts with a bullet is refused, for example `- R-4 fixes`. Written as a paragraph or indented
under a task it is allowed. No document here has one; one in another repository does.

### The conventions page

The draft pull request [vhco-pro/docs#153](https://github.com/vhco-pro/docs/pull/153) changes `conventions/feature-documents.md` only:

- the four names in the `planned`, `in-progress` and `complete` gates, and three `next` rules;
- a section Allowed lines, with the table above in short;
- the rule for tasks, residuals, the latest review and a changed text, each in the section it belongs to;
- four rows in the Conditions table, and a sentence that a binary refuses a block with a condition it does not know.

`schema` stays 1. A binary that does not know a condition refuses the page either way, and an unknown condition gives the
clearer message.

### Order of delivery

1. The binary part merges to main while this feature is in-progress. The release and the lock pull request follow as for
   every binary change. No pinned page names the conditions, so no gate changes except through the latest review.
2. The conventions page merges in vhco-pro/docs, after the lock is on main. Nobody pins that revision yet.
3. The pins move in one plugin release: `AGENTS.md` and `plugins/vh-adlc/knowledge.md`, with the skills and pages that
   describe the gates. The lock in that release already knows the conditions.
4. Another repository moves its own pin when it wants the rules, after it has the plugin release of step 3.

A repository that pins the new page with an older plugin gets `malformed` for every command, with the unknown condition
named. Nothing passes wrongly. The remedy is to update the plugin, or to move the pin back. The configuration guide says
to update the plugin first.

A step that fails leaves a working state: after 1 nothing uses the conditions, after 2 nothing pins the page, and a
revert of 3 brings back the old gates with the new binary. Each command reads one document and Git objects and writes
nothing, so concurrent runs and retries are safe.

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

vh-adlc is on 0.x, so these are allowed and recorded. The release notes are built from commit subjects, so each entry
is the subject of its commit, with the operator action in the commit body and in the pull request.

| Change | Operator action |
| --- | --- |
| The latest review is the one with the highest number | None, unless review rows stand out of order; then run the gate again |
| With the new pin, four more conditions apply | Update the plugin, then move the pin, then run `vh-adlc lint` and `vh-adlc next` on each feature in work |

### Limits

These stay unseen or undecided:

- A criterion, task or question written as a plain paragraph, such as `AC-03: ...` without a list marker.
- `None, except which database?` in Open Questions, because the text starts with `None`.
- A criterion indented under another one as a plain bullet without a checkbox.
- A stored review that quotes the `### R-<n>` heading of another review whose records are not stored. A finding below
  that line can still be lost.
- A line inside a fenced block, and the effect of uneven fences.
- Whether a review that is newer and read the change also judged it well.

## Acceptance Criteria

- [ ] AC-01: When the normative text differs from an accepted one, `gate` for `planned`, `in-progress` and `complete` fails until a spec review with a higher number has read a changed text, and `next` names the spec review.
- [ ] AC-02: The findings of a first review, and of a review after a revision, can be applied and the result accepted without another review.
- [ ] AC-03: `gate complete` fails while a task is unticked and passes once the task is ticked or removed.
- [ ] AC-04: `gate complete` fails when no criterion is both ticked with evidence and `met` in the latest implementation review, and passes with one such criterion while the others have a residual.
- [ ] AC-05: A line that is not allowed in Acceptance Criteria, Tasks, Open Questions or Review Log makes every gate that lists `lines_known`, and `lint`, fail with a finding that gives its line number, and `next` answers `spec`.
- [ ] AC-06: Every allowed form passes `lines_known`: prose, indented lines, fenced examples, tables under a question, headings in Tasks and lines quoted in a stored review.
- [ ] AC-07: The latest review of a kind is the one with the highest number, whatever the order of the rows and whatever the pin.
- [ ] AC-08: With a page that does not name the four conditions, the new binary gives every document in `docs/specs/` the same `gate`, `lint`, `next` and `fresh` result as the release before it, except where AC-07 picks another review.
- [ ] AC-09: The plugin release that moves the pins has a lock whose binary knows the four conditions, and with those pins exactly the documents named in Background fail a new condition.
- [ ] AC-10: The spec and tasks skills and the documentation pages describe the four rules for a repository whose pinned page has them, and tell an operator to update the plugin before moving the pin.
- [ ] AC-11: The release notes of the binary and the text of the pull request that moves the pins name each breaking change of this feature and its operator action.

## Test Plan

The Go tests use a second fixture page: the current fixture with the new gates, `next` rules and Conditions. Each new
test is watched failing first.

| Criterion | Proof |
| --- | --- |
| AC-01 | `TestRevisionReviewed` in `internal/gate/gate_test.go`: a second acceptance of a changed text on the same review, a newer review that read only the old text, an accepted commit that is gone, a newer review of uncommitted work and one with `HEAD` as its commit each fail that condition for all three targets. `internal/next/next_test.go`: `next` answers `spec review`, and `owner acceptance` after the review. |
| AC-02 | The same test: a first acceptance after applied findings, and an acceptance after applied findings of a newer review, pass. A document that returned to an earlier accepted text needs a newer review. |
| AC-03 | `TestTasksDone` in `internal/gate/gate_test.go`: one open task, the same task ticked, and the same task removed. |
| AC-04 | `TestCriterionMet` in `internal/gate/gate_test.go`: all criteria residualised; one ticked with evidence but `not verified`; one ticked with evidence and `met` beside a residual. |
| AC-05 | `TestLinesKnown` in `internal/doc/lines_test.go`: for each section a table of refused lines, each checked for its line number. It holds every wrong form in the analysis under F-01 and F-02, and those the reviews of the first attempt named. `cmd/vh-adlc/` runs the built binary on one refused line per section and expects one finding in `lint`, `gate` and `next`, with exit 1, 1 and 0. |
| AC-06 | `TestLinesKnown`, the allowed half: every form the criterion names, and every document in `docs/specs/` that Background does not list for this rule. |
| AC-07 | `TestLatestReviewHasTheHighestNumber` in `internal/doc/doc_test.go`: newest first, newest last, and a number beyond 64 bits, with both fixture pages. |
| AC-08 | The comparison script from the evidence of #452, run with the binary of the release before the change and the new one, both with the current pin. Any difference other than one caused by AC-07 fails. |
| AC-09 | The same script on the commit that moves the pins, with the locked binary. The list of documents that fail a new condition must equal the table in Background, updated for documents added since. `tests/vh-adlc/fixtures.test.ts` runs the locked binary with the plugin's pin. |
| AC-10 | `tests/vh-adlc/direct-operation-compatibility.test.ts` requires the rule texts in both skills. A person reads the four documentation pages against the Conditions table and records what was compared. |
| AC-11 | A person reads the published release notes and the pull request text against the table in Breaking changes and records the links. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None. The owner chose the four rules on 2026-12-23. The remaining choices follow from that decision or from recorded
rules, and Design gives the reason for each.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Loop gate correctness review](https://github.com/michielvha/vh-adlc/blob/main/docs/internal/analysis/loop-gate-correctness.md): findings F-01, F-02, F-04, F-14 and F-15, which these rules answer.
- [Feature documents at the current pin](https://github.com/vhco-pro/docs/blob/6be2e0614b4d69c778986319dc45a211855e3800/conventions/feature-documents.md): the gates, `next` rules and conditions this feature extends.
