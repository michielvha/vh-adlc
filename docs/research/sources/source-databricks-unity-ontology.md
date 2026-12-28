---
title: "Databricks Unity Ontology"
description: "Open: no verdict was recorded. The evaluation waits until the owner decides to revisit it."
verdict: "open"
received: "2026-12-16"
urls:
  - https://www.databricks.com/blog/introducing-unity-ontology-open-governed-context-layer-enterprise-ai
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/351
anchors:
  - databricks-unity-ontology
---

Received 2026-12-16 as a screenshot of a LinkedIn post. The original post URL is unverified. Databricks published an Apache-2.0 prototype on Unity Catalog's `ontology` branch. Its MCP endpoint serves curated definitions and source-linked snippets, and agents can submit draft pages for a curator to publish. [Announcement](https://www.databricks.com/blog/introducing-unity-ontology-open-governed-context-layer-enterprise-ai), [open-source guide](https://github.com/unitycatalog/unitycatalog/blob/ontology/docs/usage/ontology.md).

The [shared domain terminology workflow](../../specs/shared-domain-terminology.md) already checks project evidence and records settled meanings in specs. The open question is whether a read-only Git index helps agents find applicable definitions, decisions and their sources across repositories. A possible trial would compare that lookup with targeted Git and text search in Codex and Claude Code, checking citation accuracy, handling of superseded decisions and time to answer.

The evaluation is deferred pending the owner's decision to revisit it. [Follow-up issue](https://github.com/michielvha/vh-adlc/issues/351).
