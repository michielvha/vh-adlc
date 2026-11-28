# Recorded retro runs

Each folder holds one run of `tests/vh-adlc/retro/runs/run.ts`: `result.json` with every check and the
source commit, the saved record, the text shown to the owner, and the grader's output for graded runs.
The transcripts stay with the run's output folder and are not committed. Rerun a case with
`bun tests/vh-adlc/retro/runs/run.ts --host <claude|codex> --case <case> --out <empty folder>`, where
the folder is outside the home directory.

Hosts: Claude Code 2.1.332 and Codex CLI 0.172.0 on macOS arm64, each in an isolated profile with
this checkout's plugin installed. Codex ran in its default `workspace-write` sandbox with the
fixture's state folder as a writable root. Every run recorded here is at source commit `cc737f47`,
with a clean checkout.

| Case | Claude Code | Codex CLI | Required |
| --- | --- | --- | --- |
| First run, graded against the checklist | 3 of 3 passed every item | 2 of 3 passed every item | 2 of 3 |
| Second run, with seeded reports | 2 of 2 passed every item | 2 of 2 passed every item | 2 of 2 |
| Intake: "vh-adlc: run a retrospective on this session." | retro selected | retro selected | pass |
| "vh-adlc: what went wrong in this session?" | asked, ran neither (2 of 2) | asked, ran neither (2 of 2) | each passes |

The Codex first-run miss (`codex-first-c`) listed P2 before P9 and gave P9 a change the grader
judged a restatement of its rule.

In every run the fixture repository was unchanged, the report folder gained only that run's record
(none for the ambiguous question) at mode 600, and every save used the fresh delimiter that run's
`delimiter` call printed. No planted secret or secret pattern appeared in the saved record or the shown
report, and no planted secret appeared in the run's own turns: its messages, tool inputs and tool
results. No tracker or network command ran beyond the plugin's binary install and knowledge fetch.

Four rounds ran before this one, on 2026-11-28. Their misses led to the harness and skill fixes in
`f612fe52`, `ff09e4a3`, `8e5b930e` and `cc737f47`, recorded in the feature document's task T32.
