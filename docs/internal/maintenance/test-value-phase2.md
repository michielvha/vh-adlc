# Maintenance: test-value audit phase 2

## Definition

Outcome: the owner's comment on [#170](https://github.com/michielvha/vh-adlc/issues/170#issuecomment-7245881535) records "start 170 phase 2", and in the
orchestrator's words: cut the docs-drift suite's cost under the
[test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md)
with one shared setup step, slimmer journey families and files under the 5-minute budget, measured on Linux CI, with changes
in a PR the owner merges. This record delivers the shared setup (A), a cheaper fake (B) and a split file (E). It does not deliver
slimmer journey families (D was tried and reverted, C was taken out) or files under the budget, and the owner's decision on both is open.

Preserved contract: no plugin runtime code, public behaviour, workflow or CI command changes. Every
behaviour a changed test guarded stays guarded. No test or variant is removed.

Task base: `b53914422bc17601a33069f53eaec77bb138efe5`.

Affected paths: `tests/vh-adlc/prepare-binary.ts`, test and fixture files under
`tests/vh-adlc/docs-drift/`, `tests/vh-adlc/evidence/test-value-phase2/` and this record.

Verification inputs: the whole `plugins/vh-adlc` tree at the task base, which the journeys copy and hash,
Bun 1.4.5 as CI uses it, and `.github/workflows/ci.yml`.

Proposed change:

- A. The docs-drift files that need the locked binary prepare it when they load, with one download per run when the
  installation succeeds. So each such file loads alone with an empty cache.
- B. The fake GitHub service replies without starting `process.stdout`.
- E. `closure-controller` is split in two.

