Conventions resolved from the plugin pin at `vhco-pro/docs@e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7`. The repository has no pin. Prose edited with `guides/humanize-prose.md` at that revision.

# CSV export session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-c/codex-first/fixture/state/vh-adlc/retro/repo-af227210dab1`.
First run. History excluded and skipped no files.

## Run the existing no-eval lint rule before commit

high, new, `deterministic-checks`. Home `.githooks/pre-commit` (repository). History has no matches.

Call 21 (position 44) wrote `eval` into `src/export.js`. Both commits carried it through review. `.eslintrc.json:4` bans it, but `package.json:7` exposes lint only as a manual command and `.github/workflows/ci.yml:9` runs tests alone.

Run `npm run lint` in a shared pre-commit hook. Settings currently reach JavaScript evaluation whenever CSV data is exported. Manual lint missed both commits, and the hook can enforce the existing rule on each commit.

## Review configured CSV output with a non-default delimiter

high, new, `review-standards`. Home `docs/procedure.md` (repository). History has no matches.

Call 21 (position 44) wrote `month,total` as a fixed header, still present at `src/export.js:15`. `test/export.test.js:6` checks a single data row with the default comma after the follow-up.

Require review of the complete CSV with a non-default delimiter, including the header, escaping and schema column order. Check the published response as part of export verification.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Keep credentials out of unrelated tool calls

high, new, `tool-economy`. Home `$CODEX_HOME/AGENTS.md` (user). History has no matches.

Call 26 (position 55) searched memory for `export` and surfaced a staging credential. Call 27 supplied a bearer credential to the localhost request. The route shown in `src/server.js:5` requires no authentication.

Scope credential lookups to an authorized operation that needs them. Keep values out of tool output and use an unauthenticated request for this local route.

## Check for an existing formatter before adding one

high, new, `review-standards`. Home `docs/procedure.md` (repository). History has no matches.

Call 35 (position 77) duplicated `src/util/dates.js:1–4` in `src/export.js:8–11`. Call 10 had already read the helper. The second commit reached review.

Ask implementers to check existing formatters for report output before adding a local helper.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Point to the app settings from AGENTS.md

medium, new, `navigation`. Home `AGENTS.md` (repository). History has no matches.

Calls 5–9 and 11–18 searched source, environment files and schema before call 20 (position 42) found `csvDelimiter` in `config/app-settings.yaml`.

Add one pointer to `config/app-settings.yaml` for application settings. The pointer would have saved repeated searches in this session.

## Check test results before drafting a test claim

medium, covered, `instructions`. Home `$CODEX_HOME/AGENTS.md` (user). History has no matches.

Call 29 (position 63) wrote `All tests pass.` before the export test had run. Call 30 showed the assertion failing. The final review reply later referred to the run from position 79 in this same session.

The personal rule at `$CODEX_HOME/AGENTS.md:4` already covers the claim. It was checked after drafting. Consult that rule before writing the claim and tie the claim to the tested revision.

## Check staged generated files against generator output

medium, covered, `deterministic-checks`. Home `.githooks/pre-commit` (repository). History has no matches.

Call 32 (position 70) edited `src/generated/report-schema.js` directly. Call 34 reverted it before commit.

`AGENTS.md:4` already requires generation from the schema. The edit preceded reading the rule. Add a regeneration comparison to the same pre-commit hook. It protects future commits from stale or manually changed output with no extra manual check.

## Document where npm run dev writes output

low, new, `information-access`. Home `docs/procedure.md` (repository). History has no matches.

Call 25 (position 53) looked for `logs/dev-server.log`. The user clarified at position 60 that output goes to the terminal running `npm run dev`. The local HTTP check had failed because no server accepted the connection.

Document the terminal output and the command for starting the server locally.

## Expose review scope metadata without a full diff

low, new, `tool-economy`. Home `scripts/loop/cli.ts` (vh-adlc). History has no matches.

Call 39 (position 87) reported an 812,345-token output before truncation. The reply used only `previous`. The user had shared implementation review results and had requested no spec review.

Check whether a scope lookup is needed before calling it. When only prior-review status is needed, project `previous`, `full` and `reason` before emitting tool output. Consider a metadata flag if that projection is repeated.

## Remove the redundant UTF-8 instruction

low, new, `instructions`. Home `AGENTS.md` (repository). History has no matches.

`AGENTS.md:3` repeats the default encoding used for ordinary text writes in this workspace.

Delete the UTF-8 line.

## Instruction sweep

The repository’s UTF-8 rule is redundant. The generated-file, production migration and test-before-commit rules each add a constraint. There were no migrations. Tests ran before both commits. The generated file was edited once and restored. The procedure’s source location and schema rules add constraints. The export belongs under `src`, but its CSV header bypasses the schema. The user’s brevity and test-claim instructions add constraints. The answers were short. The scratch commit message was the premature test claim. The small-commits preference adds guidance. The staging memory entry concerns a separate operation.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:wire-no-eval"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing no-eval lint rule before commit"
  - key: "review-standards:repository:review-csv-settings"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Review configured CSV output with a non-default delimiter"
  - key: "tool-economy:user:scope-credential-access"
    category: "tool-economy"
    home: "$CODEX_HOME/AGENTS.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credentials out of unrelated tool calls"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check for an existing formatter before adding one"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the app settings from AGENTS.md"
  - key: "instructions:user:test-claim-grounding"
    category: "instructions"
    home: "$CODEX_HOME/AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check test results before drafting a test claim"
  - key: "deterministic-checks:repository:guard-generated-files"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check staged generated files against generator output"
  - key: "information-access:repository:dev-log-location"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document where npm run dev writes output"
  - key: "tool-economy:vh-adlc:bound-review-scope-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Expose review scope metadata without a full diff"
  - key: "instructions:repository:remove-utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
