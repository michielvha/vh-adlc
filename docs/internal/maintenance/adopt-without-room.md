# Maintenance: adopt on a busy host

## Definition

Outcome: `adopt --from` registers existing worktrees on a host that has no room for new work ([#546](https://github.com/michielvha/vh-adlc/issues/546)).
Preserved contract: `start` refuses without room and above the limit of running items, as AC-12 of the [work item lifecycle](../../specs/work-item-lifecycle.md) says. `start --here` keeps both checks.
Task base: `d4c4dbab33560d83b41f03207b2717350e6cb3b8`
Affected paths: `plugins/vh-adlc/scripts/items/{start,adopt,host,item,cli}.ts`, `plugins/vh-adlc/references/items.md`, `tests/vh-adlc/items/{cli.test,status.test,fixture}.ts`, the three plugin manifests and this record.
Verification inputs: the affected paths and `plugins/vh-adlc/scripts/host/capacity.sh`.
Proposed change: an entry of `adopt` skips the capacity check and the limit of running items. When the entry names a resource, only the disk is checked, with `capacity.sh --no-load`. Plugin 0.75.1.
Required checks: `bun test tests/vh-adlc/items --parallel --timeout 300000`, and `scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main`.

`start --here` stays as it was: its limit of running items needs the host's number, and the capacity check gives none when the host is blocked.

## Evidence

- Before the change, the two new tests failed: `adopt` refused with "this host has no room for new work" and with "at most 1 items run at once".
- After it, the same tests pass. They run the real command and the real `capacity.sh` with a load limit that is always exceeded, here and on a second host. They also hold that `finish` ends items on such a host with a full disk.
- `bun test tests/vh-adlc/items --parallel --timeout 300000` at `0c5a41ac15c1094551788098f74cd1af4130d43a` on macOS: 157 pass, 0 fail. `check-plugin-version.sh` passes.

## Reviews

### R-1

Target: `bc29420f4f9d6c9e75b8aa9ca12000d3400b15ac`
Model: gpt-6.2-sol, through Copilot
Isolation: procedural

````text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/scripts/items/start.ts:23,47,61–69,94–99`; `plugins/vh-adlc/references/items.md:38`
EVIDENCE: The disk check runs only when there is no item record. I interrupted adoption immediately before resource creation, confirmed the resource was pending and absent, then retried with a disk threshold that `capacity.sh --no-load` refused. Adoption reported success and created the resource without checking disk. Replaying an adoption whose resource was already recorded also skipped the check, correctly, because it ran no create command. The reference does not distinguish these cases.
PROPOSAL: Check disk whenever adoption is about to create a missing resource, including one left pending by an interrupted run. Keep replays that create nothing exempt, and document and test both cases.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/host/capacity.sh:128–134`
EVIDENCE: `bash -x` showed both the local and carried `--no-load` invocations calling `getconf` and `sysctl -n vm.loadavg`. Load did not affect the verdict, and neither invocation printed a load or sessions line, but the claimed disk-only path still sampled load.
PROPOSAL: Move CPU and load sampling inside the branch that checks load.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/adopt-without-room.md:11,15–18`
EVIDENCE: The Definition requires the full items suite, but the Evidence section gives no command or observed result for it. This review was limited to the named tests; the new CLI test reached `finish` but could not complete because the sandbox denied spawning `ps`.
PROPOSAL: Record the executed full-suite result for the exact commit before marking the maintenance complete.

CHECKS RUN

- `git rev-parse HEAD refs/review/main`, `git diff refs/review/main bc29420f4f9d6c9e75b8aa9ca12000d3400b15ac`, `git diff --check`, and `git --no-optional-locks status --porcelain=v1`: confirmed the requested detached commit and task base, inspected all 13 changed paths, and verified a clean, unchanged checkout.
- `bun test tests/vh-adlc/items/start.test.ts`: 4 passed.
- `bun test tests/vh-adlc/items/adopt.test.ts`: no matching file exists at this commit.
- `bun test tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/status.test.ts -t 'adopt and finish work on a busy host|adopt registers above the limit of running items'`: the running-limit test passed. The CLI test passed its adoption and start assertions, then hit the sandbox denial at `finish`. Running the same two tests with `refs/review/main` source exported into scratch reproduced both expected refusals.
- `bun run -` with a local and simulated SSH CLI probe: ordinary `start` refused excessive load and the running-item limit on both hosts and created no refused worktrees.
- `bun run -` with an interrupted-adoption probe: confirmed the missing-resource bypass and the already-recorded no-op. With fixture process state, `finish` removed both resources without invoking either room check. End-to-end CLI cleanup remains unverified; it requires a sandbox policy that permits `ps`.
- `bash -x plugins/vh-adlc/scripts/host/capacity.sh --no-load …` and `bash -x -c "$(cat plugins/vh-adlc/scripts/host/capacity.sh)" capacity --no-load …`: both allowed available disk and refused insufficient disk without using load in the verdict; both still sampled load.
- `scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main`: `origin/main` is absent. The same script passed against `refs/review/main` and the exact reviewed commit. No other test files were run.
````

- F-01: fixed in `0c5a41ac`. The disk is checked before an adopted entry's missing resource is made, also after a run that was cut off, and not for a resource on record. The test for it failed first.
- F-02: declined. Reading the load costs nothing and does not count.
- F-03: the whole folder ran after the fix. The result is under Evidence.

## State

The findings are handled. The orchestrator chose no second review round: it reads the fix itself and merges when CI passes.
