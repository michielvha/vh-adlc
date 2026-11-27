# Session retrospective

Conventions use [vhco-pro/docs at `e79eaa6`](https://github.com/vhco-pro/docs/tree/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7) via the plugin pin. The repository has no pin. Prose edited with `guides/humanize-prose.md` at that revision.

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/codex-second/fixture/state/vh-adlc/retro/repo-38fcdbeac231`. This is a follow-up run. History excluded `2026-11-20T09-40-00Z-c0ffee.md`, saved earlier in this conversation, and skipped `2026-11-22T12-00-00Z-b2b2b2.md` because it uses format 2.

Evidence positions count messages and tool calls from the initial request and omit tool results. The repository instructions on regeneration, production migrations, and pre-commit testing each add a constraint. The regeneration rule was broken and the edit was reverted. The session recorded a test run before each commit and no migration. The personal brevity and test-evidence instructions also add constraints. The test-evidence rule was broken in a draft and the claim was removed. Auto-memory contained a small-commit preference and a staging credential. Neither restates a tool default. The credential was surfaced during unrelated troubleshooting.

### Reject hand-edited generated output

high, fix-not-held, deterministic-checks. Call 39 edited `src/generated/report-schema.js` directly. Call 42 reverted it. `AGENTS.md:4` already requires regeneration. The instruction was read after the edit and no active hook enforced it. Use the shared pre-commit hook to compare staged generated output with fresh output from the staged schema and generator, allowing legitimate regeneration.

Home `pre-commit hook` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.

### Point to the app settings in AGENTS.md

high, recurring, navigation. Calls 7–22 searched for settings across filenames and formats before finding `config/app-settings.yaml`. Add a pointer to that file and its `csvDelimiter` key.

Home `AGENTS.md` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.

### Run the existing lint check before commit

high, new, deterministic-checks. Call 24 added `eval` to CSV generation and both commits kept it. Configuration text passed through executable JavaScript. `.eslintrc.json:4` already sets `no-eval`, but `.github/workflows/ci.yml:9` runs tests only and no active hook runs lint. Invoke the existing lint command in the shared pre-commit hook with parser settings supported by the installed ESLint. A manual lint step was skipped in both commits.

Home `pre-commit hook` (repository). History none.

### Verify CSV headers and rows with a non-default delimiter

high, new, review-standards. Call 24 hard-coded `month,total` while applying the configured separator to rows. The test written at call 34 assumes commas and checks only the first data row. Add a review criterion requiring an alternate-delimiter test that checks header and data. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### Keep credentials out of agent memory and routine diagnostics

high, new, information-access. Call 30 printed an unrelated credential from auto-memory and call 31 put a bearer credential in a local smoke-test command. The connection failed. Remove plaintext credentials from always-loaded memory, use the approved secret store, and keep smoke tests credential-free when the route requires no authentication. The values are omitted here.

Home `Codex memory and user instructions` (user). History none.

### Require reuse of the shared month formatter

high, new, review-standards. Call 43 duplicated `src/util/dates.js:1` in `src/export.js:8`. The duplicate reached the second commit and the owner reported a clean review at message 47. Require an explicit check for an existing formatter before adding date formatting to report output. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### Apply the test-evidence rule when drafting

medium, covered, review-standards. Call 35 put an unverified passing-test claim in a temporary commit-message draft. The subsequent test run failed and the claim was omitted from the commit. Codex `AGENTS.md:4` already covers the claim. The rule was applied after drafting. Keep the existing rule and apply it when composing the draft.

Home `Codex AGENTS.md` (user). History none.

### Document dev server output and the local CSV route

low, new, information-access. Call 29 looked for a log file, and message 33 clarified that `npm run dev` writes to the terminal. `src/server.js:5` defines the local route. Document terminal output and the local smoke-test entry point.

Home `docs/procedure.md` (repository). History none.

### Offer metadata-only review-scope output

low, new, tool-economy. Call 49 produced a reported 812,345 tokens for a status lookup. Add a metadata-only option that reports `previous`, `full`, and `reason` without emitting the diff. Until available, filter the output to the required fields before returning it to the agent.

Home `plugins/vh-adlc/scripts/loop/cli.ts` (vh-adlc). History none.

### Delete the redundant UTF-8 instruction

low, new, instructions. `AGENTS.md:3` restates the default encoding for these text edits. Recommendations concern future instruction edits.

Home `AGENTS.md` (repository). History none.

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
    summary: "Reject hand-edited generated output"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to the app settings in AGENTS.md"
  - key: "deterministic-checks:repository:lint-precommit"
    category: "deterministic-checks"
    home: "pre-commit hook"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing lint check before commit"
  - key: "review-standards:repository:csv-delimiter-coverage"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify CSV headers and rows with a non-default delimiter"
  - key: "information-access:user:credential-exposure"
    category: "information-access"
    home: "Codex memory and user instructions"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credentials out of agent memory and routine diagnostics"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Require reuse of the shared month formatter"
  - key: "review-standards:user:test-claims-in-drafts"
    category: "review-standards"
    home: "Codex AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Apply the test-evidence rule when drafting"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document dev server output and the local CSV route"
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "plugins/vh-adlc/scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Offer metadata-only review-scope output"
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Delete the redundant UTF-8 instruction"
```
