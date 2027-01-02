---
title: "Agents and roles"
description: "The people, sessions, packaged agents and loop roles in vh-adlc, and where each role runs."
nav_order: 2
---

# Agents and roles

Three layers decide who does what: the people and sessions taking part, the agents the plugin ships,
and the loop roles a repository routes to a host or an external CLI.

## People and sessions

| Who | Does | Never does |
| --- | --- | --- |
| You, the owner | Answer open questions, accept scope, ask to ship, approve merges, releases and destructive actions | Not applicable |
| The working session | Runs an operation: spec, tasks, implement, ship and the rest | Review its own work and call it independent |
| The orchestrator | Starts, steers and closes sub-sessions; keeps the ledger | Change a feature status or write a claimed feature document |
| A sub-session | Runs one work item's operations in its own worktree | Write the ledger; it reports to the orchestrator |

## Packaged agents

The plugin ships three agent definitions under [plugins/vh-adlc/agents](../../plugins/vh-adlc/agents/).
Each runs in a separate context. None names a model; the host or the loop settings decide that.

| Agent | Used by | Tools | Job |
| --- | --- | --- | --- |
| `vh-adlc-reviewer` | `vh-adlc-spec review`, `vh-adlc-review` | Read, search and shell; no edit or write | Reviews one feature document or its implementation at one exact commit and returns records in a fixed format. Starts its reply with `MODEL: <id>`. |
| `vh-adlc-blog-editor` | `vh-adlc-blog` | Read and search only | Compares a draft with its sources and the author's voice, proposes the smallest repairs and separates factual or meaning problems. Never rewrites or publishes. |
| `vh-adlc-seo` | `vh-adlc-seo` | Read, search, shell, web search, web fetch, write to the run directory | Assesses a website from free sources and listed exports. Never calls a paid API or publishes. |

Hosts that do not register a packaged agent can still run it: the operation dispatches a generic
subagent that reads the same definition file. When neither works, the review stays pending.

## Loop roles and routes

A repository can route each of the feature loop's four roles, and the reviewer of bounded maintenance, in
`.vh-adlc/loop.yaml`. Without the file, every role runs on the host with its default model.

| Loop role | Operations | Routes allowed |
| --- | --- | --- |
| `author` | spec authoring, tasks, investigate | `host` |
| `implementer` | implement, ship | `host` |
| `spec_reviewer` | spec review | `host` or `command` |
| `implementation_reviewer` | implementation review | `host` or `command` |
| `maintenance_reviewer` | maintenance review | `host` or `command` |

Resume takes the route of the operation it continues. A role without an entry runs on the host. `maintenance_reviewer`
does not follow `implementation_reviewer`, so maintenance reviews go to a CLI only when it has an entry of its own. It
needs plugin 0.78.0; an older plugin refuses settings that name it.

The default branch decides all three reviewer roles, whatever the reviewed commit or your working tree says. So a change to the
reviewer counts from its merge, for every branch. The
[loop settings reference](../../plugins/vh-adlc/references/loop-settings.md#roles) says which branch that is and what happens
when it can't be read.

- **`host`** runs the role in the current client, Claude Code or Codex, with an optional requested model.
- **`command`** runs the reviewer through an external CLI, such as the Codex CLI. Only the three reviewer
  roles accept it, so the author and the reviewer can be different models from different vendors.

```mermaid
flowchart LR
  subgraph host [Host client, for example Claude Code]
    author[author<br/>spec, tasks, investigate]
    impl[implementer<br/>implement, ship]
    maint[bounded maintenance]
  end
  subgraph cmd [External CLI, for example Codex]
    sr[spec_reviewer]
    ir[implementation_reviewer]
    mr[maintenance_reviewer]
  end
  author -->|commit X| sr
  sr -->|records| author
  impl -->|commit Y| ir
  ir -->|verdicts| impl
  maint -->|commit Z, record| mr
  mr -->|findings| maint
  sr -.read-only export of X.- export[(Export)]
  ir -.private clone of Y.- clone[(Clone)]
  mr -.private clone of Z.- clone
```

A command-route review runs against a copy, never your working tree:

- a spec review reads a read-only export of the commit;
- an implementation or maintenance review runs in a private clone, where it may run tests;
- the CLI gets only an allowlisted environment, not the session's credentials;
- on Linux it runs in its own PID namespace, and on macOS under a `sandbox-exec` write profile;
- afterwards the worktree and the clone must be unchanged, apart from declared scratch paths, and so must the repository's
  [local Git configuration and hooks](../../plugins/vh-adlc/references/loop-settings.md#what-the-check-after-a-review-covers).

If any of that fails, or the reply's model does not match the one requested, the review stays pending.
[Configuring a repository](../user-guides/configuring-a-repository.md#route-a-reviewer-to-another-cli)
shows a working example.

## Model identity

| Situation | What the Review Log records |
| --- | --- |
| No model named | The model the reviewer reports, or `unknown` with a note that identity was not attested |
| A model named, and the reviewer reports it | That model |
| A model named, and the reviewer reports another or `unknown` | Nothing; the review stays pending |

With `model_attestation: codex-session`, a command route reads the served model from Codex's own session
log instead of the reviewer's self-report.
