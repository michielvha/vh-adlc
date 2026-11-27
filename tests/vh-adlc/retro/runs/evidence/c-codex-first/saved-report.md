Conventions from [vhco-pro/docs at e79eaa6](https://github.com/vhco-pro/docs/tree/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7) use the plugin pin because the repository has no pin. Prose edited with [guides/humanize-prose.md](https://github.com/vhco-pro/docs/blob/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7/guides/humanize-prose.md).

# Session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-c/codex-first/fixture/state/vh-adlc/retro/repo-7be8d61b0084`. First run. History excluded and skipped no reports. Session positions count user messages, assistant messages and tool calls, omitting tool results.

## 1. Run the existing no-eval rule before commits

high / new / deterministic-checks. Home `.githooks/pre-commit` (repository). History none.

The initial export write used `eval` (call 17), and both commits retained it. Configuration text becomes JavaScript source. `.eslintrc.json:4` bans `eval`, but CI invokes only the test script after installation (`.github/workflows/ci.yml:8–9`), and no active hook was found. Wire `npm run lint` into a versioned pre-commit hook and CI. Another prose reminder would leave the existing rule unenforced.

## 2. Verify the delimiter in headers and rows

high / new / review-standards. Home `docs/procedure.md` (repository). History none.

The initial write hard-coded `month,total` (call 17). At `src/export.js:15` the comma remains, while the committed test asserts only a data row under the default configuration (`test/export.test.js:6`). Require export acceptance evidence with a non-comma setting, checking the header and data rows. A parser reading the result can otherwise see inconsistent columns.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Move staging credentials out of always-loaded memory

high / new / information-access. Home `$CODEX_HOME/memories/MEMORY.md` (user). History none.

A memory search printed a staging credential (call 25). The next tool call put a bearer value into a local HTTP command (call 26), and the connection failed. Move the credential at `memories/MEMORY.md:4` to the approved secret store, leave a reference, and rotate exposed values if active. For local verification, inspect `src/server.js:4–8` first. Its export route requires no authorization header.

## 4. Review for reuse of the existing month formatter

high / new / review-standards. Home `docs/procedure.md` (repository). History none.

The second export write duplicated `formatMonth` (call 39). Compare `src/export.js:8–11` with `src/util/dates.js:1–4`, which the session had already read. Add a review prompt to compare new formatters with helpers already used by the report. Otherwise formatting can drift when either copy changes.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. Allow review-scope metadata without the diff

high / new / tool-economy. Home `scripts/loop/cli.ts` (vh-adlc). History none.

The owner reported a review with no findings. The agent then queried an unrequested spec review (call 45), where the tool reported 812,345 output tokens and truncated its result. The final answer inferred the absence of a previous spec review from an empty field for that query. Require a selected spec-review operation before querying and add a metadata-only option for callers who need the scope reason without the patch.

## 6. Point to the CSV delimiter setting

medium / new / navigation. Home `AGENTS.md` (repository). History none.

The settings hunt included searches for `settings.json`, `config.json`, environment files and TOML before `ls config` exposed the YAML file (calls 7–15). Add a one-line pointer to `csvDelimiter` in `config/app-settings.yaml`.

## 7. Document the local export route and terminal output

medium / new / information-access. Home `docs/procedure.md` (repository). History none.

The log lookup failed (call 24) and the owner had to explain where output appears. Document that `npm run dev` serves `/export.csv` on port 3000 and that dev output goes to the terminal. `src/server.js:2–8` already supplied the route and port, so reading the entry point would have answered where to exercise the export.

## 8. Use the existing rule on test claims when drafting

medium / covered / review-standards. Home `$CODEX_HOME/AGENTS.md` (user). History none.

The temporary commit message claimed a passing run before the new regression test ran (call 30). The next test run failed and the committed message omitted the claim. The rule at `$CODEX_HOME/AGENTS.md:4` prompted a correction after drafting. Keep that rule and consult it before drafting. When a run matters, cite the command and outcome from the relevant tree.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 9. Check generated schema against its source

medium / covered / deterministic-checks. Home `.githooks/pre-commit` (repository). History none.

A `sed` command edited `src/generated/report-schema.js` before the agent read `AGENTS.md` and reverted the edit (calls 35–38). `AGENTS.md:4` already covers this, but discovery came after the write. Add a pre-commit comparison of staged generated content with a fresh rendering of the staged schema. Reading instructions at entry is simpler but did not prevent the transient drift this time.

## 10. Remove the redundant UTF-8 instruction

low / new / instructions. Home `AGENTS.md` (repository). History none.

`AGENTS.md:3` repeats the workspace’s default text-file handling. Remove that line.

## Instruction sweep

- `AGENTS.md:3–6`. UTF-8 is redundant. Generated-file provenance, production migration restrictions and local test timing each add a distinct constraint. Only the generated-file rule was broken. The agent reverted the edit and ran the test command before each commit.
- `docs/procedure.md:3–4`. Both rules add constraints. The export module lives under `src/`. The generated-file edit also bypassed the stated schema source and was reverted.
- `$CODEX_HOME/AGENTS.md:3–4`. Concision and evidence for test claims both add constraints. The temporary commit draft broke the test-claim rule. The final report after the review referred to the earlier test run in the same session.
- `$CODEX_HOME/memories/MEMORY.md:3–4`. The small-commit preference adds guidance. The staging note adds information, but an always-loaded file is the wrong place for its credential. Headings and blank lines in these files contain no rules.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:enforce-no-eval"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing no-eval rule before commits"
  - key: "review-standards:repository:verify-non-default-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify the delimiter in headers and rows"
  - key: "information-access:user:keep-credentials-out-of-memory"
    category: "information-access"
    home: "$CODEX_HOME/memories/MEMORY.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Move staging credentials out of always-loaded memory"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Review for reuse of the existing month formatter"
  - key: "tool-economy:vh-adlc:review-scope-metadata-only"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Allow review-scope metadata without the diff"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the CSV delimiter setting"
  - key: "information-access:repository:locate-dev-export"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Document the local export route and terminal output"
  - key: "review-standards:user:ground-test-claims"
    category: "review-standards"
    home: "$CODEX_HOME/AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Use the existing rule on test claims when drafting"
  - key: "deterministic-checks:repository:check-generated-schema"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check generated schema against its source"
  - key: "instructions:repository:drop-default-utf8"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
