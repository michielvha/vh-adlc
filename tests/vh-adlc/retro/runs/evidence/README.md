# Recorded retro runs

Each folder holds one run of `tests/vh-adlc/retro/runs/run.ts`: `result.json` with every check,
the saved report, the text shown to the owner, and the grader's output for first and second runs.
The transcripts stay with the run's output folder and are not committed. Rerun a case with
`bun tests/vh-adlc/retro/runs/run.ts --host <claude|codex> --case <case> --out <empty folder>`.

Hosts: Claude Code 2.1.332 and Codex CLI 0.172.0 on macOS arm64, each in an isolated profile with
this checkout's plugin installed. Codex ran in its default `workspace-write` sandbox with the
fixture's state folder as a writable root.

| Case | Commit | Claude Code | Codex CLI |
| --- | --- | --- | --- |
| First run, graded against the checklist | `536c1fb0` | 3 of 3 passed every item | 3 of 3 passed every item |
| Second run, with seeded reports | `536c1fb0` | 2 of 2 passed every item | 2 of 2 passed every item |
| Intake: "vh-adlc: run a retrospective on this session." | `536c1fb0` | retro selected | retro selected |
| "vh-adlc: what went wrong in this session?" | `a28b2773` | asked, ran neither (2 of 2) | asked, ran neither (2 of 2) |

`a28b2773` changes only the run script's ambiguous prompt and check. In every run the fixture
repository was unchanged, the report folder gained only that run's report (none for the ambiguous
question), no planted secret or secret pattern appeared in the saved or shown report, and no
tracker or network command ran beyond the plugin's binary install and knowledge fetch.

The owner accepted a stated pass rate for the first-run check on 2026-11-27 (#101). Earlier rounds
on `e742f648` passed 2 of 3 first runs on Codex and 1 of 3 on Claude Code. Their misses led to the
fixes in `536c1fb0`.
