---
title: "Go code readability for coding agents"
description: "Try it first: existing Go guidance covers most of it, and a report-only readability trial is proposed."
verdict: "try"
received: "2026-12-18"
urls: []
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/283
anchors:
  - go-code-readability-for-coding-agents
---

Received 2026-12-18 as a LinkedIn screenshot. Luca Sepe describes four rules he supplies to Go coding agents: focused functions, names from the problem domain, early exits to keep control flow shallow, and reuse of established internal packages before adding dependencies. The screenshot does not name or link to his skills. A search did not locate the original post URL.

[spf13/go-skills](https://github.com/spf13/go-skills) already covers simple control flow, early returns, domain-focused packages and standard-library reuse. Stackweaver vendors the skill at `9ac6eca43161163bb21621a520a57df50d5ad464`. The [Go code review guidance](https://go.dev/wiki/CodeReviewComments#variable-names) also favors short local names when their meaning is clear in context. A shared readability rule should preserve that idiom and avoid requiring additional layers or abstractions.

Stackweaver is a candidate for evaluating the guidance through its existing codebase audit. A report-only trial could use function length, cognitive complexity and nesting to identify code for human and independent agent review. Reviewers would check responsibility, domain naming, reuse and whether a proposed simplification improves readability while preserving behavior. The [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) is relevant when designing the evaluation. The trial and any change to the shared conventions remain proposals.
