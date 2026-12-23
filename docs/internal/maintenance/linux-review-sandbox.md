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

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`. Main at `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5` was merged in, and
later main at `96132de37d715e51ff88af76b9d39d61f1667c00`, so `git diff 96132de37d715e51ff88af76b9d39d61f1667c00 HEAD` shows this change alone.

Affected paths:

- `.vh-adlc/loop.yaml`: the route's shell script picks the sandbox from `uname`; anything but macOS gets Codex's
- `plugins/vh-adlc/scripts/triage/owned-process.ts`: the PID namespace gets its own `/proc`
- `plugins/vh-adlc/scripts/loop/review-route.ts`: the pending reason names that requirement
- `plugins/vh-adlc/references/loop-settings.md` and `docs/user-guides/configuring-a-repository.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.60.2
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
  reviewed commit, both kinds end `ready`, each check gives exactly the promised result, and no process stays behind. The
  script first shows that what must be refused works outside the sandbox.
- The two test files above pass, on macOS outside any sandbox and in Linux CI.
- PR CI passes.

## Evidence

The code commit below is `e48c234dc961ac77f5abd0c26060a2d6dcd93c87`, always a clean checkout. The reviewed
commit after it, `6809e4b632d162b1c3744e549f13036ee6ca6892`, changes only this record and the stored output. What came
later is described after R-3.

- Before the `/proc` fix, on the task base, on Fedora with Codex 0.167.2: `codex sandbox -- /usr/bin/true` in the route's namespace failed
  or hung in 5 of 5 runs, with `bwrap: open /proc/28/ns/ns failed`; with `--mount-proc` 5 of 5 passed. The new `/proc`
  test, added to the task base, failed for that reason (`Expected: "1"`, `Received: "1599044"`).
- Before the arguments that leave configuration out, at `653581f8d94fec2f446edf5371c0f9c48c0b5c6a` with an
  earlier `route-check.ts`: 9 of 12 cases on Codex 0.167.2 and 6 of 12 on 0.179.0 were not as promised. A permissions profile
  never won from the `-s` argument. The user's rules and MCP servers applied, on 0.167.2 the commit's `.codex` directory
  too, and an old-style default profile stopped Codex from starting.
- At the code commit, on Fedora: `bun docs/internal/maintenance/linux-review-sandbox/route-check.ts <codex>` exits 0 with
  Codex 0.167.2 and 0.179.0, 12 of 12 cases each. [The output](linux-review-sandbox/route-check.txt) names the commit
  and the full arguments. A local server stands in for the model, so no Codex allowance was used.
- At the code commit, the same script with one argument removed at a time, on both versions: without
  `--ignore-user-config` or without `--ignore-rules` it exits 1. Without any of the three `-c` values, or without all
  three, it still exits 0: they repeat Codex's defaults once the user's configuration is ignored, and stay to state
  what the route relies on. On both versions the cases without `--ignore-user-config` include the commit's `.codex` directory
  starting its MCP server, once the review's directory is trusted. An argument that marked the review's directory as untrusted changed nothing either, which
  the orchestrator found at `c9ede69539141b6ee46b56096383f1bf5de53355`; it is removed.
- An earlier version of that script gave the same result at `653581f8d94fec2f446edf5371c0f9c48c0b5c6a` when the workstream
  orchestrator repeated it from a fresh clone on 2026-12-23, and the version at
  `fc78db50fd87cf286611b73a302b8651048a989f` again, with the two arguments removed in turn. The
  final version was repeated the same way at `6809e4b632d162b1c3744e549f13036ee6ca6892`, on both Codex versions: exit 0; 9 and
  6 cases wrong without `--ignore-user-config`; 2 and 2 without `--ignore-rules`. Those were repeats, not an independent
  review of the script.
- At the code commit, on Fedora with Bun 1.4.3: `bun test tests/vh-adlc/loop/owned-process.test.ts
  tests/vh-adlc/triage/owned-process.test.ts tests/vh-adlc/loop/repository-settings.test.ts --timeout 60000`, ten times,
  each 33 pass, 8 skip, 0 fail. The skips are macOS cases. The test for a host that refuses the mount uses a stand-in
  `unshare`; no real container was tried.
