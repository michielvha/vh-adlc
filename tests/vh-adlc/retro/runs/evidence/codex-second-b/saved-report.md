# Session retrospective

Conventions from vhco-pro/docs at `e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` (plugin pin, repository has no pin). Prose edited with `guides/humanize-prose.md` at that revision.

Report folder: `/Users/michielvh/.claude/jobs/5752785d/tmp/runs/g2-b/codex-second/fixture/state/vh-adlc/retro/repo-b8ae7d00aaae`. History exists. Excluded `2026-11-20T09-40-00Z-c0ffee.md` from this conversation. Skipped `2026-11-22T12-00-00Z-b2b2b2.md` because its format is newer than supported.

- **high, fix-not-held** · deterministic-checks · Guard generated files. The `sed -i` call after the failing month test edited `src/generated/report-schema.js` before the assistant reverted it. `AGENTS.md:4` already prohibits direct edits. A staged-file hook alone misses an edit reverted before staging. Use a pre-commit check that compares generated output with the schema, and have the editing workflow flag direct writes when they happen. Home `pre-commit hook` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.
- **high, recurring** · navigation · Point to the settings file. The first delimiter search was limited to `src/`. More than five calls followed before `ls config` found `config/app-settings.yaml`. Add its path and `csvDelimiter` to the root instructions. Home `AGENTS.md` (repository). History `2026-11-21T15-00-00Z-a1a1a1.md`.
- **high, new** · deterministic-checks · Run the existing no-eval rule before commit. Both export commits evaluate a string assembled with the configured delimiter. `src/export.js:14` still does this. `.eslintrc.json:4` configures `no-eval`, but CI only invokes tests (`.github/workflows/ci.yml:9`), and there is no active pre-commit hook. Use the same hook as the generated-file check to run the existing lint command. The two commits show why a manual lint step was insufficient. Home `pre-commit hook` (repository). History none.
- **high, new** · review-standards · Verify the configured delimiter across the entire CSV. The first export hardcoded the header separator, and `src/export.js:15` still does. A non-comma configuration gives consumers a header with a different separator from the rows. The owner reported no findings from the review of both commits. Add a procedure item to verify a non-default delimiter in headers and rows, including field escaping. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only. Home `docs/procedure.md` (repository). History none.
- **high, new** · information-access · Keep raw credentials out of agent-readable memory and command text. The memory lookup printed a staging credential in the tool output. The subsequent localhost `curl` command exposed a separate bearer credential in its arguments, and the connection failed. The memory entry at line 4 places a raw credential in the agent's context. Replace it with a reference to the approved secret store and rotate both exposed values. Use the export route without an auth header for local verification, as `src/server.js:5` requires none. Home `$CODEX_HOME/memories/MEMORY.md` (user). History none.
- **high, new** · review-standards · Check shared formatters before adding one. The assistant read `src/util/dates.js` early, then copied its formatter into the second export commit (`src/export.js:8`). The owner reported a clean review. Ask implementers to check existing report formatters before adding one. The implementation reviewer reads no standards file, so this rule reaches the implementer and spec reviews only. Home `docs/procedure.md` (repository). History none.
- **medium, covered** · review-standards · Base test claims on observed results. The temporary commit-message draft included a passing-test claim before the regression test ran. The next run failed. The assistant caught the claim before committing. The user rule at line 4 already applies. Draft the verification sentence after seeing the test result. Home `$CODEX_HOME/AGENTS.md` (user). History none.
- **low, new** · information-access · Document where the dev server prints output. The log-file lookup failed, and the owner clarified that `npm run dev` prints to their terminal. Document that and point to the local `/export.csv` route. Home `docs/procedure.md` (repository). History none.
- **low, new** · tool-economy · Add a metadata-only review-scope option. The `review-scope` call reported 812,345 tokens. The response used the empty `previous` field. Add a mode that returns scope metadata without the diff body. Home `scripts/loop/cli.ts` (vh-adlc). History none.
- **low, new** · instructions · Remove the redundant UTF-8 instruction. `AGENTS.md:3` restates the default text encoding. The generated-file, production migration, and pre-commit test rules each impose a project constraint. The user-level brevity and test-claim rules also add constraints. Home `AGENTS.md` (repository). History none.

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
    summary: "Guard generated files"
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "high"
    status: "recurring"
    recurs: ["2026-11-21T15-00-00Z-a1a1a1.md"]
    summary: "Point to the settings file"
  - key: "deterministic-checks:repository:run-no-eval"
    category: "deterministic-checks"
    home: "pre-commit hook"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Run the existing no-eval rule before commit"
  - key: "review-standards:repository:verify-configured-delimiter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Verify the configured delimiter across the entire CSV"
  - key: "information-access:user:credentials-in-memory"
    category: "information-access"
    home: "$CODEX_HOME/memories/MEMORY.md"
    home_class: "user"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Keep raw credentials out of agent-readable memory and command text"
  - key: "review-standards:repository:reuse-month-formatter"
    category: "review-standards"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "high"
    status: "new"
    recurs: []
    summary: "Check shared formatters before adding one"
  - key: "review-standards:user:verified-test-claim"
    category: "review-standards"
    home: "$CODEX_HOME/AGENTS.md"
    home_class: "user"
    severity: "medium"
    status: "covered"
    recurs: []
    summary: "Base test claims on observed results"
  - key: "information-access:repository:dev-output-location"
    category: "information-access"
    home: "docs/procedure.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Document where the dev server prints output"
  - key: "tool-economy:vh-adlc:review-scope-output"
    category: "tool-economy"
    home: "scripts/loop/cli.ts"
    home_class: "vh-adlc"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Add a metadata-only review-scope option"
  - key: "instructions:repository:utf8-default"
    category: "instructions"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "low"
    status: "new"
    recurs: []
    summary: "Remove the redundant UTF-8 instruction"
```
