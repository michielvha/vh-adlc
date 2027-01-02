---
title: "Codewire"
description: "Try it first: a disposable VM may add isolation over a worktree. Runtime behavior is untested."
verdict: "try"
received: "2026-12-17"
urls:
  - https://codewire.sh/
  - https://github.com/codewiresh/codewire
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/320
  - https://github.com/michielvha/vh-adlc/issues/353
anchors:
  - codewire
---

Received 2026-12-17. Codewire provides persistent local and hosted Linux VMs with command sessions, guest Docker and published ports. Its credential proxy can keep supported provider keys outside the guest. The selected folder in a local live mount is writable from inside the VM. [Product site](https://codewire.sh/), [source repository](https://github.com/codewiresh/codewire), [environments](https://codewire.sh/docs/environments), [security model](https://codewire.sh/docs/reference/security).

For vh-adlc, the question is whether a disposable VM adds enough isolation and recovery value over a worktree to justify an optional execution backend. The existing dispatch pilot uses a worktree and a native Codex session. A later comparison could keep the native workflow and run the same disposable task with Codex and Claude Code, checking startup time, recovery, preview access, revision-linked evidence and cleanup. Codewire is a candidate for that comparison. Runtime behavior remains untested. [One-host dispatch pilot](https://github.com/michielvha/vh-adlc/issues/320), [reusable execution and evidence issue](https://github.com/michielvha/vh-adlc/issues/353).
