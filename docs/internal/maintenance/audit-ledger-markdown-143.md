# Maintenance: audit ledger status markers and section diagnostics

## Definition

Outcome: Correct the two candidate-rendering defects in [#143](https://github.com/michielvha/vh-adlc/issues/143).
A replaced finding status gets its dated marker immediately below the original heading. A requested
section note whose declared Markdown heading is missing or duplicated reports the specific heading.

Preserved contract: [Audit](../../../plugins/vh-adlc/references/audit.md) and
[audit settings](../../../plugins/vh-adlc/references/audit-settings.md) require existing heading
anchors, prior finding history, checked evidence, unique section headings and deterministic candidate
bytes. Minimal ledgers retain their inline notes, and dated layouts retain their pass summaries.
Section notes continue to require actual Markdown headings. The CLI retains its diagnostic stream,
exit status and candidate validation rules.

Task base: `64c143b6a9e701ec51312c69cc52fc6e5e98117e`.

Affected paths: `plugins/vh-adlc/scripts/audit/inventory.ts`, `plugins/vh-adlc/scripts/audit/ledger.ts`,
`plugins/vh-adlc/scripts/audit/layout.ts`, `tests/vh-adlc/audit/ledger.test.ts`,
`tests/vh-adlc/audit/cli.test.ts` and this record.

Verification inputs: The audit scripts and their imported helpers, `plugins/vh-adlc/vh-adlc.lock.json`,
the locked settings reader, the audit test fixtures and support files in `tests/vh-adlc`,
the Bun 1.4.5 pin in `.github/workflows/ci.yml`, Git and the repository's pinned engineering rules.

Proposed change: Reuse the parsed heading's full physical extent to insert the existing status
marker after the heading, including its Setext underline when present. Insert markers after all
checked layout additions so a section update on the same heading cannot displace its marker.
Remove the layout restriction on marker insertion while retaining the existing status-change and
note rules. Report missing and duplicate declared headings at the existing unique-section lookup.

Required checks: Observe the changed-status and missing/duplicate-section regression tests fail
with the base implementation and pass with the repair. Run
`bun test tests/vh-adlc/audit/ledger.test.ts tests/vh-adlc/audit/inventory.test.ts tests/vh-adlc/audit/cli.test.ts tests/vh-adlc/audit/batch.test.ts tests/vh-adlc/audit/report.test.ts --parallel --timeout 60000`
and `git diff --check`. All selected tests must pass. Obtain an independent maintenance review of
the exact local candidate and compare its reviewed inputs before completion.

## Evidence

Conventions resolved against `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.
Prose checked against `guides/humanize-prose.md` at that revision.

The initial investigation used the candidate CLI at `6bbfd9921d49acfc86eb7e8ffa85d2f2c2ad2539`.
Only `docs/research/sources.md` changed between that revision and the task base. Local Git blob IDs
for `ledger.ts` and `layout.ts` matched the public GitHub blobs at the task base.

The minimal ledger changed `PARTIAL` to `FIXED` in the index and appended its evidence note, but
the first text after the finding heading was the old history. The bold label, absent heading and
duplicate heading each returned exit 1 with the same generic layout error. A real, unique heading
accepted the checked section update. The provisional fix and full modes reproduced the marker error.

Using Bun 1.4.5 and the locked vh-adlc 0.67.1 binary, the following focused command with the original
base source and the candidate test files failed all ten cases, with zero passes and 91 filtered tests.
The seven marker assertions failed at the expected marker position, and the three CLI assertions
received `audit ledger: invalid declared layout, section update or current evidence`.

```sh
bun test tests/vh-adlc/audit/ledger.test.ts tests/vh-adlc/audit/cli.test.ts --test-name-pattern 'changed status in a minimal|legacy title annotations and inline reverify markers|native candidate identifies the declared section|a checked section update on a finding' --timeout 60000
```

An initial repair exposed a placement overlap when a finding heading also serves as a declared
section-note anchor. The section update was nearer the heading than the newly inserted marker.
The additional regression failed at that exact placement assertion on the initial repair and
on the unchanged base source.

After the final placement change the same focused command passed all ten cases, with 73 assertions,
91 filtered tests and no failures. The section-update regression retained the checked note, the
original finding prose and the per-finding evidence note. The CLI failures named the missing or
duplicate heading, produced no candidate artifact, and preserved the fixture ledger and Git state.

The final affected test run used the command in the Definition on the repaired working tree.
It passed all 177 tests across the five files, with 556 assertions and no failures (77.80 seconds).
The Git whitespace check passed. The full plugin checker remains a delivery check outside this
local task. Exact candidate reconstruction still compares the checked bytes, so a candidate made
with the earlier rendering needs regeneration before application with the repaired helper.

The independent reviewer used clean Git archives of the task base and candidate, with the candidate
test files copied into the base archive for the red run. The same ten cases failed for the expected
reasons on the base, with 21 assertions and 91 filtered tests. The Definition command passed 177 tests
with 556 assertions on the exact candidate (81.07 seconds). The reviewer verified Bun 1.4.5 against
the CI pin and the checksum of the locked vh-adlc 0.67.1 binary.

The reviewer also ran the ten focused cases with `--rerun-each=10 --parallel --timeout 60000`.
All 100 executions passed, with 730 assertions, 910 filtered tests and no skipped or todo results
(50.12 seconds). The owning checkout stayed clean at the reviewed commit, and the base-to-candidate
Git whitespace check passed.

## Reviews

### R-1

Target: `0efe519a907f8e9e9043236e096ea8e0db162eae`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

## State

Locally complete. The required checks passed and R-1 returned no findings on the current source,
verification inputs and Definition. The repair stays local.
