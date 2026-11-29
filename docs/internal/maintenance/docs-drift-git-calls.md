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
`tests/vh-adlc/docs-drift/immutable-reads.test.ts` and this record.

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

To be recorded.

## State

active
