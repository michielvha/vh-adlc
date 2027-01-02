<div align="center">

<img src="docs/assets/vhco.png" alt="VH & Co" width="130" />

# vh-adlc

A development workflow for coding agents, from first question to reviewed pull request.

[![CI](https://github.com/michielvha/vh-adlc/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/michielvha/vh-adlc/actions/workflows/ci.yml)
[![Release](https://github.com/michielvha/vh-adlc/actions/workflows/release.yml/badge.svg)](https://github.com/michielvha/vh-adlc/actions/workflows/release.yml)
[![Latest binary release](https://img.shields.io/github/v/release/michielvha/vh-adlc?sort=semver&label=binary)](https://github.com/michielvha/vh-adlc/releases/latest)
[![Documentation](https://img.shields.io/badge/docs-get_started-06b6d4)](docs/README.md)

[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-d97757?logo=claude&logoColor=white)](docs/get-started/installation.md#claude-code-cli)
[![Codex plugin](https://img.shields.io/badge/Codex-plugin-5b7fff)](docs/get-started/installation.md#codex-cli)
[![Agent Skills format](https://img.shields.io/badge/Agent%20Skills-format-2e9d6e)](docs/reference/compatibility.md#support-matrix)

[Get started](docs/get-started/installation.md) · [Documentation](docs/README.md) · [Compatibility](docs/reference/compatibility.md) · [Contributing](CONTRIBUTING.md)

</div>

vh-adlc is a plugin that gives coding agents in Codex, Claude Code and VS Code Local chat a fixed way
to work. Describe the work, or choose one of its 25 operations yourself.

For a feature, one Markdown document holds the spec, the plan, the evidence and every review. A small Go
binary checks that document before each status change. Independent reviewers check the spec and the
code. The agent runs the workflow; you accept the scope and decide when to ship and merge.

```mermaid
flowchart TB
  subgraph before [Before you accept]
    direction LR
    spec[Spec] --> review1[Spec review] --> accept{You accept}
  end
  subgraph after [After you accept]
    direction LR
    tasks[Tasks] --> impl[Implement] --> review2[Implementation review] --> ship[Ship a PR] --> merge{You merge}
  end
  before --> after
```

## What it does

| Area | Operations |
| --- | --- |
| Build features | Spec, tasks, implement, review and ship, with [binary-checked gates](docs/concepts/statuses-and-gates.md) and independent reviews. |
| Diagnose | Investigate a failure or question against the live code and report, without fixing. |
| Learn from others | Share a link or screenshot and get a [verdict against your project](docs/user-guides/workflows.md#learn-from-an-outside-source), with a kept record. |
| Look after a codebase | Triage a backlog, with [each published verdict proven in the confined controller](plugins/vh-adlc/references/triage-boundary.md), sweep [dependencies and security alerts](docs/user-guides/workflows.md#dependency-and-security-maintenance), keep a [persistent finding ledger](docs/user-guides/workflows.md#persistent-codebase-audit). |
| Keep docs true | Find the docs a change affects, verify claims, and audit a whole corpus for drift with [`vh-adlc-docs-drift`](plugins/vh-adlc/references/docs-drift.md). |
| Write and draw | Draft articles and product copy, author architecture diagrams, assess a site's SEO. |
| Run many sessions | [Orchestrate](docs/concepts/orchestration.md) a workstream of sub-sessions, hand off a session, run a retrospective, and [free the space](docs/user-guides/workflows.md#host-cleanup) that killed runs left behind. |

The [operations reference](docs/reference/operations.md) covers each one.

## Get started

### Codex desktop

Open **Plugins** in the **Local** environment, choose **Add > Add a marketplace**,
and enter `michielvha/vh-adlc`. Install **vh-adlc** from **vhco-tools** under
**Personal**, then start a new local chat in your project.

Select `@vh-adlc` and describe the work:

```text
Use vh-adlc to diagnose this test failure; report only.
```

### Claude Code

```sh
claude plugin marketplace add michielvha/vh-adlc
claude plugin install vh-adlc@vhco-tools
```

Describe the work with `Use vh-adlc`, or choose an operation such as
`/vh-adlc:vh-adlc-spec` to describe a feature.

See [installation](docs/get-started/installation.md) for desktop and VS Code
instructions, then follow [your first feature](docs/get-started/first-feature.md).
Host coverage varies by plugin version and operation; check
[compatibility](docs/reference/compatibility.md) before choosing a client.

## Find your way

| I want to | Read |
| --- | --- |
| Build a feature from spec to PR | [Your first feature](docs/get-started/first-feature.md) |
| Understand how the loop works | [Concepts](docs/concepts/README.md) |
| Pick the right operation | [Operations](docs/reference/operations.md) and [workflows](docs/user-guides/workflows.md) |
| Set it up for my repository | [Configuring a repository](docs/user-guides/configuring-a-repository.md) |
| Know which agent reviews and where | [Agents and roles](docs/reference/agents-and-roles.md) |
| Update or remove the plugin | [Managing plugins](docs/user-guides/managing-plugins.md) |
| Check which hosts have been tested | [Compatibility](docs/reference/compatibility.md) |
| Use the binary directly | [CLI reference](docs/reference/cli.md) |
| Check a download's signature | [Verifying releases](docs/security/verifying-releases.md) |

## Also in vhco-tools

This repository hosts the **vhco-tools** marketplace. Each plugin installs separately.

| Plugin | Purpose |
| --- | --- |
| `vh-adlc` | Development workflows, feature gates, and independent reviews. |
| `vh-adlc-cockpit` | Show the current chat's context, cache and child activity beside the conversation, read-only. |
| `remote-gui` | Share local apps through private tailnet links and hand a fresh browser to the human. |
| `paseo-hosts` | Onboard Linux servers as SSH-only Paseo daemons and link the Paseo desktop app to them. |
| `auth-refresh` | Check and restore local SSO identities in isolated account lanes. |
| `github-app-registration` | Register GitHub Apps and save their credentials locally. |
| `codex-qr-pairing` | Generate a fresh QR code for pairing with this Codex host. |

See the [marketplace guide](docs/reference/marketplace.md) for availability and installation.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout and local checks.
Run `bun test tests/vh-adlc --parallel --timeout 60000` for the full plugin suite.
Report bugs and suggest improvements in [GitHub Issues](https://github.com/michielvha/vh-adlc/issues).

Maintained by [VH & Co](https://vhco.pro).
