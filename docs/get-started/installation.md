---
title: "Install vh-adlc"
description: "Install the plugin in Codex, Claude Code, VS Code or Antigravity, and see what it puts on your machine."
nav_order: 1
---

# Install vh-adlc

Choose the client you use to work on a local Git repository. Check
[compatibility](../reference/compatibility.md) for its tested operations and plugin
versions. A successful installation does not establish that every workflow works
on that host.

The binary requires Git 2.35 or newer, its [work items](../concepts/orchestration.md#work-items) and branch cleanup Git 2.36, and its `clean` command Git 2.45. With Git 2.38 or newer, merging the
default branch into a feature branch does not make its implementation review stale by itself. The installer uses Bash, curl, tar, and a
SHA-256 utility (`sha256sum` or `shasum`). It downloads releases for Linux and
macOS on amd64 and arm64; you do not need Go to use the plugin.

## Codex desktop app

1. Open **Plugins** and select the **Local** environment.
2. Choose **Add**, then **Add a marketplace**.
3. Enter `michielvha/vh-adlc` in **Source** and add the marketplace.
4. Open **Personal** and install **vh-adlc** under **vhco-tools**.
5. Start a new chat. Select your project on **This computer**.
6. Type `@vh-adlc`, select the plugin, and describe the work, for example:
   `Use vh-adlc to diagnose this failure; report only`.

You can also select an operation explicitly:
`Invoke vh-adlc-spec for the feature I want to build`.

## VS Code Local chat

1. Open your project and choose **Local** in the Chat harness selector.
2. Run **Chat: Install Plugin from Source** from the Command Palette.
3. Enter `michielvha/vh-adlc`, review and trust the source, then select **vh-adlc**.
4. Start a new Local chat. Type `/vh-adlc` and choose an operation such as **vh-adlc-spec**.

Use the invocation the suggestion inserts. The tested VS Code 1.142 Local chat
inserts `/vh-adlc vh-adlc-spec`.

If you configure `chat.plugins.marketplaces` manually, put it in **User** settings.
VS Code rejects it in Workspace settings. Copilot Chat's other harnesses have
separate [compatibility entries](../reference/compatibility.md).

## Claude Code desktop app

1. Start a local Code session, choose **This computer**, and select your project.
2. Type `/plugin`, select the plugin-manager command, and submit it.
3. In Plugins, choose **Add plugin > Add marketplace > Add from a repository**.
4. Enter `https://github.com/michielvha/vh-adlc.git`, select that URL, and choose **Sync**.
5. Choose **Add** beside **Vh adlc**, then close Settings.
6. Type `/vh-adlc` and choose an operation. The desktop app offers names such as
   `vh-adlc:vh-adlc-spec`.

## Claude Code VS Code extension

The native Claude Code extension uses Claude Code's plugin registry. Install with
the desktop steps above or the CLI commands below, then open your project in Code.
Run **Claude Code: Open**, type `/vh-adlc` in the extension's message input, and
choose an operation such as `/vh-adlc:vh-adlc-spec`.

This is the native extension. Copilot Chat's **Claude** harness has its own
compatibility entry.

## Codex CLI

```sh
codex plugin marketplace add michielvha/vh-adlc
codex plugin add vh-adlc@vhco-tools
```

Start a new session in your project and invoke `vh-adlc` or a named operation.
The CLI keeps its own installation profile; installation in another client does
not establish that this profile has the plugin.

## Claude Code CLI

Run in a terminal:

```sh
claude plugin marketplace add michielvha/vh-adlc
claude plugin install vh-adlc@vhco-tools
```

Inside a Claude Code session, the equivalents are:

```text
/plugin marketplace add michielvha/vh-adlc
/plugin install vh-adlc@vhco-tools
```

Type `/vh-adlc` and choose an operation from the suggestions.

## Feature reservations

Repository owners can opt in to a shared Git reservation for feature writing after preparing
their remote. See [reserve a feature while you work](../user-guides/workflows.md#reserve-a-feature-while-you-work)
for the start, resume and handoff behavior, and the
[setup procedure](../../plugins/vh-adlc/references/authority.md#reservation-adoption)
for adoption and rollback.

## Antigravity

Install the [Antigravity CLI](https://antigravity.google/docs/cli/install/) (`agy`), for example on macOS with Homebrew (`brew install --cask antigravity-cli`) or the official installer script (`curl -fsSL https://antigravity.google/cli/install.sh | bash`), then install vh-adlc globally:

```sh
agy plugin install https://github.com/michielvha/vh-adlc/tree/main/plugins/vh-adlc
```

This installs the plugin from `main` into `~/.gemini/config/plugins/vh-adlc`, which is shared across the Antigravity App, Antigravity CLI, and Antigravity IDE. Without `agy`, you can copy or symlink `plugins/vh-adlc` into `~/.gemini/config/plugins/vh-adlc` (global) or `<project>/.agents/plugins/vh-adlc` (workspace only).

Confirm the plugin is loaded in the Antigravity App under **Customizations > Installed** or with `agy plugin list`. Start a new conversation in your project and invoke an operation by slash command (such as `/vh-adlc` or `/vh-adlc-spec`), or describe the work in plain text:

```text
Use vh-adlc to diagnose this failure; report only.
```

Independent reviews run through Antigravity's generic subagent fallback reading the bundled reviewer instructions, with procedural isolation. See [compatibility](../reference/compatibility.md#support-matrix) for tested versions and details.

## What the plugin installs

The package's twenty-five skills include the generic `vh-adlc` entry,
eleven engineering operations and ten content operations. `vh-adlc-blog` drafts articles and promotion
copy, `vh-adlc-diagram` draws architecture diagrams, `vh-adlc-docs-impact` reviews
docs affected by a change, `vh-adlc-docs-drift` audits a documentation corpus,
`vh-adlc-docs-truth` reviews factual claims, `vh-adlc-retro` runs session retrospectives, `vh-adlc-seo` assesses website search readiness,
`vh-adlc-handoff` returns a Markdown note for continuing a task in a fresh session,
`vh-adlc-deep-dive` provides an optional visual learning conversation about a technical topic, and
`vh-adlc-scout` compares an outside source with your project. Scout uses Bun, Git and an authenticated `gh`.
The remaining skills are the one coordination operation, `vh-adlc-orchestrate`,
`vh-adlc-jobs` for the list of [agent jobs](../user-guides/agent-jobs.md) and `vh-adlc-clean` for host cleanup. The package includes
separate feature-reviewer, prose-editor and SEO assessor definitions. Its first operation
that needs the binary uses the [installer](../../plugins/vh-adlc/scripts/ensure-vh-adlc.sh) to fetch the
binary version in [vh-adlc.lock.json](../../plugins/vh-adlc/vh-adlc.lock.json).
It verifies the archive and binary hashes before execution and writes downloads
only to your user cache. An SEO assessment never downloads the binary or a convention page. When one is
not cached, it stops and gives you the setup commands.
Release binaries cover Linux and macOS on amd64 and arm64.

An operation that uses the pinned conventions may ask permission to read the installed plugin's references
and its pinned public documentation cache. The plugin uses your repository's
engineering conventions pin when present, otherwise its
[own pin](../../plugins/vh-adlc/knowledge.md).

Shared triage uses Bun for its packaged helpers, Git for source verification, and the GitHub CLI
(`gh`) for its GitHub adapter. Authenticate that CLI for the intended repository using your normal
account setup before running triage; the plugin does not provision credentials or switch accounts.
Every published triage verdict and local assessment patch also needs the [managed verification controller](../../plugins/vh-adlc/references/triage-boundary.md),
which currently requires Linux, Bubblewrap, `flock` from util-linux and an authenticated supported CLI.
The shared procedure and stream protocol remain independent of the harness; other host integrations
must enforce the same boundary and pass their own tests. Missing confinement leaves closure execution and all assessment writes
unavailable; local reports remain available. Another read adapter must preserve the pagination and error contract. Shared dependency and security maintenance also requires Bun, Git and an authenticated `gh`.
Its [settings](../../plugins/vh-adlc/references/maintenance-settings.md) are optional;
project topology, verification commands and delivery policies stay in the consumer.
Triage and maintenance settings are YAML files, `.vh-adlc/triage.yaml` and `.vh-adlc/maintenance.yaml`.
`vh-adlc-maintenance` is available from plugin 0.6.0. A repository with a triage or maintenance
settings file needs plugin 0.7.0 or later, because earlier releases do not read these files and run on
their defaults. Missing `vh-adlc-maintenance` is an installation blocker; do not reconstruct it from a legacy
local agent.
Maintenance uses an agent procedure with observed evidence, rather than triage's
managed publication controller. The other feature operations continue to use the
verified binary without requiring Bun.

When you adopt vh-adlc in a repository, bring it to the standard issue labels with the labels helper
from plugin 0.19.0: run its `plan`, review the writes and approve the digest before `apply`. The helper
needs Bun and an authenticated `gh`; see [Issue labels](../user-guides/workflows.md#issue-labels).

Persistent codebase audit requires plugin 0.8.0+, Bun and Git. Create the
[audit settings and project procedure](../../plugins/vh-adlc/references/audit-settings.md) in the
consumer repository before running its helpers. Use `.vh-adlc/audit.yaml`, declare the required language
pages in `knowledge_pages`, then explicitly cache the locked binary and the complete normalized docs
page set. Audit entry always uses offline bootstrap and knowledge; missing caches stop at setup. The example supplies new files; no existing personal
configuration is assumed. The operation uses artifact-backed agent verification. It does not inherit
triage's controller, provision credentials or grant remote effects merely by being installed.

The other marketplace plugins install separately. Bun is required for the
GitHub App registration scripts; installing vh-adlc does not install those scripts
or auth-refresh.

## Optional Session Cockpit

Install **vh-adlc-cockpit** from the **vhco-tools** marketplace in the desktop app you use. In Claude Code, start a local session in the Code tab after installation, then select `/session-cockpit`. In Codex, open the Session Cockpit skill and copy the current chat's deep link. Use a signed vh-adlc release with `vh-adlc cockpit --help` available, then open the launcher's printed address in the built-in Browser.

The cockpit starts in Observe. The desktop adapters show telemetry and manual compaction guidance while automatic actions remain unavailable. For the Codex live-activity setup, generate the project hook definitions with `vh-adlc cockpit --events-dir <private-directory> hooks-config` and review them in Codex before enabling them.

Remove **vh-adlc-cockpit** from the same marketplace to remove the optional pane. Stop any open Codex launcher and remove the cockpit recorder entries you added to the project. The core **vh-adlc** plugin has a separate installation.

## Hooks

The plugin brings three hooks: commands that your client runs by itself. They clean up [work items](../concepts/orchestration.md#work-items) after a merge
and remind an agent that forgot. They need [Bun](https://bun.sh/) on the `PATH` and do nothing without it.

| When | What runs |
| --- | --- |
| A chat starts | In a linked worktree, the chat is told which work item it is in. A worktree without a record gets one, if the repository uses work items. Then the cleanup starts in the background |
| A shell command with `gh pr merge` or `git push` has run | The cleanup starts in the background, also on the other hosts you listed. After any other shell command the hook ends at once, without starting Bun |
| A chat ends its turn | If finished work is left that this chat is responsible for, the chat is asked once to end it. Otherwise the cleanup starts in the background |

The cleanup is `finish --ready`. It handles only items of the same responsible chat, and only when their work is proven merged. A worktree
that the client made for a chat also ends when that chat is archived and its commit is on the default branch. The cleanup then archives their
Codex chats, runs the `remove` commands of the settings, and deletes the worktree and the branch, on GitHub too. It keeps anything with changed files,
unmerged commits or a running process, and anything it cannot prove to be the item's own. `~/.local/state/vh-adlc/items/hook.log` holds what it did.

On Linux, the hooks for the start of a chat and the end of a turn also start the [host cleanup](#host-cleanup) in the background when it is due.

A repository without `.vh-adlc/items.yaml` on its default branch has no work items, so the hooks change nothing there.
They still run. On a Linux host, the hook after a shell command took 7.5 ms at the median, of which 3 ms is starting a shell, and about 40 ms when the
command or its output holds "push" or "merge". At the start of a chat and the end of a turn it is about 40 ms too.

A hook that fails changes nothing for the agent: it still gets the result of its command. A hook that hangs is stopped after 10 seconds, and the agent
waits that long.

- **Claude Code** runs them once the plugin is installed.
- **Codex** skips them until you trust them. Open Codex, type `/hooks`, read the three commands of **vh-adlc** and press `t` to trust them. Codex asks
  again after each update of the plugin, because its files changed. Codex 0.179.0 loads the hooks; 0.172.0 does not.

To switch them off:

- **For one repository**: do not add `.vh-adlc/items.yaml`. If it is there already, end the items first, then remove the file.
- **In Claude Code**: set `"disableAllHooks": true` in `~/.claude/settings.json`. This stops the hooks of every plugin; Claude Code has no switch for one hook.
- **In Codex**: do not trust them, or disable them in `/hooks`.

Without the hooks, the agent runs `finish --ready --hosts` after a merge itself.

The automated tests of the hooks and the work item commands run on Linux and macOS. By hand they were tried on Linux only.

To check, ask `Use vh-adlc-orchestrate to show the status`. It says when Codex skips the hooks. Other clients have no hooks from this plugin, so
there the agent runs the cleanup itself after a merge.

## Host cleanup

On a Linux host, `vh-adlc clean` runs by itself once you have started or adopted a [work item](../concepts/orchestration.md#work-items) there.
The hooks start it in the background, and no chat waits for it. You need no setting.

| What goes | How often | Where |
| --- | --- | --- |
| Entries of the Go build cache that nobody used for a day | Once a day | The host |
| Old, unused folders that `.vh-adlc/cleanup.yaml` names, and Go's own in `/tmp` | Every 6 hours | Each checkout where you started or adopted a work item, if the file is on its default branch |

Nobody looks first. Content of a folder that a rule names is lost when it is old enough, and Go builds again what went from its cache. Docker
images, and entries beside a repository, never go by this.

Ask `Use vh-adlc-orchestrate to show the status` to see what went and how large the caches of other languages are. The cleanup uses the
binary that belongs to the plugin and downloads nothing. If that binary is not on the host, the status shows `no-binary` with the command
that installs it.

To switch it off:

- **The Go build cache**: write `go: off` in `~/.config/vh-adlc/caches.yaml` on that host.
- **The folders of one repository**: leave out `.vh-adlc/cleanup.yaml`.
- **Everything**: [switch the hooks off](#hooks).

[Free disk space](../user-guides/configuring-a-repository.md#free-disk-space) says what frees the most.

### Cleanup on request

`vh-adlc-clean` is for when you ask for cleanup. It calls `vh-adlc` from the shell's `PATH`, which the installer does not
change. After each plugin update that moves the lock, install the locked binary
once, on Linux, from the installed plugin's directory:

```sh
sudo install -m 755 "$(bash <plugin directory>/scripts/ensure-vh-adlc.sh)" /usr/local/bin/vh-adlc
```

Install [kind](https://kind.sigs.k8s.io/) the same way if a project's manifest
names kind clusters. Then add one allow rule for each client, in user scope, so
any session can run the operation without a prompt:

- Claude Code, in `~/.claude/settings.json`:
  `"permissions": {"allow": ["Bash(vh-adlc clean *)"]}`
- Codex, in `~/.codex/rules/default.rules`:
  `prefix_rule(pattern=["vh-adlc", "clean"], decision="allow")`

The rule also allows `--compose`, `--kind` and `--siblings`; the operation adds the
first two only when you ask for the corresponding flag, and `--siblings` when you ask
for cleanup. A command other than `vh-adlc clean`, such as `rm`, still goes to the
client's own approval.

Continue with [your first feature](first-feature.md). For an existing installation,
see [updating and uninstalling](../user-guides/managing-plugins.md).

## Standalone documentation checking

Install Bun, Git and Bash first. Resolve your actual installed vh-adlc directory
from the native installer; do not assume another machine's cache location.
Prepare the locked binary explicitly with:

```sh
export BUN_RUNTIME_TRANSPILER_CACHE_PATH=0
bash <installed-plugin>/scripts/ensure-vh-adlc.sh
bun <installed-plugin>/scripts/docs-impact/cli.ts roots --repo <project>
bun <installed-plugin>/scripts/docs-impact/cli.ts check --repo <project> --docs-root docs --path src/example.ts
```

The checker itself runs offline, writes no index and needs no active agent.
Create leading Markdown frontmatter with a `covers` list for the code the doc
describes; the [complete example](../../plugins/vh-adlc/examples/docs-impact/README.md)
shows new files and expected outcomes. Select changed doc metadata separately with
`--metadata-path`; otherwise committed HEAD is assessed. Missing binary/setup,
roots or malformed metadata return `incomplete` and exit 2.

For Stackweaver's compatibility wrapper, export `VH_ADLC_PLUGIN_ROOT` to that
actual installed directory before starting terminal, hook or agent sessions.
CI uses the same variable and verified installed payload. Refresh its value
when a marketplace upgrade relocates the install. Missing setup reports exit 2;
there is no cache-path guessing. Existing callers retain their path/stdin arguments.

Projects coordination also uses Bun, Git and your authenticated GitHub CLI. It needs separate Projects
scope and an explicit board/repository configuration; see the [Projects reference](../../plugins/vh-adlc/references/projects.md).

<a name="standalone-documentation-drift-candidate"></a>

## Standalone documentation drift

Verify that the selected installed payload contains `vh-adlc-docs-drift` and
its packaged helpers. Resolve its actual plugin directory and check the
[current acceptance record](../reference/compatibility.md#shared-documentation-drift)
before migration. The shared procedure works from consumer-owned settings and
source. Create those new files through the [greenfield example](../../plugins/vh-adlc/examples/docs-drift/README.md)
and [settings reference](../../plugins/vh-adlc/references/docs-drift-settings.md).

Use Bun 1.4.4, Git and Bash, plus the configured scanner's runtime. The included
example scanner requires Node. Prepare the locked verified binary through the
installed plugin's `scripts/ensure-vh-adlc.sh`, resolve the required knowledge
pages, and select a clean committed source. Choose a fresh external run
directory outside all checkouts and Git directories. The helper creates and owns it.

```text
bun <installed-plugin>/scripts/docs-drift/cli.ts scan --repo <project> \
  --source <full-commit> --run-dir <new-private-external-directory>
```

`scan` returns its collection result. Findings still need source-based assessment.
Missing prerequisites or incomplete collection return `incomplete` and exit 2.
Full audit and resolution use the shared skill and their independently reviewed
bound inputs. Configure ordinary installed client commands, full worker/reviewer models and
observed native identities during authorized runtime setup. Keep
credentials in the consumer's normal provisioning system.

Keep the original run directory and its recorded evidence through pending delivery.
Recovery effects use an explicitly selected ordinary install or released-source
checkout matching the original component binding. After an upgrade, the current
helper can inspect the pending record and report its original-release handoff.
Follow [recovery](../../plugins/vh-adlc/references/docs-drift-review.md) for exact
resume, acknowledgement and lease rules. Each host needs its own installation
and required native checks before replacing its legacy publishing route.
