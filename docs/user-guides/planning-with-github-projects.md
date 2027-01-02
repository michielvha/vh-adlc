---
title: "Plan with GitHub Projects"
description: "Connect a GitHub Project board, get a cross-repository view of open work and approve board updates."
nav_order: 6
---

# Plan with GitHub Projects

`vh-adlc-projects` reads one GitHub Project board that spans several repositories and recommends what to do next.
With your approval it adds issues to the board and sets single-select fields such as Status. It never edits or
closes an issue, and it does not change the board's layout.

It works with github.com and with Projects v2 boards.

## 1. Give the GitHub CLI access

Run this yourself. The agent never changes your credentials:

```bash
gh auth refresh --hostname github.com --scopes project
```

If you only want to read the board, use `--scopes read:project`.

## 2. Name the board and repositories

In the repository that will hold the configuration, commit `.vh-adlc/projects.yaml`:

```yaml
schema_version: 1
project: https://github.com/orgs/example/projects/1
repositories:
  - example/api
  - example/website
fields: []
```

For a board of your own account, the address is `https://github.com/users/OWNER/projects/NUMBER`. The other
repositories need no file.

With `fields: []` the agent can add issues but set no fields. To let it set one, add the field and the options it may
use. GitHub identifies options by ID, so ask the agent to look them up:

```yaml
fields:
  - name: Status
    options:
      - "ID_OF_TODO"
      - "ID_OF_IN_REVIEW"
```

## 3. Ask for the overview

```text
/vh-adlc:vh-adlc-projects Show what is open and recommend the next three items.
```

The report links every issue and shows its pull requests, reviews and checks. When a repository or page could not
be read, the report names the gap and proposes no changes.

## 4. Approve a board update

```text
Add the three recommended issues to the board and set them to Todo.
```

The agent shows each change with its old and new value, and a digest of the whole batch. Approve that digest to
apply it. The receipt says what happened to each item.

> Another person can change a field between the agent's check and its write, and that change would be overwritten.
> GitHub offers no way to prevent it. Avoid editing the same cards while a batch runs.

A card on the board gives nobody permission to start the work. Start it with
[a spec](../get-started/first-feature.md), or [several at once](orchestrating-sessions.md).

The [projects reference](../../plugins/vh-adlc/references/projects.md) describes the files, limits and receipts.
