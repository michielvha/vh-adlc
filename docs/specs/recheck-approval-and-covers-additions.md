---
status: planned
status_description: "Accepted by the owner on 2026-12-25; tasks written. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "A repository can declare once who approves a re-check implementation review, and adding a path to a feature's covers no longer voids its acceptance or its reviews."
covers:
  - internal/doc/
  - internal/gate/
  - internal/fresh/
  - internal/rules/
  - cmd/vh-adlc/
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/skills/vh-adlc-review/
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/knowledge.md
  - tests/vh-adlc/loop/settings.test.ts
  - tests/vh-adlc/check.test.ts
  - docs/concepts/reviews-and-acceptance.md
---

# Plan: Re-check approval and covers additions

Two small changes that remove owner questions whose answer is always the same: a loop setting that names who
approves a re-check implementation review, and a rule that a `covers` list which only grew keeps the
acceptance and the reviews.

## Context

### Owner summary

Two approvals repeat without ever being refused. The first: a third or later implementation review needs your
yes each time. In the largest adopter's workstream that question came up 36 times in two weeks, the answer was
yes every time, and you ended up delegating it to the orchestrator in standing words. The second: when a test
file moves and its new path is added to a feature's `covers`, the binary treats the accepted text as changed
and asks for a new review and a new acceptance, although nothing about the feature changed.

Part one adds one setting, `recheck_approval`, to the loop settings on the default branch. Its values are
`owner`, which is today's behaviour and the default, `orchestrator`, where the approval of the workstream's
orchestrator counts, and `session`, where the reviewing session may dispatch the re-check itself. It covers
only a re-check: a review of named criteria that were not met and have since been fixed. A full new review
beyond the second still needs you, whatever the setting says.

Part two changes how the binary compares `covers`. A list that holds every path it held at the accepted or
reviewed commit, and possibly more, counts as unchanged. Adding a path can only widen what a review looks at:
a newly covered file that changed since the review still makes that review stale. Removing or changing a path
still needs a review and your acceptance, as today.

Part two changes one sentence of the shared conventions, which say that any change to `covers` is a revision,
and adds one optional line to their rules block, so it comes with a conventions change and a pin move. The
binary applies the new comparison only under a pin whose rules carry that line, so a repository on an older
pin keeps today's behaviour. You decided on 2026-12-25 that both parts may be built.

Nothing is built yet and the checks in the Test Plan are planned. One spec review of record (R-1) has run and
its findings are applied. Accepting this document authorises implementing it on a feature branch; the
conventions change, merging and releasing stay separate. The last criterion, that the pins name the changed
conventions, can only be met after you approve and merge that change in `vhco-pro/docs`, so the feature cannot
reach `complete` before then.

### Background

Harm: owner turns spent on approvals that carry no decision, and features that wait for them. The simplest
alternative without machinery for part one is what the adopter did: the owner says once that the orchestrator
may approve, and the orchestrator records that in its own rules. That works until a sub-session reads the
shared procedure, which still says the owner's yes is needed, and refuses the relayed approval. A setting the
procedure itself reads removes that disagreement. For part two there is no alternative without machinery: the
binary compares bytes and blocks.

Measured at `6f671969`:

