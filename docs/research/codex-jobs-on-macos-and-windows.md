---
title: "Codex jobs on macOS and Windows"
status: draft
issue: https://github.com/michielvha/vh-adlc/issues/320
---

# Codex jobs on macOS and Windows

The jobs service in [Codex jobs from GitHub issues](../specs/unattended-workstream-dispatch.md) starts on Linux. This page collects
what the other systems offer for its three guarantees: a job cannot read the user's logins and files, its whole process tree
ends with the time limit or the service, and the service comes back after a crash and a reboot. The pages were read on
2026-12-27. Nothing here was tried on a Windows or macOS machine.

## Result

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