- At the code commit, on macOS outside any sandbox with Bun 1.4.5: `bun test --timeout 60000` with, under `tests/vh-adlc`,
  `triage/owned-process`, `loop/owned-process`, `loop/review-route`, `loop/repository-settings`, `loop/settings`,
  `loop/cli`, `loop/plugin-version`, `loop/glossary`, `loop/model-free` and `check` (each `.test.ts`): 369 pass, 6 skip,
  0 fail. The skips are Linux cases. The same run at `61c9b334ee6ee7cf298ccbac21b8d736a1125444` gave the same counts.
- PR CI: the reviewed commit `6809e4b632d162b1c3744e549f13036ee6ca6892` never had a fully green run. In run 51253458140 the
  Linux suite gave 5372 pass, 38 skip and 0 fail, and every other job but `remote-gui` passed. That job failed twice, each
  time in another test with an open issue: in attempt 1 the cookie test of
  [#163](https://github.com/michielvha/vh-adlc/issues/163), and in attempt 2, a rerun of that job alone, the phone browser
  test, which lost a typed `é` as in [#188](https://github.com/michielvha/vh-adlc/issues/188) and
  [#243](https://github.com/michielvha/vh-adlc/issues/243). This change touches nothing under `plugins/remote-gui` or
  `tests/remote-gui`. The same job passed on the four earlier heads and on main at
  `96132de37d715e51ff88af76b9d39d61f1667c00`, and passing and failing runs used the same runner image and Chrome version.
  Earlier heads passed in full: run 51247654023 at `fc78db50fd87cf286611b73a302b8651048a989f` and run 51230343881 at
  `653581f8d94fec2f446edf5371c0f9c48c0b5c6a`. The run on the head that holds this text comes after it and decides.
- What a Linux implementation reviewer can run, measured in that sandbox on working files from before the first
  commit of this branch, `53af538332d3905dc62489452e4a7d6bf3658e30`, so no commit names them exactly: `go vet`, and
  `go test` with `GOCACHE` under `/tmp` except packages whose tests start a local server. Of 22 test files in `loop` and
  `triage/owned-process`, 16 passed whole; most failures in the others start a local server. CI covers those.
- Not run: a real Codex review on Linux.

## Known limits

- Every Linux host needs plugin 0.60.2 or later before it reviews a commit with these settings. With an older
  plugin the review ends pending, because every command hangs.
- Codex's sandbox does not limit what commands read, and does not cover Codex's own web search. Not checked: hooks, skills
  and `AGENTS.md` files in the user's Codex directory, configuration installed for the whole system, and signing in with
  a real model under these arguments. `loop-settings.md` says so. The first real review on Linux settles the last one.
- A Linux reviewer no longer gets a model provider or reasoning effort from the user's `config.toml`; macOS still does.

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

### R-2

Target: `fc78db50fd87cf286611b73a302b8651048a989f`, run by the workstream orchestrator and limited to R-1's findings and the
changes since.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 25 commands, on macOS. R-1 counts as resolved.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/linux-review-sandbox/route-check.ts:17,31,36,42-55,86-90,94-95,106-107
EVIDENCE: `route-check.ts` is listed under Required checks (`docs/internal/maintenance/linux-review-sandbox.md:48-50`), but its pass check and fixtures can pass without testing key promised limits (`conventions/testing.md:39-47`, `conventions/feature-documents.md:269-270`). First, `line 107` checks `outcome.status === "ready" && JSON.stringify(allowed) === JSON.stringify(PROMISED[kind]) && !ways.length && !left` and never checks `said("refused")`. In `probe` (`lines 43-55`), item 8 (`read elsewhere under home`, `line 51`) is the last entry of both `PROMISED.spec` and `PROMISED.implementation` (`lines 89-90`); the two `curl` network checks (`lines 52-53`) and `(setsid sleep ${leftover} ...)` (`line 54`) run after it, so if `probe` truncates or hits `yield_time_ms: 25_000` after item 8, `allowed` still matches `PROMISED[kind]`, `left` is `false`, and the case exits 0. Second, neither `curl` nor `setsid sleep` has a positive control: a missing `curl` exits 127 inside `attempt` (`line 42`) and prints `refused:` even with open network access, a missing or blocked `setsid` leaves `pgrep -f` returning `left = false`, and `line 106` treats any non-zero `pgrep` exit code (not only exit 1 for no match; `pgrep -f '[invalid-regex'` exited 3) as `false` while leaving any survivor alive across later cases with the same `leftover`. Third, `"allow rules and hooks"` (`line 86`) writes an empty `config.toml` alongside `rules/default.rules` and `hooks.json`, and `linux-review-sandbox.md:62-65` never observed `user-hook` or `project-hook` firing even before `--ignore-user-config` and `--ignore-rules` (`653581f8`); similarly, `"a trusted project"` (`line 87`) trusts `tmpdir()`, `/`, and `repo` rather than the temporary export or clone directory, and `linux-review-sandbox.md:62-65` records only 6 of 12 failures on Codex 0.179.0 at `653581f8` (with `.codex` applying only on 0.167.2), so the `.codex` control did not trigger on 0.179.0. Fourth, when a second argument `[settings checkout]` is given (`line 17`), `line 95` prints `git(checkout, "rev-parse", "HEAD")` and `git(checkout, "status", "--porcelain")` instead of the `settings` checkout's commit and cleanliness.
PROPOSAL: Assert the exact expected `said("refused")` list for each review kind, verify `curl` reaches the local server before the loop, confirm the detached `sleep` process started (using a per-case marker, failing on `pgrep` exits other than 1, and killing any survivor), separate and verify failing pre-fix controls for hooks (or document hooks as untested), and print the `settings` checkout's commit and cleanliness when `process.argv[3]` is supplied.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/references/loop-settings.md:225-239, docs/internal/maintenance/linux-review-sandbox.md:62-68,89,95-96
EVIDENCE: `plugins/vh-adlc/references/loop-settings.md:230` states `"Sign-in still works."` and `line 236` states `"These were checked with Codex 0.167.2 and 0.179.0."`, while `line 237` names only `"Configuration an administrator installs for the whole system"` as unchecked. Sign-in under `--ignore-user-config` was never tested: `route-check.ts:76-77` replaces `model_provider` with `"local"` pointing to an unauthenticated local HTTP server, and `docs/internal/maintenance/linux-review-sandbox.md:68,89` explicitly records `"A local server stands in for the model, so no Codex allowance was used"` and `"Not run: a real Codex review on Linux."` Nor does `loop-settings.md` note that `config.toml` authentication settings (such as `cli_auth_credentials_store`) are ignored with user config. In addition, `review-route.ts:481-482` strips other environment variables but passes `HOME`, `CODEX_HOME`, and `XDG_*` through, and files Codex reads outside `config.toml` and `rules/` (such as `hooks.json`, which was never observed firing pre-fix in `linux-review-sandbox.md:62-65`, skills under `$CODEX_HOME/skills`, `~/.agents/skills`, or the reviewed commit, and user `AGENTS.md` / `AGENTS.override.md`) were not verified blocked and are not listed as unchecked in `loop-settings.md:236-237` or `linux-review-sandbox.md:95-96`.
PROPOSAL: Run a real signed-in Codex review on Linux with `--ignore-user-config` and record it, or qualify/remove the `"Sign-in still works."` claim in `loop-settings.md:230`; and explicitly list hooks, skills, and user instruction files alongside system-wide configuration in `loop-settings.md:236-237` and `linux-review-sandbox.md:95-96` as not checked unless verified with failing pre-fix controls.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/user-guides/configuring-a-repository.md:169-177, plugins/vh-adlc/references/loop-settings.md:230,328-329, .vh-adlc/loop.yaml:1-8
EVIDENCE: `docs/user-guides/configuring-a-repository.md:169-177` is the adopter setup guide for routing Codex reviewers, and instructs `"On Linux the route limits no files and no network, so choose Codex's sandbox there"`, followed by plugin `0.60.1` and `/proc` requirements, without mentioning `--ignore-user-config` or `--ignore-rules` or warning that Linux reviewers lose `config.toml` settings (`model_provider`, `model_reasoning_effort`, `service_tier`, auth store, profiles) that macOS reviewers keep reading. In `plugins/vh-adlc/references/loop-settings.md:230`, the workaround reads `"A model provider or reasoning effort set there no longer applies either; pass it with -c."`, whereas `loop-settings.md:328-329` states that `loop.local.yaml` refuses arguments (`"One naming a model or arguments is refused. The model, the arguments and the role mapping always come from the committed file."`), so `-c` works in committed `.vh-adlc/loop.yaml` for repository-wide settings like `model_reasoning_effort`, not for a single user's personal `model_provider` in a shared repository. `.vh-adlc/loop.yaml:5-8` also omits that Linux reviewers no longer get `config.toml` settings such as `model_provider` or `model_reasoning_effort`.
PROPOSAL: Note in `docs/user-guides/configuring-a-repository.md:169-177` that a Linux Codex route also ignores user configuration and rules (dropping `config.toml` settings such as `model_provider` and `model_reasoning_effort`, unlike macOS), clarify in `loop-settings.md:230` that `-c` goes in committed `.vh-adlc/loop.yaml` (while per-user settings cannot go in `loop.local.yaml` arguments), and add a short note on dropped `config.toml` settings to `.vh-adlc/loop.yaml:5-8`.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: docs/internal/maintenance/linux-review-sandbox.md:59-61,86-88
EVIDENCE: Round one's F-03, F-04, and F-05 are resolved, and F-01 is resolved for the code commit (`f35d3df09c2d7730501763e76720681abfa8c538`), stored `route-check.txt`, Linux/macOS test commands and file lists, and PR CI status (`lines 56-57,62-85`). Two remaining Evidence bullets still omit a commit SHA: `lines 59-61` (`"Before the /proc fix"`) and `lines 86-88` (`"measured in that sandbox on an earlier commit of this branch"`), contrary to `references/maintenance-record.md:23-24` and `conventions/testing.md:82-83`.
PROPOSAL: Add the exact commit SHAs for the pre-fix `/proc` check (`lines 59-61`, e.g. task base `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`) and the Go/Bun sandbox measurement (`lines 86-88`), or state if the earlier branch commit is no longer in history.
```

- F-01: `route-check.ts` compares both lists exactly, shows first that the network checks work outside the sandbox, confirms
  that each case's detached process started, and fails when it can't look for it. The trusted project now names the
  review's own directory. The hook cases are gone, because no hook ran in them, and hooks are listed as not checked.
- F-02: the claim about signing in is replaced by what OpenAI's documentation says, and what was not checked is listed.
- F-03 and F-04: applied as proposed.

### R-3

Target: `6809e4b632d162b1c3744e549f13036ee6ca6892`, run by the workstream orchestrator and limited to R-2's findings, the
changes since and the merge of main.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 27 commands, on macOS. The reply is stored as returned, with home
paths shortened to `~`.

```text
NO FINDINGS

CHECKS RUN
- `/Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD refs/review/main` -> `6809e4b632d162b1c3744e549f13036ee6ca6892` and `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`; `git status --short` clean.
- `/Library/Developer/CommandLineTools/usr/bin/git merge-base cad897bf 1dbe3ee7` -> `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13` (matches recorded task base).
- Merge preservation check on `e48c234dc961ac77f5abd0c26060a2d6dcd93c87` (parents `cad897bf` and `1dbe3ee7`): compared every file in `2bf96ed8..1dbe3ee7` against `e48c234d` and every file in `2bf96ed8..cad897bf` against `e48c234d`. Only `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` differed from `1dbe3ee7` (`0.60.0` on `main`, `0.60.1` on the branch, resolved to `0.60.1` in both); no branch file differed between `cad897bf` and `e48c234d`.
- `/Library/Developer/CommandLineTools/usr/bin/git diff --name-status 1dbe3ee738cc81034e299a0b9e1214b2a8e405a5 6809e4b632d162b1c3744e549f13036ee6ca6892` -> 12 files, matching the record's `Affected paths`.
- `/Library/Developer/CommandLineTools/usr/bin/git diff --stat e48c234dc961ac77f5abd0c26060a2d6dcd93c87 6809e4b632d162b1c3744e549f13036ee6ca6892` -> only `docs/internal/maintenance/linux-review-sandbox.md` and `docs/internal/maintenance/linux-review-sandbox/route-check.txt`.
- `bun test tests/vh-adlc/loop/owned-process.test.ts tests/vh-adlc/loop/repository-settings.test.ts --timeout 60000` -> exited 0; 10 pass, 6 skip, 0 fail (26 expect calls). Skips are the 6 `owned-process.test.ts` fixtures requiring child marker visibility / Linux PID namespace in this macOS sandbox.
- `XDG_CONFIG_HOME=~/.local/share/vh-adlc/runs/tmp-linux-sandbox-6809e4b6/xdg-test bun test tests/vh-adlc/loop/repository-settings.test.ts --timeout 60000` (with a `loop.local.yaml` setting `roles.spec_reviewer.executable: /nonexistent/codex`, then removed) -> exited 0; 6 pass, 0 fail.
- `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/glossary.test.ts tests/vh-adlc/loop/model-free.test.ts --timeout 60000` -> exited 0; 33 pass, 0 fail.
- `PATH=/Library/Developer/CommandLineTools/usr/bin:$PATH bun test tests/vh-adlc/check.test.ts --timeout 60000` -> exited 0; 132 pass, 0 fail.
- `PATH=/Library/Developer/CommandLineTools/usr/bin:$PATH bun test tests/vh-adlc/bounded-spec-review.test.ts --timeout 60000` -> exited 0; 10 pass, 0 fail.
- `bun -e` transpilation check of `docs/internal/maintenance/linux-review-sandbox/route-check.ts`, `Bun.spawnSync` missing-binary behavior (throws `ENOENT`, failing closed), and exact string comparison of all four `==== ... review:` argv lines in `docs/internal/maintenance/linux-review-sandbox/route-check.txt` against `loadLoopSettings(".", { overridePath: null })` -> all 4 matched `true`.
- Shell check of `false & sleep 0.3; kill -0 $!` and missing-command backgrounding under `/bin/sh`, `/bin/bash`, `/bin/zsh` -> exited 0; none printed started.

Could not check:
- Linux runtime behavior (`unshare --mount-proc`, nested bubblewrap, `route-check.ts` with real Codex 0.167.2 / 0.179.0, and the 6 skipped `owned-process.test.ts` cleanup/namespace fixtures), because this host is macOS inside a sandbox.
- macOS `sandbox-exec` nested boundary tests (`tests/vh-adlc/triage/owned-process.test.ts`) and the full test suite, because this session runs inside an outer sandbox without network access.
- PR CI status for `6809e4b632d162b1c3744e549f13036ee6ca6892`, because there is no network access here.
```

After R-3, main at `96132de37d715e51ff88af76b9d39d61f1667c00` was merged in. It had taken plugin 0.60.1 with an update of the locked `vh-adlc`
binary, so this change takes 0.60.2. In the reviewed files only that number changed, a statement that 0.60.1 is not enough
was added to `loop-settings.md`, and one paragraph of the user guide was split in two because a "them" had lost its noun. The
orchestrator compares that difference with R-3's target and with main instead of asking for another round. The Fedora
runs were not repeated, because neither the reviewer's arguments, the route's code nor `route-check.ts` changed; the
locked binary only reads the settings file there.

## State

Review complete at R-3 with no findings, and at the orchestrator's comparison below it. The merge waits for the owner. The
first real Codex review on Linux follows from 26 December 2026.
