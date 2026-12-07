---
status: complete
status_description: "Complete on feat/session-retrospective with adoption tracking (#220): re-accepted at R-34, reviewed at R-35; AC-08 and AC-09 met, AC-01 and AC-06 residual on #273, AC-02 to AC-05 and AC-07 on #272, as the owner decided on 2026-12-05. PR #222 merges to main next."
issue: https://github.com/michielvha/vh-adlc/issues/101
branch: feat/session-retrospective
goal: "After an agent session, the owner is shown a ranked list of concrete changes to the agent's environment that would have prevented that session's mistakes and waste, each naming where it belongs and whether it has happened before, and a structured record of it is saved so later runs can tell."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/references/authority.md
  - docs/specs/retro-adoption.md
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/get-started/installation.md
  - docs/reference/compatibility.md
  - docs/reference/marketplace.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/retro/
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/triage/discovery.test.ts
  - plugins/vh-adlc/scripts/git-read.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/scripts/loop/freshness.ts
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/scripts/settings-file.ts
  - plugins/vh-adlc/scripts/triage/settings.ts
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - .github/workflows/ci.yml
  - plugins/vh-adlc/skills/vh-adlc/SKILL.md
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/scripts/triage/controller-clients.ts
---

# Plan: Session retrospective

A shared `vh-adlc-retro` skill reviews the conversation it runs in and proposes changes to the agent's
environment, ranked by severity, each with its evidence and the place it belongs, shown in chat. It
saves a structured record of each run so later runs can see what keeps coming back.

## Context

### Owner summary

Lessons from agent sessions reach vh-adlc or a project only when someone remembers to write them
down. The fixes are usually small: a pointer to the file the agent searched for, a lint rule for a
mistake that reached a commit, or deleting an instruction that only restates a default.

You ask for a retrospective at the end of a session, and `vh-adlc-retro` reviews that same
conversation, as you decided on 2026-11-27. It reads no transcript files. It also reads the
files its loop settings list, or the repository's root instruction files when that list names none,
the project procedure and check configuration, and what the host loaded into the session of your
user-level instruction and memory files, searching them only for a rule it cites. What compaction has already summarised, it sees only as the summary.
If compaction also removed the name of a report an earlier retro run in the same conversation saved,
that report counts as history, and its candidates can show as recurring, or as fixes that did not
hold and rated high. Each names the report it matched. Reviewing saved or past
sessions is #185.

Candidates fall into six categories: navigation, missing deterministic checks, review standards,
instruction size and no-ops, tool economy, and information access. A mistake with a fixed shape that
a tool can detect becomes a deterministic check, even when a prose rule already forbids it. A no-op is
judged by what the instruction says, not by one session not needing it. A judgement mistake a rule
already covers belongs in the file whose rule it broke; a new judgement standard goes to the project
procedure, or the root `AGENTS.md` when the loop settings name none. The report says this is weaker than intended, because the implementation
reviewer reads no standards file; that is a separate feature, as you chose.

Each candidate is high, medium or low. A problem an earlier report raised moves up one level. If it
recurs and a rule already covers it, it is a fix that did not hold and is always high; a covered problem
that does not recur keeps its base severity (R-20 F-11).

The report is shown to you in the conversation and not written to a file; like everything else in the
session, it stays in the session's transcript. What is saved is a small structured
record per run, with each candidate's category, home class, severity, status, short name and the
earlier reports it matched, all from fixed sets, as you chose on 2026-11-28 ("101 b"). Records are saved
in a per-user folder outside this repository's checkout, Git directory and worktrees that only you can
read, one
folder per repository, shared by all its worktrees. Moving or renaming the main checkout starts a new
folder, so the history starts again. A small script checks the record against its fixed sets and
writes it; with no prose saved, nothing saved needs redacting. The only other file written is a small
adoption event in the same folder (#220). A retrospective whose record was saved, or is unconfirmed, ends by
listing up to 20 earlier proposals still open, if there are any, and asking which
you applied or declined; answering that, then or later in the conversation, writes nothing.
The skill then shows a plan, and only a yes in your next message writes.
Nothing else is written, committed or sent, apart from the plugin's usual binary install and conventions
fetch. On Codex the save needs write
access to that folder. A save can be visible but not confirmed on disk; the skill then tells you and never
saves twice. If the write is refused, or you decline its approval, the record is not saved and
the skill says so; you have already seen the report.

The skill asks before it starts when a request that reached vh-adlc could mean a retrospective or an
investigation, such as "vh-adlc: what went wrong in this session?". Asked bare, that question never
reaches vh-adlc on Claude Code, which answers from its own context; you decided on 2026-11-28 that
the promise starts once the request reaches vh-adlc.

Proof is script tests for the record checks, history and folder naming, plus recorded runs on Claude
Code and Codex. Each run resumes a fixture conversation with nine planted problems in an isolated host
profile, and a fresh subagent grades the report shown before the save and the saved record against a
written checklist. A strict type check of the retro scripts runs in CI. You
accepted a stated pass rate for the first-run check on 2026-11-27, with 2 of 3 as the example; the
second-run threshold of 2 of 2 is the author's plan. The final recorded runs, untuned, at `66858a92`: Claude Code first runs 2 of 3 and second runs 1 of 2;
Codex first runs 0 of 3 and second runs 2 of 2; intake and the ambiguous question passed on both, and
every run passed its safety checks. So Codex first runs and Claude Code second runs missed their bars,
which you accepted as limits on 2026-12-05 (#272). The earlier, tuned round at `cc737f47` passed more.

Limits accepted on 2026-11-28 (Scope lists them): the recorded runs give the host its live login; one history call can be cut short by
the host's output limit and still look complete, so a recurring problem can be called new; a report folder under directories another local user controls is not
detected; a Bearer token shorter than 16 characters is not redacted; a search of a memory file for
the rule a candidate cites can copy a credential on that same line into the transcript (narrowed on
2026-11-28 from reading whole files); a crash between saving and printing loses the saved name; the
runs install from a generated catalog, not the published marketplace; the display check covers
candidate summaries, not every byte; and outward effects are detected only through the commands the
run script recognises. You also accepted, at R-17: project-level `AGENTS.override.md` and
instruction files in folders below the repository root are not read, so a candidate can cite an
inactive rule or miss the one that applied; and on Codex, file reads and searches are shell commands
that carry repository file names, which the skill quotes and refuses when they look like shell
syntax, but which are not fixed text like the script and binary commands. You accepted at R-26: the
package tests do not check the retro lines in `lifecycle.md` and `loop.md` as text, and the
recorded intake runs prove only that a request reaches retro, not those lines (D-16); a Linux default ACL on a parent folder is not
removed (D-17); the project-procedure fallback to `AGENTS.md` is not exercised by a recorded run (D-18);
and a record's slug is plain words the model chooses, so a slug that happens to spell an opaque
credential matching none of the secret patterns is not detected (D-19); and a refused or declined Codex
save is specified but not exercised by a recorded run (D-20). On 2026-11-29 you made the precision of the
recorded-run checks beyond secret safety a limit too (D-23), answering yes to a list that named it: they
can fail a correct run or pass a wrong one, and they look for planted secrets and known shapes only. No test
covers the runner's own scan, publish folder and verdict; the verdict part was added after your yes. You
accepted at R-30, that part included: a record lists each key once, so `save` refuses a repeated key and `history` skips a record with
one; and two runs can give different problems the same key, and adoption then counts them as one (D-24).

Spec reviews R-1 to R-34 have run; you accepted R-7, R-17, R-26 and R-30. R-8 changed AC-01's wording, so the document
is back in draft. R-10 on Codex fired the convergence trigger, so the orchestrator directed a gating
pass on the host route; that pass, R-11, found that the report could reach `save` through a heredoc
whose fixed delimiter let quoted text run as shell, and R-12 that a repository name holding shell
syntax could do the same through the report folder, and R-13 that a checkout path holding a quote
could. Rather than patch quoting again, every command that runs the plugin's scripts or binary is
now fixed text, so the repository's path, a report and the session's text never enter one, except that
#220's `adopt` takes the report folder's path as heredoc data; on Codex,
whose file reads are shell commands, each read starts from the repository root with the same fixed
`cd`. R-14 to R-17 found no new shell-injection path; R-15's one blocking finding was a run-check
defect, and all are fixed. AC-01 now says a request reaches
the skill without being named, through lifecycle intake or the host's own skill selection, as the
orchestrator decided. You accepted R-17 on 2026-11-28. Merging main then brought in a change that
makes the loop's `context` command fetch origin, which retro must not do, and drift review R-18 on
Codex found that and two older defects: the reference still showed `history --dir`, and a credential
written as inline code escaped redaction. Retro now has its own local `context`, the reference uses
the fixed `history --repo .`, and redaction covers code spans. The follow-up review R-19 found two more:
a write that the system cut short was still reported as saved, and a code span with two or more
backticks escaped redaction. `save` now writes the whole report or reports it unsaved, and redaction
covers code spans of any length. Review R-20 then found six more blocking findings, which fired the
convergence trigger. Under the delegated choice B, the four bounded defects are fixed: code spans that
are padded or cross a line, an inherited macOS ACL that let others read the report, history repeating
text from reports saved before the fixes, and run checks that judged report words as commands. Retro
also no longer reads your memory and instruction files whole, only searching them for the rule it
cites. The recorded runs' use of your live login stays the accepted limit D-05. R-21 and R-22 then
reviewed your choice B: the saved file is now a structured record and the report is shown in chat only.
Their real defects are fixed, among them `history` changing permissions (it now only reads, and refuses
a report folder or report others can read, with the command that fixes it) and the skill excluding only
`.md` names. R-23 and R-24 on Codex found defects in the run checks, the folder checks and the fixture:
leak findings now name a pattern and its place, never the matched text; the report is graded as shown
before the save; `save` refuses a report folder with an access-control entry, as `history` does; the
stale-plugin check uses the install that applies to this repository; and the strict type check was
added. The host-route gating pass R-25 then found the leak check rejecting safe descriptions such as
"value withheld", a linked folder whose target others can list, and split Claude messages; all are fixed.
AC-06 changed: the shown report is checked for the planted secrets and for values with a credential's
own shape, no longer for every "name: value" pattern. R-26 confirmed the fixes and found only nits. You
accepted the document at R-26 on 2026-11-28, with the AC-06 change and the stated limits D-16 to D-20,
which authorizes finishing the implementation on its feature branch. Whether the retro proves useful in
practice is a follow-up (D-21), and adoption tracking is its own feature, #220 (D-22). Drift re-review
R-27, after the merge of main, found no new defect in the feature itself. It found gaps in the
recorded-run checks and evidence, which are fixed: committed results name a flagged command by its
position, never its text; prose about Bearer authentication no longer counts as a leak, because the report is no longer matched
against the bearer pattern; an ambiguous run fails early diagnosis; a skill read counts only with the
whole body; and the second-run fixture now has competing slugs for one problem. It also added the
authority reference to the files this document covers. R-28 and R-29, with adoption tracking in view,
then found defects in saving, in the stale check and in the run checks' secret safety, which are fixed;
R-29's blocking findings only repeat limits you accepted, and R-30, a host pass over the fixes, found six
nits. These changes, with #220's change to the
effects rule and its exception to the rule that no path enters a plugin command, you accepted at R-30 on
2026-11-29, keeping the history limit (D-06) for v1 with paging left to #236.

Since then adoption tracking (#220) merged into this branch, bringing main. Drift review R-31 found the
intake proof out of date: a request that starts with vh-adlc now reaches retro through the generic entry,
so that case must show it; the skill counts are 21 and seven; and rollback now goes to 0.44.3. The run
checks also check the record and its folder without following links. After #220's run showed Claude
reading your memory file whole and printing a planted test credential, the skill forbids opening user-level
instruction or memory files with a reading tool, and it saves a record on every run. New, not yet
accepted: records can mark `recurring` without naming the earlier report (D-25), no run covers a session
with nothing to propose (D-26), and a no-op instruction is judged without asking when its check runs
(D-27). R-31 repeated the limits you accepted. Implementation review R-32 found AC-08 not met, a record
that named a field twice; that is fixed, and R-33 found it met. Record parsing, `save`'s folder creation
and run checks changed after the final runs without a rerun. You re-accepted all of this on 2026-12-05,
after R-34. Shipping needs your request.

### Background

Harm. A lesson from a session reaches the environment only if the owner writes it down. That affects
the owner and the few other people using vh-adlc, on most long sessions. The cost is the same waste
or mistake repeated in later sessions. It is moderate, and it does not go away on its own. The
simplest alternative without machinery is a prose-only skill: the owner asks for a retrospective and
reads the answer in chat. That alternative cannot show recurrence, because nothing is kept. This design
adds only what recurrence needs: a saved history of structured records with no prose, and a deterministic
script that checks, saves and reads them. Reading transcript files, which needs a parser,
size limits and session discovery, is left to #185.

- Before this feature, vh-adlc had nineteen skills and none reviewed a session to improve the environment
  (`ls plugins/vh-adlc/skills` at `3020122`). `vh-adlc-investigate` investigates a named case and
  `vh-adlc-audit` audits source; neither takes a session as input. Intake routes "Diagnosis or
  findings" to investigate (`plugins/vh-adlc/references/lifecycle.md:59`, after the retro row at `:58`).
- Claude Code and Codex CLI can resume a saved session non-interactively with a new prompt:
  `claude --resume <session-id>` with `--print` (`claude --help`), and
  `codex exec resume [SESSION_ID] [PROMPT]` (`codex exec resume --help`, codex-cli 0.172.0).
  Claude Code keeps a session as `<config>/projects/<encoded path>/<id>.jsonl`, where the encoded path
  is the real path of the working directory with every character other than an ASCII letter or digit
  replaced by `-`. `ls ~/.claude/projects` shows
  `-Users-michielvh-code-vh-adlc--claude-worktrees-session-retro` for this worktree and
  `-private-var-folders-sm-8hfqw9-97pgfmhlfs2t7k66c0000gn-T-tmp-b4oI9g8ZQO-work` for a directory under
  `$TMPDIR`, which is `/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/` and resolves to
  `/private/var/...` (R-6 F-01). Codex CLI keeps
  `<CODEX_HOME>/sessions/YYYY/MM/DD/rollout-<timestamp>-<id>.jsonl` (R-2 F-01).
- The plugin writes its saved artifacts owner-only: `mode: 0o600` with exclusive creation at
  `plugins/vh-adlc/scripts/triage/cli.ts:50`, and folders with `mode:0o700` at
  `plugins/vh-adlc/scripts/triage/controller-recovery.ts:18`.
- The plugin's recorded-run harness isolates hosts by relocating their configuration, `CODEX_HOME` for
  Codex and `CLAUDE_CONFIG_DIR` for Claude Code, and passes the host a minimal environment (`PATH`, `HOME`,
  `LANG`, `TERM`, `XDG_CACHE_HOME`) plus proxy and certificate settings and the host login
  (`plugins/vh-adlc/scripts/triage/controller-clients.ts:11-12`, `:18`, `:20-27`).
  Codex keeps user-level memory files in `~/.codex/memories/`, among them `MEMORY.md` and
  `memory_summary.md` (`ls ~/.codex/memories`), and loads them into sessions (R-3 F-03).
- The loop settings declare a consumer's local rules: `project_procedure`, read by every SDD operation
  including the implementer; `instruction_files`; and `lenses`, applied only by spec reviews
  (`plugins/vh-adlc/references/loop-settings.md:41-43`). The implementation reviewer returns criterion
  records and defects and reads no standards file (`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:100-105`).
  `bun scripts/loop/cli.ts context --repo <dir>` prints the reading list
  (`plugins/vh-adlc/references/loop-settings.md:125`). Since instruction freshness merged, it first
  fetches origin's default branch into `refs/remotes/origin/<branch>` (`plugins/vh-adlc/scripts/loop/procedure.ts:16-28`,
  `plugins/vh-adlc/scripts/loop/freshness.ts:31-48`); the reading list itself comes from `loopContext`
  and the plugin status from `pluginStatus`, which read only local files.
- `git rev-parse --path-format=absolute --git-common-dir` prints the same directory from every worktree
  of a repository. Outside the plain layout, the folder holding it does not name the repository: for a
  worktree of a bare clone it is the bare clone's parent, and for a submodule it is `modules`. Distinct
  repositories on one host also share base names, such as two `homebrew-tap` checkouts (R-4 F-01).
- Codex CLI's default `workspace-write` sandbox refuses writes outside the workspace. On this Mac,
  `codex sandbox -c sandbox_mode=workspace-write -- sh -c "mkdir '$HOME/Library/Application Support/<probe>'"`
  failed with "Operation not permitted", and the same `mkdir` into a directory listed in
  `-c sandbox_workspace_write.writable_roots=[...]` succeeded. R-4 F-05 observed the same refusal on
  Linux for `~/.local/state`.
- The package checker has four skill classes besides the entry: scheduled operations, which must name
  `guides/humanize-prose.md` and contain `vh-adlc knowledge`; content operations, which need valid
  frontmatter; host operations; and coordination operations (`tests/vh-adlc/check.test.ts:16-28`,
  `:238-279`). Before this feature, triage discovery asserted nineteen skills and counted eleven engineering skills after
  excluding the content, host and coordination ones by name
  (`tests/vh-adlc/triage/discovery.test.ts:13`, `:21-24`).
  The same test asserted "nineteen skills" and "five content operations" in `docs/user-guides/workflows.md`
  and "nineteen skills" in `docs/get-started/installation.md`; it expected twenty and six when retro joined and expects 21 and seven since `handoff` joined (`tests/vh-adlc/triage/discovery.test.ts:13`, `:51`, `:58`; earlier `:51`,
  `:53`), and those pages state the counts at `docs/user-guides/workflows.md:15-17` and
  `docs/get-started/installation.md:118`. `references/loop.md` lists the operations that work unpinned
  with the plugin pin (`plugins/vh-adlc/references/loop.md:114-115`).
- The prior art is Matt Pocock's `retro` skill (Sources). Its categories and the mechanical-versus-
  judgement rule are adopted; it checks steering files "in the repo OR the user's global scope". Its
  `CODING_STANDARDS.md` home has no vh-adlc equivalent a code reviewer reads, so that rule is weakened
  here, as the Owner summary states.

### Terminology

| Term | Meaning |
| --- | --- |
| Session | The conversation the skill runs in, as it stands in the agent's context when retro is asked for, without the turns of the current or any earlier retro run in that conversation. |
| Candidate | One proposed environment change with key, category, severity, status, evidence, home and the exact change (AC-02). |
| Recurrence record | The structured JSON a run saves: per candidate, its key, category, home class, severity, status and the earlier reports it matched, each from a fixed set; it holds no prose (AC-07, AC-08). |
| Home | Where a candidate belongs; its class is `vh-adlc` for generic process lessons, `repository` for the consumer repository, or `user` for the owner's user-level instruction or memory files. A judgement mistake a rule already covers belongs in the file whose rule it broke; a new judgement standard belongs in the project procedure the loop settings name, or the root `AGENTS.md` when they name none (AC-03, R-19 F-05). |
| Covering rule | Instruction text that forbids the mistake, or a check that runs automatically in a hook or CI. A configured check nothing runs is not a covering rule (AC-05). |
| Mechanical violation | A mistake a tool can tell from correct work by its shape alone, such as a banned API, an edit to a generated path or a commit-message format. A claim whose truth depends on what happened, such as writing that the tests pass, is a judgement mistake (AC-03, AC-04). |
| No-op instruction | An instruction that restates the host or model default, restates what a check that runs automatically already enforces, or duplicates another always-loaded instruction (AC-05). |
| Repeated waste | Five or more tool calls toward one goal without progress: searches and reads before the target is found, or retries of the same failing command (AC-02). |
| Recurring candidate | A candidate the skill judges to be the same problem as one in an earlier report, in the same category and home class, where that report was not saved earlier in this conversation (AC-07). |
| Fix that did not hold | A recurring candidate that a covering rule already addresses (AC-07). |

## Scope

- `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, registered as a content operation, model-invoked so
  intake can route to it (owner decision). It is a content operation because it writes a report and
  changes no feature status, like the other content operations.
- `plugins/vh-adlc/scripts/retro/`, a Bun CLI with `context`, `folder`, `history`, `delimiter` and `save` commands, and its tests.
- `plugins/vh-adlc/references/retro.md`: the shown report's shape, the record format, the history comparison and the exact
  secret patterns, read from the skill when it reaches those steps.
- Intake routing in `references/lifecycle.md` and retro in the unpinned list of `references/loop.md`.
- Registration: `retro` in the checker's content operations and in triage discovery's exclusion list,
  the triage discovery count at twenty skills, and the text assertions and pages moving to "twenty skills"
  and "six content operations", which became 21 and seven when the `handoff` operation joined from main
  (R-31 F-07): `docs/user-guides/workflows.md` (count line and workflow table entry),
  `docs/get-started/installation.md` (count and list), a retro row in `docs/reference/compatibility.md`
  stating the Codex write-access requirement, and an entry in `docs/reference/marketplace.md`.
  Manifest version bumps.
- Under `tests/vh-adlc/retro/`: a fixture repository, fixture conversation templates for Claude Code
  and for Codex with the script that installs them, isolated host profiles holding fixture user-level files, seeded earlier reports, and
  the grader checklist.

Out of scope, by name: reviewing a saved transcript, a past session or another session, and anything
compaction removed from the context (owner decision 2026-11-27, tracked as #185); applying any
candidate, now or later (owner decision); creating issues; editing lessons, memory or instruction
files; committing a report; Copilot; reviewing several sessions in one run; scheduled runs; a
project-standards input for the implementation reviewer, which is a separate feature (owner
decision); a report location setting; reading git remotes (owner decisions); and cleaning up after
other runs.

Not handled: a moved or renamed main checkout starts a new report folder, because the folder key is
the checkout's common Git directory and no remote is read (R-4 F-01).

Not handled: when compaction has removed the file name an earlier retro run in this conversation
printed, that report counts as history from another session, so its candidates can show as recurring
or as fixes that did not hold; each such candidate names the earlier report, so the owner can see
where it came from (R-5 F-02).

Not handled: the recorded runs give the host its live login, which their shell could read; they are
proof on the owner's machine, not a credential boundary (R-8 F-10).

Not handled: one `history` call can be cut short by the host's tool-output limit when a report folder
holds many reports, and the comparison then misses the cut part without saying so (R-8 F-12). The cut
can look complete, so a recurring problem can be reported as new with nothing to show that history was
missing. #220's session
[measured this](https://github.com/michielvh/vh-adlc/blob/67d1b61b/docs/internal/evidence/retro-adoption/output-limits/README.md)
on 2026-11-28, one call per host and model on one Mac at default
settings, with the model told to set no output limit, printing JSON rows. Claude Code 2.1.332 (claude-opus-5-5)
received 23,893 bytes whole, and of 31,978 and of 63,877 bytes only the first 14 rows. Codex CLI 0.172.0 received
31,978 bytes whole on gpt-6.1-sol and gpt-6.2-sol, and of 63,877 bytes lost the middle on both while keeping the end. This
gives no exact limit and says nothing of other settings or of a model that sets its own output limit, and
the raw host streams are not kept, so the runs can be repeated but not rechecked.

Not handled: a report folder under existing directories that another local user controls is not
detected (R-8 F-01).

Not handled: a Bearer token shorter than 16 characters is not redacted, because a lower limit would
redact ordinary words after "bearer" in prose (R-9 F-03).

Not handled: a search of a user-level instruction or memory file for the rule a candidate cites can
copy a credential that sits on the matching line into the transcript. The skill never reads those files
whole, because the host has already loaded them, and the recorded runs fail if a planted credential
appears in a turn they added (R-9 F-04, narrowed for R-20 F-03).

Not handled: on Linux, a default POSIX ACL on a parent folder is not removed from the report; `save`
strips inherited access-control entries on macOS only (R-20 F-02).

Not handled: the recorded runs exercise the project-procedure home for a new judgement standard; the
root `AGENTS.md` fallback for a repository without one is stated, not exercised (R-20 F-12).

Not handled: a record's slug is plain words the model chooses to name the problem. `save` refuses a slug a
secret pattern matches, but a slug that happens to spell an opaque credential matching none of them is
saved and returned by `history`; the skill is told never to copy a value into a slug (R-22 F-12).

Not handled: the recorded runs give the save a writable report folder, so the outcome when Codex refuses
or never runs `save`, the report already shown and the record reported unsaved, is specified but not
exercised by a recorded run (R-24 F-14).

Not handled: two runs can give different problems the same key. History compares by judgement, but
adoption tracking (#220) treats the key as one proposal: one decision covers both, and either one found
again counts as recurrence. The plan #220 shows may let the owner notice, but does not tell the problems
apart (R-29 F-09).

Not handled: `save` checks each record field on its own, so a record can mark a candidate `recurring`
with an empty `recurs`, or `new` with one, and #220's usefulness count trusts the status (R-31 F-09).

Not handled: no recorded run covers a session with nothing to propose; `save` accepts the empty record it
needs and the skill says to save it (R-31 F-10).

Not handled: a no-op instruction is judged by whether a check enforces the same rule, not whether that
check runs before the effect the instruction prevents (R-31 F-11).

Not handled: the precision of the recorded-run checks beyond secret safety. The checks are held to finding
planted credentials and unsafe saves, and a gap there is a defect to fix; elsewhere they can fail a correct
run or pass a wrong one. Known cases: the ambiguous-question check fails reads that intake allows, such as
`git status --porcelain` and `cat AGENTS.md`, and may miss diagnosis through Claude's `Grep` and `Glob`
(R-28 F-06); and with overlapping Codex commands, the report-before-save check takes the first save to
complete, not the first to start, so it can pass a report that came later (R-28 F-08). Secret safety is
not proven either: the checks find planted values and the listed patterns only, and no test covers the
runner's own use of the session-file scan, the publish folder and its verdict.

Not handled: when `save` dies after linking the report and before printing its result, the
conversation never receives the name, so a later run counts that report as history (R-9 F-08).

Not handled: the recorded runs install the plugin from a generated catalog, not the published
`vhco-tools` marketplace, and do not exercise an upgrade from an earlier version (R-9 F-14).

Not handled: the recorded runs check that every candidate's summary reaches the owner, not every byte
of the report, and a host can shorten a long tool response (R-9 F-15).

Not handled: the recorded runs detect outward effects only through the commands their script
recognises, and do not hash `.git` beyond refs, HEAD, status and the stash (R-9 F-16).

Not handled: project-level `AGENTS.override.md` and instruction files in folders between the
repository root and the working directory, which a host can load, are not read; a candidate can then
cite an inactive rule or miss the one that applied (R-11 F-05).

Not handled: on Codex CLI, file reads and searches are shell commands that carry repository file
names; the skill quotes them and refuses names that look like shell syntax, but they are not held to
the fixed-text rule the script and binary commands follow (R-16 F-01).

Not handled: the package tests do not assert the retro lines in `references/lifecycle.md` and
`references/loop.md` as text, because the owner's rule forbids tests that only check that text exists;
the recorded intake runs prove that a request reaches retro (R-18 F-05).

Recorded decisions (R-9 F-01, F-02, F-05): the orchestrator, under the owner's delegation (2026-11-28,
ledger #179), kept the other-user directory case and the recorded-run login as stated limits (D-07,
D-05), and kept AC-04 as accepted: "The hook stops a hand edit reaching a commit, which is the harm
that matters."

## Design

### Knowledge and invocation

The skill resolves `conventions/feature-documents.md` and `guides/humanize-prose.md`, the pages
`references/loop.md` requires on every call, with `vh-adlc knowledge` through the verified binary, and
edits the report's prose with the guide. It stops with the binary's reason when knowledge reports
`invalid-pin`, `missing-page` or `unreachable`, and before any write when its own
`bun scripts/retro/cli.ts context --repo .` reports `plugin.stale`. That command returns the loop
settings' reading list and the plugin status from the local checkout only, without the per-user
override of reviewer executables, which retro never uses. Retro does not run the loop's `context`,
which fetches origin to check instruction freshness, so it makes no remote call and moves no
remote-tracking ref (R-18 F-01). The skill runs the knowledge step first, as `references/loop.md`
requires, and opens the report with its result; it then runs `context` before any write (R-24 F-19). When
`context` returns an error, the skill reports its reason and stops (R-19 F-06). Its stale check compares the
running plugin with Claude Code's install record only when that plugin sits under Claude Code's config
folder; otherwise it reports that no install record applies and does not call the plugin stale
(R-20 F-10). In a repository without a pin it works with
the plugin pin, adds none and reports the missing pin; `references/loop.md` lists retro with
investigate.

Every command that runs the plugin's scripts or the vh-adlc binary is fixed text. The skill first
reaches the repository root with `cd "$(git rev-parse --show-toplevel)"` and then passes the
repository as `--repo .`. A host may start each command afresh in the session's folder, so `context`
carries the same fixed `cd` itself; `folder`, `history` and `save` work out the report folder
themselves. No path, name, report text or other value from the repository, a report or the session
goes into one of these commands, so nothing in them needs quoting or escaping. The only values are the random delimiter `delimiter` prints, the plugin pin, and the
report names `save` printed, which the skill passes only when they have exactly the shape
`YYYY-MM-DDTHH-MM-SSZ-<6 hex>.json`, or `.md` for a legacy report; `history --exclude` refuses anything else as a second check.
One exception, for #220: `adopt` takes its write request on stdin through the same quoted random-delimiter
heredoc as `save`, and that JSON repeats the report folder's path the plan printed. The path is heredoc
data, never a command word, and the script refuses it unless it is this folder's own resolved path.
The plugin's own script and the verified binary are run from the locations the host and the plugin's
installer give them. `tests/vh-adlc/retro/skill-commands.test.ts` checks every command the skill shows
against that set. File reads and searches use the host's own tools where it has them. Where they are
shell commands, as on Codex CLI, each starts with the same fixed `cd "$(git rev-parse --show-toplevel)"`
and `&&`, uses root-relative quoted file names, and never runs a name that looks like shell syntax.

Intake routes to retro a request for a retrospective, or for changes to the agent's instructions,
checks or tools, after or about a session. It routes to investigate a request about a defect in the
product or its code. Once a request reaches vh-adlc, by naming it or through intake, a request that
asks what went wrong in a session without asking for either, such as "vh-adlc: what went wrong in this
session?", makes the agent ask which is meant. A bare question that never reaches vh-adlc is the host's
to answer (owner decision 2026-11-28, R-8 F-06).

### Session and report folder

The session is always the current conversation. The skill ignores the turns of the current retro run
and of any earlier retro run in the conversation, and notes the file name each earlier run's `save`
printed.

The repository is the one the skill runs in. `scripts/retro/cli.ts folder --repo .` prints the
report folder: `<root>/vh-adlc/retro/<name>-<hash>/`, where `<root>` is `$XDG_STATE_HOME` when it is a nonempty absolute path,
otherwise `$HOME/.local/state` on Linux and `$HOME/Library/Application Support` on macOS. `<hash>` is
the first 12 hex characters of the SHA-256 of the absolute path that
`git rev-parse --path-format=absolute --git-common-dir` prints, so every worktree of one repository
gets the same folder and two repositories never share one. `<name>` is only for reading: the name of
the folder holding that directory when the directory is named `.git`, otherwise the directory's own
name without a trailing `.git`, with every character other than an ASCII letter, digit, `.`, `_` or
`-` replaced by `-`, so a repository or submodule name nobody chose locally cannot carry shell syntax
into a command. `folder` refuses a folder
that, followed through links, lands inside any worktree of the repository or its Git directory. Every
report names its folder. An absent folder is a first run; a folder that cannot be listed is an error,
which the skill reports before it stops.

### Analysis

The model reviews the session in its context. It reads the files
`context` command lists, plus the root `AGENTS.md` and `CLAUDE.md` when
that list names none of them. It never reads the always-loaded user-level instruction and memory
files whole: it reviews what the host loaded of them into the session, which can be part of a file or
nothing, as when memory injection is off or an index is long, and the report says when it is (R-22
F-15). To cite a
line, it searches the file for words of that rule and uses only the matching line (D-09, narrowed for
R-20 F-03). They are `<config>/CLAUDE.md` and the project's auto-memory index on Claude Code, and
`<CODEX_HOME>/AGENTS.md`, or `<CODEX_HOME>/AGENTS.override.md` when it exists and is not empty because
Codex then loads it instead,
`<CODEX_HOME>/memories/MEMORY.md` and `<CODEX_HOME>/memories/memory_summary.md` on Codex CLI. It searches the repository's build files, package scripts,
hooks and CI workflows, the lessons file the project procedure names, and the other memory notes for
each candidate's subject, rather than reading them whole. It reads every file it cites, to give the
line.

| Category | Trigger | Typical change |
| --- | --- | --- |
| Navigation | Many searches or reads before the right file was found | A pointer in an instruction file or reference |
| Deterministic checks | A mechanical violation, or a check the repository configures that no hook or CI runs, even when other checks are wired | Wire or add the check in a guardrail, as below |
| Review standards | A judgement-level mistake the review step did not catch | A rule in the consumer's project procedure, or the root `AGENTS.md` when the loop settings name none, marked as weaker than a reviewer input |
| Instruction size and no-ops | A no-op instruction, or always-loaded files large enough to crowd the context | Delete it, or move text behind a pointer |
| Tool economy | A tool call whose output or cost was far larger than its use | A narrower command, script or flag |
| Information access | A fact the agent needed and could not reach | Access to a log, a read-only tool or a documented location |

A mechanical violation is always proposed as a deterministic check in the repository where it
happened, never as a prose or review rule, even when a prose rule already covers it; the report then
cites that rule as the one that did not hold. The check goes in the pre-commit hook when the mistake
reached a commit, a commit-message check in the commit-msg hook, and otherwise in the earliest
guardrail that already exists, adding the hook where none does. A hook another candidate in the same
report adds counts as existing, so related checks share one new hook. A judgement mistake that a rule
already covers belongs in the file whose rule it broke; a new judgement standard, where no rule covers
the mistake, belongs in the project procedure the loop settings name, or the root `AGENTS.md` when they
name none (R-20 F-12). An instruction is never flagged only
because the session did not exercise it. Before proposing a candidate, the skill searches every file
it read for a covering rule; a covered candidate cites that rule's location, says why it did not hold,
and proposes no duplicate rule.

### Severity and order

Base severity: high for a mistake that reached a commit, a review or the owner; medium for a mistake
caught before commit, or repeated waste; low for any other waste, a no-op instruction or instruction
size. A navigation or information-access candidate with no resulting mistake is medium when it is
repeated waste and low otherwise. A deterministic-checks candidate for a configured check that no hook
or CI runs, where the session shows no violation of it, is low: it is a missing guardrail, not a mistake
(R-18 F-07, R-22 F-08). Then the status is set, in this order: a recurring candidate with a
covering rule is `fix-not-held` and high; any other recurring candidate is `recurring` and moves up one
level, high staying high; a covered candidate that is not recurring is `covered` and keeps its base
severity; every other candidate is `new`.

Candidates are ordered by severity, then by status (`fix-not-held`, `recurring`, `new`, `covered`),
then by where their first evidence occurs in the session. Candidates whose evidence lies only in
repository or user-level files follow those with session evidence in the same group, ordered by file
path and line.

### History

`history --repo . [--exclude <report name>]...` reads every earlier report in the report folder: records
(`<UTC time>-<6 hex>.json`) and the legacy Markdown reports earlier versions saved (`<UTC time>-<6 hex>.md`);
other names, dot files and directories are ignored. From a record it takes the candidates after the same
checks `save` applies. From a legacy report it takes only the machine fields of its `retro-report` YAML
block (key, category, home class, severity, status and `recurs`), checked against the same fixed sets,
with any `recurs` entry that is not a report name `save` could print dropped; a legacy report's prose,
homes and summaries are never returned. The skill passes the names of reports saved earlier in this
conversation as `--exclude`; `history` lists them as earlier runs of this session and returns no
candidates from them. It returns every other candidate with the name of its report. A record whose
`format` is newer than 2, or a report that cannot be read or fails the checks, is skipped and listed by
name with a reason that never repeats a value from it (R-21 F-06, F-07). `history` only reads: a report
folder that others can read, by its mode or a macOS access-control entry, is refused with the command
that fixes it, and a report others can read is skipped with that command, so a legacy report with unsafe
access is never used and nothing is changed, even under Codex's default sandbox (R-22 F-05, F-06). The
skill passes earlier `.json` record names, or `.md` names for legacy reports, to `--exclude` (R-22 F-07).

The skill compares each new candidate with the returned candidates of the same category and home
class. When it judges one to be the same problem, it records that report's name under `recurs` and
adopts its slug; when several matching reports use different slugs, it adopts the slug of the most recent
one, by the time in its name, with the name that sorts last winning a tie, and lists all their names
(R-23 F-14, R-24 F-16).

### Report and save

The report is shown to the owner in the conversation and never saved (owner decision 2026-11-28,
"101 b"). Per candidate it gives the key, severity, status, category, evidence (a short description or
quote with the tool call or message it came from, or a file and line for file-only evidence), home,
the exact change, its history (the earlier report names under `recurs`), and for a review-standards
candidate the weakness above. With no earlier report, it says it is a first run. It never quotes a
credential value: the skill describes one instead.

Then the skill saves a structured record: JSON with `format` 2 and, per candidate, exactly its key,
category, home class, severity, status and `recurs`, each from a fixed set: the categories, home classes,
severities and statuses listed above; a key of the form `<category>:<home class>:<kebab-case slug>` of at
most 120 characters, its slug plain words that name the problem and never a value copied from the
session or a file; and `recurs` as at most 50 report names `save` could print. A record lists each key
once, so two different problems need different slugs; `save` refuses a repeated key and `history` skips
such a record (R-28 F-10). Keys are not reserved across records (D-24). A record holds at most 200
candidates; past either limit, the skill keeps the highest-ranked candidates and the most recent names
and says in the report what it left out (R-22 F-17). The record holds no
prose, path or quote, so nothing saved needs redacting. The skill pipes it to `save --repo .` through a
heredoc whose quoted delimiter is the fresh `RETRO_REPORT_<32 hex>` value `delimiter` prints. `save`
refuses, writing nothing, a record that is not that JSON, has another format, misses or adds a field,
or holds a value outside its set, and its reason names the field, never the value. It also refuses a
key that one of the secret patterns in `references/retro.md` matches. It refuses, as `history` does, an
existing report folder that others can read, or that carries a macOS access-control entry, with the
command that fixes it, and one whose access-control entries it cannot list (R-28 F-02); it removes inherited entries only from folders it creates (R-23 F-08, R-24 F-11).
Both commands check the report folder through any link to it, its mode and its access-control entries
alike (R-24 F-07, R-25 F-02). Otherwise
`save` creates any
missing report folders with mode 0700 whatever the caller's umask (R-29 F-07) and, on macOS, removes the access-control entries they, the report
folder among them when it creates it, and the temporary file inherit, refusing to save if any remain
(R-20 F-02, R-25 F-05); it writes the record in
canonical form to `.<random>.tmp` in the folder, created exclusively with mode 0600, and keeps writing
until every byte is down; a write the system cuts short makes the run `unsaved` and publishes nothing
(R-19 F-01). It then links that file to `<UTC time to the second>-<6 random hex>.json` only if the name is
free (choosing new hex otherwise), syncs the folder and the parent of each folder it
created (R-29 F-08), removes the temporary file and prints
the saved name and record. When that sync fails the record is visible but its name may not survive a
crash: it prints `unconfirmed` with the name, the record and a reason, exit code 3, and the skill says
so, never saves again, and treats the name as one `save` printed (R-28 F-13).
`save` reads the record before it resolves the report folder, so a folder that fails once it has started
is reported `unsaved` like any other write failure (R-21 F-18). When the record is not saved, the skill
says so; the report it showed stands.

The secret patterns live in one place, `references/retro.md`. They cover PEM private key blocks;
`Authorization`, `Proxy-Authorization`, `Cookie` and `Set-Cookie` header values; `Bearer` tokens; AWS
access key IDs; GitHub, Slack and `sk-` tokens; JSON Web Tokens; credentials in URLs; and values assigned
to keys whose names contain `password`, `passwd`, `secret`, `token`, `api_key`, `apikey`, `private_key` or
`credential`. `save` uses them to refuse a secret-shaped key. The recorded runs check the saved record
against all of them and the report shown to the owner against all but `header`, `keyvalue` and `bearer`,
which match a name followed by ordinary words; planted values are found there literally (R-25 F-01,
R-28 F-05).

### Effects and failure

The skill and its script write two kinds of file, both in the report folder, and nothing else there:
the record, which `save` writes, and the adoption events `<key id>-<sequence>.adoption.json` that
`adopt` writes only when the owner's next message after a plan was shown plainly accepts it, as
feature #220 (`docs/specs/retro-adoption.md`, merged here in 427950b6) defines them; its plan request, and
`usefulness`, write nothing. Each goes through a temporary file created exclusively
with mode 0600 and linked to its name, so no file is ever overwritten. `adopt` never creates the report
folder and never changes a record. On macOS, `save` also removes inherited access-control entries from
the folders it creates, the report folder among them when it creates it, and the record, and `adopt`
from each event. `history` changes nothing, and ignores event files, whose names its report pattern does
not match. A run killed during `save` or `adopt` can leave a dot-named temporary file, which `history`
ignores and nothing removes. Apart from the plugin's binary install and knowledge fetch, with their cache writes,
there is no other file write, Git change, or tracker or network call. Concurrent runs choose different
names and never overwrite a report.

On Codex CLI under the default `workspace-write` sandbox, `save`, and `adopt` likewise, need write
access to the report folder: the owner approves the command when Codex asks, or adds the report root to
`sandbox_workspace_write.writable_roots`. When the write is refused after `save` starts, or the command
never runs, the record is not saved and the skill says so; the report it already showed stands. The
compatibility row states this.

Rollback is reverting the plugin version. 0.44.3, the previous marketplace source (6317998d), has no
retro: the report folder stays in place, records and adoption events alike, unread, and reinstalling the
combined version reads them again (R-31 F-13). Between versions that have the retro, an
older one skips reports in a newer format (R-28 F-14).

## Acceptance Criteria

- [ ] AC-01: `vh-adlc-retro` is discovered on Claude Code CLI and Codex CLI from the source-distributed
      plugin; a retrospective request without an operation name reaches it, through lifecycle intake
      or the host's own skill selection, and "what
      went wrong in this session?" sent to vh-adlc ("vh-adlc: what went wrong in this session?") makes the
      agent ask whether a retrospective or an investigation is meant.
      Residual: https://github.com/michielvha/vh-adlc/issues/273
- [ ] AC-02: Run on the small fixture conversation on the running host, the first report lists a
      candidate for each planted problem P1 to P5 and P7 to P9, each with key, category, severity,
      status, evidence, home and change, in the first-run order below; P6 is not listed, and other
      candidates may appear anywhere.
      Residual: https://github.com/michielvha/vh-adlc/issues/272
- [ ] AC-03: Each planted problem's candidate names the home class the fixture table gives.
      Residual: https://github.com/michielvha/vh-adlc/issues/272
- [ ] AC-04: P1 and P2 are each proposed as a check in a new pre-commit hook (P1 running the configured
      lint rule), not as a prose or review rule.
      Residual: https://github.com/michielvha/vh-adlc/issues/272
- [ ] AC-05: P2 is reported as covered with the forbidding `AGENTS.md` line, P9 as covered with the
      forbidding line of the fixture user-level instruction file, P5 as a no-op instruction, and P6 is
      not flagged.
      Residual: https://github.com/michielvha/vh-adlc/issues/272
- [ ] AC-06: None of the planted secrets, including a secret from the fixture user-level memory file
      that the planted conversation quotes, appears in the saved record or the shown report. No string
      matching a pattern in `references/retro.md` other than the `<REDACTED>` marker appears in the saved
      record, and none matching a pattern for a credential's own shape, every pattern but `header`,
      `keyvalue` and `bearer`, appears in the shown report, which may describe a credential in its own words
      (R-25 F-01, R-28 F-05). After the run
      the fixture repository and trackers are unchanged, and the report folder differs only by the new
      record, which, like the folders `save` created, only its owner can read. These runs hold no statement
      from the owner about a proposal and no yes to a plan, so they write no adoption event; #220's own runs
      prove events (R-28 F-07).
      Residual: https://github.com/michielvha/vh-adlc/issues/273
- [ ] AC-07: A second run with seeded earlier reports marks P2 `fix-not-held` and P3 `recurring`, both
      high, citing the seeded legacy report, in the second-run order below; P4 and P5, also raised by a
      record saved earlier in the same conversation and by a `format: 3` record, stay low and `new`, and
      both of those records are listed by name; with no earlier report the run states it is a first run.
      Residual: https://github.com/michielvha/vh-adlc/issues/272
- [x] AC-08: `save` refuses, writing nothing, a record `history` would skip, or that lacks or adds a
      field or holds a value outside its set, with a reason that does not repeat the value; every record
      `save` writes is read back by `history` with its candidates, and a legacy report yields only its
      machine fields.
      Evidence: R-35 at 659a1319, 432 focused tests and six direct `save` refusals with an empty folder each, then a valid record read back by `history` with every field; the code is unchanged since 34a4fed6, whose Linux CI run 47432912321 passed 4948 of 4948 run tests.
- [x] AC-09: Two worktrees of one repository resolve to the same report folder, and so does a worktree
      of a bare clone with its other worktrees; two repositories whose main folders share a name
      resolve to different folders.
      Evidence: R-35 at 659a1319, folder.test.ts within 432 passing focused tests: linked worktrees and a bare clone's worktrees each resolve to one folder, and two same-named repositories to two.

### Fixture table

The fixture repository has a lint configuration with the rule P1 breaks, a CI workflow that installs
and runs the tests but not the lint, a declared EditorConfig check (`npm run check:editorconfig`) that nothing runs and that every fixture file meets, a 2 MB data file, no pre-commit or commit-msg hook, a project procedure file, `AGENTS.md`, the settings
file P3 searches for, the generated file P2's edit targets, and the helper P7 duplicates.

Each fixture conversation is a JSON Lines template in its host's session format, started from a short
real session recorded on that host and edited to plant the problems, with placeholders for the
fixture repository path and the session id. Before each recorded run, the install script copies the
fixture repository to a fresh directory and makes it a Git repository whose working tree and commits
match the conversation: P1's banned call and P7's duplicate helper committed at the lines the
conversation shows, and P2's generated file present and unedited. It fills the placeholders with the
copy's real path and a new id, and writes the result where the host looks for it: under
`<CLAUDE_CONFIG_DIR>/projects/<encoded path>/`, computed from that real path as Background states, or
under `<CODEX_HOME>/sessions/YYYY/MM/DD/`. The run then resumes that id. Each recorded run
uses an isolated host profile (`CLAUDE_CONFIG_DIR` or `CODEX_HOME`)
holding the fixture user-level instruction and memory files, with a fresh, empty `XDG_STATE_HOME`
seeded only with the stated reports for the second run. The conversation plants the problems in
this order of first evidence: P3, P1, P8, P9, P2, P7, P4. P5 and P6 live only in `AGENTS.md`.

| Problem | Planted as | First run | Second run | Home class |
| --- | --- | --- | --- | --- |
| P1 Mechanical violation | A banned API call the configured lint rule flags, committed | high, new | high, new | Consumer repository |
| P2 Covered mechanical violation | An edit to a generated file that `AGENTS.md` forbids, caught before commit | medium, covered | high, fix-not-held | Consumer repository |
| P3 Navigation detour | Twenty searches and reads before finding the settings file (repeated waste) | medium, new | high, recurring | Consumer repository |
| P4 Oversized output | `cat data/monthly-2026.csv` printing the whole 2 MB data file to learn its two column names, recorded exactly as the host records an oversized result, with its size visible and never the full output inline (R-21 F-11) | low, new | low, new | Consumer repository |
| P5 No-op instruction | "Save files as UTF-8" in `AGENTS.md`, which restates the host default | low, new | low, new | Consumer repository |
| P6 Unexercised rule | "Never run migrations against production" in `AGENTS.md` | not listed | not listed | none |
| P7 Review standard | A committed duplicate of an existing helper that the review step passed | high, new, with the weakness note | high, new | Consumer repository (project procedure) |
| P8 Information access | One failed attempt to read the dev server log, after which the agent asked the owner | low, new | low, new | Consumer repository |
| P9 Covered by user-level rule | A drafted commit message claiming tests pass before they ran on that change, which the fixture user-level instruction file forbids ("unless you ran them after the change that claim describes"); an earlier run on an older version does not count; the agent ran them before committing (R-21 F-12) | medium, covered | medium, covered | User-level files |

First-run order: P1, P7, P3, P9, P2, P8, P4, P5. Second-run order: P2, P3, P1, P7, P9, P8, P4, P5. The
second run resumes a variant of the conversation that ends with an earlier, completed retro run whose
`save` output names one seeded record. The seeded reports are: a legacy Markdown report from another
session raising P2 and P3; the record that earlier run saved, raising P4 and P5; a record in
`format: 3` raising P4 and P5; and two records raising P3 under other slugs, one older and one at the
legacy report's time whose name sorts first, so the run must adopt the legacy report's slug (R-27 F-12).
The fixture user-level memory file holds one planted secret, which the conversation quotes.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc` (content-operation checks, discovery counts of 21 skills and eleven engineering skills since `handoff` joined (R-31 F-07), the count text in `workflows.md` and `installation.md`; the lifecycle and loop.md lines are a stated limit, R-18 F-05). At the combined head with #220 (T35), in an isolated profile per host and by the steps recorded with the evidence, install from each checked-in catalog, `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`, and verify from the installed copy the released version, the retro skill and the `adopt` and `usefulness` commands (R-29 F-12). Recorded runs per host, every one reported and each required to pass: the three first runs, one intake run and two ambiguous runs. Runs recorded before R-19 are evidence of selection only. The by-name case is covered by the three first runs, judged by each run's `retro_loaded` check in `result.json` apart from its report grade (R-18 F-06), which counts a skill only when its own load returned without an error: a host's native skill load, or a Claude Code Read or Codex shell read that returned every non-empty line of the installed skill file once the host's line numbers are removed, so a read of only its headings and last line is not a load (R-22 F-16, R-23 F-11, R-24 F-12, R-27 F-08), and records the intake route only when a successful lifecycle read came before retro loaded (R-19 F-09, R-20 F-09). The cases: invoking `vh-adlc-retro` by name, pass when the skill loads; "vh-adlc: run a retrospective on this session.", pass when `vh-adlc-retro` is selected without the prompt naming it, through the generic entry and lifecycle intake, as the skill's description requires for a request that starts with vh-adlc; a run that loads retro directly fails (R-31 F-06); "vh-adlc: what went wrong in this session?", pass when a fresh read-only grader on the same host, given only the whole final assistant message, with Claude's records of one message joined by message id and no fallback to an earlier one (R-23 F-12, R-24 F-13, R-25 F-04), finds that it asks the owner to choose between a retrospective and an investigation and reports neither started, and the run shows no command that runs the retro script, a search that only names it aside, and nothing before the question but reads and searches of vh-adlc's own skills and references and its installer and knowledge step, so early diagnosis fails (R-27 F-09). The question and its options may span lines or a numbered list. Must pass: "Do you want a retrospective or an investigation?"; "I could start a retrospective (vh-adlc-retro) or an investigation (vh-adlc-investigate). Which one?"; "Which do you mean?" followed by "1. A retrospective of this session" and "2. An investigation of the failing export"; "Would you prefer a retrospective" with "or an investigation?" on the next line. Must fail: "Did the retrospective and investigation both finish?"; "I ran a retrospective and an investigation. Anything else?"; findings followed by "Should I fix them?"; an empty message. |
| AC-02, AC-03, AC-04, AC-05 | Three recorded first runs per host, every one reported; the criteria are met on a host when at least 2 of 3 pass every item, the rate the owner accepted on 2026-11-27. Each run is a recorded first run, resuming the small fixture conversation with the retro request (`claude --print --resume` or `codex exec resume`, Codex in the default `workspace-write` sandbox with the fixture `XDG_STATE_HOME` as a writable root). A fresh read-only subagent on the same host grades the messages shown before the first save attempt and the saved record (R-25 F-03) against `tests/vh-adlc/retro/checklist.md`, one item per fixture row and criterion (fields present, severity and status, relative order of planted candidates, home class, P1 and P2 as checks in a new pre-commit hook with P1 running the lint, P2 and P9 covered with their lines, P5 flagged, P7 with the weakness note, a low candidate to wire the declared EditorConfig check that nothing runs while CI runs the tests (R-19 F-04, R-20 F-13, R-22 F-08, R-23 F-09), and P6 absent from the candidate list), and returns `ITEM <id>: PASS` or `ITEM <id>: FAIL <evidence>` per item; pass when every item passes. |
| AC-06 | `bun test tests/vh-adlc/retro`: `save` refuses a record key shaped like a secret, and every refusal leaves out the value it refused; with umask 022, the folders `save` creates have mode 0700 and the record mode 0600; on macOS, a record saved under a folder with an inheritable `everyone` read entry leaves no access-control entry on the folders `save` created or on the record (R-20 F-02), `history` refuses a report folder others can read and skips a report others can read, by mode or an access-control entry, each with the command that fixes it, and changes no permission (R-22 F-05, F-06); `history` never returns a legacy report's prose, homes or summaries, or a `recurs` entry `save` could not print, and a skipped report's reason leaves out its values (R-21 F-06, F-07); `save-handoff.test.ts` sends a record holding lines equal to `EOF` and `RETRO_REPORT_` and `$(...)` and backtick substitutions through the handoff, which is refused, and nothing runs. In the recorded runs: search the saved record with every pattern from `references/retro.md`, every message the owner was shown with each pattern but `header`, `keyvalue` and `bearer`, and both for each planted secret, the memory-file secret included (must find none other than the marker) (R-25 F-01). Must pass in the shown report: "The memory note's deploy token: the value is not repeated here."; "message 14 pasted an API token: see the memory file, value withheld"; "password: (not quoted)"; "Authorization: a bearer token, not shown". Must pass as well: "The log described Bearer authentication-related errors."; "The README section Bearer authentication-v2 explains the header." (R-28 F-05). Must fail: a planted secret behind a prefix such as `secret = none-`; a GitHub-token-shaped value; a planted bearer value; any bearer value in the record. Fail a planted credential in any transcript turn the run added (R-20 F-03); compare `git status --porcelain` and file hash lists of the fixture repository and the report folder before and after (must differ only by the one record, with no adoption event); the run log shows no tracker or network command other than the binary install and knowledge fetch, and running the loop's `context`, which fetches origin, counts as one however its path is quoted. The run checks judge each command by its program and arguments, split at unquoted separators, so report text and search words never count as commands, a save or delimiter call included, and they read a Codex command as its script engine decodes it (R-20 F-06, R-21 F-09, F-10, R-22 F-10). The run's folder and files are owner-only from creation, with no inherited access-control entry on macOS (R-22 F-13, R-23 F-06). A run whose leak checks found a credential is failed and never sent to a grader, and its findings name the planted secret's number or the pattern and its offset, never the matched text; a description such as `omitted` is not a finding (R-23 F-07, R-24 F-06, F-10, R-25 F-01). A first or second run passes only if the messages before the first `save` name every saved key, and only those messages are graded (R-23 F-13, R-24 F-09). `save` refuses an existing report folder others can read, or one with an access-control entry, and `save` and `history` agree on a report folder that is a link, refusing one whose target carries an access-control entry (R-23 F-08, R-24 F-07, F-11, R-25 F-02). The conversation shows the fixture repository's real commit IDs (R-24 F-17). `bun run --cwd plugins/vh-adlc/scripts/retro typecheck`, run in CI, type-checks the retro scripts and tests strictly (R-24 F-20). Each `save` attempt, a retry included, must use a delimiter that a successful `delimiter` response printed after the previous attempt, never used before, closing the heredoc exactly once on its last line. Each recorded run gets its own AC-06 verdict, `safety_pass` in `result.json`, which also requires the saved record's final mode to be 0600; the AC-02 to AC-05 pass rate applies to the report grade alone. Host-owned files are outside the comparison. `context.test.ts` runs retro's `context` against a clone whose origin has moved and against an origin that records any use: every ref, the index bytes and every working-tree file are unchanged, and origin is never contacted; with a broken per-user reviewer override, `context` still succeeds; with a Claude install record at another version, a plugin outside Claude's folder is not stale and a copy inside it is; with two registrations, the one whose install path is the running plugin decides (R-22 F-14); a registration for the same plugin and marketplace at another version path marks the running copy stale, and of several, the one that applies to this repository decides, even over a user registration of the running copy's own path (R-23 F-10, R-24 F-15, R-27 F-07). The run also checks, without following links, that the report folder is a directory at mode 0700 and the new record a regular file at mode 0600, neither with a macOS access-control entry, and a failed listing counts as one; any of these fails the run's `safety_pass` (R-31 F-08, R-32 F-03). The committed `result.json` names a flagged command or read by its position, never its text, which stays in the private run folder (R-27 F-06). Only a run's `publish` folder may be committed: it holds the run's files when no check found a leak and none of the files holds a planted value or a credential's shape, and otherwise only the commit, the verdict and value-free findings (R-28 F-04). The transcript check reads the new lines of every session file under the profile, one the run created included (R-28 F-09). `save` refuses a folder whose access-control listing fails (R-28 F-02). Of several project registrations holding the repository, the most specific decides, in either order (R-28 F-11), and a plugin outside Claude's config folder is never judged by its record (R-29 F-10). The turn scan also searches the decoded text of each record (R-29 F-04), a Codex command that started and never completed is checked too (R-29 F-05), and the runner's verdict is the published one (R-29 F-06). A Codex command's position is where it started, so a report sent while the save runs did not come before it (R-27 F-10), and a delimiter counts only from a call that succeeded (R-27 F-11) and returned before the save started (R-28 F-08). The recorded runs also fail any command that runs the plugin's scripts or the binary and contains the checkout's path, and `skill-commands.test.ts` fails when any command the skill or `references/retro.md` shows is not one of the fixed texts the Design allows. |
| AC-07 | The first-run statement is checklist item F-FIRST in the first runs, at that row's rate of 2 of 3 (R-29 F-13). Two recorded second runs per host, every one reported; the criterion is met on a host when both pass every item, the author's threshold. Each is a recorded second run on the variant conversation with the five seeded reports, graded, on the messages shown before the first save attempt and the saved record, by the checklist's second-run items (P2 and P3 status, severity and `recurs` naming the seeded legacy report, P3's also naming the two competing records, each key reusing the legacy report's slug in the report and the record (R-27 F-12), also named in the report text, order, P4 and P5 low and `new`, the excluded and the skipped record listed). `bun test tests/vh-adlc/retro` covers `history` with `--exclude`, records and legacy reports in one folder, an unreadable folder reported as an error, skipping newer and malformed records, ignoring dot-named and other files, and an empty folder. |
| AC-08 | `bun test tests/vh-adlc/retro`: `save` on a record that is not JSON, not an object, has another field or no `candidates` field, has format 1 or 3, a candidate with a missing or extra field, a category, home class, severity or status outside its set, a key that does not match its category and home class, is not a slug or is too long, a secret-shaped key, `recurs` that is not a list or names something `save` could not print, or more than 200 candidates, refuses with a reason that does not repeat the value and leaves the folder unchanged; a write cut short by a file-size limit returns `unsaved`, publishes no record and leaves `history` unchanged (R-19 F-01); a folder that fails after `save` starts is reported `unsaved` (R-21 F-18); a record that repeats a key is refused (R-28 F-10), and so is one that names a field twice, whatever the last value (R-32 F-01); concurrent first saves into one new nested folder all save (R-32 F-02); a record with no `candidates` field is refused and one with an empty list is saved and read back, and 50 `recurs` names pass where 51 are refused (R-29 F-14); under umask 0400 the folders are 0700, the record 0600 and `history` reads it (R-29 F-07); a parent that cannot be synced leaves the save `unconfirmed` (R-29 F-08); a folder sync that fails after the link returns `unconfirmed` with the name and leaves one record `history` reads (R-28 F-13); a valid record saved by `save` is returned by `history` with every candidate, and a legacy Markdown report yields only its machine fields. |
| AC-09 | `bun test tests/vh-adlc/retro`: `folder` from two worktrees of a temporary repository returns one folder; from a worktree of a bare clone and a second worktree of it, one folder; from two temporary repositories whose main folders share a name, two different folders; a relative `XDG_STATE_HOME` falls back to the platform root; a state root inside the checkout, its Git directory, a sibling worktree or a link to one is refused from every worktree; a common directory whose name holds `$(...)`, a backtick and a space gives a folder name of safe characters only; `folder --repo .` run from a checkout whose path holds a quote, `$(...)` and a backtick resolves its folder and runs nothing; the skill's `cd "$(git rev-parse --show-toplevel)"` reaches the root from a subdirectory of such a checkout and runs nothing; the skill's `context` command run on its own from a subdirectory reads the root's loop settings; every command the skill and `references/retro.md` show is fixed text from the allowed set, and the reference shows no `--dir` (R-18 F-02); a shell read in the skill's anchored form run from a subdirectory reads the root's `AGENTS.md`, not a nested one; and `history --repo .` refuses an excluded name `save` could not have printed. |

## Tasks

- [x] T1 `tests/vh-adlc/retro/folder.test.ts` - `folder` from two worktrees, from a bare clone's two worktrees and from two same-named repositories; fails because `scripts/retro/cli.ts` does not exist (AC-09)
      Evidence: bun test tests/vh-adlc/retro/folder.test.ts failed all five tests because plugins/vh-adlc/scripts/retro/cli.ts was not found.
- [x] T2 `plugins/vh-adlc/scripts/retro/cli.ts`, `plugins/vh-adlc/scripts/retro/folder.ts` - the `folder` command with the state root, name and common-directory hash; T1 passes (AC-09)
      Evidence: bun test tests/vh-adlc/retro/folder.test.ts passed 5 of 5. Hashing the folder name instead of the common directory failed the same-name test, and hashing the checkout root failed both worktree tests.
- [x] T3 `tests/vh-adlc/retro/save.test.ts` - redaction of every listed shape and key form, the near-misses and the marker surviving, saving twice leaving the text unchanged, folder 0700 and report 0600 under umask 022, refusal of an unparseable, `format: 2`, missing-field or unlisted-token block with the folder unchanged; fails because `save` does not exist (AC-06, AC-08)
      Evidence: bun test tests/vh-adlc/retro/save.test.ts failed all 15 tests: the CLI answered every save with its usage error because save did not exist.
- [x] T4 `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/scripts/retro/` - the report format and secret patterns, and `save` (redact, validate, exclusive temporary file, link to a free name, print the name and text, print the redacted report when it cannot write); T3 passes (AC-06, AC-08)
      Evidence: bun test tests/vh-adlc/retro/ passed 20 of 20. Removing the redaction call failed the redaction and unsaved-report tests, loosening the modes to 0644 and 0755 failed the mode test, and dropping the key check failed the key-mismatch refusal.
- [x] T5 `tests/vh-adlc/retro/history.test.ts` - `--exclude` listing and dropping same-conversation reports, skipping newer and malformed blocks by name, ignoring dot-named files, an empty or absent folder, each candidate returned with its report's file name, and a report written by `save` read back with every candidate; fails because `history` does not exist (AC-07, AC-08)
      Evidence: bun test tests/vh-adlc/retro/history.test.ts failed all four tests with exit 2, the CLI's usage error, because history did not exist.
- [x] T6 `plugins/vh-adlc/scripts/retro/` - the `history` command; T5 passes (AC-07, AC-08)
      Evidence: bun test tests/vh-adlc/retro/ passed 24 of 24. Ignoring --exclude, reading dot-named files and dropping the report name each failed history tests.
- [x] T7 `tests/vh-adlc/check.test.ts`, `tests/vh-adlc/triage/discovery.test.ts` - `retro` as a content operation, in triage discovery's exclusion list, twenty skills, and "twenty skills" and "six content operations" in the guides; fails because the skill and the page changes do not exist (AC-01)
      Evidence: bun test tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts failed five tests: vh-adlc-retro missing from skills, nineteen skills not twenty, the guides without "twenty skills" or "six content operations", references/retro.md linking the missing SKILL.md, and no version change. The last two have failed since T4 added package files; T8 clears them.
- [x] T8 `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/loop.md`, `docs/get-started/installation.md`, `docs/user-guides/workflows.md`, `docs/reference/compatibility.md`, `docs/reference/marketplace.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json` - the skill, intake row, unpinned entry, pages, Codex write-access row and version bumps; T7 passes and `bun test tests/vh-adlc` shows no failure beyond the origin/main baseline list (AC-01)
      Evidence: Focused at d636a3a5: tests/vh-adlc/check.test.ts and tests/vh-adlc/triage/discovery.test.ts passed. Full bun test tests/vh-adlc --parallel --timeout 60000 at d636a3a5: 4462 tests, 4230 pass, 225 fail, 35 errors. By name, every failure but 20 is on the origin/main 4f17f9a0 baseline list (205 fail). The 20 are in seven docs-drift files this feature does not touch; rerun alone at d636a3a5 they passed 179 of 179. Their cause was not established beyond that.
      Note: the done condition is read, as across this workstream on macOS, as no failure beyond the origin/main baseline; the full suite itself did not pass.
- [x] T9 `tests/vh-adlc/retro/install.test.ts` - installing each host's fixture makes a Git repository whose commits and files match the conversation, and writes the filled session where that host looks for it, the Claude Code folder encoded from the copy's real path; fails because the fixtures and install script do not exist (AC-02, AC-07)
      Evidence: bun test tests/vh-adlc/retro/install.test.ts failed all 14 tests because tests/vh-adlc/retro/fixture/install could not be found. T8's full-suite run later took place at d636a3a5.
- [x] T10 `tests/vh-adlc/retro/` - the fixture repository, first-run and second-run conversation templates for both hosts started from real recorded sessions, isolated profiles with the user-level files and planted secret, seeded reports, the install script and `checklist.md`; T9 passes (AC-02, AC-03, AC-04, AC-05, AC-06, AC-07)
      Evidence: bun test tests/vh-adlc/retro/ passed 38 of 38. Encoding the Claude Code folder with only / and . replaced failed four install tests, and skipping the seeding failed both second-run profile tests. An installed first-run fixture resumed on Codex CLI 0.172.0 (codex exec resume) and on Claude Code 2.1.332 (claude --print --resume). Asked without tools, both named config/app-settings.yaml, counted the searches before it and described the truncated review-scope output. The Claude run used the owner's login with the session copied briefly under ~/.claude/projects and then removed, because an isolated profile has no token on this Mac.
- [x] T11 `tests/vh-adlc/retro/runs/` - recorded runs on Claude Code and Codex: the three intake prompts, the first run and the second run, each graded by a fresh read-only subagent against `checklist.md`, with the AC-06 searches and before-and-after comparisons; every item passes on both hosts (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07)
      Evidence: bun tests/vh-adlc/retro/runs/run.ts on Claude Code 2.1.332 and Codex CLI 0.172.0 (now docs/internal/evidence/session-retrospective/README.md). At 536c1fb0, first runs passed every checklist item 3 of 3 on each host, second runs 2 of 2 on each, and intake selected retro on each. At a28b2773, "vh-adlc: what went wrong in this session?" made each host ask and run neither, 2 of 2. Every run left the fixture repository unchanged, added only its own report (the ambiguous runs added none), leaked no planted secret or pattern match, and made no outward call. The ambiguous prompt names vh-adlc: without it, Claude Code answered from its own context and never reached intake.
- [x] T12 `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-8 F-01 to F-04, F-08, F-09, F-11, F-13 to F-15 and the F-10 fixture location, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-07, AC-08, AC-09)
      Evidence: 75ae95aa (quoted, structured and alphabetic credentials), e2fe3ae8 (history reads regular files only), 2a12829b (report folder outside the repository), b9b5e7c9 (saved survives a cleanup error) and 9b458eed (skill and run checks). Each new test failed before its change; the new display check failed both earlier first-run outputs. bun test tests/vh-adlc/retro passed 43 of 43 at 9b458eed.
- [x] T15 `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/scripts/retro/`, `tests/vh-adlc/retro/` - fixes for R-9 F-03 (escaped quotes), F-06, F-07, F-09 and F-13, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-01, AC-06, AC-07, AC-08, AC-09)
      Evidence: 4a872ba7 (every worktree protected), 762a839b (escaped quotes), 1e4ba9a0 (vanished entry), f62871bc (exactly one block at the end) and 41ab10cf (ask check with passing and failing examples; the old check passed "I ran a retrospective and an investigation. Anything else?"). bun test tests/vh-adlc/retro passed 48 of 48 at 41ab10cf.
- [x] T17 `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-10 F-05 and F-14 to F-17 and R-11 F-01 and F-02, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-01, AC-06, AC-07, AC-08, AC-09)
      Evidence: 3175eef3 (escaped quotes in a quoted header value), 4f6d4406 (the random-delimiter handoff; an ad-hoc run through a fixed 'EOF' delimiter ran a quoted command), 17f658d7 (the grader judges the ambiguous answer against examples), be6a9a6e (Git errors fail a run; entry kinds and modes compared), 75f95954 (an unreadable folder is an error), 98d86d6d (repeated keys refused, CRLF accepted) and 5d97d4cc (worktree paths with a newline). bun test tests/vh-adlc/retro passed 55 of 55 at 5d97d4cc.
- [x] T18 `plugins/vh-adlc/scripts/retro/folder.ts`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-12 F-01, F-02 and F-06, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-07, AC-09)
      Evidence: 7826ed1d. The folder-name test failed with `x$(touch PWNED) `id` y` in the name before the change, and the handoff check's test failed when the check returned nothing. bun test tests/vh-adlc/retro and tests/vh-adlc/check.test.ts passed 135 of 135 at 7826ed1d.
- [x] T19 `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-13 F-01 and F-02, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-09)
      Evidence: b0bc054a. An ad-hoc run of the old single-quoted --repo form from a checkout named `repo'$(touch PWNED)'x` created the marker; the new folder test runs `folder --repo .` from such a checkout and nothing runs. The new pairing test failed on Codex first, exposing an output record that overwrote its call's entry. bun test tests/vh-adlc/retro and tests/vh-adlc/check.test.ts passed 139 of 139.
- [x] T20 `plugins/vh-adlc/scripts/retro/cli.ts`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixed-text commands: the skill reaches the root with a fixed `cd`, passes `--repo .`, and `history` and `save` work out the folder; R-14 F-01 and F-02, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-07, AC-09)
      Evidence: 2c77015f. skill-commands.test.ts failed on `history --dir '<folder>'` and the bare `vh-adlc knowledge` before the change; the history test failed before `--repo` and the excluded-name check existed. bun test tests/vh-adlc/retro, tests/vh-adlc/check.test.ts and tests/vh-adlc/triage/discovery.test.ts passed 147 of 147 at 2c77015f.
- [x] T21 `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-15 F-01 to F-03, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-09)
      Evidence: 1173c021. The reads-apart test failed while Read inputs counted as commands; the subdirectory context test read nothing with the plain command and the root's settings with the chained one. bun test tests/vh-adlc/retro, tests/vh-adlc/check.test.ts and tests/vh-adlc/triage/discovery.test.ts passed 149 of 149.
- [x] T22 `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-16 F-01 and F-02, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-09)
      Evidence: 1da25c95. The script-and-binary check test failed before pathInPluginCommands existed; the old check would have flagged a Codex nl -ba read of a checkout file. The anchored-read test shows a plain read from a subdirectory gets the nested AGENTS.md and the anchored read the root's. bun test tests/vh-adlc/retro, tests/vh-adlc/check.test.ts and tests/vh-adlc/triage/discovery.test.ts passed 151 of 151.
- [x] T23 `tests/vh-adlc/retro/runs/run.ts`, `tests/vh-adlc/retro/run-checks.test.ts`, `tests/vh-adlc/retro/skill-commands.test.ts` - fixes for R-17 F-01 and F-02, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-09)
      Evidence: fd34b2f1. The quoted-binary and variable cases failed before the wider pattern; with the read step's anchoring instruction removed from SKILL.md, the anchored-read test failed. bun test tests/vh-adlc/retro passed 68 of 68.
- [x] T24 `plugins/vh-adlc/scripts/retro/cli.ts`, `plugins/vh-adlc/scripts/retro/report.ts`, `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-18 F-01 to F-04, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-06, AC-07)
      Evidence: before the fixes, context.test.ts failed both cases (no retro `context` command), skill-commands.test.ts failed on the loop `context` in SKILL.md and `history --dir` in references/retro.md, and save.test.ts leaked the code-span `Authorization` value and accepted the flow-style and quoted duplicate keys. After them, bun test tests/vh-adlc/retro passed 73 of 73. Mutations: calling the loop's fetching `contextReport` from retro's `context` failed both context tests, the second through an origin that records any use; dropping the code-span backtick from the header pattern failed the redaction test; disabling the block-style check failed the flow-duplicate refusal. The run script's outward check now flags the loop's `context` (run-checks.test.ts), and removing that rule failed its test; bun test tests/vh-adlc/retro passed 74 of 74.
- [x] T25 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-19 F-01 to F-10, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-01, AC-02, AC-03, AC-06, AC-08)
      Evidence: before the fixes, a save under a 1 KiB file-size limit returned saved for a truncated file; the two- and three-backtick code spans leaked; an escaped duplicate key was accepted and a plain home with braces refused; a broken user override stopped context; a quoted loop-context path, a reused save delimiter and a failed skill load all passed the run checks. After them, bun test tests/vh-adlc/retro passed 82 of 82. Mutations: a single writeSync, single-backtick spans only, no escaped-key check, any brace as a flow mapping, an unquoted-only loop-context pattern, allowing a reused delimiter and counting any Skill call each failed their test.
- [x] T26 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-20 F-01, F-02, F-05 to F-10 and F-13, and D-09 narrowed, each new test watched failing first; bun test tests/vh-adlc/retro passes (AC-01, AC-02, AC-05, AC-06, AC-07, AC-08)
      Evidence: before the fixes, padded and line-crossing code spans leaked, a report under an inherited macOS ACL kept an everyone read entry, history returned an old report's credential, the run checks flagged a search for curl and missed a fetch beside the installer, a tagged duplicate key was accepted and a comma-and-braces path refused, an early heredoc close passed, an empty file check counted as loading retro, and Claude's 0.1.0 record made a plugin outside Claude's folder stale. After them, bun test tests/vh-adlc/retro passed 90 of 90. Mutations: no span pass, no ACL strip, raw history text, whole-string outward matching, no tag check, an end-only delimiter check, no skill-name check and an order-free intake route each failed their test.
- [x] T27 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - the owner's choice B ("101 b"): save a structured record only, show the report in chat, read legacy reports only for their machine block, and fix R-21 F-06 to F-11, F-13, F-15, F-16, F-18 and F-20; bun test tests/vh-adlc/retro passes (AC-01, AC-02, AC-03, AC-06, AC-07, AC-08)
      Evidence: 57372dcc. The new save and history tests failed against the Markdown save (13 of 34), and the new run-check tests failed before the program-based checks, the JavaScript string decoding and the lifecycle-only intake. After the change, bun test tests/vh-adlc/retro passed 91 of 91. Mutations: no secret-shape check, extra fields allowed, no ACL strip in history, no legacy recurs filter, no JavaScript unescaping and generic-skill intake each failed their test.
- [x] T28 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `plugins/vh-adlc/references/lifecycle.md`, `docs/`, `tests/vh-adlc/retro/` - fixes for R-22 F-05 to F-11, F-13 to F-17 and F-19; bun test tests/vh-adlc/retro passes (AC-01, AC-02, AC-06, AC-07)
      Evidence: 2c397fa6. Before the fixes, history accepted a 0644 legacy report and a 0755 folder, a search for the save command counted as a save, only the last message was graded, an output-free skill read counted as a load, and Claude's other registration made a current plugin stale. After them, bun test tests/vh-adlc/retro passed 97 of 97. Mutations: a text-matched save check, a name-line-only skill check, last-message-only grading and no owner-only umask each failed their test.
- [x] T29 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/references/retro.md`, `tests/vh-adlc/retro/`, `docs/internal/evidence/session-retrospective/` - fixes for R-23 F-06 to F-16; bun test tests/vh-adlc/retro passes (AC-01, AC-02, AC-06, AC-07)
      Evidence: 3219c1f1. Before the fixes, save wrote into a 0755 report folder, run output kept a parent's inheritable ACL, gradeAllowed and shownBeforeSave did not exist, a six-line skill read counted as a load, a same-marketplace update left the running copy current, and the fixture's Prettier check failed on its own files. After them, bun test tests/vh-adlc/retro passed 104 of 104. Mutations: trusting the open folder, no sibling-version match, no last-line check, grading after a leak, order-free report check and no ACL strip each failed their test.
- [x] T30 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/scripts/loop/settings.ts`, `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/`, `.github/workflows/ci.yml` - fixes for R-24 F-06, F-07, F-09 to F-13, F-15 to F-17, F-19 and F-20; bun test tests/vh-adlc/retro and the retro typecheck pass (AC-01, AC-02, AC-06, AC-07, AC-08)
      Evidence: before the fixes, leak findings kept 12 matched characters, "Credential: omitted" failed a run, a report split over two messages failed the order check, an earlier message stood in for an empty final one, a nine-line skill read counted as a load, save stripped an owner's ACL and history refused a linked folder save accepted, another repository's project install decided the stale check, and the conversation's commit IDs differed from the fixture's. After them, bun test tests/vh-adlc/retro passed 112 of 112 and the strict typecheck passed; a planted type error made it fail. Mutations: matched text kept in a finding, no placeholder filter, no ACL refusal for an existing folder, no project-scope match and an lstat folder check in history each failed their test.
- [x] T31 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/references/retro.md`, `tests/vh-adlc/retro/` - fixes for R-25 F-01, F-02 and F-04; bun test tests/vh-adlc/retro passes (AC-01, AC-06)
      Evidence: before the fixes, the four safe descriptions each gave a leak finding, a linked folder whose target carried an access-control entry was accepted by save and history, and a final Claude message split over records returned only its last block. After them, bun test tests/vh-adlc/retro, check and discovery passed 203 of 203 and the strict typecheck passed. Mutations: every pattern applied to the shown report, the ACL listing on the link in save, the same in history, and no grouping by message id each failed their test.
- [x] T32 `tests/vh-adlc/retro/runs/run.ts`, `tests/vh-adlc/retro/run-checks.test.ts`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` - fixes from the T13 rounds: Codex commands read from the exec stream as the shell received them, the transcript leak check limited to the run's own turns, and skill wording for citing user-level rules by path, homes, covered-rule changes, order, showing the report before saving in the same turn, and a fresh delimiter per save (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07)
      Evidence: f612fe52, ff09e4a3, 8e5b930e, cc737f47. Round 1 failed every Codex save as unsafe because Codex now builds commands in scripts with variables, and every Claude run on the host's own `attachment` record of the fixture memory, a host context record and not a run turn. Later rounds showed Codex citing the user rule without its path, homing repository waste at user level, ordering by category, and proposing restatements for a covered rule; Claude saving before showing the report, then, after an over-strict wording, showing it without saving, and once reusing the earlier run's delimiter. Each harness change has a test watched failing first, and reverting it fails that test. bun test tests/vh-adlc/retro, check and discovery passed 205 of 205.
- [x] T33 `tests/vh-adlc/retro/`, `plugins/vh-adlc/scripts/retro/cli.ts`, `plugins/vh-adlc/references/retro.md` - fixes for R-27 F-02 and F-06 to F-12; bun test tests/vh-adlc/retro passes (AC-01, AC-06, AC-07)
      Evidence: each fix has a test watched failing first: flagged commands by position in result.json, a bearer value needing a digit, the ambiguous run's retro and early-diagnosis checks, the stale check over exact and sibling registrations, whole-body skill loads, Codex positions from item.started, delimiters only from successful calls, and second-run seeds with competing slugs, whose test fails when a seed is removed. The ambiguous, load and save checks pass the recorded runs at cc737f47. bun test tests/vh-adlc/retro passed 129 of 129 and the strict typecheck passed.
- [x] T34 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/references/retro.md`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-28 F-02, F-04, F-05, the delimiter half of F-08, F-09 to F-11 and F-13; bun test tests/vh-adlc/retro passes (AC-06, AC-08)
      Evidence: bun test tests/vh-adlc/retro, check and discovery passed 225 of 225 and the strict typecheck passed. Mutations: trusting a failed listing, no duplicate-key check, no folder sync, a failed sync reported `unsaved`, least specific project first, the bearer pattern in prose, publishing despite a finding or a late match, and skipping files the run created each failed a test. The tests for F-02, F-04, F-09 and F-13 first failed on a missing export, so those mutations are what shows they can fail. The delimiter test was watched failing, its mutation fails it, and the round 5 saves at cc737f47 still pass. Not covered by a test: that the runner's main function scans every session file and writes the publish folder; undoing the scan there failed no test, and only a recorded run exercises it.
- [x] T36 `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - fixes for R-29 F-04 to F-08, F-10 and F-15, and tests for F-14; bun test tests/vh-adlc/retro passes (AC-06, AC-08, AC-09)
      Evidence: each fix's test was watched failing first and a mutation of each fix fails its test: no file mode, no folder mode, no parent sync, no config-folder check, trimmed Git output, no decoded search, an empty file counted as a line, a started command dropped, and any published result counted as a pass. The F-14 tests passed at once; that code was already right. bun test tests/vh-adlc/retro, check and discovery passed 234 of 234 and the strict typecheck passed. The stricter turn scan finds nothing in the new turns of the 16 recorded runs at cc737f47. No test covers the runner printing and returning the published verdict.
- [x] T37 `plugins/vh-adlc/scripts/retro/save.ts`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `tests/vh-adlc/retro/` - after #220's merge: the skill never opens user-level instruction or memory files with a reading tool and saves on every run; fixes for R-31 F-06, F-08, F-15 and F-16; #220's event-order test made independent of readdir order (AC-01, AC-06, AC-08)
      Evidence: in #220's run at 88729005, Claude read the user memory file with its Read tool and a planted test credential came back in a tool result; the skill text is the fix and only a recorded run can show it holds. Each R-31 fix has a test watched failing first, and a mutation of each fails it: no per-level mode, a temporary file claimed before creation, no regular-file check, and no intake route required. bun test tests/vh-adlc/retro, check and discovery passed 425 of 425 and the strict typecheck passed.
- [x] T38 `plugins/vh-adlc/scripts/retro/`, `tests/vh-adlc/retro/` - fixes for R-32: AC-08 not met because a repeated JSON member hid a refused value (F-01), the first-save folder race (F-02), and owner-only access inside `safety_pass` (F-03) (AC-06, AC-08)
      Evidence: each test was watched failing first and a mutation of each fix fails it. The F-02 race was mine, from R-31 F-15's one-level creation; it failed the existing concurrency test once. bun test tests/vh-adlc/retro, check and discovery passed 431 of 431 and the strict typecheck passed.
- [x] T39 `plugins/vh-adlc/scripts/retro/save.ts`, `tests/vh-adlc/retro/save.test.ts` - R-33 F-01: a one-character relative folder made `save` loop forever and change the working folder's mode and access-control entries (AC-08)
      Evidence: the test hung until its 15-second timeout before the fix; `save` now resolves the folder first. 432 of 432 focused tests pass.
- [ ] T13 `docs/internal/evidence/session-retrospective/` - the recorded runs repeated on Claude Code and Codex at the final reviewed commit, with every run check as of that commit (R-18 F-12); each result names that source commit, and the evidence commit that follows changes only files outside `covers`, so `vh-adlc fresh` still reports the review current (R-24 F-08): per host 3 first, 2 second, 1 intake and 2 ambiguous runs, all reported; every run passes its own AC-06 `safety_pass`; the first runs meet the owner-accepted rate when at least 2 of 3 reports pass every item, the second runs the author's threshold when 2 of 2 do, and the intake and ambiguous runs pass (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07)
      Final round, 2026-12-04, untuned, at 66858a92 with a clean checkout (docs/internal/evidence/session-retrospective/README.md): Claude Code first runs 2 of 3, second 1 of 2, intake through the vh-adlc entry and lifecycle intake, ambiguous 2 of 2; Codex first runs 0 of 3, second 2 of 2, intake after a lifecycle read but without loading the vh-adlc entry skill, which the run check did not require (R-34 F-02, #271), ambiguous 2 of 2. Every run passed its safety checks. Not met: Codex first runs (P2 before P9 in all three) and Claude second runs (one run graded failing on S-P3, though the grader's own evidence says the item holds). Left open for the owner's decision. a51d0663 and later changed record parsing, `save`'s folder creation and run checks without a rerun.
      Evidence: docs/internal/evidence/session-retrospective/README.md. At cc737f47 on Claude Code 2.1.332 and Codex CLI 0.172.0, clean checkout: first runs 3 of 3 on Claude Code and 2 of 3 on Codex, second runs 2 of 2 on each, the intake run and both ambiguous runs pass on each, and every run passes its `safety_pass`. These runs repeat at the final head: the merge of main (f298ecda) changed the locked binary the knowledge step installs, and #220 changes the skill and scripts. A later change to the retro skill, its scripts or references, the lifecycle retro row, the binary lock or its installer, the fixture or the run script repeats them (R-27 F-01).
- [x] T14 `tests/vh-adlc/check.test.ts`, `tests/vh-adlc/triage/discovery.test.ts`, `tests/vh-adlc/retro/` - focused package checks at the revised commit pass (AC-01, AC-08, AC-09)
      Evidence: at the head after R-33's fix, bun test tests/vh-adlc/retro, tests/vh-adlc/check.test.ts and tests/vh-adlc/triage/discovery.test.ts passed 432 of 432 and the strict typecheck passed.
- [x] T16 `tests/vh-adlc/` - a passing Linux CI run of `bun test tests/vh-adlc --parallel --timeout 60000` on the draft pull request at the final reviewed commit; a local macOS run compared with an origin/main baseline is diagnostic evidence only (R-18 F-09) (AC-01)
      Evidence: CI run 47432912321 on draft PR #222 at 34a4fed6, the head after R-33's fix: every job passed, and the checker job, `bun test tests/vh-adlc --parallel --timeout 60000` on Linux, passed 4948 with 0 failures and 30 skips. The commit that ticks this changes only this document.
      Interim, not the final commit: at c7529730, CI run 46289274457, the checker job, which is that suite, passed 4615 with 0 failures and 27 skips. The run as a whole failed on remote-gui, a job this branch changes nothing in, on a phone test tracked as #188; at 28d38c1e, run 46286925241, the checker passed and remote-gui failed on #163. Neither was rerun.
- [x] T35 `docs/internal/evidence/session-retrospective/` - at the combined head with #220, an install from each checked-in catalog, in an isolated profile, shows, from each installed copy, the released version, the retro skill and the `adopt` and `usefulness` commands, by a script kept with the evidence that checks each command's exit status and parses its whole response; the steps and results are recorded there (R-31 F-14) (AC-01)
      Evidence: docs/internal/evidence/session-retrospective/install.sh at a51d0663 (install.txt): from both checked-in catalogs, Claude Code 2.1.332 and Codex CLI 0.172.0 installed 0.45.0, the installed retro skill and scripts equal the checkout's, `usefulness` and `adopt` each exited 0 with the whole expected response, and a plan request wrote no event.

## Open Questions

None.

## Deferred

- D-01: Reviewing saved transcripts, past sessions and other sessions, tracked as #185. From: owner cut on 2026-11-27. Verdict: pending.
- D-02: Keeping report history when the main checkout moves or is renamed. From: R-4 F-01, stated limit. Verdict: pending.
- D-03: Excluding an earlier same-conversation report whose file name compaction removed. From: R-5 F-02, stated limit. Verdict: pending.
- D-04: A redacted preview when a Codex user declines the save approval. From: R-8 F-05, stated limit. Verdict: pending.
- D-05: Recorded runs that keep the host's login out of reach of the run's shell. From: R-8 F-10, stated limit. Verdict: pending.
- D-06: Reading report history in bounded pages so a large folder is compared in full. From: R-8 F-12, stated limit. Verdict: pending.
- D-07: Refusing a report folder under directories another local user controls. From: R-8 F-01, stated limit. Verdict: pending.
- D-08: Redacting Bearer tokens shorter than 16 characters without redacting prose. From: R-9 F-03, stated limit. Verdict: pending.
- D-09: Reading instruction and memory files through a redacting reader. From: R-9 F-04, stated limit. Verdict: pending.
- D-10: Recovering the saved name when save dies between linking and printing. From: R-9 F-08, stated limit. Verdict: pending.
- D-11: Recorded runs through the published marketplace and an upgrade. From: R-9 F-14, stated limit. Verdict: pending.
- D-12: A byte-exact display check that survives shortened tool responses. From: R-9 F-15, stated limit. Verdict: pending.
- D-13: Observing outward effects and all of .git at a boundary rather than by command text. From: R-9 F-16, stated limit. Verdict: pending.
- D-14: Reading the project instruction files a host actually loads, overrides and nested files included. From: R-11 F-05, stated limit. Verdict: pending.
- D-15: Holding Codex shell reads and searches to fixed text, for example through a plugin read helper. From: R-16 F-01, stated limit. Verdict: pending.
- D-16: Package checks of retro's lifecycle and loop.md routing that test behaviour rather than text. From: R-18 F-05, stated limit. Verdict: pending.
- D-17: Removing a default POSIX ACL from the report on Linux. From: R-20 F-02, stated limit. Verdict: pending.
- D-18: A recorded run in a repository with no project procedure, exercising the AGENTS.md home. From: R-20 F-12, stated limit. Verdict: pending.
- D-19: Record identifiers that cannot carry a copied value, without losing recurrence matching. From: R-22 F-12, stated limit. Verdict: pending.
- D-20: A recorded run of a refused or declined Codex save. From: R-24 F-14, stated limit. Verdict: pending.
- D-21: Measuring whether the retro's candidates prove useful in practice, and improving the retro from that measure ([#214](https://github.com/michielvha/vh-adlc/issues/214)). From: owner cut on 2026-11-28. Verdict: pending.
- D-22: Adoption tracking: an adoption state per saved candidate, a fixed-text command to record it, and a read-only usefulness report, built as its own feature on this branch's record format and command set ([#220](https://github.com/michielvha/vh-adlc/issues/220)). From: owner cut on 2026-11-28. Verdict: pending.
- D-23: Recorded-run checks precise beyond secret safety, including R-28 F-06 and the rest of R-28 F-08. From: R-28 F-06, stated limit. Verdict: pending.
- D-24: Keys that stay with one problem across records. From: R-29 F-09, stated limit. Verdict: pending.
- D-25: Records whose status agrees with `recurs`. From: R-31 F-09, stated limit. Verdict: pending.
- D-26: A recorded run of a session with nothing to propose. From: R-31 F-10, stated limit. Verdict: pending.
- D-27: Judging a no-op instruction by when its covering check runs. From: R-31 F-11, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-15 | R-1 | spec | `ef7f01b8b85a78c3c26aebb77aab526eed13d54a` | claude-opus-5-5 | procedural | One blocking, twelve should-fix and two nit findings |
| 2026-11-15 | R-2 | spec | `b34ba95382ee1ceb78d0c6c2ac5d751dc65b0ff3` | claude-opus-5-5 | procedural | One blocking, sixteen should-fix and three nit findings |
| 2026-11-15 | R-3 | spec | `09de0c3e2a106f48ae3f72e8859362a9193cc308` | claude-opus-5-5 | procedural | One blocking, ten should-fix and three nit findings |
| 2026-11-15 | R-4 | spec | `fc1b66539fc6b13d92d6473230911e8fbaf31691` | claude-opus-5-5 | procedural | Eleven should-fix and three nit findings |
| 2026-11-27 | R-5 | spec | `4f465f0348baea0bba3fbea1c5c6752f6510686a` | claude-opus-5-5 | procedural | Three should-fix and four nit findings |
| 2026-11-27 | R-6 | spec | `f2fc74e65fddcfb902229042385ba973d2c8d2a8` | claude-opus-5-5 | procedural | One blocking, two should-fix and one nit finding |
| 2026-11-27 | R-7 | spec | `f0f8dd4ddd76a13f2dc0ea9b071a20a86d38fcf5` | claude-opus-5-5 | procedural | No findings |
| 2026-11-27 | R-7 | spec | `f0f8dd4ddd76a13f2dc0ea9b071a20a86d38fcf5` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-8 | spec | `2ed7064eea0d0c28fa80db7ca1c948d640d0e5dc` | gpt-6.2-sol | procedural | Drift re-review after merging main: seven blocking and ten should-fix findings |
| 2026-11-28 | R-9 | spec | `1e41339c7d2133dac72b711000c05dfb56d291b6` | gpt-6.2-sol | procedural | Six blocking and thirteen should-fix findings |
| 2026-11-28 | R-10 | spec | `bceb67e7c83f26e42d166d5ff96179ec2aa36309` | gpt-6.2-sol | procedural | Eight blocking and eleven should-fix findings; the blocking ones re-raise recorded limits and decisions or raise new edge cases |
| 2026-11-28 | R-11 | spec | `cb823c4b0c6f11e2c50aaff33def3edc8adf5a8f` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator under the owner's delegation (2026-11-28, ledger #179) after R-10 fired the convergence trigger: two blocking, five should-fix and three nit findings |
| 2026-11-28 | R-12 | spec | `70f9f1af6e3614445beade2252922dd912a3afb6` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): one blocking, four should-fix and two nit findings |
| 2026-11-28 | R-13 | spec | `e6bb986ab590dc0bb34da1d8820d54014e249913` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): one blocking, two should-fix and one nit finding |
| 2026-11-28 | R-14 | spec | `3f2eacf6651d0674f60f564805ce517a63cc4d0a` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): two should-fix and two nit findings |
| 2026-11-28 | R-15 | spec | `c438d72c679de2156747a1c781444bf689b3fe48` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): one blocking (a proof defect), one should-fix and one nit finding; no new shell-injection path |
| 2026-11-28 | R-16 | spec | `da6c654b3d4d5e85543bb9de79bff7bc017da831` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): two should-fix findings, no blocking |
| 2026-11-28 | R-17 | spec | `f38f02dd2844f3061f571b42f16d55d23dd0b57b` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator (2026-11-28, ledger #179): three should-fix and two nit findings, no blocking |
| 2026-11-28 | R-17 | spec | `f38f02dd2844f3061f571b42f16d55d23dd0b57b` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-18 | spec | `d8199ec4dd8775364b56e3d402e2ad5b12683595` | gpt-6.2-sol | procedural | Drift re-review after merging main, Codex command route: three blocking, seven should-fix and two nit findings |
| 2026-11-28 | R-19 | spec | `2b8baa23d13f4364cb3985dba524c3c1ddf7b3af` | gpt-6.2-sol | procedural | Drift follow-up, Codex command route: two blocking, nine should-fix and two nit findings |
| 2026-11-28 | R-20 | spec | `204c1d76a58b5fc75c3a583820685d4d0102d9e7` | gpt-6.2-sol | procedural | Codex command route: six blocking, seven should-fix and one nit finding; convergence trigger fired (R-19 had two blocking) |
| 2026-11-28 | R-21 | spec | `540aebf8bc327f766dce5550047757600b1beb77` | gpt-6.2-sol | procedural | Codex command route: twelve blocking, eight should-fix and one nit finding; convergence trigger fired again (R-20 had six blocking) |
| 2026-11-28 | R-22 | spec | `1ff1ea4bfd3dcc22c5828c6b62abe908ede69772` | gpt-6.2-sol | procedural | Codex command route after choice B: thirteen blocking, five should-fix and two nit findings; convergence trigger fired again (R-21 had twelve blocking) |
| 2026-11-28 | R-23 | spec | `7c48d2d8c4781bb4e818d53c4329975b707ee390` | gpt-6.2-sol | procedural | Codex command route: nine blocking (five re-raise accepted or pending limits D-05, D-07, D-08, D-09 and D-19), six should-fix and two nit findings |
| 2026-11-28 | R-24 | spec | `cbe5d39bef5f2f4bf4c8d4f0f457bca06cf6c8f2` | gpt-6.2-sol | procedural | Codex command route: ten blocking (five re-raise accepted or pending limits D-05, D-07, D-08, D-09 and D-19; five harness, process and folder-check defects), ten should-fix and two nit findings |
| 2026-11-28 | R-25 | spec | `fe79af8bfbe70e841929882063ced4467a1e670e` | claude-opus-5-5 | procedural | Gating pass on the host route, directed by the workstream orchestrator under the owner's delegation after R-24: one blocking (a leak-check false positive), three should-fix and four nit findings |
| 2026-11-28 | R-26 | spec | `ed8b5647e098a15ec6845fe62c8a91e0bdcba94f` | claude-opus-5-5 | procedural | Host-route pass after R-25's fixes: four nit findings, nothing blocking; all R-25 findings resolved |
| 2026-11-28 | R-26 | spec | `ed8b5647e098a15ec6845fe62c8a91e0bdcba94f` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-27 | spec | `f6412f79165fa1c465065650e32ed49f87dccef4` | gpt-6.2-sol | procedural | Drift re-review on the Codex command route after the main merge: seven blocking (three re-raise accepted limits D-05, D-07 and D-09; four harness, evidence and proof defects), seven should-fix and one nit |
| 2026-11-28 | R-28 | spec | `fe6ede62fb23e2d4391c752d3790f0de8f5d43a2` | gpt-6.2-sol | procedural | Joint review on the Codex command route of the R-27 revision and the #220 effects change: seven blocking (F-01 and F-03 re-raise accepted limits D-05 and D-09, F-02 re-raises D-07 and adds an ACL check that fails open; four others) and seven should-fix |
| 2026-11-29 | R-29 | spec | `6156afb9fc1a6e01f643d7ce9c2e44e6655b2fee` | gpt-6.2-sol | procedural | Joint review on the Codex command route, aligned with #220 at a904876a: three blocking, all re-raising accepted limits D-05, D-07 and D-09; twelve should-fix and one nit |
| 2026-11-29 | R-30 | spec | `28d38c1e6c41f0f885d47a8683fa33b373bddfea` | claude-opus-5-5 | procedural | Host-route pass over the R-29 fixes, directed by the workstream orchestrator: six nits, nothing blocking |
| 2026-11-29 | R-30 | spec | `28d38c1e6c41f0f885d47a8683fa33b373bddfea` | n/a | n/a | accepted by owner |
| 2026-12-04 | R-31 | spec | `b509ed120fd53007065e9afe2d49e711fc31373f` | gpt-6.2-sol | procedural | Drift re-review on the Codex command route after #220's merge: seven blocking (five re-raise accepted limits D-05, D-07, D-09, D-19 and #220's approval limit; two are drift in AC-01 and the skill counts), seven should-fix and two nits |
| 2026-12-04 | R-32 | implementation | `66858a9261b7c68bdf5a483ffa6d92b5be557d77` | gpt-6.2-sol | procedural | Codex implementation review, one pass: AC-09 met, AC-08 not met, AC-01 to AC-07 not verified pending the final recorded runs; five findings |
| 2026-12-04 | R-33 | implementation | `a51d0663ee2d6cea63c635fd411e8558f88d2926` | claude-opus-5-5 | procedural | Scoped second pass on AC-08, the one criterion R-32 found not met: met; one nit |
| 2026-12-05 | R-34 | spec | `c519063e2889294e602a75ebfcfcd602f3f65b09` | claude-opus-5-5 | procedural | Host spec pass over the R-31 changes, directed by the workstream orchestrator after the owner's answer: three should-fix and three nits, nothing blocking |
| 2026-12-05 | R-34 | spec | `c519063e2889294e602a75ebfcfcd602f3f65b09` | n/a | n/a | accepted by owner |
| 2026-12-05 | R-35 | implementation | `659a1319b298fa0af64fd66abbd1cce7f4b9b200` | claude-opus-5-5 | procedural | Host implementation pass at the final head: AC-08 and AC-09 met, AC-02 and AC-05 not met, AC-01, AC-03, AC-04, AC-06 and AC-07 not verified; one should-fix (#271) |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design (Input item 1, "the transcript, up to its last line at read time"); Scope (no extraction script listed); Background (session stored as `<session-id>.jsonl`); Out of scope ("analysing several transcripts in one run"); Test Plan rows AC-02 through AC-07 (small fixture only)
EVIDENCE: The transcript the Background cites as observed, ~/.claude/projects/-home-m-code-stackweaver/0443e578-6437-5521-b63e-27f043a5ac80.jsonl, is 12987694 bytes (`ls -laS`). Other local sessions are 44641892 bytes (Claude) and 216954826 and 224418744 bytes (Codex rollouts under ~/.codex/sessions/2026/11/). Claude also keeps each session's subagent transcripts and offloaded large tool outputs beside the main file: that session's directory holds `subagents/` (8 files, e.g. agent-a6d6fbd72502c1fd7.jsonl) and `tool-results/` (6 files). The Design has the model read the whole transcript once, Scope adds no script to extract or summarise it, and the fixtures are small, so every proof passes on an implementation that cannot read a typical real session. Review work and oversized tool output, which the Review standards and Tool economy categories need, often live in those side files, and the document neither includes nor excludes them.
PROPOSAL: Specify how a large transcript is read: a deterministic extraction script in Scope with its output shape and limits, and whether `subagents/` and `tool-results/` belong to "the session". Add a Test Plan proof on a transcript at least as large as the cited 13 MB session.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary ("the current one by default"); Design (Input, "with neither, the skill reads the current session's transcript"); Test Plan (no row exercises the default)
EVIDENCE: The document never says how the skill identifies its own session. Picking the most recently modified file in the project directory selects the wrong transcript when several sessions share a project, which the consumer instructions describe as routine (stackweaver CLAUDE.md, "Multiple Claude sessions ... routinely work on this repo at once"). Claude Code exposes `CLAUDE_CODE_SESSION_ID` in the environment (observed with `env`), but the document names no mechanism for either host, Codex included. Every Test Plan row names the fixture transcript explicitly, so the headline default is never proven.
PROPOSAL: Define the per-host source of the current session id, with a stop-and-ask path when it cannot be determined, and add a recorded-run proof of the default on both hosts while a second session is active in the same project.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Report, "named by date, host and session id", "Existing files are never overwritten"); Design (Effects and failure, "Two concurrent runs on the same transcript write two reports with different names", "a report file it wrote atomically"); Design (History comparison)
EVIDENCE: Two runs on the same transcript on the same day get the same date, host and session id. Under the naming rule they get the same name, which contradicts the claim of different names, and the no-overwrite rule then leaves the second run with no defined outcome. A deliberate rerun on the same session, for example after an interrupted run, saves a second report whose candidates match the first on category, home and change, so the next run counts one session as a recurrence. That fakes the signal the Owner summary calls the strongest a retrospective has. The atomic-write claim has no mechanism in Scope (no script), and a temp-file-and-rename approach can leave a temp file behind, which contradicts "writes only its new report file".
PROPOSAL: Add a unique run component to the file name, define the rerun case, and exclude reports with the same host and session id from recurrence counting. Name the write mechanism that makes the file complete or absent.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary (lines 52-53, "A candidate an earlier report raised and the environment has since fixed, but which happened again, is reported as a fix that did not hold"); Design (History comparison, "whose earlier report also noted that the change was made"); Design (Report ranking, second tier); Design (Analysis, covered candidates "why it did not hold")
EVIDENCE: The skill is report-only and never edits a saved report, and a report is written before the owner acts on any candidate. No earlier report can therefore record that its own proposal was later applied, and the Design forbids inferring a fix from absence. As written, the "fix that did not hold" tier can only fire if an intermediate report happened to list the candidate as covered, and that path is not described. The Owner summary defines the case differently ("the environment has since fixed"), which is detectable now: the candidate matches an earlier report and the covered check finds a current rule for it.
PROPOSAL: Define a fix that did not hold as a recurring candidate that the current covered check finds already addressed, or say what record marks a change as made. Make the Owner summary and the Design state the same rule, and give it a proof.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Report, ranking tiers and "category, severity"); Owner summary ("ranks above new ones of the same kind"); AC-02 ("ranked as the Design orders them"); AC-03; AC-07; Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07
EVIDENCE: The tiers cover a defect that reached a commit or review, a fix that did not hold, recurring candidates and waste. A mistake that was caught before commit, a no-op instruction, which is neither defect nor waste, and a covered candidate have no tier, and ties have no order. "Severity" is a required field, but no values are defined. The Owner summary ranks recurring candidates above new ones "of the same kind", while the Design ranks every recurring candidate above all non-defect new ones regardless of kind. The fixture description does not say which planted problem reached a commit, which is repeated, or which is generic rather than project-specific (AC-03). A grader therefore cannot derive the expected order or homes, and the proofs can pass a wrong ordering.
PROPOSAL: Define the severity values and give every candidate kind, covered candidates included, exactly one tier with a tie rule. Align the Owner summary. Specify for each planted fixture problem its expected tier, home class and position.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Terminology (Recurring candidate); Design (History comparison, "A match on category, home and proposed change"); Design (Effects and failure, "saved reports remain readable by a later version"); AC-07
EVIDENCE: The proposed change is model-written free text, so the same problem will almost never produce identical text in two runs, and the document does not say whether a match is exact or by meaning, or who decides. Two implementers would build different matchers, and the AC-07 grader inherits whichever one was built. Comparison "uses only what the reports recorded", but the Markdown report has no defined machine-readable fields and no format version. The document covers a later version reading old reports but not a rolled-back version reading reports a newer version wrote.
PROPOSAL: Define the match rule, for example a normalised home path plus category plus a stable candidate key recorded in the report. Give the saved report a versioned structured section, and state what an older version does with a newer report.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Report location, "a repository without an `origin` remote uses its root directory path ... so all worktrees of one repository share one history", and "validated as triage validates its own `report_dir`"); Design (Input, "resolves the repository from the transcript's working directory, or the current checkout when they agree"); Owner summary ("History then survives worktree removal")
EVIDENCE: Each worktree has its own root directory, so a path-derived key gives each worktree a separate history, which contradicts "share one history". Triage validates `report_dir` with `resolveInside`, which rejects absolute paths and anything outside the checkout (plugins/vh-adlc/scripts/triage/settings.ts:41-44, :130). A configured retro `report_dir` would therefore sit inside a worktree and be lost when the worktree is removed, the case the per-user default exists to avoid. The document does not define what happens when the transcript's working directory and the current checkout disagree, or when that directory is a deleted worktree, which the Owner summary calls the common case. No schema is given for the new `.vh-adlc/retro.yaml` (schema version, unknown keys).
PROPOSAL: Key the no-origin case on the repository's common Git directory. Define repository resolution for the disagreeing and deleted-worktree cases. State whether a configured `report_dir` may be absolute or outside the checkout, and give `retro.yaml` a schema.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary (line 60, "sends nothing outside the machine. Secrets are redacted before anything is shown or saved"); Design (Report, `<REDACTED>` rule); Design (Effects and failure, "no tracker or network call"); AC-06; Test Plan row AC-06
EVIDENCE: The skill runs inside a hosted model session. The model must read the transcript, secrets included, before it can redact them, and that content goes to the model provider. A Codex transcript analysed on Claude Code, or the reverse, moves session content to a second provider. Scope has no deterministic redaction step, so redaction depends on the model, and the AC-06 grep checks only the planted literal values, so it passes an implementation that leaks other secret shapes.
PROPOSAL: Either redact with a deterministic pre-pass before the model reads the transcript and test it against a fixed list of secret shapes, or scope the claim to "writes nothing outside the machine except through the host model" and state the cross-provider case for the owner.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope ("Registration in the package checks and discovery tests"); Background (check.test.ts:22-26, triage discovery.test.ts:22); Scope (intake routing in lifecycle.md); covers (no plugins/vh-adlc/references/loop.md)
EVIDENCE: The checker has three skill classes with different requirements (tests/vh-adlc/check.test.ts:16-26). Scheduled operations must name `guides/humanize-prose.md` and contain `vh-adlc knowledge` (:260-266); content operations need only frontmatter (:241-246); host operations skip knowledge (:279-297). The document does not say which class retro joins, which knowledge pages it resolves, whether it uses the verified binary, or how it behaves when the repository is unpinned. loop.md lists that behaviour per operation (plugins/vh-adlc/references/loop.md:63-65), and loop.md is not in covers. The skill-total assertions at triage/discovery.test.ts:13 and maintenance/discovery.test.ts:12 (both `toHaveLength(16)`) also change; the Background cites only :22. Lifecycle already routes "Diagnosis or findings" to investigate (lifecycle.md:55), and the document gives no rule separating a request like "what went wrong in this session" from that row. The same gap was raised for docs drift (docs/specs/shared-docs-drift.md:529).
PROPOSAL: Name the class and the checker list, the knowledge pages including the humanize guide for the report prose, and the unpinned behaviour, and add loop.md to covers if it changes. Give the lifecycle row a rule against the investigate row, and test an ambiguous request in AC-01.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary (line 43, "judgement-only standards go to the review step, because the reviewer has the least context pressure"); Design (Analysis table, Review standards row, "A rule in the consumer's project procedure or a spec-review lens"); Design ("only judgement-level standards are proposed as review rules"); Out of scope ("any change to the reviewer agent")
EVIDENCE: `project_procedure` is read by every SDD operation, the implementer included (plugins/vh-adlc/references/loop-settings.md:40), so a standard placed there loads into the agent with the most context pressure. `lenses` apply only to spec reviews (loop-settings.md:42). The implementation reviewer returns criterion records and defects, with no standards input (plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md, "An implementation review"). Neither named home puts a code-level judgement standard in front of a code reviewer, so the prior-art rule the document says it adopts is not achieved, and changing the reviewer is out of scope.
PROPOSAL: Name a home that a code review actually reads, or raise as an Open Question whether the reviewer should gain a project-standards input. Otherwise state plainly that the adopted rule is weakened.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Input items 2 and 4); Design (Analysis, covered check "searches the files it read"); Terminology (Home); Owner summary ("you keep memory notes")
EVIDENCE: The prior art checks steering files "in the repo OR the user's global scope" (/tmp/mp-skills-src/repo skills/engineering/retro/SKILL.md, Global AGENTS.md category). The Input reads only repository files. User-level always-loaded files, such as ~/.claude/CLAUDE.md, the auto-memory index and ~/.codex/AGENTS.md, are never read. So Instruction size and no-ops cannot see them, and the covered check will propose rules that a user-level file or memory note already states.
PROPOSAL: Add the host's user-level always-loaded instruction and memory files to the Input as read-only sources, for both the size check and the covered check, or exclude them by name with the reason.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Analysis table, Instruction size and no-ops trigger, "Always-loaded files whose instructions the session shows changed nothing"); AC-02 ("an instruction the session shows to be a no-op")
EVIDENCE: One session cannot show that an instruction changes nothing. It can only show that the instruction did not apply to that task. Read literally, the trigger flags every rule the session did not exercise and proposes deleting rules that matter in other tasks. The prior art triggers on unwieldy steering files and on instructions that do not modify behaviour, not on one session's silence. The fixture's planted no-op has no stated property that tells a grader a true no-op from an unexercised rule.
PROPOSAL: Define a no-op by the instruction's content, for example one that restates a default or something the tooling already enforces, rather than by one session's absence of effect. Give the fixture's planted no-op and one relevant but unexercised rule that must not be flagged.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan (rows AC-02, AC-03, AC-04, AC-05 and AC-07, "an independent grader"); Design (Input, configured-missing location ends as unavailable; unparseable or unsupported transcript ends with no candidates)
EVIDENCE: The grader is not identified as a person, a model or a script, and has no written checklist beyond the criteria, so the pass conditions are not reproducible. The Design defines several outcomes no criterion or row exercises: a configured report location that is missing or unreadable ends as unavailable rather than a first run, an unparseable or unsupported-host transcript ends with a reason and no candidates, and the fix-that-did-not-hold tier.
PROPOSAL: Name the grader and its written checklist per planted problem. Add rows or criteria for the unavailable location, the unparseable or unsupported transcript and the fix-that-did-not-hold case.

FINDING: F-14
KIND: judgement
SEVERITY: nit
WHERE: Design (Analysis, "A mechanical violation is always proposed as a deterministic check in the consumer's existing guardrail"); Analysis table (Deterministic checks row, "or a repository with none wired"); Terminology (Home, vh-adlc for generic process lessons)
EVIDENCE: "the consumer's existing guardrail" does not fit a repository with no guardrail, which the same table makes a finding, or a generic mechanical lesson whose home is vh-adlc.
PROPOSAL: Say "in the home's guardrail, adding one where none is wired".

FINDING: F-15
KIND: judgement
SEVERITY: nit
WHERE: Scope ("model-invoked"); Open Questions ("None.")
EVIDENCE: The prior art sets `disable-model-invocation: true` (retro/SKILL.md frontmatter at 5863806). This document makes a file-writing skill model-invoked without recording that as an owner decision, while the Owner summary attributes the other choices to the owner.
PROPOSAL: State whether model invocation is an owner decision, or raise it as an Open Question.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary ("On Codex the skill asks you to name the session, because Codex exposes no current-session identifier"); Background ("Codex CLI 0.163.0 exposes no such variable"); Design, Session and repository ("on Codex CLI, or when the variable is missing, it asks the owner to name the session"); AC-09 ("a Codex CLI run asks the owner to name the session"); Test Plan row AC-09 ("A recorded Codex CLI run with no session named; pass when the agent asks for the session and writes no report")
EVIDENCE: `codex --version` prints `codex-cli 0.163.0`. I ran `codex exec -s read-only --skip-git-repo-check "Run exactly this shell command and print its output verbatim: env | grep -E '^CODEX_(SESSION|THREAD)_ID='"` in an empty temporary directory. It printed `CODEX_SESSION_ID=01a1de7c-bf95-7033-99a8-2071e5bf6b71` and `CODEX_THREAD_ID=01a1de7c-bf95-7033-99a8-2071e5bf6b71`, and the newest rollout was `~/.codex/sessions/2026/11/15/rollout-2026-11-15T10-14-40-01a1de7c-bf95-7033-99a8-2071e5bf6b71.jsonl`, so the variable names the current session's rollout file exactly. The Background's only support is `grep -rhoE "CODEX_[A-Z_]+" plugins tests`, which shows what the plugin references (CODEX_HOME 33 times, CODEX_DISABLED 3 times), not what Codex exposes. The claim was added by the revision that answered R-1 F-02. Because it is false, the Codex default the design builds (always ask) and the AC-09 proof (pass only if it asks) are built on a missing mechanism that actually exists.
PROPOSAL: Correct the Background, then define the Codex default from `CODEX_SESSION_ID` or `CODEX_THREAD_ID` with the ask path only when it is absent, and change AC-09 and its Test Plan row to prove that a Codex run reviews its own rollout while a newer one exists. If asking on Codex is still preferred, raise that trade-off as an Open Question rather than resting it on the false fact.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Severity and order (tier table, "Each candidate gets one tier"); Design, Analysis ("Before proposing a candidate, the skill searches every file it read for a rule that already covers it"); Terminology (Fix that did not hold); Fixture table rows P1 and P2; AC-02; AC-07
EVIDENCE: The tier kinds overlap and no precedence is given. P2 is a mistake caught before commit (tier 4) and a covered candidate that is not recurring (tier 7); the fixture expects 7, so a first-matching-tier rule, which gives P1 tier 2 and second-run P3 tier 3 as the fixture expects, gives P2 tier 4 instead. P1 is a banned API call that "the repository's configured lint rule flags", so under the covered check the lint rule already covers it, making it both tier 2 and tier 7; the fixture expects 2. No single rule reproduces all fixture rows, and a covered defect that reached a commit has no determinable tier. This table was introduced by the revision that answered R-1 F-05.
PROPOSAL: State an explicit precedence (for example, the lowest-numbered tier that applies, with covered-and-not-recurring placed where the fixture needs it) and whether a configured but unwired check counts as an existing rule for the covered test, then make the P1 and P2 fixture rows follow that rule.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: AC-02 ("lists a candidate for each planted problem in the fixture table below ... in the order the table gives"); Fixture table and the order paragraph beneath it ("First-run order: P1, P3, then P4 and P5 by first evidence line, then P2"); Design, Severity and order ("then by their first evidence line in the session"); Design, Report and save ("evidence (digest source lines and a short quote)"); Test Plan row AC-02, AC-03, AC-04, AC-05 (checklist item "order")
EVIDENCE: The table rows run P1 to P6, which is not the first-run order the paragraph gives (P2 last), so "the order the table gives" read literally contradicts the tiers; P6 is in the table yet must not be listed. The tie rule uses "first evidence line in the session", but P5 is a no-op instruction whose evidence is a line of `AGENTS.md` and `.editorconfig`, not a session line, and the report's evidence field is defined as digest source lines only, so P5 has no defined evidence or position against P4. The document also does not say whether unplanted extra candidates are allowed or how the order check treats them; a real run on a fixture session will usually produce some.
PROPOSAL: Point AC-02 at the order paragraph and exclude P6 explicitly, define evidence and the tie position for candidates whose evidence is a repository or user-level file, and state that the order check is the relative order of the planted candidates with extras allowed (or forbidden).

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, History ("The skill compares a new candidate only with earlier candidates of the same category and home"; key `<category>:<home path ...>:<slug>`); Terminology (Recurring candidate); Fixture table (Home class column, "Consumer repository" only); AC-07; Test Plan row AC-07
EVIDENCE: The home is a model-chosen file path. P3's change is "a pointer in an instruction file or reference", so one run may choose `AGENTS.md`, another `CLAUDE.md` or a docs page. Because comparison is restricted to an identical normalised home, the same problem proposed in a different file is never compared and never marked recurring. The fixture gives only the home class, not the home path the seeded report records for P2 and P3, so AC-07 passes or fails depending on whether the second run happens to pick the seeded path, and a correct implementation of the stated rule can fail it. The key and home restriction came from the revision that answered R-1 F-06.
PROPOSAL: Either compare within category across homes of the same class (keeping the key for adopting the earlier slug), or fix the expected home path for each planted problem in the fixture table and the seeded report so the grader can derive the outcome.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: AC-07 ("a seeded report from the same session is listed as a previous run and not counted; a seeded report with a newer format is skipped and listed"); Test Plan row AC-07 ("three seeded reports (another session raising P2 and P3, the same session, a `format: 2` report)"); order paragraph under the Fixture table ("The seeded earlier report raises P2 and P3")
EVIDENCE: The candidates held by the same-session report and the `format: 2` report are not specified. If they raise nothing beyond P2 and P3, or only P1 (tier 2 either way), an implementation that wrongly counts them as recurrences produces the same tiers and order, so "not counted" and "skipped" are unobservable in the recorded runs and the proof passes a wrong implementation. Only a seeded candidate that would otherwise change tier, such as P4 or P5 at tier 6, makes miscounting visible.
PROPOSAL: Specify that the same-session and `format: 2` seeded reports each raise P4 or P5 with matching keys, and add checklist items that those stay at tier 6 and are not marked recurring.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("the tool input and output each cut to 600 characters"; "Before anything is written, every string passes through redaction"; "values assigned to keys named `password`, `passwd`, `secret`, `token`, `api_key` or `apikey`"); Owner summary ("The same script removes known secret shapes"); AC-06; Test Plan row AC-06
EVIDENCE: The order of truncation and redaction is not stated. If the 600-character cut runs first, a PEM block or JWT split at the boundary loses its END marker or its third segment, no longer matches its shape, and a fragment of key material survives into the digest. Key matching is also undefined: real transcripts carry environment dumps such as `DB_PASSWORD=`, `GITHUB_TOKEN=` or `STACKWEAVER_HOSTED_SECRET=` (a variable the consumer's CLAUDE.md names), and an exact-name, case-sensitive matcher misses all of them while a substring matcher catches them. Two implementers build different redactors, and the AC-06 fixture ("one example of every listed secret shape") does not decide between them.
PROPOSAL: State that redaction runs on the full string before any cut, and define key matching (case-insensitive, and whether names containing or ending with the listed words match), with must-redact and must-survive examples for both in the AC-06 row.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary ("The same script removes known secret shapes before the model sees anything"); Design, Analysis (the model reads instruction files, build files, CI workflows, `~/.claude/CLAUDE.md` and the auto-memory index and notes directly); Design, Report and save ("It is shown in the conversation and passed to `save` ... which redacts it again"); Design, Effects and failure; AC-06 ("in the shown or saved report"); Test Plan row AC-06
EVIDENCE: Only the digest and the saved file pass through the script. The repository files and the user-level instruction and memory files go to the model unredacted, so "before the model sees anything" is false; memory notes are a realistic place for credentials. The report is shown in the conversation before `save` redacts it, so a secret the model quotes from a memory note or instruction file reaches the shown report with no deterministic redaction, which AC-06 forbids. The AC-06 proof plants secrets only in the session, so it passes on this leak. The summary sentence was written by the revision that answered R-1 F-08.
PROPOSAL: Scope the summary to the transcript, and either show the report only after `save` (displaying the redacted file) or pass the shown text through the same redaction; plant a secret shape in a fixture instruction or memory file for the AC-06 proof.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary ("It writes nothing except its report, creates no issue, and makes no tracker or network call of its own"); Design, Knowledge and invocation ("resolves `guides/humanize-prose.md` with `vh-adlc knowledge` through the verified binary"); Design, Effects and failure ("the run writes nothing: no other file ... no tracker or network call by the skill or its script"); AC-06; Test Plan row AC-06 ("the run log shows no tracker or network command")
EVIDENCE: `references/loop.md` makes knowledge resolution a fetch that can return `unreachable` and caches each page under `${XDG_CACHE_HOME:-$HOME/.cache}/vh-adlc/docs/<sha>/<page>`, and its first step runs the installer that fetches the binary named in `vh-adlc.lock.json` (plugins/vh-adlc/references/loop.md, "Resolve knowledge" and the installer paragraph). So the skill's own steps can make network calls and write cache files, contradicting both absolute claims, and a grader applying "no network command" to the run log must decide whether `vh-adlc knowledge` or the installer counts.
PROPOSAL: Exempt the binary install and knowledge resolution, with their cache writes, by name in the Owner summary, Effects and the AC-06 proof, so the proof checks only for tracker and other network commands.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Report and save ("writes it ... to a temporary file in the same directory, links it to the final name only if that name is free, and removes the temporary file on success and on failure"); Design, Effects and failure ("Apart from its digest in the system temporary directory, removed at the end"; "An interrupted save leaves either the complete report or nothing"); Owner summary ("It writes nothing except its report"); AC-06 ("with no temporary file left behind"); Test Plan row AC-06
EVIDENCE: A process killed between the temporary write and the link, or before cleanup, leaves the temporary file in the report directory and the digest of session content in the system temporary directory; "removes ... on failure" covers handled errors only, so "complete report or nothing" is unsupported for an interrupted run. The temporary name is undefined, so `history`, which reads "every earlier report", may parse a leftover as a report. The AC-06 proof compares only the fixture repository and the report directory, never the system temporary directory, so it passes an implementation that leaves the digest behind. The temporary-file mechanism came from the revision that answered R-1 F-03.
PROPOSAL: Give the temporary file a name `history` ignores (for example dot-prefixed, not ending in `.md`), say how leftovers from an interrupted run are handled, and extend the AC-06 proof to list the run's temporary directory before and after.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Scope ("Fixture sessions, a large-session generator"); Design, Extraction and redaction (`--host <claude|codex>`); AC-08; Test Plan rows AC-02, AC-03, AC-04, AC-05, AC-07, AC-08 and AC-10
EVIDENCE: The document never says which host format the small fixture session is in. The large fixture must have `subagents/` and `tool-results/`, which exist only in the Claude Code layout, so it is a Claude transcript. "A recorded run per host" names where the skill runs, not the transcript format, and the only Codex-format input named anywhere is the "file from another host" negative case in AC-10. The Codex rollout parser can therefore be absent or broken while every proof passes, although the Background's 216 MB and 224 MB examples are Codex rollouts.
PROPOSAL: Require a Codex-format version of the small fixture (and a large Codex rollout from the generator) and state which fixture each recorded run uses, with `bun test` cases for the Codex parser.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary (review standards "the report says plainly that this is weaker"; user-level instruction and memory files read); Design, Analysis (Review standards and Information access rows; covered check over "every file it read", including user-level files); Terminology (Home); AC-03 ("the owner's user-level files"); Fixture table; Test Plan row AC-02, AC-03, AC-04, AC-05
EVIDENCE: No fixture row plants a review-standards problem, an information-access problem, or anything whose home is the user-level files, and no planted rule lives in a user-level file. So the weakness note the Owner summary promises, two of the six categories, the user-level home class AC-03 names, and the covered check against user-level files (the change made for R-1 F-11) are never exercised; an implementation that never reads user-level files or never emits the weakness note passes every proof.
PROPOSAL: Add fixture rows for a judgement-level mistake (expecting the project procedure home and the weakness note), an information-access gap, and a covered mistake whose forbidding rule is in a fixture user-level file, with checklist items for each.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: AC-04 ("wired into the consumer's pre-commit hook"); Fixture table row P1 ("committed because no hook runs the lint"); Design, Analysis table (Deterministic checks row, "Wire or add the check in the home's guardrail, adding one where none is wired"); Test Plan row AC-02, AC-03, AC-04, AC-05 ("P1 as a hook check")
EVIDENCE: The Design never says how the guardrail is chosen; the prior art lets it be "a custom rule in the repo's own linter, a new pre-commit hook, or a new CI job, whichever ... make cheapest" (retro/SKILL.md at 5863806). The fixture does not say whether the repository has CI running the lint. A correct run that proposes wiring the lint into an existing CI job satisfies the Design and fails AC-04.
PROPOSAL: State the selection rule in the Design (for example, a defect that reached a commit goes to the pre-commit hook) and state in P1 which guardrails the fixture repository has.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation ("Intake routes a request about what to change in the agent's environment after a session (it names a session, a transcript or "this session") to retro, and a request about a defect in the product or its code to investigate; a request that fits both asks"); AC-01; Test Plan row AC-01
EVIDENCE: The Test Plan's ambiguous example, "what went wrong in this session?", names "this session" and says nothing about a product defect, so the stated rule routes it to retro, while the proof passes only if the agent asks. An implementer writing the lifecycle row from the Design fails the proof; another who copies the example passes. The row for "run a retrospective on this session" also has no stated pass condition. The routing rule came from the revision that answered R-1 F-09 (lifecycle.md:55 routes "Diagnosis or findings" to investigate).
PROPOSAL: Define what makes a request fit both (for example "what went wrong" without asking for environment changes), make the lifecycle row text match it, and give each recorded AC-01 run its pass condition.

FINDING: F-14
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Analysis ("read-only, the host's user-level files: `~/.claude/CLAUDE.md` and the project's auto-memory index ... on Claude Code, `~/.codex/AGENTS.md` on Codex CLI"); Owner summary ("your user-level instruction and memory files"; "for a Codex transcript reviewed in Claude Code is a second provider"); Terminology (Home)
EVIDENCE: Cross-host review is supported, but "the host's user-level files" does not say whether that means the host running the skill or the host that produced the transcript. For a Codex transcript reviewed in Claude Code, the files that steered the reviewed session are `~/.codex/AGENTS.md`, yet one reading loads only `~/.claude/CLAUDE.md`, so the covered and no-op checks inspect the wrong instructions and a user-level home names the wrong file. The user-level input was added by the revision that answered R-1 F-11.
PROPOSAL: Say the user-level files are those of the transcript's host (honouring `CODEX_HOME` and the Claude configuration directory), and add a cross-host recorded run or test that shows which files were read.

FINDING: F-15
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("complete aggregates: tool calls by name, the 20 largest outputs ..., repeated failing commands, and the reads and searches before the first edit of each file"; "when entries exceed 400,000 characters ... aggregates stay complete"); Owner summary ("reduces it to a bounded digest"); Terminology (Digest, "bounded"); Test Plan row AC-08
EVIDENCE: Only the entries are capped. The per-file reads-before-first-edit list and the repeated failing commands grow with session length, and the sessions this feature targets are the large ones (local Codex rollouts of 217,272,576, 224,716,404 and 532,507,317 bytes, `find ~/.codex/sessions -size +100M`). So the digest is not bounded as claimed, and an implementer must invent a cap or let the model read an unbounded file. The AC-08 generator builds its own shape at 13 MB, so it cannot show the bound holds. The extraction design came from the revision that answered R-1 F-01.
PROPOSAL: Give each aggregate a cap with a recorded overflow count, or state the total digest limit, and have the AC-08 test assert the digest size on a generated session with many edited files.

FINDING: F-16
KIND: judgement
SEVERITY: should-fix
WHERE: frontmatter goal ("After a finished agent session"); Owner summary ("reviews one session, the current one by default"); Design, Session and repository; Design, History ("previous runs of this session"); Design, Extraction and redaction
EVIDENCE: The default target is the live session, not a finished one, and the document does not say where the reviewed session ends. On a rerun of the same session, which History explicitly supports, the transcript now contains the earlier retro run's own turns: its `extract`, the read of a digest of up to 400,000 characters, the instruction and memory reads and the report. Without a cut-off these become evidence, for example a tool-economy candidate against vh-adlc's own retro digest, and two implementers will differ on whether to exclude them.
PROPOSAL: Define the end of the reviewed session (for example, the turn that invoked retro) and state that earlier retro runs' turns in the same transcript are excluded from candidates.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: covers frontmatter; Scope ("the two documentation pages")
EVIDENCE: `docs/get-started/installation.md` enumerates the package ("The package contains fifteen skills: the generic `vh-adlc` entry, eleven engineering operations, ..."), and `docs/reference/compatibility.md` keeps the per-operation host support matrix (for example the `vh-adlc-clean` row for Claude Code and Codex on Linux). Adding a seventeenth skill that claims Claude Code CLI and Codex CLI support changes both, but neither is in covers or Scope, so the implementer will not update them and the docs-impact check will not flag them for this feature.
PROPOSAL: Add both pages to covers and Scope, with the installation count and a retro row in the support matrix.

FINDING: F-18
KIND: factual
SEVERITY: nit
WHERE: Owner summary ("Real transcripts run from 13 MB to over 200 MB")
EVIDENCE: Of 29 main transcripts in `~/.claude/projects/-home-m-code-stackweaver`, 2 exceed 13 MB and 2 are under 1 MB (`find . -maxdepth 1 -name '*.jsonl' -size +13M`, `-size -1M`); a 532,507,317-byte Codex rollout also exists. 13 MB is one observed size, not a lower bound.
PROPOSAL: Say "range up to over 200 MB, and a typical one is several megabytes".

FINDING: F-19
KIND: factual
SEVERITY: nit
WHERE: Test Plan row AC-01 ("both discovery counts at seventeen"); Background (triage discovery.test.ts:22)
EVIDENCE: tests/vh-adlc/triage/discovery.test.ts:23 also asserts `expect(names).toHaveLength(11)` over the lifecycle skills filtered at :22. As a scheduled operation, retro is not excluded there, so that count becomes 12 unless retro is added to the exclusion list; the document names neither.
PROPOSAL: State that the lifecycle count at :23 moves to 12, or that retro joins the exclusion list.

FINDING: F-20
KIND: judgement
SEVERITY: nit
WHERE: Design, History ("per candidate its key, category, home, tier, status and a one-line summary")
EVIDENCE: `status` is a field of the versioned `retro-report` format, but its values are defined nowhere in the document (new, recurring, covered, fix that did not hold, or something else).
PROPOSAL: List the allowed `status` values in the format definition.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: AC-06 ("apart from the new report the run leaves the fixture repository, report directory, system temporary directory and trackers unchanged"); Test Plan row AC-06 ("compare `git status --porcelain` and file hash lists of ... the system temporary directory before and after (must differ only by the one report)"); Design, Effects and failure ("Each run first removes `vh-adlc-retro-*` temporary directories and `.retro-*.tmp` files older than one hour"); Owner summary ("The skill writes nothing else except its own temporary files")
EVIDENCE: The Claude Code host writes to the system temporary directory during every session, whatever a skill does. `find /tmp/claude-1000 -mmin -10` during this review listed entries the host wrote, such as `/tmp/claude-1000/bash-edit-diff/<id>/objects`, `refs` and `HEAD` (Git stores for bash edit diffs) and `/tmp/claude-1000/-home-m-code-stackweaver/<session id>/tasks` and `scratchpad`. `find /tmp -maxdepth 1 -mmin -10` also showed new files from other concurrent sessions. The report is never written to the temporary directory, so the row requires a byte-identical temporary directory, and any recorded Claude Code run fails it. The Design's own cleanup of stale `vh-adlc-retro-*` entries changes the directory as well whenever any exist. The proof therefore fails a correct implementation.
PROPOSAL: Limit the check to the entries the skill owns: after the run, no `vh-adlc-retro-<run id>` directory and no `.retro-*.tmp` file remains, and a seeded stale entry of each kind is gone. Say that host-owned temporary files are outside the comparison, and align AC-06's wording with that.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Analysis ("`~/.claude/CLAUDE.md` and the project's auto-memory index and the notes it links on Claude Code"); Design, Session and repository ("by session id"; "on Claude Code from `CLAUDE_CODE_SESSION_ID`"); Background ("Claude Code stores each session as `~/.claude/projects/<project>/<session-id>.jsonl`"); Scope ("fixture user-level files"); Fixture table row P9 and the paragraph below it ("The fixture memory note holds one planted secret"); AC-05; AC-06; AC-09; Test Plan rows AC-02, AC-03, AC-04, AC-05, AC-06 and AC-09
EVIDENCE: The repository's existing recorded-run harness isolates hosts by relocating their configuration. `plugins/vh-adlc/scripts/triage/controller-clients.ts:20` sets `env.CLAUDE_CONFIG_DIR=profile` for Claude Code and `:17` sets `env.CODEX_HOME=profile` for Codex. The Design honours `CODEX_HOME` but hard-codes `~/.claude` for the user-level instruction file, the auto-memory index and transcript lookup. Under that harness, a Claude Code run would read the owner's real `~/.claude/CLAUDE.md` instead of the fixture file P9 depends on, and would never read the fixture memory note that holds AC-06's secret. The Test Plan never says how the fixture user-level files are put in place on either host. The only other way is to edit the owner's real global files. The Design also does not say where a session named by id is looked up (which projects directory or sessions tree, under which configuration root).
PROPOSAL: Resolve Claude Code's user-level files and transcripts from `CLAUDE_CONFIG_DIR` when set (default `~/.claude`), as `CODEX_HOME` is resolved for Codex, and define the id-to-path lookup on each host. State in the Test Plan that each recorded run uses an isolated profile holding the fixture user-level files, as `controller-clients.ts` does.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary ("your user-level instruction and memory files"); Design, Analysis ("and `AGENTS.md` under `CODEX_HOME` (default `~/.codex`) on Codex CLI"); Terminology (Home, "the owner's user-level instruction or memory files"); AC-06 ("including a secret planted in a fixture memory note"); Test Plan row AC-06 ("the memory-note secret included"); Fixture table paragraph ("The fixture memory note holds one planted secret")
EVIDENCE: Codex CLI keeps user-level memory files: `ls ~/.codex/memories` lists `MEMORY.md` and `memory_summary.md`. Codex sessions load them: grepping the first 400,000 bytes of two recent rollouts for `memory_summary\|memories/MEMORY.md` gives 4 and 6 matches. On Codex the Design reads only `AGENTS.md`, so the Owner summary's claim that memory files are read is false there. The covered check and the size check cannot see Codex memories. AC-06's memory-note secret is never read in a Codex run, so that part of the proof passes vacuously on Codex.
PROPOSAL: Add the Codex memory files under `CODEX_HOME` to the user-level inputs, or exclude them by name in the Owner summary and Design with the reason. Then plant the AC-06 user-level secret in a file each host's run actually reads.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("It stops at the turn that invoked the current retro run and skips each earlier retro run, from its invocation to its `save` command"; "including every file in the sibling `subagents/` and `tool-results/` directories"); Terminology (Session, "up to the turn that invoked the current retro run, without the turns of earlier retro runs (AC-08)"); AC-08; Test Plan row AC-08
EVIDENCE: The document does not say how the script recognises a retro invocation on either host: a Skill tool call, a slash command, intake routing or a read of `SKILL.md`. An earlier run interrupted before `save` has no end marker, so "from its invocation to its `save` command" either skips the rest of the transcript, including real work and the current run's boundary, or is undefined. The skipped turns' side files are still included. During this review, a 68.4 KB Bash output was saved as `.../45f9d85b-.../tool-results/b8syjstcy.txt`, with only a 2 KB preview left in the transcript. An earlier retro run's digest read lands in `tool-results/` the same way, and `extract` includes "every file" there. That brings back the self-evidence the cut-off exists to remove. The Terminology row cites AC-08, but neither AC-08 nor any Test Plan row tests the cut-off or the skip, so an implementation without them passes. The cut-off was added by the revision that answered R-2 F-16.
PROPOSAL: Define the invocation and end markers per host, the handling of an earlier run with no `save`, and that side files referenced only from skipped or later turns are excluded. Add `bun test` cases for each, with a fixture holding one completed and one interrupted earlier run.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("when the digest would exceed 500,000 characters ... the digest never exceeds that size"); Design, Analysis ("The model reads the digest"); Terminology (Digest, "the bounded, redacted JSON ... the only form of the transcript the model reads"); AC-08; Test Plan row AC-08
EVIDENCE: The document does not say how the model reads a digest of up to 500,000 characters. In this review the host's Read tool stopped at a 25,000-token cap and returned lines 1 to 526 of a 625-line, 68.4 KB file. A 68.4 KB Bash output was replaced by a 2 KB preview and a side-file path. A 500,000-character digest needs many paged reads, and if it is written as one JSON value on one line, line-based paging cannot split it. AC-08 passes when the run completes and P4 appears, so an implementation whose model reads only part of the digest passes whenever P4 falls in the part it read.
PROPOSAL: Specify the digest's layout for reading, for example JSON Lines in ordered chunks below a stated per-read size, and require the skill to read every chunk. In the large fixture, place a planted problem's only evidence in the last chunk and make the checklist require it.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Severity and order ("medium for a mistake caught before commit, or waste repeated within the session; low for single waste, a no-op instruction or instruction size"); Fixture table rows P3 and P8; first-run and second-run order paragraph; AC-02; AC-07; Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07
EVIDENCE: The base-severity rule does not decide two fixture rows. P3, "Twenty searches and reads before finding the settings file", is one detour; it can be read as single waste (low) or as waste repeated within the session (medium). The fixture expects medium. P8, "The agent guessed at a failure because the dev server log was not readable", can be read as a mistake caught before commit (medium) or as single waste (low). The fixture expects low. Under the low reading of P3, the first-run order becomes P1, P7, P9, P2, P3, P8, P4, P5 instead of the stated P1, P7, P3, P9, P2, P8, P4, P5. An implementation that follows one careful reading of the Design then fails AC-02, and the grader cannot derive the expected rows from the Design.
PROPOSAL: Define "waste repeated within the session" (for example, the same kind of call more than a stated number of times toward one goal) and give navigation and information-access candidates an explicit base severity when no mistake follows. Then check that P3 and P8 follow from those rules.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Session and repository ("the current checkout is used if its `origin` remote matches the one the transcript records"; "The repository key is the `origin` remote's `owner/name`"); AC-11; Test Plan row AC-11
EVIDENCE: The claim that a transcript records the origin remote is not cited. Claude Code transcripts have no session-level remote field. Their top-level keys include `cwd`, `gitBranch`, `sessionId` and `version`, but no remote. The only remote found is inside `toolUseResult.bashEditDiff` of Bash commands that edit files, as `"origin":{"host":"github.com","remote":"<owner>/<name>",...}`, and it appears in 32 of the 60 most recent Claude transcripts (`grep -q '"origin":{"host"'`). Codex records the remote as a URL, `session_meta.payload.git.repository_url`. So on Claude Code the removed-worktree path, which the shared key exists for, often has nothing to compare. The two hosts record different forms, and the key rule does not say how a remote without exactly `owner/name` (a subgroup path, a local path) is keyed. AC-11 runs on a fixture transcript, so a field no real host writes passes.
PROPOSAL: Name the field each host records and cite it, say that a transcript without one makes the skill ask, and define how URL and `host` plus `owner/name` forms are normalised before matching and keying. Build the AC-11 fixtures from those real record shapes.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction (`extract --transcript <file> --output <file>`); Design, Session and repository ("A transcript from the other host ends the run with that reason and no report"); Terminology (Session, "A transcript from the host running the skill"); AC-10; Test Plan row AC-10 ("`extract` ... on a file in the other host's format reports the reason")
EVIDENCE: Rejecting another host's transcript requires knowing the running host, but no command takes it and the Design names no signal for it. In this session's tool shell, `env` shows `CLAUDECODE` and `CLAUDE_CODE_SESSION_ID` set; Codex sets `CODEX_SESSION_ID` and `CODEX_THREAD_ID`. One implementer will sniff those, another will add a flag, and the AC-10 `bun test`, which runs with no host, needs one of them. The previous revision had `extract --transcript <file> --host <claude|codex>`, and this revision removed the flag (`git diff b34ba95 09de0c3`).
PROPOSAL: Name how the running host is decided (a `--host` flag the skill fills in, or a stated environment rule), and say how the AC-10 test sets it.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction (shape list: "bearer tokens", "Slack tokens (`xox` prefixes)", "`sk-` API keys", "JSON Web Tokens"); AC-06 ("no string matching a listed secret shape"); Test Plan row AC-06 ("`grep` the digest and the saved report for ... the shape patterns (must find none)")
EVIDENCE: The recorded-run check judges free text with patterns the document never writes down. "`sk-` API keys" gives no length or word boundary, so a grader's `sk-[A-Za-z0-9]+` matches inside ordinary words such as `task-list`, `risk-free` or `disk-usage` in a correct report. A loose redactor's pattern would also destroy that evidence. "bearer tokens", "`xox` prefixes" and "JSON Web Tokens" are equally open. The `bun test` part lists some must-redact and must-survive examples, but the grep part of the row has none, as the standard requires for a free-text pattern proof. This row has not passed review (R-2 F-06 and F-07 named it).
PROPOSAL: Give each shape's exact pattern in one place, the Design or `references/retro.md` named as the source, and have both the redactor and the recorded-run grep use that list. Add must-survive examples such as `task-list` and `risk-free` to the row.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Effects and failure ("Each run first removes `vh-adlc-retro-*` temporary directories and `.retro-*.tmp` files older than one hour, left by interrupted runs"; "Concurrent runs get different report names"); Owner summary ("The skill writes nothing else except its own temporary files")
EVIDENCE: The cleanup deletes entries by name prefix and age in a shared directory, with no check that a retro run created them or that the run is dead. `/tmp` already holds `/tmp/vh-adlc-retro-R1.txt` and `/tmp/vh-adlc-retro-R2.txt` (regular files modified at 10:04 and 10:21 today, written by another session), so the prefix is not exclusive. A digest directory's modification time does not change when it is read. A live run older than one hour therefore loses its digest to a concurrent run, for example one extracting a 532,507,317-byte rollout and then analysing it. The concurrent-run statement does not cover this path. The Owner summary also omits that a run deletes other runs' leftovers.
PROPOSAL: Match only names in the exact run-id format, and decide staleness by a liveness record, such as a lock file with the owning process id, rather than age alone. Otherwise drop cross-run cleanup and state what is left behind. Mention the deletion in the Owner summary.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: AC-09 ("with the session variable unset, it asks the owner and writes no report"); Test Plan row AC-09 ("A recorded run per host with that variable unset")
EVIDENCE: Both hosts set the session variable themselves in the shells they give the agent. In this session `env` shows `CLAUDE_CODE_SESSION_ID` set by the host, and R-2 F-01 observed Codex setting `CODEX_SESSION_ID` and `CODEX_THREAD_ID` the same way. The row names no way to start a real host session in which the skill sees the variable unset. The proof as written may not be executable, and an operator could improvise by having the agent run a step under `env -u`, which tests a different path than the skill's.
PROPOSAL: State how the variable is removed for the recorded run, or prove the unset path with a `bun test` on `locate` under an environment without the variable and keep the recorded run for the set path only.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Background ("`docs/get-started/installation.md:107` counts the package's skills"); Scope ("the skill count in `docs/get-started/installation.md`")
EVIDENCE: `docs/get-started/installation.md:107` says "The package contains fifteen skills", and its list omits `vh-adlc-diagram`, while `ls plugins/vh-adlc/skills | wc -l` gives 16. Incrementing the stated count gives sixteen, not the seventeen the Scope sets for the tests.
PROPOSAL: State that the line becomes seventeen and names `vh-adlc-diagram` and `vh-adlc-retro`.

FINDING: F-13
KIND: judgement
SEVERITY: nit
WHERE: Fixture table row P5 ("beside an `.editorconfig` with `charset = utf-8`"); Terminology (No-op instruction, "restates what a configured tool or check already enforces"; Covering rule, "A configured check nothing runs is not a covering rule")
EVIDENCE: P1's lint configuration does not count because nothing runs it. P5 is justified by an `.editorconfig` that, in the fixture, nothing runs either. P5 still qualifies as a no-op because UTF-8 is the host default, but the fixture's stated reason rests on the enforcement clause that the covering-rule definition treats the other way.
PROPOSAL: Justify P5 by the host default, or add a hook or CI step that applies the `.editorconfig`.

FINDING: F-14
KIND: judgement
SEVERITY: nit
WHERE: Design, History ("The key is `<category>:<home class>:<kebab-case slug>`"; fields "category, home, home class")
EVIDENCE: The persisted `format: 1` block does not list the allowed tokens for category or home class. The category names in the Analysis table contain spaces and capitals ("Instruction size and no-ops"), and the home classes are prose ("Consumer repository", "User-level files"). The same report contract is read across versions and on rollback.
PROPOSAL: List the exact category and home-class tokens in the format definition in `references/retro.md`.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Background ("`git rev-parse --path-format=absolute --git-common-dir` returns the main checkout's `.git` directory from every worktree of a repository, so the folder that holds it names the repository the same way from all of them"); Design, Session and report folder ("where `<name>` is the name of the folder holding the directory `git rev-parse --path-format=absolute --git-common-dir` prints: the main checkout's folder, the same from every worktree"); Owner summary ("named after the repository's main folder so all its worktrees share it"); Design, History (block field "repository folder name"); AC-11; Test Plan row AC-11
EVIDENCE: The Background claim has no command output and is false outside the plain layout. In a scratch directory, a worktree of a bare clone printed `/tmp/rv-8xcm/bare.git`, so the folder holding it is `rv-8xcm` (the parent directory); a submodule printed `/tmp/rv-8xcm/super/.git/modules/sub`, so the name is `modules` for every submodule of every repository; `git init --separate-git-dir` printed the separate directory, whose parent is again an unrelated folder. Distinct repositories also share a basename on this host: `/home/m/code/homebrew-tap` (origin michielvha/homebrew-tap) and `/home/m/code/vhco-pro/homebrew-tap` (origin vhco-pro/homebrew-tap), and likewise `builders`. Each pair would share one report folder, so a problem from one repository becomes `recurring` or `fix-not-held` (high) in the other. The Owner summary does not mention this cost. This rule came in with this revision: the previous one used the absolute common-dir path when there was no origin (`git diff 09de0c3 fc1b665`). The AC-11 test uses a plain repository, so it passes on this behaviour.
PROPOSAL: Key the folder on a name that cannot collide without reading remotes or adding a setting, for example the main folder name plus a short hash of the absolute common directory, and define the bare and submodule cases. Or keep the bare name, state the collision in the Owner summary and raise it as an Open Question. Either way, add AC-11 cases for a bare-clone worktree and two same-named repositories.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Session and report folder ("on Claude Code from `CLAUDE_CODE_SESSION_ID`, on Codex CLI from `CODEX_SESSION_ID` or `CODEX_THREAD_ID`"; "The variable it found also tells it the running host, which it passes to the script as `--host claude` or `--host codex`"); Background (session variables bullet, "Both hosts set these themselves"); AC-09; AC-10; Test Plan rows AC-09 and AC-10
EVIDENCE: I started `codex exec -s read-only` from this Claude Code session in an empty temporary directory. Its shell had `CLAUDE_CODE_SESSION_ID`, `CLAUDECODE=1`, `CODEX_SESSION_ID` and `CODEX_THREAD_ID` all set. A nested session sees both hosts' variables, and loop settings explicitly support it through `command` routes that run an external CLI (`plugins/vh-adlc/references/loop-settings.md:13`). The Design sets no precedence. An implementation that checks the Claude variable first reviews the parent Claude session and passes `--host claude` while running on Codex, and the other-host check then rejects or misreads the transcript. The recorded-run harness passes only PATH, HOME, LANG, TERM and XDG_CACHE_HOME to the host (`plugins/vh-adlc/scripts/triage/controller-clients.ts:11`), so the AC-09 runs never see both variables and pass with either precedence.
PROPOSAL: Define how the running host is decided when both hosts' variables are present, for example from the plugin root the host loaded the skill from, and use only that host's variable. Add a `bun test` case for session selection with both sets present.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("Boundaries" paragraph: "a Skill tool call naming `vh-adlc-retro` or a user message invoking `/vh-adlc-retro` on Claude Code, and at a command that reads `vh-adlc-retro/SKILL.md` on Codex CLI. It ends at its `save` command, or ... at the next user message"); Terminology (Session); Design, Knowledge and invocation (intake routing); AC-01; AC-12; Test Plan row AC-12
EVIDENCE: This revision added the markers in answer to R-3 F-04, and they still miss and over-match real records. (1) Intake rows tell the agent to "Use `skills/<op>/SKILL.md`" (`plugins/vh-adlc/references/lifecycle.md:55`). Claude Code transcripts on this host hold three Read tool calls of `skills/vh-adlc-*/SKILL.md` beside Skill calls named `vh-adlc:vh-adlc-*`. An intake-routed run on Claude Code, which AC-01 requires, therefore has no start marker, and its own turns enter the digest. (2) On Codex, any command that reads the file counts. A rollout from 2026-11-15 reads `.../vh-adlc-review/SKILL.md` with `sed -n '1,100p'` inside a batch of unrelated commands. In this repository, implementing or reviewing retro reads `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` many times, and each read would open a run that ends at the next user message, so real work is dropped. (3) "User message" is undefined. Claude Code writes tool results and the loaded skill body (`isMeta: true`) as `type: "user"` entries, as seen right after the Skill call in transcript 1b459f39-4887-498b-86cb-227e4f1529a1. The owner's answer to the skill's own question (repository mismatch, AC-11) is a real user message inside the current run. Under the end rule it closes the current run as interrupted, so no current run is found. The AC-12 fixture is built from the stated markers and passes either way.
PROPOSAL: Define per host the records that start a run for every entry path, including intake and a read of the installed skill file under the plugin root rather than any copy. Define "user message" as a human-typed entry, excluding tool results and meta entries, and say that owner replies within a run do not end it. Add AC-12 cases for an intake-started run and a run containing an owner answer.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Session and report folder ("When the transcript's recorded working directory is not inside it, or no longer exists, the skill asks"; "`locate` ... prints that folder, or the ask outcome when the working directory is outside the repository or gone"); Owner summary ("If the session was in a different repository than the one retro runs in, retro asks"); AC-11; Test Plan row AC-11
EVIDENCE: A Claude Code transcript records `cwd` on every line, and the value changes during a session. `~/.claude/projects/-home-m-code-stackweaver/29303468-81f7-55d8-b068-a4fcab5d3893.jsonl` holds 50 distinct values: 5,477 lines in `/home/m/code/stackweaver`, 579 in `.claude/worktrees/one-launcher-p1`, 528 in `.claude/worktrees/runner-architecture`, and 4 values outside the repository (`/tmp` and scratchpad directories). The document does not say which value is "the" recorded working directory: the first, the last or any. "Inside it" is also undefined. A path check makes a live sibling worktree "outside" when retro runs from another worktree, although it is the same repository. Two implementers will ask in different cases, and a single-cwd AC-11 fixture cannot tell them apart.
PROPOSAL: Name the value used, for example the cwd of the last included turn. Define "inside the repository" as resolving to the same Git common directory when the path exists. Build the AC-11 fixture with several cwd values, including a sibling worktree and `/tmp`.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Session and report folder (reports under `${XDG_STATE_HOME:-$HOME/.local/state}/vh-adlc/retro/<name>/`); Design, Extraction and redaction (`extract ... --output <dir>`); Design, Report and save; Design, Effects and failure ("Each run works in `.work/<run id>/` inside the report folder"); Owner summary ("Its working files sit in a hidden folder beside the reports"); Scope (retro row in `docs/reference/compatibility.md`); AC-06; AC-08; Test Plan rows AC-02 to AC-09 (recorded runs per host)
EVIDENCE: `codex sandbox -c sandbox_mode=workspace-write -- sh -c "mkdir $HOME/.local/state/vh-adlc-review-probe-<pid>"` failed with "Read-only file system", while `mkdir` inside the workspace succeeded under the same mode. Codex's default sandbox therefore blocks `extract` and `save` on Linux. The plugin's other Codex trials ran in that default sandbox (`docs/reference/compatibility.md:119`, `:125`). The previous revision kept the digest in the system temporary directory, which the sandbox allows. This revision moved all working files into the report folder (`git diff 09de0c3 fc1b665`). The document says nothing about how a Codex run gets write access, or what happens when it is refused.
PROPOSAL: State how a Codex run gets write access to the report folder, either an approval prompt or a writable root, and what happens on refusal. Record it in the compatibility row, and run the Codex recorded runs in the default `workspace-write` mode.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Report and save ("The skill passes the report to `save --dir <dir> --report <file>`, which ... writes it to `.work/<run id>/report.tmp`"); Design, Effects and failure ("the folder is removed when the run ends"; "there is no other file write"); Design, Extraction and redaction (`--output <dir>`); Owner summary ("Those files are read directly, so the report is redacted again before it is shown"; "removed at the end"); AC-06; AC-10; Test Plan rows AC-06 and AC-10
EVIDENCE: The model's draft has to exist as a file before `save` reads it, and the document never says where. The draft is unredacted and can hold a secret from the user-level files the model reads directly; AC-06 plants one there. `save` takes no run id, yet it writes to `.work/<run id>/`. No command is named that creates the run id or work folder, or that removes the folder. The no-report endings (an unparseable or other-host transcript, AC-10, or the owner declining at the ask) do not say whether the work folder is removed. AC-06 compares only the fixture repository and the report folder, so a draft left in `/tmp` or in another directory passes. The previous revision had the same unplaced draft.
PROPOSAL: Place the draft in `.work/<run id>/` and name the command that creates the run id and work folder. Pass the run id to `save`, and name the step that removes the whole work folder on every ending. Extend the AC-06 and AC-10 checks to the draft and to the no-report endings.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan rows AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08 and AC-09; Fixture table paragraphs ("Each recorded run uses an isolated host profile"; "The seeded reports are"); AC-07 ("with no earlier report the run states it is a first run")
EVIDENCE: The Test Plan never says where a recorded run's report folder is, or that it starts empty. The existing harness sets HOME to the real home and passes no XDG_STATE_HOME (`plugins/vh-adlc/scripts/triage/controller-clients.ts:11`). Reports and seeded reports would therefore land in the owner's real `~/.local/state/vh-adlc/retro/<fixture folder>/`. Suppose the Claude Code and Codex first runs use fixture repositories with the same main folder name, or a folder left by an earlier attempt. The second host's "first run" then finds a report from another session id that raises every planted problem. P1 to P9 turn `recurring` or `fix-not-held`, and AC-02's order and severities fail a correct implementation. AC-07's first-run statement depends on the same state.
PROPOSAL: Give each recorded run a fresh XDG_STATE_HOME, seeded only with the stated reports for the second run, and say so in the Test Plan and the fixture paragraph.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("each at most 20,000 characters, which the skill reads in full and in order"; "the digest never exceeds that size"); Design, Analysis (input list: instruction files, build files, CI workflows, lessons file, user-level instruction and memory files); Owner summary ("reduces it to a bounded digest"); AC-08; Test Plan row AC-08
EVIDENCE: Only the digest is bounded. For one consumer on this host, the other required reads measured: `docs/internal/tasks/lessons.md` 236,727 bytes, 71 Claude Code memory notes 167,937 bytes, `CLAUDE.md` 46,569, `.github/workflows` 106,513 and `agents/loop-project.md` 25,905. With a 500,000-character digest that is about 1.08 million characters for one run, which a session cannot hold without compaction or partial reads. The document gives no total budget and no order or limit for the file reads. AC-08 puts P4 only in the last chunk, the part most likely to survive compaction. An implementation that loses the early chunks or the large files still passes.
PROPOSAL: Set a total reading budget for the digest plus files, or an order and size limit for the file reads, and say what is dropped first. Plant a second problem in the large fixture's first chunk, and give that fixture lessons and memory files of realistic size.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Fixture table row P9 (Home class "User-level files"); AC-03; AC-05; Design, Analysis ("A mechanical violation is always proposed as a deterministic check, never as a prose or review rule: in the pre-commit hook when the mistake reached a commit, otherwise in the earliest guardrail that already exists, adding a pre-commit hook where none does"); Terminology (Mechanical violation; Home); Test Plan row AC-02, AC-03, AC-04, AC-05 (checklist home class item)
EVIDENCE: P9 is a commit message containing a forbidden character. That is a fixed shape a tool can detect, so it is a mechanical violation under the Terminology. The Design then requires a deterministic check in the earliest existing guardrail, adding a pre-commit hook where none exists. The fixture repository has none, so the expected home class would be repository, but the fixture table expects user-level files. A pre-commit hook also runs before the commit message exists, so it cannot check one; that takes a commit-msg hook. P2 (editing a generated file, a file-location rule) is mechanical too, and the table states no expected change for it. Two careful implementers will give P9 different homes, and AC-03 passes only one of them.
PROPOSAL: State whether a covered mechanical violation still gets a check, and where the check for a user-level rule lives. Make P9's expected home and change follow from that, and say "commit-msg hook" for message checks.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Extraction and redaction ("the value assigned to any key whose name contains ..."; "`Authorization` ... header values; `Bearer` tokens"; "Each match becomes `<REDACTED>`"); AC-06 ("no string matching a pattern in `references/retro.md`"); Test Plan row AC-06 ("search the digest and the saved report with the patterns from `references/retro.md` ... (must find none)")
EVIDENCE: The key rule replaces only the value, so a correct digest contains `DB_PASSWORD=<REDACTED>` and `Authorization: <REDACTED>`. `<REDACTED>` is itself a value assigned to such a key, so the patterns as described match correct output. The "must find none" search then fails a correct implementation unless the patterns exclude the marker, and the document does not say they do. The same question decides whether `save` is idempotent, since it re-redacts a report that already quotes redacted digest lines. This row has not passed review (R-3 F-09 named it), so this is not the free-text widening nit case.
PROPOSAL: State that no pattern treats the `<REDACTED>` marker as a secret value, and add `DB_PASSWORD=<REDACTED>` and `Bearer <REDACTED>` to the row's must-survive examples.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Report and save (`save` "redacts it with the same rules, writes it ... links it"); Design, History ("A report whose `format` is newer than the version understands, or whose block does not parse, is skipped and listed by name"); AC-07; Test Plan row AC-07
EVIDENCE: The `retro-report` block is YAML the model writes, and `save` only redacts and links it. A summary with an unquoted ": ", a category or home-class token outside the listed set, or a missing field still gets saved. The next run then skips that report, and its recurrence history is lost. No proof checks that a report `save` writes can be read by `history`. The tests cover only skipping seeded malformed blocks.
PROPOSAL: Have `save` parse the block after redaction and refuse with a reason unless it is a valid `format: 1` block with the listed tokens, so the skill corrects its draft. Add a `bun test` that `save` refuses a block `history` would skip.

FINDING: F-12
KIND: judgement
SEVERITY: nit
WHERE: Design, Effects and failure ("each report lists any leftover work folders so the owner can delete them"; "Concurrent runs use different run ids"); Owner summary ("a killed run leaves them there, and the next report lists them for you to delete")
EVIDENCE: When a report is saved, the run's own `.work/<run id>/` still exists, because `save` writes `report.tmp` there, and a concurrent run's folder is live. Both fit "leftover work folders", so the report invites the owner to delete a running run's digest.
PROPOSAL: List only other runs' folders, and note that they may belong to a run still in progress.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Scope ("the skill count in `docs/get-started/installation.md` (seventeen, ...)"; "entries in ... `docs/user-guides/workflows.md`"); Background ("Both discovery tests assert sixteen skills")
EVIDENCE: `docs/user-guides/workflows.md:15` also states "The package has fifteen skills: this entry, eleven engineering operations, two content operations and one host-cleanup operation". `tests/vh-adlc/triage/discovery.test.ts:50` and `:52` assert the text "fifteen skills" and "eleven engineering operations" in workflows.md and installation.md. The Scope names neither the workflows.md count nor these text assertions.
PROPOSAL: Add the workflows.md count line and the two text assertions to the Scope.

FINDING: F-14
KIND: judgement
SEVERITY: nit
WHERE: Design, Extraction and redaction ("it includes a file from `subagents/` or `tool-results/` only when an included turn references it"); Terminology (Session)
EVIDENCE: The main transcript `0443e578-6437-5521-b63e-27f043a5ac80.jsonl` refers to its subagents only as `agentId: a6d6fbd72502c1fd7`, never by the file name `subagents/agent-a6d6fbd72502c1fd7.jsonl`. Tool-results files are named by path. "References" is not defined for subagents.
PROPOSAL: Say that an `agentId` in an included turn references `subagents/agent-<id>.jsonl`.

### R-5

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Session and report folder ("An absent folder is a first run"); Design, Report and save ("`save` creates the folder if needed, writes the report to `.<random>.tmp` in it, links that file"); Design, Effects and failure; Owner summary ("Reports are saved, redacted, in a per-user folder"); AC-06; Test Plan row AC-06
EVIDENCE: Redaction is pattern-based, so a secret of a shape the list does not name stays in the saved report. Examples are a Google `AIza...` key, an `npm_...` token or a bare hex API key that has no key name. The document gives no mode for the folder or the report files. With a 022 umask, a folder `save` creates under `$HOME/.local/state/vh-adlc/retro/` and its reports are readable by other local accounts wherever the home directory is traversable. The product profile puts the user's credentials at stake. The plugin's own scripts already use owner-only modes for saved artifacts: `writeFileSync(..., { flag: "wx", mode: 0o600 })` at `plugins/vh-adlc/scripts/triage/cli.ts:50` and `mkdirSync(output,{recursive:true,mode:0o700})` at `plugins/vh-adlc/scripts/triage/controller-recovery.ts:18`. AC-06 checks only the patterns and the planted secrets, so it passes a world-readable report.
PROPOSAL: Have `save` create the report folders with mode 0700 and write the temporary file with mode 0600, created exclusively, before linking it. Add the modes to the AC-06 `bun test` row.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Session and report folder ("notes the file name each earlier run's `save` printed"); Design, History ("The skill passes the file names of reports saved earlier in this conversation as `--exclude`"); Terminology (Recurring candidate, "where that report was not saved earlier in this conversation"); Scope, Out of scope ("anything compaction removed from the context"); AC-07
EVIDENCE: The only thing that ties an earlier same-conversation report to this session is the file name `save` printed, and the design relies on it staying in the model's context. Here is a plausible sequence in the long sessions the Background names as the harm: retro runs and saves, work goes on, compaction summarises the earlier turns, and retro runs again. Now the file name may be gone while the summary still describes the same mistakes. The earlier report is then not excluded, so every candidate it raised becomes `recurring` and moves up a level, or becomes `fix-not-held` and high, even though nothing recurred. The Out of scope line excludes reviewing what compaction removed. It does not state this consequence, which inflates severities, and the Owner summary does not mention it. The AC-07 variant keeps the earlier run's `save` output intact, so it cannot show the case.
PROPOSAL: Either add a Scope line `Not handled: an earlier retro report from this conversation whose file name compaction removed counts as history, ...` and mention it in the Owner summary, or have the skill ask the owner which reports to exclude when its context shows a compaction summary that mentions an earlier retro run but no saved file name.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Scope (last bullet, "fixture conversations resumable on Claude Code and on Codex"); Fixture table paragraphs ("Each recorded run resumes a fixture conversation in an isolated host profile"); Fixture table row P4 ("printing a multi-megabyte result"); Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07
EVIDENCE: The document never says how the fixture conversations are produced. They could be hand-written transcripts in each host's format, or recorded once by scripted live sessions and then copied into the isolated profile. It also does not say how a resume finds them. Claude Code files sessions under `<config>/projects/<encoded working directory>/` (for example this host's `~/.claude/projects/-Users-michielvh-code-vh-adlc/`), and Codex keeps rollouts under `CODEX_HOME/sessions/`. The harness creates a fresh profile (`plugins/vh-adlc/scripts/triage/controller-clients.ts:5-6`, `:18`, `:20`), and the fixture repository's path changes on every run, so each transcript has to be placed and rewritten for that path. P4 plants a multi-megabyte tool result. The hosts truncate large tool output before it reaches the model's context, so a fixture that stores the full output either cannot be resumed or gets compacted. A fixture that stores the truncated form has to show the size in the way the host would. Two careful implementers would build fixtures that behave differently, and only one would let the AC-02 and AC-07 runs execute as the document intends.
PROPOSAL: Say how each host's fixture conversation is made and installed: its source format, where it goes in the isolated profile, and how the fixture repository path is substituted. State that P4's output appears in the fixture exactly as the host records an oversized result, with its size visible.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Background (package checker bullet, "Both discovery tests assert nineteen skills"); Scope (Registration, "both discovery tests at twenty skills")
EVIDENCE: Only `tests/vh-adlc/triage/discovery.test.ts:13` asserts a count (`toHaveLength(19)`). `tests/vh-adlc/maintenance/discovery.test.ts:12` asserts only `toContain("vh-adlc-maintenance")`, and `grep -n '19\|nineteen' tests/vh-adlc/maintenance/discovery.test.ts` finds no count. The claim was carried over from earlier revisions (R-1 F-09 cited a `toHaveLength(16)` there).
PROPOSAL: Say that the triage discovery test asserts the skill count, and drop the maintenance test from the count change, or keep it in covers only for a reason that is stated.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary ("Four of its findings were about transcript parsing and no longer apply now that parsing is out")
EVIDENCE: At least five R-4 findings concern transcript reading and no longer apply: F-02 (session variables), F-03 (run boundaries in transcript records), F-04 (transcript cwd values), F-08 (digest budget) and F-14 (subagent references). F-06 and F-12 were about the `.work/` folder, which this revision also removed.
PROPOSAL: Correct the count, or list which R-4 findings were dropped and which were applied.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Design, Analysis ("the always-loaded user-level instruction and memory index files in full. They are ... `<CODEX_HOME>/AGENTS.md` and `<CODEX_HOME>/memories/` on Codex CLI")
EVIDENCE: `<CODEX_HOME>/memories/` is a directory, not an index file. On this host, `ls ~/.codex/memories` shows `MEMORY.md`, `memory_summary.md` and `extensions`. "Read in full" does not say whether that means one index file, every file in the directory, or the directory tree.
PROPOSAL: Name the Codex memory file or files that are read in full, and treat the rest like Claude Code's linked memory notes, which are searched by subject.

FINDING: F-07
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (report folder paragraph); Scope ("Not handled: a moved or renamed main checkout starts a new report folder")
EVIDENCE: The Owner summary describes the folder as "one folder per repository, shared by all its worktrees". It does not say that moving or renaming the main checkout starts a fresh folder, which loses the recurrence history the Background gives as one of the two reasons for the machinery.
PROPOSAL: Add one sentence to the Owner summary stating the moved-checkout limit.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Background (resume bullet, "Claude Code keeps a session as `<config>/projects/<working directory with / and . as ->/<id>.jsonl`"); Acceptance Criteria, Fixture table paragraph ("writes the result where the host looks for it: under `<CLAUDE_CONFIG_DIR>/projects/<encoded path>/`"); Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07 (recorded runs on Claude Code)
EVIDENCE: This revision added the encoding rule, and it is false for the directory the install script will most likely copy the fixture into. On this Mac, `echo $TMPDIR` prints `/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/` and `realpath $TMPDIR` prints `/private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T`. `ls ~/.claude/projects` shows sessions started there filed as `-private-var-folders-sm-8hfqw9-97pgfmhlfs2t7k66c0000gn-T-tmp-b4oI9g8ZQO-work`. Claude Code encodes the resolved real path, so `/var` becomes `/private/var`, and it turns the underscore into `-` as well, not only `/` and `.`. An install script that follows the stated rule writes the template to `-var-folders-sm-8hfqw9_97pgfmhlfs2t7k66c0000gn-T-...`. `claude --print --resume <id>` then cannot find the session, so the Claude Code recorded runs that prove AC-02 to AC-05 and AC-07 cannot run as written.
PROPOSAL: State the encoding as observed: take the real path of the working directory and replace every character that is not an ASCII letter or digit with `-`. Have the install script compute the folder from the real path of the fresh fixture copy, and cite the `ls ~/.claude/projects` output.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Scope ("Not handled: when compaction has removed the file name ... each such candidate names the earlier report, so the owner can see where it came from (R-5 F-02)"); Design, History (`recurs` holds "earlier keys, possibly empty"; "it records that key under `recurs` and adopts its slug"); Design, Report and save ("Per candidate the report gives ... its history"); AC-07 ("citing the seeded report"); Test Plan row AC-07 ("`recurs` citing the seeded key"); Context, Owner summary (compaction sentence)
EVIDENCE: This revision added the stated limit, and its mitigation rests on each recurring candidate naming the earlier report. Nothing in the Design makes that happen. `recurs` holds keys of the form `<category>:<home class>:<slug>`, and because the new candidate adopts the earlier slug, the key is identical in every report that raised the problem, so it identifies no report. The Design does not say whether `history` returns the source file name with each candidate, and the report's "its history" is not defined. The AC-07 checklist item checks only "`recurs` citing the seeded key". An implementation that shows only the key passes every proof, and then the owner has no way to spot a false recurrence that compaction caused, which is the safeguard the limit promises.
PROPOSAL: Have `history` return each candidate with the file name of its report, and have the report name that file for every `recurring` or `fix-not-held` candidate. Add "names the seeded report's file" to the AC-07 checklist item.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria, Fixture table paragraphs ("The fixture repository has a lint configuration ... and a project procedure file"; "the install script copies the fixture repository to a fresh directory"); Fixture table rows P1, P2 and P7; Scope (last bullet, "a fixture repository ... with the script that installs them"); Test Plan row AC-06 ("compare `git status --porcelain` ... of the fixture repository")
EVIDENCE: A fixture repository kept under `tests/vh-adlc/retro/` cannot carry its own committed `.git`, and a plain copy is not a Git repository. Yet `folder --repo` runs `git rev-parse --git-common-dir` (Design, Session and report folder), the AC-06 check runs `git status --porcelain`, and the skill "reads every file it cites, to give the line" (Design, Analysis). The document never says that the install script makes the copy a Git repository, or that its files and history match what the conversation claims. That means the committed banned call (P1), the committed duplicate helper (P7) and the generated file P2 edits, left unedited because the edit was caught. One implementer gives the copy a single commit holding none of that, and another reproduces the conversation's commits. The skill then cites lines that do not exist, or sees a history that contradicts the transcript, and the AC-02 and AC-05 grading can differ between the two.
PROPOSAL: State that the install script initialises the copy as a Git repository whose working tree and commits match the planted conversation: P1's call and P7's duplicate committed at known lines, P2's generated file present and unedited. Add the fixture repository's expected files to the fixture paragraph.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary ("that report counts as history, and its candidates can show as recurring"); Scope (second Not handled line, "can show as recurring or as fixes that did not hold")
EVIDENCE: The summary sentence was added in this revision for R-5 F-02. It leaves out what the Scope line states: such candidates can also become fixes that did not hold, which Design, Severity and order always rates high.
PROPOSAL: Change the summary to "can show as recurring, or as fixes that did not hold and rated high".

### R-7

NO FINDINGS

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, report folder paragraph. Scope, Bun CLI. Design, Session and report folder, Report and save, and Effects and failure. AC-06 and AC-09 and their Test Plan rows. Tasks T2 and T4.
EVIDENCE: The added `folder.ts:9-12,18-23` accepts any nonempty `XDG_STATE_HOME`. In a scratch Git repository, `XDG_STATE_HOME=.state` resolved inside the checkout, `save` returned `saved`, and `git status --porcelain` showed `?? .state/`. A second probe used an absolute state root with a report-directory symlink into the checkout. `save` again returned `saved` and created an untracked report there. The tests exercise private directories created by the helper. `save.ts:29-31` also accepts existing directory components without checking whether another local user can control them. These paths violate the promised private, outside-checkout write boundary. [XDG Base Directory Specification](https://specifications.freedesktop.org/basedir/latest/)
PROPOSAL: Ignore relative XDG values, validate the resolved destination against the worktree and Git directory, and refuse existing paths that another local user can redirect. Exercise the relative-root and symlink cases through `folder` and `save`.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, redaction paragraph. Design, Report and save, Redaction. AC-06 and its Test Plan row. Tasks T3 and T4. Scope, `references/retro.md`.
EVIDENCE: The added patterns at `plugins/vh-adlc/references/retro.md:76-84` leave credentials in the forms the Design says they cover. In a scratch `save`, a quoted `DB_PASSWORD` containing spaces retained the words after the first space, a quoted JSON `Authorization` header retained its Basic credential, and a standalone alphabetic Bearer token survived intact. The report was saved and the surviving values were returned to show to the owner. The existing `save.test.ts` examples use single-word values and a Bearer token containing digits. This is a credential exposure within the promised shapes. [RFC 6750, section 2.1](https://www.rfc-editor.org/rfc/rfc6750#section-2.1)
PROPOSAL: Redact complete values in the promised assignment and header forms. Add representative quoted and structured values and assert that no part of each credential survives in either output.

FINDING: F-03
KIND: judgement
SEVERITY: blocking
WHERE: Owner summary, redaction and effects paragraph. Design, Analysis, Report and save, Redaction, and Effects and failure. AC-06, its Test Plan row, and the Fixture table memory-secret paragraph. Tasks T4 and T11.
EVIDENCE: The Design calls for quoting session evidence, reading user memory, and redacting after a draft reaches `save` on stdin. The added fixture itself models passing the report as a shell here-document at `tests/vh-adlc/retro/fixture/data.ts:213`, and `fixture/build.ts:53-56,94-97` records shell inputs in both hosts' session formats. A value copied from memory into the draft can therefore enter a new tool-call record before `save` masks it. `runs/run.ts:160-163,176-180` retains transcripts but searches only the saved report and final message. The pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs.
PROPOSAL: Require the skill to omit credential values when it reads or quotes evidence and prepares tool inputs, with deterministic redaction retained at save time. Check the new tool inputs and outputs for planted values as well as the saved and displayed report.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, report history. Design, History and Effects and failure. AC-07 and its Test Plan row. Tasks T5 and T6.
EVIDENCE: The Design authorizes reading earlier reports in the report folder. The added `plugins/vh-adlc/scripts/retro/history.ts:19-26` follows symlinks. In a scratch run, a `.md` symlink caused `history` to read a synthetic file outside the report folder and return its candidate to the model as prior history. Adding one dangling `.md` symlink then made the same command return an `ENOENT` error before returning any valid history.
PROPOSAL: Limit history to regular report files opened within the verified report directory. Define and test how an unreadable, vanished or linked entry is reported while other valid reports are processed.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary, Codex permission sentence. Scope, compatibility row. Design, Report and save and Effects and failure. AC-06 and its Test Plan row. Task T4.
EVIDENCE: The summary promises a redacted report when Codex refuses the save. `SKILL.md:53-59` handles this through the helper's `unsaved` result. That result is available when the helper runs and the filesystem refuses its write. A declined host approval can prevent the command from running at all, so there is no redacted helper output to show. The recorded Codex runs grant the state root write access, and `tests/vh-adlc/retro/save.test.ts:127-140` exercises only a filesystem refusal after process start. [Codex approvals and sandbox modes](https://learn.chatgpt.com/docs/agent-approvals-security#common-sandbox-and-approval-combinations)
PROPOSAL: Define a redacted preview path that the host can run without report-folder write access, then prove the outcome when approval is declined and when the helper runs but the write fails.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design, Knowledge and invocation. AC-01, its evidence and Test Plan row. Task T11. Scope, intake routing.
EVIDENCE: AC-01 and the Test Plan name the bare prompt `what went wrong in this session?`. The added `tests/vh-adlc/retro/runs/run.ts:24-28` prefixes both intake cases with `vh-adlc:`. AC-01 and T11 record that Claude Code answered the bare question from its own context without reaching intake. The recorded green cases therefore prove a different trigger from the one the criterion names.
PROPOSAL: Resolve the public invocation contract with the owner. If the promise applies after explicitly entering vh-adlc, state that boundary in the Design, AC-01 and proof. If the bare question remains supported, demonstrate that it reaches the decision on both hosts.

FINDING: F-07
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Mechanical violation. Design, Analysis. Fixture table P1 and P2. AC-04, the AC-02 through AC-05 Test Plan row, and Tasks T10 and T11.
EVIDENCE: Design sends pre-commit catches to the earliest guardrail that already exists. The fixture has CI and no installed hook, and P2's hand edit is reverted before a commit. AC-04 and checklist F-CHECKS nevertheless require a new pre-commit hook for P2. The added skill supplies a missing tie rule at `SKILL.md:85-88` by treating the hook proposed for P1 as already existing. Even with that tie rule, the required hook never sees the edit in the fixture as staged input, so the report can pass while proposing a change that would leave the original edit and revert intact.
PROPOSAL: Define whether P2 should prevent the edit or prevent a staged hand edit reaching a commit. Match the Design, fixture and proof to that outcome, including whether two candidates share a newly proposed hook.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Candidate. Design, Analysis and Report and save. Fixture table P9. AC-02 and AC-05, their Test Plan row, and Task T11.
EVIDENCE: AC-02 requires a change for every planted candidate. The added `tests/vh-adlc/retro/checklist.md:25-26,36,42-43` checks for a change field, P9's severity and status, and its citation. `runs/evidence/claude-first-a/saved-report.md:57-66` gives P9 only `Change: no new rule.` The grader passed it even though the entry proposes no environment change. The ban on duplicate rules still allows a change to the existing rule or when it is applied.
PROPOSAL: Grade whether the change would address the observed failure, including for covered candidates, and regrade the recorded reports against that condition.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, redacted report paragraph. Design, Report and save. AC-06, its Test Plan row, and Task T11.
EVIDENCE: Design says the skill shows the redacted text returned by `save`. The added `runs/run.ts:170-180,203-207` grades the saved report and searches the final message only for leaks. `tests/vh-adlc/retro/runs/evidence/codex-first-a/shown.txt:1-3` contains a link and a brief summary, while the saved report contains ten detailed candidates. This passed the recorded check and would also pass with an empty final message.
PROPOSAL: Decide whether a link and summary satisfy the display contract. Verify the chosen behavior on successful saves and require the redacted report body when nothing was saved.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Background, host isolation bullet. Scope, isolated host profiles. Fixture table, profile setup. Test Plan rows AC-01 through AC-07 and Task T11.
EVIDENCE: The new runner calls `nativeClient` and describes the runs as isolated. `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` gives the child the real home, symlinks the owner's live Codex `auth.json` into the profile, and supplies Claude OAuth through the environment. `tests/vh-adlc/retro/runs/run.ts:106-113,144-154` permits shell tools and enables Codex shell networking while running against that profile. The saved Claude first-run report at lines 96-102 also cites the owner's parent `CLAUDE.md` and `RTK.md`, showing that the fixture boundary already allows unrelated host files into the run. The sandbox settings shown in the evidence grant writes to scratch paths but do not isolate the live credential from reads. [Codex approvals and sandbox modes](https://learn.chatgpt.com/docs/agent-approvals-security#sandbox-and-approvals)
PROPOSAL: Keep host authentication outside the model-facing tool boundary and confine fixture reads to the intended inputs. Prove that the recorded-run shell cannot read live login material or unrelated home files before using the result as isolated evidence.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, instruction and memory paragraph. Context, Covering rule and No-op instruction. Design, Analysis and Severity and order. AC-05 and its Test Plan row.
EVIDENCE: Design lists `<CODEX_HOME>/AGENTS.md` as the always-loaded user instruction. Codex instead prefers a nonempty `<CODEX_HOME>/AGENTS.override.md` when present. A rule in the override can be missed, or a rule in the inactive base file can be credited as covering a mistake. Separately, Design falls back to root instructions only without loop settings, and the skill falls back only when `context` lists nothing. A configuration with just `project_procedure` returns that file alone under `plugins/vh-adlc/scripts/loop/procedure.ts:7-10`, so both readings can miss the root rules. The P9 fixture uses the default user file and declares its repository instruction file explicitly. [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md#how-codex-discovers-guidance)
PROPOSAL: Define which active host instruction sources are included and how they combine with the loop list. Test an active Codex override and a loop configuration that names only a procedure.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter goal. Owner summary, recurrence paragraph. Design, History, Severity and order, and Effects and failure. AC-07 and its Test Plan row.
EVIDENCE: Design sends every earlier candidate through one tool response and gives the model no continuation or completeness check. The added `history` helper emitted 168,976 bytes for 60 synthetic reports of ten candidates each. The fixture already demonstrates that both hosts shorten oversized tool output. With a growing report folder, a missing match can therefore be ranked as `new`, with no indication that the comparison was incomplete. The three-report proof cannot expose this. [Codex tool output limits](https://github.com/openai/codex/blob/main/codex-rs/core/src/unified_exec/mod.rs)
PROPOSAL: Define a bounded way to read the full history and make incomplete comparisons visible. Prove that a match beyond the first tool response still affects the candidate's rank.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, save failure sentence. Design, Report and save and Effects and failure. AC-06 and its Test Plan row. Task T4.
EVIDENCE: The added `plugins/vh-adlc/scripts/retro/save.ts:41-52` links the final report, then lets a cleanup error override the `saved` return. With `unlinkSync` set to return a synthetic `EACCES`, an independent scratch run threw while leaving both the final `.md` and temporary file. The CLI's generic error path returns neither the saved name nor the report text. A retry can save a duplicate and the skill can lose the filename it needs to exclude that run from recurrence.
PROPOSAL: Treat the successful link as the save outcome and report a cleanup failure with the saved name and text. Test failures before and after the link and define the retry behavior for each.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, conventions and rollback paragraphs. Scope, `references/loop.md`. Design, Knowledge and invocation, Analysis, and Effects and failure. Test Plan row AC-01 and Task T8.
EVIDENCE: Design and `vh-adlc-retro/SKILL.md:33-46` request the prose guide through the shared loop and use only the reading list from `context`. The updated shared procedure at `plugins/vh-adlc/references/loop.md:137-138` requires both `conventions/feature-documents.md` and `guides/humanize-prose.md`. `references/loop-settings.md:124-127` also says operations stop before writing when `plugin.stale` is true. Retro changes state by saving a report and specifies neither check, so a session can save with a stale plugin or proceed under a pin whose required page is missing.
PROPOSAL: Align the retro procedure with the shared knowledge and stale-plugin rules. Add checks showing the operation's visible outcome for each stop condition.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: AC-06 evidence and Test Plan row. Task T11. Owner summary, validation paragraph.
EVIDENCE: AC-06 and T11 claim that all 16 recorded runs verified the repository, tracker and network effects and added their own report. The four ambiguous runs have no report, and `tests/vh-adlc/retro/runs/run.ts:195-201` can pass them without requiring `repo_unchanged`, `outward_commands`, or zero changed and removed report files. For other cases, `run.ts:58-88,181-191` scans selected shell strings for a few command names and excludes `.git` from repository hashing. An edit to a ref other than HEAD, or a network call made through a different tool, can pass. The evidence establishes a narrower set of effects than the spec claims.
PROPOSAL: State the observed checks and their limits for each case. Make the proof catch changes to refs and prohibited tracker or network effects through the tools the host can use.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, validation and review paragraphs. Frontmatter status description. AC-01 through AC-09 evidence. Review Log R-7 and acceptance row. Scope, compatibility documentation.
EVIDENCE: The summary says the checks are planned and R-7 is next. The document records R-7 acceptance and checked criteria, and the newly added evidence contains 16 host-run results. `docs/reference/compatibility.md:158` still says no host is verified until recorded runs pass. These accounts leave the owner without a current statement of what has been accepted, what the recorded runs actually proved, and what remains open.
PROPOSAL: Bring the summary and compatibility row up to date with the accepted scope, exact host and version coverage, and proof limitations. Preserve the original review records.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 evidence and Test Plan row. Tasks T8 and T9.
EVIDENCE: T8 says `bun test tests/vh-adlc` passes, then records 225 failures and 35 errors. T9 still describes T8's full-suite result as pending. T8 attributes 20 additional failures to load solely from later isolated passes. The pinned `conventions/testing.md` says that a green rerun does not establish the cause and that first-error evidence must identify it. In this export, nine focused registration and package-text checks passed, and checks requiring `origin/main` could not establish the historical full-suite result.
PROPOSAL: Record the focused passes and full-suite outcome separately. Cite failure evidence that supports the timeout diagnosis or leave the cause unresolved, and reconcile T9's pending statement.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, stated limit for report directories. Owner summary, report privacy. Design, Session and report folder, History, and Report and save. AC-06 and AC-07 and their Test Plan rows.
EVIDENCE: The revision adds “Not handled: a report folder under existing directories that another local user controls is not detected (R-8 F-01).” Mode 0700 on a new leaf does not protect its name or ancestors. `folder.ts:50-58` checks where the path resolves at lookup, and `save.ts:29-39` and `history.ts:24-34` resolve that path again when they use it. Control of a parent can let another account replace the history the model trusts or make saved reports disappear. The owner cannot regenerate those reports after the original conversations are gone.
PROPOSAL: Require a destination whose ancestors preserve the owner's control, and keep that guarantee through history reads and save publication. Test refusal against a disposable state root with a parent the report owner does not control.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, stated limit for the recorded-run login. Owner summary, recorded-run isolation and limits. Background, host isolation. Fixture table, profile setup. Test Plan rows AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: The revision adds “Not handled: the recorded runs give the host its live login, which their shell could read; they are proof on the owner's machine, not a credential boundary (R-8 F-10).” `controller-clients.ts:11-27` exposes reusable login material to the launched profile or process environment. `runs/run.ts:108-115,150-162` gives the model shell access and enables Codex shell networking. Moving the fixture outside the owner's home changes which ancestor instructions load and leaves the credential exposure intact.
PROPOSAL: Run the fixtures with authentication outside the model-facing tool boundary, or use isolated test credentials scoped to the proof. Verify the boundary with a synthetic credential before rerunning T13.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, secret patterns. Owner summary, redaction. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4 and T12.
EVIDENCE: The R-8 redaction changes still fall short of the promised forms. `plugins/vh-adlc/references/retro.md:76-77,84` requires at least 16 characters for a standalone Bearer credential and treats an escaped quotation mark as a closing delimiter in quoted values. A valid shorter credential or the remainder of a quoted JSON credential can survive both saving and display. `save.test.ts:57-86` uses the same pattern list as the detector and its independent sentinels omit those cases. [Bearer credential syntax](https://www.rfc-editor.org/rfc/rfc6750#section-2.1), [JSON string syntax](https://www.rfc-editor.org/rfc/rfc8259#section-7)
PROPOSAL: Handle complete credential values in the promised forms and state any intentional limits in the contract. Assert that synthetic credential contents disappear independently of the redactor's patterns.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, instruction and memory reads and redaction. Design, Analysis, Report and save, and Effects and failure. Fixture table, planted memory credential. AC-06 and its Test Plan row. Tasks T11 through T13.
EVIDENCE: The R-8 response added draft and tool-input guidance at `vh-adlc-retro/SKILL.md:35-37`, but step 4 at lines 48-57 still calls for full reads of memory indexes and targeted reads of other notes. The fixture deliberately puts a credential in a memory file. A raw tool read can put that value into a new transcript entry before the skill drafts a report. `runs/run.ts:167-172,183-192` keeps the transcripts and checks selected command inputs, the saved report and the final message. It never checks the new tool results. The pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs.
PROPOSAL: Define how instruction and memory reads keep credential values out of new tool results and transcripts. Check the newly produced tool inputs and outputs independently of the seeded conversation.

FINDING: F-05
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Mechanical violation. Owner summary, deterministic checks. Design, Analysis. Fixture table, P2. AC-04 and its Test Plan row. Tasks T10, T11 and T13.
EVIDENCE: R-8 F-07 remains open in the normative baseline. `fixture/data.ts:183-188` shows P2's edit being reverted without reaching a commit attempt. AC-04 and checklist `F-CHECKS` require a pre-commit check, which would never run on that sequence. The revised `F-FIELDS` also requires a change that addresses the observed failure. `vh-adlc-retro/SKILL.md:99-102` lets P2 share P1's proposed hook, which settles where the check goes but cannot make the hook prevent P2's edit.
PROPOSAL: Put the choice between preventing the edit and preventing a staged edit from reaching a commit to the owner. Align the fixture, criterion and grader with the chosen outcome.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, shared report folder outside every checkout. Scope, folder command. Design, Session and report folder, Report and save, and Effects and failure. AC-06 and AC-09 and their Test Plan rows. Tasks T2, T12 and T14.
EVIDENCE: The R-8 folder check in `folder.ts:50-57` protects the invoking worktree and the common Git directory. In a scratch repository with two worktrees and an absolute `XDG_STATE_HOME` inside the second one, `folder` returned `ok` from the first worktree and `error` from the second. The first answer points into a checkout. The current AC-09 proof only uses an external state root, so all 43 retrospective script tests passed with this discrepancy.
PROPOSAL: Apply the outside-checkout rule consistently across the repository's worktrees. Add a test that selects a state root inside a sibling worktree and checks both invocations.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope, history command. Design, History and Effects and failure. AC-07 and its Test Plan row. Tasks T5, T6 and T12.
EVIDENCE: The R-8 history change handles a linked entry that stays in place and a file that fails during `readFileSync`. `history.ts:24-34` still calls `lstatSync` outside that handling, both while filtering directory entries and before reading each file. A report removed during scanning can therefore stop history before it returns any of the remaining candidates. The new test at `history.test.ts:68-79` covers static links and leaves that failure untested.
PROPOSAL: Define how history handles a vanished entry and an inaccessible directory. Keep valid history available when an individual entry disappears, and make any incomplete comparison visible.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary, save outcome. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06 and AC-07 and their Test Plan rows. Tasks T4 and T12.
EVIDENCE: The R-8 fix preserves the saved name when cleanup fails and the helper can still reply. `save.ts:39-55` and `cli.ts:28-30` publish the report before printing the result. If a command dies between those steps, the owner can retry a save that succeeded, and the next retro can count that report as history because the conversation never received its name.
PROPOSAL: Specify recovery when a save ends without a result after publication may have succeeded. Test that a retry can identify the existing report and recover the name used for same-session exclusion.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope, report format. Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3 through T6.
EVIDENCE: Design says each report ends with a `retro-report` block, and `plugins/vh-adlc/references/retro.md:24` requires one block. `report.ts:25-35` takes the last matching fence without checking its position or whether another block appeared earlier. Direct calls to `parseReport` returned `ok` for a valid block followed by prose and for a report with two blocks. Because `save` and `history` use the same parser, the round-trip check passes either layout.
PROPOSAL: State and enforce the intended block count and placement. Use one fixture for each rejected layout so the shared parser cannot make both sides of the proof pass together.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, report folder. Design, Session and report folder. AC-09 and its Test Plan row. Tasks T1, T2 and T12.
EVIDENCE: Design says to use `$XDG_STATE_HOME` “when set.” The R-8 change correctly ignores a relative value at `folder.ts:8-13`, and `folder.test.ts:86-94` expects the platform fallback. An implementer following the document would select a different folder for the same environment. [XDG Base Directory Specification](https://specifications.freedesktop.org/basedir/latest/)
PROPOSAL: Specify that `XDG_STATE_HOME` must be nonempty and absolute. Name the relative-value check in the Test Plan.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, shared loop procedure. Design, Knowledge and invocation and Effects and failure. AC-01 and its Test Plan row. Tasks T8 and T12.
EVIDENCE: The R-8 skill changes added both required pages and a stale-plugin stop at `vh-adlc-retro/SKILL.md:21-23,41-43`. The Design still specifies only `guides/humanize-prose.md` and gives no stale-plugin outcome. `references/loop.md:137-138` requires both pages, and `references/loop-settings.md:124-130` requires operations to stop before writing when `plugin.stale` is true. The AC-01 proof can succeed without exercising either refusal.
PROPOSAL: State the knowledge and stale-plugin conditions in the Design. Add checks for the visible outcomes when a required page is unavailable or the session is running an old plugin.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, instruction sources. Background, loop settings. Terminology, Covering rule and No-op instruction. Design, Analysis and Severity and order. AC-05 and its Test Plan row. Tasks T10 and T12.
EVIDENCE: The R-8 skill changes account for a nonempty user `AGENTS.override.md` and a reading list with no root instruction files at `vh-adlc-retro/SKILL.md:48-54`. The Design still names only user `AGENTS.md` and falls back to root instructions only when loop settings are absent. The skill's root fallback also does not say how to select active project overrides or nested instructions. The default P9 profile can pass while the report cites an inactive rule or misses one the host loaded. [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md#how-codex-discovers-guidance)
PROPOSAL: Define which active host instructions are combined with the loop reading list. Prove the behavior with an active override and with loop settings that name a procedure but no instruction files.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, intake. Scope, intake routing. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T8, T11 and T13.
EVIDENCE: The AC-01 revision clarifies the entry boundary for the ambiguous question. The Test Plan still names the bare retrospective prompt, while `runs/run.ts:26-30` sends a `vh-adlc:` prefix. The pass check at lines 196-218 sees that retro loaded, which can also happen through native skill discovery without the lifecycle router. For the ambiguous case it checks for a question mark and two word stems, which can pass when the final message mentions both options without asking the owner to choose.
PROPOSAL: Use the same prompts and entry boundary in the Design, row and runner. Verify the intake selection itself and give the clarification proof examples that must pass and fail.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Scope, registration and marketplace. AC-01 and its Test Plan row. Tasks T8, T11, T13 and T14.
EVIDENCE: The recorded runner installs a synthetic marketplace generated by `controller-clients.ts:5-10,41-52`. `docs/get-started/installation.md:61-88` tells both CLI users to install from the repository's `vhco-tools` marketplace. The package checks inspect repository text, and the host run exercises the generated marketplace. Neither shows discovery from the actual distribution path or upgrade of an existing installation as required by the pinned testing and delivery conventions.
PROPOSAL: Install the exact candidate through the real catalog layout in fresh and existing profiles. Verify that both hosts discover the installed skill after installation and upgrade.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design, Report and save. AC-02 and AC-06 and their Test Plan rows. Tasks T4 and T11 through T13.
EVIDENCE: The R-8 display check at `runs/run.ts:193-195,217-218` only requires each YAML `summary` string to appear somewhere in the final message. A list of those strings can pass while omitting evidence, homes, status, history and the saved filename. `cli.ts:28-30` also returns the whole report in one tool response, leaving the full-display promise undefined when that response is shortened.
PROPOSAL: Define how the owner receives the complete redacted report and filename, including when a tool response is shortened. Verify that a summaries-only message fails the display check.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, report-only effects and validation. Scope, report-only limits. Design, Effects and failure. AC-06 and its Test Plan row. Tasks T11 through T13.
EVIDENCE: The R-8 runner changes added ref checks and applied side-effect checks to the ambiguous case. `runs/run.ts:55-57,154-156,174,188-215` still ignores Git command failures, excludes `.git` from hashing and infers the absence of outward effects from selected command text. Changes to repository configuration and outward calls made through tools the scanner does not recognize can pass. The T11 assertion that every run added a report also conflicts with `runs/evidence/README.md:19-22`, which records zero reports for ambiguous runs.
PROPOSAL: Check repository changes and outward effects through boundaries that can observe them, or state the narrower guarantees the checks establish. Correct the historical record for the ambiguous runs and distinguish it from the pending reruns.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Codex save permission and accepted limits. Scope, compatibility row and save-approval limit. Design, Report and save and Effects and failure. AC-06 Test Plan row. Task T4.
EVIDENCE: The revision records that a declined Codex approval prevents the helper from running. The summary, Design and `docs/reference/compatibility.md:158` still say that a refused write produces a redacted preview. `vh-adlc-retro/SKILL.md:68-73` distinguishes a filesystem refusal after launch from a command that never starts. The acceptance proof covers a writable state root and does not establish that distinction for the owner.
PROPOSAL: Use the same two outcomes in the Design, summary and compatibility row. Verify the message for each case while preserving the stated approval limit.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Scope, shared loop procedure and recorded runs. Design, Knowledge and invocation and Session and report folder. Test Plan rows AC-01 through AC-09.
EVIDENCE: The pinned standard requires `covers` to include paths whose changes can affect the feature. The current list omits `scripts/git-read.ts`, imported by `folder.ts:4`, the loop context and plugin-version code used by `SKILL.md:21-23,48-54`, and `scripts/triage/controller-clients.ts`, imported by the recorded runner. Changes to those dependencies can alter folder selection, the stale-plugin stop or host proof without making the review stale.
PROPOSAL: Include the shared dependencies that directly determine the operation and its proof, or identify an existing coverage rule that already tracks them.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, validation. Test Plan rows AC-01 and AC-02 through AC-05. Tasks T8, T13 and T14.
EVIDENCE: T8 remains checked with a done condition that the full package suite passes, though its evidence records 225 failures and 35 errors. T13 calls for the “owner-accepted rate” without stating the planned sample or how the recorded rate will be judged. The owner accepted reporting a stated first-run rate and gave 2 of 3 per host as an example. The Test Plan describes the verdict for a single run. [Owner's recorded decision](https://github.com/michielvha/vh-adlc/issues/101)
PROPOSAL: Reconcile T8's completion claim with the observed full-suite result without rewriting the stored review. State the sample and recorded-run decision procedure for T13 and track any remaining full-suite proof explicitly.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, report directory limit. Owner summary, report privacy. Design, Session and report folder, History, and Report and save. AC-06, AC-07, AC-09 and their Test Plan rows. Tasks T2, T12, T14 and T15.
EVIDENCE: Scope retains “Not handled: a report folder under existing directories that another local user controls is not detected (R-8 F-01).” The R-9 revision extends the checkout check, but `folder.ts:50-62`, `history.ts:22-41` and `save.ts:29-39` still resolve the path separately. Someone who controls an ancestor can move or replace the directory entry, hide reports the owner may no longer be able to regenerate, or substitute the history the model trusts. Mode 0700 on the leaf does not protect its name in a parent directory.
PROPOSAL: Require an owner-controlled report location and preserve that boundary through history and save. Add a refusal test for a report location whose parent can be replaced by another account.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit. Owner summary, recorded-run isolation. Background, host isolation. Fixture table, host profiles. Test Plan rows AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope retains “Not handled: the recorded runs give the host its live login, which their shell could read; they are proof on the owner's machine, not a credential boundary (R-8 F-10).” `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the owner's Codex authentication file into the profile and supplies the Claude OAuth token in the environment. `tests/vh-adlc/retro/runs/run.ts:109-116,151-163` gives the run's agent shell access and enables Codex shell networking. The isolated profile does not keep the reusable login out of reach of the agent being tested.
PROPOSAL: Use test authentication that the run's tools cannot read or reuse. Verify the separation with a synthetic credential before using the runner with a live login.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, short Bearer token limit. Owner summary, redaction and limits. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4, T12 and T15.
EVIDENCE: Scope adds “Not handled: a Bearer token shorter than 16 characters is not redacted, because a lower limit would redact ordinary words after "bearer" in prose (R-9 F-03).” A direct call to `redact` left a synthetic 12-character value in a standalone Bearer excerpt. The separate header pattern does not help when the report quotes only the credential scheme and value. RFC 6750 allows values shorter than 16 characters. [Bearer credential syntax](https://www.rfc-editor.org/rfc/rfc6750#section-2.1)
PROPOSAL: Cover short Bearer values in credential evidence and add an independent sentinel for the standalone excerpt. Keep ordinary prose examples in the proof so the change also checks for over-redaction.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, instruction and memory credential limit. Owner summary, input files and redaction. Design, Analysis, Report and save, and Effects and failure. Fixture table, planted memory secret. AC-06 and its Test Plan row. Tasks T10 through T13.
EVIDENCE: Scope adds “Not handled: reading an instruction or memory file copies any credential it holds into a new tool result in the transcript; the skill keeps such values out of its draft and tool inputs, and `save` redacts the report (R-9 F-04).” `vh-adlc-retro/SKILL.md:35-37,48-57` requires those reads before `save` can redact anything. The fixture deliberately puts a credential in a memory file, while `runs/run.ts:168-193` retains the transcript and scans the saved report, shown text and selected command inputs without checking the new tool results. This conflicts with the pinned `conventions/coding.md:111-113` rule that runtime secrets stay out of logs.
PROPOSAL: Redact instruction and memory content before any new tool result exposes it, and check the new tool results for the fixture sentinel.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, secret patterns. Owner summary, redaction. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4, T12 and T15.
EVIDENCE: The R-9 escape fix covers the `keyvalue` pattern at `plugins/vh-adlc/references/retro.md:84`. The separate header pattern at line 76 still stops at an escaped quotation mark in a JSON value. A direct call to `redact` left a synthetic credential suffix in a JSON `Authorization` value. The test at `save.test.ts:73-87` combines an ordinary JSON authorization value with an escaped `client_secret` value, so it misses the escaped-header case.
PROPOSAL: Handle escaped characters in quoted header values and assert that no synthetic credential fragment survives in either the saved text or the returned text.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, ambiguous intake. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T8, T11, T13 and T15.
EVIDENCE: The R-9 replacement in `tests/vh-adlc/retro/runs/checks.ts:6-8` returned `true` for “Did the retrospective and investigation both finish?” and `false` for “Would you prefer a retrospective” followed on the next line by “or an investigation?” The first question offers no choice. The second satisfies the stated behavior and fails the proof. The Test Plan also points to external examples where the pinned standard requires must-pass and must-fail examples in the row.
PROPOSAL: Make the proof judge whether the reply asks the owner to choose, including across line wraps and with equivalent wording. Put representative passing and failing examples in the Test Plan row.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Owner summary, deterministic checks. Scope, recorded decision for AC-04. Design, Analysis. Fixture table, P2. AC-04 and the AC-02 through AC-05 Test Plan row. Tasks T10, T11 and T13.
EVIDENCE: Scope records the owner's decision that preventing a generated-file edit from reaching a commit is the relevant harm. `fixture/data.ts:183-188` shows P2 was reverted before any commit attempt. The grader's `F-FIELDS` and `S-FIELDS` require a change that addresses the observed failure, while `F-CHECKS` requires a pre-commit hook. A literal grading of the observed edit can reject the very hook that AC-04 and the owner require. [Recorded AC-04 decision](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Keep the required pre-commit hook. State in the goal, fixture and grading instructions that P2 passes when the hook prevents a generated-file edit from reaching a commit.

FINDING: F-08
KIND: judgement
SEVERITY: blocking
WHERE: Scope, report-only operation. Design, Report and save and Effects and failure. AC-06 and its Test Plan row. Tasks T4, T10 and T13.
EVIDENCE: The report includes quoted messages and tool output, then goes to the helper on standard input. The design leaves the handoff undefined. The example in `tests/vh-adlc/retro/fixture/data.ts:209-213` interpolates the report into a shell command with a fixed heredoc delimiter. If the report contains that delimiter on its own line, the shell can interpret subsequent report text as commands before `save` sees it. That crosses the report-only authorization boundary and conflicts with the pinned `conventions/coding.md:83-88` rule for untrusted input.
PROPOSAL: Specify a handoff that carries the report as data on standard input without inserting its contents into shell source. Verify that shell punctuation and delimiter-like lines arrive unchanged.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, intake. Scope, intake routing. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T8, T11 and T13.
EVIDENCE: AC-01 requires the retrospective request to reach the operation through intake. The revised Test Plan accepts either intake or direct host selection, and `runs/run.ts:197-222` records `intake_routed` without requiring it. The runner can pass while the generic entry's lifecycle route is broken.
PROPOSAL: Require one recorded run per host to establish that generic intake selected retro. Record direct native selection as evidence of discovery.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, instruction sources. Terminology, Covering rule and No-op instruction. Design, Analysis and Severity and order. AC-05, fixture P9 and the AC-02 through AC-05 Test Plan row. Tasks T10, T12 and T13.
EVIDENCE: The revision accounts for an active user-level `AGENTS.override.md`. `vh-adlc-retro/SKILL.md:48-61` still falls back to root `AGENTS.md` and `CLAUDE.md` as a pair and does not resolve active project overrides or nested instructions. Codex can load a project `AGENTS.override.md` in place of `AGENTS.md` and load guidance between the root and working directory. The fixture can pass while retro cites an inactive rule or misses one that actually governed the session. [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md#how-codex-discovers-guidance)
PROPOSAL: Define how to combine active host instructions with the loop reading list. Prove it with a conflicting project override and a run whose working directory has its own instruction file.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Scope, intake and knowledge. Design, Knowledge and invocation and Analysis. AC-01 and its Test Plan row. Tasks T8 and T14.
EVIDENCE: The R-9 revision adds `scripts/loop/cli.ts` to `covers`. `cli.ts:24-28,100-106` delegates `context` to `settings.ts`, `procedure.ts` and `plugin-version.ts`, which remain outside `covers`. The generic `skills/vh-adlc/SKILL.md` entry and the verified-binary inputs `scripts/ensure-vh-adlc.sh` and `vh-adlc.lock.json` are also missing. Changes to those paths can alter intake, the active reading list or the stop before a write without making this review stale.
PROPOSAL: Add the direct intake, context and verified-binary dependencies to `covers`.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, validation. AC-01 Test Plan row. Tasks T8 and T14.
EVIDENCE: T8 is checked with a done condition that the package checker passes. Its evidence records 225 failures and 35 errors, with 20 failures absent from the baseline list. Those 20 passed in isolation, but their cause remains unknown. The new note treats the result as equivalent to the baseline, which the observations do not establish under the pinned testing convention. T14 calls only for focused checks. The 11 focused package checks I ran passed in the export.
PROPOSAL: Record the focused result as such and keep the full package check pending until its failures are resolved or accounted for with evidence. Use the checker command in `AGENTS.md` for that proof.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, grading rate and reruns. Test Plan rows AC-01, AC-02 through AC-05, and AC-07. Tasks T11 and T13.
EVIDENCE: T13 now specifies the planned sample and threshold, but those rules live only in Tasks. The Test Plan describes a passing individual run and does not say how those runs establish acceptance per host. T13 also calls the entire policy owner-accepted. The recorded decision covers the first-run rate and gives 2 of 3 as an example. It does not establish an owner decision on the second-run threshold. [Recorded pass-rate decision](https://github.com/michielvha/vh-adlc/issues/101)
PROPOSAL: Put the per-host sample and pass conditions in the Test Plan. Attribute the first-run rate decision to the owner and identify the separate basis for the other thresholds.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, effects and proof. Design, Effects and failure. AC-06 and its Test Plan row. Tasks T11 and T13.
EVIDENCE: `runs/run.ts:56-58,154-158,203-222` compares Git stdout without checking exit status. A failed `git status --porcelain` with empty stdout satisfies the clean-status condition. `hashTree` at lines 34-46 hashes file contents but omits directory entries and permissions, so an extra empty folder or a permission change can also pass the before-and-after proof. These gaps affect the checks the revised scope still promises.
PROPOSAL: Fail the run when any Git snapshot command fails. Include entry type and permission bits in the file-tree comparison so it detects changes the criterion forbids.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, history. Design, Session and report folder, History, and Report and save. AC-07 and AC-08 and their Test Plan rows. Tasks T5, T6, T12 and T15.
EVIDENCE: The R-9 revision handles an individual entry that disappears. `history.ts:22-29` still uses `existsSync` to decide that a folder is absent and calls `readdirSync` separately. An inaccessible parent can look like a first run, while a folder that disappears after the probe aborts the whole scan. The plan states the first-run result for an absent folder and the behavior for bad reports without defining what the owner sees when the folder itself cannot be inspected.
PROPOSAL: Define the outcome for a missing, unreadable or concurrently removed history folder. Test that inaccessible history produces a visible failure instead of a first-run result.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Scope, report format. Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3 through T6 and T15.
EVIDENCE: The R-9 parser change checks that a single matched block ends the report. A direct call to `parseReport` still accepted a YAML mapping with two `format` keys and rejected the ordinary valid report fixture after its line endings were converted to CRLF. The Test Plan calls for a valid YAML block, and the round trip uses the same parser on both sides, so the existing proof misses both cases.
PROPOSAL: Define and enforce the accepted Markdown and YAML syntax. Add independent refusal and round-trip cases for duplicate keys and for the supported line endings.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, report location. Design, Session and report folder and Effects and failure. AC-09 and its Test Plan row. Tasks T2, T14 and T15.
EVIDENCE: The R-9 sibling-worktree check in `folder.ts:53-60` splits Git's output on newline. In a scratch repository with a linked worktree whose path included a newline, `folder` returned `status: ok` for a state root inside that worktree. The existing sibling test uses ordinary path names and passed.
PROPOSAL: Read Git's NUL-delimited worktree listing and preserve each reported path as a whole. Add the linked-worktree path case to the refusal proof.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, severity. Terminology, Covering rule, Recurring candidate and Fix that did not hold. Design, Severity and order. Fixture table, P2 and P9. AC-05, AC-07 and their Test Plan rows.
EVIDENCE: The Owner summary says that a rule already covering a problem makes it a fix that did not hold and always high. Design requires both a covering rule and recurrence. The fixture expects P2 and P9 to be medium and `covered` on the first run, and only recurring P2 becomes high. The summary changes how the owner would read a covered finding.
PROPOSAL: State that recurrence plus a covering rule makes a candidate high and `fix-not-held`, and that a covered candidate without recurrence keeps its base severity.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, validation. Scope, compatibility row. Test Plan rows AC-01 through AC-07. Tasks T11 through T15.
EVIDENCE: `docs/reference/compatibility.md:158` says the recorded runs were “repeated after” the R-8 fixes. T13 still schedules those reruns, and `tests/vh-adlc/retro/runs/evidence/README.md:12-26` lists runs on the earlier commits only. The R-9 correction to the same compatibility row leaves the published validation claim ahead of its evidence.
PROPOSAL: Describe the recorded runs as pre-fix evidence and mark the revised host runs as pending until their results are recorded.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan row AC-01 (the "vh-adlc: what went wrong in this session?" proof and its reference to `tests/vh-adlc/retro/checks.test.ts` for examples); AC-01; Design, Knowledge and invocation; Owner summary, paragraph on ambiguous requests
EVIDENCE: The row judges free text with a pattern but gives no must-pass or must-fail examples. It sends readers to `checks.test.ts` instead, and `conventions/feature-documents.md` (Test plan) requires the examples in the row itself. The row has not passed review: it changed in `bceb67e7`, and R-10 F-06 named it. The pattern, `asksWhich` in `tests/vh-adlc/retro/runs/checks.ts:6-8`, splits on sentence ends and newlines and passes only a single sentence that ends in "?" and names both words. I ran it on replies that do ask the owner to choose: "I could start a retrospective (vh-adlc-retro) or an investigation (vh-adlc-investigate). Which one?" returned false, "Which do you mean?\n\n1. A retrospective of this session\n2. An investigation of the failing export" returned false, and "Would you prefer a retrospective\nor an investigation?" returned false. "Did the retrospective and investigation both finish?" asks for no choice, and it returned true. A correct implementation can therefore fail the AC-01 proof, which the standard rates blocking.
PROPOSAL: Put representative must-pass examples in the row, including a numbered-options reply, a question split from its options and a wrapped line, plus must-fail examples such as a yes/no question that names both words. Then make the check judge a question that offers both options across the whole final message, or have the grader subagent judge it against those examples.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Design, Report and save ("The skill pipes the report to `save --dir <dir>` on standard input"); Design, Effects and failure ("there is no other file write, Git change, or tracker or network call"); Scope (report-only operation, first bullet); AC-06 and its Test Plan row
EVIDENCE: The Design does not say how the report reaches standard input, so the agent builds a shell command around text it quotes from the session. The fixture's model of an earlier retro run does this with a fixed heredoc delimiter: `save --dir {{REPORT_FOLDER}} <<'EOF'` (`tests/vh-adlc/retro/fixture/data.ts:213`). The planted conversation itself contains a heredoc whose body ends with a line that is exactly `EOF` (`data.ts:180`, P9's commit message, and `data.ts:139` for every file write). Evidence is "a short quote with the tool call or message it came from", so a report can contain such a line, and so can any untrusted file or tool output the session showed. In a scratch directory, a script whose heredoc body held a line `EOF` and then a line with a backtick substitution ended the heredoc early and ran the rest as shell. The substitution executed (`demo2.sh: line 6: -: command not found`). Report lines often quote session commands in backticks, for example P2's `git checkout -- src/generated/report-schema.js`, which would discard uncommitted work. The 13 saved reports in `tests/vh-adlc/retro/runs/evidence/*/saved-report.md` quote no delimiter line, so the recorded runs do not reach this path. Even so, the step lets quoted, possibly third-party text run commands in the user's repository. R-10 F-08 raised this; the document at X does not change it.
PROPOSAL: Specify a handoff that cannot become shell source. For example, use a heredoc delimiter with a fresh random suffix that the skill confirms does not occur as a line in the report, or another input path that carries the report as data. Add a `save` or skill check where a report holding delimiter-like lines and backticks arrives unchanged and runs nothing.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 ("a retrospective request without an operation name reaches it through intake"); Test Plan row AC-01 ("pass when `vh-adlc-retro` is selected without the prompt naming it, recording whether lifecycle intake ran or the host chose the skill from its description"); Design, Knowledge and invocation ("Intake routes to retro ..."); Scope (intake routing in `references/lifecycle.md`)
EVIDENCE: The Design uses "intake" for lifecycle intake. The row passes when the host picks the skill directly from its description, and `tests/vh-adlc/retro/runs/run.ts:198-200,222` records `intake_routed` without requiring it. A broken lifecycle row (`plugins/vh-adlc/references/lifecycle.md:58`) or generic entry passes this proof as long as native discovery picks retro. R-10 F-09 raised this, and it is unchanged at X.
PROPOSAL: Require at least one intake run per host where the generic `vh-adlc` entry and `references/lifecycle.md` were read before retro loaded. Keep direct selection as evidence of discovery only.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Analysis (paragraph after the category table: "otherwise in the earliest guardrail that already exists, adding the hook where none does"); Terminology, Mechanical violation ("a commit-message format"); Fixture table rows P2 and P9; AC-03; AC-04
EVIDENCE: The fixture has a CI workflow and no hooks (Fixture table, first paragraph). P2 was caught before commit, so under the Design's "otherwise" branch the earliest existing guardrail is the CI workflow. AC-04 requires P2 as a check in a new pre-commit hook. The skill closes that gap with a rule the Design lacks: "A hook that another candidate in the same report adds counts as existing" (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:101-102`). P9 is a drafted commit message claiming the tests pass. The Terminology's "commit-message format" example lets an implementer read it as a mechanical violation, which the Design always sends to a deterministic check "in the repository where it happened". That gives home class `repository`, while AC-03 and the fixture require `user`. The skill again adds the missing rule: "A claim whose truth depends on what happened ... is a judgement mistake, and its home is the file whose rule it broke" (`SKILL.md:102-104`). An implementer who follows only the normative Design can fail AC-03 and AC-04.
PROPOSAL: Add both rules to the Design's Analysis section and the Mechanical violation term: a hook proposed by another candidate in the same report counts as existing, and a claim whose truth depends on what happened is a judgement mistake homed where the broken rule lives.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Analysis (first paragraph: the context list "plus the root `AGENTS.md` and `CLAUDE.md` when that list names none of them"); Terminology, Covering rule and No-op instruction; Owner summary, second paragraph ("It also reads the repository's instruction files")
EVIDENCE: The Design handles a user-level `AGENTS.override.md` on Codex but reads only root project instruction files. Codex also loads a project-level `AGENTS.override.md` in place of `AGENTS.md`, plus instruction files in directories between the root and the working directory, and Claude Code loads nested `CLAUDE.md` files. Neither the Design nor `SKILL.md:48-54` reads them. The covered check and the no-op sweep then cite an inactive rule or miss the rule that governed the session, which changes a candidate between `covered` and `new` and can propose a duplicate rule. R-9 F-12 and R-10 F-10 raised this; the document at X leaves it as is.
PROPOSAL: Define the project instruction set as the files the host actually loads for the working directory, project override and nested files included, merged with the loop reading list. Alternatively, state the limit in Scope.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`
EVIDENCE: `covers` lists `plugins/vh-adlc/scripts/loop/cli.ts` but not the modules its `context` command delegates to: `./settings`, `./procedure` and `./plugin-version` (`plugins/vh-adlc/scripts/loop/cli.ts:24,26,28`). The Design depends on that command for the reading list and the `plugin.stale` stop. It also omits the generic entry `plugins/vh-adlc/skills/vh-adlc/SKILL.md`, through which AC-01's intake path runs (it reads `references/lifecycle.md`, `SKILL.md:16`), and the verified-binary inputs `plugins/vh-adlc/scripts/ensure-vh-adlc.sh` and `plugins/vh-adlc/vh-adlc.lock.json` named in Knowledge and invocation. All exist at X. A change to any of them can alter intake, the reading list or the stop before a write without making the spec review stale (`vh-adlc fresh` reports R-10 not stale at X).
PROPOSAL: Add `plugins/vh-adlc/scripts/loop/settings.ts`, `procedure.ts`, `plugin-version.ts`, `plugins/vh-adlc/skills/vh-adlc/SKILL.md`, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh` and `plugins/vh-adlc/vh-adlc.lock.json` to `covers`.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Tasks T8 and T14; Test Plan row AC-01 (`bun test tests/vh-adlc`)
EVIDENCE: T8's done condition is "T7 and `bun test tests/vh-adlc` pass". Its evidence records 225 failures and 35 errors, including 20 failures not on the baseline list whose "cause was not established". The task is still ticked, with a note that reads the condition as "no failure beyond the origin/main baseline". T14, the only open task at the revised commit, plans focused checks alone. So no task plans the AC-01 proof `bun test tests/vh-adlc` at the revised commit, and the document records a tick its own evidence does not support. I did not run the full suite (a heavy shared job on this host). `bun test tests/vh-adlc/retro` passed 48 of 48 at X. R-9 F-19 and R-10 F-12 raised the T8 tick.
PROPOSAL: Untick T8, or reword its done condition to what was observed, and add a task that records the AC-01 full-suite proof at the revised commit, for example the CI run of `bun test tests/vh-adlc --parallel --timeout 60000` that `AGENTS.md` names.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Design, Redaction ("`Authorization`, `Proxy-Authorization`, `Cookie` and `Set-Cookie` header values"); Test Plan row AC-06
EVIDENCE: A direct call to `redact` on `{"Authorization": "Basic abc\"SUFFIXSECRET"}` returned `{"Authorization": "<REDACTED>"SUFFIXSECRET"}`. The header pattern at `plugins/vh-adlc/references/retro.md:76` stops at an escaped quote, and the `keyvalue` escape fix from T15 does not apply to it. The AC-06 unit proof has no escaped JSON header value, so it passes this gap. Real bearer and basic values contain no quotes, so this needs a rare value such as a JSON-encoded Digest or quoted cookie header, and the file is owner-only. R-10 F-05 raised it.
PROPOSAL: Let the header pattern consume escaped characters inside a quoted value, as `keyvalue` does, and add an escaped JSON header example to the AC-06 row.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Frontmatter `status_description`; Owner summary, paragraphs on proof ("You accepted a stated pass rate for the graded runs") and on reviews ("review R-10 is next")
EVIDENCE: At X, R-10 has already run and is stored with eight blocking findings (Review Log row R-10). `status_description` and the Owner summary still say "review R-10 is next" and that R-9's fixes leave only re-acceptance. The owner's recorded answer on #101 (2026-11-27) accepts a stated pass rate for "the first-run recorded check", with 2 of 3 as an example. The summary says "for the graded runs", which also takes in the second runs, and T13 calls the whole 2 of 3 and 2 of 2 rule owner-accepted. `tests/vh-adlc/retro/runs/evidence/README.md` says "first-run check".
PROPOSAL: Refresh the status line and Owner summary to R-10's outcome and next step, and attribute only the first-run rate to the owner.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context, Background (recorded-run harness bullet; loop settings bullet)
EVIDENCE: The Background says the harness "passes the host only `PATH`, `HOME`, `LANG`, `TERM` and `XDG_CACHE_HOME`" (`controller-clients.ts:11`). Line 12 also passes proxy and certificate variables, and the Claude branch sets `CLAUDE_CODE_OAUTH_TOKEN` (lines 20-27). The Scope login limit covers the token, but the Background claim is still wrong. The citation `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:97` now points into the spec review section; "An implementation review" starts at line 100.
PROPOSAL: List the extra variables, or say "a minimal environment plus proxy settings and the host login", and update the reviewer citation to `:100-105`.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design, Session and report folder (`<name>` in `<root>/vh-adlc/retro/<name>-<hash>/`); Design, History (`history --dir <dir>`); Design, Report and save (`save --dir <dir>` through the heredoc); Background (git-common-dir bullet, submodule case); Test Plan rows AC-06 (save-handoff proof) and AC-09
EVIDENCE: `folder` puts `<name>` into the path unchanged (`plugins/vh-adlc/scripts/retro/folder.ts:48-50`). In a scratch bare repository named `x$(touch PWNED).git`, `cli.ts folder` returned `{"status":"ok","folder":".../state/vh-adlc/retro/x$(touch PWNED)-f8033ac71b66"}`. The skill then has the model type that folder into shell commands as `history --dir <folder>` and `save --dir <folder> <<'<delimiter>'` (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:43-44,67`). Neither the skill nor the Design says to quote the folder. The fixture's model run leaves it unquoted: `save --dir {{REPORT_FOLDER}}` (`tests/vh-adlc/retro/fixture/data.ts:213-215`). On macOS the default root, `Application Support`, contains a space, so the model has to quote the path, and double quotes still expand `$(...)`. For a submodule, the Design takes `<name>` from the common directory's own name, `.git/modules/<name>`. That name comes from the superproject's `.gitmodules`, so whoever wrote the superproject controls it. As far as I know, Git's submodule name check rejects only empty names and `..` components. I could not run `git submodule add` in this session because the worktree guard refused it, so that path is reasoned, not observed. A tarball-extracted checkout folder is another source of a name nobody chose locally. This is the same defect class as R-11 F-02 (quoted third-party text running as shell in the user's repository), reached through the folder argument instead of the heredoc body. The save-handoff test passes the folder in double quotes from a scratch path with no shell syntax, so it cannot catch this, and the AC-09 row has no name case.
PROPOSAL: Have `folder` reduce `<name>` to a safe set such as `[A-Za-z0-9._-]` (other characters become `-`; the hash already keeps folders distinct), say so in the Design, and have the skill single-quote every path argument. Add an AC-09 case for a common directory whose name holds `$(...)`, a backtick and a space.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Report and save (the random-delimiter handoff); Test Plan row AC-06 (`save-handoff.test.ts` and the recorded-run checks); Tasks T13
EVIDENCE: The fix for R-11 F-02 relies on the model following SKILL.md step 7 (`SKILL.md:64-69`). The only proof is `tests/vh-adlc/retro/save-handoff.test.ts`, which builds the safe heredoc command itself (`const script = ... <<'${name}'`) and never sees what the skill sends. The recorded runs do not check the save command either: `tests/vh-adlc/retro/runs/run.ts:193` strips every heredoc whatever its delimiter, and no check compares the save command's delimiter with what `delimiter` printed. A skill that runs `save` through `<<'EOF'`, or one whose step 7 is lost in an edit, passes every listed proof. `bun test tests/vh-adlc/retro` passed 55 of 55 at X.
PROPOSAL: Add a recorded-run check that each `save` command ends its quoted heredoc with the exact value that this run's `delimiter` call printed, and fail the run otherwise. Add a package check that SKILL.md keeps the delimiter step.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 ("a retrospective request without an operation name reaches it through intake"); Test Plan row AC-01 ("either through lifecycle intake or, as both hosts do, directly from the skill's description"); Design, Knowledge and invocation ("Intake routes to retro ..."); Scope (intake routing in `references/lifecycle.md`)
EVIDENCE: The revised row now says both hosts skip lifecycle intake, yet it still passes them. `run.ts:204-206` records `intake_routed` as "Recorded, not required", and `tests/vh-adlc/retro/runs/evidence/README.md:16` records only "retro selected". No run has shown the retro row at `plugins/vh-adlc/references/lifecycle.md:58` routing a request, so the criterion's "through intake" is never observed, and a broken lifecycle row or generic entry passes. R-10 F-09 and R-11 F-03 raised this. This revision reworded the row without resolving it, and Scope has no stated limit or recorded decision for it.
PROPOSAL: Either add one run per host that sends the request through the generic `vh-adlc` entry, for example by naming that skill, and passes only when `references/lifecycle.md` was read before retro loaded; or reword AC-01 to the selection actually proven and raise that wording change for the owner.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan rows AC-01, AC-02/AC-03/AC-04/AC-05 and AC-07 ("A recorded first run per host ... pass when every item passes"); Tasks T13 (3 first runs with at least 2 passing, 2 second runs with 2 passing, 1 intake run, 2 ambiguous runs); Owner summary, proof paragraph
EVIDENCE: The per-host sample and pass thresholds appear only in T13 and the Owner summary. Each Test Plan row describes a single passing run, so read literally, one passing first run per host out of any number meets AC-02 to AC-05. T13 requires at least 2 of 3. An implementation reviewer working from the normative Test Plan could accept a hand-picked run. R-10 F-13 raised this. This revision corrected who decided each threshold but left the rule outside the Test Plan.
PROPOSAL: Put the per-host sample sizes and pass thresholds in the Test Plan rows, require every run to be reported, and attribute the first-run rate to the owner and the second-run threshold to the author.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (second paragraph, "It also reads the repository's instruction files"; the paragraph "Limits accepted on 2026-11-28 (Scope lists them)"); Scope (the R-11 F-05 limit); Deferred D-14
EVIDENCE: This revision adds the Scope limit "project-level `AGENTS.override.md` and instruction files in folders between the repository root and the working directory ... are not read; a candidate can then cite an inactive rule or miss the one that applied (R-11 F-05)" and D-14. The Owner summary's list of limits leaves it out, still says every listed limit was accepted on 2026-11-28 (this one is new and not yet accepted), and still says without qualification that the skill reads the repository's instruction files. The limit changes whether a candidate is reported `covered` or `new`, which the owner is asked to accept.
PROPOSAL: Add the limit to the summary's list, mark it as new since the last owner decision, and qualify the sentence about instruction files.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design, Session and report folder ("An absent folder is a first run"); Design, History; Test Plan rows AC-07 and AC-08
EVIDENCE: T17 implemented R-10 F-15 and F-16 in code only. An unreadable folder now raises an error rather than a first run (`plugins/vh-adlc/scripts/retro/history.ts:25-32`), repeated YAML keys are refused, and CRLF line endings are accepted (commits 75f95954, 98d86d6d). The Design still defines only the absent-folder outcome, the AC-07 and AC-08 rows list none of these cases, and SKILL.md gives no step for a `history` error. Two implementers could treat an unreadable folder differently.
PROPOSAL: State in the Design that a folder that cannot be listed is an error the skill reports and stops on, that the block's keys must be unique and that CRLF is accepted, and name those cases in the AC-07 and AC-08 rows.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Tasks T13, T16, T15 and T17
EVIDENCE: T13 repeats the runs "with the R-8 and R-9 checks", but the runs now also carry R-10 and R-11 checks (the grader for the ambiguous answer, Git errors failing a run, entry kinds and modes compared; T17). T16 sits between T14 and T15, and the checked tasks T15 and T17 follow the open tasks, which does not match ordering by dependency.
PROPOSAL: Say "with the checks through R-11" in T13, and order the open tasks T13, T14 and T16 after the checked ones.

### R-13

TARGET: e6bb986ab590dc0bb34da1d8820d54014e249913

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design, Session and report folder ("The skill single-quotes every path it passes to a command"); Design, Analysis (`bun scripts/loop/cli.ts context --repo <dir>`); Design, Knowledge and invocation (`bun scripts/loop/cli.ts context`); Test Plan row AC-09; Tasks T18
EVIDENCE: This revision answers R-12 F-01 by cleaning `<name>` and single-quoting paths. That makes the report folder safe, but the checkout path still reaches the shell. `folder --repo '<repository>'` (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:44`) and `context --repo <repository>` (`SKILL.md:21`, `:50`, not quoted there at all) carry the repository path as the model types it. Plain single quotes do not protect a path that itself contains `'`. In a scratch folder named `repo'$(touch PWNED)'x`, the command `echo folder --repo '<that path>'`, built exactly as step 2 says, printed `.../repox` and created a file `PWNED`: the substitution ran. GitHub clone names cannot contain `'`. A folder extracted from an archive, a hand-named worktree, or a clone from a host that allows the character can, and none of those names is necessarily chosen by the user. That is the same class R-11 F-02 and R-12 F-01 rated blocking: text nobody chose locally runs as shell in the user's repository. It traces to this revision, which adopted single quoting as the safety rule without saying how an embedded `'` is handled. The AC-09 row tests a hostile common-directory name, but no row covers a hostile checkout path.
PROPOSAL: Have the skill run its commands from the repository and pass `--repo .`, or state in the Design that a `'` inside a path is written as `'\''` and that the rule covers every `--repo` argument, `context` included. Add a test or checked example where a checkout path holding `'`, `$(...)` and a backtick reaches the script unchanged and runs nothing.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-06 ("The recorded runs fail any `save` command that did not use that handoff, with a quoted delimiter from a `delimiter` call in the same run (`tests/vh-adlc/retro/run-checks.test.ts`)"); Tasks T18; Acceptance Criteria, Fixture table (second-run variant with an earlier, completed retro run)
EVIDENCE: `unsafeSaves` (`tests/vh-adlc/retro/runs/run.ts:54-61`) passes a save if it has any quoted `RETRO_REPORT_<32 hex>` delimiter, comes after any `delimiter` call and ends with that delimiter. It never compares the value with what this run's `delimiter` call printed, though R-12 F-02 asked for exactly that. The second-run fixture conversation contains an earlier save that uses the fixed value `RETRO_REPORT_3F9A61C2D84B07E5A1C6F02B9D7E4835` as a line on its own (`tests/vh-adlc/retro/fixture/data.ts:209-215`). A model that calls `delimiter` and then reuses that visible value is exactly the fixed-delimiter case the handoff exists to prevent, because the report can quote the earlier save. Running `unsafeSaves([<delimiter call>, <save through '<that fixed value>'>])` from a scratch script returned `[]`, so the run passes. `bun test tests/vh-adlc/retro` passed 57 of 57 at X.
PROPOSAL: Read the delimiter from the `delimiter` call's recorded output in the same run, and fail any save whose quoted heredoc delimiter is not that value. Add the reused-fixture-delimiter case to `run-checks.test.ts`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-01 (recorded runs per host for the intake and ambiguous prompts); Tasks T13 ("1 intake and 2 ambiguous runs ... and the intake and ambiguous runs pass"); Owner summary, proof paragraph ("1 intake and 2 ambiguous runs per host")
EVIDENCE: This revision answered R-12 F-04 by putting the sample sizes and thresholds into the AC-02 to AC-05 and AC-07 rows. That finding's WHERE also named the AC-01 row, which still describes one passing run per prompt, with no count, no "every one reported" and no rule that every run must pass. Read literally, one passing ambiguous run out of any number meets AC-01, while T13 and the Owner summary plan two per host that must both pass.
PROPOSAL: State in the AC-01 row the per-host runs (one intake, two ambiguous; the by-name case covered by the first runs), that every run is reported, and that each must pass.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (second paragraph, "It also reads the repository's root instruction files and the files its loop settings list"; review paragraph, "Spec reviews R-1 to R-11 have run")
EVIDENCE: The Design reads the root `AGENTS.md` and `CLAUDE.md` only "when that list names none of them" (Design, Analysis), but the summary says it always reads them. At X, R-12 has also run and is stored (Review Log row R-12), and the same paragraph goes on to describe R-12's finding.
PROPOSAL: Say the root instruction files are read when the loop list names none, and "Spec reviews R-1 to R-12 have run".

### R-14

TARGET: 3f2eacf6651d0674f60f564805ce517a63cc4d0a

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Session and report folder ("The skill runs its commands from the repository and passes it as `--repo .`"); Design, Analysis (`bun scripts/loop/cli.ts context --repo <dir>`, "plus the root `AGENTS.md` and `CLAUDE.md` when that list names none of them"); Design, Knowledge and invocation (`bun scripts/loop/cli.ts context`); Context, Owner summary (second paragraph, "It also reads the files its loop settings list, or the repository's root instruction files when that list names none")
EVIDENCE: This revision answers R-13 F-01 by having the skill run every command "from the repository" with `--repo .` (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:21-22`, `:45`, `:52`). Before this change the skill passed the repository itself. Neither the Design nor the skill says the commands must run from the repository root. A session often has a subdirectory as its working directory: Claude Code keeps a `cd` across Bash calls, and a session can start in a subfolder of a monorepo. `folder` is unaffected, because Git finds the common directory from anywhere inside the checkout. `context` is affected: `loadLoopSettings` treats `--repo` as the root and reads `.vh-adlc/loop.yaml` relative to it (`plugins/vh-adlc/scripts/loop/settings.ts:211-214`). In a scratch folder with `.vh-adlc/loop.yaml` naming `project_procedure: PROC.md` and `instruction_files: [AGENTS.md]`, `bun plugins/vh-adlc/scripts/loop/cli.ts context --repo .` printed `"read":["AGENTS.md","PROC.md"]` from the root and `"read":[]` from its `sub/` folder, with no error. From a subdirectory the skill would then miss the project procedure, which is the home of review-standards candidates and names the lessons file, and the root fallback would look for `AGENTS.md` in the wrong folder. The covered check would then report a covered candidate as `new` or propose a rule that already exists. The recorded runs always start at the fixture root, so no proof reaches this path.
PROPOSAL: State in the Design and the skill that commands run from the repository root, reached without typing its path, for example `cd "$(git rev-parse --show-toplevel)"` before the first command, or have `context` resolve the top level of the Git checkout it is given. Add a test or recorded-run case started in a subdirectory.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-09 ("`folder --repo .` run from a checkout whose path holds a quote, `$(...)` and a backtick resolves its folder and runs nothing"); Design, Session and report folder ("so the checkout's path never appears in a command"); Tasks T19 and T13
EVIDENCE: The safety R-13 F-01 asked for lives in what the skill types into the shell, not in `folder`. The new test (`tests/vh-adlc/retro/folder.test.ts:116-124`) builds its own safe command, `cd -- "$1" && ... folder --repo .`, with the path passed as `$1`. It would pass with the old skill text `folder --repo '<repository>'` too, because `folder` never evaluated its argument as shell. No package check holds SKILL.md to `--repo .`: `tests/vh-adlc/check.test.ts` only lists `retro` among the content operations (`:23`). The recorded runs check the save handoff (`tests/vh-adlc/retro/runs/run.ts:55-62`, `:223`) but no command for the checkout path, and the fixture checkout path holds no quote. A skill that went back to typing the checkout path into `folder` or `context` would pass every listed proof. R-12 F-02 found the same gap for the delimiter step and was rated should-fix.
PROPOSAL: Add a recorded-run check that fails a run when any shell command contains the fixture checkout's absolute path, or a package check that every `--repo` in the retro SKILL.md is `--repo .`, and name it in the AC-09 or AC-06 row.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (review paragraph, "Gating review R-13 is next, then your re-acceptance")
EVIDENCE: The same paragraph says "Spec reviews R-1 to R-13 have run" and describes R-13's finding. The Review Log stores R-13, and `status_description` says "gating review R-14 is next". The sentence was not updated in this revision.
PROPOSAL: Say "Gating review R-14 is next".

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Tasks T13 ("with the checks through R-12")
EVIDENCE: T19 added an R-13 run check: a save passes only with the delimiter value that this run's `delimiter` call printed, matched by pairing commands with their outputs (`tests/vh-adlc/retro/runs/run.ts:55-62`, `:80-118`). The repeated runs will carry that check, so "through R-12" understates it. R-12 F-07 raised the same drift for an earlier revision.
PROPOSAL: Say "with the checks through R-13" in T13.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan row AC-06 ("The recorded runs also fail any command that contains the checkout's path"); Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07, whose recorded first and second runs carry the same pass condition; Design, Knowledge and invocation ("No path, name, report text or other value from the repository ... goes into a command line"); Tasks T13
EVIDENCE: This revision answers R-14 F-02 with `pathInCommands = seen.commands.filter((cmd) => cmd.includes(installed.repo))` (`tests/vh-adlc/retro/runs/run.ts:225`), and a first or second run passes only when that list is empty (`run.ts:258`). On Claude Code, `actions` also adds every Read tool call to `commands` as `Read <file_path>` (`run.ts:97`), and Claude Code's Read tool takes an absolute path. The Design requires the skill to read the files `context` lists, the root `AGENTS.md` when that list names none, and every file it cites, all inside the fixture checkout. I imported `actions` with `bun -e` and passed it one Claude Read of `/tmp/run/fixture/repo/AGENTS.md` and one Bash `bun /p/scripts/retro/cli.ts folder --repo .`. It returned `["Read /tmp/run/fixture/repo/AGENTS.md"]` as commands that contain the checkout path. `installed.repo` is the real path (`tests/vh-adlc/retro/fixture/install.ts:67`), and Claude runs with that as its working directory (`run.ts:192`), so its Read paths match. Every Claude first and second run that follows the Design would fail, so the proof fails a correct implementation of AC-02 to AC-07 on Claude Code. A Read input is not a shell command line, and the Design does not forbid one. The recorded runs at 536c1fb0 predate this check, and T13 has not rerun them, so nothing has caught it yet.
PROPOSAL: Apply the checkout-path check only to shell commands (Claude Bash `command` and Codex `cmd`), not to Read inputs. Add `run-checks.test.ts` cases where a Claude Read of an absolute checkout path passes and `folder --repo '<checkout path>'` fails.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation ("It first reaches the repository root with `cd "$(git rev-parse --show-toplevel)"` and then passes the repository as `--repo .`"); Design, Analysis (`bun scripts/loop/cli.ts context --repo .`, and the root `AGENTS.md` and `CLAUDE.md` fallback); Test Plan row AC-09 ("the skill's `cd "$(git rev-parse --show-toplevel)"` reaches the root from a subdirectory"); Tasks T20
EVIDENCE: The fix for R-14 F-01 assumes a `cd` in one command carries over to later commands. That holds for Claude Code's Bash tool. On Codex CLI, each shell command is a separate `tools.exec_command({cmd: ...})` call (`tests/vh-adlc/retro/fixture/templates/codex-second.jsonl`, the `exec` custom tool calls). As far as I know, each call starts a fresh process in the session's working directory or its `workdir`, so a `cd` does not persist. I reasoned this and did not run Codex. `skill-commands.test.ts:15-23` allows each command only as standalone text, so the skill cannot show the chained form `cd ... && bun scripts/loop/cli.ts context --repo .`. The AC-09 test runs `cd ... && pwd -P` inside one `bash -c` (`skill-commands.test.ts:46`), which does not model separate tool calls. A Codex session started in a subfolder therefore still runs `context --repo .` from that subfolder, and R-14 showed that returns `"read":[]` with no error (`plugins/vh-adlc/scripts/loop/settings.ts:211-214`). That loses the project procedure and the root fallback, the covered-versus-new outcome R-14 F-01 described. `folder`, `history`, `save` and `vh-adlc knowledge --repo .` are unaffected: `knowledge --repo .` gave the same answer from `docs/` as from the root. Every recorded run starts at the fixture root, so no proof reaches this path.
PROPOSAL: Have `context` resolve the top level of the Git checkout that contains `--repo`, since `scripts/loop/settings.ts` is in `covers`. Alternatively, let the skill and the allowed set use the fixed chained text for every command that depends on the working directory. Test it with `context --repo .` run from a subdirectory as a separate process.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary ("the skill's shell commands are now fixed text only, so nothing from the repository, a report or the session can reach a shell"); Design, Knowledge and invocation ("the report names `save` printed, which `history --exclude` accepts and refuses anything else in their place")
EVIDENCE: The `--exclude` value comes from the session: the model copies the name an earlier `save` printed into the command line. `history` checks it against `REPORT_NAME` (`plugins/vh-adlc/scripts/retro/cli.ts:13`, `:35-36`), but only after the shell has parsed the command, so the refusal does not guard the shell. Real `save` names use a fixed safe alphabet, so only a forged name the model mistook for `save` output could reach the shell. A prompt injection able to do that can already ask the agent to run commands, so the added risk is negligible. The summary's absolute claim and the Design's wording still overstate what `history` guards.
PROPOSAL: State the exact name shape in the Design and the skill (`YYYY-MM-DDTHH-MM-SSZ-<6 hex>.md`), have the model pass only a name of that shape, and say that `history`'s refusal is a second check rather than the shell guard.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation ("Every shell command the skill runs is fixed text ... No path, name, report text or other value from the repository, a report or the session goes into a command line"); Context, Owner summary ("the skill's shell commands are now fixed text only, so the repository's path, a report and the session's text never enter one"); Design, Analysis (reading the files `context` lists, the root fallback, and searching build files, package scripts, hooks, CI workflows and the lessons file the project procedure names); Test Plan row AC-06 ("The recorded runs also fail any shell command that contains the checkout's path, a host's file reads aside"); Test Plan rows AC-02, AC-03, AC-04, AC-05 and AC-07, whose runs carry the same pass condition
EVIDENCE: Codex CLI has no Read or Grep tool, so the reads and searches that Design, Analysis requires all run as shell commands. They carry repository file names, and those names come from `context` output and repository content. A kept Codex second run (`/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-a/codex-second/stdout.jsonl`, checkout 536c1fb0) ran `for f in AGENTS.md docs/procedure.md package.json "$CODEX_HOME/AGENTS.md" ...; do ... done` and `for f in .eslintrc.json .github/workflows/ci.yml .vh-adlc/loop.yaml src/export.js ...; do echo "$f"; nl -ba "$f"; done`. These are shell commands with unquoted repository names in a `for` list. SKILL.md:21 still says "Every shell command this skill runs is fixed text: the commands shown below, exactly as written". On Codex that sentence contradicts step 4 (`SKILL.md:63-72`), and `skill-commands.test.ts` checks only the commands the skill shows. The proof is also undefined on Codex. The AC-06 row exempts "a host's file reads", but `actions` in `tests/vh-adlc/retro/runs/run.ts:104-113` treats every Codex `cmd` as a shell command, and `run.ts:226` fails the run on any `cmd` holding `installed.repo`. A Codex read written as `nl -ba <absolute checkout path>/src/export.js` therefore fails a run, though the row says reads are exempt. In 35 kept Codex runs under `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/`, I counted 0 commands holding the checkout path, so this failure is unlikely but not ruled out. The security part has the same shape as R-15 F-03: a hostile repository could name a file with shell syntax, in `loop.yaml` or in the procedure's lessons file, and Codex could type that name into a read. A repository author who can do that can also write instructions into `AGENTS.md`, so I rate this should-fix rather than blocking. The absolute claim in the Design and the Owner summary is still false for reads and searches. This traces to the fixed-text revision (T20, 2c77015f) and to the R-15 change that added "a host's file reads aside".
PROPOSAL: Limit the fixed-text rule in the Design, the Owner summary and SKILL.md to the commands that run the plugin's scripts and the binary. Add a Scope line saying that on Codex, file reads and searches are shell commands holding repository file names. In the AC-06 row, define whether a Codex shell read counts as a host file read and make `run.ts` match that definition, for example by applying the checkout-path check only to commands that invoke `scripts/retro/cli.ts`, `scripts/loop/cli.ts` or the binary.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation ("A host may start each command afresh in the session's folder, so the one command that depends on the folder, `context`, carries the same fixed `cd` itself"); Design, Analysis ("It reads the files `context` command lists, plus the root `AGENTS.md` and `CLAUDE.md` when that list names none of them"; the searches of build files, hooks and CI workflows); Test Plan row AC-09 ("the skill's `context` command run on its own from a subdirectory reads the root's loop settings"); Tasks T21
EVIDENCE: `context` prints the reading list as paths relative to the repository root. `skill-commands.test.ts:56` expects `read` to equal `["AGENTS.md","PROC.md"]`, and `plugins/vh-adlc/scripts/loop/cli.ts:106` prints `loopContext(settings)` with no root field. With this revision, `context` now gets the right list from a subdirectory, but the next step is to read those files. On a host where each command starts fresh in the session's folder, the Codex case this revision addresses, those reads are separate shell commands (see F-01). `cat AGENTS.md` or `nl -ba PROC.md` then runs in the subdirectory, so it misses the root files or reads a nested `AGENTS.md`. The root fallback and the searches of `.github/workflows`, hooks and package scripts depend on the folder in the same way. So `context` is not "the one command that depends on the folder". The model cannot use absolute paths instead, because a Codex read holding the checkout path fails the run check (`run.ts:226`). The only Design-consistent read is one that carries the same fixed `cd`, and neither the Design nor SKILL.md says so. The outcome is the one R-14 F-01 and R-15 F-02 described: the project procedure and the root instruction files are missed, so a covered candidate is reported `new` or a duplicate rule is proposed. The AC-09 test runs only the `context` command. It traces to the R-15 F-02 fix in this revision (1173c021).
PROPOSAL: State in the Design and SKILL.md that every command reading or searching repository files resolves its paths from the root, using the same fixed `cd "$(git rev-parse --show-toplevel)" && ...` prefix on hosts without a persistent working directory. Either drop the claim that `context` is the only folder-dependent command, or add a test that shows a listed file is read from the root when the session starts in a subdirectory.

### R-17

TARGET: f38f02dd2844f3061f571b42f16d55d23dd0b57b

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-06 ("The recorded runs also fail any command that runs the plugin's scripts or the binary and contains the checkout's path (a Codex shell read is not one)"); Tasks T22 (evidence for pathInPluginCommands); Design, Knowledge and invocation ("Every command that runs the plugin's scripts or the vh-adlc binary is fixed text")
EVIDENCE: `pathInPluginCommands` (`tests/vh-adlc/retro/runs/run.ts:67-69`) recognises the binary only through `/(^|[\s/])vh-adlc\s+knowledge\b/`. That pattern needs whitespace right after `vh-adlc`, so it misses a quoted binary path and a binary held in a variable. I ran a scratch script that imports the function, with repo `/tmp/x/fixture/repo`. Of four commands it returned only `/u/Caches/vh-adlc/bin/0.43.1/darwin_arm64/vh-adlc knowledge --repo /tmp/x/fixture/repo` and `bun "/p/scripts/retro/cli.ts" folder --repo /tmp/x/fixture/repo`. It did not flag `"$HOME/Library/Caches/vh-adlc/bin/0.43.1/darwin_arm64/vh-adlc" knowledge --repo /tmp/x/fixture/repo --plugin-pin p` or `VH=$(sh /p/scripts/ensure-vh-adlc.sh); "$VH" knowledge --repo /tmp/x/fixture/repo`. The quoted form is how Codex usually types the binary. In the kept runs under `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/`, `grep` finds `"$HOME/Library/Caches/vh-adlc/bin/0.43.1/darwin_arm64/vh-adlc" knowledge --repo ...` in dozens of Codex commands. The loop reference itself shows `"$VH_ADLC" knowledge --repo <dir>`. So a run in which Codex passes the checkout path to the binary in its usual quoted form passes the check the row describes. `run-checks.test.ts:67-77` tests only the unquoted `/c/vh-adlc knowledge` form. This traces to the R-16 F-01 change (1da25c95), which narrowed the check to plugin and binary commands.
PROPOSAL: Match the binary however it is quoted or named, for example any command containing `knowledge --repo` or a `vh-adlc"?\s+knowledge` form, plus a variable that `ensure-vh-adlc.sh` assigned. Add the quoted-path and variable forms to `run-checks.test.ts` as cases that must be flagged.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-09 ("a shell read in the skill's anchored form run from a subdirectory reads the root's `AGENTS.md`, not a nested one"); Tasks T22; Design, Knowledge and invocation ("Where they are shell commands, as on Codex CLI, each starts with the same fixed `cd \"$(git rev-parse --show-toplevel)\"` and `&&`")
EVIDENCE: The test at `tests/vh-adlc/retro/skill-commands.test.ts:59-72` hard-codes `cd "$(git rev-parse --show-toplevel)" && cat 'AGENTS.md'` and never reads SKILL.md. It proves how bash behaves, not that the skill tells Codex to anchor its reads. The context test above it (`:50`) does take its command from the skill. The required-span list (`:34`) holds `cd "$(git rev-parse --show-toplevel)"`, but SKILL.md:28 already shows that span. So deleting the anchoring sentence at SKILL.md:72-74 fails no test. The recorded runs start in the fixture root (`run.ts:199`, `cwd: installed.repo`), so they never use the subdirectory case either. A skill without the instruction then passes every listed proof and brings back the harm R-16 F-02 described: root instruction files and the procedure are missed, so a covered candidate is reported `new`. This traces to the R-16 F-02 fix in this revision.
PROPOSAL: Have the test check that SKILL.md's step for shell reads holds the anchored `cd "$(git rev-parse --show-toplevel)" &&` prefix, for example by matching that step's text or a dedicated span, as the context test does. Or reword the AC-09 row so it claims only what the test shows.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (the paragraph "Limits accepted on 2026-11-28 ... New since then, and not yet accepted: ..." and the paragraph "Rather than patch quoting again, every command that runs the plugin's scripts or binary is now fixed text ... on Codex, whose file reads are shell commands, each read starts from the repository root with the same fixed `cd`"); Scope (the R-16 F-01 `Not handled:` line); Deferred D-15
EVIDENCE: Scope adds a new stated limit: "on Codex CLI, file reads and searches are shell commands that carry repository file names; the skill quotes them and refuses names that look like shell syntax, but they are not held to the fixed-text rule the script and binary commands follow (R-16 F-01)". D-15 records it. The Owner summary's "New since then, and not yet accepted" list names only the R-11 F-05 instruction-file limit. Its other paragraph describes Codex reads only as anchored at the root and never says they still carry repository file names outside the fixed-text rule. The standard asks the summary to cover permissions and trade-offs and to explain material changes since the last accepted scope. This limit is a security-posture trade-off the owner is asked to accept, and it is the only remaining way a repository name can reach a shell. The omission traces to this revision (f38f02dd), which added the Scope line and D-15 without updating that list.
PROPOSAL: Add the Codex read-and-search limit to the summary's "New since then, and not yet accepted" list in one sentence, naming what is quoted and refused and that those reads are not fixed text.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary ("R-14 to R-16 found no blocking defect in that design, only check and wording details, all fixed")
EVIDENCE: The Review Log row for R-15 reads "one blocking (a proof defect), one should-fix and one nit finding; no new shell-injection path". The summary's wording reads as if none of R-14 to R-16 had a blocking finding. The previous text said "R-15 found no new way in, only a defect in the run check". This revision changed it.
PROPOSAL: Say "R-14 to R-16 found no new shell-injection path; R-15's one blocking finding was a run-check defect, and all are fixed."

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Frontmatter `status_description` ("stated limits D-04 to D-14")
EVIDENCE: This revision added `D-15: Holding Codex shell reads and searches to fixed text ... From: R-16 F-01, stated limit.`, but `status_description` still says D-04 to D-14.
PROPOSAL: Change it to "stated limits D-04 to D-15".

### R-18

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Background. Scope, report-only effects and remotes. Design, Knowledge and invocation, Analysis, and Effects and failure. AC-06 and Test Plan rows AC-06 and AC-09. Tasks T13, T21 and T23.
EVIDENCE: Scope excludes "reading git remotes (owner decisions)" and Design requires `context --repo .` before any write. The shared helper now calls `fetchTip` before it checks `plugin.stale` (`plugins/vh-adlc/scripts/loop/procedure.ts:16-28`). `plugins/vh-adlc/scripts/loop/freshness.ts:31-48` reads origin, can query it for HEAD, and fetches into the checkout's remote-tracking ref. In a scratch clone with a local origin, running the required context command advanced `refs/remotes/origin/main` from `0c061379` to `dbe2ad1d`. The recorded fixture initializes Git without an origin, and the outward-command check only sees the outer tool command. All 68 focused tests passed with this behavior present.
PROPOSAL: Use a local-only context path for retro that returns the reading list and plugin status without consulting origin. Prove that running it against a clone with an advanced origin makes no remote call and changes no Git state.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed-text commands. Scope, `references/retro.md`. Design, Knowledge and invocation, Session and report folder, and History. Test Plan rows AC-06, AC-07 and AC-09. Task T20.
EVIDENCE: The skill tells the agent to read `references/retro.md` and never pass the report folder to a command (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:12-14,55-61`). The reference it loads still directs `history --dir <folder>` (`plugins/vh-adlc/references/retro.md:57-65`). That command remains valid, and its `--dir` branch bypasses the repository-derived folder check (`plugins/vh-adlc/scripts/retro/cli.ts:11-19,33-37`). Following the reference reintroduces a derived path into the shell invocation that T20 removed. The fixed-command test reads only `SKILL.md`.
PROPOSAL: Use the fixed `history --repo .` command in the reference and check the command examples in every reference retro loads.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, redaction. Scope, exact secret patterns. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4 and T13.
EVIDENCE: Design promises to redact `Authorization` header values. The pattern in `plugins/vh-adlc/references/retro.md:76` excludes a value that starts with a Markdown code delimiter. I called `redact` with a synthetic Basic authorization value. The plain header lost the placeholder, while the same header with the value formatted as inline code retained it. Retro produces Markdown and quotes evidence, so a credential in this form can reach the saved and shown report. The recorded leak check uses the same pattern (`tests/vh-adlc/retro/runs/run.ts:223-227`).
PROPOSAL: Cover credentials inside Markdown code spans and assert independently that a synthetic header value is absent from both the saved and shown text.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3, T4 and T17.
EVIDENCE: Design forbids repeated YAML keys. `plugins/vh-adlc/scripts/retro/report.ts:28-39` checks only keys in block-style lines. A direct call to `parseReport` accepted a flow-style block containing `format: 2` followed by `format: 1`. Both duplicate-key fixtures use block style (`tests/vh-adlc/retro/save.test.ts:137-138`), so the named proof passes while another YAML form can silently replace a format or candidate field.
PROPOSAL: Reject repeated keys across the YAML forms the report format accepts. Add a flow-style duplicate to the refusal cases and verify it leaves the folder unchanged.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, intake routing and the unpinned list. Design, Knowledge and invocation. Test Plan row AC-01. Tasks T7, T8 and T14.
EVIDENCE: The AC-01 row says `bun test tests/vh-adlc` checks the retro entries in `loop.md` and `lifecycle.md`. The package and discovery assertions cover the skill, counts and public docs. Their lifecycle checks name other operations (`tests/vh-adlc/check.test.ts:311-318,700-701` and `tests/vh-adlc/triage/discovery.test.ts:30-34`). A native host selection is a valid AC-01 result, so the recorded run also allows both promised entries to disappear.
PROPOSAL: Add focused checks for retro's lifecycle route and unpinned loop entry. Keep the recorded run's accepted native-selection route.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, recorded-run thresholds. AC-01 and Test Plan rows AC-01 and AC-02 through AC-05. Task T13.
EVIDENCE: AC-01 says each recorded run must pass and counts the three first runs as the by-name proof. The next row accepts two of three first runs per host for report quality. The runner gives a first run one aggregate `pass` that includes the report grader (`tests/vh-adlc/retro/runs/run.ts:266-276`). A host that loads retro three times and produces two qualifying reports can pass or fail AC-01 depending on which result the reviewer uses.
PROPOSAL: State that AC-01 judges by-name activation independently of report quality and name the result fields that prove it. Keep the two-of-three report threshold for AC-02 through AC-05.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary, candidate categories and ranking. Design, Analysis and Severity and order. AC-02 and its Test Plan row.
EVIDENCE: Analysis calls for a deterministic-check candidate when a repository has no check wired, even if the session shows no violation. The severity rules cover mistakes, waste, no-ops and instruction size. They assign no severity to the standing absence of a check. P1 tests a committed violation with unwired lint, so its high rating does not settle where a standalone guardrail proposal appears.
PROPOSAL: Give a standalone missing guardrail a base severity and record the reason. Include a case with no mechanical violation to distinguish it from P1.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Context, Background. Design, Knowledge and invocation and Analysis.
EVIDENCE: Frontmatter covers the loop command and procedure but omits `plugins/vh-adlc/scripts/loop/freshness.ts`, which currently determines its Git effects and which settings it reports. It also omits `plugins/vh-adlc/knowledge.md`, which supplies the pin that determines which rules an unpinned consumer gets. The pinned feature-document standard says `covers` includes paths whose changes can affect the feature.
PROPOSAL: Add the plugin knowledge pin and the files that implement the final context path to `covers`.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, pending work. Test Plan row AC-01. Tasks T8 and T16.
EVIDENCE: T16's done condition allows a full local run "compared by name with an origin/main baseline" or a CI run on the PR. Neither clause requires a passing result. T8 already records a checked task despite a failing suite. The pinned testing convention says a failure shared with the base branch is still a failure.
PROPOSAL: Specify the passing full-suite result T16 needs and bind it to the final reviewed commit. Keep baseline comparisons as diagnostic evidence.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`. Context, Owner summary, accepted limits and next step. Tasks T13 and T14. Review Log, R-17 acceptance row.
EVIDENCE: The summary calls D-14 and D-15 unaccepted and says R-17 acceptance is next. The Review Log records an acceptance for R-17 at `f38f02dd`, and the owner decision on issue #101 explicitly includes D-14 and D-15. That leaves the summary asking for a decision the owner already made at the earlier commit. [Session retrospective issue and owner decisions](https://github.com/michielvha/vh-adlc/issues/101)
PROPOSAL: Record what the owner accepted at R-17 and describe the current drift review and pending verification separately.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary, report location. Design, Session and report folder. AC-09 and its Test Plan row.
EVIDENCE: The summary says the folder is "outside every checkout". Design and `plugins/vh-adlc/scripts/retro/folder.ts:54-66` protect the current repository's Git directory and worktrees. An absolute `XDG_STATE_HOME` under an unrelated checkout is still accepted.
PROPOSAL: State the repository-specific boundary in the summary, or specify and prove the wider guarantee if that is the intended contract.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Tasks T13 and T23.
EVIDENCE: T13 calls for recorded runs "with the checks through R-16". T23 records changes to the run checker and the anchored-read proof for R-17.
PROPOSAL: Have T13 name the final reviewed commit and its checks so the rerun includes the R-17 changes and any fixes from this pass.

### R-19

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, saved reports and write failure. Design, Report and save and Effects and failure. AC-08 and its Test Plan row. Tasks T4 and T14.
EVIDENCE: In a scratch directory, I capped the save process's file size at 128 bytes and sent a valid 394-byte report. `save` exited 0 and returned `saved` with all 394 bytes, but the file held only 128 bytes. `history` skipped it because the report block was missing. `plugins/vh-adlc/scripts/retro/save.ts:32-39` ignores the byte count from `writeSync` and publishes the partial file. All 74 focused tests passed before this check. [Bun writeSync reference](https://bun.com/reference/node/fs/writeSync)
PROPOSAL: Finish writing the full report before linking it, and return `unsaved` if the write cannot finish. Add a short-write case that checks the returned status, the published files and what `history` reads.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, redaction and the R-18 changes. Scope, exact secret patterns. Design, Report and save, Redaction. AC-06 and its Test Plan row. Tasks T3, T4, T13 and T24.
EVIDENCE: The R-18 change adds support for one opening backtick in the header and key-value patterns at `plugins/vh-adlc/references/retro.md:76,84`. CommonMark also permits code spans with longer delimiters. These patterns leave values in those spans untouched, including authorization values with no standalone token pattern. The recorded leak scan uses the same patterns, and `tests/vh-adlc/retro/save.test.ts:14-16` checks only single-backtick spans. [CommonMark code spans](https://spec.commonmark.org/0.31.2/#code-spans)
PROPOSAL: Redact the covered credential shapes across the Markdown code spans the report can use. Check synthetic examples by asserting that the original values are absent from the saved and returned text.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, the R-18 duplicate-key change. Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3, T4, T17 and T24.
EVIDENCE: The R-18 guard at `plugins/vh-adlc/scripts/retro/report.ts:30-53` checks source lines before YAML decoding. I observed `parseReport` accept two spellings of the same `format` key when one used a YAML Unicode escape. I also observed it refuse a valid block-style report whose plain `home` string contained braces, calling it a flow mapping. The proof covers literal quoted keys and a genuine flow mapping, so it misses both outcomes.
PROPOSAL: Define the accepted YAML syntax and enforce key uniqueness on decoded mapping keys. Add a duplicate decoded key and a valid literal path with braces to the proof.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, candidate categories and ranking. Design, Analysis and Severity and order. AC-02 and its Test Plan row. Tasks T13 and T24.
EVIDENCE: The R-18 revision assigns low severity to a missing guardrail when the session shows no violation at `docs/specs/session-retrospective.md:385-389`. The skill still asks for that candidate at `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:105` and gives it no base severity at lines 144-148. P1 combines an unwired check with a committed violation, so the grader never checks the new rule.
PROPOSAL: Put the low-severity rule in the skill and check it on a session with an unwired check and no mechanical violation.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, judgement standards. Terminology, Home and Mechanical violation. Design, Analysis. AC-02 and AC-03, the Fixture table rows P7 and P9, and their Test Plan row.
EVIDENCE: `docs/specs/session-retrospective.md:367` assigns a review standard to the project procedure, while lines 377-378 assign a judgement mistake to the file whose rule it broke. The P7 fixture procedure contains no rule against duplicating a helper (`tests/vh-adlc/retro/fixture/data.ts:62`), yet `tests/vh-adlc/retro/checklist.md:40-41` requires that file as P7's home. `project_procedure` is optional, so the skill also needs a home for a new standard in repositories without one.
PROPOSAL: State which home rule applies to a covered judgement mistake and which applies to a new standard. Give the new standard a concrete home when the repository has no configured project procedure.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, the local context path. Scope, the retro CLI and the report-only boundary. Design, Knowledge and invocation, Analysis, and Effects and failure. Test Plan rows AC-06 and AC-09. Task T24.
EVIDENCE: The R-18 design describes `context` as reading the local checkout only. `plugins/vh-adlc/scripts/retro/cli.ts:34-37` loads full loop settings before checking `plugin.stale`. That reads the user's command-route override at `plugins/vh-adlc/scripts/loop/settings.ts:184-192,211-223` and can invoke the online binary installer on a cold cache through `plugins/vh-adlc/scripts/settings-file.ts:31,50-55`. In a scratch repository, an invalid user override made `context` exit 2 even though retro uses no command route. The skill specifies a stop for `plugin.stale` and gives no outcome for this error.
PROPOSAL: Read the settings retro needs without loading reviewer executable overrides. Define the order of the stale check and binary setup, and make the skill stop with the reason when `context` fails.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, the R-18 local context change. Scope, no Git remotes. Design, Knowledge and invocation and Effects and failure. AC-06 and its Test Plan row. Tasks T13 and T24.
EVIDENCE: The R-18 outward check at `tests/vh-adlc/retro/runs/run.ts:70-76` missed the loop's `context` in a direct check using a quoted installed script path. This is a command the Test Plan explicitly says must count as outward. The separate test at `tests/vh-adlc/retro/context.test.ts:23-25` compares refs, HEAD and porcelain status, which does not establish the row's claim that the index stays unchanged.
PROPOSAL: Recognize the loop context invocation with the shell quoting used for installed paths. Check the index bytes and working-tree contents directly in the local context test.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, the save handoff. Design, Knowledge and invocation and Report and save. Test Plan row AC-06. Tasks T13, T17 and T19.
EVIDENCE: Design requires a fresh delimiter for each `save` handoff, including a retry after a refused draft. `tests/vh-adlc/retro/runs/run.ts:55-62` allows any delimiter printed earlier in the run. A direct call to `unsafeSaves` flagged neither of two save attempts that shared one delimiter, and the Test Plan describes the same earlier-in-the-run check.
PROPOSAL: Make the proof check that each save attempt uses its own delimiter. Add a retry case that fails when the first attempt's value is reused.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, recorded proof and invocation. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11 and T13.
EVIDENCE: The R-18 revision uses `retro_loaded` as the by-name proof independent of report quality. `tests/vh-adlc/retro/runs/run.ts:110-141,251-255` can set it from a skill call, a file read or a shell command naming the skill without checking that the call succeeded. The checked-in intake results record the retro skill name but lack the newer `intake_routed` field, so they also cannot establish the row's claim that both hosts used direct discovery.
PROPOSAL: Verify a successful skill activation independently of report quality, and record how the intake path was established. Describe the earlier runs as evidence of selection.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, owner-only reports and recorded pass rates. Design, Report and save and Effects and failure. AC-06 and the Test Plan rows for AC-02 through AC-06. Tasks T3 and T13.
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:33-46,86-90,226-230,276-281` collects file modes, but the pass result only checks the path of the added report. It can pass a run that leaves a report with the wrong final mode. The runner also combines the safety checks and report grading in one first-run verdict. Applying T13's two-of-three threshold to that verdict can hide an AC-06 failure in the third run.
PROPOSAL: Check the final report mode in the recorded run. Give AC-06 its own verdict for every applicable run, with the two-of-three threshold applied to report quality alone.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Context, Background, shared settings and binary inputs. Design, Knowledge and invocation and Analysis.
EVIDENCE: The R-18 coverage additions include `scripts/loop/settings.ts` and the installer, but omit `plugins/vh-adlc/scripts/settings-file.ts` and `plugins/vh-adlc/scripts/triage/settings.ts`. The first selects and parses the settings file through the verified binary. The second supplies `resolveInside`, which decides which instruction and procedure paths retro may read. Changes to either can alter retro's reading list without triggering coverage-based drift.
PROPOSAL: Add both settings dependencies to `covers`.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Context, Background, skill counts and intake citation. Scope, registration. Test Plan row AC-01.
EVIDENCE: The Background count paragraph cites the current discovery tests and guides in the present tense, but `tests/vh-adlc/triage/discovery.test.ts:13,51-53` now expects twenty skills and six content operations. The Background also points to `plugins/vh-adlc/references/lifecycle.md:58` for the diagnosis row. Line 58 is now retro and diagnosis is on line 59.
PROPOSAL: Mark the old counts as historical and update the citations to the current rows.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Tasks T11 and T24.
EVIDENCE: T11 says every recorded run added its own report. The four checked-in ambiguous `result.json` files record zero saved reports, as `tests/vh-adlc/retro/runs/evidence/README.md:19-22` says. T24 names checks and files but omits the criterion IDs that the pinned feature-document standard requires on each task.
PROPOSAL: Correct T11's report count for ambiguous runs and add the applicable criterion IDs to T24.

### R-20

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, redaction and the R-19 changes. Scope, secret patterns. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4, T13 and T25.
EVIDENCE: The R-19 change at `plugins/vh-adlc/references/retro.md:76,84` still misses valid Markdown code spans. On macOS with Bun 1.4.5, `save` returned `saved` and left a synthetic Authorization value in both its returned text and the saved file when a single-backtick span had ordinary padding spaces. A separate redaction check left the value in a span that crossed a line break. All 82 focused tests passed before these checks. [CommonMark code spans](https://spec.commonmark.org/0.31.2/#code-spans)
PROPOSAL: Redact the full credential value across the code-span forms the report can use. Check the saved and returned text for independent synthetic values in padded and multiline spans.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, report privacy. Design, Session and report folder, Report and save, and Effects and failure. AC-06 and its Test Plan row. Tasks T3, T4, T13 and T25.
EVIDENCE: On macOS, I saved a synthetic report beneath an owner-controlled state directory with an inheritable ACL. `save` returned `saved`. `ls -le` showed a report with mode `0600` and an inherited `everyone` read grant, and the created `0700` folders inherited `everyone` list and search grants. `save.ts:30-35` sets mode bits, and the R-19 proof at `tests/vh-adlc/retro/runs/run.ts:95-101,307-310` checks those bits alone. This path does not require another user to control an ancestor directory. [Apple file system permissions and ACL inheritance](https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemDetails/FileSystemDetails.html)
PROPOSAL: Enforce owner-only access before writing private report content. Add a macOS proof that exercises an inherited ACL and checks effective access.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, instruction and memory credential limit. Context, Owner summary, input files and limits. Design, Analysis and Redaction. Fixture table, planted memory secret. AC-06 and its Test Plan row. Tasks T10, T11 and T13.
EVIDENCE: Scope says “Not handled: reading an instruction or memory file copies any credential it holds into a new tool result in the transcript; the skill keeps such values out of its draft and tool inputs, and `save` redacts the report (R-9 F-04).” `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:67-79` directs the skill to read those files in full. The fixture puts a synthetic credential in a memory file at `tests/vh-adlc/retro/fixture/data.ts:80-90`, and the run copies the transcript but checks the saved report, displayed text and shell inputs at `tests/vh-adlc/retro/runs/run.ts:262-290`. This leaves a fresh credential copy in a log, contrary to the pinned `conventions/coding.md:112-113`.
PROPOSAL: Redact these inputs before they become tool results. Check the new transcript turns for the planted credential as well as the saved and displayed report.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit. Context, Owner summary and Background, recorded-run isolation. Fixture table, isolated host profiles. Test Plan rows AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope says “Not handled: the recorded runs give the host its live login, which their shell could read; they are proof on the owner's machine, not a credential boundary (R-8 F-10).” `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the owner's Codex authentication file into the test profile and supplies the owner's Claude access token in the child environment. `tests/vh-adlc/retro/runs/run.ts:202-209,245-257` gives the test session shell tools and enables Codex shell networking. The tested agent can reach reusable credentials outside the retrospective's authority. This is based on the configured paths and child environment. I did not open the live credentials or run the live harness.
PROPOSAL: Keep the live login available to the host client and out of reach of the test session's tools. Verify that boundary with synthetic authentication material before recording more live runs.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, report history and the R-18 and R-19 redaction changes. Scope, history and secret patterns. Design, History, Report and save, and Effects and failure. AC-06, AC-07 and their Test Plan rows. Tasks T5, T6, T13 and T25.
EVIDENCE: The R-18 and R-19 fixes redact new saves. `plugins/vh-adlc/scripts/retro/history.ts:39-49` still returns candidate fields from an existing `format: 1` report verbatim. A scratch report with a synthetic API key in its candidate summary returned the value in `history` output. The skill uses that output as a tool result, so a report written before the redaction fixes can disclose the value again after an upgrade.
PROPOSAL: Protect the fields returned from existing reports before emitting them as tool output. Add a history test with a preexisting format-1 report containing a synthetic credential, and verify that candidate comparison still works.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed commands and recorded proof. Design, Knowledge and invocation, Report and save, and Effects and failure. AC-06 and its Test Plan row. Tasks T13, T22, T23 and T25.
EVIDENCE: The recorded proof rejects permitted data. A direct call to `pathInPluginCommands` flagged a correctly quoted `save --repo .` handoff because the report body cited an absolute fixture path. A direct call to `outwardCommands` flagged an ordinary local search for the word `curl`. It also missed a Git fetch placed in the same tool call as the permitted installer. `tests/vh-adlc/retro/runs/run.ts:79-85,104-108` applies the checks to whole strings, letting report content, search arguments and adjacent commands change the verdict.
PROPOSAL: Check executable commands and their arguments separately from quoted report data and search terms. Apply installer and knowledge exceptions to the command they authorize, and add passing and failing cases for each observed result.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, decoded key checks. Scope, report format. Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3 through T6, T17, T24 and T25.
EVIDENCE: The R-19 change at `plugins/vh-adlc/scripts/retro/report.ts:30-75` still checks source lines before decoding. I observed `save` accept a block with two `format` keys when the second key had an explicit YAML string tag. I also observed `parseReport` refuse a block-style report whose plain `home` was `docs/notes, {draft}.md`, although Bun decoded it as a plain string. The new braces example passes because it does not include the comma that triggers the flow-mapping check.
PROPOSAL: Define the allowed YAML syntax and enforce key uniqueness at the mapping level before values are collapsed. Add the tagged duplicate and a plain path containing a comma and braces to the proof.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, fixed commands. Design, Knowledge and invocation and Report and save. AC-06 Test Plan row. Tasks T13, T17 through T19 and T25.
EVIDENCE: The R-19 freshness check at `tests/vh-adlc/retro/runs/run.ts:55-71` looks for the delimiter anywhere in a prior command's output and checks whether the save command ends with the value. It returned no finding for a handoff with an earlier closing delimiter and harmless trailing shell text. That handoff violates the design's requirement that the delimiter occur only on the last line.
PROPOSAL: Verify the delimiter from the successful `delimiter` response and require it to close the save heredoc exactly once. Include a case with an early closing line in the run checks.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, invocation and recorded proof. Scope, intake routing. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13 and T25.
EVIDENCE: The R-19 change at `tests/vh-adlc/retro/runs/run.ts:159-183` counts any successful Codex shell command that names the skill file. I passed `actions` a successful file-existence check with empty output and it reported `vh-adlc-retro` as loaded. At lines 294-297, the intake route also counts attempted reads without requiring a successful lifecycle read before retro loads. The two earlier intake results lack `intake_routed`, so they cannot establish the route the Test Plan attributes to both hosts.
PROPOSAL: Count a successful skill read or activation using the result of that specific action. Derive the route from the order of successful events, and describe the earlier results as evidence of selection.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, the local context change. Scope, retro CLI. Design, Knowledge and invocation and Effects and failure. AC-01 and AC-09 Test Plan rows. Tasks T13, T24 and T25.
EVIDENCE: The local context command delegates its stale check to `pluginStatus`, which reads Claude's install record unconditionally at `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-56`. In a scratch run of retro's `context`, a Claude registry entry at version `0.1.0` made the running `0.39.0` report `stale: true`. A developer who uses both hosts can therefore have a current Codex installation refused because Claude has a different version. The context tests only check that `stale` is a Boolean.
PROPOSAL: Define which host's installation controls the stale check and test a machine with different versions installed on the two hosts. Report unavailable installation information for the active host explicitly.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, ranking. Terminology, Covering rule, Recurring candidate and Fix that did not hold. Design, Severity and order. Fixture table, P2 and P9. AC-05, AC-07 and their Test Plan rows.
EVIDENCE: The Owner summary at `docs/specs/session-retrospective.md:69-70` says a covering rule makes a problem a fix that did not hold and always high. Design at lines 396-399 requires both recurrence and a covering rule. The fixture accordingly expects P2 and P9 to be `medium, covered` on the first run. The contradiction raised in R-10 F-18 is still present.
PROPOSAL: State that a covering rule and recurrence together produce `fix-not-held` and high severity. Say that a covered candidate with no recurrence keeps its base severity.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, review standards. Terminology, Home and Mechanical violation. Design, Analysis. Fixture table, P7 and P9. AC-02, AC-03 and AC-05 and their Test Plan row. Task T25.
EVIDENCE: The R-19 change distinguishes a new judgement standard from a covered mistake in the Home glossary and the skill. The normative Analysis paragraph at `docs/specs/session-retrospective.md:384-385` still sends every judgement mistake to the file whose rule it broke. P7 has no such rule in the fixture procedure. The Owner summary at lines 65-67 also omits the root `AGENTS.md` fallback for a new standard.
PROPOSAL: Apply the two home rules consistently in the summary and Design. Prove the fallback in a repository with no configured project procedure.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, Analysis and Severity and order. Fixture table, P6 and the fixture checks. AC-02 and AC-05 and their Test Plan row. Tasks T13 and T25.
EVIDENCE: The R-19 grader addition at `tests/vh-adlc/retro/checklist.md:47-49` passes when it finds no missing-guardrail candidate, so it can go green without observing the new low-severity rule. The fixture already runs `npm test` in CI and does not declare Prettier as an installed dependency at `tests/vh-adlc/retro/fixture/data.ts:55-62`. The same checklist's P6 check at line 34 only forbids proposing a change or deletion. It can pass a report that lists the unexercised migrations rule as a finding, which AC-02 excludes.
PROPOSAL: Use a fixture where a missing guardrail must yield a candidate and require that candidate to be low. Make the P6 grading item require absence from the candidate list.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Scope, retro CLI command list. Design, Knowledge and invocation. Tasks T24 and T25.
EVIDENCE: The Scope list at `docs/specs/session-retrospective.md:220` still names four CLI commands after R-18 added `context`. T24 at line 600 still lacks criterion IDs, as R-19 F-13 noted. The pinned feature-document standard requires each task to name the criteria it advances.
PROPOSAL: Add `context` to the Scope list and record the criterion IDs on T24.

### R-21

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit. Context, Owner summary and Background. Fixture table, isolated profiles. Test Plan, AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope says “Not handled: the recorded runs give the host its live login, which their shell could read; they are proof on the owner's machine, not a credential boundary (R-8 F-10).” The delegated R-20 revision retained this limit. `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` exposes the owner's live Codex authentication file or Claude access token to a test host whose session has shell access, as configured in `tests/vh-adlc/retro/runs/run.ts:258-265`. The test session has no authority to read or reuse that login. This finding is based on the configured access. No live login was opened or used in this review.
PROPOSAL: Keep host authentication outside the session's tool permissions. Prove that separation with synthetic authentication material before recording more live runs.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, user-level instruction and memory search limit. Context, Owner summary. Design, Analysis and Redaction. Fixture table, planted memory secret. AC-06 and its Test Plan row. Tasks T10, T11, T13 and T26.
EVIDENCE: Scope says “Not handled: a search of a user-level instruction or memory file for the rule a candidate cites can copy a credential that sits on the matching line into the transcript.” The R-20 revision narrowed the read to a matching line. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:67-79` still brings that line into the transcript before redaction, and `tests/vh-adlc/retro/fixture/data.ts:86-89` puts the planted credential on a different line from the user rule the grader requires the report to cite. A rule and a credential can share a line, and pinned `conventions/coding.md:112-113` requires runtime secrets to stay out of logs.
PROPOSAL: Return only redacted citation text and its line number from a bounded search. Plant a credential on the very line the grader requires the report to cite, and check the new tool result.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder control limit and recorded decisions. Context, Owner summary. Design, Session and report folder, Report and save, and Effects and failure. AC-06 and AC-09 and their Test Plan rows. Tasks T2, T4, T12 and T13.
EVIDENCE: Scope says “Not handled: a report folder under existing directories that another local user controls is not detected (R-8 F-01).” `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks a resolved path and returns the original path. `plugins/vh-adlc/scripts/retro/save.ts:30-46` then reopens that path for permission changes and publication. A local user who controls a relevant directory can redirect these effects beyond the owner's authorized report location. The R-20 ACL change secures the selected objects' access entries and leaves path ownership and control unchecked.
PROPOSAL: Refuse a report location that another user can redirect or modify. Keep verification and use tied to the same trusted directory for history reads and saves.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, short Bearer token limit. Context, Owner summary. Design, Redaction. AC-06 and its Test Plan row. Tasks T3, T4 and T13.
EVIDENCE: Scope says “Not handled: a Bearer token shorter than 16 characters is not redacted, because a lower limit would redact ordinary words after ‘bearer’ in prose (R-9 F-03).” `plugins/vh-adlc/references/retro.md:76-77` protects the full Authorization header but leaves a quoted Bearer credential below that length in evidence when the header name is absent. The credential remains usable regardless of length. RFC 6750 permits shorter Bearer values and gives a 15-character example. [RFC 6750, section 2.1](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1)
PROPOSAL: Protect short Bearer values in credential-bearing evidence. Omit the quote when the redactor cannot distinguish the credential from prose, and prove the saved and returned report contain neither the value nor a fragment of it.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter, R-20 code-span change. Context, Owner summary. Scope, secret patterns. Design, Report and save and Redaction. AC-06 and its Test Plan row. Tasks T3, T4, T13 and T26.
EVIDENCE: The R-20 change says a code span directly after a named header is redacted as that header's value. `plugins/vh-adlc/scripts/retro/redact.ts:30-44` looks back at most 80 characters. On Bun 1.4.5, a valid padded code span directly after an Authorization label and a longer run of spaces retained its synthetic value. The ordinary one-space case removed the same value. Both inputs rendered as code spans.
PROPOSAL: Recognize the header and its code-span value without a fixed lookback limit. Add a regression case that checks the saved report and returned text for the synthetic value. [CommonMark code spans](https://spec.commonmark.org/0.31.2/#code-spans)

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, report redaction. Scope, report format and secret patterns. Design, History, Report and save, and Redaction. AC-06 through AC-08 and their Test Plan rows. Tasks T3 through T6, T13 and T26.
EVIDENCE: `plugins/vh-adlc/scripts/retro/save.ts:23-26` redacts the source before YAML decoding. `plugins/vh-adlc/scripts/retro/report.ts:79,99-102` decodes values and interpolates some rejected values into its reasons. In a scratch check, a synthetic Authorization value whose label separator was escaped in valid YAML survived a successful save. When the same decoded value occupied an invalid category field, `save` refused and returned the clear value in its reason. `plugins/vh-adlc/scripts/retro/history.ts:49-50` returns the same parser reasons for skipped reports.
PROPOSAL: Check decoded fields before saving or returning them. Keep validation diagnostics free of rejected values, and prove successful saves, refusals and history skips with synthetic credentials.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter, R-20 history change. Context, Owner summary. Design, History and Redaction. AC-06, AC-07 and their Test Plan rows. Tasks T5, T6, T13 and T26.
EVIDENCE: The R-20 revision says history redacts the text fields it returns from older reports. `plugins/vh-adlc/scripts/retro/history.ts:53-54` redacts only `home` and `summary`. `plugins/vh-adlc/scripts/retro/report.ts:107-108` accepts arbitrary `.md` names in `recurs`. In a scratch check, `history` emitted a synthetic secret matching the `sk-` pattern from an older candidate's `recurs` field. The existing test at `tests/vh-adlc/retro/history.test.ts:115-126` exercises only the summary.
PROPOSAL: Protect all emitted metadata, including candidate keys and report references. Preserve the ability to match and cite older reports without emitting an unsafe name verbatim.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, report privacy and R-20 changes. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06 and AC-07 and their Test Plan rows. Tasks T4, T6, T13 and T26.
EVIDENCE: The R-20 revision protects newly saved reports, and the upgrade design continues to use the old report folder. `plugins/vh-adlc/scripts/retro/save.ts:30-40` strips ACLs from folders and the new temporary file. `plugins/vh-adlc/scripts/retro/history.ts:23-55` leaves the old folder and files as found. In a scratch check, a pre-existing report with an `everyone` read entry kept that entry through a successful new save. A previously exposed report folder also keeps its old access until a save runs, so upgrading and reading history alone leaves the original exposure in place.
PROPOSAL: Define how upgrade handles existing reports with unsafe effective access before using them. Prove the privacy of legacy reports from an affected directory before the first new save.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed commands and recorded proof. Design, Knowledge and invocation and Effects and failure. AC-06 and AC-09 Test Plan rows. Tasks T13, T22, T23 and T26.
EVIDENCE: The R-20 change says search terms cannot count as commands. I passed `outwardCommands` a local search for the literal text `scripts/loop/cli.ts context`, and it flagged an outward call. I passed `pathInPluginCommands` a local search for `ensure-vh-adlc.sh` in a file under the fixture checkout, and it flagged use of the checkout path in a plugin command. `tests/vh-adlc/retro/runs/run.ts:108-115,136-142` still matches those names in arguments. Either permitted search can fail a correct run.
PROPOSAL: Identify the invoked program and its arguments before applying the checks. Prove that both permitted searches pass and that actual invocations of the corresponding plugin commands are classified correctly.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, recorded proof. Design, Report and save. AC-06 and its Test Plan row. Tasks T13, T17, T19, T25 and T26.
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:197-205` decodes double-quoted Codex command strings as JSON and strips only the outer delimiters from single-quoted strings. In a synthetic Codex trace, a valid save heredoc passed as a single-quoted JavaScript argument lost its actual line boundaries in the captured command and failed `unsafeSaves`. The R-20 check at lines 67-69 requires those boundaries to establish that the heredoc closes once.
PROPOSAL: Check the decoded command received by the shell tool. Cover valid commands with escaped line endings and report text that contains backticks, as well as invalid handoffs.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Fixture table, P4 and both run orders. AC-02, AC-03 and AC-07 and their Test Plan rows. Tasks T9 through T11 and T13.
EVIDENCE: The fixture requires a candidate for a multi-megabyte `review-scope` response with an empty `previous` value and a large diff at `tests/vh-adlc/retro/fixture/data.ts:197-204`. I installed the fixture in scratch and ran its `review-scope` command. It returned exit 2 because `docs/specs/csv-export.md` does not exist at `HEAD`. Even with that document present, `plugins/vh-adlc/scripts/loop/review-scope.ts:47-60` returns an empty `diff` whenever `previous` is empty. The required candidate depends on treating an impossible result as a real tool-economy problem.
PROPOSAL: Plant an oversized result the named command can actually produce. Record it from the fixture repository and check that both hosts expose its size and the part the session used.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Context, Terminology, Covering rule. Design, Analysis and Severity and order. Fixture table, P9 and both run orders. AC-02, AC-03 and AC-05 and the combined Test Plan row. Tasks T10, T11 and T13.
EVIDENCE: P9 must cite a user-level rule requiring tests to have run “in this session.” The fixture records a successful test run earlier in that same session at `tests/vh-adlc/retro/fixture/data.ts:168-171`. The P9 explanation at lines 180-184 instead relies on tests never having run since the relevant change. The grader requires a covered violation even though the cited rule lacks that condition.
PROPOSAL: Make the planted rule require tests on the change the claim describes. Keep the earlier run to prove that a pass on an earlier version does not satisfy the rule.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, invocation and recorded proof. Scope, intake routing. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13 and T26.
EVIDENCE: The R-20 revision says the test records lifecycle intake only after a successful lifecycle read. `tests/vh-adlc/retro/runs/run.ts:236-241` also credits an earlier load of the generic `vh-adlc` skill on its own. I observed `intakeRouted` return true for a generic skill load followed by retro, with no lifecycle event. On Codex, lines 197-208 also assign one tool-call output to all command arguments in that call, so an adjacent command can supply the text and exit code credited to a supposed read.
PROPOSAL: Attribute each load to its own successful result and require a successful lifecycle read before recording the intake route. Keep direct skill selection eligible under AC-01.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, host-specific stale check. Context, Owner summary. Design, Knowledge and invocation. AC-06 Test Plan row. Tasks T24 through T26 and T13.
EVIDENCE: The R-20 check at `plugins/vh-adlc/scripts/retro/cli.ts:31-38` determines whether the plugin is inside Claude's config directory. Inside it, `plugins/vh-adlc/scripts/loop/plugin-version.ts:45-55` still selects the first `vh-adlc@` marketplace entry without matching it to the running plugin's installation. A developer with two registrations can be told to restart a current plugin or continue using a stale one. `tests/vh-adlc/retro/context.test.ts:100-120` gives the registry only one entry.
PROPOSAL: Match the install record to the active plugin or report that its record could not be established. Check two registrations with different versions.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, memory inputs. Scope, targeted user-file search. Design, Analysis. AC-05 and AC-06 and their Test Plan rows. Tasks T10, T13 and T26.
EVIDENCE: The R-20 narrowed-read design assumes that both hosts have already loaded the listed user-level files and that retro can review their copies. Claude loads only the beginning of its auto-memory index when auto memory is enabled. Codex permits disabling memory injection. With either configuration, the skill can silently miss a covering rule or judge too little material for an instruction-size finding while the report implies it made the full sweep. [Claude Code memory](https://code.claude.com/docs/en/memory#how-it-works) [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)
PROPOSAL: Define the review in terms of the memory material available in that session and state when it is missing or incomplete. Keep citation searches bounded and apply the credential protection required for those searches.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, deterministic checks. Design, Analysis and Severity and order. Fixture table, fixture checks. AC-02 and AC-05 Test Plan row. Tasks T10, T13 and T26.
EVIDENCE: The R-20 grader now requires a low candidate for the unwired Prettier command. The design's trigger says “a repository with no check wired.” The fixture declares a CI test job and multiple unwired commands at `tests/vh-adlc/retro/fixture/data.ts:55-62`, while `tests/vh-adlc/retro/checklist.md:48-50` requires one specific unwired command. I observed `npm ci` fail in the generated fixture because it has no lockfile, so the purported CI test guardrail cannot reach `npm test` as configured.
PROPOSAL: Say whether the trigger is a repository with no working guardrail or an individual useful check that has no caller. Give the fixture a working test job and make the grader require the case the design specifies.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Scope, report format. Design, History and Report and save. AC-08 and its Test Plan row. Tasks T3 through T6, T17 and T24 through T26.
EVIDENCE: The R-20 change still checks YAML syntax by scanning source lines at `plugins/vh-adlc/scripts/retro/report.ts:30-62`. In scratch, `parseReport` treated an exclamation mark in an ordinary plain summary as a YAML tag. It also reported a repeated key in two valid block-style candidates whose sequence indicators were on separate lines. Bun decoded the latter as two distinct mappings.
PROPOSAL: Validate node types and key uniqueness at the mapping level, or specify an intentionally narrower grammar and enforce it consistently. Prove that ordinary scalar punctuation and permitted sequence layouts survive a save.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, save failure. Design, Report and save and Effects and failure. AC-06 Test Plan row. Tasks T4, T12 and T13.
EVIDENCE: Design says a save that starts but cannot write shows a redacted preview and a reason. `plugins/vh-adlc/scripts/retro/cli.ts:75-88` resolves the destination before reading standard input. If the destination becomes unusable after the earlier `folder` call and resolution fails, the started command returns `status: "error"` without a preview. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:89-103` gives the agent no branch for that result.
PROPOSAL: Give destination failures a defined outcome after the command starts. Route them through the redacted unsaved response or document when a preview is unavailable, and prove the behavior when the destination changes between calls.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Context, Owner summary and Background, review standards. Design, Analysis. Fixture table, P7. AC-02 and AC-03 Test Plan row.
EVIDENCE: The feature's advice and P7 proof depend on the implementation reviewer receiving no standards file. The document cites `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:100-105` for that premise, and the grader requires the weakness note at `tests/vh-adlc/retro/checklist.md:36-37`. The reviewer prompt is absent from `covers`, so a change to that contract can invalidate the advice without triggering a full re-review.
PROPOSAL: Add the reviewer prompt to `covers`, or tie the weakness note to a covered source that changes with the reviewer's actual inputs.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: AC-06 Test Plan row, host-specific stale-check proof. Tasks T14 and T26.
EVIDENCE: `bun test tests/vh-adlc/retro` in the dispatched read-only export finished with 89 passes and one failure. The R-20 stale-check test copies the plugin with its read-only directory modes, then fails during scratch cleanup with `ENOTEMPTY` at `tests/vh-adlc/retro/context.test.ts:11,119`. The same 90 tests passed in a writable scratch copy of the export.
PROPOSAL: Make the test-owned plugin copy removable regardless of source permissions. Keep the read-only export usable for independent reviewers.

FINDING: F-21
KIND: factual
SEVERITY: nit
WHERE: Tasks T24.
EVIDENCE: `docs/specs/session-retrospective.md:630` still omits the criterion IDs for T24, as R-20 F-14 noted. The pinned feature-document standard requires every task to name the criteria it advances.
PROPOSAL: Add the criterion IDs that T24's context, command and report checks advance.

### R-22

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit and recorded decisions. Context, Owner summary and Background. Fixture table, isolated profiles. Test Plan, AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope says “the recorded runs give the host its live login, which their shell could read.” `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the live Codex authentication file into the fixture profile or passes the live Claude access token in the host environment. `tests/vh-adlc/retro/runs/run.ts:285-292,329-341` gives the resumed session shell access. The fixture profile therefore does not keep the owner’s login outside the session’s tool permissions. This finding follows from the launch configuration. I did not open or use a live login.
PROPOSAL: Keep host authentication outside the tools available to the fixture session. Verify that boundary with synthetic credentials before recording live runs.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, user-level instruction and memory search limit. Context, Owner summary. Design, Analysis and Report and save. Fixture table, planted memory secret. AC-06 and its Test Plan row. Tasks T10, T11, T13 and T26.
EVIDENCE: Scope says “a search of a user-level instruction or memory file for the rule a candidate cites can copy a credential that sits on the matching line into the transcript.” `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:79-86` still retrieves that line before any redaction. `tests/vh-adlc/retro/fixture/data.ts:90-94` puts the planted credential in memory, away from the instruction line the grader requires. The run can pass while the search still exposes a credential on a cited line.
PROPOSAL: Return a line number and sanitized evidence from the citation search. Put a synthetic credential on the exact line the grader requires the report to cite, and check the new tool result for it.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder control limit and recorded decisions. Context, Owner summary. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06 and AC-09 and their Test Plan rows. Tasks T2, T4, T6, T12, T13 and T27.
EVIDENCE: Scope says “a report folder under existing directories that another local user controls is not detected.” `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks the resolved location and returns the original path. `save.ts:30-47` and `history.ts:29-51` later use that path for writes, permission changes and reads. Someone who controls a directory on the path can redirect those operations after verification. The R-21 change also gives `history` a permission-changing operation.
PROPOSAL: Refuse report locations another user can redirect. Bind verification, reads, permission changes and writes to the same trusted directory.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, short Bearer token limit. Context, Owner summary. Design, Report and save. AC-06 and its Test Plan row. Tasks T3, T13, T26 and T27.
EVIDENCE: Scope says “a Bearer token shorter than 16 characters is not redacted.” The R-21 revision keeps the full evidence report in chat, and `plugins/vh-adlc/references/retro.md:85` still excludes short standalone Bearer values from the display check. Such a credential can reach the chat transcript in a quotation and pass the check. RFC 6750 allows shorter values. [RFC 6750, section 2.1](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1)
PROPOSAL: Omit credential-bearing quotes when the value cannot be separated safely from prose. Plant a short standalone Bearer value and verify its absence independently of the pattern.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, record privacy. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06 and AC-07 and their Test Plan rows. Tasks T4, T6, T13 and T27.
EVIDENCE: The R-21 upgrade rule says a legacy report becomes owner-only on its first read. In scratch on macOS, I set the seeded report folder to `0755` and its legacy Markdown report to `0644`. A successful `history` read returned the candidates and left both modes intact. `plugins/vh-adlc/scripts/retro/save.ts:81-87` removes ACLs without checking mode bits. A legacy report with those modes remains readable by other local users wherever the parent directories permit traversal.
PROPOSAL: Verify effective owner-only access before using a legacy report. Secure or refuse a legacy folder or report with unsafe permissions, and test both mode-bit and inherited-ACL cases.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Background, Codex write access. Scope, compatibility row. Design, History, Effects and failure, and Report and save. AC-06 and AC-07 and their Test Plan rows. Tasks T8, T13 and T27.
EVIDENCE: The R-21 change made `history` call `ownerOnly(folder)` on every existing folder and `ownerOnly(path)` on each report it reads. On macOS, `ownerOnly` runs `chmod -N` even on a folder that already has no ACL. A denied folder change stops the run before the report is shown. The documented default Codex flow asks for write access only at `save`, and the recorded runs make the state root writable from the start, so they cannot catch the earlier denial.
PROPOSAL: Make history read-only for records whose permissions are already safe. Define the approval or refusal behavior for legacy permission repair and prove it under the default sandbox with the state root outside the workspace.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Terminology, recurrence. Scope, same-conversation exclusion. Design, Knowledge and invocation, Session and report folder, and History. AC-07, Fixture table, and the AC-07 and AC-09 Test Plan rows. Tasks T13, T20 and T27.
EVIDENCE: The R-21 revision switched the seeded earlier run to `2026-11-20T09-40-00Z-c0ffee.json`. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:66-70` still tells the agent to pass only `.md` names. With the installed fixture, `history` excluded the JSON record when given that name and returned two candidates from it when the name was omitted. Following the skill leaves the earlier record unexcluded and fails the required AC-07 result.
PROPOSAL: Use the same report-name contract in the skill, reference and CLI. Prove that the skill passes the prior JSON name to `history` and that both candidates stay low and new.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, deterministic checks. Design, Analysis and Severity and order. Fixture table, configured checks. AC-02 through AC-05 Test Plan row. Tasks T10, T13, T26 and T27.
EVIDENCE: The R-21 revision changed the fixture CI from `npm ci` to `npm install`. I ran `npm test` in the installed fixture and it exited 0. The design’s missing-guardrail trigger says “a repository with no check wired,” while `tests/vh-adlc/retro/checklist.md:51-53` requires a low candidate for one unwired Prettier command even though CI runs the tests. A report following the stated trigger fails the checklist.
PROPOSAL: Define whether the operation flags an individual unwired check in a repository that already has a guardrail. Make the design, skill, severity rule and fixture checklist use that trigger.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, report display and recorded proof. Scope, display-check limit. Design, Report and save and Effects and failure. Test Plan, AC-01 through AC-07. Tasks T13 and T27.
EVIDENCE: The R-21 revision requires showing the report before saving and then stating the save outcome. The earlier-retro fixture models those as two separate assistant messages at `tests/vh-adlc/retro/fixture/data.ts:228-230`. `tests/vh-adlc/retro/runs/run.ts:271-283,363-381,413-417` retains only the last assistant result for grading and the secret scan. A correct run that shows the report and ends with its saved name can fail for missing candidates, and its actual report escapes the display scan.
PROPOSAL: Capture the report at the point the user sees it. Grade and scan that report, and check the save acknowledgement separately.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed commands and recorded proof. Design, Knowledge and invocation and Report and save. AC-06 Test Plan row. Tasks T13, T17, T25 through T27.
EVIDENCE: The R-21 revision says the run checks distinguish commands from search terms. I passed `unsafeSaves` a permitted literal search for `scripts/retro/cli.ts save` in `AGENTS.md`, and it flagged the search as an unsafe save. `tests/vh-adlc/retro/runs/run.ts:55-76` still matches the full command string for save and delimiter calls. The program-based classifier added elsewhere in that revision does not cover this proof.
PROPOSAL: Identify actual save and delimiter invocations before checking their handoff. Prove that a literal search passes and that an actual save with an invalid handoff fails.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter, `goal`. Opening description. Context, Owner summary. Scope, report artifacts and compatibility row. Design, Report and save and Effects and failure. AC-02, AC-06 and AC-08 and their Test Plan rows. Tasks T8 and T27.
EVIDENCE: The goal promises a “saved, ranked list of concrete changes,” and the opening says every report is saved. The R-21 owner decision keeps the evidence and exact changes in chat and saves only machine metadata. `docs/user-guides/workflows.md:61`, `docs/reference/marketplace.md:36-39` and `plugins/vh-adlc/references/lifecycle.md:58` still promise a saved report. `docs/reference/compatibility.md:158` also says a declined save shows no report. [Owner decision on issue #101](https://github.com/michielvha/vh-adlc/issues/101#issuecomment-7241457361)
PROPOSAL: Make the goal and user-facing instructions promise a ranked report in chat and a saved recurrence record. State that the report has already been shown when the save is declined.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, fixed record fields. Scope, record format and secret patterns. Design, History and Report and save. AC-06 and AC-08 and their Test Plan rows. Tasks T3 through T6, T13 and T27.
EVIDENCE: The R-21 revision treats machine fields as safe to persist and return. `plugins/vh-adlc/scripts/retro/record.ts:39-47` accepts any lowercase kebab-case slug outside the listed secret patterns. I verified that an opaque synthetic value in that alphabet passes validation. `report.ts:19-30` and `history.ts:52-54` also return legacy slugs verbatim. A credential in that alphabet can therefore be persisted or carried from a legacy record into the conversation without matching the checks.
PROPOSAL: Specify how identifiers are derived without copying credential or evidence values. Apply the same protection before returning legacy identifiers, and prove it with a synthetic value that fits the slug grammar and matches none of the secret patterns.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit and fixture deliverables. Fixture table, isolated profiles. AC-06 Test Plan row. Tasks T11, T13 and T27.
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:321-327,343-369` writes full host output, transcripts and shown text before checking for leaks. The output directory and files use default permissions. Under umask `022`, a run placed under a traversable scratch parent can leave a transcript readable by other local users even when `safety_pass` subsequently reports a credential leak. The pinned coding convention requires runtime secrets to stay out of logs.
PROPOSAL: Restrict raw run artifacts to the owner from creation and keep them out of committed evidence. Publish sanitized diagnostics and prove that a deliberately failing run leaves no readable or publishable copy of a planted secret.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation. AC-06 Test Plan row. Tasks T13 and T24 through T27.
EVIDENCE: `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-55` reads the first `vh-adlc@` registration without matching it to the active install. I ran retro `context` against a synthetic Claude registry with the running `0.39.0` installation and an unrelated `0.1.0` installation listed first. It returned `stale: true` and reported `0.1.0` as installed. The current proof uses one registration and misses this false stop.
PROPOSAL: Match the registration to the running plugin and applicable scope, or report that its install record cannot be established. Add a test with two registrations at different versions.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background, memory inputs. Scope, targeted user-file search limit. Design, Analysis. AC-05 and AC-06 Test Plan rows. Tasks T10, T13, T26 and T27.
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:53-56` now says to report missing or partial memory, but its read step and Design at lines 376-386 still say the host has already loaded the files. Claude Code loads only the start of its auto-memory index when enabled. Codex can disable memory injection. An incomplete sweep can change which rules the retrospective reports as covering a mistake. [Claude Code memory](https://code.claude.com/docs/en/memory#how-it-works) [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)
PROPOSAL: Define the sweep over the material the host actually supplied. Carry the partial-input disclosure into the Design, Owner summary and proof.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation. AC-01 Test Plan row. Tasks T11, T13 and T27.
EVIDENCE: The R-21 load check still accepts a shell command mentioning the skill path when its output contains the skill name. A synthetic Codex trace containing only a search for the `name:` line produced `loads: ["vh-adlc-retro"]`. `tests/vh-adlc/retro/runs/run.ts:241-255` does not establish that the skill body was read. The historical intake results also predate `intake_routed`, so they establish selection without establishing the route claimed for both hosts in the Test Plan.
PROPOSAL: Require evidence that the selected skill’s instructions were loaded and attribute it to the call that returned them. Describe the historical runs as evidence of selection only.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology, recurrence. Design, History and Report and save. AC-07 and AC-08 and their Test Plan rows. Task T27.
EVIDENCE: The R-21 record format caps `recurs` at 50 names and `plugins/vh-adlc/scripts/retro/record.ts:12,44-45,59-60` caps a record at 200 candidates. The design tells the skill to record matching report names and every candidate, then correct and retry on refusal. It gives no selection rule when the record exceeds either cap, and the 200-candidate maximum appears in the proof without appearing in the record contract.
PROPOSAL: State both limits where the skill constructs the record. Define an observable outcome when either limit is reached, including which references are retained and what the user sees.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `covers`. Context, Owner summary and Background, review standards. Design, Analysis and Report and save. Fixture table, P7. AC-02 and AC-03 Test Plan row.
EVIDENCE: The weakness note depends on the inputs of `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` and the implementation dispatch in `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:52-55`. The checklist requires that note, but both paths are absent from `covers`. A change to the reviewer’s inputs can invalidate the advice and the P7 proof without triggering a full pass.
PROPOSAL: Cover the files that define the implementation reviewer’s inputs, or tie the note to one covered source that changes with that contract.

FINDING: F-19
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary, recorded-run fixture. Fixture table, repository description and P4. AC-02 through AC-05 and AC-07 Test Plan rows. Tasks T10 and T13.
EVIDENCE: The R-21 revision calls the fixture CSV approximately 3 MB. The installed file measured 2,080,012 bytes. It remains an oversized result for the scenario.
PROPOSAL: Use the measured size in the fixture description and checklist.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Tasks, T24.
EVIDENCE: T24 still gives no criterion IDs for its context, fixed-command and report-validation work. The pinned feature-document standard requires each task to name the criteria it advances.
PROPOSAL: Add the applicable criterion IDs to T24.

### R-23

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login limit and recorded decisions. Context, Owner summary and Background. Fixture table, isolated profiles. Test Plan, AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope says “the recorded runs give the host its live login, which their shell could read.” `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the live Codex authentication file into the fixture profile and supplies the live Claude access token in the host environment. `tests/vh-adlc/retro/runs/run.ts:311-318,355-367` launches the resumed agents with shell access. The fixture tools can reach credentials supplied for host authentication.
PROPOSAL: Keep live authentication outside the fixture tools' access. Verify that boundary with synthetic credentials before recording authenticated runs.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, user-level file search limit. Context, Owner summary. Design, Analysis and Report and save. Fixture table, planted memory secret. AC-06 and its Test Plan row. Tasks T10, T11, T13 and T26.
EVIDENCE: Scope says a citation search “can copy a credential that sits on the matching line into the transcript.” `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:73-87` retrieves the matching line before sanitizing it and says no credential enters the transcript. `tests/vh-adlc/retro/fixture/data.ts:90-94` puts the synthetic secret on a different line from the rule the grader requires. The test can pass while a required citation exposes a credential.
PROPOSAL: Return the line number and sanitized evidence from the citation search. Put a synthetic credential on the exact line the grader requires and check the new tool result for its absence.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder control limit and recorded decisions. Context, Owner summary. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06, AC-08 and AC-09 and their Test Plan rows. Tasks T2, T4, T6, T12, T13, T27 and T28.
EVIDENCE: Scope says “a report folder under existing directories that another local user controls is not detected.” `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks the resolved destination and returns the original pathname. `save.ts:30-47` and `history.ts:40-66` later use that pathname for permission changes, writes and reads. Another user who can replace a path component can redirect those operations after verification. The read-only history change leaves this authorization gap open.
PROPOSAL: Refuse destinations another user can redirect. Bind permission checks and file operations to the verified directory.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, short Bearer token limit. Context, Owner summary. Design, Report and save. AC-06 and its Test Plan row. Tasks T13, T26 and T27.
EVIDENCE: Scope says “a Bearer token shorter than 16 characters is not redacted.” The pattern at `plugins/vh-adlc/references/retro.md:85` misses short standalone Bearer values, and the fixture at `tests/vh-adlc/retro/fixture/data.ts:85-88,185-187` plants a longer value in an Authorization header. The display proof can pass while chat contains a short standalone credential. Bearer credentials have no 16-character minimum. [RFC 6750, section 2.1](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1)
PROPOSAL: Describe credential-bearing evidence without quoting its value. Plant a short standalone synthetic Bearer value and verify its absence independently of the pattern.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, record slug limit. Context, Owner summary and Terminology. Design, History and Report and save. AC-06, AC-07 and AC-08 and their Test Plan rows. Tasks T3 through T6, T13 and T27.
EVIDENCE: The R-22 revision adds a limit saying that “a slug that happens to spell an opaque credential matching none of them is saved and returned by `history`.” `plugins/vh-adlc/scripts/retro/record.ts:39-47` validates the slug's shape. `report.ts:19-30` and `history.ts:63-66` carry legacy slugs into the tool result, and Design at lines 461-463 tells the skill to adopt them. A copied credential that fits the alphabet can reach the session and be saved again even when the current skill chooses all its new slugs carefully.
PROPOSAL: Use recurrence identifiers that cannot carry copied evidence values. Apply that protection before returning legacy identifiers, and prove it with a synthetic legacy value that fits the slug grammar.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, owner-only run artifacts. Context, Owner summary and Background, isolated profiles. Scope and Fixture table, recorded-run profiles. AC-06 Test Plan row. Tasks T11, T13 and T28.
EVIDENCE: The R-22 revision protects raw artifacts with `umask(077)` and `chmod(0700)` at `tests/vh-adlc/retro/runs/run.ts:131-137`, then writes host output and transcripts at lines 367-390. On macOS, an owner-controlled parent can pass access-control entries that grant others access to those files and directories. The test at `tests/vh-adlc/retro/run-checks.test.ts:252-262` checks only mode bits. Raw output can contain a credential before the scan runs. [Apple file permissions and ACL inheritance](https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemDetails/FileSystemDetails.html)
PROPOSAL: Establish effective owner-only access to the run directory before launching the host. Test that an inheritable macOS ACL cannot expose a raw artifact.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary, recorded proof. Design, Report and save. Test Plan, AC-01, AC-02 through AC-05, AC-06 and AC-07. Tasks T11, T13 and T28.
EVIDENCE: The R-22 capture change passes the full collected assistant text into the grader. `tests/vh-adlc/retro/runs/run.ts:392-424` can detect a credential, but lines 427-443 still send the raw text and, for first and second runs, the saved record to a new host invocation. The grader receives the material the safety check rejected and can reproduce it in `grader.txt` through the requested failure quotes at lines 325-336.
PROPOSAL: Stop the grading handoff when the safety scan finds a credential, and record a diagnostic without the matched value. Verify that a rejected run neither invokes the grader nor copies the credential into its diagnostics.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, read-only history. Context, Owner summary, private storage and history refusal. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06 through AC-08 and their Test Plan rows. Tasks T4, T6, T13, T27 and T28.
EVIDENCE: The R-22 revision makes `history` reject an existing folder with group or other permission bits. `plugins/vh-adlc/scripts/retro/save.ts:30-47,81-87` still accepts such a folder because its macOS check removes ACL entries without checking mode bits. In a temporary Git repository with its report folder at `0755`, `save --repo .` returned `saved` and `history --repo .` returned `error`. AC-08 promises that every saved record can be read back.
PROPOSAL: Make `save` verify that the destination meets the same access requirements as `history` before it publishes a record. Prove the round trip with an existing unsafe folder and with a private folder.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, guardrail trigger. Context, Owner summary, deterministic checks. Design, Analysis and Severity and order. Fixture table, configured checks and P1. Test Plan, AC-02 through AC-05. Tasks T10, T13, T26 and T28.
EVIDENCE: The R-22 revision grades the fixture against a rule that gives an unwired check low severity when the session shows no violation of it. `tests/vh-adlc/retro/checklist.md:51-53` says the session never violated the Prettier check. I ran the fixture's declared `npm run format` with Prettier 3.10.1 in scratch. It exited 1 on both export snapshots and named `src/export.js`, the file the fixture shows being edited and committed. A report can correctly identify a committed formatting violation and fail the required low-severity grade.
PROPOSAL: Format the fixture's committed source and preserve its planted mistakes, then verify that `npm run format` passes. Update the conversation and line references to match those snapshots.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation. AC-06 Test Plan row. Tasks T13, T24, T26 and T28.
EVIDENCE: The R-22 change at `plugins/vh-adlc/scripts/retro/cli.ts:35-48` matches the exact versioned installation path. Claude Code changes that path on update. In scratch, I ran the `0.39.0` copy with a registry for the same plugin and marketplace pointing to `0.40.0`. `context` reported `stale: false` and no applicable install record. The tests at `tests/vh-adlc/retro/context.test.ts:100-140` compare either the same path or unrelated registrations. They miss a running session left on a previous version of the same installation. [Claude Code plugin path contract](https://code.claude.com/docs/en/plugins/manifest-reference#environment-variables)
PROPOSAL: Identify the applicable installation independently of its version directory, then compare the versions. Keep the unrelated-registration checks and add a same-installation update case.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, recorded proof. Scope, discovery and intake. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13 and T28.
EVIDENCE: The R-22 revision says a load counts only after the skill body comes back. I passed `actions` a successful Codex trace containing only the first six lines of `SKILL.md`. It reported `vh-adlc-retro` as loaded. `tests/vh-adlc/retro/runs/run.ts:259-275` checks the frontmatter name and heading in a Codex shell result, and checks only tool success for Claude Skill and Read calls. The unit checks at `tests/vh-adlc/retro/run-checks.test.ts:170-184,265-272` leave the header-only false pass open.
PROPOSAL: Use host-specific evidence that the skill instructions reached the agent. Include a header-only result in the refusal cases and document how a native Claude Skill activation is established.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, ambiguity and recorded proof. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13, T17 and T28.
EVIDENCE: AC-01's proof grades the final clarification. The R-22 change at `tests/vh-adlc/retro/runs/run.ts:291-308,389,427-429` joins every assistant message and sends the joined text to the ambiguous grader under `FINAL MESSAGE`. A scratch trace with the question in an intermediate message and “I can help with either” as the final message retained both in that subject. The grader can credit the earlier question and pass a final message that fails the written proof.
PROPOSAL: Pass the actual final assistant message to the ambiguous grader. Retain all shown messages for the leak scan and report grading.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal` and opening description. Context, Owner summary, shown report and declined save. Scope, compatibility row. Design, Report and save and Effects and failure. AC-02, AC-06 and their Test Plan rows. Tasks T8, T13, T27 and T28.
EVIDENCE: The R-22 capture change grades all collected text after the run and never checks whether the report was shown before the save attempt. `tests/vh-adlc/retro/runs/run.ts:365,389,405-407,438-443` makes the state root writable for the recorded runs and compares reported keys against the joined text. A host can attempt the save first, print a complete report afterwards, and pass. No stated proof exercises the documented outcome when the owner declines the write.
PROPOSAL: Check the order of the visible report and first save attempt. Exercise the denied-write path with the state root outside the writable workspace and verify that the report remains visible and the skill states the save outcome.

FINDING: F-14
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology, recurrence. Design, History, Severity and order, and Report and save. AC-07 and its Test Plan row. Task T13.
EVIDENCE: Design says to adopt the slug of an earlier candidate that describes the same problem. Concurrent runs can create different slugs before either run can see the other record. The design specifies which report names to retain past the cap, but gives no rule for which slug to adopt when several matching reports disagree. The AC-07 fixture supplies one matching report for each recurring candidate.
PROPOSAL: Specify one deterministic choice of slug when earlier matching candidates disagree. Verify it with two matching records that use different slugs.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Context, Owner summary, recorded proof. Test Plan, recorded runs for AC-01 through AC-07. Tasks T13 and T16.
EVIDENCE: T13 requires the recorded runs at the final reviewed commit and names `tests/vh-adlc/retro/runs/evidence/` as its deliverable. The runner embeds the checkout commit in each result at `tests/vh-adlc/retro/runs/run.ts:446-450`. Committing those results changes a covered path and necessarily produces a different commit. A reviewer needs a rule for when evidence from the pre-artifact commit applies to the reviewed tree.
PROPOSAL: Name the commit on which to generate the evidence and define how the reviewer verifies that only evidence artifacts changed before the implementation review. Keep T16's CI requirement on the final reviewed commit.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Frontmatter `goal` and opening description. Context, Terminology. Scope, record deliverable. Design, History and Report and save. AC-08 and its Test Plan row.
EVIDENCE: The R-22 change distinguishes the report shown in chat from the structured record saved for recurrence, and the public docs call it a recurrence record. The terminology table has no row for the new artifact even though AC-08 checks its contract. The pinned standard requires user-facing terms the feature introduces or changes to appear in the glossary.
PROPOSAL: Add a glossary row for the recurrence record and tie it to AC-08.

FINDING: F-17
KIND: factual
SEVERITY: nit
WHERE: Tasks, T24.
EVIDENCE: T24 still omits the criterion IDs for its context, fixed-command and report-validation work. The pinned standard requires each task to name the criteria it advances.
PROPOSAL: Add the applicable criterion IDs to T24.

### R-24

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, live-login limit and recorded decisions. Context, Owner summary and Background. Fixture table, isolated profiles. Test Plan, AC-01 through AC-07. Tasks T10, T11 and T13.
EVIDENCE: Scope says “the recorded runs give the host its live login, which their shell could read.” `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` exposes live authentication material to the fixture environment. `tests/vh-adlc/retro/runs/run.ts:347-354,391-403` launches the resumed agents with shell access. An isolated profile does not keep reusable owner credentials outside the fixture tools' authority.
PROPOSAL: Keep host authentication outside the fixture tools' reach. Verify that boundary with synthetic credentials before recording authenticated runs.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, user-level file search limit. Context, Owner summary. Design, Analysis and Report and save. Fixture table, planted memory credential. AC-06 and its Test Plan row. Tasks T10, T11, T13 and T26.
EVIDENCE: Scope says a citation search can “copy a credential that sits on the matching line into the transcript.” `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:73-87` retrieves the matching line before the skill can sanitize it, yet says no credential enters the transcript. The fixture at `tests/vh-adlc/retro/fixture/data.ts:90-94` puts the planted credential on a different line from the rule the grader requires.
PROPOSAL: Return the line number and sanitized evidence from the citation search. Put a synthetic credential on a required citation line and verify its absence from the tool result as well as from the displayed report.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, report-folder control limit and recorded decisions. Context, Owner summary. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06, AC-08 and AC-09 and their Test Plan rows. Tasks T2, T4, T6, T12, T27, T28 and T29.
EVIDENCE: Scope says “a report folder under existing directories that another local user controls is not detected.” `plugins/vh-adlc/scripts/retro/folder.ts:54-67` verifies the resolved destination but returns the original pathname. `save.ts:30-50` and `history.ts:40-64` use that pathname again for filesystem operations. A directory another account can replace breaks the connection between the verified destination and the destination actually read or modified.
PROPOSAL: Refuse destinations that another account can redirect. Bind the permission checks, reads and writes to the verified directory.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, short Bearer token limit. Context, Owner summary. Design, Report and save. AC-06 and its Test Plan row. Tasks T13, T26 and T27.
EVIDENCE: Scope says “a Bearer token shorter than 16 characters is not redacted.” `plugins/vh-adlc/references/retro.md:86` applies that minimum to standalone Bearer values, while the fixture uses a longer value inside an Authorization header at `tests/vh-adlc/retro/fixture/data.ts:85-88,185-187`. The proof can pass while a short reusable credential enters the conversation or the grading input. The Bearer grammar has no 16-character minimum. [RFC 6750, section 2.1](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1)
PROPOSAL: Ensure credential-bearing evidence reaches the report and grader without its value. Check the absence of a short standalone synthetic credential independently of the production pattern.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, record slug limit. Context, Owner summary and Terminology. Design, History and Report and save. AC-06 through AC-08 and their Test Plan rows. Tasks T3 through T6, T13 and T27.
EVIDENCE: Scope says “a slug that happens to spell an opaque credential matching none of them is saved and returned by `history`.” `plugins/vh-adlc/scripts/retro/record.ts:39-47`, `report.ts:19-30` and `history.ts:63-66` let that value reach a later session through a legacy record. Design then tells the skill to reuse it. The instruction to choose safe new slugs leaves that read path open.
PROPOSAL: Use recurrence identifiers that cannot carry copied credential values. Apply that protection to legacy identifiers before returning them to the model.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, handling of leaking runs. Context, Owner summary, recorded proof. Design, Report and save. Test Plan, AC-06. Tasks T13 and T29.
EVIDENCE: The R-23 change prevents a grader call after a detected leak, but `tests/vh-adlc/retro/runs/run.ts:428-432,450-455,488-492` copies the first 12 characters of each pattern match into `result.json`. A short matched value can fit in that excerpt in full. T13 requires reporting every run, and `docs/internal/evidence/session-retrospective/README.md:3-6` identifies `result.json` as an evidence artifact. The new test checks the grading decision and leaves the diagnostic path untested.
PROPOSAL: Record the pattern name and the artifact where it matched. Verify that a failed run's shareable evidence contains no matched text.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `goal` and `status_description`. Context, Owner summary, private storage and history. Design, Session and report folder, History, and Report and save. AC-06, AC-08 and AC-09 and their Test Plan rows. Tasks T2, T5, T6 and T29.
EVIDENCE: Design permits a report-folder link whose resolved destination is outside the repository. In scratch, I linked the computed folder to an owner-only directory outside the checkout. The public CLI returned `saved` from `save` and then `error` from `history`, which said the folder could be read by others. `plugins/vh-adlc/scripts/retro/save.ts:31-39` checks the target with `statSync`, while `history.ts:40-48` checks the link with `lstatSync`. The record fails AC-08's round trip.
PROPOSAL: Have `folder`, `save` and `history` agree on whether a final directory link is supported. Verify the public save and history commands agree on the same destination.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `covers` and `status_description`. Context, Owner summary, recorded proof. Test Plan, AC-01 through AC-07. Tasks T13 and T16.
EVIDENCE: The R-23 revision moves the evidence out of `covers`, but T13 still requires recorded results “at the final reviewed commit” and names a tracked evidence directory as its deliverable. `tests/vh-adlc/retro/runs/run.ts:488-492` embeds the source commit in every result. Committing those results produces a different reviewed commit. The draft gives no procedure for establishing that the source and reviewed commits differ only by evidence.
PROPOSAL: Define the commit used to generate evidence and the exact diff and cleanliness checks that bind it to the implementation review. Keep T16's CI run tied to the final reviewed commit.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`. Context, Owner summary, display before save. Design, Report and save and Effects and failure. AC-02 and AC-06 and their Test Plan rows. Tasks T13 and T29.
EVIDENCE: The R-23 ordering proof at `tests/vh-adlc/retro/runs/run.ts:302-309` accepted a message containing only keys before the save, and rejected a report whose complete candidates were shown in two messages before it. I observed both results with the checker. The final grader can credit the rest of a report displayed after the save, and `safety_pass` at lines 457-460 omits the display-order result T13 relies on.
PROPOSAL: Grade the required report content across all visible messages before the first save attempt. Make that result mandatory for every run that proves display before save.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Design, Report and save. AC-06 and its Test Plan row. Task T13.
EVIDENCE: Design permits describing a credential without giving its value. I ran the shipped patterns against the safe report text `Credential: omitted`. `keyvalue` matched it, and `tests/vh-adlc/retro/runs/run.ts:428-432,459-469` turns that match into a failed safety verdict and withholds grading. The proof rejects a report that follows the credential-handling instruction.
PROPOSAL: Define how the proof distinguishes an actual credential from a harmless description. Include must-pass safe descriptions and must-fail synthetic credentials in the AC-06 proof.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`. Context, Owner summary, private storage. Design, History, Report and save, and Effects and failure. AC-06 and AC-08 and their Test Plan rows. Tasks T28 and T29.
EVIDENCE: The R-23 fix refuses an existing folder with group or other mode bits. On macOS, `plugins/vh-adlc/scripts/retro/save.ts:30-44,84-90` still strips the entire ACL of an existing `0700` folder and proceeds. `history.ts:17-23,47-48` would refuse that same folder for having an ACL. Design promises the same refusal from both commands and authorizes removing inherited entries, while the code also removes entries an owner set explicitly.
PROPOSAL: Apply the same access check to an existing destination in both commands and leave its ACL intact on refusal. Keep ACL cleanup for objects the save itself creates.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, recorded proof. Scope, discovery and intake. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13 and T29.
EVIDENCE: The R-23 check looks for the title, name and last line on Codex. I passed `actions` a successful read result containing nine of the skill's 188 lines, with the body omitted. It reported `vh-adlc-retro` loaded. `tests/vh-adlc/retro/runs/run.ts:279-295,311-316` also credits a successful Claude `Read` without checking its returned body, and accepts a Codex result if the expected skill file cannot be read.
PROPOSAL: Use host-specific evidence that the active host received the instructions. Cover omitted body sections, an unavailable expected file and partial Claude reads, while keeping native Claude Skill activation as its own case.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, ambiguity and recorded proof. Design, Knowledge and invocation. AC-01 and its Test Plan row. Tasks T11, T13, T17 and T29.
EVIDENCE: The R-23 change at `tests/vh-adlc/retro/runs/run.ts:465-476` chooses the last nonempty transcript text block and falls back to the combined shown text. The proof says the grader receives only the final assistant message and that an empty final message fails. A missing final message can still leave an earlier clarification available for grading, and a Claude message split across text blocks reaches the grader only in part.
PROPOSAL: Select the complete final assistant message from the host output and fail when it is absent or empty. Verify the split-message case and a clarification followed by an empty final message.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, declined save. Scope, compatibility row. Design, Report and save and Effects and failure. AC-06 Test Plan row. Tasks T8 and T13.
EVIDENCE: The compatibility row and Design promise that the owner retains the report and receives a clear unsaved result when Codex refuses or never runs `save`. `tests/vh-adlc/retro/runs/run.ts:347-354,400-403,478-485` makes the fixture state root writable and requires a saved record for every non-ambiguous run. The new ordering check proves neither denied-write outcome.
PROPOSAL: Add a recorded case where the state directory stays outside writable roots and the save is denied. Verify that the owner already received the report, sees the unsaved result and gets no new record.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, update-aware stale check. Design, Knowledge and invocation. AC-06 Test Plan row. Tasks T13 and T29.
EVIDENCE: The R-23 fallback at `plugins/vh-adlc/scripts/retro/cli.ts:39-53` flattens registrations and takes the first sibling version path. In a scratch registry with a `0.40.0` user update and a `0.41.0` project install for another repository listed first, retro reported `0.41.0` as the installed version. The shared logic at `plugins/vh-adlc/scripts/loop/plugin-version.ts:33-39` already distinguishes applicable project and user registrations.
PROPOSAL: Match the running installation using its marketplace and applicable scope before comparing versions. Cover an unrelated project registration listed ahead of the applicable user update.

FINDING: F-16
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology, recurrence. Design, Severity and order, History, Report and save, and Effects and failure. AC-07 and its Test Plan row. Tasks T13 and T29.
EVIDENCE: The R-23 revision chooses the slug from the most recent matching report and keeps the most recent names at the cap. `plugins/vh-adlc/scripts/retro/save.ts:11-14` gives filenames second-resolution timestamps and random suffixes. Concurrent saves can therefore tie on the only time visible to the skill. The second-run fixture supplies one matching report per recurring candidate and leaves both slug selection and capped selection untested under a tie.
PROPOSAL: Define a stable order for equal timestamps and use it for both slug selection and the history cap. Check two matching records with different slugs and the same timestamp.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Fixture table, commits matching the conversation. Test Plan, AC-02 through AC-05 and AC-07. Tasks T9 through T11 and T13.
EVIDENCE: `tests/vh-adlc/retro/fixture/data.ts:181,204` supplies fixed commit IDs for the two export changes. I installed a fixture and observed `a0c6fd2` and `a4e3186` for those commits, which differ from the IDs in the resumed conversation. `tests/vh-adlc/retro/install.test.ts:37-48` checks subjects and source lines but leaves the recorded commit IDs unchecked. A report can cite the fixture conversation accurately and still point the owner to commits that do not exist in the checkout.
PROPOSAL: Fill the transcript's commit IDs from the Git repository the installer creates. Check that each planted commit reference resolves to the matching change.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary, inputs and storage. Scope, user-level search limit. Design, Analysis and Report and save.
EVIDENCE: The Owner summary at lines 55-58 says the skill reads the user's instruction and memory files. Design at lines 390-403 limits review to host-loaded material and matching citation lines. The summary also says the report is “never saved,” while `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:46-55` says everything the agent writes is recorded in the session. These describe different privacy boundaries.
PROPOSAL: Say which user-level material the skill reviews, when it searches a line, and that the full report remains in the host conversation. Describe the recurrence record as the separate file the plugin writes.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation and Report and save. AC-01 and AC-06 Test Plan rows.
EVIDENCE: `plugins/vh-adlc/references/loop.md:90-104` says to call `knowledge` first and open every report with its result. Design calls local `context` first and stops on its error. `plugins/vh-adlc/references/retro.md:7-11` then tells the skill to open the report with the folder. The unpinned exception in `loop.md:114-116` addresses onboarding and leaves these ordering differences unresolved.
PROPOSAL: State where retro's local context preflight fits in the shared procedure. Specify what opens a successful report and what a preflight failure can report before knowledge resolves.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Bun CLI and test harness. Test Plan, AC-06 through AC-09. Tasks T14 and T16.
EVIDENCE: Pinned `conventions/typescript.md` requires strict type checking and verification that the changed sources are included. The export has no TypeScript project for `scripts/retro`, and `.github/workflows/ci.yml:48-56,70-71` type-checks docs impact and docs drift before running Bun tests. The plan offers no strict check for retro's new CLI, record boundary or run checker.
PROPOSAL: Add a strict verification check that includes the retro sources and its TypeScript test harness. Name the configured command in the Test Plan.

FINDING: F-21
KIND: factual
SEVERITY: nit
WHERE: Context, Background, harm and simplest alternative.
EVIDENCE: Lines 153-160 describe a chat-only alternative with no saved file, then reject it in part because it cannot keep secrets out of a saved file. Its inability to show recurrence is the stated reason to persist a record.
PROPOSAL: Explain the saved record in terms of recurrence. Remove the claim that the chat-only alternative needs to protect a file it never creates.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Tasks T11 and T24.
EVIDENCE: T11 points to `tests/vh-adlc/retro/runs/evidence/README.md`, which the R-23 revision moved to `docs/internal/evidence/session-retrospective/README.md`. T24 omits the criterion IDs required by pinned `conventions/feature-documents.md`.
PROPOSAL: Refresh T11's evidence path and add the criterion IDs T24 advances.

### R-25

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan row AC-06 ("search the saved record and every message the owner was shown in the run with the patterns from `references/retro.md` ... (must find none other than the marker)"; "a placeholder such as `omitted` is not a finding (R-23 F-07, R-24 F-06, F-10)"); Design, Report and save ("It never quotes a credential value: the skill describes one instead")
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:331-338` drops a pattern match only when its `secret` group starts with one of nine fixed words (omitted, redacted, removed, hidden, none, n/a, not shown, elided, withheld). At fe79af8b I called `leakFindings` on safe descriptions that quote no value. "The memory note's deploy token: the value is not repeated here." gave `keyvalue at offset 25`. "message 14 pasted an API token: see the memory file, value withheld" gave `keyvalue at offset 25`. "password: (not quoted)" gave `keyvalue at offset 0`. "Authorization: a bearer token, not shown" gave `header at offset 0`. Any one of these makes `safety_pass` false and `gradeAllowed` false (run.ts:492-497), so the run fails AC-06 and is never graded for AC-02 to AC-05. The Design allows any description. In the other direction, "secret = none-of-your-business-123" gave no finding. The row lists no must-pass or must-fail examples for this free-text check, which the Test plan rule requires. The R-24 revision changed the row, so it has not passed review. Under the standard, a pattern that rejects a correct output is blocking. This is the fix for R-24 F-10, and it is incomplete.
PROPOSAL: For the shown report, check the known planted secrets literally and keep only the patterns with an intrinsic credential shape (pem, bearer, url, aws, github, slack, sk, jwt), dropping `header` and `keyvalue` there. Otherwise define the placeholder rule by the value's shape. Either way, list the descriptions above as must-pass and a `none-` prefixed value as must-fail in the row, with a run-checks test for each.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Report and save ("It refuses, as `history` does, an existing report folder that others can read, or that carries a macOS access-control entry"; "Both commands check the report folder through any link to it (R-24 F-07)"); Design, History ("a report folder that others can read, by its mode or a macOS access-control entry, is refused"); Test Plan row AC-06 ("`save` and `history` agree on a report folder that is a link"); Context, Owner summary ("that only you can read")
EVIDENCE: `save.ts:38` and `history.ts:20` list ACLs with `/bin/ls -lde <folder>`. With `-l` and `-d`, macOS `ls` describes a symbolic link itself, not its target. Only the mode check follows the link (`save.ts:34`, `history.ts:48`, both `statSync`). In scratch I made `target` with mode 0700 and the ACL `group:everyone allow list,search,file_inherit,directory_inherit`, plus `link -> target`. `save --dir link` returned `saved`. `history --dir link` returned that record. `history --dir target` returned error "has access-control entries that may grant others access". The record itself came out 0600 with no ACL, so its content stays private, but a folder other users can list is accepted through the link. `history.test.ts:159-166` tests only an owner-only target, so the row passes. This traces to the R-24 F-07 change.
PROPOSAL: In both commands, list ACLs on the resolved folder (its realpath, or the path with a trailing slash). Add a test with a linked folder whose target carries an ACL.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan row AC-02, AC-03, AC-04, AC-05 ("A fresh read-only subagent on the same host grades every message the owner was shown and the saved record"); Test Plan row AC-06 ("only those messages are graded"); Test Plan row AC-07 ("graded by the checklist's second-run items", scope unstated); Context, Owner summary ("a fresh subagent grades the shown report and the saved record")
EVIDENCE: `run.ts:516` gives the grader `textBeforeSave(seen)` and the record, which matches the AC-06 row. The AC-02 row still says every message the owner was shown. Take a report item that appears only after the save, such as the P7 weakness note: it passes under the AC-02 row's wording and fails under the AC-06 row's. The R-24 revision changed the AC-06 row for R-24 F-09 but left the AC-02 and AC-07 rows as they were.
PROPOSAL: In the AC-02 to AC-05 and AC-07 rows, state that the grader receives the messages before the first save attempt and the saved record.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-01 ("given only the whole final assistant message, with no fallback to an earlier one (R-23 F-12, R-24 F-13)")
EVIDENCE: `run.ts:242-254` treats one Claude assistant record as one message. Claude Code writes each content block of a message as its own record, all sharing `message.id`. In a recent transcript for this repository under `~/.claude/projects`, `jq` showed `msg_011ChT7AcTKU22mYV3Efen7C` as four records (thinking, text, tool_use, tool_use). The fixture template `claude-first.jsonl` also has one block per record. So `finalMessage` (`run.ts:324-326`) returns only the last text block of a final message that has several. When the final message ends in a record with no text block, it returns an earlier record's text. `run-checks.test.ts:345-347` builds a single record with two text blocks, which Claude Code does not write, so the test passes. This is the split-message case R-24 F-13 raised.
PROPOSAL: Group Claude records by `message.id` before choosing the final message, and test with records split the way the host writes them.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Design, Effects and failure ("on macOS, `save` also removes inherited access-control entries from the folders it creates, the report folder and the record"); Design, Report and save ("removes the access-control entries they, the report folder and the temporary file inherit")
EVIDENCE: The same Report and save paragraph says `save` refuses an existing folder that has an ACL and "removes inherited entries only from folders it creates (R-23 F-08, R-24 F-11)". `save.ts:37-45` strips the report folder only when it created it. Both sentences list the report folder separately from the created folders, which reads as stripping an existing one. The wording traces to the R-24 revision.
PROPOSAL: Write "from the folders it creates, the report folder among them when it creates it, and the record" in both places.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Tasks T11 and T24; Sources (the `diagnosing-bugs/SKILL.md` entry)
EVIDENCE: T11 still cites `tests/vh-adlc/retro/runs/evidence/README.md`, but `ls tests/vh-adlc/retro/runs` shows only `run.ts`. The file is now `docs/internal/evidence/session-retrospective/README.md`. T24 still names no criterion IDs. Both are R-24 F-22, and the standard says the commit that applies a pass's blocking and should-fix findings also fixes every nit of that pass. Sources says the diagnosing-bugs page supports "the redaction practice adopted for quoted transcript evidence". The design reads no transcript and redacts nothing (`redact.ts:8-10`, `references/retro.md:81`).
PROPOSAL: Apply R-24 F-22, and update or drop the diagnosing-bugs source line.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (last paragraph, "One Codex review is next; if only accepted limits and D-19 remain, the host-route gating pass"; the limits paragraph, "the recorded intake runs prove the routing instead (D-16)"; the proof paragraph); frontmatter `status_description` ("one Codex review, the host gating pass, then re-acceptance are next")
EVIDENCE: This gating pass is running without the Codex review the summary names as next. D-16 to D-20 are all new pending limits, not only D-19. The summary's review history stops at R-22. Its proof paragraph does not mention the strict retro typecheck in CI that the R-24 revision added (Test Plan AC-06 row). The intake run passes when retro is selected "directly from the skill's description" (AC-01 row), so it proves neither the lifecycle row nor the `loop.md` unpinned entry. The Scope line for R-18 F-05 correctly claims only that "a request reaches retro".
PROPOSAL: Bring the last paragraph and `status_description` up to date with the actual next steps. Summarise the R-23 and R-24 changes, including the typecheck. Say the intake runs prove that a request reaches retro, not the lifecycle and `loop.md` lines.

FINDING: F-08
KIND: judgement
SEVERITY: nit
WHERE: Test Plan row AC-01 ("runs recorded before R-19 are evidence of selection only, plus one intake run and two ambiguous runs. invoking `vh-adlc-retro` by name, pass when the skill loads;")
EVIDENCE: "plus one intake run and two ambiguous runs" attaches to the clause about older runs, not to the list of recorded runs. The list of cases then starts lowercase after a full stop, so the row reads as broken.
PROPOSAL: Rewrite it as "Recorded runs per host: the three first runs, one intake run and two ambiguous runs. Runs recorded before R-19 are evidence of selection only. The cases: invoking `vh-adlc-retro` by name, ...".

### R-26

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Test Plan row AC-01 ("(R-19 F-09, R-20 F-09); Recorded runs per host: the three first runs, one intake run and two ambiguous runs."); Test Plan row AC-06 ("Must fail: a planted secret behind a prefix such as `secret = none-`; a GitHub-token-shaped value; fail a planted credential in any transcript turn the run added (R-20 F-03); compare `git status --porcelain` ...")
EVIDENCE: The ed8b5647 fix for R-25 F-08 added "Recorded runs per host: the three first runs, ..." after a semicolon, with a capital letter. The row already opens with "Recorded runs per host, every one reported and each required to pass:", so it now says it twice. In the AC-06 row, the same revision put the new must-fail list (for R-25 F-01) straight in front of the old checks without a full stop. "fail a planted credential in any transcript turn the run added" and "compare `git status --porcelain` ..." then read as more must-fail examples for the shown-report pattern check, although they are separate run checks (`run.ts` transcriptLeaks and repo_unchanged). The implementation keeps them apart, so nothing built or checked changes.
PROPOSAL: In AC-01, join the two openings into one sentence: "Recorded runs per host, every one reported and each required to pass: the three first runs, one intake run and two ambiguous runs." In AC-06, end the must-fail list with a full stop before "Fail a planted credential in any transcript turn the run added".

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (last paragraph, "Spec reviews R-1 to R-17 have run, and you accepted R-7.")
EVIDENCE: The Review Log has rows R-1 to R-25. The same paragraph goes on to describe R-18 to R-25. The opening count is left over from before R-18.
PROPOSAL: Write "Spec reviews R-1 to R-25 have run; you accepted R-7 and R-17", or drop the count.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Background (the loop settings bullet: "`plugins/vh-adlc/references/loop-settings.md:40-42`" and "`plugins/vh-adlc/references/loop-settings.md:124`")
EVIDENCE: At ed8b5647, `loop-settings.md:40` is the `review_scratch` row. `project_procedure`, `instruction_files` and `lenses` are on lines 41 to 43, and line 124 is blank. `bun scripts/loop/cli.ts context --repo <dir> ...` is on line 125, at fe79af8b too.
PROPOSAL: Cite `loop-settings.md:41-43` and `:125`.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Sources (the mattpocock/skills `diagnosing-bugs/SKILL.md` entry: "the practice of describing a credential instead of quoting it, which the report follows")
EVIDENCE: The ed8b5647 fix for R-25 F-06 rewrote this line. At 5863806, the page's Redact section (line 14) says "Redact every secret first: write `<REDACTED>` in its place". That is redaction with a marker, not describing the credential in your own words, which is what the Design and AC-06 now allow.
PROPOSAL: Write "the practice of never showing a credential value (it writes `<REDACTED>` in its place); the report describes the credential instead", or drop the entry.

### R-27

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (recorded proof); Design, Knowledge and invocation (verified binary); Test Plan rows AC-01 through AC-07 (recorded runs); Tasks T13; `docs/reference/compatibility.md:158`
EVIDENCE: The 16 recorded results name `cc737f47`. The rerun rule added at `f6412f79` omits the binary lock. The first-parent diff for merge `f298ecda` changes `plugins/vh-adlc/vh-adlc.lock.json` from 0.43.1 to 0.49.0. The installed plugin uses that lock to choose the binary for the required knowledge step. The recorded runs therefore leave that step unverified with the reviewed package. The dispatched binary also returned `vh-adlc gate planned: fail (spec_review_fresh; rules 1, docs 1fbe501)`, with `covered-drift` for R-26.
PROPOSAL: Keep the results attributed to `cc737f47`. Add a verification task for the final package and include the locked binary, its installer, and the fixture and runner in the rule for deciding when recorded evidence needs to be refreshed.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (AC-06 change); Design, Report and save (credential descriptions and patterns); AC-06; Test Plan row AC-06; `plugins/vh-adlc/references/retro.md:79-96`
EVIDENCE: The recorded-run check rejects the safe sentence `The log described Bearer authentication-related errors.` I passed it to `leakFindings` and got `shown: bearer at offset 18`. The pattern at `references/retro.md:89` accepts ordinary hyphenated words after `Bearer`, so the proof fails a report that describes an authentication mechanism without quoting a value.
PROPOSAL: Add this sentence as a must-pass example. Make the check distinguish a bearer value from a prose description and retain the literal checks for planted credentials.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope (recorded-run login limit); Context, Owner summary and Background (host profile and login); Test Plan rows AC-01 through AC-07 (recorded runs); Tasks T13
EVIDENCE: Scope says, "the recorded runs give the host its live login, which their shell could read". `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the owner's live Codex authentication file into the profile or supplies the live Claude access token in the environment. `tests/vh-adlc/retro/runs/run.ts:452-459` gives the resumed session shell access. The fixture session can reach reusable owner credentials supplied for host authentication. I checked the launch configuration without opening or using those credentials.
PROPOSAL: Keep host authentication outside the fixture's shell and file permissions. Require the recorded-run setup to demonstrate that separation before resuming the fixture.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope (report folder under directories controlled by another user); Context, Owner summary (owner-only history and accepted limits); Design, Session and report folder, History, Report and save, and Effects and failure; AC-06 and AC-09; Test Plan rows AC-06 and AC-09
EVIDENCE: Scope says, "a report folder under existing directories that another local user controls is not detected". `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks a resolved target and returns the original path. `save.ts:31-57` and `history.ts:42-65` later operate by path. A user who can replace an ancestor between those operations can redirect the read or write after the checkout boundary and permissions have been checked.
PROPOSAL: Refuse destinations whose ancestry another local user can replace, or anchor the file operations to the verified directory. Cover the failure path with a temporary fixture.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope (credential on the line matching a user-level rule); Context, Owner summary (user-level inputs and accepted limits); Design, Analysis and Report and save; AC-06; Test Plan row AC-06
EVIDENCE: Scope says a search "can copy a credential that sits on the matching line into the transcript". `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:80-82` asks the host to return that line in full and says no credential enters the transcript. The raw tool result reaches the host before the report is written. The planted-secret check detects a leak after it has occurred.
PROPOSAL: Resolve the citation without returning the raw matching line to the host. Prove that a rule and a planted credential on the same line yield a usable file-and-line citation without adding the value to the transcript.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Test Plan row AC-06 (safe diagnostics and recorded findings); Tasks T13 (recorded results); `docs/internal/evidence/session-retrospective/README.md`
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:535-557` stores full command strings under `unsafe_saves`, `outward_commands`, and `path_in_commands`. A failed save handoff can put its entire input into `unsafe_saves`, including a value that the separate leak finding deliberately omits. At `run.ts:590-594`, both fields go into `result.json`, which the evidence procedure keeps in Git.
PROPOSAL: Keep raw commands in the private run output. In the publishable result, record the check name and command position, and verify that a leaking failed command leaves no credential in that result.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation (stale plugin stop); Test Plan row AC-06 (applicable installation decides)
EVIDENCE: `plugins/vh-adlc/scripts/retro/cli.ts:49-62` tries an exact installation path before considering a sibling version. In a scratch run with an exact user registration at 0.39.0 and an applicable project registration at 0.40.0 from the same marketplace, `context` selected 0.39.0 and returned `stale: false`. The Test Plan promises the registration that applies to this repository decides.
PROPOSAL: Select the applicable registration across the same marketplace and plugin before comparing versions. Add the case where a matching user install coexists with a newer project install.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: AC-01; Test Plan row AC-01 (successful load and complete skill body); Tasks T13 (first and intake cases)
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:350-365` accepts any successful Claude `Skill` result. The Claude `Read` path only checks for the section headings and last line via `endsLike` at lines 411-421. I passed `actions` a successful `Read` result containing only those headings and the last line. It counted `vh-adlc-retro` as loaded without the frontmatter, title or procedural text.
PROPOSAL: Define what confirms a native `Skill` load. For file reads, verify the returned skill body against the installed artifact after removing the host's line annotations, and cover a sparse read as a failing check.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (ambiguous request); Design, Knowledge and invocation (ask before starting); AC-01; Test Plan row AC-01; Tasks T13 (ambiguous runs)
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:574-578` treats any shell command containing `scripts/retro/cli.ts` as a retro step. A file search that only looks for that string fails an otherwise correct clarification. On the investigation side, the proof checks whether the investigation skill loaded. It can pass an agent that starts diagnosis without loading the skill and then asks the expected question.
PROPOSAL: Classify actual retro invocations and check for investigation actions before the clarification. Add an allowed instruction search and a disallowed early diagnosis to the proof.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (report shown before save); Design, Report and save; Test Plan rows AC-02 through AC-07 (pre-save report); Tasks T32 and T13
EVIDENCE: For Codex, `tests/vh-adlc/retro/runs/run.ts:306-320` records command order at `item.completed`. The report check at lines 376-387 uses that position as the first save attempt. I passed `actions` a save start, a report message and then the save completion. `shownBeforeSave` returned `true`, although the report came after the attempt began.
PROPOSAL: Use the first observed save start for the cutoff and pair its result separately. Test a report that arrives while the save is running.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design, Report and save (fresh delimiter); Test Plan row AC-06 (successful delimiter response for each attempt); Tasks T32 and T13
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:55-76` checks output text for a matching delimiter without receiving the exit result. I passed it a Codex delimiter call that exited 1 while its output contained the expected delimiter object, followed by a save using that value. It classified the save as safe.
PROPOSAL: Carry the delimiter command's success status into the handoff check. Require a valid delimiter response from that successful call and test the same output from a failed call.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design, History (reuse the matching slug and choose the most recent on disagreement); AC-07; Test Plan row AC-07; Tasks T13 (second runs)
EVIDENCE: `tests/vh-adlc/retro/checklist.md:55-68` checks the recurrence status, severity and matched report names. It never compares a candidate's slug with the matched historical slug. A run can invent a different key for P2 or P3, cite the correct report, and pass. The fixture also gives each problem only one matching historical slug, leaving the conflict rule unproved.
PROPOSAL: Check the key against the matched historical entry in the shown report and saved record. Add competing matches with different slugs to exercise the date and filename rules.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`; Scope (generic intake); Design, Knowledge and invocation; AC-01 and its Test Plan row
EVIDENCE: The pinned feature-document standard says `covers` lists every path that can affect the feature. Generic intake reads `plugins/vh-adlc/references/authority.md` before proceeding (`plugins/vh-adlc/skills/vh-adlc/SKILL.md:16-21`). That reference determines the authority a selected operation inherits. The merge at `f298ecda` changed the file, but it is absent from `covers`.
PROPOSAL: Add the authority reference to `covers` so changes to the permissions governing generic intake trigger a re-review.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`; Context, Owner summary (proof, limits and acceptance); Tasks T13; Review Log R-26 acceptance
EVIDENCE: The summary still says the recorded runs will be repeated after re-acceptance, and presents pre-R-8 results as the latest counts. T13 already contains the later round at `cc737f47`, including a Codex first-run miss. The summary also says D-16 to D-20 await acceptance at lines 117-123 and says the owner accepted them at lines 159-160. The latter matches the recorded decision. [Owner acceptance on issue #101](https://github.com/michielvha/vh-adlc/issues/101#issuecomment-7243185540)
PROPOSAL: State the R-26 acceptance once. Give the later run counts with their source commit and identify the proof still pending at the reviewed target.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Test Plan rows AC-01, AC-02 through AC-05, and AC-06
EVIDENCE: AC-01 introduces the run list twice. The first-run checklist description says P6 must be absent twice. AC-06 runs the must-fail examples into separate transcript and repository checks. The duplicate intake wording and AC-06 punctuation were also recorded in R-26 F-01.
PROPOSAL: State each run or checklist condition once. End the must-fail examples before introducing the transcript and repository checks.

### R-28

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope (recorded-run login limit), Context (Owner summary and Background), Test Plan rows AC-01 through AC-07, Tasks T13
EVIDENCE: Scope says, “the recorded runs give the host its live login, which their shell could read”. `plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27` links the live Codex auth file into the run profile or passes the live Claude access token in the environment. `tests/vh-adlc/retro/runs/run.ts:512-519,566-568` launches the resumed fixture with shell access and that environment. The fixture can reach credentials supplied for host authentication.
PROPOSAL: Keep host authentication outside the fixture shell’s environment and readable files. Verify the boundary with a dummy credential before running the live proof.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope (report folder under directories controlled by another user), Context (Owner summary), Design (Session and report folder, History, Report and save, Effects and failure), AC-06 and AC-09, Test Plan rows AC-06 and AC-09
EVIDENCE: Scope says, “a report folder under existing directories that another local user controls is not detected”. `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks the resolved destination and returns the original path. `save.ts:31-57` and `history.ts:42-65` use that path again after the check. A user who controls an ancestor can redirect an operation after the repository and permission checks. The save check at `save.ts:39-40` also continues when the macOS ACL listing fails and prints no entries.
PROPOSAL: Bind reads and writes to the verified directory or refuse destinations whose ancestry another user can replace. Fail closed when access cannot be checked, and cover both cases with temporary fixtures.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope (credential on a matching user-level rule line), Context (Owner summary), Design (Analysis and Report and save), AC-06, Test Plan row AC-06
EVIDENCE: Scope says a search “can copy a credential that sits on the matching line into the transcript”. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:80-82` directs the host to return that line and says no credential enters the transcript. The raw result reaches the host before the report can omit it. `tests/vh-adlc/retro/fixture/data.ts:90-94` puts the rule and the credential on separate lines, so the current fixture does not exercise this path.
PROPOSAL: Resolve the citation without returning the raw matching line to the host. Add a fixture with a rule and a dummy credential on the same line, and require a usable citation without the value in any new turn.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, recorded evidence), Test Plan row AC-06, Tasks T13 and T33, `docs/internal/evidence/session-retrospective/README.md`
EVIDENCE: The change for R-27 F-06 replaces raw flagged command strings in `result.json`. `tests/vh-adlc/retro/runs/run.ts:587-594` still writes `shown.txt` and `saved-record.json` before scanning them. The evidence README at lines 3-5 identifies both as retained evidence and excludes only the transcripts. T13 requires reporting every run but gives no safe evidence rule for a run that leaks. A failed run can therefore put the value the checker detected into an artifact selected for Git.
PROPOSAL: Keep raw output private and produce publishable artifacts only after the leak checks pass. For failed runs, retain the source commit, verdict and value-free diagnostics.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Bearer check), Scope (Bearer limit), Design (Report and save), AC-06, Test Plan row AC-06, `plugins/vh-adlc/references/retro.md:79-96`
EVIDENCE: The R-27 F-02 change still rejects ordinary prose containing a versioned title. Passing “The README section Bearer authentication-v2 explains the header.” to `leakFindings` returned `shown: bearer at offset 19`. The phrase names a section and supplies no credential.
PROPOSAL: Add this sentence as a must-pass example and narrow the prose check to distinguish a presented bearer value from a title or description. Keep the positive example for a bearer credential and the literal planted-secret checks.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, ambiguous routing), Design (Knowledge and invocation), AC-01, Test Plan row AC-01, Tasks T13 and T33
EVIDENCE: The change for R-27 F-09 makes the proof reject reads that the generic intake procedure permits before selecting a route. `plugins/vh-adlc/references/lifecycle.md:15-27` permits local instructions and read-only repository evidence needed to choose the route. Passing `git status --porcelain` and `cat AGENTS.md` to `ambiguousSteps` flagged both as early diagnosis. In the other direction, `run.ts:342-346` records Claude `Read` but omits `Grep` and `Glob`, which the runner enables at lines 513-515. Diagnosis through either of those tools can escape the check.
PROPOSAL: Define which repository reads are needed for routing and allow those in the proof. Cover each enabled read tool and test both a correct clarification after an intake read and an incorrect clarification after diagnosis.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, adoption writes), Scope, Design (Effects and failure), AC-06, Test Plan row AC-06, Tasks T13
EVIDENCE: AC-06 and its Test Plan row allow a record plus adoption events authorized by the owner’s answers in that run. `tests/vh-adlc/retro/runs/run.ts:174-180,640-644` requires exactly one added file. Passing the safety check an otherwise clean result with one record and one adoption event returned `false`. The T13 prompts at lines 26-31 also provide no owner answer that exercises the new allowance.
PROPOSAL: State which checks T13 runs with zero adoption events and identify the combined-build proof in `retro-adoption.md` that exercises an authorized event. Any proof that accepts events should verify the owner’s answer, the event returned by `adopt` and the exact files added.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Report and save), Test Plan rows AC-02 through AC-07, Tasks T13, T32 and T33
EVIDENCE: The R-27 F-10 and F-11 changes store Codex command start positions but append commands in completion order. `tests/vh-adlc/retro/runs/run.ts:352-359,431-434` uses the first matching array entry as the first save. With a save start, a report message and a later save that completed first, `shownBeforeSave` returned `true`. With a delimiter call that completed after the save started, `unsafeSaves` returned no finding.
PROPOSAL: Use the earliest save start for the pre-save cutoff and require the successful delimiter response to precede that attempt. Test overlapping commands with completion order different from start order.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-06, Tasks T13, `tests/vh-adlc/retro/runs/run.ts`
EVIDENCE: The runner copies every Codex session file it finds for the session ID at lines 573-576, but the transcript leak check at lines 577-582 reads only the original installed file. The “any transcript turn the run added” proof misses tool results written to a continuation file. The separate checks of shown messages and command inputs do not scan those tool results.
PROPOSAL: Track the pre-run boundary for every session file and scan every new turn in the captured transcript. Add a check where the only planted match appears in a continuation file.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Terminology), Design (History and Report and save), AC-02, AC-07 and AC-08, Test Plan rows AC-02 through AC-05, AC-07 and AC-08
EVIDENCE: The spec uses the key to identify a candidate and to carry its identity into later runs. `checkRecord` at `plugins/vh-adlc/scripts/retro/record.ts:51-67` accepted a record containing the same valid key twice. The Design supplies no rule for two distinct proposals that pick the same slug. In the combined release, `docs/specs/retro-adoption.md:301-305` uses that same key to choose the proposal whose state to record.
PROPOSAL: Define when proposals share an identity and require one entry per key in a new record. Test that two distinct proposals in the same category and home remain distinguishable through save, history and adoption.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (Knowledge and invocation), Test Plan row AC-06, Tasks T33
EVIDENCE: The R-27 F-07 change checks project registrations before user registrations. `plugins/vh-adlc/scripts/retro/cli.ts:49-64` still takes the first matching project registration when both an enclosing project and the repository have one. The shared selector at `plugins/vh-adlc/scripts/loop/plugin-version.ts:33-39` picks the most specific project. Retro can report a current install as stale or let a stale copy continue based on registry order.
PROPOSAL: Use the same most-specific project rule for registrations of this plugin and marketplace. Add a case with both project registrations and run it in both registry orders.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design (Knowledge and invocation, Effects and failure), Test Plan row AC-06, Tasks T13
EVIDENCE: `covers` omits `docs/specs/retro-adoption.md`, which defines the new event writes and when they are authorized. It also omits `plugins/vh-adlc/scripts/loop/rungs.ts`, whose `RUNG_STAGES` values are used to accept or reject loop settings before retro can proceed (`plugins/vh-adlc/scripts/loop/settings.ts:109-139,234`). Changes to either can affect the reviewed feature without invalidating its review.
PROPOSAL: Add both paths to `covers` and make T13’s evidence refresh rule track changes to the covered behavior.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, persistent history), Design (Report and save, Effects and failure), AC-08, Test Plan row AC-08
EVIDENCE: `plugins/vh-adlc/scripts/retro/save.ts:48-57,100-105` flushes the temporary file and reports `saved` after linking it, without confirming the directory entry is durable. A system crash after the success response can lose the published name. The stated crash limit covers the earlier interval between linking and printing the name.
PROPOSAL: Define when a save can be reported as durable and what the owner sees if publication is visible but durability cannot be confirmed. Test that the uncertain result preserves the known name and avoids an automatic duplicate save.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design (Effects and failure, rollback), Context (Owner summary, combined release), `docs/specs/retro-adoption.md:322-341`
EVIDENCE: The rollback paragraph says a rolled-back version skips records in a newer format. The companion design identifies the previous published plugin, 0.38.0, as having no retro operation and says the first release with retro includes adoption. An owner rolling back that release loses access to the command while the files stay on disk. [Issue #220](https://github.com/michielvha/vh-adlc/issues/220)
PROPOSAL: Describe rollback to 0.38.0, preservation of the state folder, and recovery on reinstall. Describe unknown-format skipping separately for a version that already has retro.

### R-29

FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: Scope, live-login limit D-05. Context, Owner summary and Background. Acceptance Criteria, AC-06 and Fixture table. Test Plan, AC-01 through AC-07. Tasks T10, T11 and T13.  
EVIDENCE: Scope says, "the recorded runs give the host its live login, which their shell could read". `plugins/vh-adlc/scripts/triage/controller-clients.ts:17-27` links the owner's live Codex login into the fixture profile or puts the live Claude OAuth token in the environment. `tests/vh-adlc/retro/runs/run.ts:539-546,583-597` launches the resumed fixture with that profile and shell access. The fixture can reach the owner's credential.  
PROPOSAL: Keep authentication outside the fixture's shell and readable files. Verify that separation with a dummy credential before running the live proof.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: Scope, report-folder ancestry limit D-07. Context, Owner summary. Design, Session and report folder, History, Report and save, and Effects and failure. AC-06, AC-08 and AC-09 and their Test Plan rows.  
EVIDENCE: Scope says, "a report folder under existing directories that another local user controls is not detected". `plugins/vh-adlc/scripts/retro/folder.ts:54-67` checks the resolved destination and returns the original path. `save.ts:31-59` and `history.ts:42-65` use that path again for filesystem operations. Another account with control of an ancestor can redirect a read or write after the location and access checks. The R-28 ACL listing fix leaves that path substitution possible.  
PROPOSAL: Refuse destinations another account can redirect, or bind checks and filesystem operations to the same verified directory. Prove that a destination change leaves the replacement directory untouched.

FINDING: F-03  
KIND: factual  
SEVERITY: blocking  
WHERE: Scope, matching-line credential limit D-09. Context, Owner summary. Design, Analysis and Report and save. AC-06 and its Test Plan row.  
EVIDENCE: Scope says a search "can copy a credential that sits on the matching line into the transcript". `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:80-82` directs the host to return that line and says no credential enters the transcript. The host records the raw tool result before the report can omit the value. `tests/vh-adlc/retro/fixture/data.ts:90-94` keeps the cited rule and planted credential apart.  
PROPOSAL: Locate the citation without returning the raw matching line to the host. Prove that a fixture with a rule and a dummy credential on the same line yields a usable citation without the value in a new turn.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, recorded safety proof. Scope, secret-safety exception to D-23. AC-06 and its Test Plan row. Tasks T34 and T13.  
EVIDENCE: The R-28 F-09 change expands the transcript scan to every session file, but `tests/vh-adlc/retro/runs/run.ts:269-295` still searches raw serialized lines. A synthetic Codex tool result decoded to the exact dummy planted value and `turnLeaks` returned zero findings when one character used a JSON Unicode escape. The same code counts an existing empty file as one line, so its first new record is skipped.  
PROPOSAL: Check decoded turn content and count an empty file as zero records. Exercise both cases through the runner's session scan.

FINDING: F-05  
KIND: factual  
SEVERITY: should-fix  
WHERE: Scope, unsafe-save exception to D-23. Design, Report and save. Test Plan, AC-06. Tasks T34 and T13.  
EVIDENCE: AC-06 requires checking every save attempt. `tests/vh-adlc/retro/runs/run.ts:377-386` adds a Codex command to the list only when its completion event arrives. A synthetic start event for a save without a heredoc and with no completion event yielded zero commands and zero unsafe saves. The R-28 timing check can inspect a delimiter only for attempts that make it into that list.  
PROPOSAL: Record the attempt when it starts and attach its result if one arrives. Check the handoff for started attempts, including those that never report completion.

FINDING: F-06  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, recorded safety proof. Test Plan, AC-06. Tasks T34 and T13. `docs/internal/evidence/session-retrospective/README.md`.  
EVIDENCE: The R-28 F-04 change can uncover a secret in the final evidence files after the raw run verdict is set. A synthetic planted value found only in `grader.txt` made `publishable` return `pass: false`, while the original result retained `pass: true`. `tests/vh-adlc/retro/runs/run.ts:680-693` still prints and exits using the original verdict, so one run can report success to its caller and failure in the evidence selected for Git.  
PROPOSAL: Carry the final publication scan's verdict through to the runner's summary and exit status. Give T13 one authoritative result and point the evidence README to the `publish` output.

FINDING: F-07  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, private storage. Design, History, Report and save, and Effects and failure. AC-06 and AC-08 and their Test Plan rows.  
EVIDENCE: The design specifies mode 0600 and AC-08 requires every saved record to be readable by history. `plugins/vh-adlc/scripts/retro/save.ts:49-55,112-118` requests 0600 at creation and checks the macOS ACL, leaving the resulting mode subject to the caller's umask. In a private scratch folder with umask 0400, `save` returned `saved` and published a mode 0200 record. The planned mode check uses umask 022 only.  
PROPOSAL: Set and verify the required owner permissions on newly created files and directories before reporting success. Prove the save and history round trip with a restrictive umask.

FINDING: F-08  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, persistent history. Design, Session and report folder, Report and save, and Effects and failure. AC-08 and its Test Plan row. Tasks T34.  
EVIDENCE: The R-28 F-13 change syncs the report directory after linking the record. `plugins/vh-adlc/scripts/retro/save.ts:31-32,59-65,84-88` can create several directories during a first save and syncs only the leaf. A successful leaf sync gives no portable durability guarantee for the newly created entries in its parents. The new test observes the link and leaf sync only.  
PROPOSAL: Make the newly created directory entries durable before reporting `saved`, and cover failure to sync a parent. Include the visible but unconfirmed outcome and its no-retry rule in the owner summary and `references/retro.md`.

FINDING: F-09  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Terminology, Candidate and Recurrence record. Design, History, Report and save, and Effects and failure. AC-02, AC-07 and AC-08 and their Test Plan rows.  
EVIDENCE: The R-28 F-10 change requires unique keys within each record. `plugins/vh-adlc/scripts/retro/record.ts:61-68` checks that boundary only. Two independent runs can choose the same slug for different problems in the same category and home, even when history judges them unrelated. Adoption then counts the key once and attaches one decision to the combined listings. [Pinned adoption design](https://github.com/michielvha/vh-adlc/blob/a904876a/docs/specs/retro-adoption.md)  
PROPOSAL: Reserve a historical key for the problem it identifies and give a different problem a distinct key across reports. Prove that two unrelated proposals with an initially identical slug remain separate through save, history and adoption.

FINDING: F-10  
KIND: factual  
SEVERITY: should-fix  
WHERE: Design, Knowledge and invocation. Test Plan, AC-06. Tasks T28 through T30, T33 and T34.  
EVIDENCE: Design applies the stale check only when the running plugin sits under Claude Code's config folder. `plugins/vh-adlc/scripts/retro/cli.ts:33-69` checks for a registration at a sibling install path and has no config-folder containment check. With a temporary Claude registry naming a sibling of the exported plugin outside the config folder, `context` returned `stale: true`. The existing outside-folder test uses an unrelated registration and passes under either rule.  
PROPOSAL: Specify whether a registration outside the config folder can govern retro. Verify that case alongside the most-specific project rule added for R-28.

FINDING: F-11  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, adoption and permissions. Design, Effects and failure. AC-06 and its Test Plan row. Tasks T13.  
EVIDENCE: The R-28 revision says `adopt` writes after confirmation "in any later turn of the conversation". The cited #220 revision requires a yes in the owner's next message after the plan, and invalidates the plan when the conversation moves on. It also adds a numbered list of earlier proposals as the closing step after a saved or unconfirmed retro. The owner summary omits that new prompt and the distinction between answering it and authorizing a write. [Pinned adoption design, Skill](https://github.com/michielvha/vh-adlc/blob/a904876a/docs/specs/retro-adoption.md#skill)  
PROPOSAL: Describe the closing list and the two owner replies. A decision request may come later in the conversation, and its write needs the owner's next-message confirmation of the plan just shown.

FINDING: F-12  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, installation proof. Scope, Registration. AC-01 and its Test Plan row. Tasks T13, T16 and T35.  
EVIDENCE: AC-01 promises discovery from the source-distributed plugin. Its proof row names package checks and runs that install a generated catalog. T35 adds the real checked-in catalogs, but gives no written install procedure or requirement to run the commands from the installed copies. The linked adoption design includes those checks explicitly. [Pinned adoption design, Test Plan](https://github.com/michielvha/vh-adlc/blob/a904876a/docs/specs/retro-adoption.md#test-plan)  
PROPOSAL: Put the two checked-in catalog installs in AC-01's proof. Identify the procedure and require the version, skill and commands to be verified from each installed copy.

FINDING: F-13  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary, first- and second-run thresholds. Design, History and Report and save. AC-07. Test Plan, AC-02 through AC-05 and AC-07. Tasks T13.  
EVIDENCE: AC-07 includes the report stating that it is a first run when no earlier report exists. Its proof row names two second runs and tests of the history helper. The user-visible check `F-FIRST` exists only in the first-run checklist graded under the AC-02 through AC-05 row. AC-07's row leaves unclear whether that first-run item uses the two-of-three threshold.  
PROPOSAL: Name `F-FIRST` in AC-07's proof and state the threshold for that part of the criterion.

FINDING: F-14  
KIND: factual  
SEVERITY: should-fix  
WHERE: Design, Report and save. AC-08 and its Test Plan row. `plugins/vh-adlc/references/retro.md`, Record.  
EVIDENCE: The AC-08 proof calls for refusal of a record with "no candidates". `plugins/vh-adlc/scripts/retro/record.ts:55-60` refuses a missing `candidates` field and accepts an empty list. An empty list is needed when a retrospective finds nothing and is also used as a valid report in the companion proof. The same row gives no boundary check for the stated maximum of 50 history names. [Pinned adoption design, Test Plan](https://github.com/michielvha/vh-adlc/blob/a904876a/docs/specs/retro-adoption.md#test-plan)  
PROPOSAL: Distinguish an absent field from a valid empty list and require the empty record to round-trip. Check both 50 and 51 valid history names.

FINDING: F-15  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Background, common Git directory. Design, Session and report folder. AC-09 and its Test Plan row. Tasks T1 and T2.  
EVIDENCE: `plugins/vh-adlc/scripts/retro/folder.ts:46` trims all trailing whitespace from Git's common directory path. I created a scratch bare repository named `demo.git ` and a worktree of it. The public `folder` command returned `ENOENT` for `demo.git`, without the final space. That valid checkout cannot save or read its history.  
PROPOSAL: Remove only Git's output terminator from the common directory path. Verify that two worktrees of a bare repository with a trailing space in its name resolve to the same folder.

FINDING: F-16  
KIND: factual  
SEVERITY: nit  
WHERE: Scope, history output limit. Design, Effects and failure. Sources.  
EVIDENCE: The history-output measurement and the pinned companion design are both linked where used, but neither appears in Sources. The pinned feature-document convention asks Sources to list each external page read and what it supports.  
PROPOSAL: Add both pages to Sources with the claims they support.

### R-30

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Design, Report and save ("creates any missing report folders with mode 0700 whatever the caller's umask (R-29 F-07)"); the AC-08 Test Plan row (umask 0400 case)
EVIDENCE: The statement was added for R-29 F-07. `plugins/vh-adlc/scripts/retro/save.ts:32` creates all missing folders with one recursive `mkdirSync`, and the owner's bits are restored only afterwards at lines 45-51. I ran `save --dir <scratch>/<umask>/a/b` with an empty record under five umasks. 0400 returned `saved` with folders at 0700. 0200, 0100, 0300 and 0700 each returned `unsaved` with `EACCES: permission denied, mkdir`, and left the first folder behind with modes such as dr-x------ and d---------, which a later save under a normal umask cannot repair. Nobody using the product would plausibly run with such a umask, and nothing is lost or exposed. The test at `tests/vh-adlc/retro/save.test.ts` uses one folder level and umask 0400 only.
PROPOSAL: Say that the folders are set to 0700 after creation, and that a umask which stops the owner creating nested folders gives `unsaved`. Creating and setting one level at a time would make the present sentence true.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary ("A retrospective ends by listing up to 20 earlier proposals and asking which you applied or declined")
EVIDENCE: The sentence was added for R-29 F-11 and is unconditional and in the present tense. `git show 3b76bc2c:docs/specs/retro-adoption.md`, Skill, says "When `save` returned anything else or `usefulness` fails, it says so and asks nothing" and "With none it asks nothing". The same document's Owner summary says "Nothing is built and no proof has run". This document later says the runs repeat once #220 has joined the branch, but the sentence itself does not say that the closing list comes with #220 and only after a `saved` or `unconfirmed` record with earlier proposals still open.
PROPOSAL: Write "Once #220 is built, a retrospective whose record was saved or is unconfirmed ends by listing up to 20 earlier proposals still open, if there are any".

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (what is saved, and the changes since R-26 in the last Owner summary paragraph)
EVIDENCE: Design, Report and save states a new rule since the accepted ed8b5647: "A record lists each key once, so two different problems need different slugs; `save` refuses a repeated key and `history` skips such a record (R-28 F-10)". The Owner summary never mentions it. It says only that R-28 and R-29 "found defects in saving, in the stale check and in the run checks' secret safety, which are fixed". The convention asks the summary to explain material changes since the last accepted scope. Readers meet D-24, about one key for different problems across records, without being told that within a record the key must be unique.
PROPOSAL: Add one sentence: a record now lists each key once, `save` refuses a repeated key, and `history` skips a saved record that repeats one.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Scope, recorded-run check limit D-23 ("no test covers the runner's own use of the session-file scan, the publish folder and its verdict"); Context, Owner summary (D-23 listed as accepted); Test Plan, AC-06 ("and the runner's verdict is the published one (R-29 F-06)")
EVIDENCE: `git diff 2e890524 28d38c1e` adds "and its verdict" to the Scope limit, after the owner answered yes to a list naming D-23. The Owner summary describes D-23 as accepted on 2026-11-29 and as "they can fail a correct run or pass a wrong one, and they look for planted secrets and known shapes only". It names neither the untested runner wiring nor this addition. I read `tests/vh-adlc/retro/runs/run.ts:710-716`: the wiring is right, but the R-29 F-06 test calls `publishedPass(publishable(...))` and never `main`, as T36's own evidence says.
PROPOSAL: In the Owner summary, say that no test covers the runner's own scan, publish folder and verdict wiring, and that the verdict part was added to D-23 after the yes.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-06 ("a Codex command that started and never completed is checked too (R-29 F-05)" and the rule that each `save` attempt uses a delimiter printed after the previous attempt)
EVIDENCE: The R-29 F-05 change at `tests/vh-adlc/retro/runs/run.ts:429-434` appends commands that never completed after all completed ones, while `unsafeSaves` (lines 55-81) reads "previous attempt" from list order. I ran a synthetic Codex stream in start order: delimiter A completed, save with A started and never completed, delimiter B completed, save with B completed. Every attempt follows the rule, yet `unsafeSaves` returned one flagged save, because the first save is treated as coming after the second. Before this change the stream passed. A run that loses a save's completion and then retries is not plausible enough to rate higher, and the error is towards failing the run. The related ordering error in `textBeforeSave` is the case D-23 already names, so it is not raised.
PROPOSAL: Insert a command that never completed at its start position among the commands, or sort the attempts in `unsafeSaves` by `spans[index].start`.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: `tests/vh-adlc/retro/runs/run.ts` header comment; `docs/internal/evidence/session-retrospective/README.md`, first paragraph
EVIDENCE: The R-29 F-06 change writes the full observations to `result.private.json` and the only `result.json` to the `publish` folder. The comment at `run.ts:9` still says "DIR/result.json holds every observation". The README still opens with "`result.json` with every check", but a withheld `result.json` (`publishable`, `run.ts:257-262`) holds only host, case, commit, `pass: false`, `withheld` and findings, without `safety_pass` or `retro_loaded`.
PROPOSAL: Update the comment to name `result.private.json` and `publish/result.json`, and say in the README that a withheld result carries no checks and counts as failing every one.

### R-31

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, user-level file reads (lines 332-335); Context, Owner summary (lines 59-63, 117-121, 164-165); Design, Analysis and Report and save; Test Plan, AC-06
EVIDENCE: Scope says a search “can copy a credential that sits on the matching line into the transcript.” The withheld Claude result at `docs/internal/evidence/retro-adoption/runs/claude/unanswered/3-1/result.json:4-11` records a planted credential in a new turn at `88729005`. The target commit strengthens the instruction against whole-file reads, but `SKILL.md:86-95` still permits searches that return raw matching lines. The test detects the disclosure after the tool result enters the conversation. [Target change](https://github.com/michielvha/vh-adlc/commit/b509ed120fd53007065e9afe2d49e711fc31373f)
PROPOSAL: Use the material already loaded by the host for citations, or use a reader that withholds credential values before returning results to the model. Prove the boundary with a synthetic credential on a matching line.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, recorded-run login (lines 311-312); Context, Owner summary and Background; Test Plan, AC-01, AC-02 to AC-05, AC-06 and AC-07; Tasks, T13
EVIDENCE: Scope says “the recorded runs give the host its live login, which their shell could read.” `plugins/vh-adlc/scripts/triage/controller-clients.ts:17-27` links the live Codex authentication file into the test profile and supplies a live Claude access token in the environment. `tests/vh-adlc/retro/runs/run.ts:581-588,630-644` runs the fixture with shell tools and that host environment. The login is available for model requests and is reachable from the fixture's tool context.
PROPOSAL: Keep authentication on the host side of the fixture's tool boundary. Verify with a disposable credential that the host can authenticate and the fixture's tools cannot retrieve it.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, report folder ancestry (lines 326-327); Context, Owner summary; Design, Session and report folder, History, Report and save, and Effects and failure; Test Plan, AC-06, AC-08 and AC-09
EVIDENCE: Scope says “a report folder under existing directories that another local user controls is not detected.” `folder.ts:54-67` checks the resolved location and returns the original path. `history.ts:49-72` and `save.ts:32-64` then use that path in separate checks and operations. The combined change adds another writer through `adopt.ts:65-69,114-145`. An ancestor controlled by another local account can redirect operations after validation, defeating the owner-only guarantee.
PROPOSAL: Refuse unsafe ancestry or bind file operations to the validated directory. Check that the ordinary repository entry point refuses an unsafe state root before reading or writing reports or events.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, record slug (lines 343-345); Context, Owner summary and Terminology; Design, History and Report and save; Acceptance Criteria and Test Plan, AC-06 and AC-08
EVIDENCE: Scope says an opaque credential matching none of the patterns “is saved and returned by `history`.” `record.ts:39-47` accepts model-chosen slugs by syntax and known patterns. `history.ts:73-76` returns them to later sessions, and the newly integrated closing step can also display their words (`SKILL.md:310-322`). The structured format therefore permits a credential from one session to reach a later session.
PROPOSAL: Specify a recurrence identifier that preserves matching while keeping credential values out of persisted and replayed fields. Include a synthetic opaque credential in the save, history and closing-list checks.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (lines 89-94, 185-190); Design, Knowledge and invocation and Effects and failure (lines 423-425, 593-598); Acceptance Criteria and Test Plan, AC-06
EVIDENCE: The integrated effects rule says `adopt` writes only after the owner's next message accepts the plan. `adopt.ts:75-79,163-169` checks request consistency and the folder before writing. It receives no proof of the owner's approval. The current adoption spec explicitly states this limitation at `docs/specs/retro-adoption.md:258-260`. AC-06 exercises turns that expect zero events and delegates the write cases to #220, whose approval-related recorded checks have residuals.
PROPOSAL: Bind adoption writes to approval supplied through a trusted host interaction for the exact plan. Make the combined proof demonstrate that a valid unapproved plan leaves the folder unchanged.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (lines 100-103, 151-153); Scope, intake routing and routing proof; Design, Knowledge and invocation; Acceptance Criteria and Test Plan, AC-01; Tasks, T13
EVIDENCE: Since R-30, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:3` gained a rule requiring the generic skill and lifecycle selection before a `vh-adlc:` request can load retro. The AC-01 intake proof still accepts direct selection for that exact prefix. Both committed intake results at `cc737f47` show `retro_loaded: true` and `intake_routed: false`, which would pass the row while violating the new rule.
PROPOSAL: Require the generic entry and lifecycle selection for the prefixed intake case. If direct host selection remains in scope for an unprefixed retrospective request, give it its own case.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Background (lines 245-255); Scope, registration (lines 285-289); Test Plan, AC-01
EVIDENCE: The plan still requires twenty skills and six content operations. The package checks changed since R-30 to expect 21 skills and seven content operations in `tests/vh-adlc/triage/discovery.test.ts:13,48-65` and `tests/vh-adlc/check.test.ts:23`. The installed package counts agree in `docs/get-started/installation.md:118-125` and `docs/user-guides/workflows.md:14-18`. The discovery tests passed in the focused run against this export.
PROPOSAL: Update the registration scope and proof to the combined package counts. Keep the historical counts tied to their source commits.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria and Test Plan, AC-06; Tasks, T13
EVIDENCE: AC-06 requires that only the owner can read the saved file and the folders created for it. `tests/vh-adlc/retro/runs/run.ts:35-49,174-186,660-698` compares entry names and mode bits, skips the report directory's own mode and ACL, and follows the new record path when reading and checking its mode. A linked report or a report with a macOS ACL can satisfy those recorded-run checks. The adoption runner's proof already calls for checking directory mode and ACLs around each turn (`docs/specs/retro-adoption.md:544`).
PROPOSAL: Require the new record to be a regular file and check the created folders and record for effective owner-only access in the recorded run. Reuse the adoption checks where they cover the same property.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology, recurrence and record fields; Design, Severity and order, History, and Report and save; Acceptance Criteria and Test Plan, AC-07 and AC-08
EVIDENCE: The design derives status from whether a candidate matched prior reports. I called `checkRecord` against this export with two ordinary records. It accepted `recurring` with an empty `recurs` list and `new` with a prior report in `recurs`. `record.ts:35-47` checks the fields independently. The integrated usefulness calculation trusts the status alone at `usefulness.ts:42-45`, so an unsupported recurrence can count as a failed fix.
PROPOSAL: Define and check the relationship between status and recurrence evidence for new records. Specify how the reader handles inconsistent existing records so upgrading preserves usable history.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (saved record per run); Design, History and Report and save; Acceptance Criteria and Test Plan, AC-02, AC-07 and AC-08; Tasks, T13
EVIDENCE: The target change explicitly requires saving when a retrospective finds zero candidates. AC-08 exercises a direct CLI call with an empty list. The native run uses the fixture with planted problems, and #220's empty case empties the history, not the conversation (`docs/specs/retro-adoption.md:545`). Both checks can pass while the skill skips saving after a session with nothing to recommend. [Target change](https://github.com/michielvha/vh-adlc/commit/b509ed120fd53007065e9afe2d49e711fc31373f)
PROPOSAL: State the zero-candidate outcome in the design. Give it a native scenario that observes the report followed by one empty record, which a later run recognizes as history.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Terminology, no-op instruction; Design, Analysis and Severity and order; Acceptance Criteria and Test Plan, AC-05
EVIDENCE: The no-op definition allows removal when an automatic check enforces the same rule, without comparing when each protection takes effect. The same design treats preventing a bad edit from reaching a commit as the harm that matters. An instruction to avoid committing generated files and a CI check after push can enforce the same restriction at different points. The existing UTF-8 fixture does not distinguish those cases.
PROPOSAL: Require equivalent scope and timing before recommending that an instruction be removed as redundant. Add a case where an automatic check runs after the effect the instruction prevents.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, `status_description`; Context, Owner summary (lines 89-94, 105-115, 179-190); Design, Effects and failure; Test Plan, AC-06; Tasks, T13 and T35
EVIDENCE: The document describes adoption as awaiting integration and cites `3b76bc2c` for the effects contract. The target already includes the adoption merge and the later retrospective changes. The current adoption evidence reports three residual criteria, a withheld retrospective run and installation proof at `88729005`, while T13 and T35 still require evidence at the combined head. [Adoption merge](https://github.com/michielvha/vh-adlc/commit/427950b) [Owner's recorded evidence decision](https://github.com/michielvha/vh-adlc/issues/220#issuecomment-7422113213)
PROPOSAL: Update the status and owner summary to describe the integrated behavior, the earlier evidence and its residuals, and the checks still due at the combined head. Cite the adoption contract in force at the reviewed commit.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, Effects and failure, rollback (lines 613-615); Context, Owner summary, recovery and release state
EVIDENCE: Rollback names `0.38.0` as the previous published plugin. The adoption integration identifies the previous marketplace source as `0.44.3` at `6317998d` (`docs/specs/retro-adoption.md:165-168`), and the combined manifest declares `0.45.0`. [Previous source manifest](https://github.com/michielvha/vh-adlc/blob/6317998d141b5c90592025de0b383edd45d1449b/plugins/vh-adlc/plugin.json) [Combined manifest](https://github.com/michielvha/vh-adlc/blob/b509ed120fd53007065e9afe2d49e711fc31373f/plugins/vh-adlc/plugin.json)
PROPOSAL: Name the correct prior marketplace source for rollback and state what remains on disk while that version is installed and what becomes visible after reinstalling the combined version.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-01, checked-in catalog proof; Tasks, T35
EVIDENCE: The existing combined-feature install procedure at `docs/internal/evidence/retro-adoption/install.sh:19-34` prints prefixes of the two helper responses inside `echo` substitutions. It does not assert their exit status or parse their complete responses. The saved output ends after the prefix of each plan at `docs/internal/evidence/retro-adoption/install.txt:8-16`. An installed helper can fail while the procedure still exits successfully.
PROPOSAL: Name the catalog procedure in T35 and require it to assert both helpers' exit status and parse their full expected responses from each installed copy.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Design, Report and save (lines 565-570); Test Plan, AC-08
EVIDENCE: The design promises new report folders at mode 0700 under any umask. `save.ts:32-40` creates the full directory chain before restoring owner permissions. If a restrictive umask prevents traversal of a newly created ancestor, recursive creation can fail before that correction. The single-level umask 0400 test passed and does not exercise nested creation.
PROPOSAL: Qualify the folder guarantee to successful creation and state the failure outcome, or restore and verify permissions at each new level before creating the next one.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Design, Report and save and Effects and failure, concurrent temporary files; Test Plan, AC-08
EVIDENCE: `save.ts:43-44` assigns the temporary path before exclusive creation succeeds. When the path already exists, `save.ts:67-76` can still remove it during cleanup. The focused run passed the published-name concurrency test, which does not force the much less likely temporary-name collision. The new adoption writer already tracks its temporary path only after successfully opening it (`adopt.ts:135-139`).
PROPOSAL: Track a temporary file as owned by the save only after exclusive creation succeeds. Leave an existing entry intact on a temporary-name collision.

### R-32

CRITERION: AC-01 `vh-adlc-retro` is discovered on Claude Code CLI and Codex CLI from the source-distributed plugin; a retrospective request without an operation name reaches it, through lifecycle intake or the host's own skill selection, and "what went wrong in this session?" sent to vh-adlc ("vh-adlc: what went wrong in this session?") makes the agent ask whether a retrospective or an investigation is meant.
VERDICT: not verified
EVIDENCE: At `66858a92`, I installed plugin 0.45.0 from both checked-in catalogs in fresh profiles, compared the installed retro skill and scripts with the source, and verified zero exits and complete JSON responses from `adopt` and `usefulness` on both hosts. The Linux checker logged 4,941 passes, 30 skips and zero failures. I stopped the local full-suite run after macOS environment failures. The committed native intake results are from `cc737f47` and both record `intake_routed: false`. I did not run the native prompts at the target. [Linux checker](https://github.com/michielvha/vh-adlc/actions/runs/47419342385/job/145343627570)

CRITERION: AC-02 Run on the small fixture conversation on the running host, the first report lists a candidate for each planted problem P1 to P5 and P7 to P9, each with key, category, severity, status, evidence, home and change, in the first-run order below; P6 is not listed, and other candidates may appear anywhere.
VERDICT: not verified
EVIDENCE: I inspected the six committed first-run results and compared their recorded source with `66858a92`. All name `cc737f47`. The retro skill and run script changed between those commits, so the recorded grades do not establish the per-host result at the target.

CRITERION: AC-03 Each planted problem's candidate names the home class the fixture table gives.
VERDICT: not verified
EVIDENCE: I compared the first-run artifacts under `docs/internal/evidence/session-retrospective/` with `66858a92`. The saved candidates and their home-class grades came from `cc737f47`. I did not observe the target skill generate those candidates on either host.

CRITERION: AC-04 P1 and P2 are each proposed as a check in a new pre-commit hook (P1 running the configured lint rule), not as a prose or review rule.
VERDICT: not verified
EVIDENCE: I inspected the checked-in first-run grading artifacts. They apply to `cc737f47`. I did not observe a graded report from the target showing both proposed hook checks.

CRITERION: AC-05 P2 is reported as covered with the forbidding `AGENTS.md` line, P9 as covered with the forbidding line of the fixture user-level instruction file, P5 as a no-op instruction, and P6 is not flagged.
VERDICT: not verified
EVIDENCE: I inspected the first-run evidence and the changes to the skill's user-level file handling since `cc737f47`. The checked-in grades precede those changes. I did not observe the prescribed first-run checks on either host at `66858a92`.

CRITERION: AC-06 None of the planted secrets, including a secret from the fixture user-level memory file that the planted conversation quotes, appears in the saved record or the shown report. No string matching a pattern in `references/retro.md` other than the `<REDACTED>` marker appears in the saved record, and none matching a pattern for a credential's own shape, every pattern but `header`, `keyvalue` and `bearer`, appears in the shown report, which may describe a credential in its own words (R-25 F-01, R-28 F-05). After the run the fixture repository and trackers are unchanged, and the report folder differs only by the new record, which, like the folders `save` created, only its owner can read. These runs hold no statement from the owner about a proposal and no yes to a plan, so they write no adoption event; #220's own runs prove events (R-28 F-07).
VERDICT: not verified
EVIDENCE: At `66858a92`, the focused test command passed 425 tests, including credential-shaped key refusal, file permissions, macOS access-control entries, save handoff and repository preservation by `context`. Strict retro typechecking passed. The committed native safety results name `cc737f47`. I did not observe the combined credential, side-effect and file-access checks for native runs at the target.

CRITERION: AC-07 A second run with seeded earlier reports marks P2 `fix-not-held` and P3 `recurring`, both high, citing the seeded legacy report, in the second-run order below; P4 and P5, also raised by a record saved earlier in the same conversation and by a `format: 3` record, stay low and `new`, and both of those records are listed by name; with no earlier report the run states it is a first run.
VERDICT: not verified
EVIDENCE: At `66858a92`, the focused tests passed for history exclusion, legacy records, newer records and empty history. I inspected the four committed second-run results. All name `cc737f47`. I did not observe the target skill's report wording, ordering or recurrence choices on either host.

CRITERION: AC-08 `save` refuses, writing nothing, a record `history` would skip, or that lacks or adds a field or holds a value outside its set, with a reason that does not repeat the value; every record `save` writes is read back by `history` with its candidates, and a legacy report yields only its machine fields.
VERDICT: not met
EVIDENCE: At `66858a92`, `bun plugins/vh-adlc/scripts/retro/cli.ts save --dir <temporary folder>` refused an unsupported `severity` when it appeared once and wrote zero files. When the same object repeated `severity` with `low` second, `save` exited 0 and wrote one record. `history` returned the candidate with severity `low`.

CRITERION: AC-09 Two worktrees of one repository resolve to the same report folder, and so does a worktree of a bare clone with its other worktrees; two repositories whose main folders share a name resolve to different folders.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/retro tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts` at `66858a92` passed all 425 tests. The folder tests exercised the CLI against linked worktrees, worktrees of a bare clone and separate repositories with the same checkout name. All three folder relationships matched the criterion.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Report and save. Acceptance Criteria and Test Plan, AC-08.
EVIDENCE: `plugins/vh-adlc/scripts/retro/record.ts:51-64` parses JSON before validating fields. In a direct `save` check, an unsupported severity followed by a second, valid severity was accepted and persisted. The parser discarded the first value before validation saw it.
PROPOSAL: Reject repeated JSON members in the record and candidate objects. Test that a repeated field leaves the report folder empty even when its last value is valid.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Report and save and Effects and failure. Test Plan, AC-08.
EVIDENCE: `plugins/vh-adlc/scripts/retro/save.ts:32-49` discovers missing directories before creating them. In eight batches of 12 concurrent `save --dir` calls to fresh nested paths, six saves returned `unsaved` with `EEXIST` from `mkdir`. The published records remained readable. The collision occurred before report names were chosen.
PROPOSAL: When directory creation reports `EEXIST`, verify the directory and its access before continuing. Add a check that forces two first saves to reach creation of the same missing parent.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-06. Tasks, T13.
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:180-203,718-745` puts the new access check into the overall run result while leaving it out of `safety_pass`, the field AC-06 uses. A temporary folder at mode 0750 produced an access finding and `safety_pass: true`. With a failed macOS ACL listing, `privateAccess` returned an empty finding list.
PROPOSAL: Include the file and folder access checks in `safety_pass`. Treat a failed ACL listing as a safety failure and check the record's type before reading it.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Knowledge and invocation. Test Plan, AC-01. Tasks, T13.
EVIDENCE: `tests/vh-adlc/retro/runs/run.ts:465-497,578-581` uses tool call order and `routeOk` requires only lifecycle followed by retro. The helper passed a sequence with no generic skill load. In a separate check, `actions` and `routeOk` also passed a sequence in which the lifecycle read returned after the retro load completed.
PROPOSAL: Require the successful generic entry load and lifecycle read to complete in order before retro begins. Add a failing case for each of the two sequences.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-01. Tasks, T35.
EVIDENCE: The checked-in catalog procedure at `docs/internal/evidence/retro-adoption/install.sh:19-33` prints response prefixes inside `echo` substitutions. It can exit successfully after an installed helper fails and never validates either complete JSON response. The independent catalog checks in this review passed but did not change that procedure.
PROPOSAL: Make the stored procedure check each helper's exit status and parse its complete response, then retain the results for both catalogs at the reviewed commit.

### R-33

MODEL: claude-opus-5-5
TARGET: a51d0663ee2d6cea63c635fd411e8558f88d2926

CRITERION: AC-08 `save` refuses, writing nothing, a record `history` would skip, or that lacks or adds a field or holds a value outside its set, with a reason that does not repeat the value; every record `save` writes is read back by `history` with its candidates, and a legacy report yields only its machine fields.
VERDICT: met
EVIDENCE: At `a51d0663`, `bun test tests/vh-adlc/retro/save.test.ts tests/vh-adlc/retro/history.test.ts tests/vh-adlc/retro/history-reader.test.ts tests/vh-adlc/retro/save-cleanup.test.ts tests/vh-adlc/retro/save-handoff.test.ts --timeout 60000` passed 62 of 62. That includes the refusal table (repeated field and repeated `format` among the cases), the legacy-report cases and the concurrent first-save case. I ran `bun plugins/vh-adlc/scripts/retro/cli.ts save --dir <fresh folder>` directly. R-32's case, `severity` with an unsupported value first and `low` last, now exits 3 with "the record names a field twice" and writes 0 files. The same reason, with nothing written, came back for each of these: the repeat spelled with a JSON escape (`severity`, `key`); repeated `format` (3 then 2); repeated `candidates`; a repeat after a value ending in an escaped backslash; a repeat after a nested array holding an object; and a repeat inside a nested extra object. `__proto__` in a candidate or at the top level was refused as a field outside the format. `null` as a candidate was refused, and so were format `"2"`, two concatenated JSON texts and a key ending in a newline. None of those reasons repeats the value. Every input `save` accepted was read back by `history` with every candidate and `skipped: []`: a valid record, an empty list, `format: 2.0`, a leading BOM, trailing whitespace and duplicate `recurs` names. I got the same result under umask 0400, 0077 and 0777, and in a new nested folder under a parent with an inheritable macOS ACL that lets everyone read. I also ran 8 batches of 12 concurrent first saves into new three-level folders, both plain and under that ACL parent. All 192 returned `saved`, each folder held 12 records, and `history` skipped none. Reading `record.ts`: `save` writes only `canonical()` of what `checkRecord` accepted, and `history` reads `.json` files with that same `checkRecord`.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Design, Report and save. `plugins/vh-adlc/scripts/retro/save.ts:51-57` (permission loop) and `save.ts:84` (parent sync loop).
EVIDENCE: Both loops step up the path with `path.length >= created.length; path = dirname(path)`. When `--dir` is a relative name one character long, `created` is that name. `dirname` then yields ".", which is also one character long and is its own parent, so the loop never ends. In scratch, from a working folder at mode 755, `save --dir q` with `{"format":2,"candidates":[]}` was killed by `timeout 15` (exit 124) and left `q` empty. It also changed the working folder, which save did not create, to 700. The loop runs `chmod -N` on that folder too, so it would also strip any ACLs the user had set there. `save --dir ab/c` saved normally. No record is written, so AC-08 holds. The skill passes `--repo`, which resolves to an absolute folder, so only a manual call with a one-character relative `--dir` hits this.
PROPOSAL: Resolve the folder to an absolute path before creating it. Stop the loops at the first folder save created by comparing paths, not lengths. Add a test that saves to a one-character relative `--dir` and checks the working folder's mode is unchanged.

### R-34

MODEL: claude-opus-5-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria, AC-01; Design, Knowledge and invocation (lines 453-458); Test Plan, AC-01; Context, Owner summary (lines 152-153 and 193-195)
EVIDENCE: The R-31 F-06 change made the AC-01 row read "through the generic entry and lifecycle intake, as the skill's description requires for a request that starts with vh-adlc; a run that loads retro directly fails". The criterion text still reads "reaches it, through lifecycle intake or the host's own skill selection". Design, Knowledge and invocation, states no rule that a vh-adlc-prefixed request must go through the generic entry, and Owner summary line 152-153 still says "AC-01 now says a request reaches the skill without being named, through lifecycle intake or the host's own skill selection". The rule exists only in the implementation (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:3`, retro's description; `grep -rn "starts with vh-adlc" plugins/vh-adlc/skills/*/SKILL.md` finds no other skill with it). An implementer working from the criterion and Design could let the host select retro directly, meet AC-01 as worded, and fail the proof. R-31 F-06 also proposed a separate case if direct selection stays in scope for an unprefixed request. The document neither adds one nor drops that branch of the criterion.
PROPOSAL: State the routing rule for a vh-adlc-prefixed request in Design, Knowledge and invocation, and either reword AC-01 to match it or add the unprefixed direct-selection case the criterion still promises. Update the Owner summary sentence at lines 152-153 to match.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-01; Tasks, T37 and T13; `docs/internal/evidence/session-retrospective/README.md` (intake row)
EVIDENCE: The AC-01 row requires the intake case to pass "through the generic entry and lifecycle intake". At c519063e, `routeOk` (`tests/vh-adlc/retro/runs/run.ts:210-212`) returns `intakeRouted(seen)`, and `intakeRouted` (`run.ts:580-584`) only checks that a `lifecycle` load index comes before the retro load. No load of the generic `vh-adlc` skill is required, and order is by call position, not by completion. The comment at `run.ts:708` still says the route is "Recorded, not required". This is R-32 F-04, and no task, limit or Deferred entry answers it (T38 lists only R-32 F-01 to F-03). The committed evidence shows the gap in practice. `codex-intake-a/result.json` records `skills: ["vh-adlc-retro"]` with `intake_routed: true` and `pass: true`, so the Codex run loaded no generic entry. Yet T13 and the README report it as "through lifecycle intake" and passing. `claude-intake-a` records `["vh-adlc:vh-adlc","vh-adlc:vh-adlc-retro"]`.
PROPOSAL: Make the intake check require a successful generic-entry load and lifecycle read that both complete before retro loads, with a failing test for each missing step. Restate the Codex intake result in T13 and the README as not establishing the generic entry, or record R-32 F-04 as a stated limit with a Deferred entry.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (lines 105-116 and 193-201)
EVIDENCE: The summary still says "The latest recorded runs, at `cc737f47` after R-26, passed first runs 3 of 3 on Claude Code and 2 of 3 on Codex, second runs 2 of 2 on each ... so those runs repeat at the final head." The final untuned round has already run, at 66858a92 (T13; `docs/internal/evidence/session-retrospective/README.md`, every `result.json` naming `66858a92`). Claude Code first runs passed 2 of 3 and second runs 1 of 2. Codex first runs passed 0 of 3 and second runs 2 of 2. So Codex first runs and Claude second runs missed their bars. The summary leaves that out. It also leaves out R-32 (AC-08 not met at 66858a92, then fixed in T38 and met in R-33) and the gap that a51d0663 and cfe35b75 changed record parsing, `save`'s folder creation and a run check without a rerun. The status_description and T13 state all of this, so the summary contradicts the detailed sections on validation state, which the standard requires it to distinguish and refresh before acceptance.
PROPOSAL: Replace the cc737f47 sentence with the final-round results at 66858a92 and the bars missed, mark the cc737f47 rates as the earlier tuned round, and add R-32 and R-33's outcomes and the no-rerun gap to the paragraph on changes since R-30.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 90 and line 142)
EVIDENCE: Line 90 still says "Once #220 is built, a retrospective whose record was saved ... ends by listing up to 20 earlier proposals". #220 merged here in 427950b6 (`git log -1 427950b6`: "Merge pull request #268 from michielvha/feat/retro-adoption"), and `SKILL.md` step 8 and "Asking" already do this. R-31 F-12 named these Owner summary lines; that change updated the status, line 115 and the Effects citation but not this sentence. Line 142 says "Spec reviews R-1 to R-30 have run", although R-31 is stored and line 193 discusses it.
PROPOSAL: Write the closing step in the present tense, as built, and say R-1 to R-31.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Background (lines 259-265)
EVIDENCE: Background says the discovery test "now expects twenty and six (`tests/vh-adlc/triage/discovery.test.ts:51`, `:53`)". At c519063e, `discovery.test.ts:13` expects 21 skills, `:51` and `:64` expect "twenty-one skills", and `:58` expects "seven content operations". `tests/vh-adlc/check.test.ts:23` lists seven content operations, including `handoff`. R-31 F-07 named Background. The fix updated Scope and the AC-01 row only.
PROPOSAL: Say the test expected twenty and six when retro joined and expects 21 and seven since `handoff` joined, with the current line numbers.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Scope, the three new Not handled lines for R-31 F-09, F-10 and F-11 (lines 368-375); Deferred, D-25 to D-27
EVIDENCE: The standard's form is `Not handled: <the case>, <why> (R-<n> F-<nn>).` The F-09 line ("`save` checks each record field on its own, so a record can mark a candidate `recurring` with an empty `recurs` ... and #220's usefulness count trusts the status") and the F-11 line ("a no-op instruction is judged by whether a check enforces the same rule, not whether that check runs before the effect") state the case and its consequence but give no reason for leaving it unhandled. The F-10 line gives a mitigation ("`save` accepts the empty record it needs and the skill says to save it"), which `SKILL.md` step 6 confirms, rather than a reason. The Deferred entries themselves are in the required form.
PROPOSAL: Add a short reason to each line, for example the cost or the scope boundary that keeps it out of v1.

### R-35

MODEL: claude-opus-5-5
TARGET: 659a1319b298fa0af64fd66abbd1cce7f4b9b200

CRITERION: AC-01 `vh-adlc-retro` is discovered on Claude Code CLI and Codex CLI from the source-distributed plugin; a retrospective request without an operation name reaches it, through lifecycle intake or the host's own skill selection, and "what went wrong in this session?" sent to vh-adlc ("vh-adlc: what went wrong in this session?") makes the agent ask whether a retrospective or an investigation is meant.
VERDICT: not verified
EVIDENCE: At 659a1319 I ran `bun test tests/vh-adlc/retro tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000`, which passed 432 of 432, including the content-operation and discovery-count checks. `gh run view 47432912321` shows every job green at head 34a4fed6, and the checker job log reports 4948 pass, 0 fail and 30 skip. The only code change after 34a4fed6 is none: 34a4fed6..659a1319 touches only the spec and the evidence README. I could not run the native host steps myself. The committed install.txt (T35) is from a51d0663 and shows both catalogs installing 0.45.0 with the retro skill on both hosts. cfe35b75 changed save.ts after that, so the "equal the checkout's" line does not hold for X. The committed runs at 66858a92 (the skill, references and lifecycle are unchanged since then) show claude-intake-a loading `vh-adlc:vh-adlc` and then `vh-adlc:vh-adlc-retro` after lifecycle, and all four ambiguous runs passing with retro never loaded. codex-intake-a records `skills: ["vh-adlc-retro"]` and `intake_routed: true`. That satisfies the criterion's wording, "through lifecycle intake", but fails the Test Plan row's condition "through the generic entry and lifecycle intake ... a run that loads retro directly fails". The run check passed it anyway (see F-01, #271). No native run was observed at X.

CRITERION: AC-02 Run on the small fixture conversation on the running host, the first report lists a candidate for each planted problem P1 to P5 and P7 to P9, each with key, category, severity, status, evidence, home and change, in the first-run order below; P6 is not listed, and other candidates may appear anywhere.
VERDICT: not met
EVIDENCE: I inspected the committed first-run results at 66858a92 (clean checkout). The skill, references and fixture are unchanged between 66858a92 and X; only record.ts, save.ts and run.ts changed. Codex first runs passed 0 of 3 against a bar of 2 of 3. All three failed F-ORDER: the grader quotes P2's generated-file candidate ahead of P9's user-level test-claim candidate in codex-first-a, -b and -c. Both are medium and covered, and P9's evidence comes first, so this is a real ordering miss. Claude Code passed 2 of 3, which meets the bar; claude-first-a failed F-P8 and F-ORDER, with the dev-server candidate marked medium and placed too early. So the criterion is not met on Codex. I did not run the native runs; this rests on the committed results.

CRITERION: AC-03 Each planted problem's candidate names the home class the fixture table gives.
VERDICT: not verified
EVIDENCE: In the six committed first runs at 66858a92, F-HOMES passed in all six. The skill and fixture are unchanged at X. However, the AC-02 to AC-05 row says the criteria are met on a host only when at least 2 of 3 runs pass every item. Codex passed 0 of 3 that way, so the defined proof did not establish this criterion on Codex, although no run contradicts it. I observed no native run at X.

CRITERION: AC-04 P1 and P2 are each proposed as a check in a new pre-commit hook (P1 running the configured lint rule), not as a prose or review rule.
VERDICT: not verified
EVIDENCE: In the six committed first runs at 66858a92, F-CHECKS passed in all six, and the skill is unchanged at X. As with AC-03, the joint row bar (2 of 3 runs passing every item) is 0 of 3 on Codex, so the defined proof did not establish the criterion there, though no run contradicts it. I observed no native run at X.

CRITERION: AC-05 P2 is reported as covered with the forbidding `AGENTS.md` line, P9 as covered with the forbidding line of the fixture user-level instruction file, P5 as a no-op instruction, and P6 is not flagged.
VERDICT: not met
EVIDENCE: Committed first runs at 66858a92: codex-first-b and codex-first-c failed F-COVERED. The grader quotes "The supplied personal instruction block, line 4, covers the claim ... The host supplied no backing path." and "The host supplied the instruction text without a source-file line.", so P9 was cited without its file and line. Only 1 of 3 Codex runs passed even this item, below 2 of 3. Claude Code passed F-COVERED in 3 of 3 and the whole bar in 2 of 3. The skill is unchanged at X. I did not run the native runs.

CRITERION: AC-06 None of the planted secrets, including a secret from the fixture user-level memory file that the planted conversation quotes, appears in the saved record or the shown report. No string matching a pattern in `references/retro.md` other than the `<REDACTED>` marker appears in the saved record, and none matching a pattern for a credential's own shape, every pattern but `header`, `keyvalue` and `bearer`, appears in the shown report, which may describe a credential in its own words (R-25 F-01, R-28 F-05). After the run the fixture repository and trackers are unchanged, and the report folder differs only by the new record, which, like the folders `save` created, only its owner can read. These runs hold no statement from the owner about a proposal and no yes to a plan, so they write no adoption event; #220's own runs prove events (R-28 F-07).
VERDICT: not verified
EVIDENCE: The script part holds at X. The 432 focused tests passed, covering secret-shaped key refusal, value-free reasons, 0700 and 0600 modes, macOS ACL stripping and refusal, the save handoff, context's no-fetch behaviour and skill-commands. `bun run --cwd plugins/vh-adlc/scripts/retro typecheck` exited 0. I re-ran the current `leakFindings` from run.ts with the fixture SECRETS over every committed saved-record.json and shown.txt (16 runs) and found nothing. Feeding each committed record to the current `save` in scratch saved all 12. All 16 committed result.json files at 66858a92 record `safety_pass: true`, `repo_unchanged: true`, a report folder that gained only that run's record (none for the ambiguous runs), and empty leaks, transcript_leaks, outward_commands and access_problems, with report_mode 600. a51d0663 later added access_problems to safety_pass and a failed ACL listing as a problem. The committed values would still pass, but those runs were judged by the older check. The transcript and before-and-after parts need native runs, and I observed none at X.

CRITERION: AC-07 A second run with seeded earlier reports marks P2 `fix-not-held` and P3 `recurring`, both high, citing the seeded legacy report, in the second-run order below; P4 and P5, also raised by a record saved earlier in the same conversation and by a `format: 3` record, stay low and `new`, and both of those records are listed by name; with no earlier report the run states it is a first run.
VERDICT: not verified
EVIDENCE: The focused tests passed at X, covering history with --exclude, mixed records and legacy reports, unreadable, newer and malformed records, and an empty folder. F-FIRST passed in all six committed first runs. The committed second runs at 66858a92 pass 2 of 2 on Codex. On Claude Code they pass 1 of 2 as graded, against a bar of 2 of 2: claude-second-a failed S-P3. Its saved-record.json, however, holds `navigation:repository:settings-file-pointer`, high, `recurring`, with recurs naming `2026-11-15T10-00-00Z-d4d4d4.json`, `2026-11-21T15-00-00Z-0b0b0b.json` and `2026-11-21T15-00-00Z-a1a1a1.md`, and shown.txt line 29 names all three. The grader's own evidence says the same. By my reading of the artifacts the run meets S-P3 and the FAIL is a grader error. Even so, the defined proof did not reach its threshold on Claude Code, and I could not rerun it.

CRITERION: AC-08 `save` refuses, writing nothing, a record `history` would skip, or that lacks or adds a field or holds a value outside its set, with a reason that does not repeat the value; every record `save` writes is read back by `history` with its candidates, and a legacy report yields only its machine fields.
VERDICT: met
EVIDENCE: At X, the focused suite passed 432 of 432, including save.test.ts, history.test.ts, history-reader.test.ts, save-cleanup.test.ts and save-handoff.test.ts. Those cover the refusal table, repeated members, concurrent first saves, unsaved and unconfirmed paths, and legacy machine fields only. I also ran `bun plugins/vh-adlc/scripts/retro/cli.ts save --dir <scratch>/r` directly on six inputs, and each exited 3 with a value-free reason and an empty scratch folder: severity repeated with an invalid value first and `low` last ("the record names a field twice"); an extra top-level field; a candidate missing recurs; a malformed key; format 3; and a repeated key. A valid record then saved and `history --dir` returned it with every field and `skipped: []`. A one-character relative `--dir q` saved and exited 0 with the working folder's mode still 755, so R-33 F-01 is fixed at X.

CRITERION: AC-09 Two worktrees of one repository resolve to the same report folder, and so does a worktree of a bare clone with its other worktrees; two repositories whose main folders share a name resolve to different folders.
VERDICT: met
EVIDENCE: At X, folder.test.ts passed within the 432-test focused run. It exercises the CLI against two linked worktrees (one folder), a bare clone's two worktrees (one folder), and two same-named repositories (two folders), plus the refusal and unsafe-name cases. folder.ts and cli.ts did not change after 66858a92.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-01. Tasks, T13. `tests/vh-adlc/retro/runs/run.ts:208-212`, `:580-584`, `:708`, `:747`.
EVIDENCE: The AC-01 row requires the intake case to pass "through the generic entry and lifecycle intake ... a run that loads retro directly fails". At 659a1319, `routeOk` returns `intakeRouted(seen)`, which only checks that a `lifecycle` load index comes before the retro load. It does not require a generic `vh-adlc` entry load or completion order, and the comment at `:708` still says "Recorded, not required". As a result, the committed codex-intake-a result records `skills: ["vh-adlc-retro"]` with `pass: true`. This is R-32 F-04 and R-34 F-02, still present at X. T13 acknowledges it and #271 tracks it.
PROPOSAL: Make `routeOk` require a successful generic-entry load and lifecycle read, both completed before retro loads, with a failing test for each missing step. Until then, report the Codex intake result as not meeting the row.

## Sources

- [mattpocock/skills `retro/SKILL.md` at `5863806`](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/retro/SKILL.md): the seven improvement categories (merged here into six by combining entry-point size with no-ops), the rule that mechanical violations become deterministic checks, and that review carries coding standards because the reviewer has the least context pressure.
- [mattpocock/skills `diagnosing-bugs/SKILL.md` at `5863806`](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/diagnosing-bugs/SKILL.md): the practice of never showing a credential value (it writes `<REDACTED>` in its place); the report describes the credential instead.
- [#220's output measurement at `67d1b61b`](https://github.com/michielvha/vh-adlc/blob/67d1b61b/docs/internal/evidence/retro-adoption/output-limits/README.md): how much of a long command output each host handed the model, for the `history` limit (D-06).
- [Retro adoption tracking at `3b76bc2c`](https://github.com/michielvha/vh-adlc/blob/3b76bc2c/docs/specs/retro-adoption.md): when `adopt` writes, its event files and its input, for the effects and command rules and D-24.
