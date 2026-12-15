# Preserve whitespace in context symlink targets

## Definition

Outcome: Fix the path classification failures observed in [#313](https://github.com/michielvha/vh-adlc/issues/313) when a committed symlink points to an in-tree file or directory whose name starts or ends with a space.

Preserved contract: The context command follows in-tree links and compares actual file content. It reports changed, removed and locally absent paths under AC-04 through AC-06 in [Context freshness hardening](../../specs/context-freshness-hardening.md#acceptance-criteria). The existing path validation and containment checks govern what it may read.

Task base: `5353e882d724c2e7181b493b21e5cb1cfcb10d17`.

Affected paths: `plugins/vh-adlc/scripts/loop/freshness.ts`, `tests/vh-adlc/loop/context-freshness.test.ts` `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` and this record.

Verification inputs: The context CLI, policy loader, settings reader and binary lock under `plugins/vh-adlc`, Git, Bun and repository conventions at `bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

Proposed change: Preserve Git's symlink blob text for committed target resolution. Add local Git fixtures with significant spaces in file and directory names. Increment the plugin patch version in both manifests for the shipped change.

Required checks: Observe the focused regressions fail on the base implementation. Run `bun test tests/vh-adlc/loop/context-freshness.test.ts --timeout 60000` and `git diff --check` on the repair, plus the package version check. Obtain an independent maintenance review of the local candidate.

## Evidence

Conventions resolved from the repository pin at `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Prose checked against `guides/humanize-prose.md` at that revision.

Git preserved the surrounding spaces in the committed symlink blobs. The resolver used the Git
helper's trimmed output, which made it look up a different path. The resolver now reads untrimmed
output for the symlink blob. The helper supplies the same trimmed output for its other callers.

The focused suite ran with Bun 1.4.5, Apple Git 2.54.0 and the lock-verified vh-adlc 0.49.0 YAML reader.
With the four new cases and the base implementation, 50 passed and the four new cases failed.
Both AC-04 cases returned `removed` for readable files. AC-05 returned `edited` with a local path.
AC-06 returned `current` with `read: null`. The repaired working tree passed all 54 tests with
183 assertions, including the existing containment and chained-link cases.

The independent reviewer reran the bounded suite at the exact candidate. All 54 tests passed
with 183 assertions, and the diff check passed. The reviewer also ran the four new cases with
the base source and the candidate's test file. Each failed at its expected state assertion.

## Reviews

### R-1

Target: `2e5cb69d27893ebb22ccb7b41c875da878f167b6`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

### R-2

Target: `0eab9b2c9875ff87003e24643820fb9d5874b27e`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

The reviewer ran the focused suite with the lock-verified 0.67.0 binary. All 54 cases
passed with 183 assertions. Each of the four new cases failed with the earlier source
and passed in ten consecutive runs with the repair. The package version check passed,
and the two manifests differ from main only in their 0.54.2 version fields.

## State

Locally complete. The required checks passed and R-2 found no issues at the reviewed candidate.
The source and Definition still match the reviewed commit.
