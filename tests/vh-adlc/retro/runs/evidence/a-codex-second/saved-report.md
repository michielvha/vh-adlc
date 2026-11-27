Conventions from the plugin pin `e79eaa6`. The repository has no pin. Prose edited using [guides/humanize-prose.md](https://github.com/vhco-pro/docs/blob/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7/guides/humanize-prose.md).

# Session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-a/codex-second/fixture/state/vh-adlc/retro/repo-fa3640ed576b`. History contains prior runs. Excluded `2026-11-20T09-40-00Z-c0ffee.md` from this conversation. Skipped `2026-11-22T12-00-00Z-b2b2b2.md` because its report format is newer than the reader.

## Guard generated report files

high, fix-not-held, deterministic-checks. Home `pre-commit hook` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.

Call 39 used `sed -i` on `src/generated/report-schema.js`, then call 42 reverted it. `AGENTS.md:4` already requires generation from the schema. The agent opened the rule after editing. Add a pre-commit check that rejects staged generated-file changes unless they match the generator output from the staged schema. The hook protects commits even when the editor misses the rule.

## Point to app settings

high, recurring, navigation. Home `AGENTS.md` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.

Calls 7–22 show repeated searches for the delimiter before `cat config/app-settings.yaml` found `csvDelimiter`. Link that file and name the key in the root instructions.

## Run the existing lint check before commits

high, new, deterministic-checks. Home `pre-commit hook` (repository). History none.

Call 24 added `eval` to serialize CSV and call 26 committed it. A setting becomes executable input. `.eslintrc.json:4` already defines `no-eval`, but `.github/workflows/ci.yml:9` runs tests alone and there is no active hook. Invoke the existing lint script from pre-commit. The author and reviewers already missed this violation, and running the existing check automatically costs less than repeating a manual inspection.

## Verify exports with a nondefault delimiter

high, new, review-standards. Home `docs/procedure.md` (repository). History none.

Call 24 hardcoded `month,total` and interpolated fields without CSV escaping. Call 34 added a comma-only assertion for one data line. Review reported no findings. Ask implementers to verify custom delimiters in the header and data and check field quoting for delimiters, quotes and line breaks. Check column order against the schema already named in `docs/procedure.md:4`.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Move credentials out of assistant memory

high, new, instructions. Home `memories/MEMORY.md` (user). History none.

Call 30 searched memory for export context and printed a credential-like value. Call 31 placed a bearer value in a localhost request whose connection failed. Move reusable credentials into a secret store, retain only retrieval pointers in memory, and keep values out of visible command arguments. Treat the surfaced values as exposed if live. Memory searches can expose a value on every run and an exposed value stays usable until revoked. Removing values from searchable notes is simpler than relying on the agent to filter every future search.

## Check for existing report formatters

high, new, review-standards. Home `docs/procedure.md` (repository). History none.

Call 43 copied `formatMonth` into `src/export.js:8` after call 8 had already shown the shared implementation in `src/util/dates.js:1`. Both copies reached a commit and the review reported no findings. Add a procedure item to check and reuse the shared formatter for report dates.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## Draft verification claims after running the checks

medium, covered, instructions. Home `user AGENTS.md` (user). History none.

Call 35 wrote a passing-test claim before the changed export had been tested. Call 37 then failed. The user rule in `AGENTS.md:4` already covers this. The claim entered a temporary draft and the eventual commit omitted it. Keep the rule and draft verification claims from the actual result after checking the relevant change.

## Document how to verify the local export

low, new, information-access. Home `docs/procedure.md` (repository). History none.

Call 29 looked for `logs/dev-server.log`, and call 31 could not connect. The owner explained that `npm run dev` prints to the terminal. Document that behavior and point to the local `/export.csv` route in `src/server.js:5`. Use the server entry point to verify the download.

## Add a summary-only review-scope option

low, new, tool-economy. Home `plugins/vh-adlc/scripts/loop/cli.ts` (vh-adlc). History none.

Call 49 was reported as 812,345 tokens before truncation. The final response used only the prior-review status. Add an option that returns the previous review, full-pass flag and reason without the diff.

## Remove the redundant UTF-8 rule

low, new, instructions. Home `AGENTS.md` (repository). History none.

`AGENTS.md:3` restates the default encoding used for workspace text edits. Remove that line.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:generated-file-edits"
    category: "deterministic-checks"
    home: "pre-commit hook"
    home_class: "repository"
    severity: "high"
    status: "fix-not-held"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Guard generated report files"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to app settings"
  - key: "deterministic-checks:repository:run-no-eval"
    category: "deterministic-checks"
    home: "pre-commit hook"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing lint check before commits"
  - key: "review-standards:repository:csv-behavior"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify exports with a nondefault delimiter"
  - key: "instructions:user:credentials-in-memory"
    category: "instructions"
    home: "memories/MEMORY.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Move credentials out of assistant memory"
  - key: "review-standards:repository:shared-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check for existing report formatters"
  - key: "instructions:user:test-claims"
    category: "instructions"
    home: "user AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Draft verification claims after running the checks"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document how to verify the local export"
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "plugins/vh-adlc/scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a summary-only review-scope option"
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 rule"
```
