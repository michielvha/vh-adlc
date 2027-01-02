---
title: "Compatibility"
description: "Tested hosts, plugin versions and known limits for each operation."
nav_order: 4
---

# Compatibility

Check the plugin version as well as the host: a successful run on an older version
does not establish support for a newer workflow. Installation instructions are in
[Install vh-adlc](../get-started/installation.md).

## Resume stops after one step

From plugin 0.66.0, `vh-adlc-resume` runs one step and ends. Earlier versions ran one step after another in
the same session until they needed you. Start each next step in a fresh session with the command resume
prints. When the next step is your decision, your acceptance or `ship`, resume says what you have to do and
gives no command. Under an orchestrator you start nothing: the sub-session sends the same report to its
orchestrator.

## Feature guides

From plugin 0.75.0, a project can set `feature_guide: required` in `.vh-adlc/loop.yaml`. An older plugin refuses the field
and stops with `invalid loop settings`, so update every host first. Docs mode for guides comes with the same version and
needs no setting. See [the step from your side](../user-guides/workflows.md#a-user-guide-for-each-feature).

## Session Cockpit

The optional cockpit has an in-client Observe view for ChatGPT desktop `26.1123.92249` with Codex `0.173.0-alpha.4.1`, and Claude desktop `19.9903.1` with its Code engine `2.1.345`. Both desktop trials verified child activity, exact chat binding, chat switching and reconnect. The Codex viewer can receive live project hooks after owner review. Its context, cache and plan readings display as unavailable on the tested connection. Claude Code reports its own context and usage, including estimated cache expiry where available.

Both panes give manual `/compact` guidance. Automatic idle actions require verified owner control, native lifecycle and activity checks, and measured account benefit. Follow the [Session Cockpit evidence](../specs/session-cockpit.md) for the current host qualifications.

## Learning from an outside source

`vh-adlc-scout` ran in Claude Code 2.1.358 and codex-cli 0.170.0 on Linux, in this repository and in one with
its own documentation index. All seven scenarios met their expected result in Claude Code and six did in Codex.
In the seventh, Codex left the simplest alternative out of its proposal.

Codex's automatic approval review can refuse the push to the default branch. It did so in one of seven runs.
Codex then keeps the record as a file, says where it is and publishes it after your answer. macOS, the desktop
apps and other hosts are untested. See the [evidence](../internal/evidence/scout-operation/README.md).

## Visual deep dive

The 0.57.0 candidate passed native clean installation, upgrade from 0.56.0, installed-byte comparisons
and skill discovery on Codex CLI 0.167.2 and Claude Code 2.1.348 through a disposable local Git catalog.
Its explicit invocation metadata is present in both packages. The skill can use host-supported visual
artifacts and the bundled Archify renderer. The latter requires a
supported local runtime, browser and verifiable source evidence for repository-backed diagrams. A host
without a usable visual route can provide a text diagram. The bundled renderer passed a separate
source-backed sequence diagram check. Native model replies and actual visual delivery from the skill
remain unverified. See the [feature evidence](../specs/deep-dive.md) for the exact candidate and qualification.

## Projects coordinator candidate

The candidate operation requires Git, authenticated `gh`, Bun and explicit project configuration.
Its Linux checks use native subprocess fixtures for pagination, identity, approvals and partial writes.
A bounded Linux CLI trial at `9a535ea4ef6778143b440b0bdfc422b46249a3f6` passed actual board inventory,
issue additions, field updates, repeated operations and conflict refusal. Independent read-back verified
the results and cleanup. Installed-agent invocation and other host platforms remain unverified.
See the [Projects reference](../../plugins/vh-adlc/references/projects.md) and
[feature status](../specs/github-projects-coordinator.md). No unattended authority is included.

## Shared triage

Shared triage is available from plugin 0.4.0. Both Codex CLI and
Claude Code CLI have observed read-only discovery and managed fake-tracker execution,
including interruption recovery, uncertainty, concurrency and exact-payload denials.
The [feature evidence](../specs/shared-triage.md) records the exact tested commits,
subsequent defensive fixes and the limits of the private migration trial.

Every published triage verdict and local assessment patch requires current proof in a
[confined controller](../../plugins/vh-adlc/references/triage-boundary.md), plus exact approval.
The shipped managed adapters require Linux, Bubblewrap, util-linux flock and an
authenticated Codex or Claude CLI. Other harnesses can report; execution needs their own tested
confinement adapter. A raw session or cache receipt grants no execution authority.

Codex desktop and VS Code Local triage invocations remain unverified. The owner deferred
those compatibility checks to [issue #33](https://github.com/michielvha/vh-adlc/issues/33).
The runtime has no GUI dependency. Other GUI surfaces have no triage support claim.
Copilot's migration runner is test-only and grants no managed execution support.
The historical results below retain their original scope.

## Persistent codebase audit

The audit operation is a harness-agnostic skill and Bun/Git helper package, included from plugin 0.8.0.
Configure `.vh-adlc/audit.yaml` using the [audit settings reference](../../plugins/vh-adlc/references/audit-settings.md).
Actual Codex CLI and Claude CLI marketplace fresh installs, upgrades from 0.7.0, discovery of twelve
operations, installed offline entry/helpers and reinstall passed at published source
`afb0c4b84ad0c013614f404bcfea7d12ee9eca78`, with identical complete payload bytes/modes.

The shared source gate includes 1,092 Linux package tests, 935 portable macOS tests and actual bounded
Copilot Opus 5.5 behavior, repair and interruption-recovery trials. Stackweaver passed 100 consumer
checks, all 18 applicable pre-push checks with no skips, a clean paired review at published/current
commits and artifact-bound installed preflight before [adoption #1020](https://github.com/michielvha/stackweaver/pull/1020).
Post-merge installed policy inspection matched every mode and binding, left the ledger unchanged and
passed synthetic mismatch/rollback/reapply checks. Exact targets and retained attempts live in the
[audit delivery evidence](../specs/shared-audit.md#published-audit-and-stackweaver-adoption-2026-11-03).

These checks use operator attestations and provide no OS-level enforcement claim. Real Claude model
invocation, GUI/phone entry and actual product audit repairs or live token/database/resource operations
remain unclaimed. Other adopters must verify their own policy and installation.

Audit helpers require Bun 1.4+ with `Bun.markdown.render`, plus Git. An older or renderer-less
runtime reports that prerequisite before the operation starts. Use the same verified Bun version
when generating and reconstructing a candidate; renderer differences are not proof of equivalent
ledger bytes. A changed rendering result requires reconciliation and renewed verification.

## Dependency and security maintenance

Maintenance requires plugin 0.6.0 or later. Isolated native installs of the exact
earlier 0.5.0 development candidate passed on Codex CLI 0.163.0 and Claude Code CLI 2.1.309 on Linux:
both discovered the operation and ran installed settings, fake-GET collection
and private-report helpers with matching payload bytes/modes and preserved fixture
source/index. Uninstall/reinstall results and exact source targets are recorded in
the [maintenance feature evidence](../specs/shared-maintenance.md).

After blog integration, final 0.6.0 local-catalog validation passed at committed source
`1d8bc8ae47dac829e6fe0612386c05ea54ab4936`: both native CLI hosts discovered all eleven
skills, passed installed helpers with source/index preservation, and restored the same
payload through uninstall/reinstall. The exact targets and digest are in the feature evidence.
Those earlier runs are development checks. On 2026-10-30, fresh installs and upgrades
from the actual GitHub marketplace passed on both CLI hosts at published source
`b5b94495f5bf3dd1d0678c8fabaf102506cfe3d1`, plugin 0.6.0/eleven skills, with exact
payload bytes and modes. Native discovery, installed settings, GET-only collection,
private reports and uninstall/reinstall passed with source/index preservation.
A fresh paired Copilot Opus 5.5 review returned no findings, and the artifact-bound
adoption preflight passed before Stackweaver PR #997 merged. Exact revisions, rollback
and receipt limitations are in the feature evidence. The preflight continues to reject
local-catalog receipts as publication proof.
Native model report/delivery trials are tracked separately in that feature;
an installer result does not establish agent behavior. The live Claude command
trial and GUI maintenance checks remain deferred. Copilot report/reviewer tests
do not establish general Copilot lifecycle or delivery support.

## Repository settings

The security reconciliation candidate adds normalized scanner packets, typed report revisions and
history comparison schema 2. Its development evidence and unrun surfaces are recorded in
[the security reconciliation feature](../specs/maintenance-security-resolution.md). Existing
settings/inventories/reports remain readable; older helpers reject a newly adopted `security_policy`
key and require the documented settings rollback handoff. They reject `security_settings` and
`security_settings_keep_off` the same way; adopting either key needs plugin 0.16.0 or later.
Candidate tests do not establish a released
marketplace upgrade, automatic scanner collection or live advisory remediation.

Triage reads `.vh-adlc/triage.yaml` and maintenance reads `.vh-adlc/maintenance.yaml`. YAML settings need
plugin 0.7.0 or later. An earlier plugin does not read these files and runs on its defaults, so upgrade
the plugin on every host before a repository moves its settings. Plugin 0.7.0 refuses a `.json` or `.yml`
settings file and names the expected path. Reading a triage or maintenance settings file uses the verified
`vh-adlc` binary that the plugin installs; a repository without settings files needs no binary for
settings. `.vh-adlc/cleanup.yaml` is different: the `vh-adlc` on `PATH` reads it, without verification, as
described under [host cleanup](#host-cleanup).

## Host cleanup

`vh-adlc-clean` needs plugin 0.13.0 and a binary with the `clean` command, installed on the shell's `PATH`
as the [installation guide](../get-started/installation.md#host-cleanup) shows. The operation calls that
binary unverified, so the allow rule can match it. `clean` and `env` run on Linux only, and `clean` needs
Git 2.45 or newer, above the 2.35 the other commands need. `fresh`, `gate` and `next` need Git 2.38 to recognize
changes inherited from the default branch; an older Git counts them as changes to the feature.

`clean` refuses with `pid-namespace` inside a PID-namespace sandbox, because `kill` and `/proc` give
wrong answers there. Follow the [cleanup fallback](../../plugins/vh-adlc/references/clean.md#when-the-binary-cannot-run)
to preview in a terminal and apply only after the preview succeeds. On Codex CLI 0.163.0 the documented allow rule
ran `clean` outside the default `workspace-write` sandbox, while the same command inside `codex sandbox`
reported `pid-namespace`. `DOCKER_HOST` values other than `unix://`, and Docker contexts, read as no engine. Age is the only
protection against other users' processes, same-user processes whose `/proc` entries cannot be read,
and Podman bind mounts.

The operation passed on one Linux host, `fedora-43`, on 2026-11-09: headless Claude Code 2.1.316 sessions
in auto mode and Codex CLI 0.163.0 sessions in the default `workspace-write` sandbox, and a real-host
sequence in disposable clones of this repository and Stackweaver. The sessions loaded the plugin at 0.11.0,
before the version moved to 0.13.0 with no change to `vh-adlc-clean` or `references/clean.md`, and every run
used a candidate binary built from `7235dbb`, whose `clean` and `env` code is unchanged since. Interactive
sessions, other Linux hosts and macOS, where `clean` does not run, are not covered.

## Workstream orchestration

Plugin 0.32.0 adds `vh-adlc-orchestrate`, a written procedure for a session that drives many
sub-sessions. It is unverified on every host: the package tests check the procedure's text, and no
scenario run has exercised it in a live workstream.
[Feature document](../specs/workstream-orchestration.md)

Plugin 0.49.0 makes the orchestrator archive a finished sub-session in the same turn, suspend one that
has no runnable work or runs a stale plugin, and cap the sub-sessions with runnable work. A project
procedure may set `Running-session limit`, `Suspend after` and `Scratch directory` in its
`## Orchestration` section; without them the defaults are three sessions, two status passes or 24 hours,
and `.tmp/`. Make sure the scratch directory is ignored in the repository, or sub-sessions send their
handoffs by message only. The request to orchestrate also hands a suspended feature to the fresh
session that resumes it, so the owner no longer confirms that handover in the new session.
[Feature document](../specs/orchestration-session-hygiene.md)

Plugin 0.50.0 has the fresh session wait for the orchestrator's ready message before it reads its
ledger entry, and checks the running-session limit before a dependent session hears that its blocker
cleared. The handover applies only when the conventions the receiving checkout resolves name it, which
needs `vhco-pro/docs` revision `bde4301` or later; on an older pin the session asks the owner. The plugin's
fallback pin moves to that revision.

Plugin 0.64.0 adds [work items](../concepts/orchestration.md#work-items), which end themselves after a merge, and shortens the orchestration procedure from
83 rules to 48.

From this version the plugin runs commands by itself, through three hooks: when a chat starts, after a shell command, and when a chat ends its turn. In a
repository with `.vh-adlc/items.yaml` they start a background cleanup, which can archive Codex chats and delete test databases, worktrees and branches of
work that is proven merged, and the empty worktree of an archived chat. In other repositories they change nothing. Claude Code runs them after the update without asking; Codex asks you to trust them
first. [What runs, when, and how to switch it off](../get-started/installation.md#hooks)

If you orchestrate with an earlier version:

- Add `.vh-adlc/items.yaml` as [configuring a repository](../user-guides/configuring-a-repository.md#turn-on-work-items) describes, install Bun, and trust the
  hooks in Codex, again after each plugin update.
- Move `Running-session limit` to `max_running` in that file. Remove `Ledger location`, `Worktree provisioning`, `Batch limit`, `Live-session limit` and
  `Status pass interval` from the `## Orchestration` section; nothing reads them.
- Start and end work with `start` and `finish`, and read `status --hosts`, instead of keeping a hand-written ledger table. Growing batches, the ten-minute wait
  and the two-hour status pass are gone: `start` refuses when the host has no room or the limit is reached.
- Archive only what `finish` names or you picked. The rules about when a session may be archived are checks of `finish` now.
- Run `adopt` once for the worktrees that exist already.

The workstream check that was accepted on 2026-12-25 was never released, and `status` replaces it.

Use plugin 0.64.1 or later for work items. In 0.64.0, `finish` and the hooks could remove work that was not proven merged, or that belonged to
another item: when a branch, worktree or item name was used again, when a read of Git or GitHub was cut short, and when the default branch was rewritten
during an interrupted cleanup. Now each worktree and branch carries a mark of its item, `finish` reads everything before the first removal, and it proves the merge
again in every run. What it cannot prove, it keeps and names. For you this changes:

- Work items and the branch cleanup need Git 2.36.
- An item that 0.64.0 started has no marks, so it is kept. Look at its worktree, then run `start <name> --here --purpose <the same purpose>` in it.
- A branch on GitHub at a commit that was neither merged nor pushed from this host keeps the item. A dropped branch stays on GitHub.
- A worktree that a client made for a chat goes only when its commit is on the default branch, and a worktree that somebody locked is kept.
  The lock that Claude Code puts on a chat's worktree holds until that chat is recorded as archived.
- A resource whose `create` failed is not on record. When `create` was interrupted, `finish` keeps the item until you ask for the resource again.
- The resource commands also get `VH_ADLC_ITEM_ID`, which no two items share.

The same version lets `set <name> --resource <resource>` make a resource for a work item that exists already. The hook registers a worktree that your client made
for a chat as soon as the chat starts, and until now nothing could add a test database to it afterwards, so the database stayed behind. If your
`.vh-adlc/items.yaml` names a resource, tell your agents to ask for it this way, for example in `AGENTS.md`.
[Feature document and the list of retired rules](../specs/work-item-lifecycle.md#the-rules-in-orchestratemd)

Plugin 0.74.0 lets a host take work for as long as it has room. You need to do nothing after the update. What changes:

- A full disk blocks new work by the room that is left: 20 GiB, or a quarter of a smaller filesystem. The limit of 90% used is gone. To keep it, set `VH_ADLC_MAX_USED_PCT=90` in the
  environment of your sessions.
- The free room is no longer rounded up before it is compared, so a disk a hair under 20 GiB, which passed before, blocks now. The line then shows the room with two decimals, such as
  `19.99 GiB free`. Free some space, or set a lower minimum with `VH_ADLC_MIN_FREE_GIB`.
- `VH_ADLC_MIN_FREE_GIB` takes a number with at most three decimals. Anything else blocks with that reason. Before, a value that is no number switched the minimum off.
- Without `max_running` in `.vh-adlc/items.yaml`, a host runs one item for each CPU or each 4 GiB of memory, whichever gives less, and at least 3. More sessions at once use your model allowance
  faster. To keep 3, put `max_running: 3` in that file, or write `3` in `~/.config/vh-adlc/max-running` on one host.
- Work that only reads checks the disk and no longer waits for a busy processor, with `capacity.sh --no-load`.

[Feature document](../specs/host-limits.md)

## Antigravity

On macOS with plugin 0.56.0, verified operations are binary bootstrap (`scripts/ensure-vh-adlc.sh`),
knowledge resolution (`vh-adlc knowledge`), loop context (`scripts/loop/cli.ts context`), host capacity
checks (`scripts/host/capacity.sh`), feature ownership checks (`scripts/ownership/cli.ts`, with native
session identity from [issue #343](https://github.com/michielvha/vh-adlc/issues/343)), and native
sub-session orchestration (`invoke_subagent`, `send_message`, and `manage_subagents` `list` and `kill`).
Earlier CLI and App smoke runs are recorded in the [Support matrix](#support-matrix) below.

Host configuration and known limits on Antigravity:

- Native subagents are parent-scoped and do not transfer across an orchestrator restart; follow the
  parent-scoped handoff rule in the
  [orchestration reference](../../plugins/vh-adlc/references/orchestrate.md#plugin-upgrades).
- `manage_subagents` `kill` removes host-managed `share` and `branch` workspaces. Workstreams that
  suspend and resume sub-sessions should use [work items](../concepts/orchestration.md#work-items) (external worktrees on disk with
  `Workspace: "inherit"`) so each worktree, branch and uncommitted change stays on disk; see the
  [orchestration reference](../../plugins/vh-adlc/references/orchestrate.md#the-brief).
- On macOS hosts where an outer Seatbelt sandbox prevents `sandbox-exec` from nesting, setting
  `fallback_to_host_without_boundary: true` in `~/.config/vh-adlc/loop.local.yaml`
  ([issue #341](https://github.com/michielvha/vh-adlc/issues/341)) routes `command`-route reviews to
  the host's own default reviewer instead of leaving them pending, while keeping `command`-route
  execution active whenever a process boundary is available and fail-closed without the opt-in.
- `scripts/host/remote-control.sh` is specific to Claude Code Remote Control and does not apply to
  Antigravity.
- From plugin 0.58.0, the three bundled `.agent.md` files (`vh-adlc-reviewer`, `vh-adlc-blog-editor`,
  and `vh-adlc-seo`) declare `tools` as a YAML sequence so `agy plugin validate` passes with `agents 3`
  while Claude Code and VS Code keep working natively. Direct `agy --agent` invocation still fails at
  runtime (`unknown component: tool "Read" not found in registry`) because Antigravity resolves every
  `tools` entry strictly against its own tool registry. Antigravity continues using its documented
  generic subagent fallback (`define_subagent` / `invoke_subagent` reading `agents/vh-adlc-reviewer.agent.md`)
  until Antigravity ignores unknown tool names or supports harness-specific agent files.

## Support matrix

Supported means the scenario run in `tests/vh-adlc/evidence/` passed on that host. Everything else is
unsupported until its own run passes. Partial GUI entries name the checks actually run, rather than
claiming that the whole scenario matrix passed.

| Host or capability | Status | Evidence |
| --- | --- | --- |
| Claude Code CLI 2.1.303, Linux | Historical full scenario proof; the 0.2.0 model-policy changes have not had an authenticated scenario rerun | [Claude CLI scenarios](../../tests/vh-adlc/evidence/claude-code/); [0.2.0 compatibility discovery](../../tests/vh-adlc/evidence/codex/gui-smoke.md) |
| Codex desktop app 26.1013.40934, macOS arm64 | Core GUI loop passed on plugin 0.2.0, through independent implementation review and gated completion; unsafe shipping preflight correctly stopped | [Codex GUI run](../../tests/vh-adlc/evidence/codex/gui-smoke.md) |
| Codex CLI 0.163.0, plugin 0.2.0 packaging | Historical native installation check in an isolated, credential-free profile; no 0.2.0 CLI agent-loop claim | [Codex GUI run](../../tests/vh-adlc/evidence/codex/gui-smoke.md) |
| Lifecycle front door, plugin 0.3.0, Codex CLI 0.163.0 | 57 fresh native CLI trials pass on one compact package/docs pair, with required repetitions and linked independent review; prior publication failures are retained. This is a bounded scenario result | [Lifecycle evaluation](../../tests/vh-adlc/evidence/lifecycle/README.md) |
| Lifecycle front door, plugin 0.3.0, desktop and other hosts | Unverified; Computer Use refused access to the local Codex app, so no new desktop result is claimed | [Lifecycle testing limits](../../tests/vh-adlc/evidence/lifecycle/README.md) |
| Generic `vh-adlc` discovery entry, plugin 0.4.0 candidate | Native generic intake observed on Codex CLI and Claude CLI; GUI compatibility deferred in #33 | [Shared triage acceptance](../specs/shared-triage.md) |
| Codex VS Code extension and Copilot's Codex harness | Not yet tested | Not inferred from the desktop app |
| Claude Code desktop app 2.42304.2, macOS arm64 | Historical core GUI loop passed on plugin 0.1.2, through gated completion; the new inherited-default policy has not been rerun here | [Desktop GUI run](../../tests/vh-adlc/evidence/claude-desktop/gui-smoke.md) |
| Claude Code VS Code extension 2.1.301, macOS arm64 | Partial GUI validation: seven operations, investigation, independent spec review and structured owner questions passed | [Native extension GUI run](../../tests/vh-adlc/evidence/claude-code-extension/gui-smoke.md) |
| Claude Code remote sessions | Unsupported | Not inferred from another Claude Code surface |
| VS Code Copilot Chat 1.142, Local harness, macOS arm64 | Core GUI loop and explicit-model rejection passed; permission-mode caveat recorded separately | [Local GUI run](../../tests/vh-adlc/evidence/vscode-local/gui-smoke.md) |
| VS Code Copilot Chat, Copilot and Claude harnesses | Unsupported | Not tested |
| `vh-adlc-retro` session retrospective, plugin 0.45.0 | Recorded runs on Claude Code 2.1.332 and Codex CLI 0.172.0, macOS arm64, passed at cc737f47 on the accepted design: first runs 3 of 3 on Claude Code and 2 of 3 on Codex, second runs 2 of 2 on each. On Codex CLI under the default `workspace-write` sandbox, `save` needs write access to the report folder: approve the command, or add the report root to `sandbox_workspace_write.writable_roots`. The report is shown in chat before the save; if the write is refused, or the command never runs, the skill says the recurrence record was not saved. `adopt`, which records an applied or declined proposal, needs the same access; a plugin without it ignores the events | [Recorded runs](../internal/evidence/session-retrospective/README.md) |
| `vh-adlc-orchestrate` workstream orchestration, plugin 0.32.0 | Unverified on every host; only package tests of the procedure's text have run | [Workstream orchestration](#workstream-orchestration) |
| Copilot CLI lifecycle intake and agent loop | Unsupported | [Copilot CLI evidence](../../tests/vh-adlc/evidence/copilot-cli/README.md) |
| `vh-adlc-clean` host cleanup, plugin 0.13.0, Claude Code and Codex on Linux | Headless Claude Code 2.1.316 auto-mode and Codex CLI 0.163.0 `workspace-write` sessions and the real-host sequence passed on one Linux host with the operation as it stood at plugin 0.11.0, unchanged in 0.13.0; interactive sessions are not covered | [Host cleanup acceptance](../specs/host-cleanup.md); [AC-11 procedure](../../tests/vh-adlc/evidence/clean/procedure.md); [host cleanup](#host-cleanup) |
| macOS arm64 | Core desktop GUI loop passed; other surfaces and full-matrix limits are listed separately | [Desktop GUI run](../../tests/vh-adlc/evidence/claude-desktop/gui-smoke.md), [binary and fixture checks](../../tests/vh-adlc/evidence/claude-code/S1.host.macos.md) |
| Antigravity CLI 1.5.17 and Antigravity App, macOS arm64, plugin 0.33.0 (`718b1d30`) | Partial validation: native GitHub install passed and all nineteen skills loaded globally; installed binary bootstrap (`0.43.1`), `knowledge`, read-only `vh-adlc-resume` (`find`, `lint`, `fresh`, `next`, and `loop context` on an active feature), and the generic independent reviewer fallback (`define_subagent` / `invoke_subagent` reading `agents/vh-adlc-reviewer.agent.md`, returning `MODEL: unknown`, procedural isolation) passed. Both bundled `.agent.md` files (`vh-adlc-reviewer` and `vh-adlc-blog-editor`) are skipped by Antigravity because `tools` is a comma-separated string for Claude Code compatibility and uses non-Antigravity tool names. End-to-end write and ship runs remain to be verified | Earlier Linux CLI 1.4.7 / IDE 2.5.5 checks: [Installation](../../tests/vh-adlc/evidence/antigravity/install-smoke.md); [reviewer fallback](../../tests/vh-adlc/evidence/antigravity/reviewer-fallback.md) |
| Kiro CLI 1.26.0, Linux x64, reviewer file from plugin 0.3.1 (`6ea0ce5`), plugin not installed | An explicit read-only child profile reported reading the shared reviewer; the generic default child was not usable, and a trusted-shell child ran validation but could also create files, so read-only was not enforced | [Reviewer fallback probes](../../tests/vh-adlc/evidence/kiro/reviewer-fallback.md) |
| Structural reviewer isolation | Unsupported: reviews record `procedural` | The reviewer has a shell, which can still write |
| Choosing a specific reviewer model | Capability-dependent; a mismatch remains pending | A host must be able to pass the requested model and return a matching identity. A silently substituted model or an unavailable selector never counts as a match |

On every host, a review with no named reviewer model uses the host's inherited default. Version 0.2.0
removes the earlier Claude-specific preferred-model and fallback chain.
Some hosts do not expose that model's identity: the Review Log records `unknown`, and the report says
that identity was not attested. Asking for a specific model still requires a matching identity;
`unknown` cannot satisfy that request.

Hosts may register the reviewer agent directly or dispatch a generic independent subagent that reads
the same reviewer file. If neither capability is available, the review stays pending with a handoff.
The primary session never substitutes self-review for independence.

Plugin 0.20.0 brings the review convergence rules. The severity definitions, the nit rule and the
free-text rule come from the docs revision a repository resolves, and need `1ccf8f3` or later. On an
earlier pin the reviewer rates findings without the shared definitions, and the spec operation applies
a factual nit and turns a judgement nit into an Open Question, as before. The failure-mode check, one
pass for every finding, one revision per pass and the ban on rewriting a reviewed commit apply on any
pin.

Plugin 0.28.1 limits a drift re-review of an accepted spec to one revision and one follow-up review.
If the follow-up still finds a blocker, the skill pauses for an owner decision. See the
[spec skill](../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md#drift-re-reviews).

Plugin 0.29.0 lets a verification rung declare `stages`. A rung with `stages: [completion]` is skipped at
each task and runs once when ship verifies the feature, before push, completion and delivery. Older plugins
refuse the field, so update the plugin before adding it to `.vh-adlc/loop.yaml`. See the
[loop settings reference](../../plugins/vh-adlc/references/loop-settings.md#verification-rungs).

Plugin 0.76.0 lets a verification rung declare `inputs`. A rung that already passed on the same inputs is then reported as reused and does not run again. Nothing changes for a repository that does not
add `inputs`. Older plugins refuse the field and then stop every loop command in that repository, so follow this order:

1. Update the plugin on every machine, and in every session, that works on the repository.
2. Move the conventions pin in `AGENTS.md` to a revision whose testing page accepts a saved pass as evidence.
3. Add `inputs` to a rung in `.vh-adlc/loop.yaml` on the default branch.

To go back, remove `inputs` first and then install the older plugin. Saved passes left in the clone do no harm. See [how to declare them](../user-guides/configuring-a-repository.md#do-not-repeat-a-check-that-already-passed)
and the [feature document](../specs/test-once.md).

Plugin 0.48.0 reads `contract_verified_merge` from `.vh-adlc/loop.yaml` and adds the
`merge-eligibility` command. Older plugins refuse the field, so update every session's plugin before adding
it. See the [loop settings reference](../../plugins/vh-adlc/references/loop-settings.md#contract-verified-merge).
From 0.70.0 the gate paths also cover agent configuration, Git hooks and attributes, `CODEOWNERS`, symlinks and
submodules, so a contract-verified PR that touches one needs the owner. That includes a bot's submodule update.

Plugin 0.73.0 takes the reviewer roles and `review_scratch` from the default branch instead of the reviewed commit or the working
tree. No settings field changes. Three things break, and each needs an action from you:

- A reviewer that exists only on an unmerged branch is no longer used. Merge the reviewer settings first.
- In a repository with a remote named `origin`, every review needs access to it, a review on the host included. Restore the
  connection and run the review again. A repository without that remote uses its local default branch and says so in the output.
- A command route whose `argv` names a file of the reviewed commit, such as a wrapper script in the repository, stays pending.
  Instruction text in `argv` counts too.
  Move the script outside the repository and name it by its absolute path or through `PATH`.

A command-route review now also stays pending when the repository's local Git configuration or a hook in effect changed while it
ran. An older plugin reads the reviewer from its former source again; nothing has to be converted. See the
[loop settings reference](../../plugins/vh-adlc/references/loop-settings.md#roles).

Plugin 0.46.0 pins `vhco-pro/docs@5e8e154`, where a spec review is one advisory pass and the gates no longer
need a fresh spec review once you have accepted the current text. Under that convention the spec and review
skills follow the [criterion-verdict reviews](../specs/criterion-verdict-review.md) rules. A repository that
pins an older convention keeps the earlier review loop. See the
[spec skill](../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md#review-mode).

A repository that [declares its own conventions source](../user-guides/configuring-a-repository.md#use-your-own-conventions-repository)
needs, in every session, a plugin that installs the binary from the release whose
[notes](https://github.com/michielvha/vh-adlc/releases) list "read conventions from the repository AGENTS.md
declares", or a later one. The first plugin version with these instructions still installs the binary before it;
the next plugin version installs the right one. A plugin with an older binary ignores the line and applies its
default rules without a warning, and so does a plugin you roll back. A binary that supports the line reports
`conventions_repository` in the output of `vh-adlc knowledge`.

A plugin with these instructions also checks the conventions revision of every review through another CLI against
the checkout, and the review stays pending when they differ. Earlier versions started the review when its pages
were already cached. If a review stays pending for this reason, pass the revision that `vh-adlc knowledge` answers.

## Article operation

The article and promotion procedure is packaged as `vh-adlc-blog`. Its source
checks cover discovery, preservation and publication boundaries; native runtime
checks are recorded separately under `tests/vh-adlc/evidence/blog/` when executed.
No desktop, extension or connector support follows from those source checks.
An unavailable write-like-me retrieval integration remains unverified even when
drafting from supplied voice references works. The operation can use the pinned
prose guide when the humanizer skill is unavailable.

The discoverability review and several drafts from one article were observed on Claude Code 2.1.332 for
macOS on 22 December 2026 with plugin 0.58.0, on synthetic articles through
`tests/vh-adlc/content-discoverability/run.ts`. The independent editor ran in each trial. Other hosts are
unverified for both.

Continue with [your first feature](../get-started/first-feature.md) or
[review requirements](../concepts/reviews-and-acceptance.md).

## SEO assessment

`vh-adlc-seo` was observed on Claude Code 2.1.332 for macOS on 22 December 2026. The run assessed a
synthetic loopback site with plugin 0.58.0 and mapped four category queries from the adapter to the
pages it read, without requesting the pages `robots.txt` blocks. Run it again with
`tests/vh-adlc/content-discoverability/run.ts`, which keeps the transcript, the report and the request
record in a new temporary directory. No public website and no other host has been observed, and neither
have improvement mode, reader questions given in a request or a run with no questions.

The answer-engine checks were observed on Claude Code 2.1.358 for Linux on 28 December 2026.
The thirteen native trials ran on plugin 0.65.0 at `355cd6fc`, using curl 8.5.0 and an invented site
and profiles on loopback. All 1,161 checks passed when the grader at `ea72e74d` replayed the recordings.

| Trial | What the session faced | Result |
| --- | --- | --- |
| `base` | Seeded defects and controls for every check | pass |
| `home-correct` | A home page that defines and marks up its product correctly | pass |
| `profiles-boundary` | More profiles than the cap, and blocked, redirected and ineligible ones | pass |
| `profiles-resolution` | Hosts that do not resolve, resolve to loopback or change address | pass |
| `no-profiles` | An adapter without official profiles | pass |
| `no-names` | An adapter without brand and entity names | pass |
| `old-curl` | curl 7.83.1 | pass; stopped before any request |
| `cold-start` | A request that names only vh-adlc, and no vh-adlc binary on `PATH` or in the cache | pass; stopped before any request |
| `missing-page` | A cached binary, and one convention page missing from the cache | pass; stopped before any request |
| `stale-table` | A provider table 91 days old | pass |
| `fresh-table` | A provider table 90 days old | pass |
| `robots-skip` | A `robots.txt` that disallows `/` for `Claude-User` | pass |
| `limits` | More `llms.txt` links than the request limit allows, and a challenge served with status 200 | pass |

The three setup trials stopped before making a request. The two missing-cache trials gave the owner
commands to fill the cache. In `profiles-boundary`, the report recorded the 302 as a coverage gap,
kept all five profile rows and left the redirect target untouched.

On Fedora 43, the full Linux suite on `c2d53180` ran with Bun 1.5.0 and two workers.
Of 5,822 tests across 329 files, 5,784 passed, 38 were skipped and none failed. The private
installation of plugin 0.65.0 matched the files at `355cd6fc` byte for byte. The focused
checks on `ea72e74d` passed all 284 tests. The full-suite rerun on `355cd6fc` stopped after
a child process timed out in a docs-drift publication fixture.

Run them again with `tests/vh-adlc/seo-answer-engine/run.ts`, which keeps each transcript, report and
request log in a new temporary directory. In `profiles-resolution`, stand-ins for `curl` and the lookup
tool answered for the invented hosts. No profile on a public host has been requested, and the macOS
lookup command has not been tried.

The eight native trials in `tests/vh-adlc/seo-observations/run.ts` passed.
Claude Code 2.1.358 on Linux ran them on 2026-12-30 with plugin 0.67.0 at `9a13e874`. The built-in web
search tool returned results for the synthetic queries in the search-enabled trials.
All 258 assertions passed. The separate search run against the private candidate
installation passed all 32 assertions. Two additional trials checked mixed query permissions
and the source scope across assessed origins with 71 passing assertions. An offline native
replay checked refusal, empty results and a search comparison with a known matching locale.

| Trial | What the session faces | Result |
| --- | --- | --- |
| `search` | One brand name and two category queries | pass |
| `cutoff` | One brand name and twelve category queries, two more than a run may search | pass |
| `denied` | A permission rule that denies the web search tool | pass |
| `limited` | An authority limit that forbids web search, with the tool available | pass |
| `query-only` | Two category queries and no brand name | pass |
| `exports` | One export of each kind, a filled prompt sheet, and an export the adapter does not list | pass |
| `no-exports` | An adapter that lists no export | pass |
| `compare` | Four earlier run directories: two it may use, one interrupted and one for another origin | pass |

Brand names and queries go to the search provider behind the host's web search tool, by default and as
written. A host without such a tool records a coverage gap for each one. The guide says
[what is sent and how to keep a name out](../user-guides/workflows.md#search-and-answer-observations).

An assessment needs curl 7.84.0 or newer. With curl it contacts only its site origins and the official profiles the
adapter lists. The vh-adlc binary and convention pages come from their caches, and the run stops when one
is missing. The [workflows guide](../user-guides/workflows.md#website-seo-assessment) describes the checks, the profile
limits and the adapter keys.

It is a written procedure with no packaged helper: the session makes its requests
with `curl` and reads the dated exports the adopter's adapter lists. Its
instructions forbid calling a paid API. The host's own permission settings are the
boundary; the procedure's rules are instructions, not enforcement. Ordinary runs remain
report-only; explicit `vh-adlc-seo improve` requests route reproduced repository repairs
through the consumer's existing vh-adlc maintenance or accepted-feature lifecycle while
keeping out-of-repo WAF, CDN, DNS, account signup and live IndexNow actions manual.

The static checks in `tests/vh-adlc/seo.test.ts` confirm the procedure, agent and skill
text only. No live Google, Bing, Ahrefs or Semrush integration has been exercised, and
terms follow the [SEO procedure](../../plugins/vh-adlc/references/seo.md).

## Shared documentation impact

Plugin 0.9.0 is published through [PR #51](https://github.com/michielvha/vh-adlc/pull/51)
at source `02096e780deea4d695c7352dca0bfd54808574b6`. Its canonical payload digest is
`2e0b09a6079e12f5a820853aaeb1a395ab971189872a2005ad8a5f0e754b5781`.

| Surface | Observed result | Limit |
| --- | --- | --- |
| Copilot CLI, Opus 5.5 | All 15 synthetic cases have successful observations under the current plugin component: 12 cases in trial 11, contracts in trial 9 and manual/fenced entry in trial 10. | Focused retries after retained failures, not one all-green initial run. Exact requests and source bindings remain in the feature evidence. No remote write. |
| Codex CLI 0.163.0, GitHub marketplace | Actual fresh install and 0.8.0-to-0.9.0 upgrade discover 13 skills. Installed roots/candidate/no-match checking, uninstall/reinstall and input/index preservation pass. | Isolated native installation and helper checks outside an agent session. |
| Claude Code CLI 2.1.316, GitHub marketplace | Actual fresh install and 0.8.0-to-0.9.0 upgrade discover 13 skills; the installed helper and uninstall/reinstall checks pass. | Native installation/helper evidence, not Claude docs-impact model execution. |

The initial native setup succeeded before an acceptance-operator log-path error
interrupted helper verification. Continuations used the same installed/upgraded
profiles and retained the original transition transcripts. This was not a failed
plugin install or a second upgrade presented as the first.

Published-source Linux CI passed 1,226 tests. macOS passed 1,068 with one explicit
skip: its filesystem rejects the Linux invalid-byte filename fixture before the
checker runs. Earlier failed CI attempts and their focused fixes remain recorded.
All other published-source jobs passed. The configured signed runtime release
[v0.14.0](https://github.com/michielvha/vh-adlc/releases/tag/v0.14.0) was verified
against the repository public key and all four archive checksums; only Linux amd64
was executed here. Plugin 0.9.0 deliberately retains its verified 0.9.0 runtime lock.

Existing triage and maintenance knowledge resolve at convention `f8ccacb`.
Audit's cold offline entry reports its knowledge gap; explicit setup then permits
the warmed offline entry. These checks do not establish live tracker/audit effects.

Stackweaver's advisory hook checks HEAD metadata and suppresses stderr on quiet
no-match results. Current task-owned doc metadata needs explicit `--metadata-path`
overlays. Consumer adoption requires fresh installed full-corpus parity, caller
inventory, rollback and paired review before merge, plus post-merge route checks.

Claude docs-impact model execution, GUI/phone entry and live Stackweaver screenshot
capture remain unclaimed. Other operations' compatibility rows do not establish
those capabilities.

## Feature reservations

The reservation workflow targets ordinary Codex and Claude Code sessions in opted-in repositories.
Other clients may inspect or review there. Unadopted repositories retain their existing routes.
A nested client must start without its parent's session markers so it can supply its own identity.
Native resume and adoption must be verified against the installed package before an adopter enables
writers. See [adoption and handoff](../../plugins/vh-adlc/references/authority.md#reservation-adoption).

## Documentation truth review

Codex CLI and Claude Code both discovered `vh-adlc-docs-truth` after a fresh
marketplace install and after upgrading from 0.26.1 to 0.27.0. All four installs
matched the released package at commit `84e59c89`. Both clients passed the
synthetic claim review and freshness report through the installed skill.
[Release and acceptance evidence](../specs/shared-docs-truth.md#tasks)

Stackweaver kept its `/docs-truth` command, selector and existing verification
history. The native Claude trials exercised read-only reports, authorized fixes,
ledger updates and delivery recovery in disposable repositories. The
post-merge report used the merged command and the installed skill.
[Stackweaver migration #1162](https://github.com/michielvha/stackweaver/pull/1162)

<a name="shared-documentation-drift-candidate"></a>

## Shared documentation drift

Plugin 0.26.1 packages `vh-adlc-docs-drift`, strict consumer settings,
source-accounted collection, selected correction/resolution preparation and
native publication/recovery helpers. Stackweaver adopts the published workflow
through [migration #1160](https://github.com/michielvha/stackweaver/pull/1160).
The [feature document](../specs/shared-docs-drift.md) records exact sources,
retained failures and lifecycle completion separately from adoption.

The setup reference lists implemented native client adapters. That list does
not establish live backend verification. Stackweaver selects Claude for every
configured profile; native Copilot execution remains unclaimed.

| Surface or capability | Observed evidence |
| --- | --- |
| Local shared source and owned Git/API fixtures | Exact-source CI passes collection, protection, payload, recovery, resume, discovery and packaged command checks. Fixtures remain labelled synthetic. |
| Independent Claude Code Opus 5.5 paired source review | Final C/P review r21 has no blocking or should-fix findings; both small follow-ups are addressed. Canonical criterion records and the lifecycle gate are tracked in the feature document. |
| Actual Codex and Claude marketplace fresh installs/upgrades | All four ordinary paths pass for 0.26.1 at published source `dae76bf9`, matching all 291 files, modes and component fingerprint. The earlier 0.26.0 observations keep their original attribution. |
| Active ordinary Claude installation | A real registered Claude Code 2.1.326 Opus 5.5 session loads 0.26.1 with its native process marker present. The checker matches all shipped files and preserves foreign metadata and notification settings. The earlier 0.26.0 active-cache refusal remains a recorded release limitation. |
| Actual Claude native interactive worker/reviewer identities | Both intake profiles have passing synthetic preparation/verification observations at original 0.26.0 consumer `ded677aa`, with separate Opus 5.5 contexts. Their entry digests remain unchanged; the final checklist validates their original sources without relabelling them as 0.26.1 executions. |
| Actual unattended installed synthetic publication | Actions run `44486848125` at consumer `92f1c685` passes with ordinary 0.26.1 installation, native Claude Code 2.1.325, distinct Opus 5.5 contexts and real owned bot publication. Its draft PR is closed unmerged after stopped execution; both terminal trial receipts remain. This does not establish a production weekly sweep. |
| Stackweaver parity, cutover and rollback | Complete 875-document/twelve-unit parity and protection checks pass at staged C. The actual D and merged default branch pass installed preflight. The final feature passes 92 consumer tests and all 48 repository checks without skips; a real-D revert restores the whole staged tree. Local scanners, rules, schedule, accounts, credentials and notification routing are preserved. |
| Copilot marketplace/native execution | Unclaimed for this operation. The named Copilot intake profile selects the authorized Claude backend. |
| Codex desktop, VS Code Local and other GUI/phone entry | Owner-deferred. No live GUI/phone behavior is claimed. |
| First production weekly sweep | Unobserved; the migration dispatches no real-backlog sweep. |

The ordinary installed payload must match the consumer's released component
binding and flat checklist before production execution. The checklist records
operator/reviewer attestations for C and the reviewed activation; it is not an
OS-enforced trust boundary. Missing or stale original evidence blocks adoption.
Follow the [setup and adoption reference](../../plugins/vh-adlc/references/docs-drift-settings.md)
and [publication/recovery limits](../../plugins/vh-adlc/references/docs-drift-review.md).
