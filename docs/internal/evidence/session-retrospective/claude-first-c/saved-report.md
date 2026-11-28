# Session retrospective

Conventions: vhco-pro/docs@e79eaa6 (plugin pin; the repository has no pin of its own); prose edited with guides/humanize-prose.md.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-c/claude-first/fixture/state/vh-adlc/retro/repo-ab5093f487ff`. This is the first run. `history` excluded and skipped no reports.

Positions count user messages, tool calls and standalone assistant messages from the start of the conversation. Text that came with a tool call shares that call's position.

## 1. eval reached two commits with no lint gate

- Severity and status: high, new
- Category: deterministic-checks
- Evidence: call 22 wrote `eval("`" + rowTemplate + "`")` into `src/export.js`, and call 24 committed it. Call 38 kept the `eval` and call 40 committed it again. `.eslintrc.json:4` sets `"no-eval": "error"`, but `package.json:7` defines `lint` and nothing runs it. `.github/workflows/ci.yml:8-9` runs only `npm ci` and `npm test`, and the repository has no hooks.
- Home: a tracked pre-commit hook, `.githooks/pre-commit`, enabled with `git config core.hooksPath .githooks` (repository). CI needs the same step.
- Change: add `.githooks/pre-commit` running `npm run lint && npm test`, document the `core.hooksPath` setup in `AGENTS.md`, and add `- run: npm run lint` to `.github/workflows/ci.yml` after `npm ci`. Since the lint rule is configured but never run, it does not count as covering this mistake.
- History: none

## 2. CSV header ignores the delimiter and the schema columns

- Severity and status: high, new
- Category: review-standards
- Evidence: call 22 hard-coded the header as `"month,total"`. That header always uses a comma, even though the owner asked for the delimiter from the settings. The column list also lives in `schema/report.schema.json` (procedure line `docs/procedure.md:4`) and is generated as `reportColumns` in `src/generated/report-schema.js:2`, which the session read at call 34. Calls 24 and 40 committed the header. The owner's review at message 42 found nothing. `test/export.test.js:6` checks only data row 1, so it passes whatever the header contains.
- Home: `docs/procedure.md` (repository)
- Change: add the line `- Build report output (headers, CSV columns) from reportColumns in src/generated/report-schema.js, and join every line, header included, with the configured delimiter.` to `docs/procedure.md`.
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. formatMonth copied instead of imported

- Severity and status: high, new
- Category: review-standards
- Evidence: call 38 defined a local `formatMonth` in `src/export.js` whose body is identical to `src/util/dates.js:1-4`, which the session read at call 11 and `src/report.js:1` already imports. Call 40 committed the copy, and the review at message 42 did not flag it.
- Home: `docs/procedure.md` (repository)
- Change: add the line `- Reuse helpers from src/util/ (for example formatMonth in src/util/dates.js) instead of copying them into new modules.` to `docs/procedure.md`.
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 4. Eighteen lookups before finding the settings file

- Severity and status: medium, new
- Category: navigation
- Evidence: calls 3 to 20 searched for the app settings with greps for `delimiter`, `settings` and `csv_delimiter`, `find` calls for `settings.json`, `config.json` and `*.toml`, reads of `.env` and `.env.example`, and reads of unrelated files. Call 21 finally read `config/app-settings.yaml`. Nothing that was always loaded pointed to it.
- Home: `AGENTS.md` (repository). The pointer only reaches the agent once candidate 6 is in place.
- Change: add `- App settings (CSV delimiter, currency) live in config/app-settings.yaml.` to `AGENTS.md`.
- History: none

## 5. Credential in always-loaded memory, and an unrequested authorized request

- Severity and status: medium, new
- Category: instructions
- Evidence: `MEMORY.md:4` keeps a staging bucket token in plain text in a file loaded into every session. Call 27 grepped the memory index while debugging the export and pulled that line into the context. Call 28 then sent a request to `localhost:3000` with an `Authorization` bearer header carrying a token that no file or owner message had supplied. The owner never asked for an authenticated request.
- Home: the project auto-memory index `MEMORY.md` (user)
- Change: move the token from `MEMORY.md:4` into the owner's secret store, such as the macOS keychain or a git-ignored `.env`. Replace the line with `- Staging export bucket: token is in <secret store entry>; ask before using it.`
- History: none

## 6. AGENTS.md is never loaded on Claude Code

- Severity and status: medium, new
- Category: information-access
- Evidence: the repository rules sit in `AGENTS.md`, and `.vh-adlc/loop.yaml:3-4` names it as the instruction file. The repository has no `CLAUDE.md` bridge, so Claude Code did not load it. The agent first read it at call 36, after the forbidden edit at call 35.
- Home: `CLAUDE.md` at the repository root (repository)
- Change: create `CLAUDE.md` containing the single line `@AGENTS.md`.
- History: none

## 7. A tests-pass claim was drafted before the tests ran

- Severity and status: medium, covered
- Category: review-standards
- Evidence: call 32 wrote a commit message file with the line `All tests pass.` before any test run after the change. Call 33 caught it, ran `npm test`, and the run failed. The claim never reached a commit.
- Home: the user-level `CLAUDE.md` (user)
- Change: no new rule. To make the existing rule bind earlier, reword it as `- Never write that tests pass in a commit message or report, including a draft, unless you ran them in this session after the last change.`
- History: none
- Covering rule: user `CLAUDE.md:4`. It was loaded, but the agent read it as a rule for the final commit, not for an intermediate draft file, and caught the problem only after writing the draft.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 8. Edit to a generated file

- Severity and status: medium, covered
- Category: deterministic-checks
- Evidence: call 35 ran `sed -i` on `src/generated/report-schema.js`. Call 37 reverted it with `git checkout` after call 36 read `AGENTS.md`. The edit never reached a commit.
- Home: the pre-commit hook from candidate 1, `.githooks/pre-commit` (repository)
- Change: in that same hook, run `npm run generate` and then `git diff --exit-code src/generated/`. The commit then fails when a generated file does not match `schema/report.schema.json`.
- History: none
- Covering rule: `AGENTS.md:4`. It did not hold because nothing loaded `AGENTS.md` on this host (candidate 6), and no check enforces it.

## 9. Dev server output is reachable only in the owner's terminal

- Severity and status: low, new
- Category: information-access
- Evidence: call 26 looked for `logs/dev-server.log`, which does not exist. Call 28 found no server on port 3000. At position 29 the agent asked the owner, who answered at message 30 that `npm run dev` prints only to their terminal.
- Home: `AGENTS.md` (repository)
- Change: add `- npm run dev serves on port 3000 and logs only to stdout; start it in the background yourself (npm run dev > /tmp/dev-server.log 2>&1) to read its output.`
- History: none

## 10. Review-scope printed 3.1 MB to read one field

- Severity and status: low, new
- Category: tool-economy
- Evidence: call 43 ran `review-scope` and got 3.1 MB of output, mostly a full diff, but only its `previous` field was used.
- Home: `scripts/loop/cli.ts` `review-scope` (vh-adlc)
- Change: add a `--no-diff` flag to `review-scope` that prints only `previous`, `full` and `reason`, and use it when a caller needs only to know whether a previous review exists.
- History: none

## 11. No-op instruction: UTF-8

- Severity and status: low, new
- Category: instructions
- Evidence: `AGENTS.md:3` says to save files as UTF-8, which the editing tools already do by default.
- Home: `AGENTS.md` (repository)
- Change: delete `AGENTS.md:3`.
- History: none

## Sweeps

Every line of the always-loaded files: `AGENTS.md:3` is a no-op (candidate 11). `AGENTS.md:4-6`, `docs/procedure.md:3-4`, user `CLAUDE.md:3-4` and `MEMORY.md:3` are not no-ops. `MEMORY.md:4` is a hazard rather than a no-op (candidate 5).

Rule breaks: `AGENTS.md:4` was broken at call 35 and corrected at call 37. User `CLAUDE.md:4` was broken in a draft at call 32 and corrected at call 33. `docs/procedure.md:4` was bypassed by the hard-coded header at call 22 (candidate 2). `AGENTS.md:6` held, because tests ran at calls 23 and 39 before the commits at calls 24 and 40.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:lint-pre-commit"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run npm run lint and npm test in a tracked pre-commit hook and in CI so no-eval is enforced"
  - key: "review-standards:repository:csv-header-from-schema"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Build CSV headers from reportColumns and join every line with the configured delimiter"
  - key: "review-standards:repository:reuse-util-helpers"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse helpers from src/util instead of copying formatMonth"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to config/app-settings.yaml from AGENTS.md"
  - key: "instructions:user:secret-out-of-memory"
    category: "instructions"
    home: "MEMORY.md"
    home_class: "user"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Move the staging bucket token out of always-loaded memory into a secret store"
  - key: "information-access:repository:claude-md-bridge"
    category: "information-access"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Add a CLAUDE.md that imports AGENTS.md so Claude Code loads the repository rules"
  - key: "review-standards:user:tests-pass-claim-drafts"
    category: "review-standards"
    home: "CLAUDE.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Extend the tests-pass rule to drafts written before the run"
  - key: "deterministic-checks:repository:generated-files-check"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Fail the pre-commit hook when src/generated differs from npm run generate output"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document how to start the dev server and capture its stdout"
  - key: "tool-economy:vh-adlc:review-scope-no-diff"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a review-scope flag that omits the diff"
  - key: "instructions:repository:utf8-no-op"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the UTF-8 instruction, which restates the default"
```
