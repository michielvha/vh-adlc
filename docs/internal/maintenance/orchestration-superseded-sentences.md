# Maintenance: Reject superseded orchestration sentences

## Definition

Outcome: [Issue #219](https://github.com/michielvha/vh-adlc/issues/219) asks the orchestration checker to reject old required sentences left alongside their replacements. Cover the two deferred cases from the archive rules (D-07 and D-11).

Preserved contract: The accepted orchestration specification and its amendments define the required wording and named sections. The checker requires the latest sentence for each ID and rejects duplicate IDs within each source document. The plugin's instructions, permission and archive rules remain as published.

Task base: `b6471ad6a52cb3077f9cf226494c2d1b4b36d901`.

Affected paths: `tests/vh-adlc/check.test.ts` and this record.

Verification inputs: `docs/specs/workstream-orchestration.md`, `docs/specs/orchestration-archive-rules.md`, `docs/specs/orchestration-worktree-start.md`, `docs/specs/orchestration-session-hygiene.md`, `docs/concepts/orchestration.md`, `AGENTS.md`, the `plugins/vh-adlc/` tree (including the reference, authority, resume skill and knowledge pin), the repository's Bun checker and the cached engineering conventions. The historical D-07 sample comes from the reference at `e456afaeab68758a98f875f694f10b749741a684`. For the integration check, read the separate visible-worker correction at `8fefdebb337591860c9e1ed48956a69bb9bb3320`, including its maintenance record and reference.

Proposed change: Keep superseded sentence versions when merging amendments by ID. Use the existing text normalization to reject obsolete wording anywhere in the reference, including its historical D-07 ask-first sentence. Preserve validation of active wording and allow an active sentence to retain wording that is still required. Exercise the history, coexistence and normalization with in-memory text fixtures. Check the interaction with the visible-worker amendment without changing its branch.

Required checks: Observe the new regression fail with the existing presence-only check and pass after the repair. Run `bun test tests/vh-adlc/check.test.ts --timeout 60000 --test-name-pattern 'workstream orchestration reference|workstream orchestration authority|session hygiene follow-up after R-2'` and `git diff --check`. Verify that the combined source history retains both superseded S-77 and S-86 when the separately reviewed amendment is included. Obtain an independent maintenance review of the exact local candidate.

## Evidence

Conventions resolved from the repository pin `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Prose checked against `guides/humanize-prose.md` at that revision.

- The four source documents list 93 sentences, of which 80 remain active and 13 are superseded. With the base checker, each historical version could be inserted beside the current wording without a missing-sentence finding. The original D-07 phrase ("Where the host's archive action would remove a taken-over session's worktree, ask the owner before archiving it.") occurs in the pre-correction reference at `e456afaeab68758a98f875f694f10b749741a684`, outside the four required-sentence lists.
- The regression was run with the new history collection and the presence-only `sentenceViolations` adapter, which reported no superseded matches. `bun test tests/vh-adlc/check.test.ts --timeout 60000 --test-name-pattern 'rejects superseded|rejects both superseded|rejects obsolete wording|permits retained wording'` failed all 17 selected cases. Each failure reported an empty superseded list even though the required active text remained present.
- After the correction, the focused checker in the Definition passed 46 tests with 241 assertions under Bun 1.4.5. All 14 individual historical variants, both S-45 variants together, decorated and wrapped text under another heading, and the synthetic retained-text control passed. `git diff --check` passed.
- The visible-worker branch's merge adds its maintenance record to the same ordered source list. A three-way file merge of the checkers using the unchanged checker at the task base succeeded without conflicts. In a disposable archive of `8fefdebb337591860c9e1ed48956a69bb9bb3320`, the combined checker passed the scoped selection from the Definition plus `visible orchestration workers`, 51 tests with 273 assertions. The two added superseded entries are S-77 and S-86. The clean reference passed with the newer wording.
- In that disposable archive, discarding the historical entries made the history-completeness test fail. Restoring the combined checker and appending both old S-45 versions, historical D-07, and old S-77 and S-86 to the reference made the actual required-sentence gate fail with those five entries and an empty missing list. Neither branch's reference was edited. This is literal text validation, including existing normalization, and does not establish semantic detection of paraphrased contradictions or native model compliance.

## Reviews

Pending exact-candidate review.

## State

Implementation and scoped verification complete. Review pending. Full plugin suite and publication are outside the assigned scope.
