# Maintenance: a Codex reviewer must have read the document

## Definition

Outcome: A Codex command-route review is stored only when the reviewer's commands returned text of the reviewed document.
A failed command, or one such as `pwd`, no longer counts. This repairs F-09 of the
[gate correctness review](../analysis/loop-gate-correctness.md), tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: The guard from [#405](https://github.com/michielvha/vh-adlc/pull/405) stays: a reviewer that ran no
command, or got no text, leaves the review pending. The order of the checks and the outcome's fields stay as they are.

Task base: `c34d26d9d29e872cd23913607ffbffc8a56a718c`.

Affected paths: `plugins/vh-adlc/scripts/loop/review-route.ts`, `plugins/vh-adlc/references/review-protocol.md`,
`plugins/vh-adlc/references/loop-settings.md`, `plugins/vh-adlc/scripts/loop/cli.ts`,
`tests/vh-adlc/loop/review-route.test.ts`, `tests/vh-adlc/loop/cli.test.ts`, the version in both plugin manifests and
this record.

Verification inputs: `tests/vh-adlc/loop/lenses.test.ts` and `tests/vh-adlc/loop/review-scope.test.ts`. The version lines and the lock are not review inputs.
The plugin version is 0.60.7.

Proposed change: A command counts when it ended with exit 0 and returned at least one line of the document as committed, of
40 characters or more. When the document has no line that long, any line that is not blank counts. A document that is
empty or missing at the reviewed commit leaves the review pending before the reviewer starts. The prompt asks the
reviewer to print the document, or its diff in a repeated review.

Limits:

- This does not prove that the whole document was read, or from which file the text came. A line that two documents
  share, such as the header of the Review Log table, counts for both.
- A reviewer that stopped at a missing convention page before printing the document gets the reason that reading could not
  be verified. The check of its claim about the page does not run then. Its reply is still in the outcome.
- Routes without `model_attestation: codex-session` and host routes are not covered, as before.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites below pass.
CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this record.

- The Codex session logs on this host hold 43 sessions with the route's dispatch text. `codexSession` accepts all 35 with
  commands whose reviewed commit is still here, one scoped re-review among them, and refuses the seven that ran no
  command. The commit of one more is gone. The logs were read on the host and are not stored here.
- A scoped review that prints only a diff with one changed row counts, tested with a `+` and with a space before the line.
- Against `20b70a6d`, the tests for a diff or a part, for a short document, for an empty document and for the prompt fail.
  Against the task base, the tests for a failed command, `pwd` and another file fail. All pass with the change.
- `bun test --timeout 60000` in `tests/vh-adlc/`: `loop/review-route`, `loop/cli`, `loop/lenses`, `loop/review-scope`,
  `loop/review-export`, `loop/model-free`, `check`, `seo`, `bounded-spec-review`, `criterion-verdict-review` and
  `proportional-review` give 476 pass, 0 fail.
- CI at `18c7833b32c09beb5dbb635568e5c16cdfbf103e`
  ([run](https://github.com/michielvha/vh-adlc/actions/runs/51356579505)): on the first attempt every job passed except
  `checker`, with 5452 tests passed and one failed, "child marker unavailable". That is a race in the setup of another
  test, repaired in [#466](https://github.com/michielvha/vh-adlc/pull/466). Only that job ran again, and it passed.
- Main is merged in at `193ed0fb` with plugin version 0.60.7. No reviewed line of this repair changed. In
  `review-protocol.md` one paragraph held changes of both sides; it keeps the rule above and the sentence of
  [#465](https://github.com/michielvha/vh-adlc/pull/465) on checking the stored records. The CI run for that commit is on
  the pull request.

## Reviews

Two independent reviews by gpt-6.2-sol ran on earlier versions:

- At `cba085c9bbe6de52ea006ee92dc8cd4a4b2fcd21`, which looked at the file name in the command: three blocking and two
  should-fix findings. It counted another file of the same name and refused real reads.
- At `20b70a6de023a8f064d21d123220dcd2c4f3b86c`, which asked for ten long lines of the document: two blocking and three
  should-fix findings. It excluded genuine reviews, such as a scoped one that reads only a small diff.

That is why the rule is now this small. It repairs the reported cases, excludes no reviewer that prints text of the
document, and promises no more than it checks.

## State

Locally complete. The orchestrating session compared the answer to the second review; no third review runs. Waiting for
CI on the merged head.
