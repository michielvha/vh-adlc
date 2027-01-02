---
status: in-progress
status_description: "Accepted by the owner on 2027-01-02 at 6beedb70. T12 to T22 are built, and T24 handles implementation review R-2. T23, the two real Codex runs for AC-06, waits until Codex can be used again on 2027-01-05."
issue: https://github.com/michielvha/vh-adlc/issues/205
branch: feat/maintenance-reviewer-role
goal: "A repository can route the independent review of bounded maintenance to its configured reviewer CLI, and one that does not keeps today's behavior."
covers:
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/references/maintenance-review.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/review-protocol.md
  - docs/reference/agents-and-roles.md
  - docs/user-guides/configuring-a-repository.md
  - tests/vh-adlc/loop/
  - tests/vh-adlc/evidence/maintenance-review-route/
---

# Plan: Maintenance reviewer role

An optional `maintenance_reviewer` role in `.vh-adlc/loop.yaml` sends the independent review of a small repair
to the reviewer CLI the repository configured, with the checks feature reviews already get.

## Context

### Owner summary

Small repairs go through bounded maintenance: a short record instead of a feature document, and one independent
review. The configured Codex route only reviews feature documents, so sessions have had to assemble a `codex exec`
command by hand for each repair review.

After this change, a repository can add a `maintenance_reviewer` entry to its loop settings. The entry on the default
branch counts, for every commit. The reviewer then gets the existing maintenance review instructions, the record, the
commit and the outcome you authorized. It runs in a private clone with the same write protection, limited environment
and model check as an implementation review.

Without the entry nothing changes: the host's own reviewer does the work, even in a repository that already sends
feature reviews to Codex. The cost is one more role name, one more review kind and one settings entry per
repository.

Older plugin versions refuse a settings file with the new role. Every machine that works on a repository
therefore needs the new plugin before that repository adds the entry. For that reason this feature does not add
the entry to vh-adlc's own settings; that is a separate small change once the release is installed.

Left out: audit repairs, which keep their own review procedure, and repairs whose record lives apart from the
source. In a repository that sends maintenance reviews to a CLI, that second kind stays pending with today's
handoff.

Nothing is implemented yet. The one advisory review returned four findings, all applied in this revision. The Test
Plan lists planned checks, including one real Codex review on macOS and one on Linux. The feature's own
implementation review runs on a Linux host, because a reviewer inside the macOS sandbox cannot start the route's
tests. Acceptance authorizes implementation on a feature branch, those two Codex runs and that review. The merge
and the settings entry need separate approval.

### Background

**Harm.** Every bounded repair in a repository that wants Codex reviews is affected, and it does not heal. Seven
maintenance records in this repository describe a Codex review an operator ran by hand, for example
`docs/internal/maintenance/review-records-trailing-space.md:136` and
`docs/internal/maintenance/test-value-phase2.md:170`. Each run repeated the clone, the environment allowlist and
the lookup of the served model in the session log. Nothing checks that a hand-built run did all of that.

**Simplest alternative without machinery.** Keep the handoff in `references/maintenance-review.md:50`, where an
operator runs the review. It works, but it repeats that manual work for every repair and leaves the isolation to
the operator's care. The route already does all of it for implementation reviews, so one role, one kind and one
prompt reuse it without a second transport.

Current state:

- `route --operation "maintenance review"` answers `unknown operation maintenance review`, and
  `review --kind maintenance` answers `--kind must be spec or implementation` (both run on 2026-12-22 at
  `81bc8ae2`; `plugins/vh-adlc/scripts/loop/cli.ts:216`).
- The roles are a fixed list, and settings with any other role are refused
  (`plugins/vh-adlc/scripts/loop/settings.ts:13`, `:256`). The same list guards the per-user override file
  (`settings.ts:232`).
- The prompt is always the feature reviewer's instructions (`plugins/vh-adlc/scripts/loop/cli.ts:56`).
- `runReviewRoute` exports the commit for a spec review and prepares a private clone for any other kind
  (`plugins/vh-adlc/scripts/loop/review-route.ts:447`).
