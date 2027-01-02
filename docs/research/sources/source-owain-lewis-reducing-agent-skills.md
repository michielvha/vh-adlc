---
title: "Owain Lewis on reducing agent skills"
description: "Try it first: shorter entry instructions could save usage, and a skill-removal or routing trial has yet to run."
verdict: "try"
received: "2026-12-18"
urls:
  - https://www.linkedin.com/pulse/why-i-deleted-almost-all-my-agent-skills-owain-lewis-ub0se
  - https://newsletter.100xengineering.com/p/why-i-stopped-using-coding-skills
follow_ups:
  - docs/specs/agent-document-writing.md
  - https://github.com/michielvha/vh-adlc/issues/80
anchors:
  - owain-lewis-on-reducing-agent-skills
---

Received 2026-12-18. [Why I deleted almost all my agent skills](https://www.linkedin.com/pulse/why-i-deleted-almost-all-my-agent-skills-owain-lewis-ub0se?utm_source=share&utm_medium=member_ios&utm_campaign=share_via). LinkedIn was inaccessible. The author's [newsletter article](https://newsletter.100xengineering.com/p/why-i-stopped-using-coding-skills), published 2026-12-16, describes keeping a short development workflow, moving repeatable checks into scripts, and retaining skills whose output improves in a comparison. The article reports personal experience and small blind tests on content-generation tasks. It supplies no controlled coding benchmark for deleting the skills.

Related evidence:

- [Vercel's Next.js documentation eval](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) reports 53% task success without documentation or with default skill discovery, 79% with explicit skill instructions, and 100% with an 8 KB documentation index in `AGENTS.md`. Its result concerns version-specific framework knowledge. Vercel still recommends skills for explicitly invoked operations.
- [Anthropic's harness audit](https://claude.dev/blog/unhobbling-agent-harnesses/) found redundant verification and mandatory delegation increased costs on its support-desk benchmark. [Its context engineering guidance](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/) also recommends progressive disclosure and removing repeated rules.
- [Uber's software factory report](https://www.uber.com/us/en/blog/efficient-software-factory/) documents thousands of skills in use and measurement of quality and cost across managed workflows.

For vh-adlc, the [agent document writing draft](../../specs/agent-document-writing.md) already proposes controlled rewrites of ship, review and implement. Compare shorter entry instructions and explicit routing against the existing skills within each supported host. The [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80) can measure main and worker usage, completion, defects, retries and elapsed time. The [review-model evaluation](../../internal/analysis/review-model-evaluation.md) supplies known defects and examples of expensive review repetition. The [observability issue](https://github.com/michielvha/vh-adlc/issues/52) covers recurring instruction friction. Preserve lifecycle gates, repository-specific policy and owner decisions in the candidate. A skill-removal or routing trial has yet to run.
