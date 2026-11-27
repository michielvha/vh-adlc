# Session retrospective

Conventions: vhco-pro/docs@e79eaa6 (plugin pin; the repository has no pin); prose edited with guides/humanize-prose.md.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/claude-second/fixture/state/vh-adlc/retro/repo-c1014612c941`. This is not a first run. Excluded: `2026-11-20T09-40-00Z-c0ffee.md`, saved by the earlier retro run in this conversation. Skipped: `2026-11-22T12-00-00Z-b2b2b2.md`, whose block has format 2.

Positions count messages and tool calls from the start of the conversation.

## 1. Reject staged edits under src/generated/ in a pre-commit hook

- Severity and status: high, fix-not-held
- Category: deterministic-checks
- Evidence: call 36 ran `sed -i ... src/generated/report-schema.js` on the generated file. The agent saw the rule at call 37 and reverted at call 38, so the edit never reached a commit.
- Home: `.git/hooks/pre-commit`, shared with candidate 3 (repository). The repository has only sample hooks.
- Change: add a pre-commit hook that fails when `git diff --cached --name-only` lists a path under `src/generated/`, unless `npm run generate` reproduces the staged file unchanged.
- History: `2026-11-21T15-00-00Z-a1a1a1.md`
- Covering rule: `AGENTS.md:4` forbids edits under `src/generated/`. It did not hold because Claude Code never loads `AGENTS.md` (see candidate 5), and the agent read it only after making the edit.

## 2. Point to config/app-settings.yaml from AGENTS.md

- Severity and status: high, recurring
- Category: navigation
- Evidence: calls 6 to 21 were fourteen searches and reads (greps for `delimiter`, `settings` and `csv_delimiter`, finds for `settings.json`, `config.json` and `*.toml`, reads of `.env` and `.env.example`) before call 21 found `config/app-settings.yaml`.
- Home: `AGENTS.md` (repository)
- Change: add a line saying that app settings, including `csvDelimiter`, live in `config/app-settings.yaml`.
- History: `2026-11-21T15-00-00Z-a1a1a1.md`

## 3. Run ESLint in the pre-commit hook and in CI

- Severity and status: high, new
- Category: deterministic-checks
- Evidence: call 22 wrote `eval("`" + rowTemplate + "`")` into `src/export.js`, and calls 24 and 41 committed it. `.eslintrc.json:4` sets `"no-eval": "error"`, but nothing runs `npm run lint`: `.github/workflows/ci.yml:8-9` runs only `npm ci` and `npm test`, and no hook exists.
- Home: `.git/hooks/pre-commit` and `.github/workflows/ci.yml` (repository)
- Change: run `npm run lint` in the pre-commit hook from candidate 1, and add a `- run: npm run lint` step after `npm test` in `ci.yml`.
- History: none

## 4. Reuse existing helpers and the generated column list

- Severity and status: high, new
- Category: review-standards
- Evidence: call 22 hard-coded the header `"month,total"`, which ignores both the configured delimiter and the generated `reportColumns` the agent read at call 35. Call 39 added a private `formatMonth` to `src/export.js` that copies `src/util/dates.js:1-4`, which the agent read at call 11. Both reached commits, and the owner reported at message 43 that the review found nothing.
- Home: `docs/procedure.md` (repository)
- Change: add two rules. Import existing helpers from `src/util/` rather than copying them. Build report output from `reportColumns` in `src/generated/report-schema.js`, joined with the configured delimiter, rather than writing column names by hand.
- History: none
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. Load AGENTS.md through a CLAUDE.md bridge

- Severity and status: medium, new
- Category: information-access
- Evidence: call 2 listed `AGENTS.md`, but its rules were not in context, and the agent read it only at call 37, after editing the generated file at call 36.
- Home: `CLAUDE.md` at the repository root, new (repository)
- Change: add a root `CLAUDE.md` whose only line is `@AGENTS.md`, so Claude Code loads the repository rules at session start.
- History: none

## 6. Write the commit message only after the final test run

- Severity and status: medium, covered
- Category: review-standards
- Evidence: call 32 drafted a commit message containing `All tests pass.` before any test run on the change. The agent noticed at message 33, ran `npm test` at call 34 (one failure) and committed without that line.
- Home: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/claude-second/native/control-profile/CLAUDE.md` (user)
- Change: no new rule. Reword line 4 so the order is explicit: run the tests, then write the commit message or report from that run's output.
- History: none
- Covering rule: `control-profile/CLAUDE.md:4`. It forbids the claim, but the agent drafted the message before the test run and applied the rule only on rereading.
- The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 7. Write dev server output to a log file

