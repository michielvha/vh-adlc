---
title: Loop gate correctness review
type: analysis
issue: null
---

# Analysis: can the loop tooling give a gate the wrong verdict?

Measured on 2026-12-22 against `5c391c10` (origin/main), with Go 1.27.5, Bun, the locked binary 0.70.0 and
conventions `vhco-pro/docs@bde4301e`. The question: can the loop CLI (`plugins/vh-adlc/scripts/loop/`) or the
Go binary (`cmd/vh-adlc`, `internal/`) let a gate pass that should fail, or block one that should pass?

This is a read-only review. Nothing in the code was changed. Every finding below was reproduced in this run
with a scratch test against the named commit, unless it says "by reading". The scratch tests were removed;
each finding carries a sketch that can be pasted into the named test file.

Two things in the brief did not match the repository:

- [#405](https://github.com/michielvha/vh-adlc/pull/405), the guard for a Codex reviewer that read nothing,
  is open, not merged. `main` has no such guard. F-09 reviews the guard at the PR head `6c8b10e9`.
- [Merge-aware freshness](../../specs/merge-aware-freshness.md) is `in-progress` on a branch that is not on
  `origin`. Only today's comparison in `internal/fresh/fresh.go` could be reviewed.

## Summary

| Severity | Count | Findings |
| --- | --- | --- |
| High | 4 | F-01 to F-04 |
| Medium | 7 | F-05 to F-11 |
| Low | 6 | F-12 to F-17 |
| Security | 3 | reported privately |

Three patterns explain most of the false passes:

1. **A line that misses a pattern is ignored, never reported.** A criterion, task, open question or review
   row that is spelled slightly wrong drops out of every condition, and the gate then passes on what is left.
2. **`gate` does not apply what `lint` knows.** `gate` stops only on shape findings
   (`internal/gate/gate.go:286`). A Review Log row that `lint` calls malformed is still evaluated, or
   silently skipped.
3. **The gates that run are not the gates the tests exercise.** The rules block at the pinned revision has no
   `spec_review_fresh` in any gate. The fixture block the Go tests use still has it.

## Findings

Each failing-test sketch uses the helpers of the file it names. The Go sketches use `planned`, `complete`,
`expect`, `rec`, `ac1` and `ac2` from `internal/gate/gate_test.go`.

### F-01 (high): an open question, criterion or task that misses its pattern passes every gate

- Where: `internal/doc/doc.go:290-320` (`parseCriteria`), `:322-347` (`parseTasks`), `:351-361`
  (`parseOpenQuestions`); the patterns are `criterion_line`, `task_line` and `open_question` in the rules
  block.
- How it fails: the parser keeps lines that match and drops the rest without a finding. Observed:

  | Line in the document | Result |
  | --- | --- |
  | `### Q1 - Which database?`, `### Q1. Which?`, `#### Q1: Which?`, `**Q1:** Which?`, `### Question 1: Which?` under Open Questions | `gate planned`: pass |
  | `- [ ] AC-3: ...`, `- [ ] AC-03 ...`, `* [ ] AC-03: ...`, `- [ ] **AC-03**: ...`, `- [] AC-03: ...`, an indented `- [ ] AC-03: ...` | 2 criteria parsed instead of 3, `gate planned`: pass with no Test Plan row for it |
  | `- [ ] T3: ...`, `- [X] T3 ...`, `- [ ] T-3 ...` | not a task, so `tasks_open` is false while it is open |
  | Acceptance Criteria written as a numbered list | 0 criteria, `gate planned` and `gate in-progress`: pass |

- Who is hurt: every adopter. A feature becomes `planned` with an unanswered owner question, or reaches
  `complete` with a criterion nobody ticked, planned a proof for or reviewed. `lint` does not report these
  lines either: it checks that each criterion has a Test Plan row, not that each row names a criterion.
- Simplest fix: fail closed. `no_open_questions` holds only when the section's text is exactly `None.`. In
  Acceptance Criteria and Tasks, every list item (any marker, any indent) must match its pattern, or the
  document is malformed with the line named. `lint` reports a Test Plan ID that is not a criterion, and a
  document with no criterion.
- Test sketch (`internal/gate/gate_test.go`):

  ```go
  func TestUnrecognisedLinesFailClosed(t *testing.T) {
  	t.Run("open question with another separator", func(t *testing.T) {
  		f := planned(t)
  		f.Edit("## Open Questions\n\nNone.\n", "## Open Questions\n\n### Q1 - Which database?\n")
  		expect(t, f, "planned", "no_open_questions") // today: pass
  	})
  	t.Run("criterion with a one-digit ID", func(t *testing.T) {
  		text := strings.Replace(testrepo.File("docs/conforming.md"), "- [ ] AC-02: The second end state.\n",
  			"- [ ] AC-02: The second end state.\n- [ ] AC-3: A third end state.\n", 1)
  		d := doc.Parse(testrepo.FeaturePath, []byte(text), wrap(t, testrepo.Planned(t, text)).r)
  		if len(d.Shape) == 0 { // today: no shape finding, two criteria
  			t.Fatal("a list item in Acceptance Criteria that is no criterion must be a shape finding")
  		}
  	})
  }
  ```

### F-02 (high): the latest review is the last table row, so a newer review can be invisible

- Where: `internal/doc/doc.go:509-516` (`LatestReview`), `:519-526` (`LatestAcceptance`), `:443` (acceptance
  match) and `internal/gate/gate.go:183-186`.
- How it fails: "latest" is the last row in the table whose `Kind` cell is exactly `spec` or
  `implementation`. Two observed cases on the `complete` fixture, where R-2 is an all-met implementation
  review:
  - R-3, a later review with `VERDICT: not met` for AC-01, is added as the first row (newest first).
    `gate complete`: pass, on R-2.
  - R-3 is appended last with Kind `Implementation`. `gate complete`: pass, on R-2. The row is neither an
    implementation review nor anything else to the gate.

  The same holds for a spec review with a blocking finding under a convention that stores one.
- Who is hurt: every adopter. A re-check review that returns `not met` does not stop completion when its row
  is placed first or its kind is misspelled. `lint` reports the misspelled kind, but `gate` does not run that
  check, and nothing reports row order.
- Simplest fix: in `gate` and `next`, treat a Review Log row that fails `lintReviews`' row checks as
  malformed, and pick the latest review by the highest `R-<n>` number. Make descending or repeated review
  numbers a `lint` finding.
- Test sketch (`internal/gate/gate_test.go`):

  ```go
  func TestLatestReviewIsTheHighestNumber(t *testing.T) {
  	f := complete(t)
  	built := f.Git("rev-parse", "--short=7", "HEAD~1")
  	row := "| 2026-01-03 | R-3 | implementation | `" + built + "` | fable | procedural | Not met. |\n"
  	f.Edit("| --- | --- | --- | --- | --- | --- | --- |\n", "| --- | --- | --- | --- | --- | --- | --- |\n"+row)
  	f.Text += "\n### R-3\n\n" + rec("AC-01", ac1, "not met") + "\n" + rec("AC-02", ac2, "met") + "\n"
  	f.Write(testrepo.FeaturePath, f.Text)
  	f.Commit("record R-3")
  	expect(t, f, "complete", "impl_review_clean") // today: pass
  }
  ```

### F-03 (high): a `HEAD` or branch name in a Commit cell makes a review and an acceptance current for ever

- Where: `internal/fresh/fresh.go:169-184` and `internal/gate/gate.go:176`. The cell goes to
  `git cat-file -e`, `git merge-base --is-ancestor` and `git show <cell>:<doc>` as written. Only `lint`
  checks it against `review_commit` (`internal/doc/lint.go:103`).
- How it fails: with `HEAD` in the cell, the "reviewed" document is always the committed one, and the diff
  from the reviewed commit to `HEAD` is always empty. Observed:
  - `planned` fixture, both R-1 rows changed to `` `HEAD` ``, then AC-02's text changed and committed:
    `gate planned` passes under the fixture rules and under the pinned rules.
  - `complete` fixture, R-2's commit changed to `HEAD`, then `src/a.go` changed and committed:
    `gate complete` passes.

  A branch name such as `main` behaves the same way.
- Who is hurt: every adopter. One wrong cell switches off the baseline check, `impl_review_fresh` and
  `accepted` for the rest of the feature.
- Simplest fix: same as F-02's first part. In `fresh.state` and `gate.accepted`, a commit cell that does not
  match `review_commit` is stale with `commit-unreachable`, before any Git call.
- Test sketch (`internal/gate/gate_test.go`):

  ```go
  func TestSymbolicCommitCellIsNeverCurrent(t *testing.T) {
  	f := planned(t)
  	f.Text = strings.ReplaceAll(f.Text, "`"+f.X+"`", "`HEAD`")
  	f.Edit(ac2, "The second end state, now doubled in scope.")
  	f.Commit("revise")
  	expect(t, f, "planned", "spec_review_fresh", "accepted") // today: pass
  }
  ```

### F-04 (high): under the pinned rules, a normative revision can be accepted again without any review

- Where: `internal/gate/gate.go:161-181` (`accepted`), the rules block of `conventions/feature-documents.md`
  at `bde4301e`, and `internal/testrepo/testdata/docs/feature-documents.md:246-248`.
- How it fails: the pinned gates are `[no_open_questions, test_plan_complete, spec_review_clean, accepted,
  ...]`. `spec_review_fresh` is in none of them. `accepted` checks that the named review is clean and that
  the baseline at the acceptance row's own commit equals the current one. It does not relate the review to
  that commit. Observed on the `planned` fixture: AC-02's text is changed and committed as Y, and a second
  acceptance row `R-1 | spec | Y | n/a | n/a | accepted by owner` is appended. Under the pinned rules
  `gate planned` passes. R-1 never saw the new text. The convention says a normative revision after
  acceptance gets one advisory review of its diff before the owner accepts it again; nothing checks that.
- The tests do not show this, because the fixture block still lists `spec_review_fresh` in every gate and
  the same document fails there. The gates under test are not the gates in use: the fixture also differs in
  its `next` rules. The Conditions table says `accepted` reads the review's commit, while the code reads the
  acceptance row's commit.
- Who is hurt: every adopter on the current pin. The acceptance row is written by the agent, so the one
  mechanical link between "an independent reviewer read this text" and "this text is planned" is gone.
- Simplest fix: `accepted` also requires that the named review's commit is an ancestor of, or equal to, the
  accepted commit, and that the named review's row comes after the previous acceptance row when the baseline
  at that previous acceptance differs. Add a second fixture block copied from the pinned revision, run the
  gate tests against both, and fail a test when the fixture and the pinned `gates` or `next` lists differ.
- Test sketch (`internal/gate/gate_test.go`, with `pinned(t)` returning rules parsed from a copy of the
  pinned page):

  ```go
  func TestReacceptanceNeedsAReviewOfTheRevision(t *testing.T) {
  	f := planned(t)
  	f.r = pinned(t)
  	f.Edit(ac2, "The second end state, now doubled in scope.")
  	y := f.Commit("revise")[:7]
  	f.Row("R-1", "spec", y, "n/a", "n/a", "accepted by owner", "")
  	f.Commit("accept again")
  	expect(t, f, "planned", "accepted") // today: pass
  }
  ```

### F-05 (medium): text outside the first named section is not in the normative baseline

- Where: `internal/doc/baseline.go:24-25` with `internal/doc/doc.go:259-266` (`Section` returns the first
  match) and `:232-236` (a `# ` heading ends a section).
- How it fails: observed on the `planned` fixture, each followed by a commit:
  - a second `## Scope` section with new scope, placed before Open Questions: `gate planned` passes;
  - `# Addendum` and a replacement design, placed at the end of Design: `gate planned` passes.

  Neither changes the baseline bytes, so the acceptance and both reviews stay current.
- Who is hurt: every adopter, less often than F-01 to F-04, because it takes an unusual edit.
- Simplest fix: a repeated required or normative section name is a shape finding, and so is a level-one
  heading after the document's first.
- Test sketch (`internal/gate/gate_test.go`):

  ```go
  func TestRepeatedNormativeSectionIsMalformed(t *testing.T) {
  	text := strings.Replace(testrepo.File("docs/conforming.md"), "## Open Questions",
  		"## Scope\n\nIn scope: also the billing system.\n\n## Open Questions", 1)
  	d := doc.Parse(testrepo.FeaturePath, []byte(text), planned(t).r)
  	if len(d.Shape) == 0 { // today: none
  		t.Fatal("a second Scope section must be a shape finding")
  	}
  }
  ```

### F-06 (medium): a record line that starts with `#` cuts the stored review

- Where: `internal/doc/doc.go:466-468` (`parseSubsections` ends a subsection at any unfenced line that starts
  with `#`), used by `internal/review/review.go:30-39`, `Rules.SpecRecords` and `Rules.ImplRecords`.
- How it fails: observed with returned spec records where F-01 is a nit whose evidence quotes a line
  `# TODO remove this`, followed by F-02 with `SEVERITY: blocking`. Stored byte for byte, the subsection the
  binary reads ends before the `#` line. `spec_review_clean` holds and `gate planned` passes with a blocking
  finding in the document. `review check` reports `records-differ` for the correctly stored text, and no
  byte-for-byte storage can satisfy it. For an implementation review the cut records give
  `AC-NN has 0 records`, a block that cannot be repaired without editing the records.
- Who is hurt: any review whose evidence quotes a Markdown heading or a shell comment at the start of a line.
- Simplest fix: a `### R-<n>` subsection ends only at the next `### R-<n>`, a `## ` heading or the end of the
  document. Additionally, make the review route return `pending` for a reply with a line that starts with
  `#`, so the reviewer is asked again instead of the store failing.
- Test sketch (`internal/review/review_test.go`):

  ```go
  func TestRecordLineStartingWithHash(t *testing.T) {
  	r, err := rules.Parse([]byte(testrepo.Standard()))
  	if err != nil {
  		t.Fatal(err)
  	}
  	recs := "FINDING: F-01\nSEVERITY: nit\nEVIDENCE: the script reads\n# TODO remove this\n\nFINDING: F-02\nSEVERITY: blocking"
  	f := testrepo.Planned(t, testrepo.File("docs/conforming.md"))
  	f.Row("R-2", "spec", f.X, "fable", "procedural", "Review.", recs)
  	d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), r)
  	if _, _, result := Check(d, "R-2", []byte(recs)); result != report.Pass { // today: fail, records-differ
  		t.Fatalf("result = %s", result)
  	}
  	if r.SpecRecords(d.SubsectionFor("R-2").Lines).Clean() { // today: clean
  		t.Fatal("the blocking finding after the # line was not read")
  	}
  }
  ```

### F-07 (medium): `review check` compares the document with a file the storing agent wrote from it

- Where: `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:74-76` ("Save the stored text to a scratch file
  outside the repository and run `vh-adlc review check`"), `plugins/vh-adlc/references/review-protocol.md`
  (Records) and `internal/review/review.go:30-39`. By reading.
- How it fails: the `--returned` file is produced by the same agent, from the same text, after it stored the
  records. A record edited before storing is edited in both copies and the check passes. On a command route
  the reviewer's bytes exist only in the JSON that `cli.ts review` prints; no file or digest of them outlives
  that output.
- Who is hurt: the "stored as returned" guarantee. It currently proves that the agent can copy its own text,
  which still catches accidental reflow but not a changed verdict.
- Simplest fix: `cli.ts review` writes `records` to a file under the temp root and prints its path and
  SHA-256; the skill passes that file unchanged. Store the digest in the Review Log row's outcome or the
  commit body, so a later `review check` can be repeated. For a host route, say plainly in the protocol that
  the check is a copy check only.
- Test sketch (`tests/vh-adlc/loop/cli.test.ts`): run `review` with a fake reviewer, then

  ```ts
  expect(outcome.records_file).toBeString();
  expect(createHash("sha256").update(readFileSync(outcome.records_file)).digest("hex")).toBe(outcome.records_sha256);
  expect(readFileSync(outcome.records_file, "utf8")).toBe(outcome.records);
  ```

### F-08 (medium): a rung passes on uncommitted work and is stamped with `HEAD`

- Where: `plugins/vh-adlc/scripts/loop/rungs.ts:52-81` (`runRungs` records `git rev-parse HEAD` and never
  reads the status) and `:84-95` (`mayAdvance` compares that commit with the head).
- How it fails: observed in a scratch repository whose committed `state` file says `broken`, with an
  uncommitted edit to `fixed` and a rung `grep -q fixed state`. `runRungs` returns `passed` at `HEAD`, and
  `mayAdvance` returns `advance: true`. The commit that is pushed or delivered fails the same rung.
  `merge-eligibility` refuses a dirty tree (`merge.ts:94-95`); `rungs` does not, at either stage.
  `feature_tree_clean` only sees paths in `covers`.
- Who is hurt: adopters with declared rungs: a push, completion or delivery can be reported verified at a
  commit that was never tested.
- Simplest fix: at the completion stage and with `--merge`, report every rung `not run` with the reason
  "uncommitted changes" when `git status --porcelain --untracked-files=all` is not empty. At the task stage,
  add `dirty: true` to the report so the tick is tied to the commit that follows.
- Test sketch (`tests/vh-adlc/loop/rungs.test.ts`):

  ```ts
  test("a completion-stage rung does not pass on uncommitted work", async () => {
    const root = repo({ state: "broken\n" });           // committed
    writeFileSync(join(root, "state"), "fixed\n");      // not committed
    const results = await runRungs(root, [{ name: "unit", when: "always", stages: ["task", "completion"], command: "grep -q fixed state" }]);
    expect(results[0]!.state).toBe("not run");          // today: passed
  });
  ```

### F-09 (medium): the no-read guard of #405 accepts any command output, and `main` has no guard

- Where: `plugins/vh-adlc/scripts/loop/review-route.ts:325` and `:508` at the PR head `6c8b10e9`. On `main`,
  `codexSession` (`review-route.ts:317-346` at `5c391c10`) does not look at commands at all.
- How it fails: `read` becomes true for any completed `command_execution` item with a non-empty
  `aggregated_output`. Observed at `6c8b10e9` with a stream holding one command and then a `NO FINDINGS`
  message:
  - `cat /nope/feature-documents.md`, exit 1, output `No such file or directory`: `read: true`;
  - `pwd`, exit 0: `read: true`.

  The prompt makes reading `conventions/feature-documents.md` the reviewer's first action, so a reviewer
  whose only command failed on exactly that path still passes the guard. Routes without
  `model_attestation: codex-session`, a Copilot command route included, and host routes are not covered; the
  PR says so.
- Who is hurt: adopters on a Codex command route today (no guard on `main`), and after the merge whenever
  the reviewer's commands fail.
- Simplest fix: count a command only when its exit code is 0 and its command text names the document path or
  the cached standard, both of which the dispatch already holds. Report the number of counted commands in the
  outcome.
- Test sketch (`tests/vh-adlc/loop/review-route.test.ts`, after #405):

  ```ts
  test("a reviewer whose only command failed read nothing", () => {
    const stream = lines({ type: "thread.started", thread_id: THREAD },
      { type: "item.completed", item: { type: "command_execution", command: "cat /nope/feature-documents.md", exit_code: 1, aggregated_output: "cat: No such file or directory\n" } },
      { type: "item.completed", item: { type: "agent_message", text: "MODEL: unknown\nTARGET: abcdef1\n\nNO FINDINGS\n" } });
    expect(codexSession(stream, home).read).toBe(false); // at 6c8b10e9: true
  });
  ```

### F-10 (medium): the claim command can push a malformed document to the default branch

- Where: `plugins/vh-adlc/scripts/loop/cli.ts:159-165` (the frontmatter edit) and
  `plugins/vh-adlc/scripts/loop/claim.ts:55-60` (edit, commit, push; no `lint` or `gate` on the result).
- How it fails: the edit is three line-based regular expressions. Observed with the same expressions:
  - `status_description: >` followed by two indented lines becomes a quoted string followed by those two
    lines, which is not YAML. The claim commit is pushed, and every binary command then answers `malformed`.
  - `issue:` with no value on its line does not match `^(issue: .*)$`, so no `branch` is added. The pushed
    document is `in-progress` without the field that status requires.
  - an existing `branch: feat/old` is kept while the command creates `feat/new`, so
    `on_feature_branch_if_set` fails on the new branch.
  - `status: "planned"` is refused as "not a planned feature document": a block for a valid document.

  The command also never runs `gate in-progress`; only the skill text asks for it first.
- Who is hurt: adopters using `cli.ts claim`: a broken claim lands on the shared default branch, and the
  repair is a second direct commit there.
- Simplest fix: after the edit and before the commit, run the locked binary's `lint` on the document and
  refuse on `malformed`, restoring the file. Replace the three expressions with the YAML reader already used
  for settings. Take `--binary` and `--plugin-pin` like `review` does and run `gate in-progress` inside the
  command.
- Test sketch (`tests/vh-adlc/loop/claim.test.ts`): a planned document whose `status_description` is a folded
  scalar; expect `status: "refused"`, the file unchanged and no new commit on `origin/main`.

### F-11 (medium): a record that quotes a criterion or task line adds a phantom criterion or task

- Where: `internal/doc/doc.go:290-347`. Criteria and tasks are read from every unfenced line of the document,
  the stored review records included.
- How it fails: observed on the `complete` fixture. An evidence line of R-2 that quotes
  `- [ ] AC-02: The second end state.` at the start of a line gives a second, unticked AC-02:
  `gate complete` fails with `all_met` and `impl_review_clean: AC-02 has 0 records`. A quoted
  `- [ ] T9 ...` line gives a third task, and `next` answers `implement` for a task that does not exist.
  The records are stored byte for byte, so the document cannot be repaired without breaking that rule.
- Who is hurt: any feature whose reviewer quotes the document, which the evidence format invites.
- Simplest fix: read criteria only inside Acceptance Criteria and tasks only inside Tasks, as open questions
  are already read only inside their section (`doc.go:351-361`).
- Test sketch (`internal/gate/gate_test.go`):

  ```go
  func TestRecordsAreNotCriteria(t *testing.T) {
  	f := complete(t)
  	f.Edit("EVIDENCE: observed\n\nCRITERION: AC-02", "EVIDENCE: the document says\n- [ ] AC-02: The second end state.\n\nCRITERION: AC-02")
  	f.Commit("quote")
  	expect(t, f, "complete") // today: fail (all_met, impl_review_clean)
  }
  ```

### F-12 (low): a wrapped `CRITERION:` record blocks completion

- Where: `internal/rules/rules.go:344-367`. The line after `CRITERION:` must be the `VERDICT:` line.
- How it fails: observed. A record that keeps the document's wrapping (`CRITERION: AC-01 The first end
  state,` then an indented second line) gives `implementation review R-2 has incomplete records`. The
  convention says the record's text is folded "the same way" as the criterion's, which reads as allowing it.
- Simplest fix: fold `criterion_continuation` lines after a `CRITERION:` line into its text.
- Test sketch (`internal/gate/gate_test.go`): on `complete(t)`, replace `"CRITERION: AC-01 "+ac1` with the
  two-line form, commit, `expect(t, f, "complete")`.

### F-13 (low): the review route stores a reply of the wrong kind, or with only its first line in record form

- Where: `plugins/vh-adlc/scripts/loop/review-route.ts:256-260` (`isRecords` reads the first non-blank line
  only) and `:504-522` (the review kind is used only for the advisory check).
- How it fails: observed with `parseReply`. `FINDING: F-01` followed by "I could not open the document, so
  this is a guess." is `ready`. `NO FINDINGS` is `ready` for an implementation review, and criterion records
  are `ready` for a spec review. The gate later fails closed on each, but under the advisory convention the
  draft's one spec review, or one of two implementation reviews, is spent on a reply that was never a review.
- Simplest fix: in `runReviewRoute`, a spec review's records must open with `FINDING:` or be `NO FINDINGS`,
  an implementation review's with `CRITERION:`, and each `FINDING:` must be followed by one `SEVERITY:` line
  before the next.
- Test sketch (`tests/vh-adlc/loop/review-route.test.ts`): a fake reviewer that prints `NO FINDINGS` for
  `kind: "implementation"`; expect `status` to be `pending`.

### F-14 (low): `gate complete` passes while `next` still says `implement`

- Where: the rules block (`complete` has no task condition) and `internal/next/next.go`. Observed on the
  `complete` fixture, which has T1 and T2 unticked: `gate complete` passes, and `next` answers `implement`
  because `tasks_open` holds. `/vh-adlc-ship` runs the gate, so a feature can complete with open tasks.
- Simplest fix: in `vhco-pro/docs`, add `not tasks_open` to the `complete` gate, which needs negated
  conditions in `gates` (schema 2), or a new `tasks_done` condition in the binary.
- Test sketch (`internal/gate/gate_test.go`): `expect(t, complete(t), "complete", "tasks_done")`.

### F-15 (low): every criterion can be residualised and the feature still completes

- Where: `internal/gate/gate.go:150-154` and `:209`. Observed: both criteria unticked with `Residual: #1`, an
  implementation review returning `not met` and `untested`: `gate complete` passes. Residual lines are not in
  the baseline, so the acceptance stays valid. The convention says a residual needs the owner's decision;
  nothing records one, and `Evidence:` content is not read either.
- Simplest fix: require at least one criterion that is ticked with evidence and `met`, and require each
  residual to be named by an acceptance-style Review Log row (`residual accepted by owner`).
- Test sketch: the fixture above, `expect(t, f, "complete", "all_met")`.

### F-16 (low): a scoped spec re-review survives a new lens or changed repository instructions

- Where: `plugins/vh-adlc/scripts/loop/review-scope.ts:103-106`. Only `covers` paths and the three pin bridge
  files force a full pass. Observed: after a commit that adds a blocking lens to `.vh-adlc/loop.yaml`,
  declares a `project_procedure` and changes it, plus one word of the document, `reviewScope` returns
  `full: false`. Under the pinned advisory convention the reviewer reads the whole document anyway, so this
  matters only for an adopter on an older pin.
- Simplest fix: add `.vh-adlc/loop.yaml`, `project_procedure` and `instruction_files` to the paths that
  force a full pass.
- Test sketch (`tests/vh-adlc/loop/review-scope.test.ts`): the two commits above, `expect(scope.full).toBe(true)`.

### F-17 (low): `review check` treats CRLF and an empty file differently from the document

- Where: `internal/review/review.go:34`. The document is normalised from CRLF (`doc.go:132`), the returned
  file is not. Observed: `NO FINDINGS\r\n` against a stored `NO FINDINGS` is `records-differ`; an empty
  returned file equals an empty `### R-1` subsection and passes.
- Simplest fix: normalise CRLF in the returned bytes, and fail when either side has no non-blank line.
- Test sketch (`internal/review/review_test.go`): both cases with `Check`.

## Security findings

3 security findings reported privately.

## Hypotheses

Not reproduced, or reproduced only in part. Each needs the named check before it is a finding.

- **Fence parsing.** `markFences` (`doc.go:207-221`) toggles on every line that starts with three backticks
  or tildes, whatever the opening fence was. A four-backtick block that shows one three-backtick line, or a
  tilde line inside a backtick block, inverts the state for the rest of the document. That is usually loud
  (required sections go missing), but an inversion that begins and ends inside one section could hide a
  criterion or an open question. Check: a property test over nested fences.
- **Version-only freshness at any depth.** `blank` (`internal/fresh/declaration.go:186-237`) blanks the
  declared keys at every depth. For a declared lock file whose packages each carry a `version` key, a release
  bump together with dependency version changes would count as version-only. Check: a declared file with a
  nested `version` and a changed nested value.
- **Uncovered changes.** A commit after the implementation review that touches only paths outside `covers`
  leaves the review fresh; observed, `gate complete` passes. The binary spec accepts this
  (`docs/specs/vh-adlc-binary.spec.md`, AC-06). Whether `fresh` should report feature-branch paths that no
  `covers` entry matches is an owner decision.
- **Several models in a Codex session log.** `codexSession` leaves the review pending when the log names more
  than one model. If Codex records a second model for compaction or a helper, every review on that host
  would stay pending. Check: a real session log from a long review.
- **Stale-plugin detection in a worktree.** `installedFor` (`plugin-version.ts:31-37`) matches a
  project-scope install by path prefix against the realpath of the checkout. A worktree outside the project
  path, or a project path recorded through a symlink, falls back to the user-scope version, which can report
  `stale` for a current session or miss a stale one. Check: which install Claude Code loads in such a
  worktree. Non-Claude hosts report `stale: false` always, by design.
- **Delivery verdict after a fast-forward.** `deliveryVerdict` (`delivery.ts:64-68`) reads `merge^1..merge`.
  For a fast-forwarded feature whose last commit is documentation with a skip marker, that is one commit, and
  the verdict is `delivered` with "no publication path" although earlier commits changed code. `skipMarker`
  should keep the marker off such a push, so this needs a marker added by hand.
- **Remote not named `origin`.** `defaultBranch` (`fresh.go:115-119`) errors with a `set-head origin` hint
  when the repository has remotes but none is `origin`. A block with a misleading message, not a wrong pass.

## Fix list for Opus

In fix order. Each line: the finding, its proof, the change.

1. **F-02 and F-03, one change.** Proof: `TestLatestReviewIsTheHighestNumber`,
   `TestSymbolicCommitCellIsNeverCurrent`. `gate`, `next` and `fresh` treat a decisive Review Log row that
   fails the row checks of `lintReviews` as malformed; latest review is the highest `R-<n>`.
2. **F-01.** Proof: `TestUnrecognisedLinesFailClosed`. Fail closed on list items in Acceptance Criteria and
   Tasks and on any content but `None.` in Open Questions; `lint` reports Test Plan IDs with no criterion.
3. **F-04.** Proof: `TestReacceptanceNeedsAReviewOfTheRevision`. `accepted` ties the named review to the
   accepted commit; add a fixture copied from the pinned rules block and a test that the two blocks' `gates`
   and `next` agree or are both exercised.
4. **Security S-1 to S-3** from the private note, S-1 first.
5. **F-06 and F-11, one change.** Proof: `TestRecordLineStartingWithHash`, `TestRecordsAreNotCriteria`.
   Subsections end only at `### R-<n>` or `## `; criteria and tasks are read only in their sections.
6. **F-05.** Proof: `TestRepeatedNormativeSectionIsMalformed`. Repeated section names and a second level-one
   heading are shape findings.
7. **F-08.** Proof: the `rungs.test.ts` sketch. Completion-stage rungs do not run on a dirty tree.
8. **F-07.** Proof: the `cli.test.ts` sketch. The route writes the records file and its digest.
9. **F-09.** Proof: the `review-route.test.ts` sketch, on top of #405. Count only successful commands that
   name the document or the standard.
10. **F-10.** Proof: the `claim.test.ts` sketch. Lint and gate inside the claim command, YAML edit.
11. **F-12, F-13, F-17.** Small parser changes, one commit each, with the sketches given.
12. **F-14, F-15, F-16.** Need a convention or owner decision first; raise them as open questions.
