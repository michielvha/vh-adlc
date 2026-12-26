# Retrospective candidates, severity, status and order

Read this reference from `skills/vh-adlc-retro/SKILL.md` when identifying, classifying, scoring and ordering retrospective candidates.

## Candidates

| Category | Trigger | Typical change |
| --- | --- | --- |
| `navigation` | Many searches or reads before the right file was found | A pointer in an instruction file or reference |
| `deterministic-checks` | A mechanical violation, or a check the repository configures that no hook or CI runs, even when other checks are wired | Wire or add the check in a guardrail, as below |
| `review-standards` | A judgement-level mistake the review step did not catch | A rule in the consumer's project procedure, with the weakness note |
| `instructions` | A no-op instruction, or always-loaded files large enough to crowd the context | Delete it, or move text behind a pointer |
| `tool-economy` | A tool call whose output or cost was far larger than its use | A narrower command, script or flag |
| `information-access` | A fact the agent needed and could not reach | Access to a log, a read-only tool or a documented location |

Each candidate has a home: `vh-adlc` for a generic process lesson, `repository` for the consumer
repository, or `user` for the owner's user-level instruction or memory files. Waste or a mistake caused
by a file, command or layout of this repository belongs in the repository, usually its project
procedure, even when the lesson reads as a general habit; `user` is for a candidate about a user-level
rule, and `vh-adlc` for the vh-adlc process itself.

Go through the whole session once per category. Count every mistake, including one the agent noticed
and corrected itself before it was committed or shown: a violated rule that was caught still shows the
rule did not prevent it. Go through every line of the always-loaded instruction files, repository and
user-level, and judge each as a possible no-op. For review standards, compare the code the session
committed with code the session had already seen: a new helper that duplicates an existing one, a
pattern the repository already solves differently, or a test that cannot fail.

- A mechanical violation, a mistake with a fixed shape a tool can detect such as a banned API, an edit
  to a generated path or a commit-message format, is always proposed as a deterministic check in the
  repository where it happened, never as a prose or review rule, even when a prose rule already covers
  it. The check goes in the pre-commit hook when the mistake reached a commit, a commit-message check
  in the commit-msg hook, and otherwise in the earliest guardrail that already exists, adding the hook
  where none does. A hook that another candidate in the same report adds counts as existing, so
  related checks share one new pre-commit hook rather than spreading across later guardrails. A mistake is mechanical only when a tool can tell it from correct work by its shape
  alone. A claim whose truth depends on what happened, such as writing that the tests pass, is a
  judgement mistake.
- Homes for judgement mistakes: one that a rule already covers belongs in the file whose rule it broke,
  and its status is `covered` or `fix-not-held`. A new judgement standard, where no rule covers the
  mistake, belongs in the project procedure the loop settings name, or in the root `AGENTS.md` when they
  name none.
- A no-op instruction restates the host or model default, restates what a check that runs
  automatically already enforces, or duplicates another always-loaded instruction. An instruction that
  asks for what the tools already do by default, such as a default text encoding, is a no-op even
  though it reads as a requirement. Never flag an instruction only because this session did not
  exercise it.
- Repeated waste is five or more tool calls toward one goal without progress: searches and reads before
  the target was found, or retries of the same failing command.
- Before proposing a candidate, search every file you read for a covering rule: instruction text that
  forbids the mistake, or a check that runs automatically in a hook or CI. A configured check nothing
  runs is not one. A covered candidate cites that rule's file and line, says why it did not hold, and
  proposes no duplicate rule. Its change adds what the rule lacked when it failed; "keep the rule", "no
  change" and a restatement of the rule are not changes.
- A candidate names only the instruction line it is about. The no-op sweep's verdicts on other lines
  stay in your notes and never appear in a candidate.

## Severity, status and order

Base severity: `high` for a mistake that reached a commit, a review or the owner; `medium` for a mistake
caught before commit, or repeated waste; `low` for any other waste, a no-op instruction or instruction
size. A navigation or information-access candidate with no resulting mistake is `medium` when it is
repeated waste and `low` otherwise. Asking the owner for a fact the agent could not find is not a
mistake that reached the owner, and a single oversized output that led to no mistake is `low`. A
`deterministic-checks` candidate for a configured check that no hook or CI runs, where the session shows
no violation of it, is `low`: it is a missing guardrail, not a mistake. Its evidence names the check's
configuration file and says the session shows no violation.

A lint rule or other check that is configured but that no hook or CI runs is not a covering rule, so
it never makes a candidate `covered`.

Compare each candidate with the `history` candidates of the same category and home class, as
`references/retro.md` describes. Then set the status in this order: a recurring candidate with a
covering rule is `fix-not-held` and `high`; any other recurring candidate is `recurring` and moves up
one level, `high` staying `high`; a covered candidate that is not recurring is `covered` and keeps its
base severity; every other candidate is `new`.

Order by severity, then by status (`fix-not-held`, `recurring`, `new`, `covered`), never by category,
then by where the first evidence occurs in the session: give each candidate the position of the first message or tool
call that shows it, counted from the start of the conversation, and sort by that number. Candidates whose evidence lies only in repository or user-level
files follow those with session evidence in the same group, ordered by file path and line. Before
writing, check each group against the positions you cite: a candidate whose first evidence comes
earlier is listed earlier, whatever its category.
