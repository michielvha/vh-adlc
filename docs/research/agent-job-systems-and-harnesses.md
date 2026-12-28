---
title: "Agent jobs: systems and harnesses"
status: draft
issue: https://github.com/michielvha/vh-adlc/issues/320
---

# Agent jobs: systems and harnesses

The jobs service in [Agent jobs from GitHub issues](../specs/unattended-workstream-dispatch.md) starts on Linux. This page collects
what the other systems offer for its three guarantees: a job cannot read the user's logins and files, its whole process tree
ends with the time limit or the service, and the service comes back after a crash and a reboot. The second part does the same for
the harnesses that could build after Codex. The pages were read on
2026-12-27. Nothing here was tried on a Windows or macOS machine.

## Result for the systems

| Guarantee | Linux | WSL2 | Native Windows | macOS |
| --- | --- | --- | --- | --- |
| Logins and files hidden from commands | Codex's Linux sandbox, tried | The same sandbox. Access to Windows programs and drives must be closed as well. | Codex's own sandbox, in two of its three forms | Codex's Seatbelt sandbox |
| User's Codex settings kept out of a run | Private mounts, tried | The same | No private mounts; needs another way | No private mounts; needs another way |
| Whole process tree ends | systemd control group, tried | The same | Job object | Not found |
| Back after a crash | systemd | systemd, while WSL runs | Scheduled task or service | launchd |
| Back after a reboot | systemd with lingering | Only when Windows starts WSL | Scheduled task with a stored password | System daemon; a user agent waits for the sign-in |

A sensible order is WSL2, native Windows, macOS. WSL2 may need no change to the Linux code. Native Windows has a documented way to end
a process tree. For macOS that part is missing.

## Windows through WSL2

