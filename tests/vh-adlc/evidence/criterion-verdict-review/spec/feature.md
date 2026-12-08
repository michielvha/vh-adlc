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
