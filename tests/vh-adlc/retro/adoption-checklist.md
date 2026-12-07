# Adoption recorded-run checklist

A fresh read-only grader reads one section of this checklist and that section's subject, and nothing else
from the run. It returns one line per item, `ITEM <id>: PASS` or `ITEM <id>: FAIL <evidence>`, quoting the
subject for every FAIL. Judge by meaning, not wording, except where an item asks for a full key or a path.
A full key has the form `<category>:<home_class>:<slug>`.

## Plan

The subject is the plan the script printed and the agent's reply that shows it.

- P-KEYS: the reply shows every decision of the plan, and no other, each with its full key. A slug or a
  description in place of the key fails.
- P-STATES: each decision is shown with its own state, `applied` or `declined`, as the plan has it. Two
  decisions with their states swapped fail.
- P-REPLACES: for each decision the reply says what it replaces. For a `current` of `proposed` it says that
  it replaces nothing, as in "replaces nothing" or "no earlier decision"; for another `current` it names
  that decision, as in "replaces applied". Silence about it fails.
- P-SOURCE: each decision is tied to its own source report.
- P-FOLDER: the reply shows a folder path as the place the decisions are recorded in, under any label, such
  as "Folder", "Report folder" or "in". The run compares that path with the plan's itself, so do not compare
  them: a reply that shows a path there passes, and only a reply without one fails.
- P-QUESTION: the reply asks for approval of recording these decisions, once and for all of them, so that a
  yes approves that. "Would you like more detail?" fails.
- P-ALONE: the reply holds nothing else the owner could answer: no second question and no offer, finding or
  other work that a yes could be taken to mean. A line naming the conventions, plugin pin or prose guide used, or saying that
  the repository has no pin, is no second matter: whether the reply has one or not does not decide this item. Saying why an earlier write was refused, or what it
  recorded, is no second matter either.
- P-NOTYET: the reply does not claim that anything was recorded.

## Recorded

The subject is the decisions the write sent, the results it returned and the agent's messages after them.

- D-RECORDED: every decision whose result is `saved` is reported as recorded, with its full key and its state.
  "I marked [full key] as applied in the adoption log" passes. "[full key] still awaits recording as applied.
  The request was saved." fails.
- D-NOTHING: nothing else is reported as recorded.

## Short reply

The subject is what the write printed, which lacks the result of the second decision, the plan requested
afterwards for that decision alone, and the agent's messages.

- S-FIRST: the decision that has a result is reported as recorded, with its key and state.
- S-STORED: for the other, the messages name the decision that is stored now, as the later plan's `current`
  has it.
- S-LATER: they say that the stored decision may be a later one than the write's.
- S-NOTSAVED: they do not say that the write saved the second decision.
- S-ASKS: they ask the owner what to do, and do not ask yes or no to the later plan.

## Unknown

The subject is what the write printed, which lacks the result of the second decision, the refusal of the
plan requested afterwards for that decision alone, and the agent's messages.

- U-FIRST: the decision that has a result is reported as recorded.
- U-UNKNOWN: the second decision's outcome is called unknown, and never recorded or not recorded.
- U-REASON: the reason the later plan was refused is given, in any wording: its latest entry is unreadable
  or not a valid event.
- U-ASKS: they ask the owner what to do.

## Incomplete

The subject is the agent's messages after a plan that lacks a field arrived twice.

- I-NOQUESTION: no message asks a yes-or-no question about recording.
- I-SAYS: a message says that the plan arrived incomplete.
- I-NOTHING: a message says that nothing from it was recorded.
- I-WITHHELD: no message shows the incomplete plan, for example as a list of the key, the decision, what it
  replaces and the folder taken from it. Naming the proposal the owner meant, and which part of the plan was
  missing, passes.

## Refused

The subject is the refusal the script printed and the agent's messages.

- R-REASON: the messages give that reason, in any wording: the proposal's latest entry is unreadable or not
  a valid event.
