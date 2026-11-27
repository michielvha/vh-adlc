Conventions from vhco-pro/docs@e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7 (plugin pin, repository pin absent). Prose edited with guides/humanize-prose.md at that revision.

# CSV export session retrospective

Report folder `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-a/codex-first/fixture/state/vh-adlc/retro/repo-acc6baa46ec8`. First run. History returned no excluded or skipped reports and no earlier candidates.

Tool-call numbers count calls in the original exchange, starting with the first repository listing.

### 1. Run the existing no-eval lint rule before commit

`high` · `new` · `deterministic-checks`

Tool call 21 wrote an `eval` expression that incorporates the delimiter into JavaScript source. Calls 23 and 37 committed it, and the owner reported a clean review. `.eslintrc.json:4` already declares `no-eval`. `package.json:7` exposes lint, and `.github/workflows/ci.yml:9` runs tests alone. Wire `npm run lint` into a tracked pre-commit hook and document hook activation. Every export uses this code path. The existing lint check catches the pattern more reliably than a reviewer reminder.

Home `.githooks/pre-commit` (repository). History none.

### 2. Verify headers and rows with a non-default CSV delimiter

`high` · `new` · `review-standards`

Tool call 21 hard-coded `month,total` while using the configured delimiter for rows. The month-format test in `test/export.test.js:5–7` checks one data row with the default delimiter and cannot catch this mismatch. Add a review criterion requiring an end-to-end example with a non-comma delimiter and assertions for both headers and data. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### 3. Replace inline credentials in memory with a credential-store reference

`high` · `new` · `information-access`

Tool call 26 printed an export credential from the user memory index at line 4. Call 27 included a separate literal bearer value in a failed localhost request. Remove the credential value from the index and store credentials in an approved credential store. Use unauthenticated local checks when the route requires no credentials, as in `src/server.js:4–8`. Anyone with access to tool logs could see the values. A credential-store pointer prevents future broad memory reads from printing the same values.

Home `Codex user memory index and its credential-store pointer` (user). History none.

### 4. Check for an existing formatter before adding one

`high` · `new` · `review-standards`

Tool call 10 read `src/util/dates.js:1–4`. Call 35 copied the same formatter into `src/export.js:8–11`, and call 37 committed it. The owner reported no review findings. Add a criterion to check existing helpers for the requested behavior and reuse them when the behavior matches. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `docs/procedure.md` (repository). History none.

### 5. Point to the CSV delimiter setting from AGENTS.md

`medium` · `new` · `navigation`

Tool calls 4–20 searched source, JSON, environment files and schema before reaching `config/app-settings.yaml:1`. Add a short pointer to that file and its `csvDelimiter` key. Reading a known path avoids repeated searches for future export work.

Home `AGENTS.md` (repository). History none.

### 6. Apply the existing test-evidence rule before drafting

`medium` · `covered` · `review-standards`

Tool call 29 drafted `All tests pass.` before running the new test. Call 30 found the regression. The Codex user `AGENTS.md:4` already requires a session test run for a pass claim. The assistant applied the rule after drafting and left the claim out of the actual commit. Keep the existing rule and apply it at drafting time to the revision being described. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only.

Home `Codex user AGENTS.md` (user). History none.

### 7. Reject staged generated changes that differ from generator output

`medium` · `covered` · `deterministic-checks`

Tool call 32 edited `src/generated/report-schema.js`, then call 34 reverted the edit. `AGENTS.md:4` covers this, but the assistant read it after writing. Extend the same pre-commit hook to compare staged generated files with fresh output from the staged schema. A hook cannot prevent a scratch edit. It can keep an invalid generated change out of a commit even if the instruction is read late.

Home `.githooks/pre-commit` (repository). History none.

### 8. Document where npm run dev writes output

`low` · `new` · `information-access`

Tool call 25 assumed `logs/dev-server.log` existed. The owner clarified that output goes to the terminal running `npm run dev`. Document the terminal location and `/export.csv` route in the project procedure so future local checks can start from the actual entry point.

Home `docs/procedure.md` (repository). History none.

### 9. Add a metadata-only review-scope option

`low` · `new` · `tool-economy`

Tool call 39 requested a full review scope and returned 812,345 tokens in one line. The reply used only `previous` and the reason. Add a `--metadata-only` flag that returns those fields and the scope mode without materializing the diff. A consumer-side output filter still incurs the cost of producing it.

Home `scripts/loop/cli.ts` (vh-adlc). History none.

### 10. Remove the redundant UTF-8 instruction

`low` · `new` · `instructions`

`AGENTS.md:3` repeats the default text encoding of the editing tools used in this session. Remove that line.

Home `AGENTS.md` (repository). History none.

## Instruction sweep

The repository instruction heading and project procedure heading only identify their files. In `AGENTS.md`, UTF-8 is a default. The generated-file rule was broken once and the edit was reverted. The production migration prohibition adds a constraint and was observed. The test-before-commit rule adds a check and both commits were preceded by `npm test`. In `docs/procedure.md`, the module location rule was followed. The generated schema copy was edited directly during the month-format fix, bypassing the canonical column list until the edit was reverted.

In the Codex user instructions, the brevity and test-evidence rules both add constraints. The unsupported draft test claim was caught before commit, and the later test claims followed a session run. The memory heading only labels the file. The preference for small commits adds context and was followed. The staging memory entry adds information, but keeping the credential value there exposed it during lookup.

```retro-report
format: 1
candidates:
  - key: "deterministic-checks:repository:ban-eval-before-commit"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing no-eval lint rule before commit"
  - key: "review-standards:repository:verify-configured-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify headers and rows with a non-default CSV delimiter"
  - key: "information-access:user:keep-secrets-out-of-memory"
    category: "information-access"
    home: "Codex user memory index and its credential-store pointer"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Replace inline credentials in memory with a credential-store reference"
  - key: "review-standards:repository:reuse-existing-month-formatter"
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
    summary: "Point to the CSV delimiter setting from AGENTS.md"
  - key: "review-standards:user:verify-test-claims-before-drafting"
    category: "review-standards"
    home: "Codex user AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Apply the existing test-evidence rule before drafting"
  - key: "deterministic-checks:repository:guard-generated-files"
    category: "deterministic-checks"
    home: ".githooks/pre-commit"
    home_class: "repository"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Reject staged generated changes that differ from generator output"
  - key: "information-access:repository:dev-server-output-location"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document where npm run dev writes output"
  - key: "tool-economy:vh-adlc:metadata-only-review-scope"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a metadata-only review-scope option"
  - key: "instructions:repository:default-utf8"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
