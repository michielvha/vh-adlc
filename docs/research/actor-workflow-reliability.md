---
title: "Actor ideas for reliable workflow execution"
status: draft
issue: https://github.com/michielvha/vh-adlc/issues/353
---

# Actor ideas for reliable workflow execution

The owner selected durable messaging, explicit execution states and recovery as design inputs for the integration spec in [#353](https://github.com/michielvha/vh-adlc/issues/353). Carry these principles into that spec's architecture and review. Evaluate AFP compatibility later, when independent adoption and demonstrated interoperability justify the integration cost. These are design directions awaiting specification and implementation evidence.

## Research source and evidence

Christian Koch's December 18, 2026 article proposes an Actor Federation Protocol (AFP). Each independently operated node keeps private state and receives messages through an inbox. The receiver decides whether to accept a request. The proposal distinguishes transport delivery, work acceptance and completion, and describes durable events, retries, leases, fencing and reconciliation. The author reports that killing a worker in a small cluster exposed recovery defects that changed the design. This is the author's reported experiment. [What if every agent node were an actor?](https://gearflow.com/blog/what-if-every-agent-node-were-an-actor)

The repository was inspected at `ac11df2c705c3b9ac6f38f937ca809e7914d12c1`. Its README describes a v1 implementation draft and two experimental clusters with incompatible wire formats. The candidate explicitly says v1 interoperability has yet to be demonstrated. Local runtime and conformance execution were outside this research review. [Repository README](https://github.com/GearFlowDev/desk-actor-protocol/blob/ac11df2c705c3b9ac6f38f937ca809e7914d12c1/README.md), [candidate status](https://github.com/GearFlowDev/desk-actor-protocol/blob/ac11df2c705c3b9ac6f38f937ca809e7914d12c1/docs/actor-protocol/README.md).

## Architecture direction for the intake integration

```mermaid
flowchart TD
    G[GitHub issues and CI] --> O[vh-adlc coordinator]
    D[Direct plugin run] --> H[Native harness and vh-adlc workflow]
    O <-->|Requests and receipts| C[Codex worker]
    O <-->|Requests and receipts| L[Claude Code worker]
    C --> H
    L --> H
    H --> E[Durable workflow events and evidence]
    O --> E
    E --> F[Factory or another client]
    F -->|Exact owner decision| O
    H -->|PR update| G
```


This shows the proposed flow for the integration workstream. GitHub supplies issue and CI facts. The coordinator dispatches through supported native harness facilities. The workflow publishes durable state and revision-linked evidence for Factory and other clients. The direct plugin path uses the same execution interface, including when Factory is offline. The integration spec should map each box and exchange to existing contracts before proposing additional helpers.

An actor boundary can be a host adapter or workflow execution with a stable logical identity. Its lifetime can span several native sessions. Use the existing execution identity work in [#52](https://github.com/michielvha/vh-adlc/issues/52) and [#80](https://github.com/michielvha/vh-adlc/issues/80), with confirmed links to worker attempts, native threads and optional issue sources.

| Design input | Question for the spec review | Proof to include in acceptance planning |
| --- | --- | --- |
| Durable requests and explicit states | Which existing store owns a request before dispatch, and which observation establishes delivery, acceptance, execution and verified outcome? | Lose a send response after native acceptance, restart, and recover the same request and native attempt. A queue receipt alone leaves execution pending. |
| Stable identity and idempotency | How do retries preserve execution and request identity while distinguishing new attempts and changed payloads? | Replay intake and a decision request across restart. Observe one logical action, and a visible conflict if the same key carries different content. |
| Single ownership and fencing | Which operation checks the current writer generation, and which resources can enforce it? | Resume a former owner after transfer. Reject stale state updates at enforcing boundaries and identify any direct tool or external write that those boundaries cannot fence. |
| Reconciliation of uncertain effects | What authoritative evidence distinguishes a completed external action from an unexecuted request after interruption? | Lose the response after a disposable PR or other controlled effect commits. Read the source and reconcile the existing result. Hold uncertainty when proof is unavailable. |
| Replayable events and projections | What event ordering, retention, cursor and snapshot contract lets a client rebuild its view? | Deliver duplicate and out-of-order events, disconnect Factory, restart it, and obtain the same execution and decision view or an explicit recovery requirement after retention expires. |
| Scoped requests and receiver policy | How does the native adapter check repository scope, capacity, current question and recorded authority? | Reject a stale decision or unavailable capability, retain its receipt, and keep unrelated eligible work progressing. Treat cancellation as a request whose outcome must be observed. |

A completed model turn still needs evidence of the workflow outcome. The spec should define the next runnable action, blocked condition or verified result when a turn ends. Reuse the coordinator and native recovery observations from [#320](https://github.com/michielvha/vh-adlc/issues/320) and its [dispatch spec](../specs/unattended-workstream-dispatch.md).

The current [single-writer design](../specs/single-writer-ownership.md) checks workflow entry and explicit handoff. Its reservation survives an idle session. Any proposed lease must describe how it interacts with that design, including recovery and authority to transfer ownership. Fencing requires enforcement at each protected resource. External effects need their own idempotency support or authoritative reconciliation before retry.

## Workstream and adoption

Use this table during the integration spec review to identify existing coverage, missing contracts and supported proofs on both Claude Code and Codex. Reuse the dispatch pilot's owned implementation and recovery fixtures. Factory's [decision workflow](https://github.com/vhco-pro/factory/issues/1) consumes the same events and exact-question decision receipts. The existing direct-run, automatic-intake and Factory-offline controls provide the comparison routes.

The resulting design should specify identity, state transitions and recovery in deterministic helpers, with model calls reserved for judgment. Choose storage and transport through the existing host facilities and measured requirements. The diagram expresses responsibilities and does not select an actor runtime or wire format.

Revisit AFP after independent implementations exchange compatible messages and adoption creates a concrete interoperability need. At that point review protocol versioning, maintenance, licensing, conformance coverage and operational cost. The upstream [conformance cases](https://github.com/GearFlowDev/desk-actor-protocol/blob/ac11df2c705c3b9ac6f38f937ca809e7914d12c1/docs/actor-protocol/release-requirements.md) provide additional failure scenarios for design review now.
