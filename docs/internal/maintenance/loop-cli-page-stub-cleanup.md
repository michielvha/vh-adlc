# Maintenance: remove loop CLI page stub directories after tests

## Definition

Outcome: the loop CLI test leaves no page stub directories after a normal run. The owner approved this local repair and independent review. [Issue #193 and approval](https://github.com/michielvha/vh-adlc/issues/193#issuecomment-7657468216)

Preserved contract: all 20 loop CLI tests keep their existing fixtures and assertions. The file's existing cleanup hook removes only paths it owns. The shared `pagesStub` helper still returns its directory to each caller. This change affects one test file and leaves the plugin package and production CLI unchanged.

Task base: `aeba1d606908b49e5c39b02120354d4b853c3013`.

Affected paths: `tests/vh-adlc/loop/cli.test.ts` and this record.

Verification inputs: the loop CLI test, `tests/vh-adlc/loop/pages-stub.ts`, the loop CLI and its imports under `plugins/vh-adlc/scripts/`, the Bun 1.4.5 pin in `.github/workflows/ci.yml`, and the host's Git and review-route process isolation.

Proposed change: register the shared page stub and each of the three per-test stubs in the existing `made` list as soon as the test creates them. The existing `afterAll` hook removes those four paths.

Required checks: run the following Bash check from the repository root with Bun 1.4.5 on the native host, where the focused review fixtures can start their own isolation boundary. The 20 tests must pass, the temporary root must hold zero page stub directories after Bun exits, and the sentinel outside the runner's temp root must remain. Run `git diff --check` and confirm only the two declared paths changed.

```bash
set -euo pipefail
probe=$(mktemp -d "${TMPDIR:-/tmp}/vh-193-check.XXXXXX")
trap 'rm -rf -- "$probe"' EXIT
mkdir "$probe/test-temp"
touch "$probe/keep"
TMPDIR="$probe/test-temp" bun test tests/vh-adlc/loop/cli.test.ts --timeout 20000
find "$probe/test-temp" -mindepth 1 -maxdepth 1 -type d -name 'vh-loop-pages-*' -print > "$probe/leftovers"
printf 'Page-stub directories left: %s\n' "$(wc -l < "$probe/leftovers" | tr -d '[:space:]')"
test -f "$probe/keep"
test ! -s "$probe/leftovers"
```

## Evidence

At the task base on the Mac with Bun 1.4.5, all 20 tests passed. The command printed `Page-stub directories left: 4` and exited 1 on the zero-leftovers check. The test creates the four stubs without adding their directories to `made`. The hook only removes paths in that list.

The same command against the candidate test file passed all 20 tests, printed `Page-stub directories left: 0`, kept the sentinel, and exited 0. Both runs used separate temporary roots. The Git whitespace and scope checks passed. The full plugin checker remains a delivery check.


An independent reviewer ran the exact probe from the Definition in clean Git archive exports on macOS with Bun 1.4.5, the digest-verified locked binary on a scratch PATH, fresh scratch HOME and TMPDIR, and repository Git configuration disabled. The base ran 20 tests with no failures, left four page stub directories, kept the sentinel, and exited 1. The target ran 20 tests with no failures, left zero page stub directories, kept the sentinel, and exited 0. The whitespace check passed and the diff contained only the declared paths. The review left the source checkout and its Git state intact.

## Reviews

### R-1

Target: `7bd651ec49f247a4ff3b978b0fd73f61ce962853`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

## State

Locally complete. The required checks passed and R-1 returned no findings on the current source, verification inputs, and Definition. The repair stays local.
