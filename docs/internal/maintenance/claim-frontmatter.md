# Maintenance: a claim never pushes a broken frontmatter

## Definition

Outcome: `cli.ts claim` changes only `status`, `status_description` and `branch` in the feature document, and
refuses before any write when it cannot. This repairs F-10 of the
[gate correctness review](../analysis/loop-gate-correctness.md), tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: The claim's Git steps, its refusals and its result fields stay as they are. An ordinary
document gets the same bytes as before.

Task base: `1fe9cc3529ea45badadad1b47c4e6efaa3d3e3e1`.

Affected paths: `plugins/vh-adlc/scripts/loop/claim.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`,
`plugins/vh-adlc/references/loop-settings.md`, `tests/vh-adlc/loop/cli.test.ts`, the version in both plugin
manifests and this record.

Verification inputs: `plugins/vh-adlc/scripts/ownership/`, `tests/vh-adlc/loop/claim.test.ts` and
`tests/vh-adlc/ownership/`.

Proposed change:

- The edit replaces a whole field, folded values included, and adds a missing `branch`. The result is parsed
  and must equal the original with only the three fields changed.
- A document that is not `planned`, names another branch, or cannot be edited that way is refused with exit 3,
  before the writer reservation. A status other than `planned` used to end in exit 2.

Limit: The command does not run `gate in-progress`. The implement skill runs it first, and doing it here
would need the binary and pin as new required options.

Required checks: Each regression test fails on the task base and passes with the change. `loop/cli`,
`loop/claim`, `ownership`, `check` and `direct-operation-compatibility` pass. CI passes on the exact head. One
independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this
record.

- Eleven frontmatter forms are claimed against a scratch remote. On the task base source ten fail, some by
  pushing a broken document and some by refusing a valid one; the document that names the same branch passes on both.
- With the change, seven are claimed and read back with only the three fields changed. Four are refused, with the
  document, the remote and the branches untouched.
- `bun test` on `loop/cli`, `loop/claim`, `ownership/`, `check` and `direct-operation-compatibility` (in
  `tests/vh-adlc/`, `--timeout 60000`) gives 216 pass, 0 fail.

## Reviews

## State

Review pending: the source is ready and no independent review has run.
