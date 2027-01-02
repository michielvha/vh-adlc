---
title: "Your first feature"
description: "Take one small change from a spec to a pull request, and see what you type, what the agent does and what you decide at each step."
nav_order: 2
---

# Your first feature

This walkthrough adds a `--json` option to a command-line tool's `status` command. Use any small change
with a clear result. You need a local Git repository with [vh-adlc installed](installation.md).

```mermaid
flowchart TB
  subgraph before [Until you accept]
    direction LR
    s[1. Spec] --> r[2. Spec review] --> a{3. Accept}
  end
  subgraph after [After you accept]
    direction LR
    t[4. Tasks] --> i[5. Implement] --> v[6. Review] --> sh[7. Ship]
  end
  before --> after
```

The commands below use Claude Code's slash syntax. In Codex, pick the same operation from the plugin's
skills.

> **Keeping it local.** Invoked by name, `vh-adlc-spec` and `vh-adlc-tasks` may push the feature
> document to the default branch. Add `Keep all work local until I ask you to ship` to your first
> request to prevent that. See [authority](../concepts/authority.md).

## 1. Write the spec

```text
/vh-adlc:vh-adlc-spec Add a --json option to the status command. Keep the existing text output as the default.
```

The agent checks for an existing feature document, then writes a new one in `draft` with the scope,
design, acceptance criteria and a test plan. It opens with an owner summary, for example:

> Add `status --json` for scripts while keeping text as the default. The change covers output
> formatting; it does not change how status is calculated. JSON needs stable fields for callers. Tests
> will cover valid JSON, unchanged text output and failures. Those checks and the independent review
> are still planned.

**You decide:** any open question it asks, such as whether empty fields appear in the JSON. Each comes
with options, a recommendation and why it is your call.

## 2. Get the spec reviewed

```text
/vh-adlc:vh-adlc-spec review docs/specs/status-json.md
```

An independent reviewer reads the committed document once and returns findings rated `should-fix` or
`nit`. The agent stores them verbatim, applies the ones it agrees with in one revision, and lists what
it did with every finding: applied, stated limit, deferred or declined with a reason. A repository on an
older conventions pin keeps a stricter loop; [reviews and acceptance](../concepts/reviews-and-acceptance.md#under-an-older-convention)
describes it.

## 3. Accept

The agent summarizes the feature in the conversation and ends with an accept item naming the exact
commit, for example `accept status-json at 4567def`.

**You decide:** reply with that line, or `hold status-json: <reason>`. Accepting lets the agent build
this scope on a feature branch. It does not let it push, open a PR or merge.

The agent records your acceptance and runs `gate planned`; on a pass the document moves to `planned`.

## 4. Plan the tasks

```text
/vh-adlc:vh-adlc-tasks docs/specs/status-json.md
```

The agent adds one-commit tasks in dependency order, each test before the change it checks:

```markdown
- [ ] T1 `cmd/status/json_test.go` - the failing test for JSON output; fails because the flag does not exist (AC-01)
- [ ] T2 `cmd/status/json.go` - add the flag; T1 passes (AC-01)
```

## 5. Implement

```text
/vh-adlc:vh-adlc-implement docs/specs/status-json.md
```

The agent claims the feature: the document moves to `in-progress` and gets a `branch` such as
`feat/status-json`. Then, for each task, it writes the test, watches it fail, makes the change, watches
it pass, runs your repository's checks and commits once with an evidence line. It does not push.

If the design turns out wrong, the agent stops and routes the change back to the spec, which returns to
`draft`.

## 6. Review the implementation

```text
/vh-adlc:vh-adlc-review docs/specs/status-json.md
```

The reviewer runs the checks itself and returns one verdict per criterion: `met`, `not met`, `untested`
or `not verified`. Anything not `met` is unticked and goes back to tasks, followed by one re-check
review. **You decide:** whether a third review may run, if one is needed.

## 7. Ship

```text
/vh-adlc:vh-adlc-ship docs/specs/status-json.md
```

Ship checks which docs the change made wrong, runs verification and the `complete` gate, pushes the
branch, opens one pull request and updates the linked issue. It reports CI as it observed it.

**You decide:** the merge. Ship never merges.

## Coming back later

```text
/vh-adlc:vh-adlc-resume docs/specs/status-json.md
```

Resume reads the document and Git, asks the binary for the next step, runs that one step and names the one
after it. You start that one in a fresh session.

## Next

- [How the loop works](../concepts/how-the-loop-works.md) explains why each step exists.
- [Feature documents](../concepts/feature-documents.md) shows the file you just built.
- [Workflows](../user-guides/workflows.md) covers work that needs no feature document, such as
  documentation edits and bug diagnosis.