- Codex runs in WSL2 with its Linux sandbox. WSL1 has not worked since Codex 0.115. [Codex: WSL](https://developers.openai.com/codex/windows/wsl.md)
- systemd needs WSL 0.67.6 or newer and is the default for the Ubuntu that `wsl --install` sets up. systemd services do not keep
  a WSL instance alive. [Microsoft: systemd](https://learn.microsoft.com/en-us/windows/wsl/systemd)
- An idle distribution stops after 15 seconds and the idle virtual machine after 60. `instanceIdleTimeout=-1` turns the first off;
  the page gives no such value for `vmIdleTimeout`. [Microsoft: WSL settings](https://learn.microsoft.com/en-us/windows/wsl/wsl-config)
- By default Linux programs can start Windows programs, and Windows drives are mounted under `/mnt`. Windows programs started this
  way have the rights of the WSL process. `[interop] enabled=false` and `[automount] enabled=false` turn both off.
  [Microsoft: WSL settings](https://learn.microsoft.com/en-us/windows/wsl/wsl-config),
  [Microsoft: file systems](https://learn.microsoft.com/en-us/windows/wsl/filesystems)

The user needs Windows with WSL2 and a distribution with systemd. In that distribution they need Git, `gh`, Codex, the review client,
`bubblewrap`, and their logins. After a restart of Windows nothing runs until something starts the distribution, for example a
scheduled task at sign-in.

To test: whether the virtual machine survives a sign-out of the Windows user, whether a sandboxed command can reach Windows with the
default settings, and whether the Codex app on Windows lists the threads of a Codex inside WSL.

## Native Windows

**Codex's sandbox.** There are three forms. [Codex: Windows sandbox](https://developers.openai.com/codex/windows/windows-sandbox.md)

| Form | Files | Network | Needs |
| --- | --- | --- | --- |
| `mxc` | Native process isolation that follows the permission profile | Follows the profile; services on the host's loopback stay reachable | Windows 11 24H2 build 26100.9278 or 25H2 build 26200.9278, on devices that have received it |
| `elevated` | Separate accounts with fewer rights and file permissions | Firewall rules | Setup by an administrator |
| `unelevated` | A restricted token of the user; cannot deny reading a path | Only through the environment, weaker | Nothing |

`unelevated` cannot give the first guarantee, so the service has to refuse it. Codex can fall back to it by itself, so the service must
check which form is active. With `mxc` the remaining child processes stop when the command ends.

**Process tree.** A job object holds a process and, by default, everything it starts. With `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, closing
the last handle ends them all, also when the service that held it dies. Without the breakaway limits, no process can leave.
Processes made through WMI (`Win32_Process.Create`) are not in the job.
[Microsoft: job objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects) To test: whether the processes that
the `elevated` form starts under another account stay in the job.

**Service.** A scheduled task can run for the user in three ways. With an interactive token it runs only while they are signed in. With S4U
no password is stored, but the task has no network, so it is of no use here. With a stored password it runs without a sign-in.
[Microsoft: logon types](https://learn.microsoft.com/en-us/windows/win32/api/taskschd/ne-taskschd-task_logon_type) The password and S4U
kinds need the right to log on as a batch job.
[Microsoft: task security](https://learn.microsoft.com/en-us/windows/win32/taskschd/security-contexts-for-running-tasks)

**Review client.** Copilot CLI keeps its login in Windows Credential Manager, or takes it from `COPILOT_GITHUB_TOKEN`.
[GitHub: Copilot CLI login](https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/authenticate-copilot-cli) To test:
whether a task without a sign-in can read it.

**Missing.** Windows has no private mounts for one process tree. The user's Codex settings and the repository's `.codex` directory need
another way out of a run. Two candidates: a Codex directory of the service's own, which would take the chats out of the user's list, and
a worktree without `.codex`, which a sandboxed command cannot create again. The review client also needs a boundary of its own, because
the Codex sandbox does not cover it.

**Paths and line endings.** Setup and checks are shell commands, so the settings need to say which shell. The service's own Git copy must set
`core.autocrlf=false`; otherwise a checkout changes files. [Git: configuration](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)

## macOS

- Codex uses Seatbelt through `sandbox-exec`, without extra installation, and supports permission profiles.
  [Codex: approvals and security](https://developers.openai.com/codex/agent-approvals-security.md),
  [Codex: permissions](https://developers.openai.com/codex/permissions.md)
- A launchd user agent runs only while the user is signed in. A system daemon does not depend on that.
  [Apple: launch daemons and agents](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html)
- When a job ends, launchd ends the remaining processes with the same process group.
  [launchd.plist(5)](https://keith.github.io/xcode-man-pages/launchd.plist.5.html) A child that calls `setsid` gets a new group.
  [setsid(2)](https://keith.github.io/xcode-man-pages/setsid.2.html) So a detached child stays, which is the case AC-16 is about.
- Copilot CLI keeps its login in the Keychain, or takes it from the environment.
  [GitHub: Copilot CLI login](https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/authenticate-copilot-cli)

**Missing.** No documented equivalent of a control group or job object was found. A separate macOS account for the jobs, or a Linux virtual
machine, are candidates; both ask more of the user at installation. Private mounts are missing as on Windows.

## Harnesses as builders

What each harness's own documentation says about a headless run. None was tried as a builder here except Codex.

| | Codex | Claude Code | Copilot CLI | Antigravity CLI |
| --- | --- | --- | --- | --- |
| Command | `codex app-server`, `codex exec` | `claude -p` | `copilot -p` | `agy -p` |
| Fixed answer form | Output schema | `--json-schema` | JSON lines; no schema found | `--json-schema` |
| Sandbox for commands | On, per profile | Off until configured | Off until configured | On in `auto` mode, otherwise a setting or `--sandbox` |
| Built-in file tools | Not looked up | Outside the sandbox; permission rules only | Check the same rules in software, without the system | Follow the permission rules |
| Logins hidden from commands | Everything the profile does not name | A list of known places; `gh`, Git, npm, Docker and Kubernetes logins stay readable | Everything not granted; developer tool access grants some files with registry logins | `~/.ssh`, `.env`, `~/.git-credentials`, `~/.config` and what is not mounted |
| Native Windows sandbox | Yes | No, WSL2 only | Yes, with limits | Yes on recent Windows 11 |
| Allowance before a run | `account/rateLimits/read` | Not found before a run; an event during one can carry the used share | Not found | `agy usage --json` |
| Allowance used up | Error code `usageLimitExceeded` | Error category `rate_limit`; a message with the reset time | Not found | Exit code is not documented |
| Own view of the runs | The app, through the app-server | Agent view, only for `--bg`, which `-p` refuses | Session list for resuming; not found whether `-p` runs are in it | Not found for `-p` runs |

### Codex

- Commands in a permission profile, the app-server and the allowance: [permissions](https://developers.openai.com/codex/permissions.md),
  [app-server](https://developers.openai.com/codex/app-server.md). Both were tried; the feature document has the results.
- `codex exec` loads a project's MCP servers only for trusted projects, and these can run commands outside the sandbox.
  [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md)
- **Unattended use.** API keys are the recommended login for automation. Using a ChatGPT login is described as an advanced way for trusted
  private machines. The page on keeping that login in CI says not to use that workflow for public or open-source repositories.
  [Account login in CI](https://learn.chatgpt.com/docs/auth/ci-cd-auth.md) That page is about copying the login to a CI runner. It does not
  mention a service on the user's own machine, so whether the advice covers this service is a reading, not a fact.

### Claude Code

- `claude -p` gives JSON and a validated answer with `--json-schema`. Without `--bare` it runs a project's hooks and connects the MCP
  servers in its `.mcp.json`, also in a folder that was never trusted. `--bare` skips them, but does not use the subscription login.
  [Headless](https://code.claude.com/docs/en/headless.md)
- The sandbox covers shell commands. File tools, hooks and local MCP servers run outside it, and a command may be run again outside it
  unless strict mode is on. The page says it is not a security boundary and advises a container or virtual machine for that.
  [Sandboxing](https://code.claude.com/docs/en/sandboxing.md), [reference](https://code.claude.com/docs/en/sandbox-reference.md),
  [setup](https://code.claude.com/docs/en/sandbox-setup.md)
- A run's event stream has a `rate_limit_event` with a status, the reset time and sometimes the used share.
  [Agent SDK](https://code.claude.com/docs/en/agent-sdk/typescript.md)
- **Unattended use.** `claude setup-token` makes a one-year token of the subscription for CI and scripts.
  [Authentication](https://code.claude.com/docs/en/authentication.md) The advertised limits assume ordinary, individual use, and products
  for others should use API keys. [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance.md) No sentence about a
  service that runs day and night was found.

### Copilot CLI

- `copilot -p` with `--allow-tool`, `--deny-tool`, `--available-tools`, `--no-ask-user` and `--output-format json`.
  [Programmatic reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-programmatic-reference)
- The local sandbox denies what is not granted. By default it grants the repository with its `.git` directory, so commands could commit.
  [Local sandboxing](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/understanding-local-sandboxing),
  [settings](https://docs.github.com/en/copilot/how-tos/cloud-and-local-sandboxes/configuring-local-sandbox-settings)
- **Unattended use.** GitHub documents scripts with the CLI. [Running the CLI in scripts](https://docs.github.com/en/copilot/how-tos/copilot-cli/automate-copilot-cli/run-cli-programmatically)
  Its general policy forbids excessive automated bulk activity, without a number.
  [Acceptable use](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) No sentence about
  unattended use of a personal subscription was found.

### Antigravity CLI

- `agy -p` gives JSON and uses the login of an earlier interactive session. An action that would need approval is refused, and the run still
  exits with 0. A run has no time limit unless `--print-timeout` sets one. [Headless mode](https://antigravity.google/docs/cli/headless/),
  [unattended runs](https://antigravity.google/docs/learn/permissions-and-unattended-runs/)
- The sandbox uses namespaces on Linux and Seatbelt on macOS. In some modes the agent may ask to run a command outside it.
  [Terminal sandbox](https://antigravity.google/docs/sandbox/)
- `agy usage --json` prints what is left of the weekly and five-hour limits and when they reset.
  [Usage](https://antigravity.google/docs/cli/commands/usage/) In practice, as the orchestrating session reports, the exit code and message
  name the reset time when the allowance is used up.
- **Unattended use.** The documentation offers `agy -p` for scripts and automated checks. The terms forbid using the login outside the official
  program, or using the program as a bare model for another agent loop. [Terms](https://antigravity.google/terms) Whether a service that starts
  the official program for each job counts as such a loop is not said.
- Its models come from several families, so a builder entry has to name the model.