- `route` and `review` read the reviewer roles from the default branch
  ([reviewer settings from the default branch](reviewer-settings-source.md)).
- The route accepts any reply that opens with `FINDING:` or `CRITERION:` (`review-route.ts:253`). For a feature
  review `vh-adlc review check` then validates the stored records. A maintenance record has no such check, and its
  review returns only complete findings or `NO FINDINGS` (`plugins/vh-adlc/references/maintenance-review.md:21`).
- Bounded maintenance dispatches an independent context and never reads a route
  (`plugins/vh-adlc/references/lifecycle.md:188`).

## Scope

In scope:

- The optional role `maintenance_reviewer`, the operation `maintenance review` and the review kind `maintenance`.
- The bounded maintenance procedure reading that route before it dispatches a review.
- The reference and user documentation of the role.

Out of scope, by name:

- Adding the role to this repository's `.vh-adlc/loop.yaml`. It follows as its own change once every machine that
  works here runs the release.
- Audit repairs, which are reviewed under `references/audit-review.md`.
- Any change to how feature reviews run.

Not handled: a paired task, whose record and source are separate targets, on a command route. The route binds one
commit, so that review stays pending with the existing handoff.

## Design

**Role and route.** `maintenance_reviewer` joins `LOOP_ROLES` and `REVIEWER_ROLES` in `settings.ts`, and the
operation `maintenance review` maps to it. Validation, the per-user executable override and the host fallback
without a process boundary then apply as for the other reviewer roles. An absent entry means `host` with no model,
as for every role. It never inherits from `implementation_reviewer`, so an upgrade changes nobody's reviewer.

**Command.** `cli.ts review --kind maintenance` takes the record path in `--document` and a new flag,
`--outcome`, holding the authorized outcome. The caller passes the outcome so that the reviewer can compare the
record with what was authorized. On a command route, a call without `--outcome` is refused before the reviewer
starts. The record path reuses `--document` because `--record` already carries rung results in this command line.
On a host route the command prints the route and runs nothing, like the other kinds.

A caller that asked `route` first passes what it answered in `--expected-route` and, when it named a model,
`--expected-model`. When the route or its model is another one by then, `review` stays pending and starts nothing. Both
flags are optional and work for every review kind.

**Prompt.** For this kind the prompt is `references/maintenance-review.md` followed by a dispatch section: the
repository directory, record path, exact commit, authorized outcome, docs revision and its cache directory, the
absolute path of the plugin's `references/` directory for the shared procedure, and any repository instruction
files. It asks for the `TARGET:` line and states the existing rule for a page missing from the cache
(`PAGE NOT CACHED: <page>`). It carries no feature reviewer instructions, criteria or review scope, and no lenses,
which are checks for specs.

**Run and reply.** The run takes the implementation path unchanged: a private clone, the process boundary, the
environment allowlist, the before and after comparison, and model attestation. One check is new, because no later
step validates these records. A maintenance reply is `ready` only when its body is exactly `NO FINDINGS` or a list
of complete finding records, each with the standard's six fields in order and its listed values for `KIND` and
`SEVERITY`. A field's text may run over several lines. Anything else, criterion records included, is `pending`. On
`ready`, the caller stores the returned records in the maintenance record with the outcome's target, model and
isolation. A `ready` reply alone does not complete the task; the freshness and open-finding rules in
`lifecycle.md` still decide.

**Procedure.** Step 5 of bounded maintenance in `lifecycle.md` runs `review --kind maintenance` at the exact
commit. That one call reads the reviewer from the default branch, so neither the commit nor an uncommitted edit can change
it. When it answers `host`, the current dispatch follows: a model the owner named is the requested model, otherwise a model
the route names, otherwise none. Two cases are settled before the call, with a `route` call whose answer goes into `review` as described
above, so a change in between can't bypass them. When the owner named a model, it is
compared with the model of a command route in the settings on the default branch, and a different one leaves
`review pending`; the same one goes to that route. A paired task whose settings name a command route also stays pending. Those cases and a
`pending` outcome use the existing handoff. In `review-protocol.md`, the rule against launching another CLI
automatically gains one exception: a command route the repository configured.

