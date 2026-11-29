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

Affected paths: `tests/vh-adlc/prepare-binary.ts`, test and fixture files under
`tests/vh-adlc/docs-drift/`, `tests/vh-adlc/evidence/test-value-phase2/` and this record.

Verification inputs: the whole `plugins/vh-adlc` tree at the task base, which the journeys copy and hash,
Bun 1.4.5 as CI uses it, and `.github/workflows/ci.yml`.

Proposed change:

- A. The docs-drift files that need the locked binary prepare it when they load, with one download per run when the
  installation succeeds. So each such file loads alone with an empty cache.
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
| F, after review R-1 [46202884143](https://github.com/michielvha/vh-adlc/actions/runs/46202884143) | `aafb6e29` | 4,482 pass, 0 fail | 4,229 | 1,108 s |

Three more main runs are used below: [46171616989](https://github.com/michielvha/vh-adlc/actions/runs/46171616989) (`b251cc2d`),
[46158869250](https://github.com/michielvha/vh-adlc/actions/runs/46158869250) (`5e18d3e3`) and
[46146714323](https://github.com/michielvha/vh-adlc/actions/runs/46146714323) (`f8fb4710`). Main runs also differ from each other in merged code.

The totals do not measure the change. A changes no timing and is 1,100 s below main, and B, which makes tests cheaper, is the
slowest: the runners differ. The only added tests are the shared helper's own, 4 in C and 3 more in F.

Every job passed in runs A, B, E and F. In run C, `remote-gui` failed "two inline taps edit a URL and a field through
stock Chromium and noVNC" on its focus assertion. The push changed no remote-gui file, and
[#188](https://github.com/michielvha/vh-adlc/issues/188) has the same failure on branches without this work. The cause was not
diagnosed and the job was not rerun. Runs A to E still had the root preload that R-1 led to removing; F does not.

### A

Each of the 123 docs-drift test files then present ran alone on fedora-43 (Linux, Bun 1.4.3) with an empty cache and downloads
refused. 75 stopped and named the binary, and 8 more failed and passed once it was present. Those 83 import
`tests/vh-adlc/prepare-binary.ts`; the other 40 do not. `evidence-input` fails one test on that host with and without the binary.
`empty-cache.sh` then checked the result with a stand-in for curl that counts calls and serves the locked asset:

- each of the 83 loaded alone from an empty cache: all prepared, one download each
- all 83 loaded at once with six workers: one download (the run reports no matching test, because nothing is selected)
- `run-approval` 2, `run-directory` 25 and `settings` 39 pass alone; before this work all of the first two and one of the third failed
- the three together with four workers: 66 pass, one download
- `tests/paseo-hosts` followed by `settings` in one serial run: passes, one download
- `protocol` with downloads refused: 33 pass, no download, as at the task base
- the lock's holder killed with four workers waiting: one download by the waiting run, binary prepared

The scope is docs-drift. Files in `triage`, `maintenance`, `loop`, `audit` and other directories also need the binary and were left as they are.

### B

The fake no longer starts `process.stdout`, about 5 of 18 ms per call on a loaded host (`native-service-timing.ts`, two rounds of
100 calls; a rough size). `native-service-differential.ts` compares old and new over 860 cases: exit code, stdout, stderr with source
lines, carets and stack frames removed, state, call log and refs, refusals included. It now exits 1 on an unexpected difference, shown on a planted
defect (125 differences). Result: 0 unexpected differences at ordinary sizes. With a 1 MB blob, 4 cases where the old fake cut its output short
and the new one returned exactly the blob's bytes; a truncation is allowed only then.

`ci-compare.py` divides the changed files' ratio of total seconds by the ratio of total seconds of untouched docs-drift files over 5 s
with the same test count, in the same two runs. The 18 files that use the fake:

| Compared with | A, where nothing changed for them | B |
| --- | ---: | ---: |
| main 46175772699 | 0.978 | 0.843 |
| main 46171616989 | 1.045 | 0.899 |
| main 46158869250 | 0.980 | 0.843 |
| main 46146714323 | 1.017 | 0.876 |
| A 46191359524 | n/a | 0.861 |

### C

The shared helper has 7 tests, run ten times, including a real Bun timeout whose body writes during the next test. 18 planted defects
each fail the named check for the expected reason and the unmutated helper passes (`shared-fixture-mutants.py`, which exits 1 otherwise).
R-1 found that the first version was wrong: a timed-out body could write into the next test's fixture, and tests shared mutable values.
The current one retires a fixture whose test fails or outlives its timeout and copies plain objects, arrays, maps, sets and bytes for each
test. Functions and class instances are still shared between tests.

`ci-per-test.py` gives per-test seconds normalised by the median speed of untouched docs-drift files. File totals are not enough, because
single files vary by up to 25% between runs. Before is A and B (and C for `audit-report`); after is one run, F.

| File | Before | After | Ratio | Tests that reuse the fixture | Tests that build their own |
| --- | ---: | ---: | ---: | --- | --- |
| `trial-publication` | 333 | 246 | 0.74 | nine at 0.02 to 0.46 | 0.93 to 0.98 (tests over 3 s) |
| `native-controller` | 302 | 230 | 0.76 | ten at 0.54 to 0.77 | 1.00, first users 0.92 |
| `audit-report` | 299 | 285 | 0.95 | four at 0.70 to 0.83 | 1.02 to 1.05 |
| `closure-worker` | 295 | 300 | 1.02 | fifteen at 0.06 to 0.78, six at 1.04 to 1.15 | 1.09 to 1.52, first user 1.42 |

`closure-worker` shows no saving on CI. Its unshared tests read slower in all three runs after the change, for a reason that is
not established. It used to run partly alone at the end of the run, and contention is the likely cause. Run alternately before and
after on fedora-43 (base `58378adc`, then `aafb6e29`, twice, load 1.5 to 3), it took 515 and 452 s before and 320 and 324 s after, with the
unshared tests at 0.96 to 1.00. So the sharing itself saves time, and CI shows none of it for this file. CI is the evidence this
work uses; the fedora result is recorded as what CI does not show.

Setup reported apart from test time, as the test strategy asks: one fedora run measured the default closure fixture at 1.1 to 1.9 s plus
5.8 to 7.3 s to collect its worker inputs, the publication fixture at 6.4 to 9.2 s, the shared closure fixture at 19.6 s to build, and a restore at 0.15 to 0.18 s.
The other fixtures' setup share was not measured, so per-test times in the table still contain it.

Module-level state was searched in `plugins/vh-adlc/scripts`: top-level `Map`, `Set`, `WeakMap`, `WeakSet` and `AsyncLocalStorage`
everywhere, and `let` and `var` in `docs-drift`, `loop`, `triage`, `docs-impact` and the top-level files. One Map stores a path: `verified`
in `settings-file.ts`, the installed binary's, outside the fixtures and rechecked on each use. The others are keyed by object, constant, or
scoped to one command. `componentAudit` and `boundary` in `triage` were not read. A search cannot see state held in a closure inside a shared
object; the one shared transport was checked by hand.

### D

No variant was dropped, so no family needed a mutant set. Sharing scan, prepare and verify between two `normal-preparation`
variants was tried (`d53f9741`) and reverted (`19f9e655`): it saved 7 s of 156 on one fedora run per side, within noise. Phase 1's
refusal mutants A, B, D and E were run on that version's `matching` variant and each failed at its refusal's assertion, with the unmutated
control passing. They ran on freshly built state, and no test in that version covered the refusals on restored state. That file
is now identical to the task base except for the setup import, so this is history, not evidence.

### E

`closure-controller` (9 cases) is split into `closure-controller` (5) and `closure-controller-resume` (4), the same titles. Each builds
its own fixture, so the split costs about one more build. In run E they took 115 and 209 s, against 346 s in C.

### Budgets

In run F no file is over 300 s and 16 tests are over 30 s; `closure-worker` is at 299.9 s. On a runner like B's (1.57 times slower than E) several
files would be over, so the five-minute budget is not claimed as met. The list, the reasons and the next step are in
[#230](https://github.com/michielvha/vh-adlc/issues/230). A lead, not established: in one profile the plugin's own Git calls and the binary
digest are most of the cost ([#226](https://github.com/michielvha/vh-adlc/issues/226)). That issue counts calls and gives one profile; the CI time
they cause was not measured.

### Final head

The final head's CI run is recorded below once it finishes.

## Reviews

### R-1

Target: `f9aa1668926b6e6f7a6d236afc54f88e38517dd9`.
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-11-29T00-12-11-01a2246e-3194-7af3-a7cc-5abdc6bcb9c7.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. Separate operator run authorised by the workstream orchestrator, because the command route has no maintenance-review kind
([#205](https://github.com/michielvha/vh-adlc/issues/205)): a fresh clone of the pushed branch under `$TMPDIR`, with the clone as working directory and
`env -i PATH HOME TMPDIR USER LANG TERM=dumb codex exec -m gpt-6.2-sol --json -s workspace-write`, Codex CLI 0.172.0, with the dispatch inputs as the prompt.
The clone's branch tip was unchanged afterwards. Its index and worktree were not checked, and the owning worktree's HEAD and status were clean.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/docs-drift/shared-fixture.ts:28-56`  
EVIDENCE: A Bun 1.4.5 probe timed out one fixture user, let the next test restore the fixture, then resumed the first test. The second test read the first test’s late write. The existing test at `shared-fixture.test.ts:48` simulates an unfinished call without leaving an active test body.  
PROPOSAL: Retire the old fixture when a test body is still active and use fresh roots for the next test. Add a regression that triggers a real Bun timeout and resumes the timed-out body during the next test.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/docs-drift/shared-fixture.ts:33,79-89`  
EVIDENCE: Every `get()` returns the same object. A scratch test changed a `Map` entry with `set()` and the next test saw the change. The existing guard checks mutation of a value inside the map. The helper also leaves buffers mutable, and the shared closure-worker fixture retains source buffers used to compute quote hashes.  
PROPOSAL: Give each test its own mutable values and exercise map membership and buffer writes in the isolation check.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `bunfig.toml:2`, `tests/vh-adlc/setup.ts:12`  
EVIDENCE: With an empty cache and downloads disabled, `protocol.test.ts` passed all 33 cases at the base and ran zero cases at HEAD because the root preload tried to download the binary. With downloads available and an empty cache, `settings.test.ts` passed alone with one download but failed without a download when selected together with `tests/paseo-hosts` in a serial invocation.  
PROPOSAL: Bind preparation to tests that need the binary and verify both an offline protocol run and a mixed serial run from empty caches.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/setup.ts:38-46`  
EVIDENCE: Two workers can read the same dead holder. One removes the guard and acquires it, then the other deletes the new guard based on its earlier read. A third worker can then start a second download. An empty guard left by a holder that dies before writing its PID also survives every retry.  
PROPOSAL: Use a lock that releases on process exit or checks ownership atomically during recovery. Verify both interrupted creation and parallel recovery from a dead holder.

FINDING: F-05  
KIND: factual  
SEVERITY: blocking  
WHERE: `docs/internal/maintenance/test-value-phase2.md:38,54`  
EVIDENCE: On `f9aa1668`, the macOS checker passed while the Linux checker was still running. The completed Linux run E belongs to `2ce60bdc`. The independent docs-drift typecheck and 70 targeted tests passed. The additional macOS native-transport run failed, and its first failing case also failed at the task base. [Exact-head CI](https://github.com/michielvha/vh-adlc/actions/runs/46200389715), [Run E](https://github.com/michielvha/vh-adlc/actions/runs/46198524024)  
PROPOSAL: Record the completed Linux result for the exact head before marking the required CI check met.

FINDING: F-06  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/test-value-phase2.md:56-58,76-78,110-117`  
EVIDENCE: Step B’s script divides by the ratio of summed control times. For A to B it uses `1.559` and prints `0.861`, while the median control ratio is `1.548`. The record omits three of the four main-run IDs used for the comparisons. The timings also combine fixture setup with test execution, and #226 reports Git call counts rather than elapsed time attributable to Git and hashing. [Run A](https://github.com/michielvha/vh-adlc/actions/runs/46191359524), [Run B](https://github.com/michielvha/vh-adlc/actions/runs/46193458136), [Issue #226](https://github.com/michielvha/vh-adlc/issues/226), [Test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md#time-budgets)  
PROPOSAL: Record the run IDs and calculation for each comparison, and report fixture setup separately from test time. Describe the Git and hashing attribution as a lead until it is timed.

FINDING: F-07  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/evidence/test-value-phase2/native-service-differential.ts:38-44`, `tests/vh-adlc/evidence/test-value-phase2/shared-fixture-mutants.py:21-23`  
EVIDENCE: The differential script exits zero for any differences. I observed zero differences in 860 ordinary comparisons and five large-output differences consistent with old-output truncation. The mutant runner counts any nonzero exit as a kill. All 11 mutants failed on rerun, but `throw-not-kept` raised `ENOENT` while evaluating an assertion argument, so the record’s claim of 11 assertion failures overstates the result.  
PROPOSAL: Make the differential check fail on unexpected differences and verify the complete new blob bytes for the allowed truncation case. Require each mutant to fail for its expected reason and describe the missing-file result accurately.
```

Dispositions: F-01 to F-04 and F-07 are fixed in `aafb6e29` (retired fixtures and per-test copies; the preload removed and the setup imported by the 83 files
that need it; a kernel lock; the evidence scripts fail on unexpected results). F-05 closes when the final head's run is recorded below. F-06 is fixed
in this record: run IDs, the calculation, setup times where measured, and the Git attribution as a lead.

## State

Review pending: R-2 on the commit that records this, after its CI.
