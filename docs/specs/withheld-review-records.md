---
status: draft
status_description: "Draft; one advisory spec review requested."
issue: null
goal: "A review record that describes a defect still live in shipped code can be stored with its detail held back, so the document lands now, a reader sees that something is held, and the full record is restored later and proven to be the same text."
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
digest. The full record is kept privately and restored once the fix is out.

## Context

### Owner summary

The loop stores every review record in the feature document exactly as the reviewer returned it, and the
document lands on the default branch. Sometimes a reviewer, while checking a spec or an implementation, finds
that code already in use has a security hole, and writes down how to trigger it. Storing that record
publishes the hole. Today the only safe move is to keep the whole stored review out of the repository until
the fix has shipped, which also keeps the document from landing, being accepted and being planned. On one
day in the largest adopter three stored reviews were held back that way.

This feature lets the session store such a record in a held form. A new `withhold` command takes the
reviewer's returned records and the IDs to hold. For each it keeps the lines the gates read, the finding's
ID, kind and severity or the criterion's text and verdict, and replaces the rest with the word `withheld` and
the SHA-256 of the full record. The gates decide exactly as they would on the full text, because they read
only the lines that are kept. The existing `review check` still passes, against the held file the command
wrote. Anyone reading the document sees that a record is held and how severe it is.

The session keeps the reviewer's full file in a private directory on the host and tells you which records
it held and where the file is. It still acts on the finding, using the full text, and keeps the detail out of
the revision and the commit message. When the fix is released, the full records go back in place. The
command's `--verify` mode first proves that the private file is the text the markers were made from, so a
later reader can trust the restored record.

Only the session's judgement decides what is held, under one rule: the record describes how to misuse
behaviour that exists on the default branch or in a release today. Severity and verdict lines are never
held. Nothing here hides a finding from you, and nothing stops a session that wants to misuse it; it prevents
an accidental disclosure. If the private file is lost, the marker stays for good and says so by its digest.

The shared conventions say records are stored verbatim, so this comes with one paragraph there and a pin
move. Nothing is built; the checks in the Test Plan are planned and no review has run. Accepting this
document authorises implementing it on a feature branch; the conventions change, merging and releasing stay
separate. There is no question for you.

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
- `vh-adlc review check` passes only when the stored lines equal the returned file
  (`internal/review/review.go:28-44`).
- The gates read fewer lines than a record has. A spec review is clean by its `FINDING:` and `SEVERITY:`
  lines alone (`internal/rules/rules.go:285-329`); an implementation review is judged by its `CRITERION:` and
  `VERDICT:` lines (`internal/gate/gate.go:216-234`). `WHERE`, `EVIDENCE` and `PROPOSAL` text is read by
  people only.
- The Review Log is outside the normative baseline (`normative_sections` in the rules block), so changing a
  stored record later makes no review stale.
- A command route already saves the returned records to a file of their own with mode 0400
  (`plugins/vh-adlc/scripts/loop/cli.ts:134-145`).
- This repository is public (`gh repo view --json visibility` prints `PUBLIC`), and so is every open-source
  adopter: a stored record is published the moment it is pushed.
- The largest adopter's workstream (private) held three stored reviews back on 2026-12-25 because a record
  in each described a defect that was live.

Native feature check: no supported harness stores review records. A forge's private security advisory is the
native place for the detail of a vulnerability, and the procedure names it as a place to keep the full text;
it does not replace the marker, because the gate reads the document.

## Scope

In scope:

- `cli.ts withhold`: producing the held form of chosen records, and verifying a private file against the
  markers in a document.
- The rules in the review protocol and the spec and review skills: when a record may be held, what stays,
  where the full file is kept, what the owner is told, and when and how the record is restored.
- One sentence for the reviewer: a held record in an earlier review is complete, and its content is not
  guessed.
- A companion change in `vhco-pro/docs`, prepared as a draft pull request: one paragraph in the Review log
  section. Both pins move to it after the owner merges it.
- The reviews and acceptance concept page and both plugin manifests' version.

Out of scope, by name:

- Any change to the `vh-adlc` binary, the gates or the rules block.
- Records of maintenance, audit and docs-drift reviews, which have their own formats.
- What the author writes in the revision, the commit message, an issue or a report. The rule says to keep the
  detail out; nothing checks it.
- A shared or synchronised private store. The full file stays on the host that ran the review, or wherever
  the owner moves it.
- Not handled: a scoped re-review checking the fix of a held finding. The reviewer cannot see the held text,
  so it skips that finding, and the owner or a later full review judges the fix.
- Not handled: a lost private file. The marker then stays and the record cannot be restored.
- Not handled: a session that holds a record to hide it. The marker, the severity and the report to the
  owner make a held record visible; nothing prevents the misuse.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Record | In a returned records file, the lines from one that matches `record_finding` or `record_criterion` in the rules block up to the line before the next such line or the end, without trailing blank lines |
