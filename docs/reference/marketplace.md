---
title: "The vhco-tools marketplace"
description: "The plugins in the vhco-tools marketplace and how to install each one."
nav_order: 5
---

# The vhco-tools marketplace

The repository is named **vh-adlc**; its marketplace is named **vhco-tools**.
Adding the marketplace makes its plugins discoverable. Install each plugin you
want separately.

## Plugins

| Plugin | Purpose | Availability |
| --- | --- | --- |
| `vh-adlc` | Lifecycle intake, persistent codebase audit, dependency/security maintenance, article/promotion drafts and a spec-driven feature loop. | Codex and Claude catalogs. See [installation](../get-started/installation.md). |
| `vh-adlc-cockpit` | Show the current chat's context, cache and child activity beside the conversation, read-only. | Codex and Claude catalogs, for their desktop apps. See [Session Cockpit setup](../get-started/installation.md#optional-session-cockpit) and [tested hosts](compatibility.md#session-cockpit). |
| `remote-gui` | Private tailnet links, human-controlled sign-in, confirmed hand-back to an agent, owner-initiated clipboard controls and opt-in reusable browser profiles. | Codex and Claude catalogs; Linux amd64 runtime. See [setup and remote activation](../../plugins/remote-gui/README.md). Native-host and second-device acceptance remain separate checks. |
| `paseo-hosts` | Onboard Linux servers as SSH-only Paseo daemons, link the Paseo desktop app on Macs and Windows PCs to them, and unlink or remove them again. | Codex and Claude catalogs; the operator host needs Go, Node and npm. See [setup and terms](../../plugins/paseo-hosts/README.md). |
| `auth-refresh` | Check and restore local SSO identities in isolated account lanes, with Claude Remote Control phone notifications. | Codex and Claude catalogs; source lives in [auth-refresh](https://github.com/michielvha/auth-refresh). |
| `github-app-registration` | Register a GitHub App through its manifest flow, save credentials locally with mode 0600, and export them to project files. | Claude catalog (also validates on Antigravity; not in the Codex catalog). The scripts require [Bun](https://bun.sh). |
| `codex-qr-pairing` | Generate a fresh QR code for pairing with this Codex host. | Codex and Claude catalogs. Requires a signed-in Codex host with Remote Control running and `qrencode`. |

The [Codex catalog](../../.agents/plugins/marketplace.json) and
[Claude catalog](../../.claude-plugin/marketplace.json) define package sources.
Both pin auth-refresh to the same component commit.

## Documentation truth review

`vh-adlc-docs-truth` is included in vh-adlc 0.27.0. Install or update
`vh-adlc@vhco-tools` through your client's ordinary marketplace commands.
Check that the installed version exposes the skill before replacing an existing
project command. Start with the [runnable example](../../plugins/vh-adlc/examples/docs-truth/README.md)
and [workflow guide](../user-guides/workflows.md#documentation-truth-review).
Project selection, verification history and approval for local changes belong
to the repository using the skill.

## Session retrospective

`vh-adlc-retro` is included in vh-adlc 0.45.0. At the end of a session, ask for a retrospective; the
skill reviews that conversation, shows you a ranked report in chat, and saves a small recurrence record
in a per-user folder outside the checkout, one per repository. Tell it which proposals you applied or
declined, and after your yes to the plan it shows, it records each decision beside the records; ask how
useful the retro has been to see the counts and what came back. On Codex CLI, `save` and `adopt` need write
access to that folder. See the
[workflow guide](../user-guides/workflows.md) and [compatibility](compatibility.md).

## Persistent audit

`vh-adlc-audit` is included from plugin 0.8.0. It keeps persistent findings, re-verification and
selected repairs portable while consumers retain their ledgers and operating rules. Actual Codex
and Claude CLI marketplace fresh installs, upgrades from 0.7.0 and reinstalls passed at published
source `afb0c4b84ad0c013614f404bcfea7d12ee9eca78` before Stackweaver adoption. A new adopter must
verify its own installed version, project policy and migration preflight. Configure `.vh-adlc/audit.yaml`
using the [audit settings reference](../../plugins/vh-adlc/references/audit-settings.md). See the [audit workflow](../user-guides/workflows.md#persistent-codebase-audit)
and [acceptance limits](compatibility.md#persistent-codebase-audit).

## Shared maintenance

The `vh-adlc-maintenance` operation is included in vh-adlc from plugin 0.6.0;
it is not a separate marketplace plugin. Update the client installation and
verify its version and operation discovery before replacing a local entry.
Project-specific maintenance policy and scope remain in the consuming repository.
See [maintenance workflow](../user-guides/workflows.md#dependency-and-security-maintenance).

For a migration, validate an exact candidate in isolated profiles first, then
repeat installation and installed-helper checks against the published marketplace.
A local catalog or copied skill is insufficient for consumer cutover. The packaged
adoption preflight checks the exact shared/consumer targets, version, payload,
native-host receipts and paired review. It treats receipts as operator attestations;
it neither publishes the feature nor authorizes a consumer merge.

## codex-qr-pairing

After adding this marketplace, install **codex-qr-pairing** from **vhco-tools**.
The CLI equivalents are:

```sh
codex plugin add codex-qr-pairing@vhco-tools
```

```sh
claude plugin install codex-qr-pairing@vhco-tools
```

Start a new chat and ask: `Use codex-qr-pairing to generate a pairing QR code`.
The [pairing skill](../../plugins/codex-qr-pairing/skills/codex-qr-pairing/SKILL.md)
generates a fresh token and displays the full pairing URL as a QR image. Scan it
with your phone's Camera app, then complete setup in ChatGPT. Run the skill on
the host whose sessions you want to access. The QR flow has been tested with a
phone; desktop clients can use their own connection setup and manual-code flow.

## auth-refresh

After adding this marketplace, select **auth-refresh** from **vhco-tools** in
Codex, or install it in Claude Code:

```sh
claude plugin install auth-refresh@vhco-tools
```

The optional Codex CLI command is `codex plugin add auth-refresh@vhco-tools`.
It can also be installed independently from its own repository. Its source and
runtime releases are public; fetching them does not require GitHub credentials.

For provider setup and day-to-day use, read the
[auth-refresh documentation](https://github.com/michielvha/auth-refresh#readme).
Before migrating an existing setup, check the
[acceptance results and Linux-host handoff](../specs/portable-auth-refresh.md).
Some phone MFA and live-provider acceptance checks remain outstanding.

## github-app-registration

Install in a Claude Code session:

```text
/plugin marketplace add michielvha/vh-adlc
/plugin install github-app-registration@vhco-tools
```

Ask the plugin to register a GitHub App and provide the owner, permissions, and
callback requirements. You review and confirm registration and installation on
GitHub yourself. The manifest flow creates a new App; it cannot modify an
existing one.

Read the [registration workflow](../../plugins/github-app-registration/skills/github-app-registration/SKILL.md)
for configuration, credential storage, and export options.

## Documentation impact setup after installation

The portable docs-impact checker uses the installed vh-adlc payload, Bun, Git,
Bash and its locked verified binary. Follow [standalone setup](../get-started/installation.md#standalone-documentation-checking)
after a fresh install or upgrade; checking never downloads missing prerequisites.
A consumer compatibility wrapper can use `VH_ADLC_PLUGIN_ROOT` exported before
sessions start. Point it to the actual installed plugin directory and refresh it
when the installer changes the location. A local source copy is not marketplace
installation evidence.

## Documentation drift

`vh-adlc-docs-drift` is part of the shared vh-adlc package from plugin version 0.26.0. Install or
upgrade **vh-adlc** through the client you use, then verify that installation's
source/version, skill discovery and packaged helpers before adoption. Its
[greenfield example](../../plugins/vh-adlc/examples/docs-drift/README.md) creates a
new staged consumer with actual credential-free local collection.

Keep scanner policy, documentation rules, feedback, generators, schedules and
publication permissions in the consumer. A staged collection result supplies
its observed local evidence. Published marketplace installation, installed
worker/reviewer/forwarded entry, hosted advisory/history, paired migration and
cutover/rollback results remain separate acceptance steps. Follow the
[setup reference](../../plugins/vh-adlc/references/docs-drift-settings.md) and
[current capability record](compatibility.md#shared-documentation-drift).

## Architecture diagram skill

`vh-adlc-diagram` is included in the shared marketplace package from plugin version 0.23.0. The [workflow](../user-guides/workflows.md#architecture-diagrams) lists the local renderer and asset prerequisites.
