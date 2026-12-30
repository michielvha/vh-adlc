---
title: "DeepSeek Harness and Camofox"
description: "Open: no new host was added. Camofox is a last resort for pages an ordinary browser cannot read."
verdict: "open"
received: "2026-12-29"
urls:
  - https://www.reddit.com/r/LocalLLaMA/comments/1vw10m3/deepseek_harness_is_insanely_good/
  - https://github.com/deepseek-ai/deepseek-harness
  - https://github.com/redf0x1/camofox-browser
  - https://github.com/jo-inc/camofox-browser
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/517
  - https://github.com/michielvha/vh-adlc/issues/176
---

Received 2026-12-29 as a post on r/LocalLLaMA. The thread could not be opened, because Claude Code's fetch tool refuses reddit.com. Its claims are unverified, and the notes below come from the projects' own pages.

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) is an MIT-licensed developer preview that announces breaking changes. It has skills, subagents and a headless mode. [Issue 176](https://github.com/michielvha/vh-adlc/issues/176) covers which hosts to support next.
- Camofox is a separate browser server that disguises its fingerprint, in two MIT-licensed versions. The one by redf0x1 ships skills for Claude Code and Codex. Neither page reports measured results or describes solving CAPTCHAs. [Issue 517](https://github.com/michielvha/vh-adlc/issues/517) looks at the harness's own browser and `remote-gui` first.
