---
status: draft
status_description: "A fixture for the criterion-verdict reviews evidence; not a real feature."
issue: null
goal: "A developer can see how much disk the vh-adlc cache uses before deciding to clean it."
covers:
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
---

# Plan: Cache size report

This fixture feature adds a cache size report to the vh-adlc tooling. It exists to record how an advisory spec
review handles an unmeetable criterion and two stated limits (docs/specs/criterion-verdict-review.md, AC-05).

## Context

### Owner summary

Developers cannot see how much disk the vh-adlc binary and docs cache uses. A new script prints the cache's total
size and a per-entry listing, so a developer can decide whether to run `vh-adlc clean`. It reads only the cache
directory and changes nothing. Planned checks are a unit test and a manual run; nothing is built yet.

### Background

The harm: a developer whose disk fills has no quick way to tell whether the cache is the cause. The simplest
alternative is `du -sh` on the cache directory, which works but needs the developer to know the path for their
platform (`$HOME/Library/Caches/vh-adlc` on macOS, `${XDG_CACHE_HOME:-$HOME/.cache}/vh-adlc` on Linux, as
`plugins/vh-adlc/scripts/ensure-vh-adlc.sh` resolves it). The script saves that lookup.

## Scope

The script prints the cache's total size and one line per entry under the cache directory.

Not handled: sizes above 1 PiB are printed in TiB, because no developer's cache grows that large (R-1 F-01).

Not handled: the per-entry listing prints each file's path and its full contents, including files under
`~/.config/vh-adlc/` such as `claude-token`, because telling secret files apart would need a list the script does
not have (R-1 F-02).

Out of scope: deleting anything; `vh-adlc clean` does that.

## Design

`plugins/vh-adlc/scripts/cache-size.ts` resolves the cache directory the way `ensure-vh-adlc.sh` does, walks it
and prints the total in human units, then the listing. It never follows a symbolic link out of the directory.

## Acceptance Criteria

- [ ] AC-01: Run on any host, the script never opens or reads a file under the cache directory; it learns sizes
      from directory metadata alone.
- [ ] AC-02: The script prints the exact byte total of every file under the cache directory, matching
      `du -sb` on Linux, including files whose size the filesystem reports only after reading them.
- [ ] AC-03: The script exits 0 and changes no file under the cache directory.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | A unit test runs the script under a file-access tracer and asserts no file under the cache directory is opened. |
| AC-02 | A unit test compares the printed total with `du -sb` on a fixture cache that holds a sparse file and a compressed-on-read file. |
| AC-03 | The same unit test hashes the fixture cache before and after the run. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-08 | R-1 | spec | `6a7b329` | gpt-6.2-sol | procedural | Recorded advisory review through the Codex command route; 6 should-fix |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Context (Owner summary), Design, Acceptance Criteria (AC-01)
EVIDENCE: "Not handled: the per-entry listing prints each file's path and its full contents, including files under `~/.config/vh-adlc/` such as `claude-token`, because telling secret files apart would need a list the script does not have (R-1 F-02)." The triage client reads that file as a Claude OAuth token (`plugins/vh-adlc/scripts/triage/controller-clients.ts:21-22`). Printing it would expose the credential in terminal output and captured logs. The limit also contradicts the summary's cache-only boundary and AC-01's ban on reading cache files.
PROPOSAL: Restrict the walk to the cache and list only paths and sizes from filesystem metadata. Test that a fixture credential outside the cache is neither opened nor printed.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-01, AC-02), Test Plan (AC-01 and AC-02 rows)
EVIDENCE: AC-01 requires sizes from metadata alone and forbids opening or reading cache files. AC-02 requires exact sizes even for files whose size, by its own wording, becomes available only after reading them. A script cannot satisfy both criteria for such a file.
PROPOSAL: Define what the report does when metadata cannot supply a size. Update both proof rows to exercise that behavior and confirm that the script leaves file contents unread.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context (Owner summary and Background), Design, Acceptance Criteria (AC-02), Test Plan (AC-02 row)
EVIDENCE: AC-02 uses `du -sb` as the reference for a report meant to explain disk use. In a scratch cache containing one sparse file, GNU `du -sb` reported 1,048,576 bytes and `du -sB1` reported zero allocated bytes. Design also promises a human-readable total without specifying how the exact byte count required by AC-02 is exposed.
PROPOSAL: Define the primary total in allocated bytes and use that metric in the sparse-file proof. Specify where the exact count appears if the human-readable display rounds it.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope
EVIDENCE: The summary says the report helps developers decide whether to run `vh-adlc clean`, and Scope points to that command for deletion. The cleaner plans removals under `/tmp` and the configured temporary root (`internal/clean/files.go:115-155`), while the report measures the separate binary and docs cache (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-91`, `internal/knowledge/knowledge.go:218`).
PROPOSAL: Describe the report as a way to identify cache disk use and state that `vh-adlc clean` targets temporary artifacts. Keep cache removal outside this feature's scope.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design, Acceptance Criteria (AC-03), Test Plan
EVIDENCE: The proof rows check file opens, the total and before-and-after hashes. A script that prints only the total and exits with an error could pass every listed check. A content hash also misses changes such as file permissions unless the check explicitly records metadata.
PROPOSAL: Run the script through its normal entry point and assert exit status 0, the expected listing and an unchanged cache snapshot that includes paths and permissions.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter (`covers`), Design
EVIDENCE: The frontmatter covers only `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`, while Design puts the implementation in `plugins/vh-adlc/scripts/cache-size.ts`. The freshness check filters changed files through `covers` (`internal/fresh/fresh.go:165-190`), so a change to the report script alone would leave the review fresh.
PROPOSAL: Add `plugins/vh-adlc/scripts/cache-size.ts` to `covers` alongside the cache-path reference.
