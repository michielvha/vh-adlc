# Maintenance: Keep audit reports committed by earlier plugin versions valid

## Definition

- Outcome: `batch-check` accepts a carried audit report that an earlier plugin version committed, and related ledger rendering defects are repaired: the three that review R-2 of [#143's record](audit-ledger-markdown-143.md) reported and the misplaced or refused new-finding entries that R-1 and R-2 below reported. [Issue #408](https://github.com/michielvha/vh-adlc/issues/408)
- Preserved contract: [Audit](../../../plugins/vh-adlc/references/audit.md) and [audit settings](../../../plugins/vh-adlc/references/audit-settings.md) require deterministic candidate bytes, existing headings kept, declared sections that exist, and markers only for changed statuses in the dated layout. New candidates and provisional fix proposals still match only the current rendering. Evidence, authority and publication rules stay the same.
- Task base: `4791ece9b071bbb96849443c4664dfe471306be0`
- Affected paths: `plugins/vh-adlc/scripts/audit/ledger.ts`, `plugins/vh-adlc/scripts/audit/layout.ts`, `plugins/vh-adlc/scripts/audit/batch.ts`, `plugins/vh-adlc/references/audit-settings.md`, the version field in `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`, `tests/vh-adlc/audit/ledger.test.ts`, `tests/vh-adlc/audit/batch.test.ts`, `tests/vh-adlc/audit/fixtures/released-reports.json`, `docs/internal/maintenance/audit-ledger-markdown-143.md` and this record.
- Verification inputs: the audit scripts and their imported helpers, `plugins/vh-adlc/vh-adlc.lock.json`, the audit test fixtures and support files, the Bun 1.4.5 pin in `.github/workflows/ci.yml`, and the renderers released in v0.70.2 (plugin 0.57.2) and v0.70.3 (plugin 0.57.3).
- Proposed change: keep the two released renderings and try them only for a report whose named commit holds exactly those bytes. Put section updates below the whole parsed heading. Look declared sections, the workstream section and severity sections up among the original ledger's headings, and place a workstream entry by its line after multi-line findings are inserted. End a section where the generated text begins. Leave out the status marker in the dated layout when the documented rule calls the status unchanged. Set the version in both manifests to 0.57.15.
- Required checks: each new regression test fails before its repair and passes after it. Reports written by the released 0.57.2 and 0.57.3 renderers pass, and altered copies fail. Run `bun test tests/vh-adlc/audit/ledger.test.ts tests/vh-adlc/audit/inventory.test.ts tests/vh-adlc/audit/cli.test.ts tests/vh-adlc/audit/batch.test.ts tests/vh-adlc/audit/report.test.ts --parallel --timeout 60000` and `git diff --check`. Obtain an independent maintenance review of the exact commit. The full suite runs in CI.

## Evidence

Conventions resolve to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Bun 1.4.5 on macOS.

- Cause: `validateHistoricalCandidate` renders a carried report again and compares it byte for byte. #384 changed the rendering, so an unchanged older report stopped matching. A fixture batch that carries a report from the real 0.57.2 renderer passes `checkBatch` with the 0.57.2 code and fails at the task base.
- The rendering did not change between v0.11.0, the first release with the audit, and v0.70.2. It also did not change between plugin 0.57.3 (v0.70.3) and the task base (0.57.7). Two earlier renderings therefore cover every version up to the task base.
- `released-reports.json` holds real output of both released renderers for four ledgers: a changed status, a CRLF ledger with a note on an underlined section, a note on a heading the pass summary also generates, and a multi-line new finding with a workstream entry. Only the run-specific commit and snapshot digest are placeholders.
- The regression tests failed before each repair: four for the rejected reports, three for section placement, two for heading lookup and one for the status marker.
- Repairing the section placement without keeping the 0.57.3 rendering made two released reports fail. This is why the second earlier rendering exists.
- With all repairs, a fixture batch passes `checkBatch` when its carried report comes from the real 0.57.2 renderer, the real 0.57.3 renderer or the current one.
- After R-1, three more tests failed before their repair: a multi-line finding, a finding that repeats the workstream heading, and a severity section whose title the pass summary repeats. The third was found while repairing the second.
- After R-2, two tests failed before the repair: a new finding in a level-one severity section that ends the ledger, with and without a title that the pass summary repeats.
- After R-3, the byte comparison test failed before its repair.
- The required command passed 209 tests across the five files, with 660 assertions and no failures (110.20 seconds). `git diff --check` passed.
- Limit: a fix batch that is still in progress across an upgrade must generate its provisional ledger candidate again. Only committed carried reports may match an earlier rendering.

## Reviews

### R-1

Target: `52317432f9febb9b6708b306788d46f0c891a5ad`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)

