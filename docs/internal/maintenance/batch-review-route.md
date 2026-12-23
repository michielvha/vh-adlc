# Maintenance: Batch of review route fixes

## Definition

- Outcome: combine four finished changes to the Codex review route into one branch, so they share one CI run and one review.
- Task base: `92779f3a7703eb48eb5c139cd612f32bbe001b6b`. Main was merged in several times, last at `53ef6cb019fafa8a12d8b18786f9d53cf3f1a01b`, so `git diff 53ef6cb019fafa8a12d8b18786f9d53cf3f1a01b HEAD` shows the batch alone. Those merges conflicted only on the version.
- Merged heads, in order, each with a merge commit:
  1. [#402](https://github.com/michielvha/vh-adlc/pull/402) at `0234a88e903e722d2bd68822c597c336c31759b1`: keep advice for a missing reviewer out of the reviewer's pages ([record](maintenance-review-reader.md)).
  2. [#405](https://github.com/michielvha/vh-adlc/pull/405) at `6c8b10e90dae80dfe86ac67cf00cd7342f875182`: leave a Codex review pending when the reviewer read nothing ([record](review-no-command-guard.md)). It was also merged to main on its own while this batch was being built, so its check and the change to `.vh-adlc/loop.yaml` are no longer part of the difference with main.
  3. [#398](https://github.com/michielvha/vh-adlc/issues/398) at `0bdf18dd3133867547ef27377e02517f28fa63e3`: attest a Codex review when Codex's approval helper ran ([record](codex-review-attestation.md)). It also stores the last review of #395.
  4. `fix/macos-review-boundary` at `495cd4fb9d65317779d99120ddcf1ce52646c3bc`: fail closed in the macOS review boundary and process cleanup, for [#186](https://github.com/michielvha/vh-adlc/issues/186), [#194](https://github.com/michielvha/vh-adlc/issues/194) and [#201](https://github.com/michielvha/vh-adlc/issues/201) ([record](macos-review-boundary-fail-closed.md)).
- Preserved contract: each change keeps the outcome, limits and exclusions in its own record. The batch adds these rules, and each one only makes the route stricter or steadier:
  - `runReviewRoute` judges cleanup and the worktree comparison first, then opens the session log. It checks the served model, then whether the reviewer read anything, then the reply.
  - On macOS, cleanup stops only the client's own process group. Any other process that may belong to the run is named and never stopped, and the review stays pending: one that shows the run's marker, a detached one that started during the run in the same coalition, and one the kernel does not describe. This replaces the rule in the macOS record that cleanup stops processes by their marker.
  - A failed process scan is final, and so is a suspect still there when the reap window ends. Confirmation needs the group gone and one complete scan that names nothing.
  - A process group that macOS briefly refuses to probe is probed again within the reap window, and only "no such process" confirms. Every platform other than macOS keeps main's cleanup.
  - An approval helper's record the route does not know, anything else that holds the session log's name, and Git metadata that can't be read when the review starts each leave the review pending.
- Affected paths: the files the four changes touch, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/cli.test.ts` and this record with its retained check output. The plugin version is 0.59.1 in both manifests.
- Verification inputs: the affected paths and the tests that read them. `vh-adlc.lock.json` and the version lines in the two manifests are not review inputs, because no code this batch changes reads them. `check` and `loop/plugin-version` do read them, so those two test files run again after any change to the lock or the version.
- Required checks: every line each change adds or removes is carried over except the edits under Conflicts; the focused tests pass on macOS outside any sandbox; PR CI passes; one independent review of the batch has no open findings at the final source.
- Landing: with a merge commit, after the owner approves it.

## Not reviewed on their own

The batch review must cover these fixes, because no stored review does:

- `94963b63` (#398): the exemption for Codex's approval helper compares both type fields. It answers R-2 F-01 in the #398 record.
- `c039f7c4`, `b998e776` and `6a4a97c8` (macOS): the fixes after that record's R-1. A second run read `c039f7c4` but ended pending, so it is not a review. The points to attack are in the macOS record; those that name `environmentOf`, `processesWithEnvironment` or `stopMarked` on macOS are out of date, because `c4181b30` removed that code.
- `ae25491a`: a session log that cannot be read leaves the review pending. It answers F-02 of R-1 below.
- `99572b49`: the session log is opened last and only as a regular file, and only text counts as command output. It answers F-05 and F-06 of R-2 below.
- `c4181b30`: the report-only cleanup on macOS. It answers F-01 to F-04 of R-2, and replaces `df3e09da`, the first answer to F-01 of R-1.
- `1013568b`: an unknown approval helper, an ambiguous session log and missing Git metadata. It answers F-02 to F-04 of R-3.
- `ad694360`: the marker is read inside the scan round, and only macOS retries a refused group probe. It answers F-01 and F-05 of R-3.
- `484c6ca2`: an approval record whose helper field is malformed is refused. It answers F-04 of R-4.
- `34d07ce4`: main's cleanup outside macOS, no confirmation from a scan after the reap window, and two process listings on macOS. It answers F-02, F-03 and F-06 of R-4.
- The merged `codexSession` and `runReviewRoute`, described next.

## Conflicts

- Both plugin manifests conflicted on the version in every merge. They keep main's content with the batch version.
- `codexSession` in `review-route.ts` was changed by #405, #398 and the macOS branch. The merged function returns `read` on every path (#405), takes the model from the parsed records (#398), and keeps the refusal of a failed log search, the single-log rule and `thread` on success (macOS).
- `runReviewRoute` checked the served model after parsing the reply. That check now comes first. The process cleanup and `protectedLinkCheck` merged without a conflict and equalled the macOS branch at that merge. `df3e09da` and `c4181b30` changed the cleanup afterwards.
- `review-protocol.md` had one sentence changed by both #405 and the macOS branch; both statements are kept.
- The session that wrote the macOS branch read the merged `codexSession` and `runReviewRoute` and asked for no change. That is a check by an author, not an independent review.

## Evidence

- A per-file comparison of each change's diff with the batch found every added line present and no removed line back, apart from the edits above.
- New test: three replies that each also fail the later checks. With the model check, the "read nothing" check or the reply check taken out, one at a time, exactly the matching case failed.
- At `df3e09da769d7ea87651ad629e85ea1c25a682c2`, run on that commit's tree just before it was committed, on macOS outside any sandbox with Bun 1.4.5: `bun test` with `triage/owned-process`, `loop/owned-process`, `loop/review-route`, `loop/run-review-script`, `loop/cli`, `loop/pages`, `loop/lenses`, `loop/review-scope`, `loop/settings`, `loop/plugin-version`, `loop/model-free`, `maintenance/discovery` and `check` (all `tests/vh-adlc/*.test.ts`, `--timeout 60000`) gave 370 pass, 5 skip, 0 fail. The five skips run in Linux CI. The cleanup and attestation tests repeated ten times gave 460 pass, 0 fail.
- An earlier run of the same files at `6bdd52b1`, with a load of about 27, gave 360 pass, 4 fail, 5 skip. Two failures were pendings that named the process group; the retry above addresses those. One was a pending whose reason was not kept. One was a `ready` where a late writer should have caused a pending, and repeating the late-writer tests gave 5 such failures in 60. The session that wrote the test traced it to a race: the writer could be killed with the group before it detached. In its 120 stress runs cleanup never confirmed while the writer was alive. Nobody checked the writers in the 5 cases. The tests now wait for the detach and report whether the writer is alive.
- Main has the same early exit when a group probe is refused, so pendings that name the group can happen there too. That is from reading the code. Pendings for "detached processes that may be the reviewer's" are new with this batch.
- What each scan sees on macOS, probed with four harmless children: the kernel scan sees the marker in the environment of a Bun process, but not of `/bin/sh` or `/bin/sleep`, whose environment macOS hides. That is why detached processes are reported too. Main's `ps` scan sees the marker only in arguments, so main never stops a real leftover by its marker and could signal an unrelated process that names it.
- Measured by the macOS session on `c4181b30`'s cleanup: 0 of 420 quiet runs ended unconfirmed. In 300 scans the kernel described every live process. In a stress run cleanup stayed unconfirmed in 60 of 60 cases while a detached writer was alive. Of the 22 tests in `triage/owned-process`, 8 fail on the cleanup before it; 2 of those only because a function is new or renamed.
- F-05 and F-06 of R-2, failing first: a non-text output counted as reading, a linked log was read, and a FIFO as log blocked the old code until it was killed after 15 s.
- At `4567b69cfe0c46c764935a77dcdc44c7d54497c5`, clean tree, the same command as above on macOS outside any sandbox: 371 pass, 5 skip, 0 fail. The cleanup and attestation tests repeated ten times at `c4181b30`: 510 pass, 0 fail.
- One Codex start through the merged route at `54bdc4e50284b30c5dbb57ec9f20ca511e3a8f0d`, with Codex 0.179.0. Codex refused at its usage limit and exited, and the route returned pending for that exit. A cleanup failure is returned before the exit code, so cleanup had confirmed: starting Codex left no helper behind. Codex ran no command in it.
- R-3, failing first: 8 tests for F-02 to F-04 failed on the code before `1013568b`; two of the four helper cases in them were refused there already, with another message. The macOS session's test for F-01 fails when the two reads are swapped. Its Linux test for F-05 failed before the change on macOS with the platform reported as Linux; Linux CI runs it for real.
- Measured by the macOS session for `ad694360`: a quiet scan has a median of 3.7 to 6.4 ms, 0 of 700 scans did not settle, and 1 of 920 quiet runs ended unconfirmed. That run named `/bin/bash` as detached during the run. Which program had detached it was not established.
- R-4, failing first: the four malformed helper fields were accepted before `484c6ca2`. The macOS session's three tests each fail before `34d07ce4`, the one for the two listings only because the function is new. That session also ran both `owned-process` test files in a Linux container without network: 23 pass, 10 skip, 0 fail.
- Measured by the macOS session for `34d07ce4`: 0 of 420 quiet runs ended unconfirmed. At about 5,200 short processes a second, 1 of 200 scans did not settle; such a run ends pending.
- The final run: at `34d07ce452732eeae04ae152252b62cdded2b177`, clean tree, 394 pass, 5 skip, 0 fail; the repeats gave 630 pass, 0 fail ([command and output](batch-review-route/checks-34d07ce4.txt)). Only this record and that output change after that commit.

## Known limits

- On macOS a leftover process keeps running until the user stops it. The pending reason gives its program and process ID.
- A process that another program in the same terminal or app detaches during a review leaves that review pending. In the macOS session's last two measurements that was 1 of 920 and 0 of 420 quiet runs.
- No complete Codex review has gone through this cleanup, because the Codex allowance was used up; only the start described above has. The first real review is the full test. If Codex leaves a helper behind that shows the marker, the review will stay pending and name it. Main notices one only when the marker is visible in its command line.
- The client's process group number could be reused by another program in the instant before cleanup signals it. Main has the same race on every platform. Outside macOS the same holds for a process ID found by the marker scan, as on main.
- On macOS a leftover can still be missed if it is absent from both process listings of a scan. The kernel can cut a listing short when more than about 20 processes start while it is taken. Main lists processes in another way, through `ps`, and notices a leftover only when the marker is visible in its command line. It misses one whose marker is only in its environment, and one that shows no marker.
- On macOS a scan that starts within the reap window can finish just after it, because an incomplete round is taken again. If that late scan is complete and names nothing, it confirms, although an earlier scan had named a suspect. It is still a true observation that nothing was left.
- Git metadata that disappears during a review gives an error instead of pending. No review is accepted then ([#431](https://github.com/michielvha/vh-adlc/issues/431)).

## Reviews

### R-1

Target: `dbdb1a814c7b8a79e44c49e38f16f7bcb1ad75f3`. An extra review, before the fixes it led to.
Model: `gemini-4-neon-high`, named by the event log and the log of the `agy` CLI. It ran 64 tool steps. The event log does not keep the output of its shell commands.
Isolation: procedural. A private clone in the CLI's sandbox, without API keys, left unchanged.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/triage/macos-processes.ts:101-120 and plugins/vh-adlc/scripts/triage/owned-process.ts:132, 222-230
EVIDENCE: `environmentOf` splits the `KERN_PROCARGS2` buffer after byte 4 on `\0` and returns `strings.slice(first + reply.readInt32LE(0))` without checking for a negative argument count (`argc < 0`, which makes `first + argc` index before `argv[0]` or from the end of `strings`) and without stopping at the `""` terminator after `envp`. Reproduced live on macOS: an unrelated bystander process started before `runOwnedClient` with `argv = ["scrub", "secret", "VH_ADLC_OWNED_PROCESS=<marker>"]` and `env = { PATH: "/usr/bin:/bin" }` that zeroes `argv[1]` in place (`memset(argv[1], 0, strlen(argv[1]))`, a standard secret-scrubbing idiom) produces 7 consecutive `""` slots for `argv[1]`. `first + argc` lands inside those `""` entries, so `environmentOf` returns `argv[2]` as an environment entry, `processesWithEnvironment` returns the bystander's PID, and `runOwnedClient`'s `stopMarked` killed the unrelated bystander with `SIGTERM` (`bystanderSignalCode: "SIGTERM"`) while returning `confirmed: true`. Even if `environmentOf` stops at the first `""`, a 1-byte NUL overwrite (`argv[1]` = `"x"` zeroed to `\0`) produces a `KERN_PROCARGS2` byte layout identical to `argv = [prog, "", ""]` with `envp[0] = argv[2]`, and `stopMarked` scans every PID on the host without restricting to processes created after `since` in `self`'s coalition.
PROPOSAL: In `environmentOf`, return `[]` when `argc < 0` and truncate the slice at the first `""` entry so zeroed multi-byte arguments and trailing `apple[]` vectors are excluded. In `owned-process.ts` and `macos-processes.ts`, restrict `runOwnedClient`'s macOS `stopMarked` scan to processes with `unique > since && coalition === self.coalition` (failing closed to `undefined` when the scan fails), using the `since` already recorded before spawn.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:323-324, 349, 520
EVIDENCE: `codexSession` wraps `walk(sessions)` in `try/catch` (lines 340-342), but `readFileSync(found[0]!, "utf8")` at line 349 is unwrapped. Reproduced directly: when a matching `rollout-*-<thread>.jsonl` entry under `sessions` is a dangling symlink (`lstatSync(path).isDirectory()` is `false`, so `walk` collects it) or unreadable, `codexSession` throws an unhandled `ENOENT`/`EACCES` error instead of returning `{ reply, read, error }`. Likewise, a valid JSON `null` line in `stdout` throws `TypeError: null is not an object (evaluating 'event.type')` at line 324. Because `runReviewRoute` calls `codexSession` at line 520 without `try/catch` before checking `cleanup.confirmed` (line 523) and the before-and-after `snapshot` comparison (lines 528-531), an unhandled throw aborts `runReviewRoute` instead of returning `{ status: "pending", reason }` and skips reporting cleanup or worktree failures.
PROPOSAL: Wrap `readFileSync(found[0]!, "utf8")` at line 349 in `try/catch` returning `refuse(...)` on error, and guard `if (!event || typeof event !== "object") continue;` after `JSON.parse(line)` at line 323.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/batch-review-route.md:6, 15, 34-37, 43
EVIDENCE: Line 6 claims `Main was merged again before the final checks`, but `git merge-base HEAD origin/main` is still `92779f3a7703eb48eb5c139cd612f32bbe001b6b`, `origin/main` is at `5c391c1080bf79af15b55bd7fdfb05d4b5b8904a` (PR #407), and `92779f3a..HEAD` has no later merge of `main`. In addition, line 15 requires `the focused tests pass on macOS outside any sandbox`, yet `## Evidence` (lines 34-37) records only the per-file diff check and the mutation test for the new ordering check, with no recorded run of the focused macOS suite on the merged batch commit (`## State` at line 43 still says `the final checks and PR CI come first`).
PROPOSAL: Either merge `origin/main` or correct line 6 to match the actual git history, and record the unsandboxed macOS focused test run (commit, command, and pass/skip/fail counts) under `## Evidence` once the fixes are applied.
```

- F-01: fixed in `df3e09da`. The macOS session reproduced it: the bystander got SIGTERM. The reproduction and its one-character variant are now tests, and the bystander survives.
- F-02: fixed in `ae25491a`; its test failed first.
- F-03: main is merged, the Definition names it, and the run is recorded above.

This reviewer has not seen the fixes.

### Codex attempt: pending, not a stored review

One run at `8872fc814353ef529f803036b2904aecb49de8a6` through the merged route ended after one second: "You've hit your usage limit." Nothing was reviewed.

### R-2

Target: `8872fc814353ef529f803036b2904aecb49de8a6`, run by the workstream orchestrator with the prompt written for the Codex attempt.
Model: `gpt-6.2-sol` through the Copilot CLI, named in every model call of its event log, as reported by the orchestrator. This is not a run through this repository's Codex route, so the route's write boundary and model check did not apply.
Isolation: procedural. A private clone in Copilot's own sandbox, without API keys, left unchanged. 28 tool calls returned output. It read this record only down to the Reviews heading.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/scripts/triage/macos-processes.ts:76-96`; `plugins/vh-adlc/scripts/triage/owned-process.ts:139-144,225-233`
EVIDENCE: `newestProcess` skips unreadable entries when it sets the pre-run cutoff. A process already present at that point can become readable later and have a unique ID above the cutoff. If it shows the marker and shares the coalition, cleanup can signal it without establishing that it started during this run. This does not require PID reuse.
PROPOSAL: Use a start boundary that does not depend on which existing processes were readable. If that boundary cannot be established, disable marker signalling and leave cleanup unconfirmed.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/scripts/triage/macos-processes.ts:89-98`; `tests/vh-adlc/triage/owned-process.test.ts:217-231,270-277`; `plugins/vh-adlc/references/loop-settings.md:184-188`
EVIDENCE: `clientProcessesAmong` skips processes at or below the cutoff before checking their marker. An older marked process is neither stopped nor reported, so cleanup can confirm while it remains. The macOS test explicitly expects `confirmed: true` for a pre-existing process with the marker, contrary to the reference page and the batch requirement.
PROPOSAL: Check for the marker before excluding older processes from signalling. Report an older marked process as unattributed and change the test to require both that it survives and that cleanup stays unconfirmed.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/scripts/triage/owned-process.ts:287-312`
EVIDENCE: The final reap loop retries `"unavailable"` because it has a nonzero `.length`. A later empty result can erase the failed scan and allow `confirmed: true`, even though the required cleanup observation failed. The final loop also reads only `unattributed`, so it cannot block confirmation on a marked survivor first observed after `stopMarked`.
PROPOSAL: Keep a failed cleanup scan unconfirmed. Base confirmation on one final successful observation that includes both marked and unattributed survivors.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/triage/macos-processes.ts:54-66`; `tests/vh-adlc/triage/owned-process.test.ts:246-254`
EVIDENCE: `collectProcesses` adds a PID to `seen` before reading it. If that read loses the process and a later listing contains a replacement with the same PID, the replacement is skipped and the scan can settle without reading it. This is reuse during enumeration, not the accepted gap between scanning and signalling.
PROPOSAL: Do not let an earlier PID observation stand in for the identity seen in a later round. Test that a PID lost in one round and present in the next is checked again.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:319-327`
EVIDENCE: The stream parser sets `read` for any truthy `aggregated_output`, including a malformed value that is not text. The route can then accept a review whose stream showed no completed command with actual output.
PROPOSAL: Require a nonempty string for the completed command's output and add a malformed-stream regression test.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/review-route.ts:333-350,520-538`
EVIDENCE: The session search accepts any matching non-directory entry and then reads it synchronously. A matching FIFO can block beyond the reviewer timeout, and a symlink can be read as if it were the session log. The route does this before deciding whether cleanup confirmed or the worktree stayed unchanged, so either pending outcome can be prevented from returning.
PROPOSAL: Return cleanup and worktree failures before inspecting the session log. Require a regular session log and refuse links or other file types without following or blocking on them.
```

- F-01 to F-04: the design was simplified instead of patched again, in `c4181b30`.
- F-05 and F-06: fixed in `99572b49`.

This reviewer has not seen the fixes.

### R-3

Target: `4e29e47655003a382c05fb112ba79662e366c9e0`, run by the workstream orchestrator.
Model: `gpt-6.2-sol` through the Copilot CLI, named in all 13 final model call records of its event log, as reported by the orchestrator. As with R-2, this is not a run through this repository's Codex route.
Isolation: procedural. A private clone in Copilot's own sandbox, left unchanged. 31 of 33 tool calls returned substantial output. Its reads of this record reached the Reviews heading and the target line of R-1, and none of the earlier findings.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/triage/macos-processes.ts:59-73,113-120; plugins/vh-adlc/scripts/triage/owned-process.ts:295-306
EVIDENCE: The process list is accepted before the marker reads begin. If a listed process forks and exits after its facts were read but before its marker is checked, the marker lookup can fail and count as no marker. Its child was not in the original list. Cleanup can then confirm while the child is still running.
PROPOSAL: Include marker reads in the completeness check. Treat a process lost during that phase as an incomplete round, and add a regression for a process that exits between the facts read and the marker read.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:348-365; plugins/vh-adlc/references/loop-settings.md:40
EVIDENCE: The session search checks whether an entry is a directory before checking its name. A directory with the matching rollout name is therefore ignored as a candidate. If one regular log also matches, the route accepts it instead of refusing the ambiguous search.
PROPOSAL: Count matching names before classifying entries, and require exactly one match that opens as a regular file. Test a matching directory alongside a matching regular log.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:372-387; docs/internal/maintenance/codex-review-attestation.md, Definition
EVIDENCE: An approval record with an unrecognized guardian model only fails when that model adds a second distinct name. If the guardian names the same model as the reviewer turn, the map still has one entry and attestation succeeds. The existing unknown-helper test only uses a different model name.
PROPOSAL: Validate the guardian identity separately from the distinct-model count. Add a test where an unrecognized guardian reports the reviewer model.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:42-45,478-495; plugins/vh-adlc/scripts/loop/cli.ts:247-250; plugins/vh-adlc/references/loop-settings.md:190-193
EVIDENCE: The route runs Git discovery before it reaches protectedLinkCheck. If HEAD is already missing, Git can reject the repository at that point and the CLI returns status error, not the documented retryable pending result. The direct link-check tests cover the index but do not exercise this route path.
PROPOSAL: Return a retryable pending result when protected metadata prevents Git discovery. Keep the final index and HEAD checks after the worktree walk, and cover a missing HEAD through the route.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/triage/owned-process.ts:288-294; docs/internal/maintenance/batch-review-route.md, Definition
EVIDENCE: The change from 53ef6cb0 retries denied group probes on Linux as well as macOS. On the base, an unknown probe stopped the loop without confirming. On the reviewed commit, a later ESRCH can confirm the same Linux run. The Definition authorizes this retry on macOS and preserves Linux cleanup behavior.
PROPOSAL: Restrict the unknown-probe retry to macOS and test that Linux still leaves an unknown group unconfirmed.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/batch-review-route.md:18-19,51; .github/workflows/ci.yml:112-124
EVIDENCE: GitHub Actions run 51024269907 passed at the exact target, but its macOS job does not run loop/review-route.test.ts or loop/run-review-script.test.ts. The record's full local macOS result is for 4567b69c, before the final merge changed check.test.ts and both manifests. Here, 24 selected parser and link-check tests passed, but the sandbox cannot nest Seatbelt and denied the cleanup fixtures' writes under /tmp.
PROPOSAL: Run the required focused macOS suite outside the sandbox at the corrected target and attach the commit-bound result.
```

- F-01 and F-05: fixed in `ad694360`.
- F-02, F-03 and F-04: fixed in `1013568b`.
- F-06: the final run is bound to the last commit that changes code, and its output is kept.

This reviewer has not seen the fixes.

### R-4

Target: `980193b7a6a4621be5c44531e8b5d18d408d9746`, run by the workstream orchestrator.
Model: `gpt-6.2-sol` through the Copilot CLI, named in all 19 final model call records of its event log, as reported by the orchestrator. As with R-2, this is not a run through this repository's Codex route.
Isolation: procedural. A private clone in Copilot's own sandbox, left unchanged. 38 of 40 tool calls returned substantial output. No tool record in its event log holds the text of an earlier finding.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/triage/owned-process.ts:201-215,281-284; plugins/vh-adlc/references/loop-settings.md:184-186
EVIDENCE: macOS cleanup signals a numeric process group after the client exits and again after the grace period. If the original group disappears and its ID is reused before either signal, the signal can reach an unrelated group. The `groupAbsent` flag only helps if a previous call observed ESRCH. The base commit has the same group-signalling race.
PROPOSAL: Keep the group identity anchored through cleanup. If ownership cannot be established, leave cleanup unconfirmed without sending a signal.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/triage/macos-processes.ts:33-36,73-85; docs/internal/maintenance/batch-review-route.md:14-15
EVIDENCE: Apple's XNU `bsd/kern/proc_info.c:379-480` caps the internal PID buffer at the process count plus 20 before taking the process-list lock. If the list grows beyond that capacity before enumeration, the call can return a truncated list successfully. The batch checks only its own 100,000-entry capacity, and `collectProcesses` cannot detect a PID the kernel omitted. Cleanup can therefore confirm while a leftover is still running. The base uses macOS `ps`, which enumerates through `KERN_PROC` and retries buffer exhaustion, so it does not have this specific truncation race. Its marker scan can miss leftovers independently.
PROPOSAL: Use an enumeration API that reports truncation, and treat an incomplete listing as a failed scan. Add a check where the kernel's listing capacity is smaller than the caller's buffer.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/triage/owned-process.ts:136-143,289-307
EVIDENCE: `settledSuspects` checks the deadline before sleeping but not before the next scan. An independent check with one suspect, a 10 ms budget and an empty second observation returned `scans:2, pastDeadline:true, result:[]`. That empty result can confirm cleanup after the reap window has expired with a suspect still outstanding at the last in-window observation.
PROPOSAL: Recheck the deadline after waking and retain the last nonempty result if the window expired. Cover this case in the existing settle test.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:382-395; tests/vh-adlc/loop/review-route.test.ts:397-407
EVIDENCE: The unknown-approval check tests whether `payload.guardian` is truthy. A malformed record with a present but falsy guardian field is ignored and can leave the reviewer's model attested. Codex 0.179.0 omits `guardian` for ordinary responses, so absence and a present malformed value are distinguishable. The current tests cover only truthy guardian objects.
PROPOSAL: Check for the field's presence and refuse it unless the record matches the documented helper shape. Add a malformed-field case to the existing parser tests.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:492-495,537,556; plugins/vh-adlc/scripts/loop/cli.ts:221-224,249-252; docs/internal/maintenance/batch-review-route.md:17
EVIDENCE: The new guard covers a `HEAD` already missing at entry. If Git metadata becomes unreadable after that guard, the commit lookup or either snapshot can throw. The CLI then emits `status: "error"` instead of the promised retryable `pending` outcome.
PROPOSAL: Return a retryable pending result when the route cannot read Git metadata during verification. Cover metadata loss after the initial guard, not just before it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/triage/owned-process.ts:117-134; docs/internal/maintenance/batch-review-route.md:16
EVIDENCE: The Linux group probe still matches the base, but cleanup does not when `/proc/self/environ` is unavailable. The base falls back to `ps`; this batch skips marker discovery and makes the suspect scan unavailable, so cleanup cannot confirm even when the group is gone.
PROPOSAL: Preserve the base fallback on Linux without allowing macOS to signal scan results. Add a Linux check for the no-proc path.
```

- F-01: no change. Main has the same race; it is under Known limits.
- F-02: narrowed in `34d07ce4` with a second listing; the rest is under Known limits.
- F-03 and F-06: fixed in `34d07ce4`.
- F-04: fixed in `484c6ca2`.
- F-05: moved to [#431](https://github.com/michielvha/vh-adlc/issues/431), because nothing is accepted wrongly. The Definition now promises pending only for metadata that is unreadable at the start.

The orchestrator set the end point before this round: a wrong confirmation that needs a race inside one scan and is no worse than main becomes a known limit for the owner to weigh.

This reviewer has not seen the fixes.

### R-5

Target: `85eecabd17670d51b51f2a4073f6fa1d7c71aaf8`, run by the workstream orchestrator and limited to the changes since the R-4 target.
Model: `gpt-6.2-sol` through the Copilot CLI, named in all 11 final model call records of its event log, as reported by the orchestrator. As with R-2, this is not a run through this repository's Codex route.
Isolation: procedural. A private clone in Copilot's own sandbox, left unchanged. All 23 tool calls returned output. It read this record only down to the Reviews heading.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/batch-review-route.md:15,35; plugins/vh-adlc/scripts/triage/owned-process.ts:145-152,305-316; plugins/vh-adlc/scripts/triage/macos-processes.ts:76-88
EVIDENCE: `settledSuspects` checks the deadline before calling the scanner, but the scanner can discard an incomplete round and start another after the deadline. In an independent clock-controlled check, the first scan named a suspect, the retry began at 90 with a deadline of 100, and its complete round began at 101. `settledSuspects` returned `[]`, which can confirm cleanup despite the last complete in-window scan naming a suspect.
PROPOSAL: Keep the last suspect result unless a complete clean observation finishes within the reap window. Keep failed scans final, and add a regression test that crosses the deadline inside a scan retry.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/batch-review-route.md:68,70
EVIDENCE: The record says main does not notice a helper that shows the marker and never sees a leftover omitted from both new listings. At `53ef6cb0`, `owned-process.ts:125-129` matches the exact marker token in `ps` command text. The new scanner also checks arguments (`macos-processes.ts:130-139`), so main can detect a helper with the marker in its arguments through a separate enumeration.
PROPOSAL: Say that main does not detect leftovers by coalition or unreadable process details, but can detect a marker visible in `ps` command text. Do not equate omission from the new listings with omission from main's scan.
```

- F-01: no code change. It is under Known limits, by the end point set before R-4.
- F-02: the two sentences under Known limits are corrected.

The review reports no process that main would not stop, no weaker model check and no change outside macOS.

## After the last review

Main at `ec6183c640d66e3007c82f898000ab0c1f6cd82b` was merged after R-5, and the plugin version became 0.59.2, because main had taken 0.59.1. Of the batch's own files, only the version line in the two manifests changed after the R-5 target, and this record. In `plugins/vh-adlc`, `.vh-adlc`, `tests/vh-adlc` and `.github` the merge brought in the two version lines and `vh-adlc.lock.json`; the rest is `internal/fresh` with its command, the remote-gui plugin, and their tests and documents. None of these is a review input, so R-5 stays current. `check` and `loop/plugin-version` ran again on the merged tree: 148 pass, 0 fail.

## State

Review complete: R-5 left no finding open that needs a code change. PR CI on the final head and the owner's approval remain. The Definition is left as reviewed, so it still names main at R-5 and version 0.59.1.
