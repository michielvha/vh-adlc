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