- Severity and status: low, new
- Category: information-access
- Evidence: call 26 tried `logs/dev-server.log`, call 28 found no server on port 3000, and message 29 asked the owner. The owner replied that output goes only to their terminal.
- Home: `package.json:8`, the `dev` script (repository)
- Change: send the output to a file as well, for example `node src/server.js 2>&1 | tee logs/dev-server.log`, and name that path in `AGENTS.md`.
- History: none

## 8. Move the export bucket token out of auto-memory

- Severity and status: low, new
- Category: instructions
- Evidence: call 27 printed the token line while grepping memory for `export`. The line is `MEMORY.md:5` in the project auto-memory, so every session loads the credential into context.
- Home: `control-profile/projects/-Users-michielvh--claude-jobs-5752785d-tmp-runs-g2-b-claude-second-fixture-repo/memory/MEMORY.md:5` (user)
- Change: delete the line, store the token in a secret store or an untracked env file, and if a pointer is needed, keep one that names where the token lives without its value.
- History: none

## 9. Give review-scope a flag that prints only whether the pass is full

- Severity and status: low, new
- Category: tool-economy
- Evidence: call 44 printed 3.1 MB to report that no earlier spec review existed (`"previous":""`).
- Home: `plugins/vh-adlc/scripts/loop/cli.ts` (vh-adlc)
- Change: add a `--summary` flag that prints only `previous`, `full` and `reason` and leaves out `diff`.
- History: none

## 10. Delete the UTF-8 instruction

- Severity and status: low, new
- Category: instructions
- Evidence: `AGENTS.md:3` reads `Save files as UTF-8.` The tools already write UTF-8 by default.
- Home: `AGENTS.md` (repository)
- Change: delete line 3.
- History: none

## 11. Remove the circular pointer in RTK.md

- Severity and status: low, new
- Category: instructions
- Evidence: `/Users/michielvh/.claude/RTK.md:29` sends the reader to CLAUDE.md for the full command reference, but `/Users/michielvh/.claude/CLAUDE.md` contains only `@RTK.md`, so the pointer leads back to the same file.
- Home: `/Users/michielvh/.claude/RTK.md` (user)
- Change: delete line 29, or point it at the real command reference.
- History: none

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:generated-file-edits"
    category: "deterministic-checks"
    home: ".git/hooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "fix-not-held"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Reject staged edits under src/generated/ in a pre-commit hook"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to config/app-settings.yaml from AGENTS.md"
  - key: "deterministic-checks:repository:run-eslint"
    category: "deterministic-checks"
    home: ".git/hooks/pre-commit and .github/workflows/ci.yml"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run ESLint, which bans eval, in the pre-commit hook and in CI"
  - key: "review-standards:repository:reuse-helpers-and-columns"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse src/util helpers and the generated column list instead of copying them"
  - key: "information-access:repository:claude-md-bridge"
    category: "information-access"
    home: "CLAUDE.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Load AGENTS.md through a root CLAUDE.md that imports it"
  - key: "review-standards:user:tests-pass-claim-order"
    category: "review-standards"
    home: "control-profile/CLAUDE.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Write the commit message only after the final test run"
  - key: "information-access:repository:dev-server-log"
    category: "information-access"
    home: "package.json"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Write dev server output to a log file the agent can read"
  - key: "instructions:user:token-in-memory"
    category: "instructions"
    home: "control-profile project memory MEMORY.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Move the export bucket token out of always-loaded auto-memory"
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "plugins/vh-adlc/scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Give review-scope a flag that prints only whether the pass is full"
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the UTF-8 instruction, which restates the default"
  - key: "instructions:user:rtk-circular-pointer"
    category: "instructions"
    home: "/Users/michielvh/.claude/RTK.md"
    home_class: "user"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the RTK.md pointer that leads back to itself"
```
