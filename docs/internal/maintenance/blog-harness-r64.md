# Maintenance: five blog scenario harness checks (R-64)

## Definition

Outcome: the five harness findings in [#232](https://github.com/michielvha/vh-adlc/issues/232) are repaired, each with a
regression test seen failing first.

Preserved contract: what the blog operation promises. Nothing under `plugins/` changes, and Scope, Design and
Acceptance Criteria of `docs/specs/blog-visual-reading.md` stay as accepted. The scope of
[#204](https://github.com/michielvha/vh-adlc/issues/204) and [#223](https://github.com/michielvha/vh-adlc/issues/223) is untouched.

Scope decision: the [workstream ledger](https://github.com/michielvha/vh-adlc/issues/179) records that the coordinator approved
the recommended scope under the owner's delegation of 2026-11-30. For F-04 and F-05 the spec's Test Plan wording is
aligned to its accepted Design: evidence screenshots stay outside the project, and a `Rendered checks:` reason holds no
semicolon.

Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`

Affected paths: `tests/vh-adlc/blog/visual.ts`, `tests/vh-adlc/blog/run.ts`, `tests/vh-adlc/blog/workspace.ts` (new),
`tests/vh-adlc/blog/visual.test.ts` (new), the Test Plan section of `docs/specs/blog-visual-reading.md`, and this record.

Verification inputs: the affected paths, `tests/vh-adlc/blog.test.ts` and `tests/vh-adlc/lifecycle/fixtures.ts`.

Proposed change:

- F-01: a Setext heading is a heading block, and a treatment needs a paragraph on both sides. List text still counts as
  body words.
- F-02: the citation, whitespace folded, equals the author's name.
- F-03: a figure has alt text only when every image element in it does.
- F-04: `visual-rendered` gets a `TMPDIR` outside the project, its file checks cover the whole project, and its
  preflight checks that the sandbox can write to that directory. The other scenarios keep `.scratch/`.
- F-05: the standalone `unverified` reason rejects a semicolon.

Required checks:

- `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/blog/visual.test.ts --timeout 60000` passes, and the new tests fail
  on the unrepaired checks.
- A strict typecheck of `run.ts`, `visual.ts`, `workspace.ts` and `visual.test.ts`.
- `vh-adlc lint` of the spec.
- PR CI, which runs the full suite.

Not part of this task: the nineteen native scenarios, which #232 also asks for. They have not run on this harness, so
#232 stays open.

## Evidence

- Base `d58aacff`, macOS, Bun 1.4.5: the investigation's probe reproduced all five findings. Its output is byte-identical
  to the one recorded at `cd769d32`.
- `920ff4e4` moves the runner's checks into importable helpers with their behaviour unchanged and adds the tests. The
  required test command gives 61 pass, 9 fail, and each finding has at least one failure on its own defect.
- Repair commit, the child of `920ff4e4`: the same command gives 70 pass, 0 fail. `visual.test.ts` passes ten times in a
  row (`--rerun-each=10`).
- Typecheck with TypeScript 5.9.3, `strict` and `noUnusedLocals`: no errors.
- `codex sandbox` (codex-cli 0.179.0, macOS) with the runner's settings wrote to a `TMPDIR` beside the project. A write to
  another directory beside the project was refused.

Not run: the native scenarios, and `visual-rendered`'s preflight as a whole.

## Reviews

None yet.

## State

Review pending.
