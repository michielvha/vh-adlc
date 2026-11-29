# Maintenance: repeated Git calls in docs-drift commands

## Definition

Outcome: cut the plugin's repeated Git calls and binary digest work in docs-drift, so users and the test suite pay less, without
weakening a check ([#226](https://github.com/michielvha/vh-adlc/issues/226)). The workstream orchestrator dispatched it after the owner's
"start the follow ups immediately" and approved the plan below, including item 2, as bounded maintenance.

Harm: one user-run `publish` on a two-document fixture repository starts 3,892 Git processes for 200 distinct commands. The simplest
alternative, asking several `rev-parse` questions in one process, removes few of them.

Preserved contract: each command still refuses when an object, the history or the repository it needs is missing or changed. No option, output,
stored format, permission or trust boundary changes. The #157 decision stands: the caller's worktree scope is read once per command and
standalone calls stay live. The verified binary is still hashed before every use.

Task base: `ba3e3c7089f6bc42438e880eae61ded08d10fab9`.

Affected paths: `plugins/vh-adlc/scripts/docs-drift/` (`immutable-reads.ts`, `settings.ts`, `snapshot.ts`, `runtime-validation.ts`,
`publication-controller.ts`, `closure-controller.ts`), both plugin manifests (0.43.0),
`tests/vh-adlc/docs-drift/immutable-reads.test.ts`, `tests/vh-adlc/evidence/docs-drift-git-calls/` and this record.

Verification inputs: the docs-drift scripts and tests, Bun 1.4.5, and `.github/workflows/ci.yml`.

Proposed change:

1. Within one operation, reuse what a full commit ID determines: the committed settings value, the committed tree with its blobs, and the history
   digest. The operation is the command (`withRuntimeValidation()`) or one call of a publication or closure controller, and it starts empty. Each
   caller gets its own copy. Kept trees are bounded at 256 MiB in total; a tree beyond that is read each time.
2. Ask the shallow state and the grafts path, the two history boundary paths, and the two protected Git paths in one `rev-parse` each.
   A path that holds a newline falls back to one process per question.

Never reused, so still read each time: the repository root, the shallow state and grafts, object presence (`rev-list --objects --missing=print`,
and for settings outside a snapshot the commit and the settings blob through `cat-file --batch-check`), refs, HEAD, the index, the worktree, the caller
state, the worktree list as #157 left it, and the binary's digest.

Why reuse is safe: a commit ID names its tree, blobs and ancestry, so the same ID in a complete repository cannot have other content. A repeated
read could only notice that an object went missing or that the history became shallow or grafted, and those checks stay. Someone who can rewrite object files
on disk could make a later read differ from an earlier one, since Git does not rehash every object it reads. Before, such a rewrite could change what
a later step used after an earlier step had checked it. Now every step of an operation uses the bytes the operation first read.

Required checks:

- Counts and elapsed time of the same user-run scan, prepare, verify, publish and resume, before and after.
- Tests for each live check, each failing on its planted defect.
- The docs-drift typecheck and the full CI run on the final head, on Linux and macOS.
- CI timing of files this reaches, against untouched files in the same runs.

## Evidence

Scripts and outputs are in [`tests/vh-adlc/evidence/docs-drift-git-calls/`](../../../tests/vh-adlc/evidence/docs-drift-git-calls/).

### User-run commands

`trace.ts` counts what each `cli.ts` process starts itself while `normal-preparation.test.ts` "matching" drives the public commands against its fixture
repository and fake `gh`. Two rounds each, alternating, on the owner's Mac (Bun 1.4.5, load 6 to 7.5): the task base, and this change at `e33cd468`. The
counts are identical in both rounds. The times are local, so they are leads, and the trace adds its own cost. `counts.txt` holds all rows, including four short
`publish` refusals.

| Command | Git calls | Settings reads | Seconds, round a | Seconds, round b |
| --- | ---: | ---: | ---: | ---: |
| scan | 127 to 88 | 5 to 1 | 2.6 to 2.1 | 2.8 to 2.1 |
| prepare | 643 to 410 | 40 to 8 | 12.6 to 8.2 | 12.3 to 8.5 |
| verify | 1,515 to 968 | 79 to 10 | 26.4 to 16.7 | 26.0 to 16.7 |
| publish | 3,892 to 2,123 | 233 to 11 | 83.8 to 52.9 | 82.6 to 52.9 |
| resume | 1,078 to 653 | 68 to 10 | 20.8 to 13.6 | 20.7 to 13.5 |

Each settings read hashes the verified binary and runs it, so that work falls with the reads. `fileDigest()` is unchanged. The fixture is small and its
`gh` is local, so a real repository's share differs.

What remains in `publish` is mostly live checks: the repository root, `rev-list --missing`, the shallow and graft state, the caller state, and the settings' object
check. The caller state alone is 65 captures of at least ten Git calls each. Those notice changes, so this change leaves them.

### Tests

`immutable-reads.test.ts` has 20 cases. `mutate.py` plants 25 defects in a scratch copy; `mutants.txt` shows 22 fail. Three survive because nothing a caller
can see depends on them:

- settings not cloned: `parseSettings()` already builds new values, so the clone is a second protection
- key without the repository: the live checks refuse a repository that lacks the commit, and a commit has the same content in every repository that holds it
- read sets share history: two read sets for one commit need different settings, and the settings file is always in the read set

The object-removal, shallow, graft and settings-object cases change the repository inside one command, after its content was read, and expect a refusal. In the planted
defect "skip completeHistory once a tree is kept", the reuse removes the checks and those cases fail.

`snapshot.test.ts` fails the same two tests on this Mac with and without this change. All its tests pass on Linux CI.

### Linux CI

Run [46256807311](https://github.com/michielvha/vh-adlc/actions/runs/46256807311) at `e33cd468`: every job passed, 4,490 pass, 0 fail, 27 skip, four workers.
Run [46255408391](https://github.com/michielvha/vh-adlc/actions/runs/46255408391) is main at the task base: 4,475 pass, 0 fail, 22 skip.

`ci-compare.py` from `test-value-phase2` divides the changed files' ratio by that of 44 other docs-drift files over 5 s in the same two runs (one run each). Those
files also use the cheaper `rev-parse` calls, so they understate the gain. The files that reach an operation took 2,006 s before and 1,494 s after, 0.745, against
0.943 for the others: 0.79 of the time the runner speed alone explains. The largest files:

| File | Seconds | Against the others |
| --- | ---: | ---: |
| `native-controller` | 350 to 269 | 0.82 |
| `closure-controller-resume` | 253 to 180 | 0.76 |
| `native-refresh` | 231 to 178 | 0.81 |
| `normal-preparation` | 151 to 99 | 0.70 |
| `closure-controller` | 139 to 93 | 0.71 |
| `closure-api-budget` | 129 to 95 | 0.78 |
| `native-recovery-entry` | 118 to 98 | 0.88 |

The individual files vary by run and were measured once, so the single ratios are weaker than the total. `closure-worker`, `audit-report` and `trial-publication` call the plugin's
APIs directly, outside an operation, so they do not gain.

The five extra skips are in `loop/owned-process.test.ts`: its probe decides at load whether the host allows process probing, and it answered no in this run and in none of the
eleven other CI runs whose skips I compared (the log prints "this host forbids probing process groups" once here, and not in main's run). This change touches neither that test nor the code it probes, and I did not diagnose the cause.
The final head's run must show those tests again.

## State

review pending
