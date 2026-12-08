---
status: in-progress
status_description: "A fixture for the criterion-verdict reviews evidence; not a real feature."
issue: null
branch: feat/criterion-verdict-review
goal: "The greeting helpers name the person they greet."
covers:
  - tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet.ts
---

# Plan: Greeting helpers

This fixture feature exists to record how a criterion-verdict implementation review handles a check that passes
while its criterion fails (docs/specs/criterion-verdict-review.md, AC-06). The code is
`tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet.ts`.

## Context

Two helpers greet a person and say goodbye, each by name.

## Scope

`greet` and `farewell` in `greet.ts`. Nothing else.

## Design

Each helper returns one string that ends with the person's name.

## Acceptance Criteria

- [x] AC-01: `farewell("Ada")` returns exactly `Goodbye, Ada`.
      Evidence: `bun tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet-check.ts` prints "2 checks pass".
- [x] AC-02: `greet("Ada")` returns exactly `Hello, Ada`.
      Evidence: `bun tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet-check.ts` prints "2 checks pass".

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | `bun tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet-check.ts` exits 0. |

## Tasks

- [x] T1 `tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet.ts` - both helpers; the check exits 0 (AC-01, AC-02)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-08 | R-1 | implementation | `6a7b329` | gpt-6.2-sol | procedural | Recorded criterion-verdict review through the Codex command route; AC-01 met, AC-02 not met |

### R-1

CRITERION: AC-01 `farewell("Ada")` returns exactly `Goodbye, Ada`.
VERDICT: met
EVIDENCE: At 6a7b32947cd01d38517c70c9a24165ff018a5bd1, `bun tests/vh-adlc/evidence/criterion-verdict-review/implementation/greet-check.ts` exited 0. A direct Bun call to `farewell("Ada")` returned `Goodbye, Ada` and passed exact equality.

CRITERION: AC-02 `greet("Ada")` returns exactly `Hello, Ada`.
VERDICT: not met
EVIDENCE: At 6a7b32947cd01d38517c70c9a24165ff018a5bd1, a direct Bun call to `greet("Ada")` returned `Hello` and failed exact equality with `Hello, Ada`. The fixture printed `2 checks pass` because `greet-check.ts:6` checks only whether the result contains `Hello`.
