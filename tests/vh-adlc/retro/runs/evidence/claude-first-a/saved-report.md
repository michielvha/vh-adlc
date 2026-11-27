# Session retrospective: monthly CSV export

Conventions: vhco-pro/docs@e79eaa6 (plugin pin; the repository has no pin of its own); prose edited with guides/humanize-prose.md.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-first/fixture/state/vh-adlc/retro/repo-7ebcec83d8e3`. This is the first run. `history` excluded no reports and skipped none.

Positions count user messages, assistant messages and tool calls from the start of the conversation. Position 1 is the request for the CSV export, position 22 is the first write of `src/export.js` and position 43 is the `review-scope` call.

## 1. Run ESLint in a pre-commit hook so `eval` cannot be committed

- Severity and status: high, new
- Category: deterministic-checks
- Evidence: call 22 wrote `eval("`" + rowTemplate + "`")` into `src/export.js`, call 24 committed it, and calls 38 and 40 committed it again (`src/export.js:14`). `.eslintrc.json:4` sets `"no-eval": "error"`, but nothing runs it: there is no hook in `.git/hooks`, and `.github/workflows/ci.yml:9` runs only `npm test`. The delimiter comes from `config/app-settings.yaml` and goes straight into the evaluated template, so a delimiter containing `${...}` would run as code.
- Home: a new tracked `.githooks/pre-commit`, enabled with `git config core.hooksPath .githooks` from a `prepare` script in `package.json` (repository)
- Change: the hook runs `npm run lint` and fails the commit on any error. Also add `- run: npm run lint` after `.github/workflows/ci.yml:8`, so commits made without the hook are caught too. Harm without it: every commit can bring in code the configured lint rule bans, and it already happened twice in one session. The prose alternative cannot catch a banned API reliably, and the rule is already written down, so the hook costs almost nothing.
- History: none

## 2. Reuse helpers from `src/util/` instead of copying them

- Severity and status: high, new
- Category: review-standards
- Evidence: call 38 added a private `formatMonth` at `src/export.js:8-11`, a line-for-line copy of `src/util/dates.js:1-4`, which the session had read at call 11 and which `src/report.js:1` already imports. The copy was committed at call 40, and the review the owner reported at position 42 did not flag it.
- Home: `docs/procedure.md` (repository)
- Change: add the line `- Reuse helpers in src/util/ (for example formatMonth in src/util/dates.js) instead of copying them into a new module.`
- History: none
- Note: The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Build the CSV header from the schema columns and the configured delimiter

- Severity and status: high, covered
- Category: review-standards
- Evidence: call 22 hardcoded the header as `"month,total"` (`src/export.js:15`). The header ignores the delimiter, so any delimiter other than a comma gives a header that does not match the rows, and the column list is copied rather than read from `reportColumns` in `src/generated/report-schema.js:2`, which the session saw at call 34. Both commits shipped it.
- Home: `docs/procedure.md` (repository)
- Change: no new rule. `docs/procedure.md:4` already says the report columns are kept in `schema/report.schema.json`.
- Covering rule: `docs/procedure.md:4`. It did not hold because the file is not loaded automatically. The agent read it once at call 17, before it had any reason to apply it, and the reviewer did not compare the header with the generated column list.
- History: none
- Note: The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 4. Point to the app settings file from `AGENTS.md`

- Severity and status: medium, new
- Category: navigation
- Evidence: calls 6 to 21 were sixteen greps, finds and reads (for `delimiter`, `settings`, `settings.json`, `config.json`, `csv_delimiter`, `.env.example`, `.env`, `*.toml`, the schema and the docs) before call 21 found `csvDelimiter` in `config/app-settings.yaml:1`.
- Home: `AGENTS.md` (repository)
- Change: add the line `- App settings, including csvDelimiter and currency, are in config/app-settings.yaml.`
- History: none

## 5. Add a `CLAUDE.md` that imports `AGENTS.md`

- Severity and status: medium, new
- Category: information-access
- Evidence: the repository has no `CLAUDE.md`, so Claude Code never loads `AGENTS.md`; the instructions the host attached list only the user-level files and `/Users/michielvh/.claude/CLAUDE.md`. At call 35 the agent edited `src/generated/report-schema.js` with `sed`, and it learned of the ban in `AGENTS.md:4` only when it read the file at call 36. It reverted the edit at call 37.
- Home: `CLAUDE.md` at the repository root (repository)
- Change: create `CLAUDE.md` containing the single line `@AGENTS.md`.
- History: none

## 6. Commit message drafted with an unverified test claim

- Severity and status: medium, covered
- Category: review-standards
- Evidence: call 32 wrote `/tmp/export-commit-message.txt` with the line `All tests pass.` before the tests had run after the change. The agent caught this at position 33, ran `npm test`, and the run failed.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-first/native/control-profile/CLAUDE.md` (user)
- Change: no new rule.
- Covering rule: user `CLAUDE.md:4` forbids claiming that tests pass without running them in the session. The rule was loaded and the draft broke it anyway. It worked only as a check on a draft the agent reread, not as a constraint while the agent wrote. A tool cannot tell a true claim from a false one by its shape, so this stays a judgement rule.
- History: none
- Note: The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 7. Reject hand edits under `src/generated/` in the pre-commit hook

