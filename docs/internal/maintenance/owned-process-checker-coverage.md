# Maintenance: Require owned-process checks in the Linux checker

## Definition

Outcome: The Linux plugin checker fails if its required owned-process cleanup fixtures cannot run. [Issue 238](https://github.com/michielvha/vh-adlc/issues/238)

Preserved contract: The designated Linux checker provisions and probes the Linux verification boundary before running the full plugin checker. The five existing tests still exercise the same cleanup behavior. Unsupported local hosts can still skip the fixtures they cannot observe.

Task base: `aeba1d606908b49e5c39b02120354d4b853c3013`

Affected paths: `tests/vh-adlc/loop/owned-process.test.ts` and `.github/workflows/ci.yml`

Verification inputs: The production probe helpers in `plugins/vh-adlc/scripts/triage/owned-process.ts`, Bun 1.4.5, and the Linux namespace setup already declared in the checker job.

Proposed change: Record the process-group, child-marker, and PID-namespace probe results separately. Require all three before the existing Linux checker can report success. Set the requirement only on its Bun test step.

Required checks: Observe a green run with five skips at the base when the checker requirement is forced on an unsupported host. Repeat on the repair and observe a nonzero exit with the probe results. With the requirement unset, verify the existing three passes and five skips on that host. Check that the parsed workflow differs only by the Linux checker step input. Lint the workflow. On the final candidate hosted run, verify the five named fixtures report pass.

## Evidence

Repository conventions resolve to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Prose edited with `guides/humanize-prose.md` at that revision.

With Bun 1.4.5 on macOS arm64, `VH_ADLC_REQUIRE_OWNED_PROCESS_TESTS=1 bun test tests/vh-adlc/loop/owned-process.test.ts --timeout 10000` at the base returned exit 0 with three passes and five skips. The base misses the required failure. The [historical Linux checker](https://github.com/michielvha/vh-adlc/actions/runs/46256807311/job/141327152847) also reported all five skips and still passed. Its combined warning leaves the failed probe unknown. A [later Linux checker](https://github.com/michielvha/vh-adlc/actions/runs/46265877745/job/141355677499) passed all five.

On the local repair, the same forced command returned exit 1 with three passes, five skips and one named guard failure. The diagnostic reported that the process group was available, the child marker was unavailable, and the dependent PID-namespace probe did not run. With `VH_ADLC_REQUIRE_OWNED_PROCESS_TESTS` unset, the same test file returned exit 0 with three passes and five skips.

Parsing the base and candidate workflow with Bun YAML showed that removing the added string input from the Linux checker's Bun step makes the parsed workflows identical. Actionlint built from cached v1.7.12 source accepted the changed workflow. `git diff --check` passed.

The macOS runs exercise the required guard's failure and the ordinary local skip behavior. A Linux run of this candidate must still show all five tests pass. No hosted run was started.

The merge with main at `5414b4527c38711bf97f88b0d6ca9c8bdf503ea9` produced tree `480b2704e737414a5fb4f897c2e10c5d7ac0cbc5`. A disposable clone of that tree passed Actionlint and the workflow comparison. The only semantic workflow change was the required-test flag on the Linux checker test step. The macOS forced run reported three passes, five skips and one guard failure. The ordinary run reported three passes and five skips. Current main's two recent hosted runs passed all five fixtures, establishing a baseline. The candidate still needs its own hosted run and independent review.

The [candidate CI run](https://github.com/michielvha/vh-adlc/actions/runs/49452961867) passed all six jobs on `e6611e820265ae01cb4691b3fccc90ff2f3a377a`. The [Linux checker](https://github.com/michielvha/vh-adlc/actions/runs/49452961867/job/152230741147) ran with `VH_ADLC_REQUIRE_OWNED_PROCESS_TESTS=1`. All five required fixtures reported pass, covering the normal client exit, its own-session detached helper, timeout with helpers, and the helper that clears its environment on normal exit and timeout. The full checker reported 5104 passes, 30 skips, and zero failures. The independent recheck confirmed the exact checkout, five pass lines, and the forced failure and ordinary skip behavior on macOS.

## Reviews

### R-1

Target: `b93e625cbfe7083565485af3a41ad7bde4cdcaaa`
Model: unknown
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/owned-process-checker-coverage.md:17`
EVIDENCE: The Definition requires the hosted Linux checker to report all five named fixtures passing on the exact candidate. No such run was available for `b93e625cbfe7083565485af3a41ad7bde4cdcaaa`. The independent macOS rerun confirmed the guard fails when required probes are unavailable and preserves the five skips when the guard is unset.
PROPOSAL: Keep maintenance open until the hosted Linux checker reports all five named fixtures passing on the exact candidate.
```

### R-2

Target: `e6611e820265ae01cb4691b3fccc90ff2f3a377a`
Model: unknown
Isolation: procedural

```text
MODEL: unknown
NO FINDINGS
```

## State

Verified locally and on the exact GitHub Actions run. R-2 clears F-01. Ready for publication approval.
