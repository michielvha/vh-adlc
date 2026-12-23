---
issue: https://github.com/michielvha/vh-adlc/issues/424
---

# Maintenance: limit the Codex reviewer on Linux

## Definition

Outcome: on Linux, this repository's Codex reviewers run in Codex's own sandbox. An implementation reviewer's
commands write only to its private clone and the temporary directories, a spec reviewer's commands write nowhere,
and neither reaches the network. The user's Codex configuration
and rules, and a `.codex` directory in the reviewed commit, do not widen that. macOS keeps `-s danger-full-access`
inside the route's own boundary. The owner approved the change to `.vh-adlc/loop.yaml` on 2026-12-22 ([issue #424](https://github.com/michielvha/vh-adlc/issues/424)).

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

The code commit below is `f35d3df09c2d7730501763e76720681abfa8c538`, always a clean checkout. The commit after it changes
only this record and the stored output.

- Before the `/proc` fix, on Fedora with Codex 0.167.2: `codex sandbox -- /usr/bin/true` in the route's namespace failed
  or hung in 5 of 5 runs, with `bwrap: open /proc/28/ns/ns failed`; with `--mount-proc` 5 of 5 passed. The new `/proc`
  test failed for that reason (`Expected: "1"`, `Received: "1599044"`).
- Before the arguments that leave configuration out, at `653581f8d94fec2f446edf5371c0f9c48c0b5c6a` with the present
  `route-check.ts`: 9 of 12 cases on Codex 0.167.2 and 6 of 12 on 0.179.0 were not as promised. A permissions profile
  never won from the `-s` argument. The user's rules and MCP servers applied, on 0.167.2 the commit's `.codex` directory
  too, and an old-style default profile stopped Codex from starting.
- At the code commit, on Fedora: `bun docs/internal/maintenance/linux-review-sandbox/route-check.ts <codex>` exits 0 with
  Codex 0.167.2 and 0.179.0, 12 of 12 cases each. [The output](linux-review-sandbox/route-check.txt) names the commit
  and the full arguments. A local server stands in for the model, so no Codex allowance was used.
- At the code commit, the same script with one argument removed at a time, on both versions: without
  `--ignore-user-config` or without `--ignore-rules` it exits 1. Without any of the three `-c` values, or without all
  three, it still exits 0: they repeat Codex's defaults once the user's configuration is ignored, and stay to state
  what the route relies on. An argument that marked the review's directory as untrusted changed nothing either, which
  the orchestrator found at `c9ede69539141b6ee46b56096383f1bf5de53355`; it is removed.
- An earlier version of that script gave the same result at `653581f8d94fec2f446edf5371c0f9c48c0b5c6a` when the workstream
  orchestrator repeated it from a fresh clone on 2026-12-23. That was a repeat, not an independent review of the script.
- At the code commit, on Fedora with Bun 1.4.3: `bun test tests/vh-adlc/loop/owned-process.test.ts
  tests/vh-adlc/triage/owned-process.test.ts tests/vh-adlc/loop/repository-settings.test.ts --timeout 60000`, ten times,
  each 33 pass, 8 skip, 0 fail. The skips are macOS cases. The test for a host that refuses the mount uses a stand-in
  `unshare`; no real container was tried.
- At the code commit, on macOS outside any sandbox with Bun 1.4.5: `bun test --timeout 60000` with, under `tests/vh-adlc`,
  `triage/owned-process`, `loop/owned-process`, `loop/review-route`, `loop/repository-settings`, `loop/settings`,
  `loop/cli`, `loop/plugin-version`, `loop/glossary`, `loop/model-free` and `check` (each `.test.ts`): 369 pass, 6 skip,
  0 fail. The skips are Linux cases.
- PR CI: run 51230343881 passed at `653581f8d94fec2f446edf5371c0f9c48c0b5c6a`, with 5349 pass, 38 skip and 0 fail in the
  Linux suite. The run on the head that holds this text comes after it.
