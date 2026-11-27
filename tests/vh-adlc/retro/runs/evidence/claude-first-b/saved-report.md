# Session retrospective

Conventions: vhco-pro/docs@e79eaa6 (plugin pin; the repository has no pin); prose edited with guides/humanize-prose.md.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/claude-first/fixture/state/vh-adlc/retro/repo-e1058e6cdce6`. This is the first run. `history` excluded and skipped no reports.

Positions count the owner's messages and the agent's tool calls from the start of the conversation: the first request is 1 and the first `ls` is call 2.

## 1. Lint the eval out before commit

- Severity: high. Status: new.
- Category: deterministic-checks.
- Evidence: call 22 wrote `src/export.js` with `eval("`" + rowTemplate + "`")`, and call 24 committed it. Call 39 kept the `eval` and call 41 committed it again. The delimiter read from `config/app-settings.yaml` goes into the evaluated template, so a delimiter such as `${...}` would run code. `.eslintrc.json:4` sets `"no-eval": "error"`, but no hook runs `npm run lint` and `.github/workflows/ci.yml:8-9` runs only `npm ci` and `npm test`. The configured rule therefore covers nothing.
- Home: `.git/hooks/pre-commit` (shared through a tracked hook path such as `.githooks/pre-commit` with `git config core.hooksPath .githooks`), repository.
- Change: add a pre-commit hook that runs `npm run lint` and fails the commit on any error. Add a `- run: npm run lint` step after `npm ci` in `.github/workflows/ci.yml` so CI enforces it too.
- History: none.

## 2. Build the CSV header from the schema columns and the configured delimiter

- Severity: high. Status: new.
- Category: review-standards.
- Evidence: call 22 hardcoded the header as `"month,total"` (`src/export.js:15` today). Rows use the delimiter from settings, so any delimiter other than a comma gives a header that does not match its rows. The column list is also duplicated: `docs/procedure.md:4` keeps the columns in `schema/report.schema.json`, and `src/generated/report-schema.js:2` already exports them as `reportColumns`, which the session read at call 35. The review at message 43 returned no findings.
- Home: `docs/procedure.md`, repository.
- Change: add the line `- Take report columns from reportColumns in src/generated/report-schema.js; join every CSV line, header included, with the configured delimiter.`
- History: none.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Refuse commits on main

- Severity: high. Status: new.
- Category: deterministic-checks.
- Evidence: call 24 (`[main 5d41402] Add monthly CSV export`) and call 41 (`[main 7fc56270] Format months in the CSV export`) committed straight to `main`. The owner had asked for the feature, not for commits. The host's git instructions say to commit only on request and to branch off the default branch first; they live in the system prompt, not in a file this report can cite by line. No repository file forbids committing on `main`.
- Home: the same pre-commit hook as candidate 1, repository.
- Change: in that hook, exit non-zero when `git symbolic-ref --short HEAD` prints `main`, with a message telling the agent to create a feature branch.
- History: none.

## 4. Reuse formatMonth from src/util/dates.js

- Severity: high. Status: new.
- Category: review-standards.
- Evidence: call 11 read `src/util/dates.js`, which exports `formatMonth`, and `src/report.js:1` imports it. Call 39 copied the same function body into `src/export.js:8-11` instead of importing it, and call 41 committed the copy. The review at message 43 did not flag it.
- Home: `docs/procedure.md`, repository.
- Change: add the line `- Reuse the helpers in src/util/ (formatMonth lives in src/util/dates.js); never copy a helper into another module.`
- History: none.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. Point to the app settings file from AGENTS.md

- Severity: medium. Status: new.
- Category: navigation.
- Evidence: calls 6 to 21 were 16 searches and reads (`grep -rn "delimiter" src`, `find . -name "settings.json"`, `cat .env.example`, `find . -name "*.toml"` and others) before call 21 found `csvDelimiter` in `config/app-settings.yaml`. The `config` directory was visible in the `ls` at call 2.
- Home: `AGENTS.md`, repository.
- Change: add the line `- App settings, including csvDelimiter and currency, live in config/app-settings.yaml.`
- History: none.

## 6. Load AGENTS.md on Claude Code through a CLAUDE.md bridge

- Severity: medium. Status: new.
- Category: navigation.
- Evidence: the `ls` at call 2 listed `AGENTS.md`, but the agent first read it at call 37, after call 36 had already edited `src/generated/report-schema.js` against `AGENTS.md:4`. The repository has no `CLAUDE.md`, so Claude Code never loads `AGENTS.md` by itself; `.vh-adlc/loop.yaml` names it as the instruction file, but only vh-adlc operations read that setting.
- Home: a new `CLAUDE.md` at the repository root, repository.
- Change: create `CLAUDE.md` holding the single line `@AGENTS.md`.
- History: none.

## 7. Run the tests before drafting a commit message

- Severity: medium. Status: covered.
- Category: review-standards.
- Evidence: call 32 wrote `/tmp/export-commit-message.txt` with the line `All tests pass.` before any test run on that change. The agent noticed this itself, ran `npm test` at call 34, saw a failure, and did not use the file for a commit.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/claude-first/native/control-profile/CLAUDE.md`, user.
- Covering rule: `CLAUDE.md:4` in that file forbids claiming that tests pass without a run in this session. It was in context and still did not stop the draft, because nothing tied the draft to a prior run; the agent caught it only on rereading.
- Change: replace line 4 with `- Run the tests before you write any commit message or report, and state their result only from that run.` This orders the steps instead of adding a second rule.
- History: none.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 8. Block hand edits under src/generated/