**Network.** The route's process boundary does not restrict network access on either platform: the Linux command
only adds user and PID namespaces, and the macOS profile only denies file access
(`plugins/vh-adlc/scripts/triage/owned-process.ts:81`, `:184`). `loop-settings.md` says so for all three reviewer
roles and leaves network limits to the CLI's own arguments.

**Upgrade and rollback.** Existing settings files stay valid. A plugin older than this release refuses a
`loop.yaml` or `loop.local.yaml` that names the role, and stops every loop operation that reads it.
`loop-settings.md` gives the minimum version and the order: update every machine, then add the entry; remove the
entry before going back.

## Acceptance Criteria

- [ ] AC-01: In a repository whose settings do not name `maintenance_reviewer`, a maintenance review runs on the
      host, even when `implementation_reviewer` has a command route. It requests a model only when the owner named
      one. Every other operation keeps its route.
- [ ] AC-02: The `maintenance_reviewer` entry on the default branch decides the route of a maintenance review, whatever
      the reviewed commit or the working tree holds. It is validated and overridden per user like the other reviewer
      roles.
- [ ] AC-03: The configured CLI receives the maintenance review instructions with the record, commit, authorized
      outcome and docs revision, and none of the feature reviewer's instructions. Without an authorized outcome it
      is not started.
- [ ] AC-04: A maintenance review on a command route runs in a private clone, and complete finding records or
      `NO FINDINGS` come back ready to store, byte for byte. A reply with an incomplete finding, a criterion record
      or text before the records, or from a model other than the configured one, leaves the review pending.
- [ ] AC-05: The bounded maintenance procedure uses the configured route. On a command route it leaves the review
      pending for a paired task and for an owner-named model that differs from the route's. The documentation
      defines the role, its default, the minimum plugin version, the upgrade order and the network limit.
- [ ] AC-06: Committed records of one real Codex review on macOS and one on Linux show that the route finds a
      change a repair made outside its record's affected paths, with the configured model attested.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/settings.test.ts`: with no settings, and with settings that route both existing reviewer roles to a command, `maintenance review` resolves to `maintenance_reviewer` on `host` without a model; the existing operation table still passes. `tests/vh-adlc/loop/cli.test.ts`: `review --kind maintenance` prints that host route and starts nothing. The rule for an owner-named model is read in `lifecycle.md` with AC-05 |
| AC-02 | `tests/vh-adlc/loop/settings.test.ts`: a host entry with a model and a command entry resolve as declared, a command entry without a model is refused, and a `loop.local.yaml` entry replaces only the executable. `tests/vh-adlc/loop/cli.test.ts`: with one stub CLI committed on the default branch and another at the reviewed commit, `review --kind maintenance` starts the one on the default branch |
| AC-03 | `tests/vh-adlc/loop/cli.test.ts` with a stub CLI that saves its prompt: the prompt holds the text of `maintenance-review.md` and each dispatch value, and not the heading `# vh-adlc reviewer`; without `--outcome` the command fails and the stub leaves no file |
| AC-04 | `tests/vh-adlc/loop/review-route.test.ts` with stub CLIs for kind `maintenance`: the working directory is a clone at the commit and not the owning worktree; two complete findings, one with evidence over several lines, and `NO FINDINGS` each return `ready` with their bytes kept; a finding without `PROPOSAL`, a finding with an unlisted severity, prose before a finding, a criterion record alone, a criterion record after a finding, and another model each return `pending` |
| AC-05 | Manual procedure: the implementation reviewer reads `lifecycle.md` step 5, `maintenance-review.md`, `review-protocol.md`, `loop-settings.md`, `agents-and-roles.md` and `configuring-a-repository.md`, and confirms each statement the criterion lists, with the role in the Terms table of `loop-settings.md`, and that no sentence in them contradicts it. `bun test tests/vh-adlc/maintenance/discovery.test.ts` passes |
| AC-06 | Manual procedure, once per platform: in a scratch repository with a committed maintenance record and a repair that also edits a file outside `Affected paths`, configure the role with the Codex arguments the user guide gives for that platform and run `cli.ts review --kind maintenance` from the feature branch, outside any sandbox. Pass: `status` is `ready`, `model` equals the configured model with `codex-session` attestation, and a finding names the extra file. Keep the script, the code commit it ran at and both outcomes in `tests/vh-adlc/evidence/maintenance-review-route/`. The implementation reviewer checks both outcomes against these conditions and confirms that the route code has not changed since that commit |

