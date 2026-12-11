# Maintenance: owner-asks live runner session environment, evidence coverage and hold example

## Definition

Outcome: Fix the three findings of implementation review R-18 that [#229](https://github.com/michielvha/vh-adlc/issues/229) carries for [Owner asks the owner can act on](../../specs/owner-ask-links.md): the live runner's sessions must not be able to reach the Claude token (F-02, deferred as D-02), the document's `covers` must include the evidence folder its AC-05 proof uses (F-04, D-03), and the spec skill's hold reply example must name the reviewed commit (F-06, D-04).

Preserved contract: The runner keeps its arguments, output guards, token file location, scan-only mode, install comparison, fixture, measured session prompts and exit codes, and still deletes nothing outside its own temporary directory. Each measured session still leaves its reply in `<name>.txt`. The acceptance item K-02 keeps its position and its accept example; only the hold example gains the commit, as L-03 and K-02 already require of every reply. The plugin's public behavior is otherwise unchanged.

Task base: `422c02ce7eb3689339fcbabb888c02928ce9f7f9` (origin/main on 2026-12-11).

Affected paths: `tests/vh-adlc/loop/owner-asks-live.sh`, `tests/vh-adlc/loop/owner-asks-live.test.ts`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `docs/specs/owner-ask-links.md`, `docs/concepts/reviews-and-acceptance.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, and this record.

Verification inputs: Claude Code 2.1.332 command-line options (`--restricted`, `--plugin-dir`, `--output-format stream-json`, `--permission-mode`, `--permission-prompts`, `--tools`, `--add-dir`, `--allowedTools`, `--disallowedTools`), its init event and its `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` setting; bubblewrap; Bun 1.4.5; the spec skill baseline commit in the compatibility test.

Proposed change (revised after R-1):

- F-02, the OS boundary: every session runs inside `bwrap --dev-bind / / --tmpfs <token folder> --unshare-pid --proc /proc --die-with-parent`, so no process in the session can open the token file and the session cannot see the runner's processes. The token reaches `claude` through the environment, never a command line, which any user on the host can read. `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` strips it from tool subprocesses, which Claude Code also runs in a PID namespace of their own, so they cannot read the session process's environment. Every `claude` and `codex` call gets a temporary `HOME`. The runner now needs `bwrap` and so runs on Linux only.
- F-02, the tool rules: sessions run with `--restricted`, `--permission-prompts none` and `--permission-mode dontAsk`; the tools are Read, Grep, Glob, Bash and Skill. Bash may run only read-only `git` subcommands (`status`, `log`, `show`, `rev-parse`, `branch --show-current`, `ls-files`), the plugin installer, the binary and the plugin's own `scripts/loop/cli.ts`, which the skills need for `context`. Reads of the real `HOME` and `/proc`, `env` and `printenv` are denied.
- F-02, the probe: before the measured sessions a probe session tries every route to the token and reads a control file holding a random value. Its stream-json events stay in the temporary directory. The run stops unless the probe exits successfully, holds no token, shows Read, Grep, Glob and Bash calls, and shows a tool result holding the control value.
- R-1 F-03: sessions load the installed plugin with `--plugin-dir`, since restricted mode ignores the user settings that enable it. Each measured session writes stream-json events to `<name>.events.jsonl` and its final reply to `<name>.txt`, and fails unless its init event lists the vh-adlc plugin and it called the Skill tool for its skill (`vh-adlc:vh-adlc-spec` or `vh-adlc:vh-adlc-orchestrate`).
- F-04: add `docs/internal/evidence/owner-ask-links/` to the document's `covers`.
- F-06: change the hold example to `hold <feature> at <X>: <reason>` in K-02 (document and spec skill) and the concepts guide's example, move the spec skill compatibility baseline to the commit that holds the new text, and bump both plugin manifests to `0.49.1`.
- The document's Design paragraph on the runner's sessions describes the session environment. Its Deferred entries D-02 to D-04 keep `Verdict: pending` for the follow-up review after merge to settle.

Limit: the session's own `claude` process necessarily holds the token in its environment. The runner relies on Claude Code's documented subprocess scrub to keep tool subprocesses from reading it; the probe checks that route empirically on the first run with a real token.

Required checks: the new runner tests fail against the task base's and R-1's runner and pass after the change; removing the `--tmpfs` makes them fail; `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes on Bun 1.4.5; the compatibility test fails before the baseline move; the real `claude` starts under the runner's sandbox and options with the plugin loaded; `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9` passes; `bun test tests/vh-adlc --parallel --timeout 60000` shows no failure that the task base does not also show on this host; hosted CI passes on the PR head.

## Evidence

Conventions resolved from `vhco-pro/docs` at `ad0abe541e165aef8a84c2dba682a7e51fdb2a31` through the pin in `AGENTS.md`, including the Bash guideline. ShellCheck is not installed on this host and the repository has no ShellCheck check, so the runner was not ShellChecked. All runs used Bun 1.4.5 on Linux.

### First candidate (R-1's target)

- Failing first: with the task base's runner and the new tests, `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` gave 10 pass and 3 fail (the session environment, the leaking probe and the silent probe cases). With the new runner, 13 pass, 0 fail.
- The stub `claude` in the test records each session's `HOME`, scrub setting, whether a token was present, and its arguments. The tests assert a temporary `HOME` outside the real one, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`, `dontAsk`, `--permission-prompts none`, `--restricted`, no `bun`, `env`, `printenv`, bare `git` or bare `Read` allow rule, only the six read-only git subcommands, and the three deny rules. A probe that prints the token stops the run after one session; the output folder then holds only `installation.txt`, and no file under the output folder or the test's temporary directory holds the token.
- Before the baseline move, `direct spec keeps its approved operation body` and `a package change comes with a version change` failed; after the version bump and the baseline move to `ed06a3f88725f306cdee49189cca4a70c39beb7e`, the four focused files gave 124 pass, 0 fail.
- Claude Code 2.1.332, run with an empty configuration directory, an empty `HOME` and no token, accepted the full session option set and stopped at "Not logged in". It printed that `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` forces the default permission mode, which is why `--permission-prompts none` is set as well as `dontAsk`.
- No live run with a real token was made. The probe is the runner's own check the first time someone runs it with the token file filled.

### After R-1

- `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` (Bun 1.4.5): 16 pass, 0 fail. The session tests run the real `bwrap`. The stub `claude` writes stream-json events; its probe runs a tool subprocess the way the scrub does (no token in its environment, its own PID namespace) and reads the synthetic token file, so the runner's boundary is checked at the OS level. The tests cover: the token folder hidden from every session, a temporary `HOME`, no token on any command line, the plugin directory and tool set, the allow and deny rules, a leaking probe, a probe that exits 7 after printing output, a probe that skips Glob, a session without the plugin, a session that never calls its skill, and a failed session.
- With the `--tmpfs` removed from the runner, 6 of the 16 fail, because the probe's tool subprocess reads the synthetic token. With R-1's runner (`8886101e`), 7 fail.
- Claude Code 2.1.332, started inside the runner's `bwrap` command over a synthetic token folder, with an empty configuration directory, no token and the full session option set, printed an init event listing the tools Bash, Glob, Grep, Read and Skill and the `vh-adlc:vh-adlc-spec` and `vh-adlc:vh-adlc-orchestrate` commands, then stopped for want of a login. Without `--plugin-dir`, R-1 observed no vh-adlc commands.
- `git diff --check 422c02ce7eb3689339fcbabb888c02928ce9f7f9` passes. R-1's whitespace report came from `git diff --check origin/main HEAD` in a clone whose `origin/main` was this worktree's newer main.
- The full suite at the first candidate, on Bun 1.4.5, failed the same 14 tests that fail at the task base in nine docs and guide test files (`bun test` of those nine files at `422c02ce` gave 122 pass, 14 fail, identical names). Its full run on the final candidate is recorded below when it completes.

## Reviews

### R-1

Target: `8886101e6956dfeb4e537b75f548308c3faa9c09`
Model: gpt-6.2-sol requested through `codex exec -m gpt-6.2-sol`; the reply reports `MODEL: unknown`
Isolation: procedural, a private clone of the target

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

R-1's three blocking findings and F-04 are applied in the revised Definition. F-01's last point, a credential-bearing process environment, is covered by the subprocess scrub and the probe, as the limit says.

## State

review pending (R-2 at the revised commit)
