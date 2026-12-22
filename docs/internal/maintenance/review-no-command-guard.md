---
issue: https://github.com/michielvha/vh-adlc/issues/378
---

# Maintenance: leave a review pending when the reviewer read nothing

## Definition

Outcome: on a command route with `model_attestation: codex-session`, a reply from a reviewer none of whose
commands returned output is `pending`, whatever the reply says. This repository's Codex routes also tell Codex
to inspect the repository before it answers ([issue #378](https://github.com/michielvha/vh-adlc/issues/378)).
The cause and the measurements are in the
[analysis](../analysis/codex-reviewer-ends-without-reading.md). The orchestrator of the Stackweaver workstream
assigned the work and version 0.57.12 on 2026-12-22.

Preserved contract: the [reviewer instructions](../../../plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md) say
that a result the reviewer did not observe is not evidence, and require it to read the conventions first. The
[review protocol](../../../plugins/vh-adlc/references/review-protocol.md) (Routes) stores nothing for any
outcome other than `ready`. A reply from a reviewer that read something is judged as before. No command flag,
stored format, settings field, permission or process boundary changes.

Task base: `ae745dec06ddffc5fb33fedef560210b666adce0`, the head of pull request #395, which this task builds on.

Affected paths:

- `plugins/vh-adlc/scripts/loop/review-route.ts`: `codexSession` reports whether a command returned output, and
  `runReviewRoute` checks it before it parses the reply
- `plugins/vh-adlc/references/review-protocol.md` and `plugins/vh-adlc/references/loop-settings.md`
- `.vh-adlc/loop.yaml`: the `developer_instructions` argument on both Codex routes
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.57.12
- `tests/vh-adlc/loop/review-route.test.ts`
- `docs/internal/analysis/codex-reviewer-ends-without-reading.md` and this record

Verification inputs: those files and the test files named under Required checks.

Proposed change: `codexSession` already reads Codex's `--json` stream for the thread and the reply. It also
looks for a completed `command_execution` item with output. Without one, the route returns `pending` and says
that the reviewer read nothing. A command that never completed and one that returned nothing both count as
nothing read. The route does not start the reviewer again by itself, and does not judge how much was read.

Required checks: `bun test tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/loop/cli.test.ts
tests/vh-adlc/loop/pages.test.ts tests/vh-adlc/loop/lenses.test.ts tests/vh-adlc/loop/review-scope.test.ts
tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/plugin-version.test.ts
tests/vh-adlc/loop/model-free.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes on Linux. The macOS
cases and the full plugin checker run in CI on the pushed commit.

Outside this task: a route without session attestation and a host reviewer, neither of which gives the route a
command stream, and the commands that never returned on one host (see the analysis).

## Evidence

Observed 2026-12-22 on Fedora 43, Bun 1.4.3.

Failing first, with the new tests and the old route: 6 fail, 6 pass in the attestation group. The three
sessions that read nothing and replied `NO FINDINGS` came back `ready`. The three that replied `PAGE NOT CACHED`
were pending for the missing page, which was not what had happened.

With the change, the six new tests repeated ten times: 60 pass, 0 fail.

A first run of the command-route, page, lens, scope, version and manifest tests on the uncommitted tree had one
failure: "an implementation reviewer's detached helper that cleared its environment cannot write after the
review". That test's route has no session attestation, so it never reaches the new check. It passed 5 of 5
alone, with this change and at the task base. The host's load was about 40; the cause was not established.

At `51d3dad4211f5562aa64719835fccb37472ae3ad`, clean tree: the required checks, 281 pass, 0 fail, 22 skipped,
across 9 files in 85 s. The skipped cases need macOS.

## Reviews

### R-1

Target: `51d3dad4211f5562aa64719835fccb37472ae3ad`, through this branch's own Codex command route, with the new
check and the new argument in place. The session made 31 tool calls.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
NO FINDINGS
```

## State

Locally complete: R-1 returned no findings. Only this record changes after the reviewed commit. The macOS cases
and the full plugin checker run in CI on the pushed commit.
