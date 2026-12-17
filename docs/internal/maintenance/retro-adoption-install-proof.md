# Maintenance: Check the retro adoption installer

## Definition

Outcome: The existing retro adoption installation check fails when an installed command fails or returns the wrong complete JSON. This covers the install-script part of [#271](https://github.com/michielvha/vh-adlc/issues/271).

Preserved contract: The evidence entry point takes an empty isolated output folder, installs the same plugin from both local marketplace catalogs and exercises the two installed adoption commands. It needs no model call. The native intake route is a separate #271 check.

Task base: `4717dcaf3e121a60165211eb5821cbf5e152b4bc`

Affected paths: `docs/internal/evidence/retro-adoption/install.sh`

Verification inputs: The existing complete checker in `docs/internal/evidence/session-retrospective/install.sh`, both marketplace declarations and the installed retro scripts and manifests.

Proposed change: Keep the old entry point and delegate to the existing complete installer check.

Required checks: Observe the old entry point accepting a failed usefulness command and an exit-zero response with the wrong expected fields. Repeat unchanged controls against the candidate and require both failures to stop the script. Verify an ordinary run checks both fixture catalogs and both installed commands. Verify Bash syntax and the scoped Git diff.

## Evidence

In a disposable checkout, fixture marketplace commands supplied the actual checked-in plugin. The normal case used the real Bun CLI. A second case gave the installed usefulness command exit 19. A third gave it exit 0 with the wrong JSON fields. Baseline exit statuses were 0, 0 and 0, each printing `done`. Candidate exit statuses were 0, 19 and 1. Only the normal case printed `done`. Bash syntax and `git diff --check` passed. The fixture did not open either host application or run a model.

Evidence lives beside this checkout in `probe.sh` and the six case logs. No source outside the named entry point changed. Conventions resolved to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

## Reviews

### R-1

Target: `2974aab29c0d5e35cd52be209aa76ca7311ecd3b`
Model: unknown
Isolation: procedural

```text
NO FINDINGS
```

The independent reviewer reproduced success for both fixture hosts and confirmed the candidate stops on failure or wrong JSON in either usefulness or adopt. Both checkout and evidence paths contained spaces.

### R-2

Target: `863a415f8ad1beb1bb0f34bd1dd9c20fe7916236`
Model: unknown
Isolation: procedural

```text
MODEL: unknown

NO FINDINGS
```

The independent reviewer ran the old and current wrapper against the current 0.56.0 fixtures. The old script returned success for all four negative cases. The new script returned exit 19 for each helper failure and exit 1 for each malformed response. The normal case passed for both fixture hosts. Bash syntax, ShellCheck and diff checks passed.

## State

Local verification and independent review are complete. Publication awaits authorization.
