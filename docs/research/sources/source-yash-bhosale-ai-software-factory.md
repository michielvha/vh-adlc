---
title: "Yash Bhosale's AI Software Factory"
description: "Open: no verdict was recorded. It asks whether a reviewer can tell when a repair changed the check that first failed."
verdict: "open"
received: "2026-12-26"
urls:
  - https://lnkd.in/p/eNzP8GGN
  - https://github.com/yashbhosale789/ai-software-factory-skill
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/353
anchors:
  - yash-bhosales-ai-software-factory
---

[LinkedIn post](https://lnkd.in/p/eNzP8GGN) and [Claude Code skill at 8387ddd](https://github.com/yashbhosale789/ai-software-factory-skill/blob/8387ddd517f684932e6cf110758d6b2ea09c410b/ai-software-factory/SKILL.md). The skill records the tests, fixtures, snapshots and test configuration before independent QA. A repair can add tests. Changing, removing or skipping a baseline test requires owner approval.

For [automatic issue intake](https://github.com/michielvha/vh-adlc/issues/353), can a reviewer tell when a repair changed the check that originally failed? Compare the two revisions before the [implementation recheck](../../concepts/reviews-and-acceptance.md#the-implementation-review). The skill's automatic mode lets an agent approve the brief. vh-adlc requires owner acceptance of the spec.
