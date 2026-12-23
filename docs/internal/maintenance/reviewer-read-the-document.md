# Maintenance: a Codex reviewer must have read the document

## Definition

Outcome: A Codex command-route review is stored only when the reviewer opened the reviewed document. This repairs F-09 of
the [gate correctness review](../analysis/loop-gate-correctness.md), tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: The guard from [#405](https://github.com/michielvha/vh-adlc/pull/405) stays: a reviewer that ran no
command, or got no text, leaves the review pending. The order of the checks and the outcome's fields stay as they are.

Task base: `c34d26d9d29e872cd23913607ffbffc8a56a718c`.

Affected paths: `plugins/vh-adlc/scripts/loop/review-route.ts`, `plugins/vh-adlc/references/review-protocol.md`,
`plugins/vh-adlc/references/loop-settings.md`, `tests/vh-adlc/loop/review-route.test.ts`, the version in both plugin
manifests and this record.

Verification inputs: `tests/vh-adlc/loop/cli.test.ts`, `tests/vh-adlc/loop/lenses.test.ts` and
`tests/vh-adlc/loop/review-scope.test.ts`. The version lines and the lock are not review inputs. The manifests hold the
placeholder `0.999.0` until this branch is next to land; `check` runs again after that.

Proposed change: A command counts as reading when it ended with exit 0, returned text and names the document's file. Until
now any command with output counted, a failed one and `pwd` included.

Limits:

- The rule looks at the file name in the command, not at what was printed. A command that only names the file passes.
- It says nothing about how much of the document was read, or how well.
- A reviewer that stopped at a missing convention page before opening the document is now reported as not having read the
  document. Its reply is still in the outcome.
- Routes without `model_attestation: codex-session` and host routes are not covered, as before.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites below pass.
CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this record.

- The Codex session logs on this host hold 43 sessions with the route's dispatch text. In 36 the reviewer ran commands, and
  in all 36 at least one command named the document's file, ended with exit 0 and returned text. The other seven ran no
  command and were not reviews under the old guard either. So the rule refuses none of the real ones. The logs were read
  on the host and are not stored here.
- Of the tests, 12 fail on the task base. Five show the fault: a reviewer that only failed to open a page, or never
  opened the document, got past the guard. The other seven fail only because the message is reworded. All pass with
  the change.
- `bun test --timeout 60000` in `tests/vh-adlc/`: `loop/review-route`, `loop/cli`, `loop/lenses`,
  `loop/review-scope`, `loop/model-free`, `check`, `seo`, `bounded-spec-review`, `criterion-verdict-review` and
  `proportional-review` give 439 pass, 0 fail.

## Reviews

## State

Review pending: the source is ready and no independent review has run.
