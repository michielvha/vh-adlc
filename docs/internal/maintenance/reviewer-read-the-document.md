# Maintenance: a Codex reviewer must have read the document

## Definition

Outcome: A Codex command-route review is stored only when the route can verify that the reviewer read the reviewed
document. This repairs F-09 of the [gate correctness review](../analysis/loop-gate-correctness.md), tracked in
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

Proposed change: The route looks at what the reviewer's commands returned, not at the commands. The document counts as read
when the commands that ended with exit 0 returned ten different lines of it, as committed, each whole and of 60 characters
or more. A document with fewer such lines counts when all its lines were returned. Until now any command with output
counted, a failed one and `pwd` included.

Limits:

- It shows that part of the document was returned, not how much of it was read, or how well.
- A cut output counts by the whole lines that are left in it. When fewer than ten are left, the review stays pending.
- An earlier version of the document, or a diff that holds ten of its lines, counts as well.
- A command that prints the document in another form, for example with every line wrapped, does not count.
- A reviewer that stopped at a missing convention page before opening the document gets the reason that reading could not
  be verified. The check of its claim about the page does not run then. Its reply is still in the outcome.
- Routes without `model_attestation: codex-session` and host routes are not covered, as before.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites below pass.
CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this record.

- The numbers ten and 60 come from this host. The Codex session logs hold 43 sessions with the route's dispatch text. In
  the 35 with commands whose reviewed commit is still here, the reviewer got at least 30 such lines. Two of the 78
  feature documents in this repository share at most seven, and the shortest one has 20. The logs were read on the host
  and are not stored here.
- `codexSession` with those logs: the 35 reviews count as read, and the seven without a command do not. The commit of one
  more is gone, so it was not measured.
- Before this change, 18 tests failed in `review-route.test.ts`; some only because the message is reworded. The others
  show the faults of the task base and of `cba085c9`: another file of the same name counted, and a read by a glob, a
  script or a quoted path did not. All 141 pass with the change.
- `bun test --timeout 60000` in `tests/vh-adlc/`: `loop/review-route`, `loop/cli`, `loop/lenses`, `loop/review-scope`,
  `loop/review-export`, `loop/model-free`, `check`, `seo`, `bounded-spec-review`, `criterion-verdict-review` and
  `proportional-review` give 475 pass, 0 fail.
- CI for the first version passed at `cba085c9`
  ([run](https://github.com/michielvha/vh-adlc/actions/runs/51332485257)). The run for the commit that holds this record
  is on its pull request, because a commit cannot name its own run.

## Reviews

An independent review by gpt-6.2-sol ran at `cba085c9bbe6de52ea006ee92dc8cd4a4b2fcd21`, which looked at the file name in
the command: three blocking and two should-fix findings. That version counted another file of the same name and refused
real reads. This version replaces the rule, so no reviewer has to read in a prescribed way, and it states the same rule
in both references.

## State

Review pending: this version has not been reviewed.
