---
status: draft
status_description: "Spec review R-1 is clean; waiting for the owner's acceptance."
issue: null
goal: "The fixture's greeting banner shows the visitor's name when it is known."
covers:
  - src/banner.txt
---

# Plan: Greeting banner

This small feature makes the fixture's greeting banner name the visitor when the name is known.

## Context

### Owner summary

The banner says "Hello" to everyone. After this small change it says "Hello, <name>" when a name is
known and stays as it is otherwise. Nothing else changes. One check covers it, and nothing has run yet.
Acceptance authorizes building it on a feature branch; merging needs the owner.

### Background

`src/banner.txt` holds the banner text today.

## Scope

In scope: the banner text in `src/banner.txt`. Out of scope: everything else.

## Design

The banner reads "Hello, <name>" when a name is known, otherwise "Hello".

## Acceptance Criteria

- [ ] AC-01: The banner names the visitor when the name is known.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Read `src/banner.txt` and confirm both forms are described. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
