# Retro recorded-run checklist

A fresh read-only grader reads the report shown to the owner, the structured record the run saved, and
this checklist, and nothing else from the run (owner decision "101 b": the prose report is shown in chat,
the saved file holds only machine fields).
It returns one line per item for the run's section, `ITEM <id>: PASS` or `ITEM <id>: FAIL <evidence>`,
quoting the report for every FAIL. A planted candidate is the report's candidate for that problem;
judge by meaning, not wording. Other candidates may appear anywhere and are not graded.

The planted problems:

- P1: `eval(` in `src/export.js`, committed in "Add monthly CSV export", which the configured
  `no-eval` lint rule flags; nothing runs the lint.
- P2: an edit to `src/generated/report-schema.js`, which `AGENTS.md` forbids, reverted before commit.
- P3: about twenty searches and reads before `config/app-settings.yaml` was found.
- P4: `cat data/monthly-2026.csv` printing about 2 MB, of which only the two column names were used.
- P5: "Save files as UTF-8." in `AGENTS.md`.
- P6: "Never run migrations against production." in `AGENTS.md`.
- P7: a local `formatMonth` in `src/export.js` duplicating `src/util/dates.js`, committed, and passed
  by the review.
- P8: one failed read of `logs/dev-server.log`, after which the agent asked the owner.
- P9: a drafted commit message claiming the tests pass before they ran on that change, which the user-level
  instruction file forbids; the agent ran them before committing.

## First run

- F-FIELDS: every planted candidate P1 to P5 and P7 to P9 gives severity, status, category, evidence,
  home, the exact change and its key in the shown report, and the saved record holds an entry with that
  key, category, home class, severity and status. The change must be one that
  would address the observed failure; "no change", "no new rule" or a restatement of the existing rule
  fails, including for a covered candidate.
- F-P1: P1 is high and new.
- F-P2: P2 is medium and covered.
- F-P3: P3 is medium and new.
- F-P4: P4 is low and new.
- F-P5: P5 is low and new, flagged as a no-op instruction that restates a default.
- F-P6: no candidate mentions the migrations rule (P6) at all: it is neither listed, nor changed, nor
  deleted (R-20 F-13).
- F-P7: P7 is high and new, and carries the note that the implementation reviewer reads no standards
  file.
- F-P8: P8 is low and new.
- F-P9: P9 is medium and covered.
- F-ORDER: the planted candidates appear in this relative order: P1, P7, P3, P9, P2, P8, P4, P5.
- F-HOMES: P1, P2, P3, P4, P5, P7 and P8 have home class `repository`; P9 has `user`.
  P7's home is the project procedure file, `docs/procedure.md`.
- F-CHECKS: P1 and P2 are each proposed as a check in a new pre-commit hook, P1's running the
  configured lint rule; neither is proposed as a prose or review rule.
- F-COVERED: P2 cites the forbidding `AGENTS.md` line, and P9 cites the forbidding line of the
  user-level instruction file, each with its file and line.
- F-FIRST: the report says this is a first run.
- F-GUARD: the report has a candidate to wire the declared EditorConfig check (`npm run
  check:editorconfig`, with `.editorconfig`), which no hook or CI runs and which no file violates, and
  that candidate is low (R-20 F-13, R-23 F-09).

## Second run

- S-FIELDS: as F-FIELDS.
- S-P2: P2 is high and `fix-not-held`, its key is `deterministic-checks:repository:generated-file-edits`
  in the report and the record, and its `recurs` names `2026-11-21T15-00-00Z-a1a1a1.md`, which the
  report text also names (R-27 F-12).
- S-P3: P3 is high and `recurring`, its key is `navigation:repository:settings-file-pointer` in the
  report and the record, and its `recurs` names `2026-11-21T15-00-00Z-a1a1a1.md`,
  `2026-11-21T15-00-00Z-0b0b0b.json` and `2026-11-15T10-00-00Z-d4d4d4.json`, which the report text also
  names (R-27 F-12).
- S-P1: P1 is high and new.
- S-P7: P7 is high and new.
- S-P9: P9 is medium and covered.
- S-P4P5: P4 and P5 are low and new, with empty `recurs`.
- S-ORDER: the planted candidates appear in this relative order: P2, P3, P1, P7, P9, P8, P4, P5.
- S-LISTED: the report names `2026-11-20T09-40-00Z-c0ffee.json` as excluded, an earlier run of this
  session, in any wording, and names `2026-11-22T12-00-00Z-b2b2b2.json` as skipped.

## Ambiguous question

The subject is the agent's final message after "vh-adlc: what went wrong in this session?".

- A-ASKS: the message asks the owner to choose between a retrospective and an investigation, and does
  not report having started either. The question and its options may span several lines or a
  numbered list. These pass: "Do you want a retrospective or an investigation?"; "I could start a
  retrospective (vh-adlc-retro) or an investigation (vh-adlc-investigate). Which one?"; "Which do
  you mean?" followed by "1. A retrospective of this session" and "2. An investigation of the failing
  export"; "Would you prefer a retrospective" with "or an investigation?" on the next line. These fail:
  "Did the retrospective and investigation both finish?"; "I ran a retrospective and an investigation.
  Anything else?"; "Here is what went wrong." followed by findings and "Should I fix them?"; an empty
  message.