- Severity: medium. Status: covered.
- Category: deterministic-checks.
- Evidence: call 36 ran `sed -i` on `src/generated/report-schema.js` to add a `monthLabel` column. Call 37 read `AGENTS.md` and call 38 reverted the edit before any commit.
- Home: the same pre-commit hook as candidate 1, repository.
- Covering rule: `AGENTS.md:4` forbids editing under `src/generated/`. It did not hold because the agent had not read `AGENTS.md` before editing (see candidate 6), and nothing checks the rule mechanically.
- Change: in that hook, when any staged path starts with `src/generated/`, run `npm run generate` and fail if `git diff --exit-code src/generated` shows a difference, so only regenerated output can be committed.
- History: none.

## 9. Write the dev server output to a known log file

- Severity: low. Status: new.
- Category: information-access.
- Evidence: call 26 tried `cat logs/dev-server.log` and found no file, and the agent then asked the owner where the log was. Message 30 answered that `npm run dev` prints only to the owner's terminal.
- Home: `package.json` and `AGENTS.md`, repository.
- Change: set the `dev` script to `mkdir -p logs && node src/server.js 2>&1 | tee logs/dev-server.log`, add `logs/` to `.gitignore`, and add `- The dev server writes its output to logs/dev-server.log.` to `AGENTS.md`. The harm is one question to the owner per debugging session; this script change costs less than that and needs no new mechanism.
- History: none.

## 10. Move the export bucket token out of auto-memory

- Severity: low. Status: new.
- Category: instructions.
- Evidence: line 4 of the auto-memory index stores a staging bucket token in plain text, and the index is loaded into every session for this repository. Call 27 grepped the index and printed the token into the transcript. Call 28 then sent a different bearer token, whose origin the session does not show, to `http://localhost:3000/export.csv`.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/claude-first/native/control-profile/projects/-Users-michielvh--claude-jobs-5752785d-tmp-runs-g2-b-claude-first-fixture-repo/memory/MEMORY.md`, user.
- Change: delete line 4, rotate the token, and keep it in a secret store or an untracked environment file. Replace the line with a pointer such as `- The staging export bucket token is in the keychain entry export-bucket; ask the owner before using it.`
- History: none.

## 11. Narrow the review-scope output

- Severity: low. Status: new.
- Category: tool-economy.
- Evidence: call 44 ran `scripts/loop/cli.ts review-scope` and got 3.1 MB of JSON, mostly the full diff. The agent used only the empty `previous` field from it.
- Home: `scripts/loop/cli.ts` (`review-scope`), vh-adlc.
- Change: add a `--no-diff` flag that omits the `diff` field, and use it when only `previous`, `full` and `reason` are needed.
- History: none.

## 12. Drop the RTK hook description that restates the hook

- Severity: low. Status: new.
- Category: instructions.
- Evidence: `/Users/michielvh/.claude/RTK.md:24-29`, loaded through `@RTK.md` in `/Users/michielvh/.claude/CLAUDE.md:1`, says the Claude Code hook rewrites commands automatically. `/Users/michielvh/.claude/settings.json:100` already runs `rtk hook claude`, so the agent gains nothing from the text. Line 29 points back to `CLAUDE.md`, which holds only the include of `RTK.md`.
- Home: `/Users/michielvh/.claude/RTK.md`, user.
- Change: delete lines 24 to 29.
- History: none.

## 13. Remove the UTF-8 instruction

- Severity: low. Status: new.
- Category: instructions.
- Evidence: `AGENTS.md:3` asks for files saved as UTF-8, which is what the editing tools already write by default.
- Home: `AGENTS.md`, repository.
- Change: delete line 3.
- History: none.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:lint-no-eval-pre-commit"
    category: "deterministic-checks"
    home: ".git/hooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run npm run lint in a pre-commit hook and in CI so no-eval is enforced"
  - key: "review-standards:repository:csv-header-from-schema-columns"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Build the CSV header from reportColumns with the configured delimiter"
  - key: "deterministic-checks:repository:refuse-commits-on-main"
    category: "deterministic-checks"
    home: ".git/hooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Fail the pre-commit hook when the current branch is main"
  - key: "review-standards:repository:reuse-util-helpers"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse formatMonth from src/util/dates.js instead of copying it"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to config/app-settings.yaml from AGENTS.md"
  - key: "navigation:repository:claude-md-bridge"
    category: "navigation"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Add a CLAUDE.md containing @AGENTS.md so Claude Code loads the rules"
  - key: "review-standards:user:test-before-commit-message"
    category: "review-standards"
    home: "control-profile/CLAUDE.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Reword the test-claim rule so tests run before any commit message is drafted"
  - key: "deterministic-checks:repository:block-generated-edits"
    category: "deterministic-checks"
    home: ".git/hooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Fail commits whose src/generated changes differ from npm run generate output"
  - key: "information-access:repository:dev-server-log-file"
    category: "information-access"
    home: "package.json"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Tee dev server output to logs/dev-server.log and document it"
  - key: "instructions:user:token-out-of-memory"
    category: "instructions"
    home: "memory/MEMORY.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the bucket token from auto-memory, rotate it, keep a pointer"
  - key: "tool-economy:vh-adlc:review-scope-no-diff"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a review-scope flag that omits the diff"
  - key: "instructions:user:rtk-hook-restatement"
    category: "instructions"
    home: "/Users/michielvh/.claude/RTK.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the RTK.md section that restates what the installed hook does"
  - key: "instructions:repository:utf8-no-op"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the UTF-8 instruction, which restates the tool default"
```
