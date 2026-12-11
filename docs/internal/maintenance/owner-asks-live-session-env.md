# Maintenance: owner-asks live runner session environment, evidence coverage and hold example

## Definition

Outcome: Fix the three findings of implementation review R-18 that [#229](https://github.com/michielvha/vh-adlc/issues/229) carries for [Owner asks the owner can act on](../../specs/owner-ask-links.md): the live runner's sessions must not be able to reach the Claude token (F-02, deferred as D-02), the document's `covers` must include the evidence folder its AC-05 proof uses (F-04, D-03), and the spec skill's hold reply example must name the reviewed commit (F-06, D-04).

Preserved contract: The runner keeps its arguments, output guards, token file location, scan-only mode, install comparison, fixture, measured session prompts and exit codes. It still deletes nothing outside its own temporary directory. The acceptance item K-02 keeps its position and its accept example; only the hold example gains the commit, as L-03 and K-02 already require of every reply. The plugin's public behavior is otherwise unchanged.

Task base: `422c02ce1e4bd2e9d4e8cfdd0b6dd5c6be5c4d66` (origin/main on 2026-12-11).

Affected paths: `tests/vh-adlc/loop/owner-asks-live.sh`, `tests/vh-adlc/loop/owner-asks-live.test.ts`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `docs/specs/owner-ask-links.md`, `docs/concepts/reviews-and-acceptance.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, and this record.

Verification inputs: Claude Code 2.1.332 command-line options (`--restricted`, `--permission-mode`, `--permission-prompts`, `--tools`, `--add-dir`, `--allowedTools`, `--disallowedTools`) and its `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` setting; Bun 1.4.5; the spec skill baseline commit in the compatibility test.

Proposed change:

- F-02: every `claude` and `codex` call the runner makes gets a temporary `HOME` inside the runner's temporary directory. Sessions run with `--restricted` (file tools confined to the fixture and the installed plugin), `--permission-prompts none` and `--permission-mode dontAsk`, so a tool call outside the allow list is denied. The allow list holds read-only `git` subcommands (`status`, `log`, `show`, `rev-parse`, `branch --show-current`, `ls-files`), the plugin installer and the binary; `bun`, `env` and `printenv` are denied, as are reads of the real `HOME` and `/proc`. `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` strips the token from every subprocess. A probe session runs first and asks for the token by each of those routes; its transcript stays in the temporary directory, and the run stops before any measured session when the scan finds the token there or the probe wrote nothing.
- F-04: add `docs/internal/evidence/owner-ask-links/` to the document's `covers`.
- F-06: change the hold example to `hold <feature> at <X>: <reason>` in K-02 (document and spec skill) and the concepts guide's example, move the spec skill compatibility baseline to the commit that holds the new text, and bump both plugin manifests to `0.49.1`.
- The document's Design paragraph on the runner's sessions describes the new session environment. Its Deferred entries D-02 to D-04 keep `Verdict: pending` for the follow-up review after merge to settle.

Required checks: the new runner tests fail against the task base's runner and pass after the change; `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes; the compatibility test fails before the baseline move; the real `claude` accepts the session options; `git diff --check origin/main HEAD` passes; `bun test tests/vh-adlc --parallel --timeout 60000` shows no failure that unpatched main does not also show on this host; hosted CI passes on the PR head.

## Evidence

Conventions resolved from `vhco-pro/docs` at `ad0abe541e165aef8a84c2dba682a7e51fdb2a31` through the pin in `AGENTS.md`, including the Bash guideline. ShellCheck is not installed on this host and the repository has no ShellCheck check, so the runner was not ShellChecked. All runs used Bun 1.4.5 on Linux.

- Failing first: with the task base's runner and the new tests, `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` gave 10 pass and 3 fail (the session environment, the leaking probe and the silent probe cases). With the new runner, 13 pass, 0 fail.
- The stub `claude` in the test records each session's `HOME`, scrub setting, whether a token was present, and its arguments. The tests assert a temporary `HOME` outside the real one, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`, `dontAsk`, `--permission-prompts none`, `--restricted`, no `bun`, `env`, `printenv`, bare `git` or bare `Read` allow rule, only the six read-only git subcommands, and the three deny rules. A probe that prints the token stops the run after one session; the output folder then holds only `installation.txt`, and no file under the output folder or the test's temporary directory holds the token.
- Before the baseline move, `direct spec keeps its approved operation body` and `a package change comes with a version change` failed; after the version bump and the baseline move to `ed06a3f88725f306cdee49189cca4a70c39beb7e`, the four focused files gave 124 pass, 0 fail.
- Claude Code 2.1.332, run with an empty configuration directory, an empty `HOME` and no token, accepted the full session option set and stopped at "Not logged in". It printed that `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` forces the default permission mode, which is why `--permission-prompts none` is set as well as `dontAsk`.
- No live run with a real token was made. The probe is the runner's own check the first time someone runs it with the token file filled.

## Reviews

## State

review pending
