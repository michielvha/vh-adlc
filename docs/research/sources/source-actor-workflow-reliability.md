---
title: "Actor ideas for workflow reliability"
description: "Better than ours: the owner selected its reliability principles for spec work. AFP interoperability is deferred."
verdict: "better"
received: "2026-12-21"
urls:
  - https://gearflow.com/blog/what-if-every-agent-node-were-an-actor
follow_ups:
  - docs/research/actor-workflow-reliability.md
  - https://github.com/michielvha/vh-adlc/issues/353
anchors:
  - actor-ideas-for-workflow-reliability
---

Received 2026-12-21. Christian Koch's [What if every agent node were an actor?](https://gearflow.com/blog/what-if-every-agent-node-were-an-actor) supplies distributed-systems design ideas for durable requests, explicit execution states and interruption recovery. The [research and architecture review input](../actor-workflow-reliability.md) includes the proposed flow diagram, source maturity, a mapping to existing ownership and dispatch behavior, and candidate failure exercises for [#353](https://github.com/michielvha/vh-adlc/issues/353). The owner selected the reliability principles for current spec work. AFP interoperability is deferred pending independent adoption and demonstrated compatibility.