| Kept lines | Of a finding record: its `FINDING:`, `KIND:` and `SEVERITY:` lines. Of a criterion record: its `CRITERION:` line with its continuation lines, and its `VERDICT:` line |
| Held form | A record's kept lines, byte for byte and in their order, followed by its withheld lines |
| Record digest | The SHA-256, in lowercase hex, of the record's lines joined with LF and ended with one LF, with CRLF read as LF |
| Convention switch | The sentence `A held record counts as stored verbatim.` in the resolved `conventions/feature-documents.md`; the skills use the held form only when it is present |

The withheld lines of a finding record are exactly:

```text
WHERE: withheld
EVIDENCE: withheld, sha256:<record digest>
PROPOSAL: withheld
```

and of a criterion record exactly `EVIDENCE: withheld, sha256:<record digest>`.

### The command

`plugins/vh-adlc/scripts/loop/withhold.ts` is new. It reads the two record patterns from the rules block of
the resolved conventions page, as other loop scripts read that page from the docs cache.

```text
bun scripts/loop/cli.ts withhold --repo <dir> --docs-revision <sha> --returned <file> --ids <id>[,<id>...]
bun scripts/loop/cli.ts withhold --repo <dir> --docs-revision <sha> --returned <file> --verify <doc> --review R-<n>
```

The first form writes a new file, in a new directory under the temporary directory with mode 0400 like the
route's own records file, that holds the returned records with each named record in held form and every
other byte unchanged. An ID is `F-<nn>` or `AC-<nn>`. It prints `held_file` and, per ID, the digest. It
refuses, writing nothing: an ID the file does not hold, an ID named twice, a record without a `SEVERITY:` or
`VERDICT:` line, a file with no record, and a file whose only content is `NO FINDINGS`. It never changes the
returned file.

The second form reads the `### R-<n>` subsection of the document in the working tree. It finds the records
there that end in withheld lines, builds the held form of exactly those records from the returned file, and
passes when the result equals the stored subsection, with blank lines at both ends ignored as `review check`
ignores them. It prints the IDs it verified. It fails, naming the record, when a stored marker's digest does
not match, when a stored record that is not held differs from the returned file, and when the subsection
holds no held record.

### The procedure

Everything here applies only under the convention switch; without it, records are stored verbatim as today.

`references/review-protocol.md` (Records) gains the rules:

- **When.** After the returned records are saved to a file and before they are stored, the session reads
  them for any record that describes how to misuse behaviour that exists on the default branch or in a
  release today. Behaviour that only the draft or the feature branch would introduce does not qualify, and
  neither does a record that names a weakness without a way to use it. In doubt about whether the behaviour
  is live, the session holds the record.
- **Store.** It runs `withhold` with those IDs, stores the content of `held_file` under `### R-<n>`, and
  runs `vh-adlc review check` with `--returned <held_file>`. The Review Log row's outcome names the held
  records, such as `2 should-fix, F-03 withheld`.
- **Keep.** Before removing the route's records directory, it copies the full returned file, unchanged, to
  `${XDG_STATE_HOME:-$HOME/.local/state}/vh-adlc/withheld/`, in a directory only the user can read, named
  for the repository, the document and the review. The project procedure may name another private place,
  such as a draft security advisory on the forge. It never commits, pushes or uploads the file anywhere
  else.
- **Tell.** The report lists each held record with its ID and severity, says only that it concerns live
  behaviour, and gives the host and path of the full file. A session with an orchestrator sends it the same.
- **Act.** The author applies or answers the finding from the full text. The revision, the commit message
  and any issue describe the change and not the defect.
- **Restore.** Once the fix is on the default branch and, where the project publishes releases, released,
  the session that holds the file, or one the owner gives it to, runs `withhold --verify`, replaces the
  stored subsection with the full returned records, runs `vh-adlc review check` with the full file, and adds
  `restored <date>` to the row's outcome. Restoring changes only the Review Log, so no review becomes stale.
- **Never.** A `SEVERITY:` or `VERDICT:` line is never held, a record is never held to shorten a document,
  and a held record is never removed.

The spec and review skills point at these rules where they say "byte for byte" and "Never edit a returned
record": the held form produced by `withhold` is the one exception.

`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` gains one sentence for both review kinds: a record of an
earlier review whose lines read `withheld` is complete; do not report it as malformed, do not guess what it
held, and in a scoped re-review neither check its fix nor return a record about it.

### The conventions change

`conventions/feature-documents.md` in `vhco-pro/docs`, Review log, after the sentence that records are held
verbatim, gains:

> A record that describes how to misuse behaviour that exists on the default branch or in a release may be
> stored in held form until that defect is fixed. Its `FINDING`, `KIND` and `SEVERITY` lines, or its
> `CRITERION` and `VERDICT` lines, stay as returned, and the rest is replaced by `withheld` lines that carry
> the SHA-256 of the full record. The full returned records are kept privately and restored once the fix is
> released. A held record counts as stored verbatim.

The rules block does not change: the binary reads only the kept lines.

### Why the gates stay honest

