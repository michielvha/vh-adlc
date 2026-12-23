---
issue: https://github.com/michielvha/vh-adlc/issues/424
---

# Maintenance: limit the Codex reviewer on Linux

## Definition

Outcome: on Linux, this repository's Codex reviewers run in Codex's own sandbox. An implementation reviewer's
commands write only to its private clone and the temporary directories, a spec reviewer's commands write nowhere,
and neither reaches the network. No user configuration and nothing in the reviewed commit widens that. macOS keeps `-s danger-full-access` inside the route's own boundary. The owner
approved the change to `.vh-adlc/loop.yaml` on 2026-12-22 ([issue #424](https://github.com/michielvha/vh-adlc/issues/424)).

Preserved contract: no settings field, command flag, stored format or outcome changes. Model attestation, process
cleanup and the before-and-after comparison are untouched. One host loses something: a Linux host that allows a
PID namespace but refuses it a `/proc` of its own, such as some containers, ran command-route reviews before. It
now counts as a host without a boundary, so its reviews stay pending, with the reason in the outcome. A user who set
`fallback_to_host_without_boundary: true` gets a host review instead, as on any host without a boundary. That is right
here too: the user chose that fallback for exactly this case, and the outcome names it.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`

Affected paths:

- `.vh-adlc/loop.yaml`: the route's shell script picks the sandbox from `uname`; anything but macOS gets Codex's
- `plugins/vh-adlc/scripts/triage/owned-process.ts`: the PID namespace gets its own `/proc`
- `plugins/vh-adlc/scripts/loop/review-route.ts`: the pending reason names that requirement
- `plugins/vh-adlc/references/loop-settings.md` and `docs/user-guides/configuring-a-repository.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.60.1
- `tests/vh-adlc/loop/owned-process.test.ts` and `tests/vh-adlc/loop/repository-settings.test.ts`
- this record and `docs/internal/maintenance/linux-review-sandbox/`

Verification inputs: the affected paths.

Proposed change: the settings alone are not enough. The route's PID namespace kept the host's `/proc`, where
bubblewrap, which Codex's sandbox uses, can't find its own child, so every command hung. `unshare --mount-proc`
fixes that. Spec reviews use `read-only`, because `workspace-write` makes every command exit 101 in their
read-only export. The Codex arguments also leave out the user's configuration and rules and the reviewed commit's
`.codex` directory, because the sandbox options alone do not cover what those can start.

What this means for the Linux cleanup from #433: nothing in it changes. Cleanup runs outside the namespace and
reads the host's `/proc`, where every reviewer process stays visible with its marker. The kernel still stops the
whole namespace when the CLI exits. Inside, the reviewer now sees only its own processes, not the user's others.

Required checks:

- `route-check.ts` on Linux, with a real Codex CLI, exits 0: with six user configurations and a `.codex` directory in the
  reviewed commit, both kinds end `ready`, no write lands outside the clone and the temporary directories, the network
  is refused and no process stays behind.
- The two test files above pass, on macOS outside any sandbox and in Linux CI.
- PR CI passes.

## Evidence

- Before the fix, on Fedora with Codex 0.167.2: `codex sandbox -- /usr/bin/true` in the route's namespace failed or
  hung in 5 of 5 runs, with `bwrap: open /proc/28/ns/ns failed`; with `--mount-proc` 5 of 5 passed. Through the
  whole route the reviewer's command returned nothing in 25 seconds and the review stayed pending. The new
  `/proc` test failed for that reason (`Expected: "1"`, `Received: "1599044"`).
- After it, `route-check.ts` passes with Codex 0.167.2 and 0.179.0
  ([output](linux-review-sandbox/route-check.txt)). A local server stands in for the model, so no Codex allowance
  was used. The first real review on Linux is still to come.
- The same script with main's settings: every write lands and the network is open, so the probe can tell the
  difference. With the new sandbox but without the `-c` values, a user configuration that widens the sandbox opens
  the network and the home directory again.
- What a Linux implementation reviewer can run here, measured in that sandbox: `go vet`, and `go test` with
  `GOCACHE` under `/tmp` except packages whose tests start a local server. Of 22 test files in `loop` and
  `triage/owned-process`, 16 pass whole; the others have 1 to 8 failing tests, most of which start a local server.
  CI covers those.
- Linux: the two `owned-process` test files ran ten times, each 27 pass, 8 skip, 0 fail. The test for a host that
  refuses the mount uses a stand-in `unshare`; no real container was tried.
- macOS, outside any sandbox, Bun 1.4.5: 10 focused test files, 369 pass, 6 skip, 0 fail.

## Known limits

- Every Linux host needs plugin 0.60.1 or later before it reviews a commit with these settings. With an older
  plugin the review ends pending, because every command hangs.
- Codex's sandbox does not limit what commands read, and does not cover Codex's web search or the MCP servers in the
  user's configuration. `loop-settings.md` says so.

## Reviews

None yet.

## State

Review pending.