- What a Linux implementation reviewer can run, measured in that sandbox on an earlier commit of this branch: `go vet`, and
  `go test` with `GOCACHE` under `/tmp` except packages whose tests start a local server. Of 22 test files in `loop` and
  `triage/owned-process`, 16 passed whole; most failures in the others start a local server. CI covers those.
- Not run: a real Codex review on Linux.

## Known limits

- Every Linux host needs plugin 0.60.1 or later before it reviews a commit with these settings. With an older
  plugin the review ends pending, because every command hangs.
- Codex's sandbox does not limit what commands read, and does not cover Codex's own web search. Configuration installed
  for the whole system was not checked. `loop-settings.md` says so.
- A Linux reviewer no longer gets a model provider or reasoning effort from the user's `config.toml`.

## Reviews

### R-1

Target: `653581f8d94fec2f446edf5371c0f9c48c0b5c6a`, run by the workstream orchestrator.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 42 commands. It ran on macOS and could not run the Linux checks.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/linux-review-sandbox.md (Required checks, Evidence) and docs/internal/maintenance/linux-review-sandbox/route-check.txt
EVIDENCE: `docs/internal/maintenance/linux-review-sandbox.md:49-68` records no commit SHA for any check run, summarizes the macOS run (`line 67`) as "10 focused test files, 369 pass, 6 skip, 0 fail" without naming the files or command, omits the required check "PR CI passes" (`line 47`) from `Evidence`, and on Linux (`line 65`) reports only the two `owned-process` test files (`tests/vh-adlc/loop/owned-process.test.ts` and `tests/vh-adlc/triage/owned-process.test.ts`, 27 pass, 8 skip, 0 fail) rather than `tests/vh-adlc/loop/repository-settings.test.ts` named under Required checks (`line 28`, `line 46`). `route-check.txt` was committed in `53af5383` before `653581f8` modified 5 files, and `route-check.ts:87-99` prints only the disposable fixture repository's commit (`2c69d96e...`, `418ac84f...`), not the reviewed checkout commit, cleanliness, or `argv`. `references/maintenance-record.md:23-24` and `conventions/testing.md:82-83` require commands, exact commit targets, and distinguishing unrun checks.
PROPOSAL: Record the exact commit SHA, command, and file list for every observed run in `docs/internal/maintenance/linux-review-sandbox.md`, state exactly which commit and files `route-check.txt` covers (and have `route-check.ts` print the settings checkout commit and `argv` on its next run), and record the PR CI run ID and result for `653581f8` or mark it pending.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: .vh-adlc/loop.yaml, plugins/vh-adlc/references/loop-settings.md (Claiming and isolation), docs/internal/maintenance/linux-review-sandbox/route-check.ts
EVIDENCE: `.vh-adlc/loop.yaml:5` states "The `-c` values keep a user's Codex configuration from widening it" and `plugins/vh-adlc/references/loop-settings.md:225-232` passes only `-c approval_policy=never`, `-c sandbox_workspace_write.network_access=false`, and `-c sandbox_workspace_write.writable_roots=[]`. `docs/internal/maintenance/linux-review-sandbox/route-check.ts:70-83` writes only flat top-level `approval_policy`, `approvals_reviewer`, and `[sandbox_workspace_write]` settings into `config.toml`; it never tests a user's default `profile` (`profile = "..."` with `[profiles.<name>]`) or Codex's `permissions` / `default_permissions` configuration (`[permissions.<name>]`). Neither `.vh-adlc/loop.yaml` nor `loop-settings.md` overrides a profile or permissions setting or lists them as a limit, so the claim is unproven for those configurations (`conventions/testing.md:58-61`).
PROPOSAL: Extend `route-check.ts` on Linux to test a `config.toml` that widens approvals, writable roots, and network access through both a default `[profiles.<name>]` and `default_permissions` / `[permissions.<name>]`, then add the CLI overrides that beat them or document any setting `-c` does not override as an explicit limit in `loop-settings.md` and `.vh-adlc/loop.yaml`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/loop/repository-settings.test.ts:14, docs/internal/maintenance/linux-review-sandbox/route-check.ts:88
EVIDENCE: `tests/vh-adlc/loop/repository-settings.test.ts:14` calls `loadLoopSettings(resolve(import.meta.dir, "../../.."))` without `{ overridePath: null }`, so `loadLoopSettings` (`plugins/vh-adlc/scripts/loop/settings.ts:242,259-260`) applies `$XDG_CONFIG_HOME/vh-adlc/loop.local.yaml` and replaces `argv[0]` (`sh`). Running `bun test tests/vh-adlc/loop/repository-settings.test.ts` with a temporary `XDG_CONFIG_HOME` containing `vh-adlc/loop.local.yaml` (`roles.spec_reviewer.executable: /nonexistent/codex`) failed 3 of 6 tests with `ENOENT: no such file or directory, posix_spawn '/nonexistent/codex'`. `docs/internal/maintenance/linux-review-sandbox/route-check.ts:88` omits `{ overridePath: null }` the same way.
PROPOSAL: Pass `{ overridePath: null }` to `loadLoopSettings` in `tests/vh-adlc/loop/repository-settings.test.ts:14` and `docs/internal/maintenance/linux-review-sandbox/route-check.ts:88` so host-local overrides do not break the test or alter the probe.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: .vh-adlc/loop.yaml:1-7
EVIDENCE: `docs/internal/maintenance/linux-review-sandbox.md:71-72` states that every Linux host needs plugin `0.60.1` or later before reviewing a commit with these settings, otherwise every command hangs and the review ends pending. Both `plugins/vh-adlc/references/loop-settings.md:221-223` and `docs/user-guides/configuring-a-repository.md:174-175` state that minimum version, but `.vh-adlc/loop.yaml:1-7` (the only file containing the complete `argv` combining the `uname` case, `-c` sandbox locks, and `developer_instructions`) does not mention plugin `0.60.1` or later.
PROPOSAL: Add the minimum plugin `0.60.1` requirement for Linux hosts to the header comment of `.vh-adlc/loop.yaml`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: docs/internal/maintenance/linux-review-sandbox.md:15-17, plugins/vh-adlc/references/loop-settings.md:326-330
EVIDENCE: `docs/internal/maintenance/linux-review-sandbox.md:15-17` says a Linux host allowing a PID namespace but refusing `/proc` "now counts as a host without a boundary, so its reviews stay pending, with the reason in the outcome." In `plugins/vh-adlc/scripts/loop/cli.ts:144-148,225-228` and `plugins/vh-adlc/scripts/loop/settings.ts:336-338`, when `fallback_to_host_without_boundary: true` is set in `loop.local.yaml`, `reviewBoundaryAvailable()` returning `false` causes `cli.ts route` and `cli.ts review` to return `route: "host"` with `fallback: "no-process-boundary"` (exit 0) instead of staying pending (observed with `cli.ts route` and a stub `unshare` refusing `--mount-proc`). `plugins/vh-adlc/references/loop-settings.md:327` also says "neither a Linux PID namespace nor a macOS `sandbox-exec` write boundary" without repeating "with its own `/proc`".
PROPOSAL: Note in `docs/internal/maintenance/linux-review-sandbox.md:16-17` that hosts with `fallback_to_host_without_boundary: true` fall back to `route: host` instead of staying pending, and update `plugins/vh-adlc/references/loop-settings.md:327` to say "neither a Linux PID namespace with its own `/proc` nor a macOS `sandbox-exec` write boundary".
```

- F-01: Evidence names the commit, command and files of each run, and `route-check.ts` prints its commit and arguments.
- F-02: tested, and fixed with arguments that leave configuration out. The commit's `.codex` directory was found in the
  same test.
- F-03, F-04 and F-05: applied as proposed.

This reviewer has not seen the fixes.

## State

Second review pending.
