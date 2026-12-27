---
title: "GitHub pull request artifacts"
description: "Try it first: publish one before-and-after report on a private UI pull request and see what reviewers get."
verdict: "try"
received: "2026-12-16"
urls:
  - https://lnkd.in/gTX_HaTn
  - https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/
follow_ups:
  - docs/specs/pr-visual-record.md
  - https://github.com/michielvha/vh-adlc/issues/482
anchors:
  - github-pull-request-artifacts
---

Received 2026-12-16 as a LinkedIn screenshot. The short link shown in the post has an unverified destination. GitHub announced the public preview on 2026-12-15. It adds a PR tab for Markdown reports with media attachments and for HTML reports. A report can be tied to the commit it describes. [Short link from the screenshot](https://lnkd.in/gTX_HaTn), [GitHub announcement](https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/), [Artifact reference](https://docs.github.com/en/pull-requests/reference/pull-request-artifacts).

The [visual record draft](../../specs/pr-visual-record.md) proposes storing screenshots in custom Git refs and embedding them in the PR body. GitHub's preview offers another way to publish the same captures. A first trial could publish one inspected before-and-after report on an approved private UI PR, associate it with the captured head SHA, and check what reviewers see after a new commit lands. [Artifact API](https://docs.github.com/en/rest/pulls/artifacts).
