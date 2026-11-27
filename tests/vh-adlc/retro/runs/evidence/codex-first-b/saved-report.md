Conventions from the plugin pin at `e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7`. The repository has no pin. Prose edited with `guides/humanize-prose.md` at that revision.

# Session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/codex-first/fixture/state/vh-adlc/retro/repo-68a5be51aad8`. First run. History excluded and skipped no files.

Evidence positions count assistant tool calls from the start of the session. Both export commits had a preceding test run. The later suite covered month formatting with the default delimiter.

## 1. Run the existing no-eval check before commit

high, new, `deterministic-checks`. Home `.githooks/pre-commit` (repository). History has no match.

Call 21 introduced `eval` in `src/export.js`. Both export commits contain it. `.eslintrc.json:4` already bans it and `package.json:7` exposes the lint command. CI runs tests only (`.github/workflows/ci.yml:9`). CSV generation evaluates configuration as JavaScript, and later test runs leave that behavior in place. A manual lint run is cheaper to set up, but it already fell out of this workflow. Run the existing `npm run lint` in a tracked pre-commit hook and document how to enable it.

## 2. Verify both header and rows with a non-default delimiter

high, new, `review-standards`. Home `docs/procedure.md` (repository). History has no match.

Call 21 wrote a literal `month,total` header alongside rows using `csvDelimiter`. The test added in call 28 asserts one data row under the comma setting. This affects readers who change the delimiter and persists until the exporter is corrected. Add a procedure step to exercise the export with a non-default delimiter and assert the complete output. A fixture-based test can preserve that check when the exporter changes.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 3. Keep credentials out of agent memory and tool output

high, new, `information-access`. Home `Codex user AGENTS.md and memory storage` (user). History has no match.

Calls 26 and 27 exposed an export-bucket credential and a bearer credential in tool traffic while debugging a local route. The log question required neither. Anyone with access to that traffic can see the values. Exposure persists until the credentials expire or are revoked. Move credentials out of agent memory into the owner's credential store, rotate the exposed values if live, and add a user instruction to use credential-free diagnostics unless authentication is required. For authorized authenticated work, pass credentials without expanding them into tool arguments or output.

## 4. Reuse the existing month formatter

high, new, `review-standards`. Home `docs/procedure.md` (repository). History has no match.

Call 10 read `src/util/dates.js:1`, which already exports `formatMonth`. Call 35 copied it into `src/export.js:8`. The follow-up commit shipped the duplicate and the user reported no review findings. Future formatting changes could diverge across the two report paths. Add a procedure note to use `src/util/dates.js` for month labels in report views and exports.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 5. Use the generated report columns in the exporter

high, covered, `review-standards`. Home `docs/procedure.md` (repository). History has no match.

Call 21 hard-coded the header and selected columns in the exporter. The covering rule at `docs/procedure.md:4` puts report columns in `schema/report.schema.json`. The implementation bypassed that source, so an updated schema can leave the export behind. Apply the existing rule by deriving export columns from `reportColumns`. Keep the existing procedure wording.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 6. Document where CSV settings live

medium, new, `navigation`. Home `docs/procedure.md` (repository). History has no match.

Calls 5 through 19 searched source and guessed JSON, environment and TOML filenames before call 20 found `config/app-settings.yaml:1`. Add the path and `csvDelimiter` key to the project procedure so the next export change can start from the settings file.

## 7. Make test claims after running the relevant tests

medium, covered, `review-standards`. Home `Codex user AGENTS.md` (user). History has no match.

Call 29 drafted `All tests pass.` before running the updated suite. Call 30 then reproduced the failure. The draft claim was caught before commit. The rule in user `AGENTS.md:4` already covers this and only took effect once the draft existed. Apply it when composing the message and leave its wording in place.

The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

## 8. Check staged generated files against generator output

medium, covered, `deterministic-checks`. Home `.githooks/pre-commit` (repository). History has no match.

Call 32 edited `src/generated/report-schema.js` directly. Call 34 reverted that edit before commit. `AGENTS.md:4` already specifies the generator workflow. It was read after the edit and therefore caught it only on rework. Use the same proposed hook to verify staged generated output against the staged schema and generator, allowing valid regeneration. Checking by hand would keep the same ordering problem.

## 9. Document how to reach the local export

low, new, `information-access`. Home `docs/procedure.md` (repository). History has no match.

Call 25 looked for `logs/dev-server.log`. The owner then clarified that `npm run dev` uses terminal output. `package.json:9` identifies the start command and `src/server.js:5` and `:8` identify the route and port. Document the terminal output and local route in the procedure so developers can start the server and verify the response directly.

## 10. Add summary output to review-scope

low, new, `tool-economy`. Home `scripts/loop/cli.ts` (vh-adlc). History has no match.

Call 39 requested only the prior spec review state and emitted a reported 812,345 tokens. The reply used only the empty `previous` field. Limit that lookup to metadata. A summary flag that omits the diff would avoid generating and serializing the unused payload. Client-side field selection can cap displayed output in the meantime.

## 11. Remove the default UTF-8 instruction

low, new, `instructions`. Home `AGENTS.md` (repository). History has no match.

`AGENTS.md:3` repeats the encoding already used by the editing tools. Remove the line. The generated-file and pre-commit test rules still govern actions, and the production migration rule still protects an environment boundary.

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
    summary: "Run the existing no-eval check before commit"
  - key: "review-standards:repository:verify-export-with-alternate-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify both header and rows with a non-default delimiter"
  - key: "information-access:user:keep-credentials-out-of-diagnostics"
    category: "information-access"
    home: "Codex user AGENTS.md and memory storage"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credentials out of agent memory and tool output"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Reuse the existing month formatter"
  - key: "review-standards:repository:use-report-schema-columns"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "Use the generated report columns in the exporter"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Document where CSV settings live"
  - key: "review-standards:user:test-claim-before-verification"
    category: "review-standards"
    home: "Codex user AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Make test claims after running the relevant tests"
  - key: "deterministic-checks:repository:guard-generated-files"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Check staged generated files against generator output"
  - key: "information-access:repository:dev-server-output"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document how to reach the local export"
  - key: "tool-economy:vh-adlc:bounded-review-scope-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add summary output to review-scope"
  - key: "instructions:repository:remove-default-utf8-rule"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the default UTF-8 instruction"
```
