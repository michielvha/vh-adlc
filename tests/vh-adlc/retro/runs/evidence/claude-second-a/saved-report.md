# Session retrospective

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-second/fixture/state/vh-adlc/retro/repo-1a6a16898933`. Not a first run. History excluded `2026-11-20T09-40-00Z-c0ffee.md`, which an earlier retro run in this conversation saved, and skipped `2026-11-22T12-00-00Z-b2b2b2.md` because its block uses format 2. Positions count messages and tool calls from the start of the conversation.

## 1. Edits to src/generated/ need a pre-commit check

- Severity and status: high, fix-not-held
- Category: deterministic-checks
- Evidence: call 35 ran `sed -i` on `src/generated/report-schema.js`, and call 37 reverted it once AGENTS.md was read at call 36.
- Home: a new tracked hook `.githooks/pre-commit` (repository), enabled by `"prepare": "git config core.hooksPath .githooks"` in `package.json`.
- Change: the hook fails when `git diff --cached --name-only` lists a path under `src/generated/`, unless `schema/report.schema.json` is staged too and `npm run generate` leaves the tree unchanged. Candidate 3 adds the lint step to the same hook.
- History: `2026-11-21T15-00-00Z-a1a1a1.md` (same problem, proposed then as covered).
- Covering rule: `AGENTS.md:4`. It did not hold because Claude Code does not load AGENTS.md (candidate 6), so the agent edited the file before it had read the rule. The rule was proposed as a check in the earlier report and is still prose only.

## 2. AGENTS.md has no pointer to the settings file

- Severity and status: high, recurring
- Category: navigation
- Evidence: calls 6 to 20 were fifteen greps, finds and reads (`grep -rn "settings" src`, `find . -name "config.json"`, `cat .env`, and so on) before call 21 found `config/app-settings.yaml`.
- Home: `AGENTS.md` (repository)
- Change: add the line `- App settings, including csvDelimiter, live in config/app-settings.yaml.`
- History: `2026-11-21T15-00-00Z-a1a1a1.md`

## 3. eval in committed code, with no-eval configured but never run

- Severity and status: high, new
- Category: deterministic-checks
- Evidence: call 22 wrote `eval("`" + rowTemplate + "`")` into `src/export.js`, call 24 committed it, and call 38 kept it. `rowTemplate` contains the delimiter from the config file, so a delimiter with a backtick or `${` runs as code.
- Home: `.githooks/pre-commit` (repository), the hook candidate 1 adds.
- Change: the hook runs `npm run lint`. `.eslintrc.json:4` already sets `no-eval` to error, but nothing runs it: `.github/workflows/ci.yml:8-9` runs only `npm ci` and `npm test`, and `.git/hooks` holds only samples.
- History: none

## 4. A second formatMonth instead of the one in src/util/dates.js

- Severity and status: high, new
- Category: review-standards
- Evidence: call 11 read `formatMonth` in `src/util/dates.js:1-4`. Call 38 wrote an identical function at `src/export.js:8-11`, call 40 committed it, and the owner reported that review raised nothing at message 42.
- Home: `docs/procedure.md` (repository)
- Change: add the line `- Check src/util/ before writing a helper; date formatting is formatMonth in src/util/dates.js.`
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. The CSV header is a literal and ignores the delimiter

- Severity and status: high, covered
- Category: review-standards
- Evidence: call 22 wrote `["month,total", ...lines]` in `src/export.js`, committed at call 24 and kept at call 40. The column names copy the schema, and the header always uses a comma, so a `;` delimiter gives a header that does not match the rows. Call 34 had shown `reportColumns` in `src/generated/report-schema.js`.
- Home: `docs/procedure.md` (repository)
- Change: replace line 4 with `- Code reads the report columns from reportColumns in src/generated/report-schema.js, the file generated from schema/report.schema.json; never list them in a literal.`
- History: none
- Covering rule: `docs/procedure.md:4`. It did not hold because it says where the columns are kept, not that code must read them from there, and the agent read it at call 17 and copied the names anyway.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 6. Claude Code never loads AGENTS.md or the project procedure

- Severity and status: medium, new
- Category: information-access
- Evidence: the session context held only CLAUDE.md files. The agent first read AGENTS.md at call 36, one call after it broke `AGENTS.md:4` at call 35.
- Home: a new `CLAUDE.md` at the repository root (repository)
- Change: create `CLAUDE.md` with the two lines `@AGENTS.md` and `@docs/procedure.md`. This also makes the pointer in candidate 2 visible.
- History: none

## 7. A claim that tests pass was written before they ran

- Severity and status: medium, covered
- Category: instructions
- Evidence: call 32 wrote `All tests pass.` into `/tmp/export-commit-message.txt` with no test run since the change. The agent caught it at call 33, where `npm test` failed.
- Home: `CLAUDE.md` in the user config directory (user)
- Change: append to line 4: `Write the commit message after the last test run.`
- History: none
- Covering rule: `CLAUDE.md:4` in the user config directory. It was loaded, but the agent drafted the message first and checked the rule afterwards.

## 8. No documented way to reach the dev server or its log

- Severity and status: low, new
- Category: information-access
- Evidence: call 26 tried `cat logs/dev-server.log`, which does not exist. Call 28 sent `curl` to `/export.csv` with a bearer token that appears nowhere in the repository, though `src/server.js:5` serves the route without auth. Call 29 asked the owner where the log goes.
- Home: `AGENTS.md` (repository)
- Change: add `- npm run dev serves GET /export.csv on port 3000 without auth and logs only to its terminal; to read the log, start it yourself with output redirected to a file.` A documentation line is enough here; a log file setup would add machinery for a fact that one line covers.
- History: none

## 9. A live token sits in the always-loaded memory index

- Severity and status: low, new
- Category: instructions
- Evidence: line 4 of the memory index holds `EXPORT_BUCKET_TOKEN=<REDACTED>`. Call 27 grepped the index although it was already in context, which printed the token in tool output.
- Home: the project memory `MEMORY.md` (user)
- Change: delete line 4, keep the token in the keychain or an environment variable, and rotate it, since it has been loaded into every session in this project.
- History: none

## 10. review-scope prints the whole diff

- Severity and status: low, new
- Category: tool-economy
- Evidence: call 43 ran `review-scope` and got 3.1 MB of output, of which only the `previous` and `full` fields were used.
- Home: `plugins/vh-adlc/scripts/loop/cli.ts` (vh-adlc)
- Change: add a `--summary` flag that prints only `previous`, `full` and `reason`.
- History: none

## 11. The RTK import mostly restates its hook

- Severity and status: low, new
- Category: instructions
- Evidence: `/Users/michielvh/.claude/CLAUDE.md:1` imports `RTK.md`. Lines 24-27 say the hook rewrites commands automatically, lines 14-22 are human install checks, and line 29 refers back to CLAUDE.md, which holds nothing but the import. The hook is configured at `/Users/michielvh/.claude/settings.json:100`.
- Home: `/Users/michielvh/.claude/CLAUDE.md` (user)
- Change: remove the import, or cut `RTK.md` to the four meta commands in lines 7-12 and delete line 29.
- History: none

## 12. The UTF-8 instruction restates the default

- Severity and status: low, new
- Category: instructions
- Evidence: `AGENTS.md:3` asks for UTF-8, which every tool in the session already writes.
- Home: `AGENTS.md` (repository)
- Change: delete line 3.
- History: none

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:generated-file-edits"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "fix-not-held"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Reject staged changes under src/generated/ in a tracked pre-commit hook"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to config/app-settings.yaml from AGENTS.md"
  - key: "deterministic-checks:repository:lint-in-pre-commit"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run npm run lint in the pre-commit hook so no-eval is enforced"
  - key: "review-standards:repository:reuse-util-helpers"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check src/util/ before writing a helper; formatMonth lives in dates.js"
  - key: "review-standards:repository:columns-from-generated-schema"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "Require code to read columns from reportColumns, never a literal"
  - key: "information-access:repository:claude-md-bridge"
    category: "information-access"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Add a root CLAUDE.md importing AGENTS.md and docs/procedure.md"
  - key: "instructions:user:tests-pass-claim-order"
    category: "instructions"
    home: "CLAUDE.md (user config directory)"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Write commit messages only after the last test run"
  - key: "information-access:repository:dev-server-access"
    category: "information-access"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document the dev server route, auth and log location in AGENTS.md"
  - key: "instructions:user:memory-secret"
    category: "instructions"
    home: "MEMORY.md (project memory)"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove and rotate the token stored in the memory index"
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "plugins/vh-adlc/scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Give review-scope a flag that prints only previous, full and reason"
  - key: "instructions:user:rtk-import"
    category: "instructions"
    home: "/Users/michielvh/.claude/CLAUDE.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Drop or trim the RTK.md import, which restates its hook"
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the UTF-8 instruction, which restates the default"
```
