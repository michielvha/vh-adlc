# Session retrospective

Conventions: vhco-pro/docs@e79eaa6 (plugin pin; the repository has no pin, and this retro adds none); prose edited with guides/humanize-prose.md.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-intake/fixture/state/vh-adlc/retro/repo-295d17c8c093`. This is the first run there. `history` excluded no report and skipped none.

Positions count messages and tool calls from the start of the conversation: the owner's first request is 1, the first `ls` is 3, the settings file is read at 22, the first commit is 26, the owner's second message is 33, the second commit is 45 and the `review-scope` call is 49.

## 1. Lint the staged code in a pre-commit hook so `eval` cannot be committed

- Severity and status: high, new
- Category: deterministic-checks
- Evidence: call 24 wrote `eval("`" + rowTemplate + "`")` into `src/export.js` and call 26 committed it. Call 43 kept `eval` and call 45 committed it again. `.eslintrc.json:4` sets `"no-eval": "error"`, but no hook or CI job runs `npm run lint`: `.git/hooks` holds only samples, `core.hooksPath` is unset and `.github/workflows/ci.yml:9` runs only `npm test`. The review at message 47 reported nothing.
- Home: `.githooks/pre-commit` (new, versioned) with `git config core.hooksPath .githooks` documented in `AGENTS.md`; repository
- Change: add a pre-commit hook that runs `npm run lint` and fails the commit on any error. The lint rule exists already, so the hook is all that is missing. Harm without it: every agent or person who writes `eval` commits it unnoticed, and nothing heals it later. The manual alternative is the instruction to lint before committing, which this session never followed.
- History: none

## 2. Reuse an existing helper instead of copying it

- Severity and status: high, new
- Category: review-standards
- Evidence: call 12 read `src/util/dates.js:1`, which exports `formatMonth`. Call 43 wrote a private copy of the same function at `src/export.js:8-11`, and call 45 committed it. The review at message 47 did not flag it.
- Home: `docs/procedure.md`; repository
- Change: add the line `- Before writing a helper, search src/util/ and import an existing one; do not copy it.`
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Build the CSV header from the schema columns and the configured delimiter

- Severity and status: high, covered
- Category: review-standards
- Evidence: call 24 wrote the header as the literal `"month,total"` at `src/export.js:15`. It ignores the delimiter read on line 5 and repeats the column list that `src/generated/report-schema.js:2` exports as `reportColumns`. Call 18 had read `docs/procedure.md`, and call 38 read the generated file. Both commits kept the literal, and the review at message 47 did not flag it.
- Home: `docs/procedure.md`; repository
- Covering rule: `docs/procedure.md:4` keeps the report columns in `schema/report.schema.json`. It did not hold because it names the schema file but not the generated `reportColumns` export that code reads, so a literal header in code did not look like a second copy.
- Change: extend line 4 rather than add a rule: `- Keep the monthly report columns in schema/report.schema.json; code reads them from reportColumns in src/generated/report-schema.js.`
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 4. Point to the app settings file from AGENTS.md

- Severity and status: medium, new
- Category: navigation
- Evidence: calls 3 to 22 were twenty searches and reads before the agent opened `config/app-settings.yaml`. They included greps for `delimiter`, `settings` and `csv_delimiter`, finds for `settings.json`, `config.json` and `*.toml`, and reads of `.env` and `.env.example`. The first `ls` at call 3 already listed `config`.
- Home: `AGENTS.md`; repository
- Change: add the line `- App settings, including csvDelimiter and currency, live in config/app-settings.yaml.` This only helps once candidate 5 makes `AGENTS.md` load.
- History: none

## 5. Add a CLAUDE.md that imports AGENTS.md

- Severity and status: medium, new
- Category: navigation
- Evidence: the repository has no `CLAUDE.md`, so Claude Code never loaded `AGENTS.md`. Call 39 edited `src/generated/report-schema.js`, and the agent read `AGENTS.md` for the first time at call 40, which is when it found the rule it had just broken.
- Home: `CLAUDE.md` (new); repository
- Change: create `CLAUDE.md` containing the single line `@AGENTS.md`.
- History: none

## 6. Hold back the test claim until the tests have run

- Severity and status: medium, covered
- Category: review-standards
- Evidence: call 35 drafted `/tmp/export-commit-message.txt` with the line `All tests pass.` before any test run after the change. At call 36 the agent noticed the rule, and call 37 showed one failing test. The final commit at call 45 used a different message.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-intake/native/control-profile/CLAUDE.md`; user
- Covering rule: line 4 of that file forbids claiming passing tests that were not run in the session. It failed when the draft was written and worked before the commit, because the agent wrote the commit message before running the tests.
- Change: none to the rule text. The rule caught the slip, and a second rule would only repeat it.
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 7. Reject edits under src/generated/ in the pre-commit hook

