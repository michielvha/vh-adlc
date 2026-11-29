# Maintenance: repeated Git calls in docs-drift commands

## Definition

Outcome: cut the plugin's repeated Git calls in docs-drift, so users and the test suite pay less, without weakening a check
([#226](https://github.com/michielvha/vh-adlc/issues/226)). The workstream orchestrator dispatched it after the owner's "start the follow ups immediately". The
dispatch grants bounded maintenance if the change qualifies, a push, and delivery through a PR ("Code goes through a PR, and the owner merges"). The digest work the issue also
names is left alone; see Remaining cost.

Harm: one user-run `publish` on a two-document fixture repository starts 3,892 Git processes for 200 distinct commands.

Preserved contract: every call still reads live and no result is kept between calls. What the task base refuses is still refused. Refusal messages can differ, and a snapshot refuses an
unreadable tree entry before missing or invalid settings, where the base read the settings first. No option, stored format, permission or trust boundary changes. The #157 decision stands, and the verified
binary is still hashed before every use.

Task base: `ba3e3c7089f6bc42438e880eae61ded08d10fab9`, merged with main at `e9522559`, which changes no docs-drift script or test.

Affected paths: `plugins/vh-adlc/scripts/docs-drift/settings.ts` and `snapshot.ts`, both plugin manifests (0.43.0),
`tests/vh-adlc/docs-drift/git-process-count.test.ts`, `tests/vh-adlc/evidence/docs-drift-git-calls/` and this record.

Verification inputs: the docs-drift scripts and tests, Bun 1.4.5, and `.github/workflows/ci.yml`.

Proposed change: ask Git several questions in one process.

- `loadCommittedSettings()`: 5 Git processes become 2. One `ls-tree` names the three settings paths; one `cat-file --batch-command` shows that the ID is a commit and returns the blob.
- A snapshot: 12 Git processes become 5. One `rev-parse` answers the root, shallow state, grafts path and exact commit. The settings come from the tree the snapshot already reads, so
  it reads them once instead of twice. That `ls-tree` now lists directories too (`-t`), so every row at a settings path counts. `rev-list`, the tree's `cat-file` and `log` are unchanged.
- `captureRepositoryState()` and the protected Git paths ask related `rev-parse` questions in one process. A path that holds a newline falls back to one process per question.

Required checks:

- Counts and elapsed time of the same user-run scan, prepare, verify, publish and resume, before and after, on macOS and Linux.
- Tests that each live check refuses after an earlier successful read in the same command, each failing on its planted defect, and passing on the task base.
- The docs-drift typecheck and the full CI run on the final head, on Linux and macOS, with the boundary tests of #238 executed.
- CI timing against untouched files in the same runs.

## Evidence

Scripts and outputs are in [`tests/vh-adlc/evidence/docs-drift-git-calls/`](../../../tests/vh-adlc/evidence/docs-drift-git-calls/).

### User-run commands

`trace.ts` counts what each `cli.ts` process starts itself while `normal-preparation.test.ts` "matching" drives the public commands against its small fixture
repository and a fake `gh`. The task base and the plugin code of `c2f270f8` alternated for two rounds on the owner's Mac (Bun 1.4.5, load 2.5 to 3.5) and on fedora-43 (Linux, Bun 1.4.3, load 2 to 5).
Counts are the same in every round and on both hosts. The times are local leads and include the trace's own cost; Linux varied between rounds. The outputs are `counts-mac.txt` and `counts-linux.txt`.

| Command | Git calls | Mac seconds, a and b | Linux seconds, a and b |
| --- | ---: | ---: | ---: |
| scan | 127 to 85 | 2.2, 2.1 to 1.8, 1.7 | 1.2, 0.7 to 0.9, 0.6 |
| prepare | 643 to 430 | 9.1, 9.1 to 6.8, 6.9 | 4.0, 3.2 to 2.9, 2.6 |
| verify | 1,515 to 1,022 | 19.0, 18.8 to 13.5, 13.5 | 6.7, 5.6 to 4.9, 4.6 |
| publish | 3,892 to 2,431 | 61.1, 61.0 to 45.2, 45.3 | 27.7, 20.7 to 18.8, 17.7 |
| resume | 1,078 to 703 | 15.2, 15.2 to 11.1, 11.2 | 5.2, 4.9 to 4.2, 4.2 |

### Remaining cost, and an option considered

`publish` still reads settings 233 times, as before, and each read hashes the verified binary in process and runs it. `hash.txt` holds the times of each alone: on the Mac a hash
takes 2.6 ms and a run 3.0 ms; on fedora-43, whose CPU has no SHA extensions, a hash takes 17.5 to 19.4 ms and a run 1.8 to 2.1 ms. So 233 hashes are about 0.6 s of the Mac's 45 s publish (1%) and
about 4.3 s of fedora-43's 18 s (about 23%). The fixture's `gh` is local, so a real publish's share is smaller.

Considered: skip the hash while the binary's device, inode, size, mtime and ctime are unchanged since the last hash. Decided against by the workstream orchestrator on 2026-11-29, on this
session's recommendation: the gain is seconds on a CPU without SHA extensions and almost nothing elsewhere, and it weakens a security check. Today's behaviour stays.

### Tests

`git-process-count.test.ts` has 35 cases. Each refusal case reads successfully first, then changes the repository inside the same command and expects a refusal: missing and truncated objects, a
removed settings tree, an earlier commit's object, shallow and grafted history, and a `git log` that starts failing. Others check IDs that name another object type, settings committed under another suffix, as a directory, a
link, beside a directory, or twice, and a directory that is not the repository root. Checkouts and bare stores are both covered. On the task base 34 of the 35 pass; the other one is the process counts.

`mutate.py` plants 23 defects in a scratch copy; `mutants.txt` shows that every one fails a test.

### Linux CI

Main's run [46257614497](https://github.com/michielvha/vh-adlc/actions/runs/46257614497) at `e9522559`: 4,550 pass, 0 fail, 22 skip. The two runs of this design before the gating pass, both with every job passing:
[46261130558](https://github.com/michielvha/vh-adlc/actions/runs/46261130558) at `c2f270f8` and [46264055579](https://github.com/michielvha/vh-adlc/actions/runs/46264055579) at `53c8f57f`, each with
4,578 pass, 0 fail, 22 skip. The 28 extra passes are the cases at the time. The boundary tests of [#238](https://github.com/michielvha/vh-adlc/issues/238) ran in all three.

`ci-compare.py` sums the docs-drift files and divides by the ratio of the other test files over 2 s in the same two runs. Its inputs are the logs of the Linux `checker` job alone
(`gh run view --job <id> --log`). Every docs-drift file can reach the changed readers, so the controls are other files.

| Comparison | Controls | Docs-drift | Docs-drift against controls |
| --- | ---: | ---: | ---: |
| main `ba3e3c70` to `c2f270f8` | 1.243 | 1.120 | 0.900 |
| main `e9522559` to `c2f270f8` | 1.439 | 1.323 | 0.920 |
| main `ba3e3c70` to `53c8f57f` | 0.828 | 0.744 | 0.899 |
| main `e9522559` to `53c8f57f` | 0.959 | 0.879 | 0.916 |
| main `ba3e3c70` to main `e9522559`, no change | 0.862 | 0.846 | 0.981 |

So CI shows about 8 to 10% for the docs-drift files, where two main runs differ by 2%. The local journeys gain more: 26% of the elapsed time of this publish on the Mac. I do not know why CI shows less. Single
files vary: `closure-worker` was 0.85 and 0.87 against the controls at `c2f270f8` and 1.13 and 1.16 at `53c8f57f`, which has the same code.

An earlier design kept commit-determined content for the length of one command. Review R-1 showed that it hid refusals the task base makes, so it was removed. Its record and measurements are in the branch history at `aadbca9d`.

## Reviews

### R-1

Target: `aadbca9d8eb746222503f576cf0bb8501f5667a9`, the earlier design. Operator run authorised by the workstream orchestrator: a fresh private clone, `codex exec -m gpt-6.2-sol -s workspace-write`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Snapshot reuse
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/snapshot.ts:55` checks object presence, then line 101 returns the cached tree. In a scratch repository, truncating a document blob after the first capture left `rev-list --missing=print` at exit 0 with no missing objects reported. The task base refused the second capture with `Git collection failed`. The target returned the cached snapshot.
PROPOSAL: Preserve the live check that reads blob contents and refuses unreadable objects. Add a regression case for a present but unreadable blob.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Committed settings reuse
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/settings.ts:531` checks the commit and cached blob by ID. It skips the settings path lookup at lines 543–549. After warming `loadCommittedSettings()` inside an operation, I removed the `.vh-adlc` subtree object while leaving the commit and settings blob present. The task base refused with `Git collection failed`. The target returned settings.
PROPOSAL: Keep the committed settings path, mode and suffix checks live before reusing a parsed value. Add a regression case that removes the subtree while leaving the blob present.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Verified binary checks
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/settings.ts:523–526` returns cached settings without reaching `readYAML()` at line 551 or its binary verification. After warming settings and removing the locked binary from an isolated scratch cache, the task base refused with `binary unavailable`. The target accepted the warm read and refused again outside the operation.
PROPOSAL: Preserve the base’s refusal when the verified reader becomes unavailable or fails integrity verification during an operation. Add a test that invalidates the scratch reader after the first settings read.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: History digest and freshness
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/snapshot.ts:144–149` returns the cached digest before invoking `git log`. After a successful capture, setting repository-local `log.abbrevCommit` to an invalid value left `rev-list` working and made `git log` exit 128. The task base’s `checkFreshness()` returned `fresh: false` with `unavailable-history-or-comparison`. The target returned `fresh: true`.
PROPOSAL: Keep the history read live where Git can refuse it independently of the completeness check. Add a regression test that exercises `checkFreshness()` after warming the digest.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Async operation lifetime
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/immutable-reads.ts:16–23` reuses any inherited store. On Bun 1.4.5, awaited work shared the expected scope and the outer caller’s context cleared. A promise created inside the operation and released after it settled still saw the old cache. Starting another operation from that promise reused the same cache. The controller tests at `tests/vh-adlc/docs-drift/immutable-reads.test.ts:150–168` stop at the first read.
PROPOSAL: Expire the cache when its owning operation settles, including for async descendants that outlive it. Test awaited work, overlapping operations and a callback released after settlement.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Maintenance record, mutation evidence
EVIDENCE: `docs/internal/maintenance/docs-drift-git-calls.md:75–80` calls the surviving repository-key and history-key mutations unobservable. In scratch copies, removing the repository key made a second repository with the same commit and an unreadable blob pass after warming the first repository. Removing the history key made `checkFreshness()` with an older snapshot’s read set change the digest returned by a subsequent capture of the current commit. The unmutated target refused the second repository and returned the correct digest.
PROPOSAL: Add both cases to the focused suite, verify each fails with its corresponding mutation, and correct the record’s explanation.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Maintenance record, retained tree limit
EVIDENCE: `docs/internal/maintenance/docs-drift-git-calls.md:28` says retained trees are bounded at 256 MiB in total. `plugins/vh-adlc/scripts/docs-drift/immutable-reads.ts:31–36` counts blob payload bytes. Entries, paths and buffers for empty blobs still take memory beyond that count.
PROPOSAL: Describe 256 MiB as a blob payload limit, or also bound the number of retained entries if the intended limit covers the whole cache.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Maintenance record, required final-head verification
EVIDENCE: `docs/internal/maintenance/docs-drift-git-calls.md:45,89–90,111` requires completed final-head CI and execution of the five skipped tests. Run `46256807311` passed on `e33cd468` with 4,490 passes and 27 skips, including five skips in `loop/owned-process.test.ts`. On exact-target run `46259155827`, `checker-macos` passed and the Linux `checker` was still in progress at the last check. The independent target typecheck passed, and the requested Bun command passed all 20 tests.
PROPOSAL: Keep verification pending until the exact-target Linux checker finishes and its log shows that the five cases executed.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Maintenance record, performance evidence
EVIDENCE: `docs/internal/maintenance/docs-drift-git-calls.md:92–104` omits the full file selector required by `ci-compare.py`. CI logs confirm the seven listed per-file times, but supplying those seven names gives 58 controls and 1,370 to 1,011 seconds, so the record lacks the input needed to reproduce its 44-control aggregate. The command counts in `counts.txt` are from macOS. Issue #226 asks for Linux command counts, and my independent traced replay stopped on both revisions when the sandbox denied `ps`.
PROPOSAL: Record the exact comparison command and file set, and describe the ratio as a comparison with the selected files. Retain a Linux command trace or record an explicit waiver of that measurement.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Maintenance record, publication authority
EVIDENCE: `docs/internal/maintenance/docs-drift-git-calls.md:5–7,113–115` cites the owner’s instruction to start the follow-ups and records `review pending`. `gh api repos/michielvha/vh-adlc/pulls/237` shows an open draft PR at the exact review target. The recorded instruction establishes authority to start the work. The separate grant for the push and draft PR remains unverified.
PROPOSAL: Cite the separate publication grant if one exists and record its exact scope.
```

Dispositions: F-01 to F-06 are removed with the design, and the cases they describe are in `git-process-count.test.ts` (truncated blob, missing settings tree, failing history read). F-03: the binary
check is unchanged from the task base. F-07 no longer applies. F-08: the final head's CI is recorded above and again before completion. F-09: `ci-compare.py` and its inputs are in the evidence
directory, with Linux counts. F-10: the Definition quotes the grant.

### R-2

Target: `53c8f57fba1c7e331599fc4762981836b2babb4e`. Operator run authorised by the workstream orchestrator, as R-1. Not completed: after the reviewer reported that the 28 cases passed, OpenAI's filter stopped the turn with "This content was
flagged for possible cybersecurity risk". It returned no records, so none are stored and this is not a review. The prompt was not reworded or retried. The orchestrator approved a host gating pass instead.

### Gating pass 1

Target: `53c8f57fba1c7e331599fc4762981836b2babb4e`. Registered `vh-adlc-reviewer` in a separate context, on a private clone.
Model: `claude-opus-5-5`, self-reported.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Settings discovery in a snapshot (`settingsFromTree()`); record Definition, "Preserved contract" and "Proposed change"
EVIDENCE: `plugins/vh-adlc/scripts/docs-drift/settings.ts:530-535` checks directories only against `SETTINGS_CONFLICTS`. For `SETTINGS_PATH` it counts only `blobs`, and a directory never enters `blobs` (`snapshot.ts:94-110`). The task base lists that path with a non-recursive `ls-tree` and requires exactly one row, so a file plus a directory of the same name refuses. Probe: in scratch copies I added one row to the test's "both readers refuse settings committed as %s" table, with entries `100644 blob <settings> docs-drift.yaml` and `040000 tree <empty tree> docs-drift.yaml`, expecting "committed settings file". Task base scripts: 1 pass, 0 fail, so both readers refuse. Target: 0 pass, 1 fail, at the `captureSnapshot` expectation (line 152 of the scratch file). `captureSnapshot` returned a complete snapshot, while `loadCommittedSettings` on the line before still refused. The same applies to `captureBareSnapshot`, which shares the code. The record says "each refusal of the task base still happens" and "a directory at a settings path is still seen"; both are false for this case. A tree like this needs a crafted commit, but the authorized outcome is not to weaken any check, and the two readers now disagree on the same commit. The committed test covers two files of one name and a directory alone, not this combination, and no planted defect covers it.
PROPOSAL: Refuse in `settingsFromTree()` when a directory is also listed at `SETTINGS_PATH`, for example by passing every tree row rather than a deduplicated path set. Add the file plus empty directory case to the test table and a matching planted defect.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Tests; record Definition, "Required checks" and Evidence, "Tests"
EVIDENCE: The exact-commit refusal for bare stores is now in `completeHistory(..., "bare")`, and `git-process-count.test.ts` never calls `captureBareSnapshot`. I planted `if (snapshot === "checkout" && resolved !== commit)` at `snapshot.ts:60` in a scratch copy, so a bare snapshot no longer checks that its ID names a commit. `git-process-count.test.ts` still passed all 28 cases. `snapshot.test.ts`, the only test that calls `captureBareSnapshot` directly, gave 30 pass and 2 fail, the same two failures as on the unmutated target and the task base on this Mac. The record requires a test for each live check, and production reads bare stores in `reviewed-publication.ts`, `closure-inputs.ts`, `publication-inputs.ts` and `assessment-report.ts`. I did not run the rest of the suite against this mutant. The session guard refused wider probe scripts, so I checked bare shallow and grafted history, newline paths in bare stores and linked worktrees, and altered objects by reading the code only; I found no other difference there.
PROPOSAL: Add bare-store cases for an exact tree or tag ID, shallow history and grafted history. Add this mutant to `mutate.py`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Record, "Required checks" and Evidence, "Linux CI"
EVIDENCE: The record requires the full CI run on the final head. The cited run 46261130558 is at `c2f270f8`. `gh run list -c 53c8f57fba1c7e331599fc4762981836b2babb4e` shows only run 46264055579, still `in_progress` at my last check. `git diff --stat c2f270f8 HEAD` touches only the record and files under `tests/vh-adlc/evidence/docs-drift-git-calls/`. The cited runs do match their claims: run 46261130558 has 4,578 pass, 0 fail and 22 skip, run 46257614497 at `e9522559` has 4,550 pass, 0 fail and 22 skip, and the five boundary tests of #238 passed in both. On the target I observed 28 pass in `git-process-count.test.ts`, 20 of 20 planted defects caught, and a passing typecheck. The task base scripts gave 26 pass and the 2 failures the record names.
PROPOSAL: Keep the check pending until the final head's Linux and macOS jobs finish, then record that run with its pass, fail and skip counts and the five boundary tests.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Record Definition, "Preserved contract" and "Proposed change"
EVIDENCE: "every read is still made, at the same moments" and "`rev-list`, `ls-tree`, `cat-file` and `log` are unchanged" do not match the diff. A snapshot no longer makes its separate settings lookups or its second read of the settings blob, and `ls-tree` gained `-t` (`snapshot.ts:87`), as the record's preceding sentence says. Some refusals also change form. An exact tag ID passed to `captureSnapshot` was `SetupRequired` with "invalid docs-drift settings field source_commit" and is now a plain `Error` with "exact commit required". An unreadable tree entry is now refused before a missing settings file. `run-cli.ts:323` reports `setup-required` or `incomplete` by error class, while the record says no output changes and names only the missing-commit message.
PROPOSAL: Say that each call still reads live, that a snapshot reads the settings once instead of twice, and that some refusals change their message, class or order.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Evidence, "Linux CI" and "Remaining cost"
EVIDENCE: The comparison table reproduces exactly (0.900, 0.920 and 0.981) only when each log holds the Linux `checker` job alone. `gh run view <id> --log`, which includes `checker-macos`, gives 0.956, 1.053 and 0.910 from the same script. Neither the record nor the `ci-compare.py` usage line says to exclude the macOS job. The `hash.ts` outputs are not retained. I reproduced the Mac values (2.6 ms and 3.0 ms), but the fedora-43 values (17.6 ms and 1.8 ms) and the statement about its CPU have no evidence file.
PROPOSAL: State that the inputs are the Linux `checker` job logs, and store the `hash.ts` output for both hosts.
```

Dispositions: F-01 fixed; `settingsFromTree()` now counts every row at the settings path, with a case and a planted defect. F-02 fixed with bare-store cases and two defects. F-03 recorded above; the final
head's run is recorded at completion. F-04: the exact-commit check throws the base's error class and message again, and the Definition states the remaining order difference. F-05 fixed.

### Gating pass 2

Target: `29bcf71e3ab7495d7adc6158498168b3d989ae66`. Registered `vh-adlc-reviewer` in a separate context, on a private clone.
Model: `claude-opus-5-5`, self-reported.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: PR 237 description, "Tests" and "Linux CI"
EVIDENCE: `gh pr view 237` at review time says "`git-process-count.test.ts` has 28 cases", "26 of the 28 pass on main as it was; the other two are the process counts and one message", and "20 planted defects all fail a test". At the target the file has 35 cases. With the task base scripts the only failure in that file is the process count case, so 34 of 35 pass. `mutate.py` plants 23 defects; my run in a scratch copy caught all 23, and its output is identical to the committed `mutants.txt`. The description also cites only CI run 46261130558 and omits run 46264055579, and it says "Codex reviews are in the maintenance record" although one Codex review completed, the second stopped without records and a host gating pass followed. The maintenance record states all of this correctly. The committed files are not affected.
PROPOSAL: Update the PR description to the record's current counts, CI runs and review history before the owner merges.
```

Disposition: the PR description is updated. The finding is closed and touches no committed file.

### CI of the reviewed head

Run [46265877745](https://github.com/michielvha/vh-adlc/actions/runs/46265877745) at `29bcf71e3ab7495d7adc6158498168b3d989ae66`: every job passed on Linux and macOS, 4,585 pass, 0 fail, 22 skip. The five boundary tests of #238 ran. Later
commits change only this record's bookkeeping.

## State

locally complete: the required checks were observed at `29bcf71e` and the current review has no open finding. Publication is the owner's merge of PR #237.
