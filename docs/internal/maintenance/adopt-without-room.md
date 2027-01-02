# Maintenance: adopt on a busy host

## Definition

Outcome: `adopt --from` registers existing worktrees on a host that has no room for new work ([#546](https://github.com/michielvha/vh-adlc/issues/546)).
Preserved contract: `start` refuses without room and above the limit of running items, as AC-12 of the [work item lifecycle](../../specs/work-item-lifecycle.md) says. `start --here` keeps both checks.
Task base: `d4c4dbab33560d83b41f03207b2717350e6cb3b8`
Affected paths: `plugins/vh-adlc/scripts/items/{start,adopt,host,item,cli}.ts`, `plugins/vh-adlc/references/items.md`, `tests/vh-adlc/items/{cli.test,status.test,fixture}.ts`, the three plugin manifests and this record.
Verification inputs: the affected paths and `plugins/vh-adlc/scripts/host/capacity.sh`.
Proposed change: an entry of `adopt` skips the capacity check and the limit of running items. When the entry names a resource, only the disk is checked, with `capacity.sh --no-load`. Plugin 0.74.1.
Required checks: `bun test tests/vh-adlc/items --parallel --timeout 300000`, and `scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main`.

`start --here` stays as it was: its limit of running items needs the host's number, and the capacity check gives none when the host is blocked.

## Evidence

- Before the change, the two new tests failed: `adopt` refused with "this host has no room for new work" and with "at most 1 items run at once".
- After it, the same tests pass. They run the real command and the real `capacity.sh` with a load limit that is always exceeded, here and on a second host. They also hold that `finish` ends items on such a host with a full disk.

## Reviews

None yet.

## State

Review pending.
