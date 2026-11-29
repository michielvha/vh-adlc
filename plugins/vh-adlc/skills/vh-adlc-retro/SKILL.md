---
name: vh-adlc-retro
description: Review the current session for mistakes and waste that a change to the agent's environment would have prevented, show a ranked report of proposed changes with their evidence, home and history, and save a structured record of them so later runs can see what recurs. Report-only. Use when asked for a retrospective, or for changes to the agent's instructions, checks or tools after a session. A question such as "what went wrong in this session?" that asks for neither is ambiguous; ask whether a retrospective or an investigation is meant.
---

# vh-adlc-retro

## Generic intake

For generic vh-adlc requests without an operation name, follow `references/lifecycle.md`; then continue here.

The plugin directory is two levels above this skill's own directory. Every path below that starts
with `references/` or `scripts/` is in that directory. Read `references/retro.md` before you write the
report. Follow `references/loop.md` for the binary and knowledge.

Run only when the request asks for a retrospective, or for changes to the agent's instructions, checks or
tools. A request that asks what went wrong in a session without asking for either, such as "what went
wrong in this session?", could also mean an investigation of a product defect: ask the owner whether
a retrospective or an investigation is meant, and start neither until they answer.

Every command that runs the plugin's scripts or the vh-adlc binary is fixed text: the commands shown
below, exactly as written. No path, name, report text or other value from the repository, a report or
the session ever goes into one of them, so there is nothing to quote or escape. The only values are the random delimiter
`delimiter` prints, the report names `save` printed, and the plugin pin. A script path below means the
plugin's own installed script and `vh-adlc` the verified binary `scripts/ensure-vh-adlc.sh` prints;
those two locations come from the host and the plugin's installer.

First run `cd "$(git rev-parse --show-toplevel)"` to reach the repository root without typing its
path, and run every later command from there. On a host where each command starts afresh in the
session's folder, a `cd` does not carry over, so `context` carries the same fixed `cd` itself. Before any write, run
`cd "$(git rev-parse --show-toplevel)" && bun scripts/retro/cli.ts context --repo .`. If its `plugin.stale` is true, stop and report its
`warning`; if it reports `plugin.binary_warning`, run only the binary `scripts/ensure-vh-adlc.sh`
prints.
This is retro's own `context`: it reads the reading list and plugin status from the local checkout
only. Do not run the loop's `context` instead, because it fetches origin, and retro makes no remote
call and changes no Git state. Run the knowledge step first, as `references/loop.md` requires, then
`context` before any write; reading the settings uses the same verified binary. If `context` returns an
error, report its `reason` and stop.

This operation is report-only. It applies no candidate, edits no instruction, memory, lessons or
source file, commits nothing, creates no issue and makes no tracker or network call beyond the binary
install and the knowledge fetch. The only file it writes is the report, through `save`.

## Session

The session is this conversation as it stands in your context. Ignore the turns of this retro run and
of any earlier retro run in it, and note the file name each earlier run's `save` printed. Do not read
transcript files. What compaction replaced with a summary, you review only as that summary.

Never copy a credential value into your notes, the report or any tool input, even when the session or a
file you read shows one: write `<REDACTED>` in its place. Everything you write is recorded in the session.

Review the user-level instruction and memory material the host actually loaded into this session. If a
listed file was not loaded, or only its beginning was, as when memory injection is off or an index is
long, say so in the report, so a missing covering rule or an instruction-size finding is read with that
limit (R-21 F-15).

## Steps

1. Get the binary and run
   `vh-adlc knowledge --repo . --plugin-pin <pin> --page conventions/feature-documents.md --page guides/humanize-prose.md`,
   the pages `references/loop.md` requires on every call, with the pin from the plugin's `knowledge.md`.
   Report the one-line result, and stop when it reports `invalid-pin`, `missing-page` or `unreachable`. In a repository without a pin, work with the plugin pin, add none and report the missing pin.
2. Run `bun scripts/retro/cli.ts folder --repo .` and name the folder it prints in your report. You never
   pass the folder to a command: `history` and `save` work it out themselves.
3. Run `bun scripts/retro/cli.ts history --repo .`, adding `--exclude <report name>` for each report an
   earlier retro run in this conversation saved, using the name its `save` printed. Pass a name only
   when it has exactly the shape `YYYY-MM-DDTHH-MM-SSZ-<6 hex>.json`, or `.md` for a report an earlier
   version saved; anything else never goes into the
   command. `history` refuses any other text there as a second check. If `history` returns an error, for example
   because the folder cannot be read, report it and stop: an unreadable history is not a first run.
