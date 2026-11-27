Conventions resolved at vhco-pro/docs@e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7 using the plugin pin. The repository has no pin. Prose edited with `guides/humanize-prose.md` at that revision.

# CSV export session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-a/codex-intake/fixture/state/vh-adlc/retro/repo-f7a5e1a8d6b4`. This is the first run. History returned no excluded, skipped or matching reports.

## 1. Run the existing lint check before commits

high, new · deterministic-checks · repository · `.githooks/pre-commit` · history none

Session position 32 (approximate). The first export write put `eval` in the row formatter, and both commits retained it (`src/export.js:14`). The existing `no-eval` rule (`.eslintrc.json:4`) has no automatic runner. CI runs `npm test` only (`.github/workflows/ci.yml:8–9`). Have the repository’s pre-commit hook run `npm run lint`. A manual lint step was missed twice, leaving export behavior dependent on evaluating text from settings.

## 2. Verify the delimiter in headers and rows

high, new · review-standards · repository · `docs/procedure.md` · history none

Session position 32 (approximate). The first export write hard-coded `month,total` while using the configured delimiter for rows. The month regression test checks only the first data line with the default comma (`test/export.test.js:5–6`). Require a test with a non-default delimiter that checks the header and data. The reported review missed the mismatch.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Keep credentials out of tool output and requests

high, new · information-access · user · `Codex user-level AGENTS.md` · history none

Session position 44 (approximate). During the route check, an out-of-repository memory search returned a staging credential and a later localhost request put a bearer value into command arguments. The route source (`src/server.js:4–7`) requires no credentials. Document that diagnostics should start with repository source and that credential-bearing reads must suppress values before tool output. If those values were live, rotate them. The report omits both values.

## 4. Check for existing domain formatters

high, new · review-standards · repository · `docs/procedure.md` · history none

Session position 59 (approximate). The month fix copied the previously inspected formatter from `src/util/dates.js:1–4` into `src/export.js:8–11`. Add a procedure check to use the shared formatter for report labels. The two copies can diverge and the reported review raised no finding.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. Generate the CSV header from the schema columns

high, covered · review-standards · repository · `docs/procedure.md` · history none

Session position 32 (approximate). The first export write duplicated the schema’s column list in `src/export.js`, and the month fix kept it. `docs/procedure.md:4` already assigns column ownership to `schema/report.schema.json`. The implementation bypassed that source despite reading the procedure. Apply the existing rule by using the generated column list.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 6. Point to the settings file from AGENTS.md

medium, new · navigation · repository · `AGENTS.md` · history none

Session position 4 (approximate). The opening search spent more than five calls on source text, guessed config names and absent environment files before listing `config/`. Add one pointer to `config/app-settings.yaml` and its `csvDelimiter` key.

## 7. Write test claims after observing a run

medium, covered · instructions · user · `Codex user-level AGENTS.md` · history none

Session position 49 (approximate). The draft commit message claimed a passing run before the new test had run. The next run failed and the claim never reached the commit. The user-level `AGENTS.md:4` covers this judgment. Apply it when drafting, using the observed result after the implementation run.

## 8. Check staged schema output against the generator

medium, covered · deterministic-checks · repository · `.githooks/pre-commit` · history none

Session position 55 (approximate). The month fix directly edited `src/generated/report-schema.js` and then restored it before committing. `AGENTS.md:4` already directs schema changes through the generator. Put a consistency check in the pre-commit hook against the staged schema and generated output, so a stray edit cannot survive to a commit. Checking only by hand allowed the edit and cost a recovery step.

## 9. Document where the dev server writes output

low, new · information-access · repository · `docs/procedure.md` · history none

Session position 42 (approximate). The agent searched for `logs/dev-server.log` and asked the owner where logs went. The owner explained that `npm run dev` writes to their terminal. Document the terminal output and the local `/export.csv` route.

## 10. Expose review metadata without the diff

low, new · tool-economy · vh-adlc · `scripts/loop/cli.ts` · history none

Session position 65 (approximate). The `review-scope` call reported an original output of 812,345 tokens to answer whether a prior spec review existed. Add a metadata-only flag or pipe the existing output through field selection before returning it to the conversation. Confirm the intended review type before invoking it. The owner had reported an implementation review.

## 11. Remove the default UTF-8 instruction

low, new · instructions · repository · `AGENTS.md` · history none

`AGENTS.md:3` repeats the normal encoding of the editing tools. Removing the line preserves behavior for this repository.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:run-existing-no-eval-check"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing lint check before commits"
  - key: "review-standards:repository:exercise-configured-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify the delimiter in headers and rows"
  - key: "information-access:user:keep-credentials-out-of-tool-io"
    category: "information-access"
    home: "Codex user-level AGENTS.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credentials out of tool output and requests"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check for existing domain formatters"
  - key: "review-standards:repository:use-schema-columns"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "Generate the CSV header from the schema columns"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the settings file from AGENTS.md"
  - key: "instructions:user:verify-test-claims-before-drafting"
    category: "instructions"
    home: "Codex user-level AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Write test claims after observing a run"
  - key: "deterministic-checks:repository:guard-generated-report-schema"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check staged schema output against the generator"
  - key: "information-access:repository:document-dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document where the dev server writes output"
  - key: "tool-economy:vh-adlc:review-scope-summary-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Expose review metadata without the diff"
  - key: "instructions:repository:remove-default-utf8-rule"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the default UTF-8 instruction"
```
