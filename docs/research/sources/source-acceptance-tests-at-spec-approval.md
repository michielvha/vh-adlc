---
title: "Acceptance tests at spec approval"
description: "Try it first: a trial asks whether showing the decisive assertion at spec approval catches costly mistakes."
verdict: "try"
received: "2026-12-22"
urls:
  - https://www.linkedin.com/posts/valentinajemuovic_approve-the-specification-not-the-code-coding-share-7540804437095923714-_8cN/
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/474
anchors:
  - acceptance-tests-at-spec-approval
---

Reviewed 2026-12-22. [Valentina Jemuović’s LinkedIn post](https://www.linkedin.com/posts/valentinajemuovic_approve-the-specification-not-the-code-coding-share-7540804437095923714-_8cN/) describes acceptance test-driven development with AI writing tests and implementation. She proposes human approval of the criteria and tests and points out that passing tests can still miss unspecified behavior.

[Trial #474](https://github.com/michielvha/vh-adlc/issues/474) asks whether showing the decisive assertion during existing spec approval helps catch costly mistakes before implementation. The trial covers high-risk criteria only and measures extra owner interactions. It adds no separate test approval.
