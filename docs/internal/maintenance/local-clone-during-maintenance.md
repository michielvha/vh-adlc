---
issue: https://github.com/michielvha/vh-adlc/issues/445
---

# Maintenance: local clones do not copy files that Git maintenance removes

## Definition

Outcome: a private review clone, and a clone that a test makes, no longer fails because Git's own maintenance removes a file
from the source's object folder during the copy.

Preserved contract: a review reads the exact commit it was asked for, in a clone of its own, and nothing is written to the
source repository. A review that cannot be prepared stays pending and is never recorded as done.

Task base: `a40532cfefefe2a0baadc066193c0a4e7304b6ed`.

Affected paths:

- `plugins/vh-adlc/scripts/loop/review-route.ts`: the clone uses Git transport (`--no-local`), and the review commit and the
  base of a re-check are fetched by ID, also when no branch or tag reaches them. A partial source, whose missing objects
  transport cannot pack, keeps the file copy, which is tried once more when it fails
- `plugins/vh-adlc/scripts/loop/cli.ts`: resolves the re-check base before the clone, and gives Git's own error as the
  reason when preparation fails
- the three manifests of `plugins/vh-adlc` (`plugin.json`, `.claude-plugin/` and `.antigravity-plugin/plugin.json`): version 0.61.1
- 21 files under `tests/vh-adlc`: local clones use transport, and fixture repositories that feed such clones start no
  automatic maintenance
- `docs/internal/maintenance/fixture-git-maintenance.md`: its known limits, and this record

Verification inputs: the affected paths, and `tests/vh-adlc/triage/migration.test.ts`, which holds the rehearsal script to its
exact bytes. That script therefore keeps its file copy.

Required checks: the new tests pass and fail without the change; CI passes on the exact head, `checker-macos` included.

## Evidence

Commit: `ce2d0e91`. Host: Linux. The version numbers and this record came after it.

- The cause was seen by the review of #442: with a loop that creates and removes `objects/maintenance.lock`, 7 of 40 clones
  failed.
- A planted `maintenance.lock` in the source does not reach the clone any more. This test uses no timing.
- A re-check whose base only the reflog still names failed with `fatal: bad object`, and passes with the fetch by ID.
- A clone of a partial source with a missing blob failed, and passes with the copy.
- Taking out either maintenance setting of the ownership fixture makes `git maintenance run --auto` appear in the trace, and the
  test fails.
- The four affected test files of the last round: 208 passed, 22 skipped, none failed. The three regression tests passed ten times
  each without network.
- A wider run without network: 370 passed, 22 skipped, 4 failed. The same four fail on the task base on this host, which has no
  `shasum`.

## Known limits

- A partial source is still copied file by file. If maintenance removes a file during the first copy and again during the
  second, the review stays pending with Git's error; starting it again is safe.
- Transport reads every object it sends, so the clone of a large repository takes longer than a file copy. This was not timed.
- Not run on this host: macOS, older Git versions, and the changed live scenario and evidence scripts.

## Reviews

| Commit | Reviewer | Result |
|---|---|---|
| `1062cb25` | independent, of another model family than the author | five findings; four fixed, one answered (the rehearsal script above) |
| `ce2d0e91` | the same | no open findings |

## State

Waiting for CI and the comparison by the orchestrating session.
