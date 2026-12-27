---
title: "Run a retrospective"
description: "Find the instructions, checks and tools that would have prevented a session's mistakes, and record which proposals you applied."
nav_order: 7
---

# Run a retrospective

`vh-adlc-retro` looks back at the current conversation. It proposes changes to the agent's instructions, checks or
tools that would have prevented the mistakes and wasted work it finds. It changes none of them itself.

Run it at the end of a session, in that same session. A new session has nothing to look back on.

## 1. Ask for it

```text
/vh-adlc:vh-adlc-retro
```

Ask for a retrospective by name. "What went wrong in this session?" can also mean a defect in your product, so the
agent asks which of the two you mean.

## 2. Read the proposals

The report ranks its proposals. Each one gives the evidence from the session, the file the change belongs in and
the exact change. The status tells you how it relates to earlier sessions:

| Status | Meaning |
| --- | --- |
| `new` | Seen for the first time. |
| `recurring` | Proposed before, and it happened again. |
| `fix-not-held` | A change was made for it, and it happened again. |
| `covered` | A rule already exists. The report says why it did not help. |

Start with `recurring` and `fix-not-held`. They cost you more than once.

## 3. Apply what you agree with

Make the change yourself, or ask for it as a separate task:

```text
Use vh-adlc to add the second proposal to AGENTS.md.
```

## 4. Record your decision

The agent closes by asking which proposals you applied or declined. You can skip this, or do it later:

```text
Use vh-adlc-retro to record that I applied proposal 2 and declined proposal 3.
```

It shows what it will record and waits for your yes. Later retrospectives use these decisions to see whether a
change held. To see the totals, ask `How useful has the retro been?`.

## What is saved

The report itself is not saved. Only a small record is, in a folder for your user account outside the
repository. It holds each proposal's name, category, severity and status, and no text from your session.

On Codex CLI, saving needs write access to that folder. If you decline, the report still stands, but later
retrospectives cannot see that the problem came back.

See the [operation's reference](../reference/operations.md#vh-adlc-retro).
