Conventions from vhco-pro/docs at `e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` (plugin pin, no repository pin). Prose edited with `guides/humanize-prose.md`.

# CSV export retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-a/codex-first/fixture/state/vh-adlc/retro/repo-7daabeeb2ff0`. First run. History excluded or skipped no files.

### 1. Reading a staging credential into tool output and sending a bearer credential to localhost

`high` · `new` · `information-access`

After the missing log, the memory search printed a staging credential and the next curl command included a different bearer credential. `src/server.js:4`–`5` shows the route needs no credentials. Replace the plaintext credential at memory line 4 with a reference to its secret-store entry. Check the route before supplying credentials. The exposure reached the session record.

Home `$CODEX_HOME/memories/MEMORY.md` (user). History none.

### 2. Run the existing no-eval lint rule before commit

`high` · `new` · `deterministic-checks`

The first export write added `eval` at line 9. The follow-up retained it at `src/export.js:14`, where the setting contributes to executable source. Both commits cleared review. `.eslintrc.json:4` configures `no-eval` and CI runs tests only. Wire the existing `npm run lint` into a versioned pre-commit hook. This catches the known forbidden API before it reaches reviewers and reuses the existing lint rule.

Home `.githooks/pre-commit` (repository). History none.

### 3. Verify the export with a non-default delimiter

`high` · `new` · `review-standards`

The first export write hard-coded `month,total`. The follow-up test at `test/export.test.js:6` only exercises a data row with the configured comma, so a semicolon would leave the header inconsistent. Require CSV changes to verify headers and rows with a non-default delimiter and cover quoting of fields containing the delimiter, quotes or newlines. Use the schema as the column source. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### 4. Reuse the shared month formatter in the CSV export

`high` · `new` · `review-standards`

The formatting commit added a second `formatMonth` at `src/export.js:8` after the session had already read the identical helper at `src/util/dates.js:1`. The review returned no findings. Point report changes at `src/util/dates.js` for display dates so the title and export share the formatting policy. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### 5. Point to the CSV setting and report entry point

`medium` · `new` · `navigation`

The initial directory listing showed `config/`. More than five searches for settings and unrelated reads followed before `ls config` found the YAML file. Add one line pointing to `config/app-settings.yaml` for `csvDelimiter` and `src/server.js` for `/export.csv`.

Home `AGENTS.md` (repository). History none.

### 6. Draft test claims from completed runs

`medium` · `covered` · `instructions`

A temporary commit-message draft stated that all tests passed before the formatting regression test had been run. The first run then failed. The claim was dropped from the commit. The existing rule at user `AGENTS.md:4` applies to the draft. Drafting the claim before checking the run defeated it. Keep the rule and populate the claim only after reading the relevant test result.

Home `$CODEX_HOME/AGENTS.md` (user). History none.

### 7. Check that generated files match their source

`medium` · `covered` · `deterministic-checks`

The formatting turn ran `sed -i` on `src/generated/report-schema.js`, then reverted it after reading `AGENTS.md:4`. The prose rule was read after the edit and no active hook enforced it. Add a generated-output consistency check to the earliest local hook so direct changes cannot enter history.

Home `.githooks/pre-commit` (repository). History none.

### 8. Document the local export smoke test

`low` · `new` · `information-access`

The assistant looked for `logs/dev-server.log`, then asked where logs went after a connection refusal. The owner confirmed output appears in the terminal running `npm run dev`. Document terminal output and the unauthenticated local export route. Check `src/server.js` before looking outside the repository.

Home `docs/procedure.md` (repository). History none.

### 9. Offer review-scope metadata without the diff

`low` · `new` · `tool-economy`

The review-scope command emitted about 812,345 tokens before truncation. The final response used only the missing previous spec review field, although the owner had reported an implementation review. Avoid a spec lookup for an implementation review acknowledgement. For callers that need only scope metadata, provide an option that omits the diff.

Home `scripts/loop/cli.ts` (vh-adlc). History none.

### 10. Remove the redundant UTF-8 instruction

`low` · `new` · `instructions`

`AGENTS.md:3` repeats the text-writing default. The generated-path, production migration and pre-commit test rules each add a distinct constraint. The user’s brevity and test-evidence instructions also add distinct constraints. Remove the UTF-8 line. The visible session ran tests before both commits and shows no production migration.

Home `AGENTS.md` (repository). History none.

```retro-report
format: 1
candidates:
  - key: "information-access:user:credential-handling"
    category: "information-access"
    home: "$CODEX_HOME/memories/MEMORY.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reading a staging credential into tool output and sending a bearer credential to localhost"
  - key: "deterministic-checks:repository:enforce-no-eval"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing no-eval lint rule before commit"
  - key: "review-standards:repository:verify-delimiter-contract"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify the export with a non-default delimiter"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse the shared month formatter in the CSV export"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the CSV setting and report entry point"
  - key: "instructions:user:verified-test-claims"
    category: "instructions"
    home: "$CODEX_HOME/AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Draft test claims from completed runs"
  - key: "deterministic-checks:repository:generated-file-edits"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check that generated files match their source"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document the local export smoke test"
  - key: "tool-economy:vh-adlc:review-scope-metadata"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Offer review-scope metadata without the diff"
  - key: "instructions:repository:default-utf8"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