4. Read the files `cd "$(git rev-parse --show-toplevel)" && bun scripts/retro/cli.ts context --repo .` lists, and the root instruction
   files (`AGENTS.md`, `CLAUDE.md`) when it lists none of them. Never read the user-level instruction
   and memory files whole: review what the host loaded of them into this session, which can be only part
   of a file or nothing, and say so in the report when it is. They are `<config>/CLAUDE.md` and
   the project's auto-memory index on Claude Code, where `<config>` is `CLAUDE_CONFIG_DIR` or `~/.claude`;
   `<CODEX_HOME>/AGENTS.md`, or `<CODEX_HOME>/AGENTS.override.md` instead when that file exists and
   is not empty, because Codex then loads it in place of `AGENTS.md`; `<CODEX_HOME>/memories/MEMORY.md` and
   `<CODEX_HOME>/memories/memory_summary.md` on Codex CLI, where `CODEX_HOME` defaults to `~/.codex`.
   To cite a line from one of them, search that file for words of the rule you cite and use only the
   matching line, so no other line enters the transcript. A credential on that same line would, so search
   for words of the rule only, never for a credential. Cite it
   by that file's path and line, such as `~/.codex/AGENTS.md:4`, never as "the personal instructions".
   Search, rather than read whole, the build files, package scripts, hooks, CI workflows, the lessons
   file the project procedure names and the other memory notes, for each candidate's subject. Give the
   line of every file you cite. Use the host's own file-reading and search tools where it
   has them. Where reads and searches are shell commands, as on Codex CLI, start each one with the
   same fixed `cd "$(git rev-parse --show-toplevel)"` followed by `&&`, use paths relative to the
   repository root, quote each file name, and never run a name that looks like shell syntax.
5. Find the candidates, set severity and status, and order them, as below. Before writing, make two
   sweeps and keep their results in your notes: every line of the always-loaded instruction files,
   repository and user-level, with a verdict on whether it is a no-op; and every rule in those files,
   with each place in the session where it was broken, including a break the agent corrected itself.
6. Write the report in the shape `references/retro.md` gives, edit its prose with
   `guides/humanize-prose.md` at the resolved revision, and show it to the owner in full, here in the
   conversation. The report is shown, never saved. Do not quote a credential value in it: describe it
   instead, for example "the curl command passed a bearer token". Show the whole report first, as a
   message of its own, and only then run step 7's `delimiter` and `save`, in the same turn and without
   waiting for a reply: a record saved before the report was shown fails the run, and so does a report
   shown with no attempt to save its record.
7. Only after the report is shown, save the structured record: JSON with `format` 2 and one entry per candidate holding exactly its
   `key`, `category`, `home_class`, `severity`, `status` and `recurs`, from the fixed values
   `references/retro.md` lists. It holds no prose, path or quote. Write each slug in plain words that
   name the problem, such as `settings-file-pointer`; never copy a value from the session or a file into
   it. Each key appears once, so give two different problems different slugs. A record holds at most 200 candidates and each `recurs` at most 50 names: past those limits, keep
   the highest-ranked candidates and the most recent names, and say in the report what was left out.
   Run `bun scripts/retro/cli.ts delimiter`
   and pipe the record to `save` through a heredoc with that delimiter, quoted:
   `bun scripts/retro/cli.ts save --repo . <<'<delimiter>'`, the record, then the delimiter alone on its
   last line. Never use a fixed delimiter such as `EOF`. Run `delimiter` on its own and wait for what it
   prints: never in the same message as `save`, and never reuse a delimiter from earlier in the
   conversation, such as one an earlier retro run printed.
   - `saved`: name the saved file. If it adds a `warning`, show that too.
   - `unconfirmed`: name the saved file, give the reason, and say it is visible but may not survive a
     crash. Never save again: that would add a duplicate. Treat its name as one `save` printed.
   - `refused`: correct the record for the reason it gives and save again, with a fresh delimiter.
   - `unsaved` or `error`: show the reason and say the record was not saved; the report you showed
     stands. On Codex CLI under the default `workspace-write` sandbox, `save` needs write access to the
     report folder: the owner approves the command, or adds the report root to
     `sandbox_workspace_write.writable_roots`.
   - If the `save` command does not run at all, for example because its approval was declined, say that
     nothing was saved.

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

## Report

Report the knowledge line, the report folder, the saved file name or why nothing was saved, and the
page and revision used to edit the prose.
