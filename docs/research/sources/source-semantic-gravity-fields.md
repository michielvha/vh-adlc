---
title: "Semantic Gravity Fields (SGF)"
description: "No: it helps only when we host our own models. Look again if that starts."
verdict: "no"
received: "2026-12-14"
urls:
  - https://arxiv.org/abs/2612.17084v1
  - https://arxiv.org/pdf/2612.17084v1
follow_ups: []
anchors:
  - semantic-gravity-fields-sgf
---

Received 2026-12-14 as a screenshot of a LinkedIn post whose URL is unverified. The underlying paper is Curtis Siemens, [Fixed Memory, Long Context: Semantic Gravity Fields for Unmodified Language Models](https://arxiv.org/abs/2612.17084v1), submitted 2026-12-10 ([full text](https://arxiv.org/pdf/2612.17084v1)). SGF replaces the conventional key-value (KV) cache with a bounded representation of the input history and stores selected details on disk for later recall in attention. The method requires no model retraining.

On Gemma 4 E2B, the paper reports average RULER scores of 87.1 versus 72.5 for full KV at 128K tokens, and 82.4 for SGF at 4M tokens. SGF retained about 19 MB of core history state, with additional working buffers and disk storage. The estimated full-KV cache at 4M was 25.8 GB. Separate scripted 20,000-turn conversations on Gemma 4 E2B and Llama 3.2 1B showed stable resident memory and generation rates with disk-backed recall disabled. Full KV was faster where both methods could run. In a separate simulated four-year conversation, Gemma answered 71% of 424 recall questions correctly with thinking enabled. The results are author-reported, limited to small models and awaiting independent verification. See sections 5–11 of the paper for benchmark conditions, trade-offs and reproduction limits.

Revisit when vh-adlc starts evaluating self-hosted inference for long-running agents. Compare SGF with standard KV caching and the inference runtime's supported context-management methods on representative coding sessions. Measure model and task accuracy, recall of earlier requirements and decisions, tool-call reliability, total RAM and VRAM, disk footprint, input processing, generation throughput and session recovery. The paper identifies the method as patent pending. Confirm implementation availability, licensing and compatibility with the chosen runtime and larger models before an adoption decision. No vh-adlc trial has been run.
