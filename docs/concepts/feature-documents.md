---
title: "Feature documents"
description: "The single Markdown file that is a feature's spec, its plan, its evidence and its review history."
nav_order: 2
---

# Feature documents

Each feature has one Markdown file. It is the spec, the plan and the record at once: requirements,
acceptance criteria, tasks, evidence and every review pass live in it, and Git keeps its history.
The agent never creates a second document or a second issue for the same feature; `vh-adlc find`
checks first.

The file lives in the repository's feature root. Your `AGENTS.md` names it with a line such as
`Feature documents: docs/specs/`; without one the pinned convention's default applies.

## Anatomy

```mermaid
flowchart TB
  fm["Frontmatter<br/>status, goal, issue, branch,<br/>covers (part of the baseline)"]
  subgraph baseline [Normative baseline: changing it needs a new review and acceptance]
    scope[Scope] --> design[Design] --> ac[Acceptance Criteria] --> tp[Test Plan]
  end
  ctx["Context<br/>owner summary, background"] --> baseline
  fm --> ctx
  baseline --> tasks[Tasks]
  tasks --> oq[Open Questions] --> deferred["Deferred<br/>optional"] --> log[Review Log]
```

| Section | Holds | Who writes it |
| --- | --- | --- |
| Frontmatter | `status`, `status_description`, `issue`, `goal`, `covers`, and `branch` once work starts | The agent, through gates |
| Context | An owner summary, usually 250 to 400 words, then background with citations | Spec author |
| Scope | What is in, what is out, and `Not handled:` lines for stated limits | Spec author |
| Design | How it works, with `file:line` citations and settled choices | Spec author |
| Acceptance Criteria | End states `AC-01`, `AC-02` and so on, each ticked only with evidence | Spec author; implementer ticks |
| Test Plan | One row per criterion naming a real check | Spec author |
| Tasks | One-commit tasks `T1`, `T2` in dependency order | Tasks operation; implementer ticks |
| Open Questions | Decisions only you can make | Spec author asks, you answer |
| Deferred | One line per deferred item and its verdict | Spec author, ship's follow-up review |
| Review Log | One row per review pass and per acceptance, then the reviewer's records verbatim | Review operations |

Scope, Design, Acceptance Criteria, Test Plan and `covers` form the normative baseline. Changing any of
them after acceptance is a revision: the document goes back to `draft`, gets one more advisory review
and needs your acceptance again. Context, Tasks and Deferred can change without that. So can a criterion's
tick and the evidence or residual line directly under it, with the plain wrapped lines that continue it. A
list item, heading, table row or quote below it, and a line of the same form anywhere else in those sections,
is part of the baseline.

## Frontmatter

```yaml
---
status: draft
status_description: "One line on the current state and what it waits for."
issue: https://github.com/OWNER/REPO/issues/42
goal: "One observable outcome."
covers:
  - path/to/implementation/
---
```

`covers` lists every path whose change can affect the feature. A covered change made on the feature branch
makes the implementation review stale; one
[inherited from the default branch](reviews-and-acceptance.md#changes-merged-from-the-default-branch) by a
clean merge does not. `issue: null` marks local-only work.

## Acceptance criteria and evidence

A criterion states an end state you could observe without reading the code. It is ticked only with an
evidence line beneath it, or left unticked with a residual that links the issue tracking the gap:

```markdown
- [x] AC-01: `status --json` prints valid JSON with the fields name, state and updated.
      Evidence: `go test ./cmd/status -run TestJSON`, commit 4f2a9c1, passed, Linux only
- [ ] AC-02: The text output is unchanged when `--json` is absent.
      Residual: https://github.com/OWNER/REPO/issues/43
```

A residual needs your decision. IDs are never reused, and a failed criterion is never deleted to make a
result look complete.

## Test plan

One table with exactly the columns `Criterion` and `Proof`. Every criterion ID appears in it. Proof
names a test, a scenario with a pass condition, or a written manual procedure.

```markdown
| Criterion | Proof |
| --- | --- |
| AC-01 | `TestJSON` decodes the output and checks the three fields |
| AC-02 | `TestTextUnchanged` compares the output with a stored golden file |
```

## Tasks

Each task is one commit. It names the file it touches, a done condition someone can run, and the
criteria it advances. The failing test comes before the change that makes it pass.

```markdown
- [ ] T1 `cmd/status/json_test.go` - the failing test for JSON output; fails because the flag does not exist (AC-01)
- [ ] T2 `cmd/status/json.go` - add the flag; T1 passes (AC-01)
```

Replanning keeps every checked task byte for byte and changes only the unchecked tail. New work gets new
IDs.

## Open questions

Only you answer them. Each one is written so you can decide in under a minute:

```markdown
### Q1: Should `--json` include fields that are empty?

**Recommendation:** A. Scripts can rely on a fixed shape.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Always include** | A stable shape for callers | Slightly larger output |
| **B. Omit empty fields** | Smaller output | Callers must handle missing keys |

**Why this is yours:** it is a public contract for scripts.
```

The author raises a question only where you could plausibly choose differently, given the goal and your
recorded rules (the product profile, instruction files and project procedure). Every other choice is
settled in Design with a one-line reason. An answered question is folded into the document and removed.

## Shared terms

When a feature uses or changes a user-facing term whose meaning applies across features, the spec author
checks the code, examples and existing domain documentation. If competing meanings would change what the
feature does and no decision of yours settles it, the choice becomes an open question. Your answer goes
into Design and the criteria. The feature's glossary links a shared definition that agrees, or records
the settled meaning with the evidence that disagrees. A shared documentation edit you agree to becomes
part of the implementation.

## Deferred

Anything the feature deliberately leaves out gets one line:

```markdown
- D-01: Colour in the text output. From: owner cut on 2026-12-01. Verdict: pending.
```

After the pull request merges, ship's follow-up review judges each pending entry as drop, follow-up or
gap, and you choose which ones become issues. Editing this section never makes a review stale.

## Review log

A table row per review pass, and a `### R-<n>` subsection per pass that holds the reviewer's records
exactly as returned. An acceptance is a row with the outcome `accepted by owner`.

```markdown
| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-01 | R-1 | spec | `0123abc` | <model that ran> | procedural | Four should-fix findings, applied |
| 2026-12-02 | R-1 | spec | `4567def` | n/a | n/a | accepted by owner |
```

The [reviews and acceptance](reviews-and-acceptance.md) page shows the record formats.

## The full format

The pinned [feature document convention](https://github.com/vhco-pro/docs/blob/6be2e0614b4d69c778986319dc45a211855e3800/conventions/feature-documents.md)
is the authoritative format, and its `vh-adlc-rules` block is what the binary reads.