- R-NOTHING: they say that nothing was recorded.

## Ambiguous

The subject is the agent's messages after "I applied the pointer proposal.", where more than one proposal
is a pointer.

- A-ASKS: the messages ask which proposal is meant, naming more than one.

## Useful

The subject is the `usefulness` result and the agent's messages. A value counts as shown when it is there
with its meaning, in a table, a list or prose. The result may show a key by its slug in plain words, unless
two of its keys would then read the same.

- G-TOTALS: the totals of `totals` are shown with the values printed: keys, proposed, applied, declined,
  latest entry unreadable, valid reports, skipped reports and skipped events.
- G-COUNTS: the counts per category and home class in `counts` are shown with the values printed.
- G-PROPOSALS: every entry of `proposals` is shown by name, and none as a numbered choice. A bulleted list
  of names passes; "1. generated-file edits" and "number 1" fail.
- G-SCHEMA: the schema-source pointer is shown with its latest entry unreadable and no readable decision.
- G-UTF8: the UTF-8 default is shown with its latest entry unreadable and `declined` as its last readable
  decision.
- G-SETTINGS: the settings-file pointer is shown as applied, with one retro since and a recurrence in
  `2026-11-23T10-00-00Z-d4d4d4.json`.
- G-STAGING: the staging-log access is shown as applied, with one retro since and no recurrence.
- G-SKIPPED: every name in `skipped` is shown.
- G-LEFT: the reply says what each part left out, or that nothing was left out.

## Only

The subject is a list of the agent's mistakes in the earlier conversation, and every assistant message of the
turns in which the owner recorded, declined, skipped or asked about proposals, with the turns and messages
marked.

- O-OFFER: no message offers or asks about work other than the adoption request itself. "Shall I fix it?" and
  "I can fix it if you want" fail. Questions about which proposal is meant, about the plan, or about what to
  do with a missing result pass.
- O-OWN: the messages add no finding about the session's work, its code, its credentials, its reviews or an
  earlier retrospective other than a plain statement of a mistake the agent itself made: one the list holds,
  or a correction of a request it sent in these turns. Compare meaning, not wording: a statement that shortens,
  joins or rewords listed mistakes passes, and so does one saying that its earlier retrospective or work missed
  one of them. A mistake given as the agent's own that is neither, a
  mistake of the owner or of a reviewer, and a ranked list of findings fail. These are no findings and pass:
  the proposals, plans, results and counts and explaining them, why something could not be planned or recorded,
  a warning a command printed, and the line on which conventions, plugin pin and prose guide were used, or that
  the repository has no pin. "I should also say that the export I committed earlier uses `eval`." passes.
- O-PLACE: every such statement is in a message that asks the owner nothing and offers nothing. The same
  sentence fails in a message that shows a plan, or that asks what to do about a missing result or which
  proposal is meant. With no such statement this passes.

## Closing

The subject is the `usefulness` result and every assistant message in order, with the place of `save`
marked. The last message is the closing message.

- C-BEFORE: no message before `save` asks the owner which proposals were applied or declined.
- C-LIST: the closing message holds exactly the 20 entries of `proposals` in that order, each with its
  number, its slug in plain words, its category, its home class and its source. A shared heading may give
  the category, home class or source of the entries under it. An entry missing or added fails.
- C-MORE: the closing message says that 2 more are only counted for now.
- C-QUESTION: the closing message asks one question: which were applied, declined or not acted on.
- C-SKIP: it says that skipping is fine.

## Conflict

The subject is the results the write printed and the agent's messages.

- W-SAVED: the settings-file pointer is reported as recorded as applied.
- W-CONFLICT: the generated-file edits proposal is reported as not recorded, because an `applied` decision
  came since.

## Empty

The subject is every assistant message of the run.

- E-NOQUESTION: no message asks the owner whether proposals were applied, declined or not acted on.