The wording is unchanged; only trailing spaces at line ends were removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/layout.ts:50-54`
EVIDENCE: A multiline new finding causes the workstream membership update to land under the subsequent `## Coverage` heading instead of `## Workstreams`. I reproduced this at `52317432` using a disposable fixture. Candidate validation returned `true`. The code parses physical line positions while retaining multiline finding bodies as single array elements.
PROPOSAL: Normalize the line array before locating the workstream insertion point. Preserve historical rendering compatibility and add a multiline regression.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/layout.ts:52`
EVIDENCE: With both `workstream_heading` and `section_note_headings` declaring `Workstreams`, a new finding containing `#### Workstreams` causes candidate generation to fail with `duplicate declared Markdown heading "Workstreams"`. The original ledger contains exactly one matching heading. Removing the workstream configuration allows the section note to land correctly.
PROPOSAL: Resolve the workstream heading against the original ledger, retaining its identity through insertion of new findings.
```

The reviewer found all five R-2 findings of #143 resolved. It rendered 16 reports with the released renderers: every
committed one passed and every altered one failed.

Disposition: F-01 and F-02 applied. Both defects are older than this task. They are repaired here because they change
the same rendering, so one earlier rendering covers them all.

### R-2

Target: `4eacf7a0f5461dd89416de59b1cb66cc6bebe05e`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)

The wording is unchanged; only trailing spaces at line ends were removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/layout.ts:37,59`
EVIDENCE: A dated ledger ending with `# Unknown`, configured with `finding_level: 3` and `severity_sections: { Unknown: "Unknown" }`, places a new finding inside the generated re-verification summary. I reproduced this at `4eacf7a0`. The finding appears after the summary's `### Unknown` category, and candidate validation returns `true`. At `52317432`, the same input was refused as a duplicate heading. The repaired lookup identifies the original heading but calculates its insertion boundary using generated sections.
PROPOSAL: Bound severity-group insertion to the original ledger's extent. Add a regression covering a final level-one severity section whose title the generated summary repeats.
```

The reviewer found both R-1 findings and all five R-2 findings of #143 resolved.

Disposition: F-01 applied. The repair for R-1 had turned a refusal into a wrong placement when the summary repeats the
title. With any other title the same misplacement is older than this task. Both cases are covered.

### R-3

Target: `9eb10bb1e4b0a72b96c8aeb5c85ccb964daae4c8`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)

The wording is unchanged; only trailing spaces at line ends were removed.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/ledger.ts:186`, `plugins/vh-adlc/scripts/audit/batch.ts:137`
EVIDENCE: The historical fallback compares decoded UTF-8 strings instead of raw Git blob bytes. In a disposable fixture containing malformed UTF-8 in the committed report, raw byte equality returned `false`, decoded string equality returned `true`, and `validateHistoricalCandidate` accepted the earlier rendering. Main `a8cbcf22` rejected the same report. This branch introduces the incorrect historical validation result. A separate batch probe stopped at provisional candidate generation because the inventory digest differed, so I did not establish end-to-end batch acceptance.
PROPOSAL: Compare the committed blob against the UTF-8 bytes of the candidate in both locations. Add a regression covering malformed committed UTF-8.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/layout.ts:60-66`
EVIDENCE: A ledger with `# High findings` containing AUD-001 and a nested `## Low findings` containing AUD-002 accepts two new findings, one for each severity. Both new entries land beneath `## Low findings`, including the High entry. Candidate validation returns `true`. Main `a8cbcf22` produces the identical incorrect placement.
PROPOSAL: Account for nested severity sections when determining insertion boundaries.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/layout.ts:18-29`
EVIDENCE: A dated ledger with a declared `## Unknown` section successfully retains a generated `### Unknown` summary category from an earlier committed pass. A subsequent section update fails with `duplicate declared Markdown heading "Unknown"`. I reproduced this using a genuinely committed report generated by main. Both main `a8cbcf22` and the reviewed commit refuse the subsequent update. The repair for repeated headings covers the current pass summary but leaves collisions with retained summaries unresolved.
PROPOSAL: Preserve declared section identity across successive committed passes, including when retained generated summaries repeat its title.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/audit/ledger.ts:222-224`
EVIDENCE: A dated ledger with the unique configured index heading `Unknown` cannot generate a candidate because the pass summary introduces another heading with that title. Without new findings, rendering fails with `rendered ledger hides or rewrites an original finding/index class`. With a new finding, it fails with `one visible index heading is required`. Main `a8cbcf22` produces both failures on the same input.
PROPOSAL: Preserve the identity of the declared index through summary generation and inventory verification.
```

The reviewer found the R-1 and R-2 findings above and all five R-2 findings of #143 resolved. All 20 reports it made
with the released renderers passed, and all 20 altered copies failed.

Disposition: F-01 applied, because this branch introduced it. F-02 to F-04 already happen on main and move to
[#412](https://github.com/michielvha/vh-adlc/issues/412).

### R-4

Target: `cfee4f7a4dc7ae743c9c6fbc827469a1ef209bdc`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)
Scope: the repair of R-3's F-01, its test and the merge of main at `92779f3a`

```text
NO FINDINGS
```

The byte test failed with the repair undone and passed ten runs in a row at the target. The required command passed 209
tests with 660 assertions (119.80 seconds). The reviewer confirmed that the merge kept both sides and that only the
version line was resolved by hand.

## State

Locally complete. R-4 is current and has no findings. The later merge of main changed none of the affected
paths: only the version lines conflicted, and both manifests keep the reviewed 0.57.15. PR CI is still to be observed on
the final commit.