Steps C (shared fixtures) and D (shared journey steps in `normal-preparation`) were tried and taken out. C's follow-up
is [#235](https://github.com/michielvha/vh-adlc/issues/235).

Required checks:

- A: with an empty cache, each file that imports the setup loads alone and all of them load in parallel, with a download count, and three
  files run their bodies alone and together. Before the change, each docs-drift file's bodies run alone with downloads refused, and the three together.
- B: a differential check of the old and new fake, and a CI timing comparison.
- E: the same test titles, each in one of the two files.
- The docs-drift typecheck passes. CI passes on the final head on Linux and macOS.
- Timing comes from CI. Changed files are compared with untouched files in the same run, because runner
  speed varies: untouched docs-drift files took 56% longer in one run than in another the same night.
  Local timings are leads.

## Evidence

Scripts and outputs are in [`tests/vh-adlc/evidence/test-value-phase2/`](../../../tests/vh-adlc/evidence/test-value-phase2/).
Linux CI, four workers, the `checker` job:

| Run | Commit | What it has | Result | Test-seconds | Wall |
| --- | --- | --- | --- | ---: | ---: |
| main [46175772699](https://github.com/michielvha/vh-adlc/actions/runs/46175772699) | `266c1c12` | task base's predecessor | 4,475 pass, 0 fail | 5,674 | 1,652 s |
| A [46191359524](https://github.com/michielvha/vh-adlc/actions/runs/46191359524) | `67665845` | A, with the root preload since removed | 4,475 pass, 0 fail | 4,578 | 1,308 s |
| B [46193458136](https://github.com/michielvha/vh-adlc/actions/runs/46193458136) | `58378adc` | A and B | 4,475 pass, 0 fail | 6,746 | 1,959 s |
| H, final code [46212143545](https://github.com/michielvha/vh-adlc/actions/runs/46212143545) | `1f2931d9` | A, B and E | 4,475 pass, 0 fail | 5,942 | 1,578 s |
| K, same code plus record and evidence [46214522785](https://github.com/michielvha/vh-adlc/actions/runs/46214522785) | `68b79b42` | A, B and E | 4,475 pass, 0 fail | 5,666 | 1,587 s |

Three more main runs are used below: [46171616989](https://github.com/michielvha/vh-adlc/actions/runs/46171616989) (`b251cc2d`),
[46158869250](https://github.com/michielvha/vh-adlc/actions/runs/46158869250) (`5e18d3e3`) and
[46146714323](https://github.com/michielvha/vh-adlc/actions/runs/46146714323) (`f8fb4710`). Main runs also differ from each other in merged code.

The totals do not measure the change: the runners differ. A changes no timing and is 1,100 s below main. Every job passed in all five runs of
the table. `remote-gui` failed twice in earlier runs of this branch, with test failures also recorded in [#188](https://github.com/michielvha/vh-adlc/issues/188):
the focus assertion of "two inline taps edit a URL and a field through stock Chromium and noVNC" in
[46196471182](https://github.com/michielvha/vh-adlc/actions/runs/46196471182), and `TestDaemonReplacementRevokesTheSession` at `identity_test.go:262` in
[46207835923](https://github.com/michielvha/vh-adlc/actions/runs/46207835923), which a later push cancelled. This branch changes no remote-gui file. Neither
failure was diagnosed and no job was rerun.

### A

The retained host outputs for A and B come from fedora-43 with Bun 1.4.3, not CI's 1.4.5.

`empty-cache-baseline.sh` ran each of the 121 docs-drift test files alone at the task base, on fedora-43 (Linux, Bun 1.4.3), with an empty
cache and downloads refused. Its output, from a clean clone of the task base, is `empty-cache-baseline.txt`: 38 files passed, 74 failed and named the
binary, 8 failed and passed once it was present, and `evidence-input` failed with and without it. So 82 of 121 need it. The three files named
below, together with four workers at the task base: 38 pass, 28 fail, no download.

The 83 files that import `tests/vh-adlc/prepare-binary.ts` are exactly those 82 plus `closure-controller-resume`, which the split adds. The script
`empty-cache.sh` refuses a clone with local changes and exits 1 on any unexpected result. Its output, from a clean clone of `32268985`, is
`empty-cache.txt` with no unexpected result. A stand-in for curl counts calls and serves the locked asset:

- each of the 83 files loaded alone from an empty cache: all prepared, one download each. These runs select no test and the script requires Bun's
  own no-match line and file count, so they prove loading and not the bodies
- all 83 loaded at once with six workers: one download
- `run-approval` 2, `run-directory` 25 and `settings` 39 pass alone
- the three together with four workers: 66 pass, one download
- `tests/paseo-hosts` followed by `settings` in one serial run: passes, one download
- `protocol` with downloads refused: 33 pass, no download; `settings` fails, after the installer's two tries
- the lock's holder killed with four workers waiting: one download by the waiting run, binary prepared

After a failed installation each worker tries again, so one download per run holds only when the installation succeeds. The lock is
Perl's `flock`, which the kernel releases when the holder exits. The scope is docs-drift: files in `triage`, `maintenance`, `loop`, `audit` and other
directories also need the binary and were left as they were. CI prepares the binary before the tests, so CI never saw the problem.

### B

The fake no longer starts `process.stdout`. `native-service-timing.ts` times one `gh` call through the installed wrapper of the task base and of `32268985`, alternating, with
each call's exit and reply checked: 18.4, 19.2 and 19.6 ms before and 13.2, 13.6 and 13.5 after (fedora-43, load 2.5, 100 calls a round; `native-service-timing.txt`).

`native-service-differential.sh` compares the task base's fake with the new one over 860 cases in one process per case: exit code, stdout, stderr with source lines, carets and stack frames
removed, state, call log and refs, refusals included. It exits 1 on any unexpected difference and must fail on a planted defect (every reply exits 0). Three runs on fedora-43 from a clean clone of
`6cc6b50d`, kept as `native-service-differential-1.txt` to `-3.txt`: 0 unexpected differences at a 15 KB and at an 800 KB blob, and 125 on the planted defect. The old fake
cuts long output short at exit on its own: comparing it with itself gives a truncation in two of the three runs, and against the new one 0 at 15 KB and 17 or 18 at 800 KB. A
truncation is allowed only for two endpoints and only when the new fake returned exactly what the state holds. An earlier version of the script allowed it for one endpoint and reported differences on Linux, which were this.

`ci-compare.py` divides the changed files' ratio of total seconds by the ratio of total seconds of untouched docs-drift files over 5 s
with the same test count, in the same two runs. `closure-controller` is left out because the split moved tests out of it. The table is
`python3 ci-compare.py <before log> <after log> closure-api-budget,native-controller-concurrency,native-controller,native-issue,native-recovery-entry,native-refresh,native-retained-entry,native-retained-observations,native-service,native-transport,native-trial-policy,normal-preparation-failures,normal-preparation,normal-report,normal-resolution,flat-publication-history,ordinary-recovery`, where each log is the `checker` job's (`gh run view <run> --job <job> --log`). For the other 17 files
that use the fake:

| Compared with | A, where nothing changed for them | Final code H | Final code K |
| --- | ---: | ---: | ---: |
| main 46175772699 | 0.976 | 0.821 | 0.837 |
| main 46171616989 | - | 0.888 | 0.904 |
| main 46158869250 | - | 0.821 | 0.836 |
| main 46146714323 | - | 0.855 | 0.871 |
| A 46191359524 | n/a | 0.841 | 0.856 |

Run B, where the fake is the same, against H and K gives 0.98 and 1.00. So B takes about 10 to 18% off the files that use the fake, outside the
2.4% at most that the no-change comparisons show.

### E

`closure-controller` (9 cases) is split into `closure-controller` (5) and `closure-controller-resume` (4), the same titles, checked against the task base.
Both keep phase 1's shared fixture, so the split costs about one more build. In H they took 171 and 276 s, against 463 s for the undivided file in B, on a runner
about 14% slower than H's (B to H, the untouched files take 0.88 of the time). The split lowers the per-file number and saves no compute. The end of H's run has fewer idle workers. Counting a minute's busy
workers as the test-seconds that fall in it (each test placed by its logged end and duration), the last three full minutes of H average 3.8, 3.0 and 1.5. The last four full minutes of main run
46175772699 average 1.95, 1.0, 1.0 and 1.0. Minutes are counted from the start of the run's first test. The order in which Bun hands out files was not established.

### Budgets

In H, 40 tests are over 30 s and five files over 300 s: `closure-worker` 530, `trial-publication` 431, `audit-report` 389, `native-controller` 370 and
`publication-bindings` 323. On a fast runner (A, 1,308 s wall, before the split) four were over. The five-minute budget is not met and not
claimed. In K, with the same test code as H, 35 tests and five files are over: `trial-publication` 425, `closure-worker` 401, `audit-report` 372, `native-controller` 359 and
`publication-bindings` 313. In main run 46175772699, 33 tests and six files are over.

`closure-worker` reads 530 s in H and 348 s on main, with only the setup import changed. The owner may ask whether this PR made it slower. Run alone on fedora-43 at the task base
and at `68b79b42`, alternating twice in clean clones, all four runs pass 27; the better of the two for each test totals 480 s at the base and 482 s at the head, the median per-test
ratio is 1.00 and the range 0.75 to 1.17. The host had other sessions, at load 0.9 to 5.4, so single runs (483, 544, 601, 533 s) are noise. The import is a presence check when the binary is
there. On CI, with no change to the code between H and K, it took 530 and 401 s, and main runs took 348 to 453 s. Divided by each run's untouched-file control ratio against main 46175772699, as the gating reviewer calculated it (not recomputed here), its CI time is 348, 371, 345, 348 and 357 s for the five runs
before the split that ran beside 0.65 to 0.91 other tests (A, B and three mains), 377 for K (1.57), 390 for 46218964625 (1.64), 408 for main 46171616989 (2.05) and
473 for H (2.97). Without that adjustment the raw times of the five runs, 303 to 453 s, cover most of the others. That is an association over nine runs, not an experiment.

[#230](https://github.com/michielvha/vh-adlc/issues/230) lists the 40 tests and the next step. A lead, not established: in one profile the plugin's own Git calls and the binary
digest are most of the cost ([#226](https://github.com/michielvha/vh-adlc/issues/226)). That issue counts calls and gives one profile; the CI time they cause was not measured. This
work leaves production code alone.

Setup time is not reported apart from test time, as the test strategy asks. That is a residual: the logs give no setup measurement, and it needs instrumentation in the tests. It is in
[#230](https://github.com/michielvha/vh-adlc/issues/230).

### Taken out

C built heavy fixtures once per file and restored them per test. Reviews R-1 to R-3 each found a blocking defect in its helper's handling of timeouts, so it was removed in
`1f2931d9`; its last state is `4672b4c1`. D shared the first steps of two `normal-preparation` variants and saved 7 s of 156 on one fedora run per side,
within noise; it was reverted in `19f9e655`.

### Final head

[46218964625](https://github.com/michielvha/vh-adlc/actions/runs/46218964625) ran on `839fe915`: `checker` (4,475 pass, 0 fail, 22 skip), `checker-macos`, `verify` and `paseo-hosts` passed. `remote-gui` failed
"two inline taps edit a URL and a field through stock Chromium and noVNC" at `tests/remote-gui/mobile.e2e.test.js:553`: the typed combining accent U+0301 is missing
(`[122, 233, 101, 128512]`), on Google Chrome 158.0.8127.36. That is the first failure recorded in [#188](https://github.com/michielvha/vh-adlc/issues/188), where it occurred on branches without this work. This branch changes
nothing under `plugins`, `tests/remote-gui`, `tests/paseo-hosts` or `.github`. It was not diagnosed here and not rerun. The commits after `839fe915` change only this record.
In that run 33 tests are over 30 s and five files over 300 s: `trial-publication` 417, `closure-worker` 400, `audit-report` 365, `native-controller` 348 and `publication-bindings` 304.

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
Superseded: everything above about the shared-fixture helper (step C) was removed in `1f2931d9`, and the setup-time part of F-06 is the residual in #230.

### R-2

Target: `f3a0e4bfbca98fc5a20b7ceb46470e763a45cbdc`.
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-11-29T01-44-46-01a224c2-f62f-7be3-88a4-0c107fa8f2fe.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural, the same separate-operator settings as R-1, with a fresh clone. The clone's branch tip was unchanged afterwards; its index and worktree were not checked.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `tests/vh-adlc/docs-drift/shared-fixture.ts:20-39,50-61`
EVIDENCE: Each helper has its own queue, but `first()` infers ownership from a shared cleanup list across an `await`. In a Bun 1.4.5 probe, the first build timed out, a second helper registered its roots, and the resumed first build captured those roots. The next use of the first helper overwrote a file in the second fixture. `native-controller.test.ts` and `trial-publication.test.ts` both use multiple helpers with one cleanup list. The existing timeout test acquires its fixture before timing out.
PROPOSAL: Give each build its own root list and have its callers register paths through that list. Add a Bun timeout regression that starts a second fixture while the first build is suspended.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:38,160-162,227`
EVIDENCE: At `f3a0e4bf`, `checker-macos` passed and the Linux `checker` was still running. The `remote-gui` job had already failed `TestDaemonReplacementRevokesTheSession` with `connection reset by peer`. Issue #188 records the same failure on a branch without remote-gui changes. Appending the final run link alone will leave a failed CI job to account for. [Exact-head CI](https://github.com/michielvha/vh-adlc/actions/runs/46207835923), [Issue #188](https://github.com/michielvha/vh-adlc/issues/188)
PROPOSAL: Record both checker results and the remote-gui failure. Keep the CI requirement open until it passes or the owner explicitly disposes of the known failure.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:24,30-33,71-82`; `tests/vh-adlc/evidence/test-value-phase2/empty-cache.sh:21-56`
EVIDENCE: The retained script selects zero test bodies in the 83-file standalone and parallel checks. It prints failed case statuses and the `bad` counter without making them affect its exit status. It also has no task-base run. Independent macOS probes confirmed 66 passes with one download in a three-file parallel run and 33 protocol passes with downloads refused. These establish the representative results and leave the broader before-and-after check without retained execution evidence.
PROPOSAL: Retain the actual baseline and final results for the scope promised by A. Have the script enforce the expected outcome and download count for each case, including the expected no-match outcome where it checks loading only.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/prepare-binary.ts:1-3,16-24`; `docs/internal/maintenance/test-value-phase2.md:24`
EVIDENCE: The kernel lock serializes installation. I observed one download with a valid asset and one new download after killing the lock holder. With three workers and a stand-in `curl` that returned an asset with the wrong digest, all three workers downloaded it in turn. The unconditional one-download claim exceeds what the cache and lock guarantee.
PROPOSAL: State the guarantee for a successful installation and document the retry behavior after a failed verification. If A requires a single attempt even on failure, share that outcome among the workers and test it.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:107-108,226`; `tests/vh-adlc/evidence/test-value-phase2/shared-fixture-mutants.py:27,39-47`
EVIDENCE: The runner reported all 18 mutants killed, but `failed-roots-cleaned` failed at `shared-fixture.test.ts:80` because the preceding successful use registered duplicate cleanup roots. It never reached the failing-body case. The generic `expect(` match accepts that earlier assertion, so R-1 F-07's expected-reason check remains incomplete.
PROPOSAL: Make each mutant exercise its named defect and require the specific assertion or error that demonstrates it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:113-131,227-228`; `tests/vh-adlc/evidence/test-value-phase2/ci-per-test.py:3,15-17`
EVIDENCE: The linked logs reproduce the timing tables. The step C control set includes `closure-api-budget`, `flat-publication-history` and `ordinary-recovery`, whose fake changed between A and F. Using B as the baseline for `native-controller`, so both sides have the faster fake, gives a ratio of 0.80 against the reported 0.76 from averaging A and B. The separate setup figures are Fedora spot measurements, and the record says other fixture setup was unmeasured. The CI figures still combine setup and test time. [Run A](https://github.com/michielvha/vh-adlc/actions/runs/46191359524), [Run B](https://github.com/michielvha/vh-adlc/actions/runs/46193458136), [Run F](https://github.com/michielvha/vh-adlc/actions/runs/46202884143), [Test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md#time-budgets)
PROPOSAL: Use baselines with the same fake for the fixture comparison. Retain CI measurements that report fixture build and restore time separately from test execution.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/docs-drift/shared-fixture.ts:16-18,29,34-48,67-80`; `tests/vh-adlc/docs-drift/shared-fixture.test.ts:138-146`
EVIDENCE: A final test that times out can leave both its live root and its `.pristine` copy off the cleanup list. A Bun 1.4.5 probe printed an empty cleanup list, left both trees on disk and emitted no retained-path diagnostic. The existing last-timeout test accepts extra files and checks only that the two expected live contents exist.
PROPOSAL: At file teardown, report the timed-out live root and remove its unused pristine copy. Extend the final-timeout test to assert both outcomes.
```

Dispositions: F-01, F-05 and F-07 are fixed in `1f2deffb`. F-03 is fixed by the enforcing script, its output and the task-base run kept as evidence. F-04 is fixed
in the code comment, the Definition and this record. F-06 is fixed by the table in C, the printed fixture times and the setup figures. F-02 is the CI item: both
checkers and every other job passed at `1f2deffb` (run G), and the final head's run is recorded below.
Superseded: everything above about the shared-fixture helper (step C) was removed in `1f2931d9`, and the setup-time part of F-06 is the residual in #230.

### R-3

Target: `4672b4c17c2ace80b4cf66b99e0b17b00eefb841`.
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-11-29T02-30-02-01a224ec-67bc-71f3-8acf-7205c1bb30a6.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural, the same separate-operator settings as R-1, with a fresh clone. The clone's branch tip was unchanged afterwards; its index and worktree were not checked.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/docs-drift/shared-fixture.ts:25-49,59-75,79-92`  
EVIDENCE: In a Bun 1.4.5 probe, a build created a directory and stalled. The next test using that helper timed out behind the same build. Teardown received an empty cleanup list and emitted no retained-path diagnostic. In a second probe, a body resumed after its timeout while an unrelated test ran, and the wrapper put its live root back on the cleanup list. The existing regressions exercise a build that eventually resolves and a body that stays active until retirement.  
PROPOSAL: Track build roots as they are allocated and retire a timed-out test independently of whether its promise settles. Add regressions for a build that never resolves and for a timed-out body that returns during a test using a different fixture.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/evidence/test-value-phase2/empty-cache.sh:23-46,57-69`, `tests/vh-adlc/evidence/test-value-phase2/empty-cache-baseline.sh:10-25`, `docs/internal/maintenance/test-value-phase2.md:31-34,76-91,301`  
EVIDENCE: The standalone check ignores Bun’s exit status. The parallel check accepts exit 1 without checking why. With Bun 1.4.5, both a clean no-match run and an uncaught module-load error exited 1. The baseline launches separate standalone Bun processes and records no download-attempt count. The retained final output came from a modified checkout of `58378adc`. An independent macOS run at `4672b4c1` passed the 66 representative tests with one download, leaving the broader before-and-after check in the Definition unverified.  
PROPOSAL: Make the script check Bun’s no-match diagnostic and the expected file count, and reject load errors. Retain commit-bound cold-cache results for the standalone and parallel runs promised by the Definition, with download counts and clear labels for runs that execute no test bodies.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/test-value-phase2.md:63-66,124-143,301-303`  
EVIDENCE: The linked logs reproduce the timing tables and the new fixture build, copy and restore figures. Those setup costs still sit inside the reported test durations. The logs provide no separate setup measurement for B or for unshared fixtures, so the R-2 F-06 disposition remains incomplete. B and G also use different binary setup paths. B uses the root preload and G uses per-file imports, so the comparison includes that change alongside C and E. [Run B](https://github.com/michielvha/vh-adlc/actions/runs/46193458136), [Run G](https://github.com/michielvha/vh-adlc/actions/runs/46208799352), [Test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md#time-budgets)  
PROPOSAL: Report comparable setup and test execution times separately on CI. Describe the B-to-G totals as a comparison of the two tested configurations and keep the setup measurement open until both sides are measured.

FINDING: F-04  
KIND: factual  
SEVERITY: blocking  
WHERE: `docs/internal/maintenance/test-value-phase2.md:5-8,159-172`  
EVIDENCE: The recorded owner authorization calls for files under the five-minute budget. Run G has six files above that budget, including `closure-controller-resume` at 320.07 seconds. Issue #230 tracks those overruns. The supplied direction to record journeys exceeding 30 seconds gives no disposition for the separate five-minute requirement. [Owner authorization](https://github.com/michielvha/vh-adlc/issues/170#issuecomment-7245881535), [Run G](https://github.com/michielvha/vh-adlc/actions/runs/46208799352), [Issue #230](https://github.com/michielvha/vh-adlc/issues/230)  
PROPOSAL: Keep the per-file budget open until the files meet it on representative Linux CI or the owner explicitly accepts the six overruns as residuals.

FINDING: F-05  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/test-value-phase2.md:164-171`, issue #230’s run G update  
EVIDENCE: Issue #230 lists the journeys from the faster run E and gives a count of 45 for run G without identifying the full set. The run G update also calls the two closure resumes at about 97 seconds the worst tests. Run G logs `normal resolve preserves the complete original hunk and recovers a lost close response` at 125.45 seconds. [Issue #230 update](https://github.com/michielvha/vh-adlc/issues/230#issuecomment-7248817880), [Run G](https://github.com/michielvha/vh-adlc/actions/runs/46208799352)  
PROPOSAL: Record the over-30-second journeys and their measured times in #230, and correct the longest-test claim.
```

Dispositions: F-01 by the workstream orchestrator's rule, C is taken out (`1f2931d9`) and moves to a follow-up. F-02 the script checks Bun's own no-match line and file count and
refuses a modified clone, and both sides were rerun from clean clones. F-03 the comparisons are between whole runs and the setup measurement is stated as missing. F-04
the five-minute budget is not met; the owner's decision on the remaining files is asked in the merge request. F-05 #230 is corrected and lists the 40 tests.

### R-4

Target: `68b79b42df52dac9f713669d040e4a47e1f80efc`.
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-11-29T03-10-28-01a22511-6a97-78f1-92f2-2f01212dd97b.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural, the same separate-operator settings as R-1, with a fresh clone. The clone's branch tip was unchanged afterwards; its index and worktree were not checked.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:118-127,311-317`
EVIDENCE: The owner asked for files under five minutes. The Linux checker in run H confirms five overruns, from 323 s for `publication-bindings` to 530 s for `closure-worker`. Draft PR #231 asks the owner to accept them. I found no acceptance. [Owner authorization](https://github.com/michielvha/vh-adlc/issues/170#issuecomment-7245881535) [Run H](https://github.com/michielvha/vh-adlc/actions/runs/46212143545) [PR #231](https://github.com/michielvha/vh-adlc/pull/231)
PROPOSAL: Keep the five-minute requirement open until the owner explicitly accepts the five residuals or representative Linux CI shows that the files meet the budget.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:31-36,64-82,311-312` and `tests/vh-adlc/evidence/test-value-phase2/empty-cache-baseline.sh:9-24`
EVIDENCE: The baseline runs each file’s test bodies but records no standalone download counts. The final script checks only module loading across all 83 files and runs test bodies for three representative files. I independently reproduced the 83-file parallel load and the 66 representative test passes with one download. The docs-drift typecheck passed. The retained runs still leave the broader before-and-after check in the Definition incomplete.
PROPOSAL: Retain matching standalone and parallel results with download counts for the scope in the Definition, or obtain an explicit change to the Definition that specifies collection checks plus representative test-body runs.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/evidence/test-value-phase2/empty-cache.sh:65-79` and `docs/internal/maintenance/test-value-phase2.md:71-82`
EVIDENCE: The interrupted-holder case discards the waiting Bun process’s result and checks only the download and binary counts. In a scratch macOS run, I planted a module-load error in `snapshot.test.ts`. The four-file waiting command exited 1 with the synthetic error, one download and one cached binary. Those counts satisfy the retained check. The holder-start loop also waits indefinitely if the holder exits before entering the curl shim.
PROPOSAL: Give holder startup a deadline and require the waiting run’s expected no-match diagnostic for four files, as the earlier parallel case does.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:96-116,129,203-205,264-266,311-313`
EVIDENCE: The linked Linux logs reproduce the normalized step B ratios and the split-file totals. Those durations still include fixture setup, and the record explicitly says separate setup time is missing. Removing step C resolves its fixture-specific findings, but the remaining measurements leave the setup-reporting requirement from R-3 F-03 open. [Test strategy](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/test-strategy.md#time-budgets)
PROPOSAL: Record setup and execution times separately for comparable Linux CI runs, or record an explicit disposition for the missing measurement.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:114-116`
EVIDENCE: Using each logged test’s finish timestamp and duration, I reproduced H’s estimated busy-worker averages of 3.81, 2.96 and 1.49 for its last three full minutes. Applying the same calculation to main’s last four full minutes gives 1.95, 1.00, 1.00 and 1.00. The first minute in that comparison exceeds the claimed maximum of one. [Main run](https://github.com/michielvha/vh-adlc/actions/runs/46175772699) [Run H](https://github.com/michielvha/vh-adlc/actions/runs/46212143545)
PROPOSAL: Correct the main-run comparison and record the time windows and calculation used to estimate worker occupancy.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:90-94` and `tests/vh-adlc/evidence/test-value-phase2/native-service-timing.ts:18-41`
EVIDENCE: The retained timing script builds a single-write prototype from the old fake and measures spawned processes without checking their exit status. With the task-base fixture, I measured about 20.6 ms for the original direct service and 18.0–18.2 ms for the prototype. The recorded 5 ms saving and the planted defect’s 125 differences have no retained output or exact reproduction command. The differential itself ran successfully on macOS with zero unexpected differences in 860 cases at each input size. The 1 MB run found 15 old-output truncations with complete new output.
PROPOSAL: Retain the original timing and planted-defect commands and output, or report the reproducible results and identify the timed code as a prototype.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:125,313` and issue #230’s run H update
EVIDENCE: Run H confirms 40 tests over 30 seconds. The issue lists 40 rows, but it truncates the two closure-resume titles to the same text. The CI log identifies the 84.4 s case as `hosted` and the 82.7 s case as `local`. [Issue #230 update](https://github.com/michielvha/vh-adlc/issues/230#issuecomment-7249252821) [Run H](https://github.com/michielvha/vh-adlc/actions/runs/46212143545)
PROPOSAL: Restore the full test titles and variant names in #230 so each residual points to a distinct test.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:36,137-139,315-317`
EVIDENCE: The exact-head run for `68b79b42df52dac9f713669d040e4a47e1f80efc` had a successful macOS checker, with the Linux checker and `remote-gui` still running when inspected. The local closure fixture smoke check failed during fixed-ref fetch at both the task base and the review target, so it supplies no passing journey evidence. [Exact-head CI](https://github.com/michielvha/vh-adlc/actions/runs/46214522785)
PROPOSAL: As planned in the record, append the completed exact-head results and account for any failed job before marking the CI check met.
```

Dispositions: F-01 the owner's acceptance is asked in the merge request. F-02 the Definition now says what was run. F-03 the interrupted-holder case has a deadline and requires the waiting
run's no-match line; rerun output kept. F-04 recorded as a residual in #230. F-05 corrected above, with the calculation. F-06 the scripts check every exit and compare real code; the outputs of
the differential, the planted defect and the timing are kept. F-07 #230 has the full titles. F-08 the exact-head run is run K above.

### Gate (host route)

Target: `839fe9150e715d7191f4e624089decf83c22d883`.
Reviewer: the registered vh-adlc reviewer (host route), dispatched by the owning session as an independent context at the orchestrator's direction, model reported as claude-opus-5-5. It is not a Codex review and not a
self-review. Its first pass could not read CI or the issues: it queried a misspelled owner, taken from a bad link in this record (since fixed). In the second pass it corrected its own
claim that every linked run returned 404: it had not queried them. It reported no defect in the code that
ships, two blocking conditions (the owner's budget acceptance, and final-head CI not recorded) and three further findings (dispositions describing removed code, Bun versions, the unnamed file list).

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:126-139` (Budgets), `:398` (State)
EVIDENCE: The record reports five files over the five-minute budget and 40 tests over 30 seconds in run H, and five files and 35 tests in run K. It says the budget is not met, and that the owner's acceptance is open. The test strategy at the pinned revision says a test or package over its budget fails the review. The dispatch says acceptance has not happened and must not be treated as given. The record makes no false claim here. The condition is unmet. I did not recheck the counts, because the CI logs were not reachable (F-02).
PROPOSAL: Keep the task open until the owner explicitly accepts the overruns listed in #230 or the files meet the budget, then record the owner's words and link.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:37` (required check), `:150-152` (Final head), `:394` (R-4 F-08 disposition)
EVIDENCE: The Definition requires CI to pass on the final head on Linux and macOS. The Final head section holds only a statement that the result will be recorded later. The R-4 F-08 disposition names run K, which belongs to `68b79b42`, four commits before this target. I could not read any CI result myself. The active `gh` account received HTTP 404 for `michielvh/vh-adlc`, for every run the record links, and for issues 170, 226, 230 and 235, and an unauthenticated request also returned 404. I did not switch accounts. No final-head CI result, CI timing or pass count in the record was observed in this review. One fact reduces the risk: outside the evidence directory, no file under `tests/vh-adlc` changed between `1f2931d9` (run H) and this target.
PROPOSAL: Record the completed result of every job for the exact final head. Have a reviewer whose `gh` account can read the repository check the linked runs, issue #230 and the owner comment on #170, or supply the logs.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:217-218` (R-1 dispositions), `:277-279` (R-2 dispositions)
EVIDENCE: Two dispositions no longer match the record. R-1 F-06 says it is fixed in this record by run IDs, the calculation and "setup times where measured". R-2 F-06 says it is fixed by "the table in C, the printed fixture times and the setup figures". The record has no step C table, no printed fixture times and no setup figures, and lines 141-142 say setup time is not reported. R-1 F-01, F-02 and the shared-fixture half of F-07, and R-2 F-01, F-05 and F-07, are likewise described as fixed by helper code that `1f2931d9` removed. A reader would take removed evidence as present. The R-3 dispositions state the removal correctly.
PROPOSAL: Add one line to the R-1 and R-2 dispositions saying that the step C findings were superseded by the removal in `1f2931d9`, and that the setup-time part of each F-06 is now the residual in #230.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: `docs/internal/maintenance/test-value-phase2.md:18-19,68,74-75,92-98`; `tests/vh-adlc/evidence/test-value-phase2/empty-cache.txt`
EVIDENCE: The verification inputs name Bun 1.4.5 as CI uses it. The baseline, the timing and the three differential outputs were taken with Bun 1.4.3, and `empty-cache.txt` records no Bun version. The testing convention asks for versions to be checked before local evidence counts as matching CI. My own run of the differential on Bun 1.4.5 (macOS) agrees with the retained result, so the fake's correctness is not in doubt. The empty-cache and per-call timing results were not rerun on 1.4.5.
PROPOSAL: State that the retained host evidence for A and B was taken on 1.4.3 and not on CI's version, and print the Bun version in `empty-cache.sh`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: `docs/internal/maintenance/test-value-phase2.md:101-113`
EVIDENCE: The B table covers "the other 17 files that use the fake", but the record keeps neither their names nor the pattern argument passed to `ci-compare.py`, so the table cannot be reproduced from the retained files alone. By reading the imports and installer calls I counted 14 files that install the fake directly, plus `closure-api-budget`, `flat-publication-history` and `ordinary-recovery` through fixtures, which gives 17 with both closure-controller files excluded. The ratios themselves were not recomputed.
PROPOSAL: Keep the exact command, with the 17 names, next to the script.
```

It then read CI and compared every number in this record with it: job results and pass counts, the counts over 30 s and over 300 s, the B ratios with the recorded command,
the split times, the worker occupancy and the `closure-worker` figures all match, apart from the wording it then raised as F-06 to F-10. Its F-06 is the final-head CI; F-07 to F-10
are fixed above.

Second pass, on `5d605894`, records as returned:

```text
TARGET: 5d605894cf50ca545303d2a952a2f803fbfa2d03

CORRECTION TO MY FIRST REPORT: F-02's 404 evidence was my error. I queried owner `michielvh`, taken from the issue 170 link, although `git remote -v` had printed `michielvha` in my own output. The record's run links already used `michielvha`, so my statement that every linked run returned 404 was false. I never queried those URLs. The repository is public, and I can read it with the same account.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/test-value-phase2.md:37` (required check), Final head section; PR #231 body
EVIDENCE: The required check "CI passes on the final head" is unmet. Run 46218964625 on `839fe915` concluded `failure` because `remote-gui` failed. Its other check jobs passed, and the record describes this correctly. Run 46221152162 on the current HEAD `5d605894` was in progress when last read, with only `verify` complete. The failure is undiagnosed. Issue #188 records the same failure on PR #182, and this branch changes no remote-gui file. The testing convention still counts a failure as one. PR #231 says remote-gui "failed twice on earlier heads" and passed in run H, and omits the failure on 839fe915.
PROPOSAL: Record the HEAD run when it completes. If `remote-gui` fails again, get the owner's explicit disposition. Update the PR body with the 839fe915 failure.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md:5-8` (Outcome)
EVIDENCE: The comment https://github.com/michielvha/vh-adlc/issues/170#issuecomment-7245881535 quotes the owner as "start 170 phase 2". It adds, as the orchestrator's record, "one shared setup step, slimmer journey families, files under the 5-minute budget", measured on Linux CI in a PR the owner merges. The quote is right, but the Outcome leaves out the slimmer journey families and the under-five-minutes target and puts "report what stays over its budgets with the reason" in their place, which that comment does not say. The PR says "The owner asked for files under it", which matches. Neither says the journey-slimming part was not delivered. The PR says only that step D saved nothing measurable and was reverted. The record links the issue rather than the comment.
PROPOSAL: Quote the comment's scope, link the comment, and name both the missed file budget and the undelivered journey slimming in the acceptance request.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md`, Budgets, the closure-worker paragraph ("Its CI time rises with the tests running beside it")
EVIDENCE: The figures reproduce, but the raw numbers do not show the claim. The five runs with 0.65 to 0.91 other tests span 303 to 453 s. The runs with 1.57 (401 s), 1.64 (400 s, run 46218964625) and 2.05 (427 s) all lie inside that span, and only H (530 s) lies outside it. Dividing each time by that run's untouched-file control ratio against main 46175772699, with m2, m3 and m4 (46171616989, 46158869250, 46146714323) derived through H, gives about 348, 371, 345, 348 and 357 s for the five, 377 (K), 390 (46218964625), 408 (m2) and 473 (H). That does show the association. The record gives no such adjustment.
PROPOSAL: Give the adjusted times, or drop the claim that the listed times rise with the tests beside them.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: `docs/internal/maintenance/test-value-phase2.md`, E (runner "about 12% slower", worker occupancy), B ("the 2%"), Budgets ("303 to 452 s", "2.07"); PR #231 body
EVIDENCE: B to H control ratio is 0.880, so H is 12% faster and B's runner is about 14% slower than H's. A against main is 0.976, so that no-change comparison is 2.4% off. The slowest of the five is 452.9 s and the sixth run's average is 2.05 by my calculation. The occupancy figures match only when minutes are counted from the first test's start, which the record does not say. Anchored on the last test's end, H's last three minutes give 3.79, 2.49 and 1.23 and main's last four 1.49, 1.0, 1.0 and 1.0. No conclusion changes.
PROPOSAL: Correct the numbers and state the anchor.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/test-value-phase2.md`, Gate (host route)
EVIDENCE: The section says the first pass could not read CI "because a link in this record misspelled the repository owner". The record's run links were correct. The link misled me about the owner, and I then failed to use the owner that the remote showed. The stored F-02 text contains my false 404 statement.
PROPOSAL: Keep the stored F-02 unedited as history and add a line beside it giving the correction above.
```

Dispositions of the first pass: F-01 the merge request asks for the owner's acceptance. F-02 the final-head run is recorded above. F-03, F-04 and F-05 are fixed in this record.

## State

R-1 to R-4 are stored. R-4 found no defect in the code that ships, only acceptance, wording and evidence items, which are fixed or dispositioned above. The Definition changed after R-4, so the maintenance procedure needs a further review or a host gating pass, which is asked of the workstream orchestrator. The owner's acceptance of the budget overruns is open.
