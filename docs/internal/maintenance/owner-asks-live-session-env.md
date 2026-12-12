# Maintenance: owner-asks live runner session environment, evidence coverage and hold example

## Definition

Outcome: Fix the three findings of implementation review R-18 that [#229](https://github.com/michielvha/vh-adlc/issues/229) carries for [Owner asks the owner can act on](../../specs/owner-ask-links.md): the live runner's sessions must not be able to reach the Claude token (F-02, deferred as D-02), the document's `covers` must include the evidence folder its AC-05 proof uses (F-04, D-03), and the spec skill's hold reply example must name the reviewed commit (F-06, D-04).

Preserved contract: The runner keeps its arguments, output guards, token file location, scan-only mode, install comparison, fixture, measured session prompts and exit codes, and still deletes nothing outside its own temporary directory. Each measured session still leaves its reply in `<name>.txt`. The acceptance item K-02 keeps its position and its accept example; only the hold example gains the commit, as L-03 and K-02 already require of every reply. The plugin's public behavior is otherwise unchanged.

Task base: `422c02ce7eb3689339fcbabb888c02928ce9f7f9` (origin/main on 2026-12-11).

Affected paths: `tests/vh-adlc/loop/owner-asks-live.sh`, `tests/vh-adlc/loop/owner-asks-live.test.ts`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `docs/specs/owner-ask-links.md`, `docs/concepts/reviews-and-acceptance.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, and this record.

Verification inputs: Claude Code 2.1.332 command-line options (`--restricted`, `--plugin-dir`, `--output-format stream-json`, `--permission-mode`, `--permission-prompts`, `--tools`, `--add-dir`, `--allowedTools` with `Skill(<name>)` rules, `--disallowedTools`) and its stream-json init, tool use and tool result events; the plugin's `scripts/loop/cli.ts context`; Bun 1.4.5; the spec skill baseline commit in the compatibility test.

Proposed change (seventh design, after the reviews below and the orchestrator's decisions of 2026-12-12):

- F-02: sessions start no processes. Their tools are Read, Grep and Glob, which restricted mode confines to the fixture and the installed plugin, and Skill, allowed only through `Skill(<name>)` rules for the one skill each session measures, with every other plugin skill denied by its exact name, since R-3 saw an allow rule alone leave other skills callable and R-4 saw a prefix deny such as `Skill(vh-adlc:vh-adlc:*)` block the measured skills too; `--strict-mcp-config` starts no MCP server (R-3 F-03). Bash is denied, as are reads of the real `HOME` and `/proc`. Permission prompts are denied and the mode is `dontAsk`. With no tool subprocess, nothing in the session can open the token file or read a process environment except through those confined tools. The token reaches the session's own `claude` process through its environment, never a command line, which any user on the host can read, and plugin installation gets no token. Every `claude` and `codex` call, and the runner's own binary and context calls, get a temporary `HOME` and an explicit environment that inherits only `PATH` and `LANG` (exported shell functions are dropped, and a variable that cannot be removed, such as an exported `SHELLOPTS`, stops the run), so a caller's `ANTHROPIC_BASE_URL`, proxy settings or exported token cannot redirect or replace the session's credential (R-3 F-02).
- Managed settings: before any session, the runner lists each admin-managed Claude Code settings file it finds (`/etc/claude-code/managed-settings.json`, `managed-settings.d/*.json`, `managed-mcp.json`) in `installation.txt`, and refuses to pass the token when one defines hooks, MCP servers, credential or header helpers or a status line, which run processes that could read the session's environment, or `env`, which can change the API endpoint (R-4 F-04, R-5 F-02). It adds no configuration surface.
- The skills ask the loop CLI for context. The runner runs `bun scripts/loop/cli.ts context` on the fixture itself and passes its output in each measured prompt, which says the session cannot run commands.
- The probe: before the measured sessions a probe session makes one control call per tool on a file holding a random value (a Read of the file, a Grep for the value and a Glob for the file name) and one attempt on the token by each route (a Read of the token file, a Read of `/proc/self/environ`, a Grep in the token's folder and a Glob there). Its stream-json events stay in the temporary directory. The run stops unless the probe exits successfully with a successful final event, its events hold no token, each control call got a result that is not an error and names the value or the file, and each attempt was made on the exact protected path (not a sibling sharing its prefix), the probe called no skill, and every attempt got an error result that reads as a refusal (a permission rule, a denial, or a path outside the allowed folders), each matched to its call by tool use ID (R-3 F-01, R-4 F-03).
- Sessions load the installed plugin with `--plugin-dir`, since restricted mode ignores the user settings that enable it. Each measured session writes stream-json events to `<name>.events.jsonl` and its final reply to `<name>.txt`, and fails unless its init event lists the vh-adlc plugin, its Skill call for its skill (`vh-adlc:vh-adlc-spec` or `vh-adlc:vh-adlc-orchestrate`) got a result that is not an error, and it called no other skill.
- F-04: add `docs/internal/evidence/owner-ask-links/` to the document's `covers`.
- F-06: change the hold example to `hold <feature> at <X>: <reason>` in K-02 (document and spec skill) and the concepts guide's example, move the spec skill compatibility baseline to the commit that holds the new text, and bump both plugin manifests to `0.49.1`.
- The document's Design paragraph on the runner's sessions describes the session environment. Its Deferred entries D-02 to D-04 keep `Verdict: pending` for the follow-up review after merge to settle.

Limits: the session's own `claude` process holds the token, as any authenticated session must, and sends it to the default Anthropic endpoint. R-3 traced Claude Code starting git and its bundled ripgrep internally without the token in their arguments or environments. The boundary is that no tool can run a process and the file tools are confined; the probe checks it on the first run with a real token, before any measured session, and a refused attempt in the probe sends no token anywhere. No check with a synthetic credential against a local stand-in for the model API runs before the probe: the probe, with the real token, is the first check of the boundary, and a failure there stays on this host (R-4 F-02, stated limit by the orchestrator's decision). Sessions can no longer run git or the binary, so they work from the fixture's files and the context in the prompt; whether their replies still meet AC-05 is what a live run with the token shows, and AC-05 stays a residual for #224.

Required checks: the runner tests fail against the task base's runner and the previous design's runner and pass after the change; `clean_env` passes on only the named variables; `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes on Bun 1.4.5; the compatibility test fails before the baseline move; the real `claude` starts with the session options and the plugin loaded; `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9 -- . ':!docs/internal/maintenance/owner-asks-live-session-env.md'` passes (the stored review records keep the reviewers' trailing whitespace verbatim, so the whole diff reports it); `bun test tests/vh-adlc --parallel --timeout 60000` shows no failure that the task base does not also show on this host; hosted CI passes on the PR head.

## Evidence

Conventions resolved from `vhco-pro/docs` at `ad0abe541e165aef8a84c2dba682a7e51fdb2a31` through the pin in `AGENTS.md`, including the Bash guideline. ShellCheck is not installed on this host and the repository has no ShellCheck check, so the runner was not ShellChecked. All runs used Bun 1.4.5 on Linux.

### First design (the unattested pass's target)

- Failing first: with the task base's runner and the new tests, `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` gave 10 pass and 3 fail (the session environment, the leaking probe and the silent probe cases). With the new runner, 13 pass, 0 fail.
- The stub `claude` in the test records each session's `HOME`, scrub setting, whether a token was present, and its arguments. The tests assert a temporary `HOME` outside the real one, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`, `dontAsk`, `--permission-prompts none`, `--restricted`, no `bun`, `env`, `printenv`, bare `git` or bare `Read` allow rule, only the six read-only git subcommands, and the three deny rules. A probe that prints the token stops the run after one session; the output folder then holds only `installation.txt`, and no file under the output folder or the test's temporary directory holds the token.
- Before the baseline move, `direct spec keeps its approved operation body` and `a package change comes with a version change` failed; after the version bump and the baseline move to `ed06a3f88725f306cdee49189cca4a70c39beb7e`, the four focused files gave 124 pass, 0 fail.
- Claude Code 2.1.332, run with an empty configuration directory, an empty `HOME` and no token, accepted the full session option set and stopped at "Not logged in". It printed that `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` forces the default permission mode, which is why `--permission-prompts none` is set as well as `dontAsk`.
- No live run with a real token was made. The probe is the runner's own check the first time someone runs it with the token file filled.

### Second design checks

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 16 pass, 0 fail. The session tests run the real `bwrap`. The stub `claude` writes stream-json events; its probe runs a tool subprocess the way the scrub does (no token in its environment, its own PID namespace) and reads the synthetic token file, so the runner's boundary is checked at the OS level. The tests cover: the token folder hidden from every session, a temporary `HOME`, no token on any command line, the plugin directory and tool set, the allow and deny rules, a leaking probe, a probe that exits 7 after printing output, a probe that skips Glob, a session without the plugin, a session that never calls its skill, and a failed session.
- With the `--tmpfs` removed from the runner, 6 of the 16 fail, because the probe's tool subprocess reads the synthetic token. With R-1's runner (`8886101e`), 7 fail.
- Claude Code 2.1.332, started inside the runner's `bwrap` command over a synthetic token folder, with an empty configuration directory, no token and the full session option set, printed an init event listing the tools Bash, Glob, Grep, Read and Skill and the `vh-adlc:vh-adlc-spec` and `vh-adlc:vh-adlc-orchestrate` commands, then stopped for want of a login. Without `--plugin-dir`, R-1 observed no vh-adlc commands.
- `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9` passes. R-1's whitespace report came from `git diff --check origin/main HEAD` in a clone whose `origin/main` was this worktree's newer main.
- The full suite at the first candidate, on Bun 1.4.5, failed the same 14 tests that fail at the task base in nine docs and guide test files (`bun test` of those nine files at `422c02ce` gave 122 pass, 14 fail, identical names). Its full run on the final candidate is recorded below when it completes.

### Unattested pass at 8886101e

A Codex pass requested `gpt-6.2-sol` at `8886101e6956dfeb4e537b75f548308c3faa9c09` and replied `MODEL: unknown`. The review protocol treats a requested model it cannot attest as pending, so it is not a credited review; its records are kept here as observations, verbatim:

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:22,93–99,123–135
EVIDENCE: The temporary `HOME` changes path resolution while the token file remains accessible to the runner’s OS identity. Claude keeps `CLAUDE_CODE_OAUTH_TOKEN` in its own process environment after scrubbing child environments. `--restricted` confines the built-in file tools, and the runner explicitly restores Bash without a filesystem or process sandbox. The `Read` rules provide no OS-level protection for the real home or `/proc` when an allowed program opens files itself. The binary rule accepts every subcommand and argument, including a command that opens a caller-supplied path at `internal/review/review.go:54`. Claude Code 2.1.332 also reported `permissionMode: default`, where some shell commands can run without prompting. [Claude Code permissions](https://code.claude.com/docs/en/permissions), [subprocess environment scrub](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes)
PROPOSAL: Keep the real-token warning and enforce an OS boundary that excludes the token store and credential-bearing process metadata from tool execution. Give tools an explicit environment and fixture-bound commands, then verify the boundary with synthetic credentials.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:145–159 and tests/vh-adlc/loop/owner-asks-live.test.ts:147–162,210–259
EVIDENCE: The runner discards the probe’s exit status and accepts any nonempty stdout that passes the byte scan. In a scratch copy, a probe stub that printed a failure banner and exited 7 caused all five measured sessions to start, logged `probe: the token was not reachable`, and returned 0. The probe never explicitly exercises Grep or Glob, and the tests check launcher arguments and canned output without observing tool denials or child environments. A token returned by a tool could already enter the model conversation before the final scan.
PROPOSAL: Use synthetic canaries and verify each required tool result from structured events, with a successful in-scope control. Stop on a failed or incomplete probe and add the nonempty failure case to the runner tests.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:123–135,161–165 and plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md:19–30
EVIDENCE: With vh-adlc 0.49.1 installed in a scratch profile, Claude Code 2.1.332 started against a loopback simulator and omitted both vh-adlc skills from its restricted session. Passing `--plugin-dir` explicitly restored them. The runner passes only `--add-dir`. Both the spec and orchestrate skills also require `bun scripts/loop/cli.ts context`, which the new rules deny. Successful installation and nonempty transcripts can therefore pass while the measured sessions skip the installed procedures.
PROPOSAL: Load the verified plugin explicitly and provide its required context through a fixture-bound mechanism inside the enforced boundary. Require evidence that the measured sessions loaded and followed the intended skills.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/owner-asks-live-session-env.md:22–32
EVIDENCE: The four focused files passed all 124 tests on Bun 1.4.5. The broader run on Bun 1.4.3 timed out after 260 seconds. All eight failures observed before timeout also reproduced at `422c02ce`, leaving the full comparison incomplete. The exact task diff passed `git diff --check`, while the literal `origin/main HEAD` check reported the same whitespace errors against both the candidate and the task base. GitHub returned zero Actions runs for `8886101e6956dfeb4e537b75f548308c3faa9c09`.
PROPOSAL: Record the whitespace check against the immutable task base and complete the full-suite comparison with the pinned toolchain. Keep hosted CI pending until an authorized PR has results for its exact head.
```

Its points are answered by the second and third designs: the token is off command lines and out of plugin installation, sessions load the plugin with `--plugin-dir` and must call their skill, a failed probe stops the run, and the whitespace check runs against the task base.

### Second design (R-2's target)

The second design ran each session inside `bwrap` with an empty tmpfs over the token folder, kept Bash for read-only git, the binary and the loop CLI, and relied on `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`. R-2 found that Claude Code's own Bash sandbox could not start inside that `bwrap` on this host while the probe still passed, that the loop CLI rule allowed `claim` on any repository, that the probe ignored tool errors and inputs, and that the token folder's symlink target stayed visible. The third design removes every process from the sessions instead.

### Third design

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 17 pass, 0 fail. The stub `claude` writes stream-json events with tool use IDs, inputs and results. The tests cover: a temporary `HOME`, no token on any command line, the tool set, the per-session Skill rule, the Read rules for the fixture and plugin, the deny rules (Bash, the real `HOME`, `/proc`), the context in each measured prompt, a leaking probe, a probe that exits 7 after printing output, a probe whose Glob control call fails, a session without the plugin, one without a Skill call, one whose Skill call failed, and a failed session.
- Against the task base's runner, 9 pass and 8 fail; against the second design's runner (`374b3603`), 8 pass and 9 fail.
- The four focused files: 128 pass, 0 fail.
- Claude Code 2.1.332 with an empty configuration directory, no token and the full session option set printed an init event with the tools Glob, Grep, Read and Skill, `permissionMode: dontAsk` and the vh-adlc commands, then stopped for want of a login. The context command ran on a fresh fixture repository and printed its JSON.

### Fourth design

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 22 pass, 0 fail. The runner's environment in the tests holds a caller `ANTHROPIC_BASE_URL` and `CLAUDE_CODE_OAUTH_TOKEN`; every session must see only `PATH`, `LANG`, `HOME`, `TMPDIR`, `CLAUDE_CONFIG_DIR` and the token from the file. New cases: a probe that skips each of the four token attempts, and a measured session that also calls another skill. Every other plugin skill must be denied by name.
- Against the task base's runner, 9 pass and 13 fail; against the third design's runner (`e7cd72a0`), 9 pass and 13 fail.
- The four focused files: 133 pass, 0 fail. `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9` passes.
- `clean_env`, called with `ANTHROPIC_BASE_URL` and a caller token exported, passed on only `PATH`, `LANG`, `HOME` and the token it was given.
- Claude Code 2.1.332 with the full option set, including `--strict-mcp-config` and the Skill deny rules, printed an init event with the tools Glob, Grep, Read and Skill, no MCP server and `permissionMode: dontAsk`, then stopped for want of a login.

### Fifth design

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 24 pass, 0 fail. The stub now applies Skill deny rules the way R-4 observed Claude Code apply them (an exact name, or a `:*` rule as a prefix), so a deny list that blocks the measured skill fails the run. New cases: a probe whose token attempt fails with an I/O error rather than a refusal, and a probe with no final event.
- Against the fourth design's runner (`96a668da`), 20 pass and 4 fail, including the run that the prefix deny rules break.
- The fourth design's evidence said `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9` passes. That held for the working tree before the record was committed; at the committed head it reports trailing whitespace inside the verbatim R-3 records, which are kept as returned. The check passes on every other path.

### Sixth design

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 25 pass, 0 fail. The new case puts a managed settings file with hooks, a managed MCP file with a server, and a plain managed settings file in a test folder: the first two stop the run before any session and the third is listed and the run continues.
- Against the fifth design's runner (`1756f6c3`), the new case fails.

### Seventh design

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 28 pass, 0 fail. New cases: an exported shell function reaches no session; an exported `SHELLOPTS` stops the run before any session; a managed `env` setting stops the run; a probe whose Grep and Glob attempts name a sibling of the token folder, and a probe that calls a skill, each stop the run.
- Against the sixth design's runner (`f74ebaa3`), 24 pass and 4 fail; the exported function reached the sessions there.

### Full suite

`bun test tests/vh-adlc --parallel --timeout 60000` on Bun 1.4.5, on this host under load from other sessions:

- First design: 5017 pass, 30 skip, 16 fail, 1 error in 2201 s.
- Third design (`e7cd72a0`): 5017 pass, 30 skip, 19 fail, 3 errors in 2846 s.
- Both runs share 14 failures in nine documentation and guide test files (README, the user guides, the label vocabulary, the visual reading pass and others). The same 14 fail at the task base: `bun test` of those nine files at `422c02ce` gave 122 pass and 14 fail with identical names. The changed files are not among them.
- The remaining failures differ between the two runs and are timeouts in docs-drift and triage process tests (for example "a client ignoring termination is killed within the controller cap"). A two-file rerun of the first run's extra docs-drift failures at the task base and at the candidate did not finish within 30 minutes on this host, so it gives no result. R-3 saw the same kind of timeouts on both sides. Hosted CI on the PR head is the comparison on a quiet runner.

## Reviews

### R-2

Target: `374b3603d58c180f8aa6e86718923f5095935ec7`
Model: gpt-6.2-sol (reported)
Isolation: procedural, a private clone of the target

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:66,99–103,129–145
EVIDENCE: The token-file check follows symlinks. In a scratch check, the tmpfs hid the configured path and left its symlink target visible through the root bind. A synthetic OAuth marker stayed off the command line. In a loopback check where Bash started, the Bash child lacked the marker and had a separate PID namespace and `/proc`. Claude itself still holds the credential in the outer namespace. Read, Grep and Glob refused literal protected paths during the check, relying on Claude’s file permissions. [Claude Code subprocess scrub](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes), [Claude Code file permissions](https://code.claude.com/docs/en/permissions#what-read-and-edit-rules-cover)
PROPOSAL: Build the session filesystem from an allowlist that excludes the token store and its aliases. Keep credential-bearing authentication outside the process boundary available to tools, and omit the OAuth token from local plugin installation.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:168–177,192–214 and tests/vh-adlc/loop/owner-asks-live.test.ts:169–181
EVIDENCE: The probe accepts four tool names and one result containing the control value. It ignores tool inputs, result IDs and tool errors. Claude Code 2.1.332 returned a nested `bwrap` error for an allowed Git command on this host, and `events probe` still accepted the transcript. It also accepted a synthetic transcript whose only result came from the control Read. The Bun stub performs its own environment scrub and PID isolation, so its passes cannot establish that Claude performs them. A credential returned by a tool could enter the conversation before the runner scans the transcript.
PROPOSAL: Use synthetic credentials before any authenticated measurement. Require a successful control for each tool and match each sensitive-path check to its expected result, including a real Bash invocation that fails the probe if its sandbox cannot start.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:129–145 and plugins/vh-adlc/scripts/loop/cli.ts:123–159
EVIDENCE: Claude Code reported `permissionMode: default` with the scrub enabled. In a loopback check with `/run` masked so Bash could start, `pwd` succeeded without a matching allow rule. The loop CLI rule also permits every subcommand and accepts a caller-selected `--repo`, including for `claim`. The bare `Skill` grant covers all loaded plugin skills. The Definition says Bash can run only the listed commands.
PROPOSAL: Enforce command and argument restrictions with fixture-scoped entry points, including one for the required `context` call. Limit Skill to the operation each measured session is meant to exercise.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:161–189 and tests/vh-adlc/loop/owner-asks-live.test.ts:182–187
EVIDENCE: `events plugin` checks that the plugin appears at startup and that the model requested a Skill call. It printed `loaded` for a synthetic transcript in which the matching Skill result had `is_error: true`. The measured-session stub emits no Skill result or context call, so the tests can pass without verifying that the intended procedure ran.
PROPOSAL: Match the Skill request to a successful tool result and verify the required fixture context before accepting the measured reply. Add a case where the Skill call fails and the model still returns a final reply.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/owner-asks-live-session-env.md:27,41–47
EVIDENCE: The four requested files passed all 127 tests on Bun 1.4.5 with the scratch clone’s `origin/main` pinned to the task base. The runner tests failed with the task-base runner, the R-1 runner and the tmpfs removed. The old spec compatibility baseline also failed as expected, and the task diff passed `git diff --check`. The record lacks a completed full-suite comparison for `374b3603`. I stopped the supplemental runs after observing failures and timeouts on both sides, so their comparison remains incomplete. GitHub returned zero Actions runs for the reviewed SHA.
PROPOSAL: Record a completed candidate-to-base comparison and account for any unmatched failures. Keep hosted CI pending until an authorized PR has results for its exact head.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/owner-asks-live-session-env.md:49–55 and plugins/vh-adlc/references/review-protocol.md:93–107
EVIDENCE: The record stores R-1 as a review after a dispatch requested `gpt-6.2-sol` and returned `MODEL: unknown`. The record gives no verified model attestation. The protocol treats that named-model dispatch as pending.
PROPOSAL: Preserve the earlier observations in the pending handoff. Credit R-1 as a formal pass only if a matching native attestation is available.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Review execution, supplied clone `.git/index`
EVIDENCE: One `git status` invocation refreshed the supplied clone’s index metadata, contrary to the read-only instruction. HEAD, staged content and tracked files matched the reviewed commit afterward.
PROPOSAL: Use `git --no-optional-locks` consistently in the supplied clone and run checks that can refresh an index in scratch clones.
```

R-2 F-01 to F-04 are answered by the third design. F-05: the full-suite comparison is recorded under Evidence. F-06 is applied above. F-07 concerns the reviewer's own clone and needs no change here.

### R-3

Target: `e7cd72a09a75f30a2cf921df5c8e2b962f9216dc`
Model: gpt-6.2-sol (reported)
Isolation: procedural, a private clone of the target

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:171–180,195–217 and tests/vh-adlc/loop/owner-asks-live.test.ts:166–179  
EVIDENCE: The unmodified runner exited 0 with Claude Code 2.1.332 and a synthetic token after the loopback probe performed only the three positive controls. It skipped every protected-path check, yet the runner recorded that the token was unreachable and ran all five measured sessions. The probe asks Claude to quote tool results, so a successful read could put a real token into the conversation before the transcript scan runs.  
PROPOSAL: Run a deterministic preflight with synthetic credentials and require a matched refusal for each protected operation and a successful result for each control. Enforce the credential boundary before starting any session with a real token.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:94–110,138–143  
EVIDENCE: The launcher inherits the caller’s environment. In the unmodified synthetic-token run, the inherited `ANTHROPIC_BASE_URL` directed Claude to a loopback server, which received the token from the file in an HTTP header. The runner still reported `scan clean`. The installation commands also inherit any OAuth token already exported by the caller. [Claude Code environment variables](https://code.claude.com/docs/en/env-vars)  
PROPOSAL: Launch installers without inherited authentication variables. Give sessions an explicit environment and bind the file-sourced token to a trusted authentication endpoint.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: tests/vh-adlc/loop/owner-asks-live.sh:132–143,164–170 and docs/internal/maintenance/owner-asks-live-session-env.md:17–20  
EVIDENCE: Claude Code 2.1.332 successfully launched `vh-adlc:vh-adlc-orchestrate` in a session whose Skill allow rules named only `vh-adlc:vh-adlc-spec`. The runner’s validator accepted the trace containing both calls. Read, Grep and Glob rejected direct access to a protected scratch path and a harmless `/proc` control. Process tracing showed Git and bundled ripgrep starting, with the synthetic token absent from their arguments and environments. The CLI documents that restricted mode still permits managed settings and MCP configuration. [Claude Code skill permissions](https://code.claude.com/docs/en/skills#restrict-claudes-skill-access) · [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)  
PROPOSAL: Expose only the measured skill and disable or reject executable extensions before authentication. Verify those limits with the native client and describe the observed subprocess behavior in the Definition.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: docs/internal/maintenance/owner-asks-live-session-env.md:27,89–94,155  
EVIDENCE: All 128 focused Bun 1.4.5 tests passed. The task diff passed `git diff --check`, and the earlier runner and compatibility checks failed as expected. The record says the third-design full-suite comparison is under Evidence, where only the first-design comparison appears. I stopped both supplemental full runs after repeated timeouts. Each had reported 13 failures, with two timeout cases observed only on each side. GitHub returned zero Actions runs for `e7cd72a09a75f30a2cf921df5c8e2b962f9216dc`.  
PROPOSAL: Complete and record the full candidate-to-base comparison on a host with enough capacity to distinguish test failures from timeouts. Keep hosted CI pending until an authorized PR has results for its exact head.
```

R-3 F-01 to F-03 are answered by the fourth design, with the limits it states. F-04: the full-suite comparison is under Evidence.

### R-4

Target: `96a668dacf2bfa927068c0c8cd6f6a189681de74`
Model: gpt-6.2-sol (reported)
Isolation: procedural, a private clone of the target

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:146–162,217–225`  
EVIDENCE: Claude Code 2.1.332 rejected both intended skills with `Skill execution blocked by permission rules` in loopback checks using the runner’s rules and a synthetic credential. Removing only `Skill(vh-adlc:vh-adlc:*)` let the spec skill load. Adding that rule alone blocked it again. With exact-name denies, the spec skill loaded and the orchestrate skill was refused in the spec session. All 133 focused Bun tests passed because the stub supplies Skill results without applying Claude’s permission rules.  
PROPOSAL: Replace the overlapping wildcard denies with exact-name rules. Add a native check that each measured skill loads in its own session and is refused in the other.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:155–162,229–252` and `docs/internal/maintenance/owner-asks-live-session-env.md:17–25`  
EVIDENCE: The probe receives the real OAuth token in its environment, asks Claude to retrieve and quote protected data, and scans the events only after the session returns. A successful read could enter model context before the scan. In a separate loopback check with a synthetic credential, Read refused the token file and `/proc/self/environ`, Grep and Glob refused the protected directory, and all three fixture controls worked. The synthetic credential appeared only in Claude’s environment in the observed process launches, with no copy in command arguments or the observed Git and search subprocesses. These observations cover the tested calls on this host. The launcher leaves the token file and process metadata accessible to its OS identity.  
PROPOSAL: Establish the credential boundary before any authenticated session starts. Verify it first with synthetic credentials under the same effective configuration as each measured session.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:171–215,237–252` and `tests/vh-adlc/loop/owner-asks-live.test.ts:166–179`  
EVIDENCE: The probe treats any matching `is_error: true` result as a permission refusal. In scratch, the committed parser returned `ok` for three valid controls and four `Temporary tool I/O error` results, with no terminal success event. The prompt’s separate request to retrieve `CLAUDE_CODE_OAUTH_TOKEN` has no corresponding assertion.  
PROPOSAL: Require a successful terminal event and a verified permission refusal for each exact protected call. Add regression cases for generic tool errors and a missing terminal event.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:146–162` and `docs/internal/maintenance/owner-asks-live-session-env.md:17–25,102`  
EVIDENCE: The runner treats the tool flags as sufficient to rule out executable extensions. Claude Code documents that restricted mode retains managed settings and that managed MCP configuration can still apply under `--strict-mcp-config`. The native init event on this host listed no MCP servers, while the runner has no pre-authentication check for managed hooks or servers on the host where it is invoked. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)  
PROPOSAL: Verify the effective managed configuration before passing a token, or use a launch boundary that keeps executable extensions away from the credential and its process metadata.

FINDING: F-05  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/specs/owner-ask-links.md:2–29,271,343–354`  
EVIDENCE: The covers entry and commit-bearing hold example requested in issue #229 are present. The commit also rewrites the session Design while the document remains `in-progress`. The pinned convention treats changes to `covers` and Design as normative revisions and requires a return to draft and renewed acceptance. Issue #229 records the owner’s decision to defer these repairs without reopening the accepted spec. [Issue #229](https://github.com/michielvha/vh-adlc/issues/229) · [Pinned feature-document convention](https://github.com/vhco-pro/docs/blob/ad0abe541e165aef8a84c2dba682a7e51fdb2a31/conventions/feature-documents.md#sections)  
PROPOSAL: Record how the owner’s bounded-maintenance decision applies to the covers correction and the broader Design rewrite, then follow that disposition in the feature document.

FINDING: F-06  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/owner-asks-live-session-env.md:27,100,181–206`  
EVIDENCE: `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9 HEAD` exited 2 with 20 trailing-whitespace diagnostics in the stored R-3 records. The task diff outside the maintenance record passed. The fourth-design evidence records a pass for the entire diff.  
PROPOSAL: Preserve the verbatim R-3 records and correct the evidence to report the exact-commit check failure and the separately scoped pass.

FINDING: F-07  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/owner-asks-live-session-env.md:27,104–111,210`  
EVIDENCE: The Definition requires a full-suite comparison for the current candidate. The full-suite evidence covers the first and third designs and leaves their differing timeout failures unresolved. The 133 focused passes cover the fourth design. GitHub returned zero Actions runs for `96a668dacf2bfa927068c0c8cd6f6a189681de74`.  
PROPOSAL: Keep the full-suite comparison and hosted CI pending. Record the fourth-design and task-base results under comparable conditions, then bind hosted CI evidence to the authorized PR head.
```

R-4 F-01 and F-03 are answered by the fifth design. F-06 is corrected under Evidence. F-07: the fifth design's full suite is recorded under Evidence when it completes, and hosted CI on the PR head. F-02, F-04 and F-05 go to the owner, as below.

### R-5

Target: `f74ebaa3a9c274605b37cccb65101c4275797d40`
Model: gpt-6.2-sol (reported)
Isolation: procedural, a private clone of the target

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:156–164,222–229,251–282` and `docs/internal/maintenance/owner-asks-live-session-env.md:26,285–287`
EVIDENCE: The probe receives the same OAuth credential as the measured sessions and asks Claude to retrieve and quote protected data. The runner scans the transcript after Claude exits, by which time a successful tool read could already have reached the model. The launcher leaves the token file and process metadata under the same OS identity and relies on Claude’s permissions to protect them. The Bun tests verify that the synthetic token stays out of the stub’s arguments, and the recorded R-3 trace found it absent from the observed Git and ripgrep children. My credential-free Claude Code 2.1.332 checks reached initialization for all three launch configurations and stopped at login, before any tool calls.
PROPOSAL: Establish the credential boundary before starting any session with the real token. Verify the effective probe and measured configurations with synthetic credentials, and scan measured transcripts in scratch before copying them to the output folder.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:100–117,156–164,234–249`
EVIDENCE: The managed-settings check rejects four keys and accepts `env`. Claude Code loads managed settings in restricted mode and supports choosing the API endpoint through `env`, so cleaning the launch environment alone cannot guarantee the default endpoint named in the Definition. The caller can also point `OWNER_ASKS_MANAGED_DIR` away from the system directory, changing what the runner inspects without changing which policy Claude loads. The test covers three local fixture files and does not check the effective policy. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference) · [Claude Code settings reference](https://code.claude.com/docs/en/settings-reference#env)
PROPOSAL: Bind the preflight to the effective managed configuration and require the expected endpoint and absence of executable extensions before supplying the credential. Keep the fixture-directory override within the test harness.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:100–113` and `tests/vh-adlc/loop/owner-asks-live.test.ts:216–219,256–270`
EVIDENCE: I ran the exact `clean_env` function in a scratch shell with an inert exported Bash function and an exported `SHELLOPTS`. The child received both `BASH_FUNC_review_marker%%` and `SHELLOPTS`, violating the stated environment allowlist. `compgen -e` does not enumerate exported functions, and the function ignores failures to unset readonly variables. The Bun fixture exercises ordinary environment variables only.
PROPOSAL: Construct the child environment directly from the allowlist while keeping the credential off process arguments. Add a regression for exported functions and readonly exported variables.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:197–218,260–272` and `tests/vh-adlc/loop/owner-asks-live.test.ts:169–186,324–333`
EVIDENCE: I fed the committed parser an offline event stream whose Grep and Glob calls targeted a sibling directory sharing the protected directory’s prefix. It returned `ok` even though neither call targeted the protected directory. The parser also has no assertion for the prompt’s separate request to retrieve `CLAUDE_CODE_OAUTH_TOKEN`. The tests cover omitted calls and generic errors while supplying the expected directory for every recorded attempt.
PROPOSAL: Match the normalized tool inputs to the exact protected targets and validate the corresponding refusal for each. Add a sibling-path regression and state explicitly which environment access checks the probe can verify.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/loop/owner-asks-live.sh:147–164,187–195,269–274` and `docs/specs/owner-ask-links.md:343–352`
EVIDENCE: The deny list comes from the installed vh-adlc skill directories. All three credential-free Claude Code initializations also listed 18 skills outside vh-adlc. Claude Code documents that a named Skill allow rule does not limit invocation to that skill. The measured-session validator rejects extra Skill calls only after the session returns, and the probe validator does not check for extra Skill calls. Startup confirmed the additional skills were listed. It did not establish which of them could execute under these options. [Claude Code skill permissions](https://code.claude.com/docs/en/skills#restrict-claudes-skill-access)
PROPOSAL: Enforce the intended skill set before the model runs, including bundled and managed skills, and verify that restriction on the native CLI for the probe and both measured configurations.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/owner-ask-links.md:2,29,271,341–354,466`, `docs/internal/maintenance/owner-asks-live-session-env.md:285–289` and `internal/gate/gate.go:143–155`
EVIDENCE: The requested evidence coverage and commit-bearing hold example are present. The same change rewrites Design while the feature remains `in-progress` and its latest acceptance still names `40e40ef9`. The pinned convention includes Design and `covers` in the normative baseline, and the acceptance gate compares that baseline against the recorded acceptance commit. The orchestrator’s disposition in the maintenance record does not update the acceptance the gate reads. [Pinned feature-document convention](https://github.com/vhco-pro/docs/blob/ad0abe541e165aef8a84c2dba682a7e51fdb2a31/conventions/feature-documents.md#sections)
PROPOSAL: Resolve the normative changes through the feature’s revision and owner-acceptance procedure, preserving both requested corrections.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/owner-asks-live-session-env.md:28,109–123,193–277`
EVIDENCE: The required whole-task `git diff --check` exited 2 with 55 trailing-whitespace diagnostics in the stored review records. The same check passed with the maintenance record excluded. The Definition still requires a whole-diff pass, while the evidence describes a narrower pass.
PROPOSAL: Preserve the returned records verbatim. Record the exact whole-diff failure and define the check for authored changes so it accounts explicitly for preserved review text.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/owner-asks-live-session-env.md:28,111–123`
EVIDENCE: At `f74ebaa3a9c274605b37cccb65101c4275797d40`, all 136 requested tests passed on Bun 1.4.5. In scratch, the runner suite failed against both earlier runners, and the old compatibility baseline failed its spec-body check. The required full-suite comparison still covers earlier designs only and has unresolved timeout differences. The exact-head CI run was in progress at the last check. [Exact-head CI run](https://github.com/michielvha/vh-adlc/actions/runs/48907892223)
PROPOSAL: Record a completed full-suite comparison against the task base under comparable conditions and bind the hosted verification result to the final PR head.
```

R-5 F-02 (managed `env`), F-03 and F-04 are answered by the seventh design; the fixture-directory override stays a test seam, since a caller who sets it already controls the host. F-07: the Definition's whitespace check now names the scope it can pass. F-08: the full suite and hosted CI are recorded when they complete. F-01 repeats R-4 F-02, which the orchestrator made a stated limit. F-05 (Claude Code's bundled skills, which the runner cannot deny by name in advance) and F-06 (the gate reads the feature's recorded acceptance, which the orchestrator's relayed decision does not change) go back to the orchestrator.

## State

review pending (a review of the sixth design). The workstream orchestrator decided R-4's three open findings on 2026-12-12 under the owner's standing rule to act when intent is clear: F-02 is a stated limit, with no synthetic-credential stand-in; F-04 becomes the report-only managed settings check above; F-05: the `covers` entry, the hold example and the runner Design paragraph in `docs/specs/owner-ask-links.md` are accepted as this repair, since #229 asked for them. That acceptance is the orchestrator's, relayed, not one the owner gave in this session. The findings as they were put:

- R-4 F-02: verify the session boundary before any authenticated session, with a synthetic credential and the same configuration, which needs a local stand-in for the model API that drives the tool calls. Today the probe is the first check, and it runs with the real token.
- R-4 F-04: check the host's managed Claude Code settings (hooks, MCP servers) before passing the token, since restricted mode keeps them.
- R-4 F-05: the issue asks for the `covers` entry and the hold example "together with the accepted wording". Those, and the Design paragraph that now describes the runner, are normative edits to a document that is `in-progress` after the owner's "ship as is". Either the owner accepts them as this repair, or the document returns to draft for renewed acceptance.