The feature's implementation review runs through the configured Codex route on a Linux host. A reviewer inside the
macOS profile cannot start another sandbox (`plugins/vh-adlc/references/loop-settings.md:191`), so there it could not
run the route tests. PID namespaces do nest on Linux: `unshare --user --map-current-user --pid --fork --kill-child`
run inside itself exited 0 on the owner's Fedora host on 2026-12-22.

## Tasks

- [x] T12 `tests/vh-adlc/loop/settings.test.ts` - `maintenance review` resolves to `maintenance_reviewer`, on `host` without a model unless the entry says otherwise; validation and the per-user executable apply; fails because the operation and role are unknown (AC-01, AC-02)
- [x] T13 `plugins/vh-adlc/scripts/loop/settings.ts` - the role joins both role lists and the operation maps to it; T12 and the existing settings tests pass (AC-01, AC-02)
- [x] T14 `tests/vh-adlc/loop/cli.test.ts` - `review --kind maintenance` prints a host route and starts nothing, a stub CLI's saved prompt holds the maintenance instructions and each dispatch value but not `# vh-adlc reviewer`, and a call without `--outcome` starts nothing; fails because the kind is refused (AC-01, AC-03)
- [x] T15 `plugins/vh-adlc/scripts/loop/cli.ts` - the kind, `--outcome` and the maintenance prompt; T14 passes (AC-01, AC-03)
- [x] T16 `tests/vh-adlc/loop/review-route.test.ts` - the maintenance replies the Test Plan lists for AC-04 and the private clone; the incomplete and mixed replies fail because they come back `ready` (AC-04)
- [x] T17 `plugins/vh-adlc/scripts/loop/review-route.ts` - a maintenance reply is `ready` only as complete finding records or `NO FINDINGS`; T16 passes (AC-04)
- [x] T18 `tests/vh-adlc/loop/cli.test.ts` - the tests that hold different settings on the default branch, at the reviewed commit and in the working tree also run for `review --kind maintenance`: only the CLI on the default branch starts; fails when the role is left out of `REVIEWER_ROLES` (AC-02)
- [x] T19 `plugins/vh-adlc/references/loop-settings.md`, `docs/reference/agents-and-roles.md`, `docs/user-guides/configuring-a-repository.md` - the role, its default, the minimum plugin version, the upgrade order and the network limit; `glossary.test.ts`, `discovery.test.ts` and `check.test.ts` pass (AC-05)
- [x] T20 `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/references/maintenance-review.md` - bounded maintenance reads the route before it dispatches, with the two cases that stay pending; `discovery.test.ts` passes (AC-05)
- [x] T21 `tests/vh-adlc/evidence/maintenance-review-route/run.sh`, `tests/vh-adlc/loop/maintenance-review-script.test.ts` - one command builds the scratch repository, runs the review and checks the pass conditions; with a stub CLI it accepts a finding that names the extra file and rejects `NO FINDINGS` (AC-06)
- [x] T22 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json`, `docs/reference/compatibility.md` - plugin 0.78.0, the minimum version the documentation names, with the upgrade note; `check-plugin-version.sh` passes (AC-05)
- [x] T24 `plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/scripts/loop/settings.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts`, `plugins/vh-adlc/references/lifecycle.md`, `tests/vh-adlc/evidence/maintenance-review-route/run.sh` and their tests - what R-2 found: broken settings at the reviewed commit don't stop the reviewer, a finding number has two digits, a shortened target counts only when Git resolves it to the commit, a route that changed since the caller read it leaves the review pending, and the evidence script looks at `WHERE` and `EVIDENCE`; each new test failed before its fix (AC-02, AC-04, AC-05, AC-06)
- [ ] T23 `tests/vh-adlc/evidence/maintenance-review-route/` - the script's outcome from one real Codex review on macOS and one on Linux, at the same code commit (AC-06)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `0c1e58d3` | gpt-6.2-sol | procedural | Advisory pass through the Codex command route: 4 should-fix |
| 2026-12-22 | R-1 | spec | `faa799fa0a7d63b04bda976c2ea11a6c7792dcec` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-1 | spec | `6beedb70d20a3c2244bf5cf38091b4f1b353e0de` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-2 | implementation | `fd8c02690a03881814bba584aadfef5debda2586` | gpt-6.2-sol | procedural | AC-01 met, AC-03 and AC-06 not verified, AC-02, AC-04 and AC-05 not met; 1 should-fix |
| 2027-01-02 | R-1 | spec | `7bb14a5301977ec868ce2bcfacb393a3663475f1` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (Procedure), Acceptance Criteria (AC-02, AC-05)
EVIDENCE: `cli.ts:137-144` resolves `route` from working-tree settings, while `cli.ts:217-222` resolves `review` from settings committed at the review target. The procedure can therefore check the owner's requested model against one configuration and launch a reviewer using another.
PROPOSAL: Bind maintenance route selection and execution to the same committed configuration. Test that an uncommitted settings change cannot alter the reviewer selection.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (Role and route, Procedure), Acceptance Criteria (AC-01)
EVIDENCE: `maintenance-review.md:52-53` requires the owner's explicitly requested model even when no reviewer role is configured. AC-01 promises a host review without a requested model unconditionally.
PROPOSAL: Preserve explicit owner model requests when the route has no model. Test both a default dispatch and an explicitly requested model.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Run and reply), Acceptance Criteria (AC-04), Test Plan (AC-04)
EVIDENCE: `review-route.ts:253-257` accepts any body beginning with `FINDING:`. Feature reviews have subsequent document validation, while maintenance completion is explicitly outside feature gates (`lifecycle.md:203-207`). Rejecting criterion records alone still allows incomplete finding records to be returned as ready to store.
PROPOSAL: Require complete maintenance finding records or exactly `NO FINDINGS` before returning `ready`. Include incomplete and mixed-record replies in the tests.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Test Plan (AC-03, AC-04, AC-06)
EVIDENCE: This repository configures its implementation reviewer as a command route in `.vh-adlc/loop.yaml`. `loop-settings.md:191-196` explicitly states that a reviewer inside the macOS Seatbelt profile cannot execute tests requiring another Seatbelt boundary. The pinned feature-document convention requires executed evidence for a `met` verdict.
PROPOSAL: Specify an independent verification procedure outside the enclosing sandbox, with access to both platforms and the exact implementation commit. Include its execution authority in the acceptance scope.

### R-2

CRITERION: AC-01 In a repository whose settings do not name `maintenance_reviewer`, a maintenance review runs on the host, even when `implementation_reviewer` has a command route. It requests a model only when the owner named one. Every other operation keeps its route.
VERDICT: met
EVIDENCE: At the target above, the settings and CLI tests returned `host` with no model and did not start the configured implementation reviewer. The existing operation mapping and resume tests passed. `lifecycle.md:204-209` tells the host dispatcher to pass no override when neither the owner nor the route names a model. No host reviewer was started.

CRITERION: AC-02 The `maintenance_reviewer` entry on the default branch decides the route of a maintenance review, whatever the reviewed commit or the working tree holds. It is validated and overridden per user like the other reviewer roles.
VERDICT: not met
EVIDENCE: At the target above, settings tests passed validation and per-user override cases. The scratch Git probe showed that `route`, `review`, and `route --operation resume --continues "maintenance review"` all chose the default-branch model over different reviewed-commit and worktree models. But with a valid command entry on the default branch, `review` exited 2 because the reviewed commit's own `maintenance_reviewer` entry lacked a model. `cli.ts:300` validates the target's reviewer entry while loading prompt context, so the target can prevent the default branch's chosen reviewer from running. The probe stopped before launching a reviewer.

CRITERION: AC-03 The configured CLI receives the maintenance review instructions with the record, commit, authorized outcome and docs revision, and none of the feature reviewer's instructions. Without an authorized outcome it is not started.
VERDICT: not verified
EVIDENCE: At the target above, the CLI test rejected missing and whitespace-only outcomes without starting the stub. The prompt probe found the maintenance instructions and dispatch values, no feature reviewer instructions, lens, or scope, and the order `MODEL`, `TARGET`, records. The test that captures what the configured CLI actually receives needs the process boundary and was not run.

CRITERION: AC-04 A maintenance review on a command route runs in a private clone, and complete finding records or `NO FINDINGS` come back ready to store, byte for byte. A reply with an incomplete finding, a criterion record or text before the records, or from a model other than the configured one, leaves the review pending.
VERDICT: not met
EVIDENCE: At the target above, the production parser probe preserved valid record bytes and rejected a missing proposal, an empty field, leading prose, and criterion records. It accepted a finding headed `F-1`, although the pinned format requires at least two digits. The route also accepted a seven-character target prefix in its comparison, without verifying that it uniquely identifies the requested commit; it rejected a different full target. See `review-route.ts:287,332,732-739`. Private-clone and model-mismatch tests need the process boundary and were not run.

CRITERION: AC-05 The bounded maintenance procedure uses the configured route. On a command route it leaves the review pending for a paired task and for an owner-named model that differs from the route's. The documentation defines the role, its default, the minimum plugin version, the upgrade order and the network limit.
VERDICT: not met
EVIDENCE: At the target above, the scratch probe got `host` from the preflight, advanced the default branch, then saw `review` enter the command path on the same target. The probe stopped at the missing-outcome guard, but `cli.ts:272-300` has no guard for paired work or the owner's requested model once an outcome is supplied. `lifecycle.md:193-212` checks both restrictions only against the preflight answer, so a route or model change between calls can bypass them. It also does not explicitly say what to do when a command route matches the requested model. The protocol says `pending` and `error` stop dispatch; the scratch probe observed `pending` for an ambiguous default branch, including on resume. The role, upgrade order, and network guidance agree across the reviewed documentation, and the five discovery tests passed.

CRITERION: AC-06 Committed records of one real Codex review on macOS and one on Linux show that the route finds a change a repair made outside its record's affected paths, with the configured model attested.
VERDICT: not verified
EVIDENCE: At the target above, `git ls-tree` found the evidence runner but no committed platform outcomes. Neither real Codex run can happen before 5 January, and neither was run. `bash -n` accepted the runner. A separate probe showed that its pass condition accepts an unrelated finding that merely mentions `config/limits.txt` in `PROPOSAL`. The retained outcomes need inspection for a finding that actually identifies the out-of-scope change.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/lifecycle.md:216-219`
EVIDENCE: `cli.ts` calls `savedRecords` for every ready maintenance reply. A direct probe confirmed it creates a separate read-only copy. The feature protocol removes that copy after `review check`, but maintenance step 6 has no such check and does not tell the caller to remove the scratch directory.
PROPOSAL: Skip the extra file for maintenance replies, or tell the caller to remove the scratch directory after storing the records.

## Sources

- [Issue #205](https://github.com/michielvha/vh-adlc/issues/205): the gap, the proposed kind, the request to test on
  both platforms, and the note that network access was on in a hand-run review.
