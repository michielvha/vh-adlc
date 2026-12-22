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
- After the candidate commit, the shared remote-tracking `main` advanced to `f0dafd87ab8707ae4c39020a1a87b12100149e4e`. A disposable archive of that snapshot combined the candidate and visible-worker checkers using the unchanged task-base checker as their merge ancestor. Both file merges succeeded, and the visible-worker reference, skill and public guide were overlaid from `8fefdebb337591860c9e1ed48956a69bb9bb3320`. The same 51 focused tests passed with 273 assertions (69 filtered). The owning branch remained on the admitted base and was independently reviewed there.

## Reviews

### R-1

Target: `87a7a1305cf5d4323f3d7e5149687ec9c2a75148`

Model: unknown

Isolation: procedural (fresh independent context, disposable archives).

```text
NO FINDINGS
```

The independent reviewer confirmed the two-path diff and reran the focused checker at the exact candidate (46 passes, 241 assertions). The reviewer independently extracted the 13 replaced required sentences and the D-07 paragraph from Git history, and appended all 14 to temporary reference copies. The base required-sentence gate passed with the obsolete text present, while the candidate gate reported all 14 with an empty missing list. The candidate gate passed with the clean reference. The presence-only adapter failed all 17 synthetic cases and the restored candidate passed them. The removed-history control failed as expected, and rewording active S-09 still produced its missing ID. The combined checker in a temporary archive of the separate visible-worker correction passed 51 tests with 273 assertions. Reintroducing the two older ready-message rules in that archive failed the gate for S-77 and S-86.

## State

Locally complete at the reviewed source target. Required focused checks passed and R-1 returned no findings. The source and Definition remain identical to the reviewed commit. The full plugin suite and publication are outside the assigned scope.
