---
title: "The path to an AI-native SDLC"
description: "Open: no verdict was recorded. Measuring lifecycle timing awaits an owner decision after the pilot."
verdict: "open"
received: "2026-12-18"
urls:
  - https://claude.com/resources/articles/the-path-to-an-ai-native-sdlc-where-and-how-to-start
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/52
  - https://github.com/michielvha/vh-adlc/issues/353
anchors:
  - the-path-to-an-ai-native-sdlc
---

Received 2026-12-18. [Anthropic's article](https://claude.com/resources/articles/the-path-to-an-ai-native-sdlc-where-and-how-to-start), published 2026-12-17, proposes measuring delivery speed alongside quality, improving the slowest lifecycle stage with one team at a time, and evaluating automation against defects and corrections from real work.

Possible follow-up under the existing [observability issue](https://github.com/michielvha/vh-adlc/issues/52): use representative runs from the [automatic intake pilot and integration](https://github.com/michielvha/vh-adlc/issues/353) to measure elapsed time from issue intake through spec acceptance, implementation, review, CI and merge, with deployment tracked where the repository supplies that evidence. Record time spent waiting for CI, an owner decision or another dependency separately where the events allow it. Compare delivery time with escaped defects and model usage, including worker usage where available. The next decision is whether the evidence justifies a workflow or dashboard change. This is a research candidate for later evaluation with Codex and Claude Code, pending an owner decision after the pilot.

The [review-quality follow-up](https://github.com/michielvha/vh-adlc/issues/283) already proposes replaying confirmed defects, and [saved-session retrospectives](https://github.com/michielvha/vh-adlc/issues/185) could supply additional cases from owner corrections. Repository-defined [contract-verified merge](../../../plugins/vh-adlc/references/authority.md#contract-verified-merge) provides a narrower form of risk-based approval. The proposed lifecycle timing measurement has yet to be collected.
