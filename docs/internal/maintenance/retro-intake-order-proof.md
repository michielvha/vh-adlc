# Maintenance: Verify the full retrospective intake route

## Definition

Outcome: The core retrospective intake trial requires individually completed generic, lifecycle and retrospective skill loads in that order. This covers the route-check part of [#271](https://github.com/michielvha/vh-adlc/issues/271).

Preserved contract: Direct retro trials need only their existing direct route. The adoption trial retains its separate established check, which can accept complete files from one command. The new core predicate affects the trial verdict and its recorded intake field, not the plugin's live workflow.

Task base: `4717dcaf3e121a60165211eb5821cbf5e152b4bc`

Affected paths: `tests/vh-adlc/retro/runs/run.ts` and `tests/vh-adlc/retro/run-checks.test.ts`

Verification inputs: Installed generic and retro skill text, lifecycle reference, and the existing synthetic transcript and adoption tests.

Proposed change: Keep the existing load events and record valid completion positions for the stricter core check. Require the complete lifecycle body and ordered independent completions. A missing Codex start does not prove a boundary.

Required checks: Observe a failed regression for missing generic intake on the base. On the candidate check the clean sequence, independently detect out-of-order and missing starts, incomplete lifecycle content, and multi-file output that cannot prove sequencing. Exercise Codex and Claude trace formats. Run the existing direct and adoption controls.

## Evidence

An independent trace probe showed the original validator accepted missing generic intake, a lifecycle response arriving later and heading-only lifecycle text. The new focused regression on the base failed at the missing generic case. Both suites passed 110 checks and zero failures after the correction, including the new Claude and Codex controls. See the parent `red.log` and `green.log`. No model turn ran. `git diff --check` passed. Conventions resolved to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

## Reviews

### R-1

Target: `1ae9dfc254420367d63760e633728b118715635d`
Model: unknown
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/retro/runs/run.ts:445`, `:515`
EVIDENCE: Recording Codex `response_item` completions in the shared `ended` map changes the save and adoption safety checks outside the core intake route. The same inert delimiter and save trace gave one unsafe handoff at base and zero at `1ae9dfc2`. [Probe output](/private/tmp/vh-271-route-r2.fnBxPt/handoff.log)
PROPOSAL: Store the added completion positions separately for core intake and preserve the existing command spans.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/retro/runs/run.ts:599`
EVIDENCE: A synthetic trace put the generic skill response before its own request. The candidate accepted `lifecycle [2,3], retro [4,5], generic [6,1]` as a completed intake route. [Probe output](/private/tmp/vh-271-route-r2.fnBxPt/extra.log)
PROPOSAL: Require each matched load to start before its own completion and add a control for a response that precedes its request.
```

The two findings were corrected in `d05f7f94`. The expanded regression failed at the earlier shared span and passed after the completion positions were separated. A response before its request is refused. Both focused suites passed all 110 checks. The focused independent recheck cleared both functional findings. Its raw record follows.

### R-2

Target: `25a7b6eb1f910c57b3babe16798fb96c3199859a`
Model: unknown
Isolation: procedural

```text
FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/retro-intake-order-proof.md:32–43`
EVIDENCE: Whole-range `git diff --check` fails because the copied R-1 record contains Markdown trailing spaces.
PROPOSAL: Store the plain-text R-1 record supplied separately.
```

The reviewer supplied the R-1 record as plaintext. It is stored above. The whole-range `git diff --check` now passes, and the affected paths and verification inputs match R-2. The independent recheck passed 110 focused tests and separately observed that command safety spans retain baseline behavior.

### R-3

Target: `863a415f8ad1beb1bb0f34bd1dd9c20fe7916236`
Model: unknown
Isolation: procedural

```text
MODEL: unknown

NO FINDINGS
```

The independent reviewer reran the route and adoption suites on this integration. All 110 tests passed. A separate probe rejected the missing generic load on the candidate after observing that the public base accepted it. Separate malformed save spans kept the same safety verdicts. The lifecycle reference differs from the older review target.

## State

Local verification and independent review are complete. Native run evidence on the integration remains tracked by #273. Publication awaits authorization.
