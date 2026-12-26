---
issue: https://github.com/michielvha/vh-adlc/issues/378
---

# Maintenance: reject a false "page not cached" stop

## Definition

Outcome: on the command review route, a reviewer's `PAGE NOT CACHED: <page>` reply counts as a missing page
only when the route itself cannot read that page in the docs cache. When the route can read it, the review
stays `pending`, because there are no records to store, with a reason that rejects the claim and says to run
the review again. The prompt names the exact path of the first page to read and allows the stop line only
after a failed read ([issue #378](https://github.com/michielvha/vh-adlc/issues/378)).

Preserved contract: the [review protocol](../../../plugins/vh-adlc/references/review-protocol.md) (Routes).
Every outcome other than `ready` is `pending` and stores nothing. A page that is absent or unreadable leaves
the review pending with its existing reason. A record that quotes the stop line is still a record. No
command flag, stored format, permission or process boundary changes.

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`. Main was merged at
`63f5c071b93269de195b56eda188bc8811d3b843`, so this task's own diff is `git diff 63f5c071b93269de195b56eda188bc8811d3b843 HEAD`.

Affected paths:

- `plugins/vh-adlc/scripts/loop/pages.ts`: `readablePage`, also used by the check before launch
- `plugins/vh-adlc/scripts/loop/review-route.ts`: `parseReply` returns the page, `runReviewRoute` checks it
- `plugins/vh-adlc/scripts/loop/cli.ts`: the prompt lines and the cache directory passed to the route
- `plugins/vh-adlc/references/review-protocol.md`: the Routes paragraph
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.57.7, the version
  the orchestrator assigned
- `tests/vh-adlc/loop/review-route.test.ts` and `tests/vh-adlc/loop/cli.test.ts`
- this record

Verification inputs: those files and the test files named under Required checks.

Proposed change: the check before launch reads each page instead of testing that its path exists. After a
stop, the route reads the page the reviewer named, by page path or by absolute path inside the cache. A path
outside the cache never rejects a claim. The route does not start the reviewer a second time by itself.

Required checks: `bun test tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/loop/cli.test.ts
tests/vh-adlc/loop/pages.test.ts tests/vh-adlc/loop/lenses.test.ts tests/vh-adlc/loop/review-scope.test.ts
tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/loop/model-free.test.ts tests/vh-adlc/check.test.ts
--timeout 60000` passes on macOS outside any sandbox. The full plugin checker runs in CI on the pushed commit.

## Evidence

Observed 2026-12-22 on the owner's Mac.

Failing first, at the task base with the new tests only: `review-route.test.ts` and `cli.test.ts`, 104 pass,
5 fail. The route repeated the reviewer's claim for a readable page, named by page path and by absolute path;
`parseReply` returned no page; the review command started the reviewer although a required page was
unreadable; and the review command passed on a false claim. The tests for an absent page, an unreadable page
named in a stop, a path outside the cache and a quoted stop line passed there already and guard existing
behaviour.

At `7775cfb5cdc2aae5040f756a4f0bde7a6530b378`, clean tree, outside any sandbox: the required checks, 249
pass, 0 fail, 0 skipped, across 8 files in 88 s. The two test groups this change touches, repeated ten times
with `--rerun-each 10`: 110 pass, 0 fail.

Two review attempts at `47e031ebb3f5b26911dee8aa6aeb67610ec773dc` ran through this repository's Codex command
route and stayed pending, so neither is stored under Reviews:

- The first ended after 3 s with "Review pending. I could not execute the required independent review in this
  context." Its session log holds no tool call, as in #378, but the reply names no page. That dispatch had
  included the caller's section of the maintenance review instructions, which describes returning `review
  pending`; the later dispatches leave it out.
- The second read `conventions/feature-documents.md` at the path the prompt names as its first tool call and
  returned one finding: an absolute path that contains a space was cut at the space, so a false claim was
  not rejected. The route could not attest the model, because Codex 0.179.0 logged its own
  `codex-auto-review` approval helper beside `gpt-6.2-sol`. That is outside this task.

The finding is fixed: with a space in the test cache's path the absolute-path test failed first, and it passes
with the fix. The required checks passed at `f0c4c6f12832fc60ce3fa914bf7627c9e0b3efd9`: 249 pass, 0 fail.

A third attempt, at `f0c4c6f12832fc60ce3fa914bf7627c9e0b3efd9`, returned `NO FINDINGS` but stayed pending for
the same attestation reason, so it is not stored either. The approval helper ran because the reviewer removed
its scratch copy with `rm -rf`. The next dispatch asks the reviewer to leave scratch files in place.

At `1729e91c79266b30c6d51ddae7302cf3d1b41aaa`, with main merged: the required checks, 267 pass, 0 fail.

## Reviews

### R-1

Target: `1729e91c79266b30c6d51ddae7302cf3d1b41aaa`, through this repository's Codex command route.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Definition, Outcome and Proposed change
EVIDENCE: `review-route.ts:273` strips the leading dot from a relative page path. An independent probe of `PAGE NOT CACHED: ./conventions/feature-documents.md` returned `/conventions/feature-documents.md`. The original page was readable, but the route would repeat the missing-page claim.
PROPOSAL: Preserve valid relative path prefixes when parsing the claim and add a regression test for a page path beginning with `./`.
```

F-01 is applied in the commit that stores this record: the new test for a path that starts with `./` failed
first, then passed with the fix.

### R-2

Target: `7e5a2001d0af2345a44db7e7871813e88ce1cc55`, through this repository's Codex command route.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Evidence, Required checks
EVIDENCE: The last complete required test run targets `1729e91c`. The reviewed commit changes the parser and adds a regression test. I independently observed 164 passing tests and confirmed the corrected `./` path handling. The sandbox prevented execution of the command-route tests.
PROPOSAL: Run and record the complete required checks against the reviewed commit outside the sandbox, including ten repetitions of the new route regression test.
```

F-01 asks for evidence only and is answered on the reviewed commit itself. At
`7e5a2001d0af2345a44db7e7871813e88ce1cc55`, clean tree, outside any sandbox: the required checks, 268 pass, 0
fail, 0 skipped, across 8 files in 124 s. The missing-page and review-page test groups, repeated ten times with
`--rerun-each 10`: 120 pass, 0 fail.

### R-3

Target: `ae745dec06ddffc5fb33fedef560210b666adce0`, through this repository's Codex command route. A short re-check of
R-2 F-01.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
NO FINDINGS
```

## State

Complete: R-3 returned no findings at `ae745dec06ddffc5fb33fedef560210b666adce0`, which
[#395](https://github.com/michielvha/vh-adlc/pull/395) merged. Only this record changes after that commit.

Issue #378 stays open for one question: whether the new prompt lowers the rate of premature stops. In the six
review attempts for this task no reviewer claimed a missing page, but the first stopped without a tool call. A
rejected claim still leaves the review pending until someone runs it again.
