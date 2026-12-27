---
title: "Triage a backlog"
description: "Check open issues against the code, get a ranked list of ready work, and approve the exact tracker changes you want."
nav_order: 4
---

# Triage a backlog

`vh-adlc-triage` checks your GitHub issues against the code and saves a report. It changes nothing on GitHub until
you approve an exact list of changes, and it never implements the issues it ranks.

You need [Bun](https://bun.sh), Git, and the GitHub CLI signed in to the repository.

## 1. Choose a mode

| You want | Ask for |
| --- | --- |
| A check of the whole backlog, with ready work ranked | `sweep` |
| A short list of what to do next | `next` |
| A check of issues that may be finished | `close` |
| A check of old issues, by default 90 days or older | `stale` |
| A check of the issues you name | `ids`, with the numbers |

```text
/vh-adlc:vh-adlc-triage next
/vh-adlc:vh-adlc-triage ids 12, 34
```

## 2. Read the report

The report is a local file, by default under `.vh-adlc/reports/triage/`, and it is not committed. Each issue has
one of these results:

| Result | Meaning |
| --- | --- |
| Resolved | The code does what the issue asks. A second pass looked for the strongest argument against that. |
| Partial | Some of it is done. The report says what remains. |
| Open | The work is still to be done. |
| Blocked | It waits for something the report names and has checked. |
| Obsolete | The scope was removed or replaced. |
| Duplicate | Another open issue covers all of it. |
| Unverified | The evidence was incomplete. The report says what was missing. |

A closed pull request or an old issue proves nothing by itself. If GitHub could not be read completely, the report
says so and proposes no closures.

## 3. Approve the changes you want

Ask for the changes, for example `Propose closing the resolved ones`. The agent shows every comment, label and
closure exactly as it will appear. You approve all of them or name the ones you want:

```text
Approve comment-12 and close-12. Leave the rest.
```

A changed text or changed evidence needs a new approval. After the run, the agent lists what succeeded, failed or
was held back.

> **Closures need extra proof.** Closing an issue or publishing a verdict works only when triage runs in the
> confined controller, on a managed Codex or Claude CLI. Elsewhere you still get the full report, and you make
> those changes yourself. [The triage boundary](../../plugins/vh-adlc/references/triage-boundary.md) explains
> the setup.

## Set the rules for your repository

Without settings, triage looks at the whole checkout. To protect issues or change the ranking, commit
`.vh-adlc/triage.yaml`:

```yaml
schema_version: 1
source_roots:
  - src
protected_ids: [7]
index_rules:
  labels:
    - tracking
priority_order:
  - high
  - medium
  - low
stale_days: 90
```

`protected_ids` keeps an issue out of every proposal. `index_rules` marks umbrella issues, which are never closed
because their child issues are done. The [settings reference](../../plugins/vh-adlc/references/triage-settings.md)
lists every key.

## Start the work it ranked

Triage stops at the ranking. Take the first item to [investigate](investigating-a-problem.md) or to
[a spec](../get-started/first-feature.md). To see issues of several repositories on one board, use
[GitHub Projects](planning-with-github-projects.md).