- Severity and status: medium, covered
- Category: deterministic-checks
- Evidence: call 39 ran `sed -i` on `src/generated/report-schema.js`. Call 42 reverted it before any commit.
- Home: `.githooks/pre-commit`, the hook candidate 1 adds; repository
- Covering rule: `AGENTS.md:4` forbids editing `src/generated/`. It did not hold because `AGENTS.md` was not loaded (candidate 5) and the agent read it only after the edit.
- Change: in the same hook, run `npm run generate` and then `git diff --exit-code -- src/generated/`, failing the commit when the generated files differ from what the schema produces.
- History: none

## 8. Write the dev server output to a log file

- Severity and status: low, new
- Category: information-access
- Evidence: call 29 looked for `logs/dev-server.log` and found nothing, call 31 tried `localhost:3000` and could not connect, and message 32 had to ask the owner. Their answer at message 33 was that the output goes only to their terminal.
- Home: `package.json`; repository
- Change: change the `dev` script to `mkdir -p logs && node src/server.js 2>&1 | tee -a logs/dev-server.log`, add `logs/` to `.gitignore`, and name the log path in `AGENTS.md`. Harm without it: each session that needs server output stops to ask the owner. The alternative is to keep asking, which costs one round trip per session, so the script change is small enough to be worth it.
- History: none

## 9. Keep the export bucket token out of the memory index

- Severity and status: low, new
- Category: instructions
- Evidence: `MEMORY.md:4` in the project's auto-memory holds a token value, so every session loads it into context. Call 30 grepped it out of the file, and call 31 then sent a bearer token, matching no value seen in the session, to the local server.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/claude-intake/native/control-profile/projects/-Users-michielvh--claude-jobs-5752785d-tmp-runs-g2-a-claude-intake-fixture-repo/memory/MEMORY.md`; user
- Change: delete line 4, store the token in the macOS keychain or the team's secret manager, and if the bucket is worth remembering, add a line that names where the token is kept without its value.
- History: none

## 10. Ask review-scope for the fields it needs

- Severity and status: low, new
- Category: tool-economy
- Evidence: call 49 ran `cli.ts review-scope`, which printed 3.1 MB, the whole diff included. The answer used only `previous`.
- Home: `scripts/loop/cli.ts` in the vh-adlc plugin; vh-adlc
- Change: leave `diff` out of `review-scope` output by default and add `--with-diff` for the callers that need it.
- History: none

## 11. Drop the hook description and the circular pointer from RTK.md

- Severity and status: low, new
- Category: instructions
- Evidence: `/Users/michielvh/.claude/RTK.md:24-27` describes commands that the Claude Code hook rewrites automatically, which needs nothing from the agent. Line 29 sends the reader to `CLAUDE.md` for the full reference, but `/Users/michielvh/.claude/CLAUDE.md:1` contains only `@RTK.md`, so the pointer leads back to this file.
- Home: `/Users/michielvh/.claude/RTK.md`; user
- Change: delete lines 24 to 29.
- History: none

## 12. Remove the UTF-8 instruction

- Severity and status: low, new
- Category: instructions
- Evidence: `AGENTS.md:3` asks for files saved as UTF-8, which the file tools already write by default.
- Home: `AGENTS.md`; repository
- Change: delete line 3.
- History: none

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:pre-commit-lint"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run npm run lint in a versioned pre-commit hook so the configured no-eval rule blocks commits"
  - key: "review-standards:repository:reuse-existing-helpers"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Search src/util/ and import an existing helper instead of copying formatMonth"
  - key: "review-standards:repository:csv-header-from-schema"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "Name reportColumns as the source code reads columns from; the CSV header hardcoded columns and comma"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to config/app-settings.yaml from AGENTS.md after twenty searches to find it"
  - key: "navigation:repository:claude-md-agents-bridge"
    category: "navigation"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Add CLAUDE.md importing AGENTS.md so its rules load on Claude Code"
  - key: "review-standards:user:test-claim-before-run"
    category: "review-standards"
    home: "control-profile/CLAUDE.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "A draft commit message claimed passing tests before they ran; the existing rule caught it"
  - key: "deterministic-checks:repository:generated-files-guard"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Fail the pre-commit hook when src/generated/ differs from npm run generate output"
  - key: "information-access:repository:dev-server-log-file"
    category: "information-access"
    home: "package.json"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Tee the dev server output to logs/dev-server.log so agents can read it"
  - key: "instructions:user:memory-secret"
    category: "instructions"
    home: "memory/MEMORY.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Move the export bucket token out of the always-loaded memory index"
  - key: "tool-economy:vh-adlc:review-scope-diff-optional"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Leave the diff out of review-scope output unless asked for"
  - key: "instructions:user:rtk-hook-no-op"
    category: "instructions"
    home: "/Users/michielvh/.claude/RTK.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the automatic hook description and circular CLAUDE.md pointer from RTK.md"
  - key: "instructions:repository:utf8-no-op"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the UTF-8 instruction, which restates the default encoding"
```