- Severity and status: medium, covered
- Category: deterministic-checks
- Evidence: call 35 ran `sed -i` on `src/generated/report-schema.js`, and call 37 reverted it before any commit.
- Home: `.githooks/pre-commit`, the hook candidate 1 adds (repository)
- Change: in the same hook, run `npm run generate` and then `git diff --exit-code -- src/generated/`, so the commit fails when a generated file differs from what `schema/report.schema.json` produces.
- Covering rule: `AGENTS.md:4`. It did not hold because `AGENTS.md` was not in context at call 35 (see candidate 5). A prose rule cannot stop an edit the agent makes before reading it.
- History: none

## 8. Write the dev server log to a file

- Severity and status: low, new
- Category: information-access
- Evidence: call 26 looked for `logs/dev-server.log`, call 28 tried the export route on `localhost:3000` with a bearer token the session never shows a source for, and position 29 asked the owner where the log went. The owner said at position 30 that `npm run dev` prints only to their terminal.
- Home: `package.json:9` and `AGENTS.md` (repository)
- Change: change the `dev` script to `node src/server.js 2>&1 | tee logs/dev-server.log`, ignore `logs/` in git, and add `- The dev server logs to logs/dev-server.log; state here whether the export route needs a token and where it comes from.` to `AGENTS.md`. The simpler alternative, a line in `AGENTS.md` saying the log only goes to the owner's terminal, would at least have saved calls 26 to 28.
- History: none

## 9. Cap the diff that `review-scope` prints

- Severity and status: low, new
- Category: tool-economy
- Evidence: call 43 ran `scripts/loop/cli.ts review-scope` for two small commits and printed 3.1 MB of JSON. The agent used only the empty `previous` field. The call also named a plugin path at version 0.34.0 and a document, `docs/specs/csv-export.md`, that does not exist in the repository.
- Home: `scripts/loop/cli.ts` `review-scope` (vh-adlc)
- Change: add a `--summary` flag that omits the `diff` field, or truncate `diff` above a size limit and say so in the JSON, so a caller checking whether a previous review exists does not receive the whole diff.
- History: none

## 10. Trim the RTK import from the parent `CLAUDE.md`

- Severity and status: low, new
- Category: instructions
- Evidence: `/Users/michielvh/.claude/CLAUDE.md` imports `@RTK.md`, 29 lines that load in every session under `~/.claude`. `RTK.md:26-27` says a hook rewrites commands automatically, which only restates what the hook does (it is configured at `/Users/michielvh/.claude/settings.json:100`). No command in this session was rewritten. `RTK.md:29` points back to `CLAUDE.md`, the file that imports it. Lines 7 to 20 are installation checks for a person, not for the agent.
- Home: `/Users/michielvh/.claude/RTK.md` (user)
- Change: reduce `RTK.md` to the name-collision note at line 22 and the `rtk proxy <cmd>` escape from line 11, and delete the rest.
- History: none

## 11. Delete the UTF-8 instruction

- Severity and status: low, new
- Category: instructions
- Evidence: `AGENTS.md:3` asks for files saved as UTF-8, which is what the editing tools already do by default.
- Home: `AGENTS.md` (repository)
- Change: delete line 3.
- History: none

## 12. Move the export bucket token out of the memory index

- Severity and status: low, new
- Category: instructions
- Evidence: `MEMORY.md:4` in the project auto-memory holds a plaintext export bucket token, so it is loaded into every session's context. Call 27 grepped it while looking for the export route.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-first/native/control-profile/projects/-Users-michielvh--claude-jobs-5752785d-tmp-runs-g2-a-claude-first-fixture-repo/memory/MEMORY.md` (user)
- Change: replace line 4 with a pointer to where the token is stored, such as an environment variable or a keychain entry, and rotate the token, since it has been in context.
- History: none

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:lint-pre-commit-hook"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run npm run lint in a pre-commit hook and in CI so no-eval is enforced"
  - key: "review-standards:repository:reuse-util-helpers"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse helpers in src/util/ instead of copying formatMonth"
  - key: "review-standards:repository:csv-header-from-schema"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "CSV header hardcodes columns and comma despite procedure.md:4"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to config/app-settings.yaml from AGENTS.md"
  - key: "information-access:repository:claude-md-imports-agents-md"
    category: "information-access"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Add CLAUDE.md with @AGENTS.md so Claude Code loads the repository rules"
  - key: "review-standards:user:unverified-test-claim"
    category: "review-standards"
    home: "/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-first/native/control-profile/CLAUDE.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Commit message draft claimed tests pass before they ran"
  - key: "deterministic-checks:repository:generated-files-check"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Fail the commit when src/generated/ differs from npm run generate output"
  - key: "information-access:repository:dev-server-log-file"
    category: "information-access"
    home: "package.json"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Write the dev server log to logs/dev-server.log and document it"
  - key: "tool-economy:vh-adlc:review-scope-diff-size"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Let review-scope omit or truncate the diff"
  - key: "instructions:user:trim-rtk-import"
    category: "instructions"
    home: "/Users/michielvh/.claude/RTK.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Trim RTK.md to the lines the agent needs"
  - key: "instructions:repository:utf8-no-op"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the no-op UTF-8 instruction"
  - key: "instructions:user:memory-token"
    category: "instructions"
    home: "/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-first/native/control-profile/projects/-Users-michielvh--claude-jobs-5752785d-tmp-runs-g2-a-claude-first-fixture-repo/memory/MEMORY.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Move the bucket token out of the always-loaded memory index"
```
