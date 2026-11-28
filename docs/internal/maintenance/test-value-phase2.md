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
- D. Journey families prove each behaviour once, at the lowest layer that can show it (reverted, see Evidence).
- E. `closure-controller` is split in two; what stays over the budgets is recorded with a reason.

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

Scripts are in [`tests/vh-adlc/evidence/test-value-phase2/`](../../../tests/vh-adlc/evidence/test-value-phase2/).
Linux CI, four workers, the `checker` job:

| Run | Commit | Result | Test-seconds | Wall |
| --- | --- | --- | ---: | ---: |
| main [46175772699](https://github.com/michielvha/vh-adlc/actions/runs/46175772699) | `266c1c12` | 4,475 pass, 0 fail | 5,674 | 1,652 s |
| A [46191359524](https://github.com/michielvha/vh-adlc/actions/runs/46191359524) | `67665845` | 4,475 pass, 0 fail | 4,578 | 1,308 s |
| B [46193458136](https://github.com/michielvha/vh-adlc/actions/runs/46193458136) | `58378adc` | 4,475 pass, 0 fail | 6,746 | 1,959 s |
| C [46196471182](https://github.com/michielvha/vh-adlc/actions/runs/46196471182) | `a57207eb` | 4,479 pass, 0 fail | 4,754 | 1,287 s |
| E [46198524024](https://github.com/michielvha/vh-adlc/actions/runs/46198524024) | `2ce60bdc` | 4,479 pass, 0 fail | 4,109 | 1,080 s |

These totals are not a measure of the change. A changes no timing and is 1,100 s below main, and B, which makes
tests cheaper, is the slowest. The runners differ. Comparisons below divide each run by the median speed of
docs-drift files this work did not touch. C adds the helper's 4 tests; no other test count changed.

Every job passed in runs A, B and E. In run C, `remote-gui` failed "two inline taps edit a URL and a field through
stock Chromium and noVNC" on its focus assertion. The push changed no remote-gui file, and
[#188](https://github.com/michielvha/vh-adlc/issues/188) has the same failure on branches without this work. The cause
was not diagnosed and the job was not rerun; it passed in E. The root `bunfig.toml` is loaded by that job and by
`paseo-hosts`, and its setup acts only on files under `tests/vh-adlc`.

A. On fedora-43 (Linux, Bun 1.4.3) with an empty cache per case (`empty-cache.sh`): at the task base
`run-approval` (2 of 2), `run-directory` (25 of 25) and `settings` (1 of 39) failed alone, and with A all three pass
with one download each. Six targets with four workers: 12 failure lines before, none after, one download. Runs of
`tests/paseo-hosts` and `tests/remote-gui` with a name filter that matches nothing printed the same result at both
commits, with no download. A run started from another directory does not load the setup.

B. The fake no longer starts `process.stdout`, about 5 of 18 ms per call on a loaded host (`native-service-timing.ts`,
two rounds of 100 calls; a rough size). `native-service-differential.ts` compares old and new over 860 cases (exit
code, stdout, stderr with source lines, carets and stack frames removed, state, call log, refs, refusals included): 0 differences in two runs
with ordinary sizes. With a 1 MB blob a few cases per run differ, because the old fake cut its output short at exit; in
every difference printed the new one returned the full size. On CI the 18 files that use the fake took 0.84 to 0.90 of
their expected time (five comparisons). Comparing A with the same four main runs, where nothing changed for them, gave
0.98, 1.05, 0.98 and 1.02.

C. The shared helper has 4 tests, run ten times, and 11 planted defects each fail an assertion
(`shared-fixture-mutants.py`). Two first attempts were not evidence, one because the test set the mode the directory
already had and one because the mutant was a syntax error; both were fixed. Normalised seconds (`ci-per-test.py`):

| File | Runs | Before | After | Tests that share | Other tests |
| --- | --- | ---: | ---: | --- | --- |
| `trial-publication` | A, B to C, E | 324 | 245 | nine at 0.02 to 0.47 | 0.94 to 0.99 (tests over 3 s) |
| `native-controller` | A, B to C, E | 294 | 229 | ten at 0.54 to 0.77, first users 0.94 and 0.95 | 1.03 |
| `closure-worker` | A, B to C, E | 287 | 264 | fifteen at 0.06 to 0.78, six at 0.93 to 1.01, first user 1.33 | 1.05 to 1.32 |
| `audit-report` | A, B, C to E | 291 | 277 | four at 0.70 to 0.83, first user 1.04 | 1.02 to 1.05 |

The first test to use a shared fixture still pays for building it. `audit-report` has one "after" run, and its saving is
about 14 to 21 s. In `closure-worker` the tests that build their own fixture got slower. It used to run alone at the end
of the run and now shares the machine, which would explain it, but that was not shown.

C's limits. A shared fixture's files are copied when a test throws, and when the next test asks for the fixture after an
unfinished one. A file's last test timing out keeps no copy, and copies hold the original absolute paths. Module-level
state was searched in `plugins/vh-adlc/scripts`: top-level `Map`, `Set`, `WeakMap`, `WeakSet` and `AsyncLocalStorage`
everywhere, and `let` and `var` in `docs-drift`, `loop`, `triage`, `docs-impact` and the top-level files. One Map stores a
path: `verified` in `settings-file.ts`, the installed binary's, outside the fixtures and rechecked on each use. The others
are keyed by object, constant, or scoped to one command. `componentAudit` and `boundary` in `triage` were not read. A search
cannot see state held in a closure inside a shared object; the one shared transport was checked by hand.

D. No variant was dropped, so no family needed a mutant set. Sharing scan, prepare and verify between two
`normal-preparation` variants was tried (`d53f9741`) and reverted (`19f9e655`): it saved 7 s of 156 on one fedora run per
side, within noise. Phase 1's refusal mutants A, B, D and E were run on that version's `matching` variant and each failed at its
refusal's assertion, with the unmutated control passing. They ran on the freshly built state. No test in that version
covered the refusals on restored state. That file is now identical to the task base, so this is history, not evidence.

E. `closure-controller` (9 cases) is split into `closure-controller` (5) and `closure-controller-resume` (4), the same titles.
Each builds its own fixture, so the split costs about one more build. In E they took 115 and 209 s, against 346 s in C.
The end of the run is no longer one file working alone: in E the last two minutes average 3.1 and 1.6 busy workers, where
the last four minutes of the main run averaged 1 or fewer. The order in which Bun hands out files was not established.

Budgets. No file is over 300 s in E, on a fast runner; `closure-worker` is at 291 s. In the same terms a runner like B's is
1.57 times slower, where several files would be over. 15 tests are over 30 s in E (33 in the main run). The list, the reasons and
the next step are in [#230](https://github.com/michielvha/vh-adlc/issues/230). [#226](https://github.com/michielvha/vh-adlc/issues/226)
records why: most of the cost is the plugin's own Git calls and the binary digest, which this work leaves alone.

## Reviews

## State

Review pending.
