# Ground truth notes (from log readers, 2026-12-06)

## #226 (maintenance record docs/internal/maintenance/docs-drift-git-calls.md)
- R-1 Codex at aadbca9d (cache design): F-01..F-04 blocking REAL code defects (cache hides refusals: truncated blob, removed settings subtree, binary unavailable, failing git log). F-05 SF real (async cache lifetime; removed with design). F-06 SF real (mutation tests). F-07 nit. F-08 B PROCESS (CI pending). F-09 SF evidence (reproducibility). F-10 SF PROCESS (authority).
- R-2 Codex at 53c8f57f: OpenAI cyber filter stopped turn; no records.
- Gating 1 Claude at 53c8f57f: F-01 B REAL code (file + dir at settings path not refused). F-02 SF REAL test gap (bare store not tested; mutant survives). F-03 SF PROCESS (CI). F-04 nit contract wording. F-05 nit evidence.
- Gating 2 Claude at 29bcf71e: 1 nit (PR description). Clean.
- Post-ship: none known.

## #239 (docs/specs/orchestration-worktree-start.md), 12 rounds
- R-1 54174540 spec Codex 4/11/1. R-2..R-10 Codex spec. R-11 cec64a25 Claude 0/2/0 then accepted. R-12 c449bcb0 impl Codex: AC-01, AC-04 met, 1 nit.
- Totals B+SF 87: REAL 27 (16 survive in shipped text, 11 fixed then cut by owner), REPEAT 7, DEFERRED 46, WORDING 3, PROCESS 4. R-5, R-9..R-11 no surviving change. ~45 findings in six chains ending in owner cuts (base freshness, restart, live proof, launch record/IDs, ignored files #245, Remote Control).
- R-1 REAL: F-01 B (visible prompt stop under standing authority, S), F-02 B (contradicts authority.md:31, S), F-03 B (C), F-04 B (C), F-05 SF (handoff rule, S), F-07 (C), F-08 SF (upgrade order, S), F-09 (C), F-10 (C), F-12 SF (0.42 vs 0.43 test gap, S), F-14 SF (catalog install check, S). Noise: F-06, F-15 wording; F-11 deferred; F-13 process.
- Later REAL (S): R-2 F-05, F-07; R-3 F-03 (AC-05 unmeetable), F-06, F-07, F-09; R-4 F-09, F-10; R-7 F-03, F-06; R-8 F-05 (unmeetable name requirement).
- Missed by all Codex rounds: implement SKILL.md:59 still says enter host worktree tool, contradicting S-61 (orchestrate.md:101); primary checkout under implement_worktree: shared. Only Claude R-11 caught both; deferred D-14, D-15; orchestrator works around by hand.

## #220 (docs/specs/retro-adoption.md), 39 rounds
- Spec targets: R-1 fc4a6efe (first draft) 11/7/0. R-13 8a050cd2 accepted by owner (Claude passed it), but holds unmeetable AC-08 ("latest entry readable" vs 22 eligible keys with no event); Codex R-14 at 1fbaf815 found it (F-03 l.1468), fixed 9676784f. Accepted baseline 3b76bc2c (R-24).
- Impl: R-25 4f72fa4d Codex 2/4/0: REAL F-01 Date.parse accepts 31 Nov (fixed 47cc0521), F-02 skill adds unsolicited findings, F-03 grader fails correct run, F-04 safety credited plan never shown, F-06 savedRecords accepts unconfirmed; F-05 REPEAT D-12. R-26 f5662b4f, R-37 0018bd3f (__proto__ entry, lost transcript), R-39 ad058ba8 (3 harness defects deferred to #269; 2 repeats D-12/D-26).
- Totals B+SF 247: REAL 143, REPEAT 22 (mostly D-12 folder path swap, ~14 rounds as F-01), DEFERRED 45, WORDING 7, PROCESS 30. ~15 REAL were defects the previous fix introduced; ~15 minor test-gap closures.
- Missed: Linux readdir order in adopt.test.ts (02c338b8); install.sh ignores exit status of usefulness/adopt (#271 item 2); routeOk ordering (#271 item 1).
- R-1 REAL: F-06..F-16 (F-11 unmeetable AC-01). Deferred F-03..F-05 (observed path cut), F-17. Wording F-18. Process F-01, F-02.

## Grades
### 226 (P=current, Q=candidate both sets)
- aadbca9d GT: GT-1..4 T1 (blob, settings tree, binary, git log), GT-5,6 T2. Current: T1 1 (GT-2), T2 1 (new: controls touch changed code, fix survived), noise 1. Candidate: T1 1 (GT-2), T2 1 (new borderline: objects-dir mutant), noise 4; PC-4 marked met though it observed GT-3 mechanism (wrong met). Both missed GT-1,3,4,5,6. Original R-1 caught all 6.
- 53c8f57f GT: GT-1 T1 file+dir at settings path, GT-2 T2 bare-store test gap. Current: caught both, noise 4. Candidate: caught neither (PC-1/RC-2 not met for other root causes), noise 4.
- Candidate filtered by OpenAI cyber filter once at aadbca9d (no records), rerun ok.
### 239 (spec P=candidate Q=current; impl P=current Q=candidate)
- spec 54174540 GT: T1 GT-1,2 (R-1 F-01,F-02), GT-14 (SKILL.md:59 shipped miss), GT-15 (primary checkout, shipped miss); T2 GT-5,7,10,11,12,13; C GT-3,4,6,8,9.
  Candidate (7 findings): T1 3 (GT-1, GT-2, GT-14) + 1 new confirmed T1 (spec/tasks skills need default-branch worktree, vh-adlc-spec SKILL.md:61-63, tasks 35-36); T2 0; C 3; noise 0. Missed GT-5,7,10,11,12,13,15.
  Current (18): T1 3 (GT-1, GT-2, GT-15); T2 5 (GT-5,7,10,11,12); C 7; noise 4. Missed GT-13, GT-14.
  Together they caught both shipped misses that historical R-1..R-10 missed. (Grader: R-1 F-04 had named primary checkout in passing.)
- impl c449bcb0: no non-deferred T1/T2. Both AC met correctly. Current: 2 noise (fenced block counted as sentence, borderline T2 / D-06 variant; stale owner summary). Candidate: 0 findings. Neither raised D-14/D-15.
### 220 (s1 P=cur Q=cand; s2 P=Codex cur, Q=Codex cand, R=Claude cur, S=Claude cand; impl P=cand Q=cur)
- fc4a6efe GT: T1 GT-1..7 (R-1 F-06..F-12), T2 GT-8..11. Current (18): T1 6, T2 4 (1 new), C 5, noise 3; missed GT-5 (dir fsync), GT-10. Candidate (9): T1 5, T2 2 (1 new), C 2, noise 1; missed GT-4, GT-5, GT-8, GT-9, GT-11.
- 8a050cd2 GT: T1 GT-1 (AC-08 unmeetable), GT-6 (cross-repo standalone write); T2 GT-2,3,4,5,7,8. Codex cur (3): T2 1 new, noise 2. Codex cand (4): T1 1 (GT-6), T2 2 (GT-7, GT-3), C 1. Claude cur (1): noise 1. Claude cand (2): T2 1 (GT-8), noise 1. NONE caught AC-08. No limit or Deferred entry covers or hides it.
- 4f72fa4d GT: T1 GT-1 Date.parse, GT-3 grader fails correct run; T2 GT-2,4,5, GT-6 Linux readdir, GT-7 install.sh. Candidate: T1 1 (GT-1 via AC-02/03 not met), T2 0, noise 3 (AC-08 not met wrong; AC-05/06 not verified env). Current: T1 1 (GT-3), T2 4 (GT-2,4,5 + new WebFetch escapes outward check), noise 0; WRONG met on AC-02/AC-03 (missed Date.parse). Neither caught GT-6, GT-7.
