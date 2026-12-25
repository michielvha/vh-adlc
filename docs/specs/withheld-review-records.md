---
status: planned
status_description: "Accepted by the owner on 2026-12-25; tasks written. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "A review record that describes a defect still live in shipped code can be stored with its detail held back, so the document lands now, a reader sees that something is held, and the full record is restored later from a private copy that is proven to be the same bytes."
covers:
  - plugins/vh-adlc/scripts/loop/withhold.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/loop/withhold.test.ts
  - tests/vh-adlc/fixtures/build.ts
  - tests/vh-adlc/check.test.ts
  - docs/concepts/reviews-and-acceptance.md
---

# Plan: Withheld review records

A review record that spells out a defect in code that is already shipped can be stored in a held form: the
lines the gates read stay as the reviewer returned them, and the detail is replaced by a marker with a
digest. The full record is kept privately and restored when the owner says the defect may be disclosed.

## Context

### Owner summary

The loop stores every review record in the feature document exactly as the reviewer returned it, and the
document lands on the default branch. Sometimes a reviewer, while checking a spec or an implementation, finds
that code already in use has a security hole, and writes down how to trigger it. Pushing that record to a
public remote publishes the hole. Today the only safe move is to keep the whole stored review out of the
repository until the fix has shipped, which also keeps the document from landing, being accepted and being
planned. An adopter's operator reported three stored reviews held back that way on one day.

This feature lets the session store such a record in a held form, with one command in two modes. The first
mode takes the reviewer's returned records and the IDs to hold. It first saves the full file in a private
directory outside the repository, and refuses to go on when that fails. Then, for each named record, it
keeps the lines the gates read, the finding's ID, kind and severity or the criterion's text and verdict, and
replaces the rest with the word `withheld` and the SHA-256 of the record's exact bytes. The second mode
restores: it checks that the private file still matches every marker, and only then writes the full records
back into the document.

The gates decide on a held record as on the full one, because they read only the kept lines; the command
refuses any input where that would not be certain. What a held record still shows is its ID, kind and
severity, and for an implementation record the criterion's text and verdict. When that, or the fix that
lands beside it, would give the defect away, the session does not use the marker and holds the document as
today. The digest proves the restored text is the held text. It does not hide a record short enough to
guess.

The marker protects the committed document only. The reviewer's reply also exists in the session's
transcript, in the route's temporary files and with the model provider, and the procedure says to treat
those as private too. A later scoped re-review cannot check the fix of a held finding, and the report says
so. You decide when a record is restored: the session asks once the fix is released, and restores on your
word.

The shared conventions say records are stored verbatim, so this comes with one paragraph there and a pin
move. Nothing is built and the checks in the Test Plan are planned. One advisory review of record has run
(R-1, 10 should-fix and 1 nit) and is applied. Accepting this document authorises implementing it on a
feature branch; the conventions change, merging and releasing stay separate. There is no question for you.

### Background

Harm: a feature document cannot land while one of its review records describes a live defect, and every step
after the review waits: revision, acceptance, tasks. On a default branch that holds all documents the
unpushed commit also blocks the session's later commits to that document. It is rare, a few times in a busy
week, but each case lasts until a fix ships, which can be days, and the pressure is to land anyway.

The simplest alternative without machinery is today's: hold the document until the fix has shipped. It is
safe and it is what blocks the work. A second alternative is to tell reviewers to leave exploit detail out.
A reviewer cannot always tell what is live, the author needs the detail to fix the design, and reviews
already returned are not helped. A third is to store the full record in a private branch or repository,
which splits the document from its review and leaves the gate reading a file that is not there.

What a rule alone would leave unsolved: a session told to blank the detail by hand would retype parts of a
record, which is the kind of edit that has broken gates before, and `review check` would have nothing to
compare the result with. A later reader could not tell whether the restored text is the text that was held.
One command with two modes covers both; everything else here is a rule.

Measured at `740b8bba`:

- The Review Log holds "one `### R-<n>` subsection per pass holding the reviewer's returned records
  verbatim" (`conventions/feature-documents.md:224-225` at `vhco-pro/docs@6be2e061`), and "Keep stored review
  records verbatim" (`:95`).
