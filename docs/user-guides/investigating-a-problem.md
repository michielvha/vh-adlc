---
title: "Investigate a problem"
description: "Ask for a diagnosis, read the verdict and decide what happens next, without the agent changing your code."
nav_order: 3
---

# Investigate a problem

Use `vh-adlc-investigate` when you need to know why something happens, or whether an idea is worth adopting.
It measures your live code and reports. It never fixes, commits code or ships.

## 1. Describe the case

Give it an issue, a failing test, a question or a document:

```text
/vh-adlc:vh-adlc-investigate The nightly import skips the last file. Find out why.
/vh-adlc:vh-adlc-investigate https://github.com/OWNER/REPO/issues/42
/vh-adlc:vh-adlc-investigate Should we replace our own retry code with the standard library?
```

In Codex, pick the same operation from the plugin's skills. Say what you already know and what you have ruled
out. Say `report only` if you want no document written.

## 2. Read the report

The agent runs commands, reads the code at an exact revision and tries to reproduce the failure. The report keeps
four things apart:

| Part | How far you can trust it |
| --- | --- |
| Measured facts | Each names the command, or the file and line, so you can check it. |
| Observations from sources | Each has a link. |
| Hypotheses | Not proven. The report says which are still open. |
| Decisions | What was chosen, and by whom. |

When a fix is in view, the report also states the harm and the simplest alternative. Read those two first: they
often show that a small change is enough.

## 3. Act on the verdict

| Verdict | What it means | Your next step |
| --- | --- | --- |
| Act now | The harm justifies the work. | Ask for the fix. A wider change starts with [a spec](../get-started/first-feature.md). |
| Track | Not now. The report names what would change that. | Ask for an issue if you want to be reminded. |
| Reject | Not worth doing. | Nothing. Keep the findings if the question may come back. |

## Keep the findings

By default the report stays in the conversation. To save it, ask `Write the findings to a document`. The agent
extends an existing document on the same case before it starts a new one.

To write a document every time, set this in `.vh-adlc/loop.yaml`:

```yaml
schema_version: 1
findings_document: always
```

To file an issue, ask for one. The agent shows the title, body and [labels](workflows.md#issue-labels) and
creates it only after you approve them.

## If it gets stuck

| You see | Do this |
| --- | --- |
| The failure could not be reproduced | Give the exact command, input and environment in which you saw it. |
| `deterministic checks unavailable` | The binary could not be fetched. The investigation still runs, because it changes no status. |
| A warning that the plugin is stale | Start a new session, so it runs the plugin version you have installed. |

See the [operation's reference](../reference/operations.md#vh-adlc-investigate).