- "A third implementation review needs the owner's yes before a third dispatch"
  (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:97`). A re-check is already a distinct dispatch, with
  `--recheck <AC-NN,...>` and `--since <commit>` (`plugins/vh-adlc/scripts/loop/cli.ts:253`).
- The loop settings have no key for it: `LOOP_SETTINGS_KEYS`
  (`plugins/vh-adlc/scripts/loop/settings.ts:62`).
- A setting that grants authority is already read from the default branch and not from the feature branch:
  the contract-verified merge needs "a repository whose default-branch loop settings opt in"
  (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, After an authorized merge).
- The largest adopter's workstream log (private) has 36 entries about a third, fourth or fifth implementation
  review or a re-check waiting for the owner, all approved, and the owner's standing delegation of that
  approval to the orchestrator on 2026-12-23.
- `covers` is normative frontmatter (`normative_frontmatter: [covers]` in the rules block), and the baseline
  holds its YAML value (`internal/doc/baseline.go:47-58`). The `accepted` condition compares baseline bytes
  (`internal/gate/gate.go:198`), and so does review freshness (`internal/fresh/fresh.go:232-234`).
- The same log records a feature whose only normative change after acceptance was one `covers` path for a
  moved test, which cost an owner question to accept again.
- The conventions say: "Scope, Design, Acceptance Criteria, Test Plan and the `covers` frontmatter form the
  normative baseline. A change to any of them is a revision" (`conventions/feature-documents.md`, Sections, at
  `vhco-pro/docs@6be2e061`).

Native feature check: neither part gives an agent harness a capability.

## Scope

In scope:

- The `recheck_approval` loop setting, its validation, its place in the `route` output, and the review
  skill, authority table and orchestration reference that use it.
- The binary's comparison of `covers` in the `accepted` condition and in review freshness.
- A companion change in `vhco-pro/docs`, prepared as a draft: the Sections paragraph and the `accepted` row say
  that a `covers` list which only gained paths is not a revision, and the rules block gains one optional key,
  `additive_frontmatter: [covers]`. The plugin's pin and this repository's pin move to it after the owner
  approves and merges that change.
- The reviews and acceptance concept page.

Out of scope, by name:

- Approval of a spec review, of a full implementation review beyond the second, of a residual, a merge or an
  acceptance. They stay with the owner.
- Any other change to the normative baseline, including a reordering of Scope or a reworded criterion.
- Not handled: a `covers` entry that was rewritten to an equivalent pattern, such as a directory replacing the
  files in it. It counts as a removal and an addition, so it is a revision as today.
- Recording who approved. The Review Log row's outcome already carries free text, and the skill says what to
  write there.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Re-check | An implementation review dispatched with `--recheck` and `--since`, or the same two values on a host route, for criteria an earlier review did not return as met |
| Covers addition | A `covers` list that contains every entry of an earlier list, compared as exact strings whatever their order, and at least one more |

### The setting

`.vh-adlc/loop.yaml` gains an optional key `recheck_approval` with the values `owner`, `orchestrator` and
`session`. A missing key means `owner`. Any other value is refused like other invalid settings
(`plugins/vh-adlc/scripts/loop/settings.ts:70-71`).

The value that applies is the one in the default branch's settings at its fetched tip, read with
`loadLoopSettingsAt` at that commit and never from the working tree, so a feature branch cannot grant itself
the approval. `bun scripts/loop/cli.ts route --operation review` adds `recheck_approval` to its JSON with that
value. The context command falls back to the local settings when it cannot reach the tip
(`plugins/vh-adlc/scripts/loop/procedure.ts:16-38`); this value does not. When there is no `origin`, the
default branch cannot be resolved, the fetch fails or times out, or the tip's settings cannot be read, `route`
reports `recheck_approval: owner` and adds `recheck_approval_reason` with what failed.

`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` (Rounds under the advisory convention) replaces its third
bullet. A third or later implementation review is dispatched without the owner's yes only when it is a
re-check and:

- `recheck_approval` is `session`; or
- `recheck_approval` is `orchestrator` and the session holds the approval of the workstream's orchestrator
  for that feature and those criteria, received by message from the session the ledger names as orchestrator.

In every other case the rule is today's: ask the owner, and without a yes report the criteria that are still
not met. The Review Log row's outcome names who approved: `re-check approved by the orchestrator` or
`re-check under recheck_approval: session`.

`references/authority.md` gains one row for the re-check with these three sources of authority, and
`references/orchestrate.md` (Decision boundary) lists approving a re-check among what the orchestrator
decides alone when the setting is `orchestrator`, and says it records each approval in the ledger. With the
setting at `owner` or `session` the orchestrator's part is unchanged.

A session that cannot tell who the orchestrator is, or whose settings read fails, asks the owner.

### Covers additions

The rules block gains an optional key, `additive_frontmatter`, a list of normative frontmatter fields whose
lists may grow without a revision. The conventions change sets it to `[covers]`. `internal/rules` reads it; a
name that is not in `normative_frontmatter` is a rules error. A rules block without the key, which is every
pin before the conventions change, gives today's byte comparison in every case, so the binary never applies a
rule its pinned conventions do not state. An older binary ignores the key, because the rules are decoded
without rejecting unknown keys (`internal/rules/rules.go:157`), and keeps today's comparison too.

With the key present, `internal/doc` gains a comparison of two baselines that is true when they are byte for
byte equal, or when they are equal apart from the `covers` value and the newer list is a covers addition of
the older one. The
`accepted` condition (`internal/gate/gate.go:198`) and the baseline check of both review states
(`internal/fresh/fresh.go:232-234`) use it in place of the byte comparison, with the accepted or reviewed
commit's document as the older side.

Nothing else about freshness changes. The covered-path diff uses the current `covers`, so a path that was
added and whose file changed since the implementation review is reported as `covered-changed`
(`internal/fresh/fresh.go:236-281`). An added path can therefore make a review stale and can never make a
stale review current.

A list that lost an entry, or in which an entry changed, is a different baseline, as today. A document whose
`covers` is missing or not a list of strings on either side is compared by bytes.

`lint` and `review-scope` are unchanged: a spec re-review still sees the `covers` diff in the document diff.

### Compatibility

The setting is optional and defaults to today's behaviour. The covers rule only turns some failing gates into
passing ones, for documents whose `covers` grew, and only under a pin whose rules carry
`additive_frontmatter`. A newer binary with an older pin and an older binary with a newer pin both keep
today's comparison. The conventions change relaxes one sentence and needs no adopter action. Nothing breaks
for an existing user.

## Acceptance Criteria

- [ ] AC-01: Loop settings accept `recheck_approval` with `owner`, `orchestrator` or `session`, refuse any
      other value, and the `route` output for the review operation carries the value from the default
      branch's settings, `owner` when the key is absent.
- [ ] AC-02: A `recheck_approval` value that exists only on the feature branch does not change the `route`
      output, and when the default branch's settings cannot be read the output says `owner` with a reason.
- [ ] AC-10: Under rules without `additive_frontmatter`, a covers addition fails `accepted` and makes the
      reviews stale with `baseline-changed`, as the binary before this change does.
- [ ] AC-03: The review skill lets a third or later implementation review run without the owner's yes only
      for a re-check under `session`, or under `orchestrator` with the orchestrator's approval, and names the
      approver in the Review Log row's outcome.
- [ ] AC-04: The authority table has a row for the re-check with the three values, and the orchestration
      reference lists re-check approval under the orchestrator's decisions for the `orchestrator` value.
- [ ] AC-05: Under rules with `additive_frontmatter: [covers]`, a planned document whose `covers` gained one
      path after its acceptance passes `gate planned` on `accepted`.
- [ ] AC-06: A planned document whose `covers` lost a path, or in which a path changed, fails `gate planned`
      on `accepted`.
- [ ] AC-07: An implementation review stays current when `covers` gained a path whose file did not change
      since the reviewed commit, and is stale with `covered-changed` when that file changed.
- [ ] AC-08: A change to Scope, Design, Acceptance Criteria or the Test Plan together with a covers addition
      fails `accepted` and makes the reviews stale with `baseline-changed`.
- [ ] AC-09: The conventions page at the pinned revision says that a `covers` list which only gained paths is
      not a revision, both pins name that revision, and the reviews and acceptance concept page says the
      same.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Cases in `tests/vh-adlc/loop/settings.test.ts`: each value, `nobody`, and no key; and a `cli.ts route --operation review` run in a repository whose default branch sets `orchestrator`, expecting that value in the JSON |
| AC-02 | The same repository with the feature branch's settings changed to `session`: the `route` output still says `orchestrator`. Then the same checkout with `origin` removed, and with `origin` pointing at a path that does not exist: the output says `owner` and `recheck_approval_reason` is not empty |
| AC-10 | The cases of the AC-05, AC-07 and AC-08 rows run again with rules parsed from the conventions page at `6be2e061`, which has no `additive_frontmatter`: expect `accepted` failing and `baseline-changed` for the covers addition. One `internal/rules` case expects an error for `additive_frontmatter: [goal]` |
| AC-03 | A case in `tests/vh-adlc/check.test.ts` on the review skill's Rounds section. Must pass: the three conditions as Design states them and the two outcome texts. Must fail: the sentence at `6f671969`; a text that lets a full third review run without the owner; a text that accepts an orchestrator approval under `owner` |
| AC-04 | A case in the same file that requires the row in `references/authority.md` and the sentence in `references/orchestrate.md`, and fails on the text at `6f671969` |
| AC-05, AC-06 | `internal/gate` tests with rules that carry `additive_frontmatter: [covers]`, on the planned fixture, committed after the acceptance: one path appended to `covers`; the same paths reordered with one appended; one path removed; one path renamed. Expect pass, pass, fail on `accepted`, fail on `accepted` |
| AC-07 | `internal/fresh` tests on the complete fixture: a path appended to `covers` whose file is unchanged since the review, then the same with one commit that changes that file. Expect `Stale` false with no `baseline-changed`, then `covered-changed` naming the path |
| AC-08 | `internal/gate` and `internal/fresh` tests: a path appended to `covers` and one word changed in a criterion. Expect `accepted` failing and `baseline-changed` on both reviews |
| AC-09 | Reading `conventions/feature-documents.md` at the revision both pins name and `docs/concepts/reviews-and-acceptance.md` at the reviewed commit, and the existing pin test in `tests/vh-adlc/check.test.ts` |

## Tasks

- [ ] T1 `tests/vh-adlc/loop/settings.test.ts` - failing cases for `recheck_approval` with each value, an invalid value and no key, and for the `route` output from the default branch's settings, from a feature branch that differs, with `origin` removed and with an unreachable `origin` (AC-01, AC-02)
- [ ] T2 `plugins/vh-adlc/scripts/loop/settings.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - the key, its validation, and `route` reading it at the default branch's tip with `owner` and a reason when that fails; T1 passes (AC-01, AC-02)
- [ ] T3 `tests/vh-adlc/check.test.ts` - failing text checks for the review skill's Rounds section with its must-fail examples, the authority row and the orchestration sentence (AC-03, AC-04)
- [ ] T4 `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`, `plugins/vh-adlc/references/loop-settings.md` - the re-check rule with its three conditions and outcome texts, and the setting's reference entry; its part of T3 passes (AC-03)
- [ ] T5 `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/references/orchestrate.md` - the re-check row and the orchestrator's decision under `orchestrator`; the rest of T3 passes (AC-04)
- [ ] T6 `internal/rules/rules_test.go`, `internal/rules/rules.go` - the optional `additive_frontmatter` key, with an error for a name outside `normative_frontmatter`; the tests pass (AC-10)
- [ ] T7 `internal/gate/gate_test.go`, `internal/fresh/fresh_test.go` - failing tests with rules that carry the key: a path appended, reordered with one appended, removed and renamed for `accepted`; an appended path with an unchanged and a changed file for the implementation review; an appended path with a changed criterion (AC-05, AC-06, AC-07, AC-08)
- [ ] T8 `internal/doc/baseline.go`, `internal/gate/gate.go`, `internal/fresh/fresh.go` - the baseline comparison that allows a covers addition under the key, used by `accepted` and by both review states; T7 passes (AC-05, AC-06, AC-07, AC-08)
- [ ] T9 `internal/gate/gate_test.go`, `internal/fresh/fresh_test.go` - the same cases with rules parsed from the conventions page at `6be2e061`, expecting today's failures (AC-10)
- [ ] T10 `cmd/vh-adlc/golden_test.go` - the golden outputs pass unchanged for documents whose `covers` did not change (AC-10)
- [ ] T11 `docs/concepts/reviews-and-acceptance.md` - a covers list that only gained paths is not a revision, and who approves a re-check; read against Design (AC-09)
- [ ] T12 `plugins/vh-adlc/knowledge.md`, `AGENTS.md` - both pins name the `vhco-pro/docs` revision that holds the changed sentence and the `additive_frontmatter` key, after the owner merges that change; the pin test in `tests/vh-adlc/check.test.ts` passes (AC-09)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `7d52029` | claude-opus-5-5 | procedural | Advisory pass on the host reviewer, because the configured Codex route was unavailable: 2 should-fix, 1 nit. |
| 2026-12-25 | R-1 | spec | `b02988f4` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, The setting; Acceptance Criteria AC-01, AC-02; Test Plan AC-01, AC-02
EVIDENCE: Design says the value is "read the way the context command already reads settings at a commit, so a feature branch cannot grant itself the approval." At 7d520293, contextReport (plugins/vh-adlc/scripts/loop/procedure.ts:16-38) reads the tip only when fetchTip succeeds and the settings differ. Otherwise it "keep[s] the local ones" from the working tree. fetchTip (plugins/vh-adlc/scripts/loop/freshness.ts:38-63) returns no tip when there is no origin remote, the default branch cannot be resolved, the fetch fails or times out, or there is no merge base. If route copies the context command, then offline, in a clone without origin, or in a shallow clone it reports the feature branch's own `recheck_approval`, for example `session`. A feature branch then grants itself the approval the Design says it cannot. The sentence "A session ... whose settings read fails, asks the owner" does not help, because route gives the skill no signal that the read failed. AC-02 and its Test Plan row only cover a reachable default branch.
PROPOSAL: State that when the default branch's tip settings cannot be read, route reports `owner` (or an explicit failure field the skill treats as `owner`) and never the working tree value. Extend AC-02 and its Test Plan row with a case that has no origin or a failed fetch and a feature branch set to `session`, expecting `owner`.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Covers additions and Compatibility; Scope (companion change in vhco-pro/docs)
EVIDENCE: The rules block is unchanged ("The rules block is unchanged"), and Design changes the comparison in internal/doc, internal/gate/gate.go:198 and internal/fresh/fresh.go:232-234 unconditionally. The binary cannot tell which convention revision it runs under. Adopters keep their own pin, and the plugin already switches behavior on pinned convention text (ADVISORY_SENTENCE in plugins/vh-adlc/scripts/loop/review-route.ts:38). A new binary used with an older pin would pass `accepted` and keep reviews current after a covers addition. The convention at that pin says "the `covers` frontmatter form the normative baseline. A change to any of them is a revision" (conventions/feature-documents.md, Sections, at 6be2e061). Compatibility only covers the opposite case ("an older binary keeps failing them"). Two careful implementers would differ here: one relaxes the comparison at every pin, the other gates it on the pinned convention text.
PROPOSAL: Decide in Design whether the relaxed comparison applies only when the pinned conventions page carries the new sentence (detected as the advisory sentence is) or at every pin, and add that to AC-05 through AC-07 or to a stated limit.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary; Acceptance Criteria AC-09; Scope
EVIDENCE: The Owner summary says "Accepting this document authorises implementing it on a feature branch; the conventions change, merging and releasing stay separate." AC-09 requires that "both pins name that revision" of conventions/feature-documents.md where the new sentence is present. A pin can only name that revision after the separately approved conventions change exists and lands in vhco-pro/docs. The document does not say that AC-09, and so `complete`, waits on that separate approval.
PROPOSAL: Add one line to Scope or the Owner summary saying that AC-09 is met only after the owner approves and merges the vhco-pro/docs change, and that the pins move after it.
