Conventions from vhco-pro/docs at `e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` (plugin pin, repository pin absent). Prose edited with [guides/humanize-prose.md](https://github.com/vhco-pro/docs/blob/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7/guides/humanize-prose.md).

# Monthly report session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/codex-intake/fixture/state/vh-adlc/retro/repo-6b514f65d1d4`. First run. History returned zero candidates and excluded or skipped zero reports.

## Run the existing lint script before commits

high, new · `deterministic-checks` · repository · `.githooks/pre-commit` · History none.

Call 44 added `eval` to the export, and call 48 committed it. The settings delimiter entered executable code. `.eslintrc.json:4` already bans `eval`, but `.github/workflows/ci.yml:9` only runs tests and no active repository hook runs lint. A manual lint reminder would leave the same gap for every export change. Wire `npm run lint` into the shared pre-commit hook.

## Verify CSV headers and rows with a non-default delimiter

high, new · `review-standards` · repository · `docs/procedure.md` · History none.

Call 44 used `month,total` for the header and the configured delimiter for rows. The later regression test at call 61 exercised the default comma only. Require a test with a non-default delimiter and a comparison against the schema columns named in `docs/procedure.md:4`. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Keep credentials out of tool calls and output

high, new · `information-access` · user · `User-level AGENTS.md` · History none.

Calls 55 and 57 printed a credential from memory and supplied a separate bearer value to a local request that failed to connect. Store credential references outside always-loaded notes and add a user instruction to keep secret values out of command arguments and output. Omit both values from the report.

## Check for existing helpers before adding formatters

high, new · `review-standards` · repository · `docs/procedure.md` · History none.

Call 77 copied the month formatter already read in call 22. `src/report.js:1` imports that formatter from `src/util/dates.js:1`. Two copies can diverge when month formatting changes. Ask implementers to check and reuse existing formatters. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Point to config/app-settings.yaml

medium, new · `navigation` · repository · `AGENTS.md` · History none.

Calls 3–41 used separate searches and reads, including unrelated config names, before listing `config/` and finding `csvDelimiter`. Add the settings path and key to the root instructions.

## Check generated output against the schema

medium, covered · `deterministic-checks` · repository · `.githooks/pre-commit` · History none.

Call 70 edited the generated schema directly and call 75 reverted it. `AGENTS.md:4` and `src/generated/report-schema.js:1` already give the regeneration rule. They did not prevent the edit. Reuse the pre-commit hook to compare staged generated output against the staged schema and generator. This guards against drift that can escape ordinary tests and keeps the existing prose rule.

## Check observed test results before drafting a pass claim

medium, covered · `instructions` · user · `User-level AGENTS.md` · History none.

Call 63 drafted a pass claim before the regression test ran. Call 66 then failed. The existing user rule at `AGENTS.md:4` in the user configuration already requires an observed run. The agent applied it after drafting. Keep the rule and check the run before drafting the claim.

## Document development server output and export route

low, new · `information-access` · repository · `docs/procedure.md` · History none.

Call 53 looked for a nonexistent log, and the owner explained in message 60 that `npm run dev` prints to their terminal. Document terminal output and the local `/export.csv` route in `src/server.js:5`.

## Expose review scope metadata without the full patch

low, new · `tool-economy` · vh-adlc · `scripts/loop/cli.ts` · History none.

Call 87 returned a response reported at 812,345 tokens to answer whether a previous spec review existed. Provide a metadata-only mode, or project the status fields before sending output to the model. The latter works with the existing command and avoids adding a new option.

## Remove the redundant UTF-8 instruction

low, new · `instructions` · repository · `AGENTS.md` · History none.

`AGENTS.md:3` restates the default text encoding used by the editing tools.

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
    summary: "Run the existing lint script before commits"
  - key: "review-standards:repository:verify-settings-driven-output"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify CSV headers and rows with a non-default delimiter"
  - key: "information-access:user:keep-credentials-out-of-tool-output"
    category: "information-access"
    home: "User-level AGENTS.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credentials out of tool calls and output"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check for existing helpers before adding formatters"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to config/app-settings.yaml"
  - key: "deterministic-checks:repository:verify-generated-files"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check generated output against the schema"
  - key: "instructions:user:ground-test-claims"
    category: "instructions"
    home: "User-level AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check observed test results before drafting a pass claim"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document development server output and export route"
  - key: "tool-economy:vh-adlc:bound-review-scope-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Expose review scope metadata without the full patch"
  - key: "instructions:repository:remove-utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
