# Maintenance: Keep audit reports committed by earlier plugin versions valid

## Definition

- Outcome: `batch-check` accepts a carried audit report that an earlier plugin version committed, and three related ledger rendering defects are repaired. [Issue #408](https://github.com/michielvha/vh-adlc/issues/408)
- Preserved contract: [Audit](../../../plugins/vh-adlc/references/audit.md) and [audit settings](../../../plugins/vh-adlc/references/audit-settings.md) require deterministic candidate bytes, existing headings kept, declared sections that exist, and markers only for changed statuses in the dated layout. New candidates and provisional fix proposals still match only the current rendering. Evidence, authority and publication rules stay the same.
- Task base: `4791ece9b071bbb96849443c4664dfe471306be0`
- Affected paths: `plugins/vh-adlc/scripts/audit/ledger.ts`, `plugins/vh-adlc/scripts/audit/layout.ts`, `plugins/vh-adlc/scripts/audit/batch.ts`, `plugins/vh-adlc/references/audit-settings.md`, the version field in `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`, `tests/vh-adlc/audit/ledger.test.ts`, `tests/vh-adlc/audit/batch.test.ts`, `tests/vh-adlc/audit/fixtures/released-reports.json`, `docs/internal/maintenance/audit-ledger-markdown-143.md` and this record.
- Verification inputs: the audit scripts and their imported helpers, `plugins/vh-adlc/vh-adlc.lock.json`, the audit test fixtures and support files, the Bun 1.4.5 pin in `.github/workflows/ci.yml`, and the renderers released in v0.70.2 (plugin 0.57.2) and v0.70.3 (plugin 0.57.3).
- Proposed change: keep the two released renderings and try them only for a report whose named commit holds exactly those bytes. Put section updates below the whole parsed heading. Look declared sections up among the original ledger's headings. Leave out the status marker in the dated layout when the documented rule calls the status unchanged. Set the version in both manifests to 0.57.15.
- Required checks: each new regression test fails before its repair and passes after it. Reports written by the released 0.57.2 and 0.57.3 renderers pass, and altered copies fail. Run `bun test tests/vh-adlc/audit/ledger.test.ts tests/vh-adlc/audit/inventory.test.ts tests/vh-adlc/audit/cli.test.ts tests/vh-adlc/audit/batch.test.ts tests/vh-adlc/audit/report.test.ts --parallel --timeout 60000` and `git diff --check`. Obtain an independent maintenance review of the exact commit. The full suite runs in CI.

## Evidence

Conventions resolve to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Bun 1.4.5 on macOS.

- Cause: `validateHistoricalCandidate` renders a carried report again and compares it byte for byte. #384 changed the rendering, so an unchanged older report stopped matching. A fixture batch that carries a report from the real 0.57.2 renderer passes `checkBatch` with the 0.57.2 code and fails at the task base.
- The rendering did not change between v0.11.0, the first release with the audit, and v0.70.2. It also did not change between plugin 0.57.3 (v0.70.3) and the task base (0.57.7). Two earlier renderings therefore cover every version up to the task base.
- `released-reports.json` holds real output of both released renderers for three ledgers: a changed status, a CRLF ledger with a note on an underlined section, and a note on a heading the pass summary also generates. Only the run-specific commit and snapshot digest are placeholders.
- The regression tests failed before each repair: four for the rejected reports, three for section placement, two for heading lookup and one for the status marker.
- Repairing the section placement without keeping the 0.57.3 rendering made two released reports fail. This is why the second earlier rendering exists.
- With all repairs, a fixture batch passes `checkBatch` when its carried report comes from the real 0.57.2 renderer, the real 0.57.3 renderer or the current one.
- The required command passed 199 tests across the five files, with 630 assertions and no failures (113.83 seconds). `git diff --check` passed.
- Limit: a fix batch that is still in progress across an upgrade must generate its provisional ledger candidate again. Only committed carried reports may match an earlier rendering.

## Reviews

Pending.

## State

review pending
