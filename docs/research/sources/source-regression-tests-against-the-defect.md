---
title: "Regression tests that pass against the original defect"
description: "Already have it: the testing rules require seeing a regression test fail on the defect. A small replay trial was proposed."
verdict: "have"
received: "2026-12-21"
urls:
  - https://lnkd.in/p/e9ETCH_a
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/283
  - https://github.com/michielvha/vh-adlc/issues/170
anchors:
  - regression-tests-that-pass-against-the-original-defect
---

Reviewed 2026-12-21. [Abd Rehman’s LinkedIn post](https://lnkd.in/p/e9ETCH_a) from 2026-12-20 describes a hypothetical free-shipping boundary bug. The agent fixes the comparison at $50 but tests a $51 purchase, so the test would also pass with the original code. The underlying practice is [test-driven development](https://martinfowler.com/bliki/TestDrivenDevelopment.html), including running a regression test against the defect before repairing it.

At vh-adlc main `0fb0822f`, the [shared testing conventions](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/testing.md#prove-the-test-catches-the-defect) already require this proof. The [implementation skill](../../../plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md) requires the failing command and output, or an explanation when a test-first approach is infeasible. [Bounded maintenance](../../../plugins/vh-adlc/references/lifecycle.md) requires an observed failing check for regression repairs, and the [reviewer](../../../plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md) checks whether a test can pass while its criterion fails. The [audit assessment validator](../../../plugins/vh-adlc/scripts/audit/assessment.ts) requires artifact-backed red and green results with matching command arguments and distinct source targets for authored repairs.

The risk has appeared in our own review records. In the [Paseo hosts spec](../../specs/paseo-hosts.md), a reviewer found a rollback test plan whose assertions could already pass on the pre-fix code. The [feature gate](../../../internal/gate/gate.go) checks the criterion evidence marker and review verdict, but does not independently replay the regression on both revisions or establish that the same test ran on each.

The proposed next step is a small trial of unchanged regression tests on the original and corrected commits, with the expected assertion failure, actual output and test inputs retained. [Review quality evaluation #283](https://github.com/michielvha/vh-adlc/issues/283) already proposes a related independent two-revision verifier. [Test-value audit #170](https://github.com/michielvha/vh-adlc/issues/170) covers sampled mutation testing of existing tests. No workflow change was made. This assessment did not establish an escaped defect caused by this specific failure mode.