- The procedures say the same: "Store what it returned after that line, byte for byte"
  (`plugins/vh-adlc/references/review-protocol.md:154`), "Never edit a returned record"
  (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:84`).
- `vh-adlc review check` compares the stored subsection's lines with the lines of the file it is given,
  reading CRLF as LF and ignoring blank lines at both ends (`internal/review/review.go:28-44`). It knows
  nothing about where that file came from.
- The gates read fewer lines than a record has. `SpecRecords` trims trailing spaces and tabs, then counts
  `FINDING:` lines and requires exactly one `SEVERITY:` line for each (`internal/rules/rules.go:285-329`).
  `ImplRecords` takes each `CRITERION:` line, its continuation lines and the `VERDICT:` line right after
  them (`internal/rules/rules.go:345-373`), and `impl_review_clean` compares that text and verdict
  (`internal/gate/gate.go:216-234`). A line that starts a heading cuts a subsection short
  (`internal/doc/doc.go`, `SubsectionFor` and its `Cut`). `WHERE`, `EVIDENCE` and `PROPOSAL` text is read by
  people only.
- The Review Log is outside the normative baseline (`normative_sections` in the rules block), so changing a
  stored record later makes no review stale.
- A command route saves the returned records to a file with mode 0400 (`savedRecords`,
  `plugins/vh-adlc/scripts/loop/cli.ts:134`). The same command prints the whole outcome, reply and records
  included, into the session (`plugins/vh-adlc/scripts/loop/cli.ts:257`), and the route keeps the reviewer's
  output in a temporary directory while it runs (`plugins/vh-adlc/scripts/loop/review-route.ts:533-543`).
- The plugin already keeps per-user files outside any checkout: `stateRoot` in
  `plugins/vh-adlc/scripts/retro/folder.ts` resolves the per-user state directory and refuses a destination
  inside a repository.
- A scoped re-review gets the document diff without the Review Log
  (`plugins/vh-adlc/references/review-protocol.md:49-53`), so it reads earlier findings from the document.
- Reported by an adopter's operator, not measurable from this repository: three stored reviews were kept out
  of that repository on 2026-12-25 because a record in each described a defect that was live.

Native feature check: no supported harness stores review records. A forge's private security advisory is the
native place for the detail of a vulnerability, and the procedure names it as a place to keep the full text;
it does not replace the marker, because the gate reads the document.

## Scope

In scope:

- `cli.ts withhold` in two modes: producing the held form after saving the private copy, and restoring.
- The rules in the review protocol and the spec and review skills: when a record may be held, what the
  marker still shows, where the full file is kept, what the owner is told, and when the record is restored.
- Two sentences for the reviewer about a held record in an earlier review.
- A companion change in `vhco-pro/docs`, prepared as a draft pull request: one paragraph in the Review log
  section. Both pins move to it after the owner merges it.
- The reviews and acceptance concept page, its diagram included, and both plugin manifests' version.

Out of scope, by name:

- Any change to the `vh-adlc` binary, the gates or the rules block.
- Records of maintenance, audit and docs-drift reviews, which have their own formats.
- Copies of the reviewer's reply outside the document: the session transcript, the route's temporary files,
  session logs and what the model provider retains. The procedure says to treat them as private; nothing
  here removes or protects them.
- What the author writes in the revision, the commit message, an issue or a report. The rule says to keep the
  detail out; nothing checks it.
- A shared or synchronised private store.
- Not handled: a scoped re-review checking the fix of a held finding. The reviewer cannot see the held text.
  The report to the owner says that the fix was not independently re-checked.
- Not handled: a record short enough to guess. The digest is not keyed, so a reader who guesses the full text
  can confirm it. The procedure sends such a case to holding the document.
- Not handled: a lost private file. The marker then stays, and the gates do not tell it from one that can
  still be restored.
- Not handled: a session that holds a record to hide it. The marker, the severity and the report to the
  owner make a held record visible; nothing prevents the misuse.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Record | In a returned records file, the bytes from the start of a line that opens a record to the end of its last line that is not blank, that line's terminator included. A line opens a record when it is exactly `FINDING: F-<two or more digits>` or starts with `CRITERION: AC-<two or more digits>` and a space |
| Kept lines | Of a finding record: its `FINDING:`, `KIND:` and `SEVERITY:` lines. Of a criterion record: its `CRITERION:` line, the indented continuation lines right after it, and the `VERDICT:` line that follows them |
| Held form | A record's kept lines, with their bytes and order unchanged, followed by its withheld lines |
| Record digest | The SHA-256, in lowercase hex, of the record's bytes exactly as they stand in the returned file |
| Convention switch | The sentence `A held record counts as stored verbatim.` in the resolved `conventions/feature-documents.md`; the skills use the held form only when it is present |

The withheld lines of a finding record are exactly:

```text
WHERE: withheld
EVIDENCE: withheld, sha256:<record digest>
PROPOSAL: withheld
```

and of a criterion record exactly `EVIDENCE: withheld, sha256:<record digest>`. They end the way the
record's first line ends, LF or CRLF.

### Input the command accepts

The command holds records only in a file it can read the way the gates do. It refuses the whole file, naming
the line, when any of these is true:

- a line that opens a record, a `SEVERITY:` line or a `VERDICT:` line has a space or tab at its end;
- a finding record has no `SEVERITY:` line, or more than one, or one whose value is not `blocking`,
  `should-fix` or `nit`;
- a criterion record's continuation lines are not followed at once by a `VERDICT:` line with one of the four
  verdicts;
- two records carry the same ID;
- any line starts with `#`;
- any line is `NO FINDINGS`, or the file holds no record.

A file the gates would read differently from this command is therefore never transformed. The session then
stores the records verbatim or holds the document, as today. A test compares the line forms above with the
`record_finding`, `record_criterion`, `record_severity` and `record_verdict` patterns of the pinned rules
block.

### The command

`plugins/vh-adlc/scripts/loop/withhold.ts` is new.

```text
bun scripts/loop/cli.ts withhold --repo <dir> --document <doc> --review R-<n> --returned <file> --ids <id>[,<id>...] [--private-dir <dir>]
bun scripts/loop/cli.ts withhold --repo <dir> --document <doc> --review R-<n> --restore <private file>
```

The first mode, in this order:

1. Checks the input as above and that every ID, `F-<nn>` or `AC-<nn>`, names one record and is given once.
2. Saves the private copy: the returned file's exact bytes as `records.txt`, with a `meta.json` naming the
   repository's remote URL, the document, the review and the time, in a new directory
   `vh-adlc/withheld/<repository directory name>-<first 16 hex of the file's SHA-256>/` under the per-user
   state root that `stateRoot` resolves, or under `--private-dir`. The directory is readable by the user
   only. The command refuses a destination inside any Git checkout and never overwrites: a directory that
   exists must already hold the same bytes. If the save fails, it stops and writes nothing else.
3. Writes the held file: the returned file with each named record replaced by its held form and every other
   byte copied unchanged, in a new directory under the temporary directory, mode 0400.
4. Prints `held_file`, `private_file`, and per ID the digest. It prints no record text.

The second mode reads the `### R-<n>` subsection of the document in the working tree and the private file.
It builds the held form of exactly the records the subsection marks as held, and compares the result with
the subsection the way `review check` compares, lines with CRLF read as LF and blank lines at both ends
ignored. Only when they are equal does it replace the subsection's lines with the private file's records, in
the same call and from the same bytes it compared, leaving every other byte of the document as it is. It
fails without writing, naming the record, when a marker's digest does not match the private file, when a
stored record that is not held differs, when the subsection holds no held record, and when the document
changed between its read and its write. It does not touch Git.

### The procedure

Everything here applies only under the convention switch; without it, records are stored verbatim as today.

`references/review-protocol.md` (Records) gains the rules:

- **When.** After the returned records are saved to a file and before they are stored, the session reads
  them for a record that tells a reader how to misuse behaviour that exists on the default branch or in a
  release today. Three cases fix the line. A record saying that an endpoint in the released product returns
  another tenant's data to a named request is held. A record saying that the draft's new endpoint would lack
  a permission check is stored verbatim: nothing live is described. A record that names a live weakness
  without a way to use it is the unclear case: the session holds it, writes its reason into `meta.json`, and
  says in its report that the call was unclear. Doubt about whether behaviour is live is resolved by holding.
  A record that only criticises the draft is never held.
- **What still shows.** The ID, the kind and the severity, and for a criterion record its text and verdict.
  When those lines, or the change that will land beside them, would give the defect away, or the record is
  short enough to guess, the marker is not used: the session keeps the stored review out of the repository
  as today and tells the owner why.
- **Store.** The session runs the first mode, stores the content of `held_file` under `### R-<n>`, and runs
  `vh-adlc review check` with `--returned <held_file>`. The Review Log row's outcome names the held records,
  such as `2 should-fix, F-03 withheld`. The marker is committed only after the command reported the private
  copy saved.
- **Keep.** On a host that will be reclaimed, the session moves the private copy to a place the owner or the
  project procedure names, such as a draft security advisory on the forge, before it ends; when there is no
  such place it does not use the marker. The path of the private copy never goes into Git, an issue or a
  shared report.
- **Other copies.** The reviewer's reply is also in the session's transcript, in the route's output and
  session logs, and with the model provider. The session keeps the detail out of handoffs, later prompts,
  retrospectives and any report that is shared, and says nothing about what a provider retains.
- **Tell.** In session, the report to the owner lists each held record with its ID and severity, says that it
  concerns live behaviour, gives the host and path of the private copy, and names who follows up on the
  restore: the orchestrator's ledger entry where there is one, otherwise the owner. It also says that no
  later review will re-check the fix of that finding.
- **Act.** The author applies or answers the finding from the full text. The revision, the commit message
  and any issue describe the change and not the defect.
- **Restore.** The owner decides when the defect may be disclosed; a released fix is the usual moment, and
  the session asks then. On the owner's word, the session that holds the private copy, or one the owner gives
  it to, runs the restore mode, runs `vh-adlc review check` with the private file, adds `restored <date>` to
  the row's outcome, and commits the document alone as a new commit. No earlier commit is changed.
- **Never.** A `SEVERITY:` or `VERDICT:` line is never held, a record is never held to shorten a document,
  and a held record is never removed.

The spec and review skills point at these rules where they say "byte for byte" and "Never edit a returned
record": the held form the command produces is the one exception.

`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` gains two sentences for both review kinds. A record of an
earlier review whose lines read `withheld` is complete: do not report it as malformed, do not guess what it
held, and in a scoped re-review do not check its fix. Report every defect you find yourself as usual, also
when it may be the one that was held.

### The conventions change

`conventions/feature-documents.md` in `vhco-pro/docs`, Review log, after the sentence that records are held
verbatim, gains:

> A record that tells a reader how to misuse behaviour that exists on the default branch or in a release may
> be stored in held form until the owner allows its disclosure. Its `FINDING`, `KIND` and `SEVERITY` lines,
> or its `CRITERION` and `VERDICT` lines, stay as returned, and the rest is replaced by `withheld` lines that
> carry the SHA-256 of the full record. The full returned records are kept privately. A scoped re-review does
> not check the fix of a held finding. A held record counts as stored verbatim.

The rules block does not change.

### What stays equal and what does not

For input the command accepts, a held record has the same `FINDING:` and `SEVERITY:` lines, or the same
`CRITERION:`, continuation and `VERDICT:` lines, as the full one, and the withheld lines match none of the
patterns the gates count. So `spec_review_clean`, `accepted`, `impl_review_clean` and the checks built on
them give the same answer for the held and the full form. That is a statement about gate decisions only.
The substantive check a scoped re-review makes of an earlier fix does not happen for a held finding.

### Failure paths

The first mode saves the private copy before it writes the held file, so a killed run leaves a private copy
and at most a partial held file in its own temporary directory, and nothing in the repository. The restore
mode writes the document once, after comparing, and refuses when the document changed underneath it. Two
sessions never store the same review.

### Compatibility

Nothing breaks for an existing user. On a pin without the convention switch the skills store records
verbatim as today. An older plugin that reads a document with a held record sees a complete record whose
text says `withheld`.

## Acceptance Criteria

- [ ] AC-01: The first mode writes a records file in which each named record is in held form, its kept lines
      unchanged byte for byte, with the digest of the record's exact bytes; every byte outside the named
      records equals the returned file; and the returned file is unchanged.
- [ ] AC-02: The first mode saves the private copy before it writes anything else, never overwrites a
      different file, refuses a destination inside a Git checkout, and writes no held file when the save
      fails.
- [ ] AC-03: The first mode refuses, and writes neither file, for every input Design lists as refused, for an
      ID the file does not hold and for an ID given twice.
- [ ] AC-04: For a spec review and for an implementation review, the binary gives a document that stores the
      held file the same gate result, with the same reason when it fails, as the same document storing the
      full records, and `vh-adlc review check` passes on each against its own file.
- [ ] AC-05: The restore mode replaces the held subsection with the private file's records, leaving the rest
      of the document unchanged, only when every marker's digest matches that file; it writes nothing when
      one byte of a held record differs in the private file, when a record that is not held differs, when
      nothing is held, and when the document changed during the call.
- [ ] AC-06: After a restore, `vh-adlc review check` passes against the private file, and both reviews of a
      fixture that were fresh before the restore are fresh after it.
- [ ] AC-07: The review protocol, the spec and review skills and the reviewer's instructions state the rules
      Design gives, conditional on the convention switch, and the reviews and acceptance concept page
      describes held records in its prose and its diagram.
- [ ] AC-08: The conventions page at the one revision both pins name holds the paragraph Design gives.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Cases in `tests/vh-adlc/loop/withhold.test.ts` on a returned file with three finding records, the second with a multi-line `EVIDENCE` and a blank line inside it, and on one with three criterion records, the first with a continuation line; each file in four variants: LF, CRLF, no final line terminator, and two blank lines between records. After `--ids F-02` and `--ids AC-01`, expect the bytes before and after the named record equal to the returned file's, the named record equal to its kept lines plus the withheld lines Design gives, the digest equal to a value written into the test for each variant, and the returned file's own digest unchanged |
| AC-02 | Cases in the same file: after a run, `records.txt` under the state root equals the returned file byte for byte and its directory is not readable by group or others; a second run with the same file succeeds and leaves one copy; with a different file already at the computed path, a run fails and no held file exists; `--private-dir` inside the test repository is refused; with the state root made unwritable, the run fails and no held file exists |
| AC-03 | Cases in the same file, each expecting exit 2, a reason that names the line or ID, no held file and no private copy: a `FINDING:` line with a trailing space; a `SEVERITY:` line with a trailing tab; a finding with two `SEVERITY:` lines; a finding with none; a criterion record whose `VERDICT:` line is missing; one with a line between its continuation and its verdict; two records with one ID; a line that starts with `#`; a `NO FINDINGS` line after a record; an empty file; `--ids F-09`; `--ids F-02,F-02`. One more case reads the rules block of the pinned conventions page and expects its four record patterns to accept and refuse the same sample lines as the command |
| AC-04 | Cases in the same file that build two copies of a feature document in a temporary repository with the helpers of `tests/vh-adlc/fixtures/build.ts`, one storing the full records and one the held file, and run the locked binary on both. These call the binary directly and involve no review dispatch. A held `should-fix` finding: `gate planned` passes for both. A held `blocking` finding: both fail with the same `spec_review_clean` reason. A held `met` criterion on an otherwise complete fixture: `gate complete` passes for both. A held `not met` criterion: both fail with the same `impl_review_clean` reason. In every case `review check` passes for each copy against its own file |
| AC-05 | Cases in the same file: restore on the held document with its private file, expecting the subsection equal to the full records and every byte outside it unchanged, including an unrelated edit made to another section after the review was stored; then failures that leave the document's bytes unchanged: one byte of the held record's `EVIDENCE` changed in the private file, naming that record; a stored record that is not held edited in the document; a document that stores the full records; and a test seam that changes the document between the command's read and its write |
| AC-06 | A case in the same file on a fixture whose spec and implementation reviews `vh-adlc fresh` reports as not stale: store the held file and commit, expect both still not stale; restore and commit, expect `review check` passing against the private file and both still not stale, with the reviewed and accepted commit IDs in the Review Log unchanged |
| AC-07 | A written check, performed by the implementation reviewer and recorded in its evidence: read the Records section of the protocol, the two skills, the reviewer's instructions and the concept page at the reviewed commit against the nine rules and the reviewer sentences in Design, one by one. It fails when a rule is missing, when the held form is not conditional on the switch sentence, when a file still says without exception that records are stored verbatim, or when the concept page's diagram still shows only verbatim storage |
| AC-08 | The pinned-page reader in `tests/vh-adlc/check.test.ts` (`docsPage`), in a case that reads the pin in `plugins/vh-adlc/knowledge.md` and the pin in `AGENTS.md`, expects the same revision, and expects the page at that revision to hold the switch sentence and the paragraph. It fails on two different pins and on a page without the sentence |

## Tasks

T1 to T14 need neither the conventions change nor the pin move. T15 writes the conventions paragraph and T16
moves the pins after the owner merged it. The conventions paragraph goes into one pull request in
`vhco-pro/docs` together with the paragraphs other loop features need, such as run records for
implementation reviews; do not open a pull request for this feature alone.

- [ ] T1 `tests/vh-adlc/loop/withhold.test.ts` - failing cases for reading a returned records file: every refused input Design lists, and the comparison of the four line forms with the patterns of the pinned rules block; they fail because the module does not exist (AC-03)
- [ ] T2 `plugins/vh-adlc/scripts/loop/withhold.ts` - reading a records file into records with the strict input rules, each refusal naming its line; T1 passes (AC-03)
- [ ] T3 `tests/vh-adlc/loop/withhold.test.ts` - failing cases for the held form and the record digest of a finding record and a criterion record in the four variants, LF, CRLF, no final line terminator and two blank lines between records, with the expected digests written into the test (AC-01)
- [ ] T4 `plugins/vh-adlc/scripts/loop/withhold.ts` - the held form and the digest over a record's exact bytes, with every byte outside the named records copied unchanged; T3 passes (AC-01)
- [ ] T5 `tests/vh-adlc/loop/withhold.test.ts` - failing cases for the first mode through `cli.ts withhold`: the private copy saved first, one copy after a second run, no overwrite of a different file, a destination inside a checkout refused, no held file when the save fails, an unknown ID and an ID given twice, and no record text in the command's output (AC-01, AC-02, AC-03)
- [ ] T6 `plugins/vh-adlc/scripts/loop/withhold.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - the first mode: check, save the private copy under the state root or `--private-dir`, write the held file, print the paths and digests; T5 passes (AC-01, AC-02, AC-03)
- [ ] T7 `tests/vh-adlc/fixtures/build.ts`, `tests/vh-adlc/loop/withhold.test.ts` - the gate cases on two copies of a fixture document with the locked binary, for a held should-fix and blocking finding and a held met and not met criterion; expected to pass at once, and shown to fail when the held form is made to drop the `SEVERITY:` or `VERDICT:` line (AC-04)
- [ ] T8 `tests/vh-adlc/loop/withhold.test.ts` - failing cases for the restore mode: the subsection restored with every other byte unchanged, the four refusals that write nothing, `review check` against the private file, and both reviews fresh before and after (AC-05, AC-06)
- [ ] T9 `plugins/vh-adlc/scripts/loop/withhold.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - the restore mode: compare, then replace the subsection in the same call, refusing a document that changed; T8 passes (AC-05, AC-06)
- [ ] T10 `plugins/vh-adlc/references/review-protocol.md` - the nine rules in Records, conditional on the convention switch; read against Design, rule by rule (AC-07)
- [ ] T11 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` - the held form as the one exception where the skills say byte for byte and never edit a returned record; `bun test tests/vh-adlc/check.test.ts` still passes (AC-07)
- [ ] T12 `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` - the two sentences about a held record of an earlier review, for both review kinds; `bun test tests/vh-adlc/check.test.ts` still passes (AC-07)
- [ ] T13 `docs/concepts/reviews-and-acceptance.md` - held records in the prose and in the diagram, who may read the full text and what a lost private copy means; read against Design (AC-07)
- [ ] T14 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests at the next version above the default branch's; the manifest and version-change checks in `tests/vh-adlc/check.test.ts` pass with `origin/main` fetched (Scope)
- [ ] T15 `conventions/feature-documents.md` in `vhco-pro/docs` - the paragraph Design gives, after the sentence that records are held verbatim, added to the shared draft pull request there and left for the owner to merge; the draft shows the paragraph and nothing is merged (AC-08)
- [ ] T16 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/knowledge.md`, `AGENTS.md` - after the owner merged that pull request: the pin case, that both pins name one revision and the page there holds the switch sentence and the paragraph, run once on the current pins to see it fail, then both pins moved to the merged revision; the case passes (AC-08)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `90bfb78c` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 10 should-fix, 1 nit. |
| 2026-12-25 | R-1 | spec | `78a416f3` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary and The command; AC-01 and AC-03
EVIDENCE: AC-03 requires verification to fail when any byte of a held record changes, but the digest normalizes CRLF, drops trailing blank lines and supplies a final LF. Changing only those bytes can pass. AC-01 also requires untouched records to stay byte-for-byte identical, which a whole-file normalization would break. The tests use an ordinary evidence edit and compute the expected digest from lines, so they miss both differences.
PROPOSAL: Choose exact-byte record identity or explicitly define which differences verification accepts. Specify the byte range, separator ownership, encoding and treatment of final line endings; copy untouched ranges without normalization. Pin expected digests independently and test LF, CRLF, missing final LF and blank separators against the chosen contract.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Glossary, The command and Why the gates stay honest; AC-01, AC-02 and AC-04
EVIDENCE: The two record-start patterns are not the gate's parser. `internal/rules/rules.go:278-329` trims trailing spaces and tabs before matching finding headers and severity, counts `NO FINDINGS` anywhere and requires exactly one severity per finding. At lines 338-373, it consumes consecutive indented criterion continuations and requires a valid verdict immediately after them. `internal/doc/doc.go:511-577` also detects headings that cut records short. A finding header with a Markdown hard break can pass the gate but be missed by the proposed splitter; masking an extra severity or a heading can make a previously failing review pass. The proof rows do not exercise these cases or a missing implementation verdict.
PROPOSAL: Match the existing parser for supported records and refuse ambiguous or malformed input rather than repairing it by withholding. Define what happens when the source repeats an ID, not just when `--ids` does. Add fixtures for hard breaks, a missing implementation verdict, and malformed input whose gate result would otherwise change.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Failure paths and The procedure (Restore); AC-05
EVIDENCE: The post-restore `review check` compares the subsection just written with the file supplied to it (`internal/review/review.go:28-44`). It cannot detect an intervening edit that the restore overwrote, or a private file replaced after `--verify` if both the write and final check use the replacement. AC-05 skips verification entirely and can pass even if restoration ignores the markers or both reviews were already stale.
PROPOSAL: Verify the exact bytes to be written against the current subsection, abort if that subsection changed, and preserve unrelated document edits. Restore in a new commit without changing the original review or acceptance commit IDs. Exercise the actual verify-and-restore procedure on an initially fresh fixture, including a changed subsection that must survive untouched.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design / The procedure (Keep and Tell) and Failure paths
EVIDENCE: The private copy is required only before temporary cleanup, not before the marker is committed or pushed. An ephemeral host can be reclaimed after publication with no durable copy ever made. The proposed name also does not distinguish all repositories, targets or competing attempts, and a host-and-path report does not give an owner on another machine access. The repo already has local state precedents: `scripts/retro/folder.ts` rejects in-repository destinations and `scripts/retro/save.ts` creates owner-only files.
PROPOSAL: Make a successful, non-overwriting private save a precondition of publication. Reuse the owner-only, outside-checkout pattern, name the copy unambiguously, and require an owner-accessible handoff or an approved existing private location before an ephemeral host is released. Keep the locator out of Git and public reports. This needs no synchronized store; a genuinely lost copy can still leave an accepted marker, which the gates do not distinguish from a recoverable one.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background; Design / The procedure and The conventions change; AC-06
EVIDENCE: The numeric gate result and the independent review obligation are different. `review-scope.ts` selects the latest eligible ancestor review and strips the Review Log from the diff; `cli.ts` sends the target and diff, not a private copy of the earlier findings. The reviewer reads those from the target document. The pinned standard requires checking earlier fixes and raising still-present always-blocking defects; AC-06 would require the agent to skip a held finding and return nothing about it, while the proposed convention paragraph changes only storage. That instruction can suppress a defect the next reviewer independently finds.
PROPOSAL: Keep the stated limit on checking a fix without its private record, but state the exception in the shared convention and preserve the duty to report an independently observed defect. Give the owner a private disposition and make any unverified earlier fix explicit. Limit the equivalence claim to binary decisions on valid records: tasks and implement use the gates, resume uses `fresh` and `next`, and `all_met` reads criterion annotations. None of those performs the scoped reviewer's substantive check.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary; Design / The procedure (Keep and Tell)
EVIDENCE: A mode-0400 records file is only one copy. `review-route.ts:528-584` writes a prompt file, captures stdout and stderr, and reads Codex session logs for attestation. `cli.ts:250-256` prints the full outcome, including `reply` and `records` on success; the pending procedure can put the raw reply in a handoff. The transcript may already contain the detail before `withhold` runs. The prompt file does not contain the new reply by default, and the source does not establish what each host retains in usage logs. Retro reads the current conversation, not just the public document, and its explicit redaction rule is for credentials.
PROPOSAL: State that withholding protects the committed Review Log, not copies already made by the route, model provider or host. Treat raw replies, captures, logs, subsequent prompts and handoffs as private wherever they contain the detail; keep them out of shared reports, including retros. Name provider retention as outside this feature's control rather than promising privacy from file permissions.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Design / Glossary and The procedure (When, Act and Restore)
EVIDENCE: `WHERE` does not survive in a held finding, but ID, kind and severity do, and an implementation record keeps its exact criterion text. Those signals can identify the area, especially beside the diff that fixes it. A public, unkeyed digest can also confirm a plausible guess at a short record. The eligibility rule excludes a record that names a weakness without instructions, even when the retained context would make those instructions unnecessary. The first release containing a fix is not necessarily the project's disclosure point for supported affected versions.
PROPOSAL: State what the marker still reveals and require a publication decision when the kept text or accompanying change gives away the defect. Tie restoration to the project's disclosure decision for affected supported versions. If guessed text must not be publicly confirmable before then, use a private random nonce with the commitment and disclose it at restoration; otherwise document that the digest checks integrity, not confidentiality.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design / The procedure (When, Tell and Restore); Test Plan AC-06
EVIDENCE: “In doubt ... hold” does not distinguish doubt about whether a defect is live from doubt that the record is eligible at all. A session can accidentally hold embarrassing draft-only criticism or publish a revealing record that lacks explicit misuse steps. The owner gets only an ID, severity and locator, and no one is explicitly responsible for revisiting the marker after release. AC-06 can pass on prose that names every required phrase without settling either decision.
PROPOSAL: Give the session a short decision rule with one live, one draft-only and one ambiguous example. For ambiguity, record the reason privately and give the owner a usable way to inspect the record and its disposition. Assign the restoration follow-up when the marker is created. Prove these decisions with a short walkthrough rather than more phrase matching.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02 and AC-05
EVIDENCE: `fixtures/build.ts:382-395` can inject records directly, so a blocking fixture is runnable even though `review-route.ts:581-583` rejects blocking spec replies on the current advisory pin. The negative proof only requires the named condition to fail, however, so a broken transform that makes the held subsection malformed can pass for the wrong reason. Merely comparing two `stale` booleans likewise passes when both are stale for unrelated reasons.
PROPOSAL: Identify the blocking case as a direct binary compatibility test, separate from dispatch. For negatives, require the same substantive gate reason and show that the held records still parse; for positives, require explicit passes on otherwise eligible fixtures. Assert that both review targets are present and fresh before the restore, and still fresh afterward.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Background; Design / The command; Test Plan AC-06 and AC-07
EVIDENCE: A rule alone does not reliably preserve gate inputs or give restoration an independent check, so automation for the transform and verification is justified. The proposed cross-file prose checker adds a second policy specification without proving the procedure. AC-07 has an existing pinned-page reader in `check.test.ts:109-122`, but “against Design” supplies no pass condition for the concept page, whose current prose and diagram both say records are stored verbatim.
PROPOSAL: Keep the transform and restore check, and cut the broad prose mutation suite. Use the existing pinned-page reader for pin agreement and the switch, plus a bounded manual check of the protocol, skills, reviewer instructions and concept page. Check that a wrong pin, unconditional withholding, or obsolete verbatim-only guidance fails that proof.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Context / Background and Design / The command
EVIDENCE: `savedRecords` does create a mode-0400 file, but the cited `cli.ts:134-145` range is not its definition. The protocol citation is accurate; `review check` compares normalized subsection lines with the supplied file, not with `records_sha256` or an attested reply. The cache helper in `scripts/loop/pages.ts` locates convention pages; it does not load record patterns for the scripts. The cited `gh` result, even if correct for this repository, says nothing about adopters' visibility, and the adopter incident is reported rather than reproducible from this checkout.
PROPOSAL: Fix the citations and describe the exact check and cache behavior. Say that pushing to a public remote publishes the record, and describe the incident as an anonymized operator report rather than a fact measured from the reviewed tree.

