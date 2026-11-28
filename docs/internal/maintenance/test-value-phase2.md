# Maintenance: test-value audit phase 2

## Definition

Outcome: cut the cost of the docs-drift tests under the
[test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md),
as the owner asked with "start 170 phase 2" on [#170](https://github.com/michielvha/vh-adlc/issues/170),
and report what stays over its budgets with the reason.

Preserved contract: no plugin runtime code, public behaviour, workflow or CI command changes. Every
behaviour a changed test guarded stays guarded. A variant is dropped only with a full mutant set for its
family.

Task base: `b53914422bc17601a33069f53eaec77bb138efe5`.

Affected paths: `bunfig.toml`, `tests/vh-adlc/setup.ts`, test and fixture files under
`tests/vh-adlc/docs-drift/`, `tests/vh-adlc/evidence/test-value-phase2/` and this record.

Verification inputs: the whole `plugins/vh-adlc` tree at the task base, which the journeys copy and hash,
Bun 1.4.5 as CI uses it, and `.github/workflows/ci.yml`.

Proposed change:

- A. One setup step downloads the locked binary at most once per run, and every docs-drift file runs alone.
- B. The fake GitHub service replies without starting `process.stdout`.
- C. Heavy fixtures are built once per file and restored for each test.
- D. Journey families prove each behaviour once, at the lowest layer that can show it.
- E. Files still over five minutes, or at the end of the run, are split or recorded with a reason.

Required checks:

- A: files run alone and in parallel with an empty cache, before and after, with a download count.
  `tests/remote-gui` and `tests/paseo-hosts` are unaffected.
- B: a differential check of the old and new fake.
- C: the same tests run and pass, the helper's own tests fail on planted defects, and module-level state
  keyed by path is searched for.
- D: logged mutants for every family that loses a variant.
- The docs-drift typecheck passes. CI passes on the final head on Linux and macOS.
- Timing comes from CI. Changed files are compared with untouched files in the same run, because runner
  speed varies: untouched docs-drift files took 56% longer in one run than in another the same night.
  Local timings are leads.

## Evidence

To be completed as the runs finish.

## Reviews

## State

Active.