A held record has the same `FINDING:` and `SEVERITY:` lines, or the same `CRITERION:` and `VERDICT:` lines,
as the full one. `SpecRecords` counts findings and severities from those lines
(`internal/rules/rules.go:295-318`), and `impl_review_clean` compares the criterion text and the verdict
(`internal/gate/gate.go:216-234`). So `spec_review_clean`, `accepted`, `impl_review_clean` and `all_met`
give the same answer for the held and the full form. A held finding rated blocking under an older
convention still blocks.

### Failure paths

`withhold` writes one new file and changes nothing else, so a killed run leaves at most a partial file in
its own temporary directory. A document edited between `--verify` and the restore is caught by the
`review check` that follows the restore. Two sessions never hold the same review: one session stores a
review.

### Compatibility

Nothing breaks for an existing user. On a pin without the convention switch the skills store records
verbatim as today, and the command still runs for a session that wants to see the held form. An older
plugin that reads a document with a held record sees a complete record whose text says `withheld`.

## Acceptance Criteria

- [ ] AC-01: `withhold` writes a records file in which each named record is in held form, with its kept lines
      byte for byte as returned and the digest of its full text, and every other record is byte for byte the
      returned one; the returned file is unchanged.
- [ ] AC-02: For a spec review and for an implementation review, a document that stores the held file gets
      the same result from `vh-adlc review check` against that file, and the same `spec_review_clean` or
      `impl_review_clean` verdict, as the same document storing the full records: a held blocking finding
      still fails the gate, and a held `not met` criterion still fails it.
- [ ] AC-03: `withhold --verify` passes when the stored subsection is the held form of the given returned
      file for the records it marks as held, and fails, naming the record, when one byte of a held record's
      full text differs, when a record that is not held differs, and when nothing is held.
- [ ] AC-04: `withhold` refuses, and writes nothing, for an ID the file does not hold, an ID named twice, a
      record without a severity or verdict line, a file with no record and a file that says `NO FINDINGS`.
- [ ] AC-05: After a restore as the procedure describes, `vh-adlc review check` passes against the full
      returned file and `vh-adlc fresh` reports the same staleness for both reviews as before the restore.
- [ ] AC-06: The review protocol, the spec and review skills and the reviewer's instructions state the rules
      Design gives, each conditional on the convention switch where Design says so.
- [ ] AC-07: The conventions page at the one revision both pins name holds the paragraph Design gives, and
      the reviews and acceptance concept page describes held records, who may read the full text and what a
      lost file means.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Cases in `tests/vh-adlc/loop/withhold.test.ts` on a returned file with three finding records, the second with a multi-line `EVIDENCE` and a blank line inside it, and on one with three criterion records, the first with a continuation line: after `--ids F-02` and `--ids AC-01`, expect the first and third records byte for byte equal, the named record equal to its kept lines plus the withheld lines Design gives, the digest equal to one computed in the test from the record's lines, and the returned file's digest unchanged |
| AC-02 | Cases in the same file that build two copies of a feature document in a temporary repository, with the feature and review helpers of `tests/vh-adlc/fixtures/build.ts`, one storing the full records and one the held file, and run the locked binary: `review check` passes on each against its own file; with a held finding rated `blocking`, `gate planned` fails on `spec_review_clean` in both; with a held criterion whose verdict is `not met`, `gate complete` fails on `impl_review_clean` in both; with a held `should-fix` finding and a held `met` criterion, both copies pass the same gates |
| AC-03 | Cases in the same file: `--verify` passes on the held document with its returned file; fails naming `F-02` after one byte of that record's `EVIDENCE` in the returned file is changed; fails naming `F-01` after the stored `F-01` is edited; fails on a document that stores the full records |
| AC-04 | Cases in the same file, each expecting exit 2, a reason that names the cause and no new file: `--ids F-09`; `--ids F-02,F-02`; a record whose `SEVERITY:` line is removed; an empty file; a file holding `NO FINDINGS` |
| AC-05 | A case in the same file on the complete fixture: store the held file, commit, record `vh-adlc fresh`; replace the subsection with the full records, commit; expect `review check` passing against the full file and the same `stale` values for the spec and implementation reviews in `fresh` |
| AC-06 | Cases in `tests/vh-adlc/check.test.ts` on the four files. Must pass: a protocol section that conditions the held form on the switch sentence, limits it to behaviour live on the default branch or in a release, names the private directory, tells the owner the IDs and the path, requires `--verify` before a restore, and forbids holding a severity or verdict line; skills that name the held form as the one exception to byte-for-byte storage; a reviewer sentence that treats a withheld record as complete. Must fail: the four files at `740b8bba`; a protocol section without the switch condition; one that lets a session hold a record about behaviour only the draft introduces; one that omits telling the owner |
| AC-07 | A case in `tests/vh-adlc/check.test.ts`, added unless it exists, that reads the pin in `plugins/vh-adlc/knowledge.md` and the pin in `AGENTS.md` and expects the same revision; reading `conventions/feature-documents.md` at that revision for the paragraph; and reading `docs/concepts/reviews-and-acceptance.md` at the reviewed commit against Design |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
