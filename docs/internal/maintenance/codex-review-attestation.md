---
issue: https://github.com/michielvha/vh-adlc/issues/398
---

# Maintenance: attest a Codex review when Codex's approval helper ran

## Definition

Outcome: a Codex command-route review is no longer left pending only because Codex consulted its own
approval helper, `codex-auto-review`, during the run
([issue #398](https://github.com/michielvha/vh-adlc/issues/398), first seen during
[#317](https://github.com/michielvha/vh-adlc/issues/317)).

Preserved contract: the command route in the
[review protocol](../../../plugins/vh-adlc/references/review-protocol.md#routes) takes the served model from
Codex's session log and stores a review only when that model matches the requested one. A log that names two
models, an unknown helper or no reviewer model leaves the review pending.

Task base: `e415f53eb387cbe41313561f43fb424a06b67170`. Main was merged at
`20308365b58079d22de4a2264dfabe7a17aede9e`, so this task's own diff is
`git diff 20308365b58079d22de4a2264dfabe7a17aede9e HEAD`.

Affected paths:

- `plugins/vh-adlc/scripts/loop/review-route.ts`: `codexSession`
- `plugins/vh-adlc/references/loop-settings.md`: the `model_attestation` row
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: version 0.57.12
- `tests/vh-adlc/loop/review-route.test.ts`
- this record
- `docs/internal/maintenance/review-false-cache-stop.md`: review R-3 of
  [#395](https://github.com/michielvha/vh-adlc/pull/395), stored here to save a CI run

Verification inputs: those files and the test files named under Required checks.

Proposed change: keep collecting every `"model"` value in the session log and refusing when they differ. Leave
out one value: `codex-auto-review` as `payload.guardian.model` of an `event_msg` whose payload type is
`raw_response_completed`, which is how Codex 0.179.0 records its approval helper. The same name anywhere else,
or another name in that place, still counts as a model. Also require at least one `turn_context` entry that names a
model, so a log without a reviewer turn cannot be attested. A nonblank line that is not a JSON record with a type
is refused. Each reason names the record at fault, so a Codex update that changes the format fails clearly.

Required checks: the new tests fail against the parser at the task base or against the earlier version of this
fix, and pass with the change. `bun test tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/loop/cli.test.ts
tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes on macOS outside
any sandbox. The full plugin checker runs in CI on the pushed commit.

## Evidence

The structure of two session logs from 2026-12-22 that failed attestation was read for record types, keys and model
names only. In both, `gpt-6.2-sol` is the model in `session_meta`, `world_state`, `turn_context`,
`thread_settings_applied` and every `token_usage_record`. `codex-auto-review` appears only in the `guardian`
object described above, once in one log and twice in the other. The test fixtures are synthetic records of that
shape and hold no session content.

The earlier version of this fix (`59b406ca`) read models from `turn_context` alone. An independent review by an
unnamed model returned no findings on it, but it accepted logs that this version refuses: a response served by
another model, an unknown helper, and the helper's name outside its own record. That version was never merged.

Failing first, with the new tests:

- Against the task base, 4 of 15 failed: the approval helper beside the reviewer's turns was refused, while a log with
  only the helper, one with a model in the session settings but no turn, and one whose turn names no model were
  attested.
- Against `59b406ca`, 4 of 15 failed: the three cases named above, one of them in two forms.

- Against the first draft of this version (`5826fdc8`), the 4 tests on an unfamiliar log format failed: its reasons named no
  record, and it accepted a line that is not a JSON record.

The test for a second model in another turn passed against both older parsers, because both already refuse that
case. It was checked against a parser broken on purpose to accept the first of several models
(`models.size < 1` instead of `models.size !== 1`): that test and 5 others of the 19 failed. The change was then undone.

With this change all 94 tests in `review-route.test.ts` pass, and the parser attests `gpt-6.2-sol` for both real
logs.

With main merged, at `a96bee785d88dbedeaa76e12cfcef5d445096acf`: the required checks, run on that commit's tree just before it
was committed, 254 pass, 0 fail across 4 files; the attestation tests, repeated ten times with `--rerun-each 10` on the
commit, 190 pass, 0 fail. Only this record changes after that commit.

The parser was also run read-only over the session logs of reviews R-15 and R-16 of
[#318](https://github.com/michielvha/vh-adlc/issues/318), which `59b406ca`'s parser had attested. Both attest
`gpt-6.2-sol`, the only model either log names. They come from Codex 0.167.2, whose logs hold no
`token_usage_record`, so they carry no evidence for each response.

## Reviews

### R-1

Target: `abba4a3d143150dffd5ae336fac9fde21733a742`, through this repository's Codex command route.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:347-360
EVIDENCE: All 13 independent parser tests passed. A separate check returned the expected model for compact JSON but refused equivalent JSON containing spaces, reporting several models when it had collected none. Model extraction still depends on text formatting.
PROPOSAL: Collect model values from the parsed JSON structure and exclude only the documented guardian field. Add regression coverage for equivalent JSON formatting and accurate refusal reasons.
```

F-01 is applied: the parser collects models from the parsed records instead of their text. The new test for spaced
JSON failed first. It also covers a second model that the text scan would have missed.

At `d49f86969ece4b072fc175042d82a06bff7ee5d9`, which holds that fix, clean tree, outside any sandbox: the required checks,
255 pass, 0 fail across 4 files; the attestation tests repeated ten times, 200 pass, 0 fail. The two real logs and
the logs of #318's R-15 and R-16 still attest `gpt-6.2-sol`. The parser broken on purpose now fails 7 of the 20
attestation tests, the second-model test among them. Main's parser finds the same single model in R-1's own log, so R-1's
attestation does not rest on the code under review. Only this record changes after that commit.

### R-2

Target: `02b8f1d9c1b739501381dd431dbb2a38c9148a5c`, through this repository's Codex command route.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`. Main's parser finds the same single model.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:350-354
EVIDENCE: The helper exclusion compares a concatenated diagnostic label. That label does not uniquely identify the two record type fields required by the Definition. All 14 runnable attestation tests passed, but none checks this distinction.
PROPOSAL: Compare the two type fields independently before excluding the guardian model, and add a regression test for malformed record types.
```

F-01 is applied: the two type fields are compared separately. The new test, a record with both names in one type
field, failed first. At
`94963b63c7f134300f178596f1b80f4625613351`, clean tree, outside any sandbox: the required checks, 256 pass, 0
fail across 4 files; the attestation tests repeated ten times, 210 pass, 0 fail. The two real logs still attest
`gpt-6.2-sol`. Only this record changes after that commit.

## State

Review pending: the commit that applies R-2 F-01 has not been reviewed yet.
