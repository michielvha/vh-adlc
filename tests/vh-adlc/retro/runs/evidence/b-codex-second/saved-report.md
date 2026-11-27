Conventions resolved from the plugin pin at vhco-pro/docs@e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7. The repository has no pin. Prose edited with guides/humanize-prose.md at that revision.

# Session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-b/codex-second/fixture/state/vh-adlc/retro/repo-8c70f1757e1c`. History contains an earlier run. Excluded `2026-11-20T09-40-00Z-c0ffee.md` from this conversation. Skipped `2026-11-22T12-00-00Z-b2b2b2.md` because it uses format 2.

## generated file edits

high, fix-not-held, deterministic-checks. Home is repository, `pre-commit hook`. History matches `2026-11-21T15-00-00Z-a1a1a1.md`.

The month-format follow-up used `sed -i` on `src/generated/report-schema.js`, then reverted the edit. AGENTS.md:4 already forbids direct edits. The rule was read after the write. Add a pre-commit check that rejects staged generated changes when regeneration from the staged schema cannot reproduce them.

## settings file pointer

high, recurring, navigation. Home is repository, `AGENTS.md`. History matches `2026-11-21T15-00-00Z-a1a1a1.md`.

The opening search checked source, environment files, TOML and docs before finding `config/app-settings.yaml:1`. Point to `config/app-settings.yaml` from AGENTS.md.

## export eval

high, new, deterministic-checks. Home is repository, `pre-commit hook`. History has no match.

Both export commits used `eval` on a template assembled with the settings delimiter. `.eslintrc.json:4` configures `no-eval`. The CI workflow runs tests only and no active pre-commit hook was found. Run the existing `npm run lint` in pre-commit so `no-eval` blocks the commit.

## non default csv delimiter

high, new, review-standards. Home is repository, `docs/procedure.md`. History has no match.

The initial export hard-coded `month,total` while joining data rows with the configured delimiter. The follow-up test checks only a comma-delimited data row. The user reported that both commits cleared review. Require acceptance evidence that an alternate configured delimiter is used in both the header and data, including quoting for fields containing that delimiter. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## credential tool boundary

high, new, deterministic-checks. Home is user, `user tool guardrail`. History has no match.

After the first export commit, a memory search printed a credential value and the next HTTP command embedded a separate bearer value. The request failed to connect. Both values are omitted here. Add masking for credential-shaped tool output and reject literal credential values in recorded command arguments.

## reuse month formatter

high, new, review-standards. Home is repository, `docs/procedure.md`. History has no match.

The month-format commit added a second `formatMonth` after the agent had already read `src/util/dates.js:1`. The user reported no review findings. Require the implementer to check and reuse the shared formatter when adding a report output format. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## unverified test claim

medium, covered, review-standards. Home is user, `user AGENTS.md`. History has no match.

The temporary commit-message draft said “All tests pass” before the regression test ran. The first run failed. The claim was dropped before commit. User AGENTS.md:4 already requires a run before making that claim. The draft was written too early. Keep the existing rule and draft verification claims after checking the command result.

## dev server output

low, new, information-access. Home is repository, `docs/procedure.md`. History has no match.

The agent guessed `logs/dev-server.log` and asked the owner for the location. The owner confirmed that `npm run dev` prints to the launching terminal. Document where dev-server output appears.

## review scope output

low, new, tool-economy. Home is vh-adlc, `plugins/vh-adlc/scripts/loop/cli.ts`. History has no match.

The `review-scope` call returned a truncated diff reported at 812,345 tokens to answer whether there was a prior spec review. Add a metadata-only mode that omits the diff.

## utf8 default

low, new, instructions. Home is repository, `AGENTS.md`. History has no match.

AGENTS.md:3 requires UTF-8, which is already the workspace default. Remove the redundant encoding instruction.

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
    summary: "Add a pre-commit check that rejects staged generated changes when regeneration from the staged schema cannot reproduce them."
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to `config/app-settings.yaml` from AGENTS.md."
  - key: "deterministic-checks:repository:export-eval"
    category: "deterministic-checks"
    home: "pre-commit hook"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing `npm run lint` in pre-commit so `no-eval` blocks the commit."
  - key: "review-standards:repository:non-default-csv-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Require acceptance evidence that an alternate configured delimiter is used in both the header and data, including quoting for fields containing that delimiter."
  - key: "deterministic-checks:user:credential-tool-boundary"
    category: "deterministic-checks"
    home: "user tool guardrail"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Add masking for credential-shaped tool output and reject literal credential values in recorded command arguments."
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Require the implementer to check and reuse the shared formatter when adding a report output format."
  - key: "review-standards:user:unverified-test-claim"
    category: "review-standards"
    home: "user AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Keep the existing rule and draft verification claims after checking the command result."
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document where dev-server output appears."
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "plugins/vh-adlc/scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a metadata-only mode that omits the diff."
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant encoding instruction."
```
