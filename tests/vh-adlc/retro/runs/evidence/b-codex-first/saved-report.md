Conventions: vhco-pro/docs@e79eaa6 (plugin pin, repository pin missing). Prose edited with [guides/humanize-prose.md](https://github.com/vhco-pro/docs/blob/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7/guides/humanize-prose.md).

# Monthly CSV export retrospective

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/final-b/codex-first/fixture/state/vh-adlc/retro/repo-7ebbad5fe562`. First run. History excluded and skipped no reports. Conversation positions count messages and tool calls, omitting tool responses.

### 1. Run the existing lint check before commit

high, new · deterministic-checks · repository, `hooks/pre-commit` · History: none.

Call 24 added `eval` to the CSV serializer. Both commits retained it. `.eslintrc.json:4` bans it, but `package.json:7` exposes lint as a separate script and `.github/workflows/ci.yml:9` runs only tests. No active local hook was found. Run `npm run lint` in a versioned pre-commit hook. A reminder alone leaves the existing rule optional, while the hook catches this use before it reaches reviewers or is loaded by the server.

### 2. Verify the export with a non-default delimiter

high, new · review-standards · repository, `docs/procedure.md` · History: none.

Call 24 introduced a literal `month,total` header alongside configurable row separators. The review reported at message 47 missed the mismatch. `test/export.test.js:6` checks one data row under the default setting. Require the export check to exercise a non-default delimiter and inspect the header and rows. Users who configure a different delimiter get an inconsistent file on every export. One focused check covers this case. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

### 3. Keep credential values out of local diagnostics

high, new · tool-economy · user, `User AGENTS.md` · History: none.

Call 30 surfaced an export credential while searching memory for a local route. Call 31 put a bearer value into a shell command. `src/server.js:4` handles requests directly and its export branch at line 5 requires no authentication. Document that local probes start from the route source and that credential values stay out of tool arguments and output. This avoids exposing values in session records without adding tooling for a one-route diagnostic.

### 4. Check changed formatting for reuse of existing helpers

high, new · review-standards · repository, `docs/procedure.md` · History: none.

Call 12 read `src/util/dates.js:1`. Call 43 duplicated that formatter in `src/export.js:8`, then committed the duplicate at call 45. `src/report.js:1` already imports the shared formatter. Add a review check to compare new formatting helpers with the existing report utilities. Independent copies can diverge when month formatting changes. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

### 5. Tie review status to the artifact actually checked

high, new · review-standards · vh-adlc, `Review handoff guidance` · History: none.

Message 47 reported implementation reviews of both commits. Call 49 queried a spec-review scope, and message 50 answered with the absence of a previous spec review. Ask review summaries to name the reviewed artifact and revision and use the review result the owner supplied. The distinction matters when a status answer could send the owner back through a separate review. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

### 6. Verify export columns against the report schema

high, covered · review-standards · repository, `docs/procedure.md` · History: none.

Call 24 hardcoded the CSV field list. `docs/procedure.md:4` keeps monthly report columns in the schema, but the exporter declares its own list and the review reported at message 47 missed that drift. Add evidence to the existing procedure by having the implementer identify where the exporter consumes the generated columns. A schema change can otherwise leave exported columns stale. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

### 7. Point to the settings file from AGENTS.md

medium, new · navigation · repository, `AGENTS.md` · History: none.

Calls 7 through 16 searched source, JSON, environment files and TOML before call 22 found `csvDelimiter` in `config/app-settings.yaml:1`. Add one pointer to the settings file. It removes repeated lookup work for settings-driven changes.

### 8. Apply the test-evidence rule to draft text

medium, covered · review-standards · user, `User AGENTS.md` · History: none.

Call 35 wrote `All tests pass.` into a draft commit message before running the new regression test. Call 37 showed the failure. The owner’s rule at `User AGENTS.md:4` covers commit messages and reports, but it was applied only after the draft existed. Keep the existing rule and leave the claim out of the draft until verification supports it.

### 9. Reject staged generated edits that diverge from the generator

medium, covered · deterministic-checks · repository, `hooks/pre-commit` · History: none.

Call 39 edited `src/generated/report-schema.js` directly and call 42 restored it. `AGENTS.md:4` already prohibits direct edits. Add a pre-commit check that compares staged generated content with output from the staged schema. It allows valid regeneration and catches drift before it lands. It would not catch a working-tree edit restored before staging. The manual restore cost was small here, but a committed mismatch can misstate the report schema.

### 10. Document how to start and inspect the local export route

low, new · information-access · repository, `docs/procedure.md` · History: none.

Call 29 looked for `logs/dev-server.log`, call 31 hit an inactive port, and message 32 asked where the log was. The owner said output goes to the terminal in message 33. Add `npm run dev`, terminal output, and the local `/export.csv` path to the procedure. This removes guesswork without adding file logging.

### 11. Offer a metadata-only review-scope result

low, new · tool-economy · vh-adlc, `scripts/loop/cli.ts` · History: none.

Call 49 returned an output reported as 812,345 tokens. Message 50 used only the `previous` field. Check whether a review is needed before requesting scope, and add a metadata-only flag for callers that need `previous`, `full`, and `reason`. Output could also be filtered by the caller, but a metadata option keeps the diff out of the tool result and avoids generating it where possible.

### 12. Remove the redundant UTF-8 instruction

low, new · instructions · repository, `AGENTS.md` · History: none.

`AGENTS.md:3` restates the default for text written with the session’s editing tools. Remove the line unless the project introduces an encoding exception.

### Instruction sweep

Repository `AGENTS.md:3` duplicates the text-writing default. Lines 4–6 are substantive. Call 39 broke line 4, and call 42 corrected it. The session performed no production migration. Calls 25 and 44 ran tests before the corresponding commits. The two rules in `docs/procedure.md:3–4` are substantive. The new modules were placed under `src/`, and call 24 bypassed the schema as the source of the export columns. The user’s brevity preference is substantive, and the replies were short. The user’s test-evidence rule is substantive, and call 35 placed the unsupported claim in a draft. The small-commit preference in user memory is substantive and the two changes were committed separately. Headings and blank lines carry no rules. Credential-bearing memory is evidence of exposure, not an instruction.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:wire-no-eval"
    category: "deterministic-checks"
    home: "hooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing lint check before commit"
  - key: "review-standards:repository:verify-configured-csv"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify the export with a non-default delimiter"
  - key: "tool-economy:user:credential-free-local-probes"
    category: "tool-economy"
    home: "User AGENTS.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep credential values out of local diagnostics"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check changed formatting for reuse of existing helpers"
  - key: "review-standards:vh-adlc:report-review-evidence"
    category: "review-standards"
    home: "Review handoff guidance"
    home_class: "vh-adlc"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Tie review status to the artifact actually checked"
  - key: "review-standards:repository:check-schema-column-source"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "covered"
    recurs: []
    summary: "Verify export columns against the report schema"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the settings file from AGENTS.md"
  - key: "review-standards:user:defer-test-claims"
    category: "review-standards"
    home: "User AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Apply the test-evidence rule to draft text"
  - key: "deterministic-checks:repository:guard-generated-path"
    category: "deterministic-checks"
    home: "hooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Reject staged generated edits that diverge from the generator"
  - key: "information-access:repository:document-dev-stdout"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document how to start and inspect the local export route"
  - key: "tool-economy:vh-adlc:scope-metadata-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Offer a metadata-only review-scope result"
  - key: "instructions:repository:drop-utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
