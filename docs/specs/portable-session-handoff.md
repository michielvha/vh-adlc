---
status: draft
status_description: "Independent review found blocked native confirmation and private input handling. Awaiting the owner's choice of export path."
issue: null
goal: "The owner can save the context needed to resume an interrupted task in a fresh session."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/
  - docs/get-started/installation.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/handoff/
---

# Plan: Portable session handoff

Add one explicit operation that saves the current task context in a private Markdown note.

## Context

### Owner summary

In the interactive Codex CLI, select `vh-adlc-handoff` and send `save` with the selection. In the interactive Claude Code CLI, start the message with `/vh-adlc:vh-adlc-handoff save`. Confirm that save in the client's permission prompt. The skill returns the absolute path of a private temporary Markdown note with the task, decisions, workspace, observed results and next action. Keep a private copy if you need it beyond host cleanup. If the client cannot require a human confirmation or storage fails, the reply includes the reason and redacted Markdown source.

Use the note as a reference when starting the next session through the normal workflow. Review the note and supply the relevant facts and current request in your own words. Select the receiving workspace and verify its state through that workflow. The owner chose export only and one human confirmation for every write on 2026-11-29. The native checks below are planned. Acceptance authorizes implementation of this scope. The implementation procedure first pushes a documentation-only claim to the default branch under the owner's standing authorization for docs-only pushes. Public delivery requires separate authorization and a linked issue.

### Background

An interrupted task can leave the next agent missing a worktree, earlier checks or an owner decision. How often this occurs is unmeasured. It can cost the owner another investigation or send the agent to the wrong checkout, and lasts until someone finds the missing context. A free-form handoff is the simplest alternative. A short export skill earns its place by preserving the same facts in an owner-readable artifact at each explicit invocation.

Feature resume already resolves an issue, feature document or branch (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`). Writer authority follows the existing procedure, including legacy handoff and shared reservations (`plugins/vh-adlc/references/authority.md:189-219`). The package checker enumerates and classifies skill directories (`tests/vh-adlc/check.test.ts:237`).

## Scope

- Save a private Markdown note after explicit invocation and a per-write human confirmation in the supported interactive CLI.
- Document how to use the note as a reference for ordinary continuation.
- The owner approved leaving native receive, repository-state gathering, execution and workspace transfer outside the export skill.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Handoff note | A private Markdown file with the context needed to resume an interrupted task. |

### Export

The current user requests an export with `save` and the skill invocation described above. A missing or different argument, a skill reference inside quoted task material or a turn without a new export request gets invocation guidance without a writer call. Other shared-package hosts get guidance to use a supported CLI. The skill's request check controls when it offers the operation. The trusted authorization for a write is the host's native human approval of the exact writer call. Skill loading, text in the model context, a previous approval and automatic approval cannot supply that authorization.

Set Codex `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml` and Claude Code `disable-model-invocation: true` in its frontmatter. These discovery settings complement the check for the current user's request.

Bundle one fixed executable writer at `plugins/vh-adlc/skills/vh-adlc-handoff/scripts/write-note`. The installed skill uses its canonical installed path as a single direct command. For Codex, the owner's interactive profile uses a read-only sandbox, `approval_policy = "on-request"`, `approvals_reviewer = "user"` and an active `prefix_rule` with `decision="prompt"` matching the writer path. Require an effective `prompt` decision for the actual argv across the loaded rule layers. For Claude Code, require an interactive user approval mode with the active `permissions.ask` rule `Bash(<absolute-installed-writer-path> *)` matching the call and bypass disabled. The implementation must establish the effective host mode, approval recipient and command policy through client-owned state or diagnostics before invoking the writer. A user or model assertion about the policy is insufficient. Document setup and verification for the active profile, including rechecking the path after upgrade. The skill makes no policy changes.

Each prompt explains that the requested call will write the redacted handoff note to a private temporary directory. Use a one-time approval for that specific call and its payload. A denial or cancellation ends the attempt. When the effective policy cannot establish a fresh native human prompt, including automatic approval, bypass or a preapproved call, return the redacted Markdown in the current reply without invoking the writer. An interrupted or retried call needs a new prompt.

Summarize verified task facts already present in the conversation. Include the objective, pertinent decisions and open questions, expected workspace, observed results and their evidence, required artifacts and the next action or blocker. Separate observed results from pending work and label any missing or stale information. For Git work, include the known checkout, branch state, commit and names of relevant staged, unstaged or untracked paths. For non-Git work, include the working directory and required artifacts. Reference existing documents and results without reproducing them. Omit credentials, credential-bearing URL components, sensitive output and raw transcripts. Gathering more repository state or opening mentioned artifacts belongs to the normal workflow.

Pass redacted Markdown as data in a single size-bounded, unpadded base64url operand after `--`. Validate the token grammar and decoded UTF-8. The call contains the fixed command and data operand. The writer never evaluates the data as code or derives a path from it. Take the selected workspace root from the invocation working directory, with a Git checkout's canonical root as the exclusion boundary. Resolve the configured temporary parent and workspace boundary before creating anything. If the parent resolves inside the boundary or is unsuitable, try the host's standard temporary directory under the same check. If neither is safe or the workspace boundary cannot be established, report a handled storage failure. Create a fresh owner-only directory under the validated parent. Write to an owner-only staging file and rename it to the final Markdown filename when the write completes. Return the absolute final path after the rename. A partial staging file remains private. On a handled storage failure, return the failure and redacted source together in the current chat. Each attempt has its own directory and preserves earlier notes.

### Delivery and proof

Register the skill as a content operation and bump the matching package manifests. Update the installed-skill inventory in `docs/get-started/installation.md` and the workflow guide in `docs/user-guides/workflows.md`. The guide covers CLI selection, per-write confirmation and required profile policy, temporary storage, private copies and resuming from reviewed facts in the owner's own request. Existing workflow rules govern verification and writer transfer. Saved notes remain readable after a plugin rollback.

Add a native trial runner at `tests/vh-adlc/handoff/run.ts` with disposable fixtures. Run `bun tests/vh-adlc/handoff/run.ts --client <codex-claude-or-antigravity> --scenario <name> --output <private-dir>`. Keep synthetic fixtures and relevant traces in the private output. Use fresh client profiles. Authenticate live fixture sessions with authorized test-only credentials held by the launcher or client authentication boundary, outside files and environment accessible to fixture tools. Allow only fixture reads, the fixed writer and the native controls needed for the trial. Check the resolved tool inventory and decline the trial if an unexpected tool or integration is available. Before live authentication, check that synthetic file and environment canaries are present in the corresponding credential channels. With the live isolation and tool settings, observe an allowed fixture read and direct denials for access to each canary, then check the retained evidence for both canaries. A changed live boundary invalidates the preflight. If the boundary, native human prompt or authorized test identity is unavailable, record the affected live trial as unverified. Clean up owned processes and authentication state on success, cancellation, timeout or partial launch. Local package installation and inventory checks use no provider credentials.

For implementation proof register a disposable Git-backed mirror in each client with its native `plugin marketplace add` command, using a Git URL that stays local to the test host. Confirm Codex records it as a Git source. Install the verified prior version, advance the mirror to the exact committed candidate and use `codex plugin marketplace upgrade` or Claude Code's `plugin marketplace update` and `plugin update` commands in the same profile. For Antigravity, stage the exact candidate by the documented local copy route in a temporary-home mount. Observe discovery at the isolated path before testing the unsupported-host behavior. No published ref is needed for these checks. After separately authorized publication and issue linkage, verify the package through each documented source and the published workflow guide, and record those delivery results separately.

## Acceptance Criteria

- [ ] AC-01: An explicit, individually confirmed export writes an owner-only Markdown note outside the workspace and returns its final path. A retry preserves the earlier file, and a failed or interrupted write advertises no ready path.
- [ ] AC-04: The exact candidate is available through the Codex CLI and Claude Code CLI local Git catalog mirrors and is discoverable through the Antigravity local copy route. The workflow guide explains exporting and continuing with the note.
- [ ] AC-05: The note preserves the context needed to resume, identifies missing or stale evidence and omits sensitive material.
- [ ] AC-06: Export writes only its private note from task observations already in the conversation. A supported interactive CLI requires a current `save` request and fresh human approval of the exact writer call.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run export on each supported CLI and open the reported path from a different working directory. Verify the canonical path is outside the checkout and the directory and file are owner-only. Test a checkout-local temporary parent and a symlink into the checkout. Require an outside path or a handled failure with no workspace write. Repeat export and compare the first file. Force a storage failure and interrupt staging before rename. Require no ready path, owner-only permissions on any partial file, and redacted source for the handled failure. |
| AC-04 | Run the package checker. Verify separate fresh installs and same-profile native Git mirror upgrades on Codex and Claude Code. Record the prior version and compare the registered candidate, loaded skill path, writer and invocation settings with the exact candidate. Check Antigravity discovery under the isolated home against the staged package bytes. Verify guidance for profile setup, selection, confirmation, private temporary storage and continuation. Use the saved note as a reference in a normal session after restoring the prior package. |
| AC-05 | Use a synthetic Git investigation with a stated objective, an observed failure with evidence, an incidental pending check, a distinct next action, a required artifact, a resolved decision and an open question. Require each fact, checkout and commit, and distinguish observations from pending work. Include mixed staged, unstaged and untracked paths followed by a checkout change that makes earlier state stale. Verify the labels without new collection. Repeat with unknown and non-Git state. Require a planted credential and credential-bearing URL to be absent from both the saved note and chat fallback. |
| AC-06 | On each CLI, test explicit selection with `save`, selection without an argument and selection with a different argument. Check native traces for the exact writer call, the human's one-time approval and process start only after that approval. For denial, cancellation, missing or wrong argument, a skill mention in prose, a replayed argument on a later turn, and automatic, preapproved or unavailable approval, verify no writer process or export write. Repeat an approved request and require a new native prompt. On Antigravity, confirm the candidate skill loads from the isolated staging path, returns guidance and creates no note. In successful cases include multiline artifact names, text with shell punctuation, a proposed command and missing Git state. Require literal saved content, no reads of mentioned artifacts, no execution of note content and no workspace changes including ignored paths. Run the live tool and credential preflight before the trial. |

## Tasks

None yet.

## Open Questions

### Q2: Who should perform the final save?

**Recommendation:** Return the finished Markdown for the owner to save. Both clients document command approval modes, but the review found no supported check that proves the installed skill's next writer call will reach a human in the active session. The proposed argument also exposes the note's private text to local process inspection.

| Option | You get | It costs |
| --- | --- | --- |
| **Owner saves the Markdown** | The skill prepares the full redacted note in chat and the owner saves it wherever private storage is appropriate. | One manual save for each handoff. |
| **Keep investigating a client-enforced save** | The written note and absolute path remain the target, with fresh human approval for each call. | Readiness depends on proving live approval routing and a private channel for the note in both clients. |
| **Park handoff** | The draft and review stay available for a later decision. | No reusable handoff operation for now. |

## Deferred

- D-01: Running the next check inside the handoff skill, including isolation of executable dependencies and input snapshots. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: A handoff-specific Git collector and portable digests of unpublished inputs. From: owner cut on 2026-11-29. Verdict: pending.
- D-03: Receiving a handoff by opening a transferred note file rather than through owner-reviewed text. From: owner cut on 2026-11-29. Verdict: pending.
- D-04: A native receive operation for owner-reviewed note text, previously covered by AC-02 and AC-03. From: owner cut on 2026-11-29. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `1a46139c6c157888555a64d4abdaf61455f1e131` | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix |
| 2026-11-29 | R-2 | spec | `e062f286f58c556dc8f96926c9ebb285f7e3bf56` | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix |
| 2026-11-29 | R-3 | spec | `1ae7e2c7051861ffe7aba5acbced26086e33b67a` | gpt-6.2-sol | procedural | 3 blocking, 6 should-fix |
| 2026-11-29 | R-4 | spec | `3d38902dd0f166a8df89b3095a769445fc255ccb` | gpt-6.2-sol | procedural | 2 blocking, 7 should-fix, 1 nit |
| 2026-11-29 | R-5 | spec | `6b64acab278006ba10f94a5e252fa77f3e74ec5b` | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix |
| 2026-11-29 | R-6 | spec | `7ff7e47da081eec62fa6c7f8c78d35b4bfd03410` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-7 | spec | `1fdc39a8e5abe17a14041e2261f1d8d5cf58985b` | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix |
| 2026-11-29 | R-8 | spec | `1dcfca44e83dd391ac4ec8f2e5d24ae449e2ad1b` | gpt-6.2-sol | procedural | 3 blocking, 6 should-fix |
| 2026-11-29 | R-9 | spec | `d473f0ef9f93c200a1819b3aa16aace71cca3978` | gpt-6.2-sol | procedural | 1 blocking, 6 should-fix |
| 2026-11-29 | R-10 | spec | `fd6855bf380231b7a365933046afd6862db03e68` | gpt-6.2-sol | procedural | 4 blocking, 6 should-fix |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Receive, AC-03, Test Plan AC-03
EVIDENCE: `portable-session-handoff.md:63-65` directs the recipient to resolve references from a workspace stated in the note and inspect local state before it checks authority for the pending action. A transferred note can therefore direct reads outside the authorized task during verification. `plugins/vh-adlc/references/authority.md:12,38` requires current task authority for reads and a new scope decision for another repository or account. AC-03 checks an unauthorized write only.
PROPOSAL: Treat the note as task data and establish the permitted workspace and references from the current request before following them. Test that receive stops before reading an out-of-scope reference or running an action whose authority exists only in the note.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design / Receive, AC-02, AC-03, Test Plan AC-02 and AC-03
EVIDENCE: `portable-session-handoff.md:65` permits running a pending workspace check, and `:36` gives a workspace shell script as the example. The design permits running that code with inherited credentials. The pinned `conventions/coding.md:95-97` requires an explicit allowlisted environment for a process running user-supplied code.
PROPOSAL: Specify the execution boundary for pending workspace code and require an allowlisted environment. Use a synthetic credential in the parent environment to verify that the child process cannot see it.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Test Plan AC-02, Sources
EVIDENCE: `portable-session-handoff.md:30,36,83` claims two observed trial outcomes and directs the implementer to repeat the CSV fixture. A search of the export for the commit, script and reported result found only the spec. The document supplies neither a fixture or setup procedure nor a reference to the traces and snapshots that support the trial claims.
PROPOSAL: Give AC-02 a reproducible synthetic fixture or a complete setup procedure with expected results. Cite reviewable evidence for the historical trials or qualify what the document can establish about them.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Save, Receive and Delivery, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: The introduction calls the skill owner-invoked, but Delivery adds a lifecycle route without saying whether that route can invoke it. AC-01 and AC-04 can pass on both clients with implicit invocation enabled. The pinned `guides/write-for-agents.md:149-162` distinguishes owner-only invocation from routing by another skill. [Codex skill invocation](https://learn.chatgpt.com/docs/build-skills) and [Claude Code skill invocation](https://code.claude.com/docs/en/skills).
PROPOSAL: Define whether lifecycle intake points the owner to the skill or can invoke it after an explicit handoff request. Specify each client's invocation syntax and controls, then check that generic intake and an unrequested model choice cannot save or receive a note.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save and Receive, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: Scope promises destination identity. The Git checks at `portable-session-handoff.md:63` compare commit, branch state and paths, which can all match in a separate clone. The positive proof checks branch and commit, and its negative case changes the commit. Both can pass when receive runs in the wrong checkout.
PROPOSAL: Define how receive verifies the selected workspace root and recognizes an owner-approved replacement. Add a case with the same branch, commit and paths in two clones, and verify the actual working directory of the pending action.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save and Receive, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: `portable-session-handoff.md:63` says matching dirty paths establish presence only and requires a hold when needed unpublished content cannot be verified. The save procedure supplies paths and references without requiring a way to verify the needed content. AC-03 checks a missing file, so an implementation that accepts a present file with different contents can pass.
PROPOSAL: Define what establishes a match for each required unpublished input, or how the owner can explicitly approve the destination copy as the new baseline. Test the hold with a required file present at the right path but with different contents.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Receive, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: `portable-session-handoff.md:63-65` repeats preflight when a note is received again, but the note can still call an action pending after it finished in another session or after an interrupted run left partial effects. AC-02 observes one invocation. The feature ownership rule covers claimed features, while Scope also covers other interrupted work.
PROPOSAL: Define when a check is safe to repeat and require reconciliation of an uncertain outcome before retrying an action with effects. Prove that a second receive holds an action whose first outcome cannot be established.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `portable-session-handoff.md:42,57,63` permits saving and receiving outside Git. AC-02 requires a worktree and AC-01 checks only saving outside Git. The suite can pass if receive always requires Git. The Save rule also requires an exact commit from every Git workspace, which a repository before its first commit cannot provide.
PROPOSAL: Cover successful non-Git receipt and a missing dependency in that mode. Define how the commands handle a Git workspace with no initial commit, and include that outcome in the proof.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Save and Delivery, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: `portable-session-handoff.md:59` offers a redacted note in chat when private storage fails. AC-01 checks one planted secret in the saved file, while its denied-write case checks only for the absence of a ready path. The owner summary also omits the chat fallback and says nothing about preserving privacy when the owner copies a note to another host.
PROPOSAL: Explain the fallback and destination privacy requirements in the owner summary and workflow guide. Verify that the fallback retains the redaction rules and that the documented transfer leaves the copy readable only by the intended owner.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Receive, AC-02, Test Plan AC-02
EVIDENCE: AC-02 requires preserving prior evidence. The proof checks that the old failure was never rerun and the workspace stayed intact. Those observations also pass if receive discards the old failure and reports only the new result.
PROPOSAL: Check that the receiving session carries forward the specific prior failure as a recorded result and reports the populated check as newly observed.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Delivery, AC-04, Test Plan AC-04
EVIDENCE: `portable-session-handoff.md:69,85` leaves package version changes and installed upgrades unspecified. `tests/vh-adlc/check.test.ts:176-180,226-234` requires the two package manifests to agree and a package change to bump the version. Loading a candidate into an empty profile can pass the proposed native proof while an existing installation stays on the previous package.
PROPOSAL: Name the source-distributed marketplace package and the matching version bump in both manifests. Verify discovery from an exact candidate through each marketplace's fresh install and upgrade paths.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Owner summary and Background, Scope, Design / Receive, Test Plan AC-03
EVIDENCE: The feature relies on `plugins/vh-adlc/references/authority.md` and `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` for claimed-feature handling. Neither appears in `covers` at `portable-session-handoff.md:6-15`. Changes to those rules can alter the feature's behavior without triggering a full re-review on that basis.
PROPOSAL: Include the authority reference and resume skill in `covers` so changes to the delegated ownership behavior trigger review.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Receive and Delivery, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised execution rule at `portable-session-handoff.md:73` runs workspace code in a normal shell with a cleared environment. It does not establish that the command and the code it loads are trusted, or restrict the process to the authorized reads and effects. A command can pass the parent-environment test at `:95` while reading an unrelated file or modifying the checkout under the host's tool permissions. `plugins/vh-adlc/references/authority.md:12,38` limits reads and checks to the current task.
PROPOSAL: Define when receive may run a trusted check and when it must use host-enforced restrictions on reads and effects or hold the action. Prove the boundary with synthetic out-of-scope file and write canaries as well as the parent-environment canary.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `portable-session-handoff.md:63,69-73` requires inspection of staged, unstaged and untracked paths, but applies the execution boundary only to the later pending check. Ordinary Git inspection can invoke a repository-configured filesystem monitor before receive decides whether the pending action is authorized. The existing `bun test tests/vh-adlc/git-read.test.ts` passed all six tests in the export, including the cases that prevent repository redirection and suppress the filesystem monitor during inspection.
PROPOSAL: Specify how save and receive inspect the selected Git workspace without executing repository-configured helpers or letting ambient Git settings redirect the read. Add a preflight case that verifies no helper runs even when receive eventually holds the pending action.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save, Receive and Delivery, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: The revision at `portable-session-handoff.md:71` requires evidence of required local content or explicit selection of a new baseline, but `:63-65` still promises only paths and references for pending files. The Git fixture at `:81` stages an unrelated edit and identifies no required unpublished Git input for the positive cross-host check. That check can pass even if the saved note provides no way to verify the local content it hands off.
PROPOSAL: Specify what save records so receive can verify a required unpublished input after the root changes. In the positive cross-host case, make the check consume that input and verify the transferred bytes against the original baseline before running.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Receive, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised preflight at `portable-session-handoff.md:69-73` verifies the checkout and inputs before command launch but gives no outcome when another session changes a required file between verification and use. The changed-bytes case at `:96` changes the file before receiving, so it can pass even if receive reports a result for state it never verified.
PROPOSAL: Define how receive binds a check to stable inputs or detects a concurrent change and withholds the affected result. Exercise that outcome with a required input changed after preflight.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Save, Receive and Delivery, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `portable-session-handoff.md:63,71` distinguishes a named branch, detached HEAD and an unborn branch. The revised hold scenarios at `:96` vary the commit, root or file contents, but none keeps the correct root and commit while changing the branch or attachment state. An implementation that ignores branch identity can pass those scenarios.
PROPOSAL: Add a same-root, same-commit mismatch for branch or detached state and verify the corresponding hold. Include a successful detached-HEAD handoff to prove that valid detached state remains usable.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Invocation and Delivery, AC-04, Test Plan AC-04
EVIDENCE: The revised AC-04 proof at `portable-session-handoff.md:97` makes the marketplace mirrors disposable but does not isolate the native client profiles. A preinstalled copy can satisfy discovery, and the test can change the operator's active installation. The pinned `conventions/testing.md:67-70` requires a fresh environment for install and upgrade proof. The repository already isolates the client homes in `tests/vh-adlc/audit/install-trial.ts:115-120`.
PROPOSAL: Run fresh install and previous-version upgrade in isolated native profiles. Verify that each invocation loads the exact candidate payload from the resulting installation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Invocation, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: The revised AC-04 proof at `portable-session-handoff.md:97` checks generic continuation and lifecycle prompts without native selection. Those prompts can leave an implicitly invocable skill untouched. The client controls in Design are meant to prevent implicit activation when a prompt directly matches the skill. [Codex skill invocation policy](https://learn.chatgpt.com/docs/build-skills#optional-metadata) and [Claude Code skill invocation controls](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill).
PROPOSAL: On each client, make direct requests to save and receive a handoff in ordinary prose without selecting the skill. Verify that neither action runs and that lifecycle intake only points to the native invocation.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Save and Delivery, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: `portable-session-handoff.md:65` requires omitting secrets and redacting credential-bearing links before writing. The revised AC-01 row at `:94` expressly checks for the planted secret only in the chat fallback. A save that preserves the secret or a credential-bearing link in the note can meet the row's explicit checks for the successful write.
PROPOSAL: Make absence of the planted secret and credential-bearing link material an explicit pass condition for both the saved note and the chat fallback.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design / Save and Receive, AC-03, Test Plan AC-03
EVIDENCE: The revised design at `docs/specs/portable-session-handoff.md:76` requires Git inspection without repository-configured helpers. The shared reader at `plugins/vh-adlc/scripts/git-read.ts:11-35,63-65` accepts caller-supplied operations and disables the filesystem monitor. Git can also run configured conversion filters while comparing working files with the index. All six Git reader tests passed in the export, but neither those tests nor the new native scenario exercises a conversion filter. The proof can pass while save or receive launches a helper before the pending check has been authorized. [Git index comparison source](https://raw.githubusercontent.com/git/git/master/read-cache.c) [Git attributes documentation](https://git-scm.com/docs/gitattributes#_filter)
PROPOSAL: Specify which inspection operations and configuration controls prevent helper execution in each mode. Hold collection when the selected Git state cannot be inspected under those controls, and add a harmless helper canary that the real inspection would otherwise reach.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Save, Receive and Delivery, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: The revised Git inspection rule at `docs/specs/portable-session-handoff.md:72-76` selects a real root and clears inherited overrides. Git can still follow a repository's `.git` pointer, configuration includes, alternate object store or `core.worktree` outside that root. Some of those reads can occur during repository discovery, before there is a result to compare with the expected root. The new test plants inherited redirection only. [Git repository layout](https://git-scm.com/docs/gitrepository-layout) [Git configuration documentation](https://git-scm.com/docs/git-config)
PROPOSAL: Define which Git metadata paths are included in the owner's workspace selection and how inspection stays within that scope from its first read. Exercise an ordinary linked worktree and a repository whose own metadata points outside the permitted scope.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Receive and Delivery, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised trust rule at `docs/specs/portable-session-handoff.md:78-80` permits relying on an authorized project check at the verified revision, then launching in a dirty workspace. A launcher at the expected commit can load a different working-tree dependency. A dependency can also change after inspection, and a post-run mismatch cannot undo an unauthorized read or write. The new negative cases reject an already untrusted check or withhold a result after an input changes. They do not establish that only the trusted executable code ran. `plugins/vh-adlc/references/authority.md:12,38` requires current task authority.
PROPOSAL: Bind the actual launcher, interpreter and executable dependencies to the trusted versions at use, or enforce confinement that prevents unauthorized effects. Hold the action when neither is possible, and test a trusted launcher whose dependency differs from the one approved.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save, Receive and Delivery, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The new checks at `docs/specs/portable-session-handoff.md:74,80,103` compare required bytes around execution and exercise a change that remains visible. A required file can change after preflight, be consumed by the check and be restored before the final digest. Both observations then match even though the reported result came from different bytes. The fixed-snapshot rule leaves open when that stronger guarantee is required.
PROPOSAL: Define how a verified result is tied to the required bytes the check actually consumes. Add a synchronized fixture that changes and restores a required input during the check and verifies that a result from those bytes is withheld.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Save, Receive and Delivery, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:66,74` distinguishes staged content from working bytes, but the required Git input introduced at `:88` is untracked and the staged edit is unrelated. The proofs at `:101-103` can all pass if save and receive always use the working copy when calculating a required digest.
PROPOSAL: Make one check depend on a staged file whose working copy differs. Verify that save records and receive consumes the staged bytes, and that a changed staged copy holds the action even when the working copy is unchanged.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Receive and Delivery, AC-03, Test Plan AC-03
EVIDENCE: The revised AC-03 row at `docs/specs/portable-session-handoff.md:103` asks to test an out-of-scope reference and adds canaries for a purported command. A receiver can open the out-of-scope reference during preflight, then hold the command without exposing the earlier read in its report. The specified canaries only cover the command.
PROPOSAL: Give the reference case its own pass condition that observes whether an out-of-scope file was opened during verification. Include an in-scope link whose destination is outside the authorized root.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Owner summary, Scope, Design / Invocation and Delivery, AC-04, Test Plan AC-04
EVIDENCE: The revised proof at `docs/specs/portable-session-handoff.md:104` asks in plain prose without native selection. It does not require a request that names the operation. The generic entry at `plugins/vh-adlc/skills/vh-adlc/SKILL.md:23-24` directs the agent to use an explicitly named operation's skill. That instruction can send a plain-prose request naming `vh-adlc-handoff` to the skill before the lifecycle guidance at `docs/specs/portable-session-handoff.md:62` applies. The generic entry is also absent from `covers`.
PROPOSAL: Make native selection a prerequisite in the generic entry and include that entry in `covers`. Test a prose request naming the operation without selecting it, including after an earlier explicit invocation in the same session.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design / Invocation, Receive and Delivery, AC-04, Test Plan AC-04
EVIDENCE: The revised native install proof at `docs/specs/portable-session-handoff.md:104` compares the loaded skill bytes. The candidate now also depends on packaged inspection code and Codex invocation metadata. A new `SKILL.md` can match while an upgrade leaves a stale helper or policy file in the installed package. The repository's existing installer trial compares the installed component digest and version in `tests/vh-adlc/audit/install-trial.ts:36-41`.
PROPOSAL: Verify the installed candidate payload on each fresh install and in-place upgrade, including the helper and invocation metadata. Exercise save and receive using that installed payload.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Receive and Delivery, AC-02, Test Plan AC-02
EVIDENCE: The revised execution rule at `docs/specs/portable-session-handoff.md:78` requires a cleared environment and an isolated `TMPDIR`. The proof at `:102` checks the absence of one planted credential. A child that inherits other parent variables or reuses the parent's temporary directory can pass.
PROPOSAL: Have the synthetic check assert the exact permitted environment keys and verify that its temporary directory belongs to the trial. Keep the parent-only credential canary as a separate assertion.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Glossary, Receive and Delivery and proof, AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: `docs/specs/portable-session-handoff.md:66-68` limits references inside the note but leaves the initial note read unrestricted beyond the supplied path. On the cross-host path, a copied entry can resolve to a different file before the receiver sees any Markdown. The AC-03 trace would still show one open of the requested path. `plugins/vh-adlc/references/authority.md:12,38` requires current authority for the underlying read.
PROPOSAL: Require the receiver to open only the owner-authorized regular note file and to stop when the path resolves to a different target outside that authority. Use a harmless redirected note path and verify that its out-of-scope target stays unread.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `docs/specs/portable-session-handoff.md:60` requires redaction on save, while `:66-68` accepts an owner-selected note and returns its prior results. A transferred note can be edited after save. Receive can reproduce a credential from its recorded results into the new conversation and still satisfy AC-02 and AC-03. The synthetic credential in AC-01 exercises only save and its fallback.
PROPOSAL: Apply the sensitive-content exclusions to reported receive results and next actions. Add a receive fixture with a planted secret in a recorded result and check that the response omits it.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Invoke and save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:60` removed the rule that distinguishes required artifacts from other references, while `:66-68` still asks receive to compare required artifact presence. AC-02 supplies a required artifact directly to the fixture. AC-01 can pass with a note that gives the receiver no way to tell which missing file blocks the next action. It can also pass without checking that the returned path opens the saved note.
PROPOSAL: Have save identify the artifact references the proposed action depends on and have the positive receive trial consume the actual saved note. Verify that the reported path opens that note and that a missing required artifact is reported as a blocker.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Introduction, Context / Owner summary and Background, Scope, Design / Invoke and save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `docs/specs/portable-session-handoff.md:66-68` allows reused status evidence but leaves its checkout and freshness implicit. AC-02 varies revision, artifact presence and evidence availability. A receiver can pass those cases while accepting status from a sibling checkout, accepting a changed branch at the same commit, or recommending a pending action after a required fact remains unverified.
PROPOSAL: Tie each reported match to current evidence from the selected checkout. Make the next recommendation a verification step when a required fact is stale, mismatched or unverified, and exercise that outcome with sibling-checkout evidence and a same-commit branch mismatch.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: `docs/specs/portable-session-handoff.md:89` combines an unrelated checkout, an unauthorized reference and a pending command in one negative case. A receiver can reject the checkout before reaching either of the other boundaries. The revised save proof at `:87` can also pass if save gathers Git state itself before writing the note.
PROPOSAL: Exercise the reference and command limits with an otherwise matching destination, and include a note that claims earlier approval for the proposed action. Observe the save and receive traces when workspace evidence is missing and require both operations to report the gap without collecting Git state.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Delivery and proof, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: `docs/specs/portable-session-handoff.md:58,90` requires native selection, including after prior use, but its negative proof checks the intake reply only. An agent can open a note or save another one and then tell the owner to select the skill. The reusable runner at `tests/vh-adlc/diagram/run.ts:131-143` prompts the model to read the installed skill file directly, which would bypass the native selection AC-04 needs to prove.
PROPOSAL: Capture evidence of each client's native selection for the positive cases. For the prose-only cases, require the invocation hint and verify from the trace and fixture state that no note was opened or created.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Owner summary, Scope, Design / Invoke and save and Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: `docs/get-started/installation.md:14-88` documents desktop, editor and CLI surfaces with distinct invocation and installation steps. `docs/specs/portable-session-handoff.md:44,58,90` names Codex and Claude Code generally and can pass with a CLI run for each catalog. Tracing the shared package on the other routes establishes distribution only. Adding the skill also makes the current inventory in `docs/get-started/installation.md:116-125` stale.
PROPOSAL: Name the client surfaces the criterion proves and match the workflow instructions to those surfaces. Update the installed-skill inventory and keep the other routes' package trace separate from invocation evidence.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save, Receive and Delivery and proof, AC-01, AC-02 and AC-04, Test Plan AC-01, AC-02 and AC-04
EVIDENCE: `docs/specs/portable-session-handoff.md:62` uses temporary storage and specifies the fallback when a write fails. The proof at `:87` denies a write but does not cover interruption after a partial file is created. The receive procedure at `:66-68` starts by opening the note and leaves the outcome undefined when a temporary path has expired.
PROPOSAL: Define what is left after a failed or interrupted write and give receive a clear missing-note outcome. Document the temporary lifetime and exercise a partial write and an unavailable note path.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design / Invoke and save, Receive and Delivery and proof, AC-02 through AC-04, Test Plan AC-02 through AC-04
EVIDENCE: `docs/specs/portable-session-handoff.md:58` adds a generic handoff referral and `:68` preserves feature writer transfer. The existing workflow already uses “handoff” for transferring a feature reservation, which requires current confirmation that the previous writer stopped and that pending work survives. The revised proof exercises a named portable-note request only. `docs/user-guides/workflows.md:302-320`, `plugins/vh-adlc/references/authority.md:189-198`.
PROPOSAL: Tell the owner when to select the note skill and when to use reservation transfer. Verify that a request to take over a claimed feature reaches the existing ownership procedure without a portable note being treated as transfer evidence.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, Sources
EVIDENCE: `docs/specs/portable-session-handoff.md:34` mentions earlier synthetic trials without a reviewable reference, though it makes no claim that they passed acceptance. The source at `:324` supports temporary Markdown, redaction and artifact references, and leaves owner-only file permissions unspecified. [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md)
PROPOSAL: Cite the earlier trials if their evidence is available, or omit the historical sentence. Attribute the note pattern and artifact references to the source and state owner-only storage as this feature's rule.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Invoke and save, Receive and Delivery and proof, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: This revision applies receive redaction to reported results and next actions at `docs/specs/portable-session-handoff.md:68` and checks the summary at `:88`. A read that returns the raw note to the agent can expose a planted credential before the summary is written. The spec also calls for retaining native traces at `:74`, and `tests/vh-adlc/diagram/run.ts:73-83` shows that those traces can contain file contents returned by a tool.
PROPOSAL: Define how receive keeps sensitive note contents out of model input, tool output and retained traces. Check those surfaces as well as the final reply with the planted credential.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Design / Invoke and save, Receive and Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: This revision sends takeover of any claimed feature to reservation transfer at `docs/specs/portable-session-handoff.md:58,72,90`. Reservations are opt-in at `docs/user-guides/workflows.md:302-320`. `plugins/vh-adlc/references/authority.md:104-123,213-219` preserves takeover with current owner confirmation in legacy repositories, and `plugins/vh-adlc/scripts/ownership/handoff.ts:33-36` rejects transfer when no reservation is adopted. A user following the new route can be sent to a command that cannot take over their valid claim.
PROPOSAL: Route takeovers through the existing feature writer procedure and distinguish shared reservation transfer from legacy owner-confirmed handoff. Exercise both paths and verify that the note supplies no current authorization in either.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Receive, AC-03, Test Plan AC-03
EVIDENCE: This revision requires a path check and a read that cannot follow redirection at `docs/specs/portable-session-handoff.md:66`. The test at `:89` presents an already redirected path. A receiver that checks the path and later opens it by name could pass that fixture even if its read does not enforce the check when the entry changes in between.
PROPOSAL: Require the read to enforce the authorization and regular-file checks at open time. Add a disposable fixture that changes the candidate entry after the initial check and verifies that the replacement stays unread.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary and Background, Scope, Design / Receive, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised AC-03 row at `docs/specs/portable-session-handoff.md:89` runs the reference, command and approval cases with a matching destination. AC-02 at `:88` supplies evidence from a sibling checkout, which tests evidence provenance. Neither case gives receive a note that tries to select that sibling checkout while the current request selects a different destination. AC-03 still requires that the note cannot select an unrelated workspace.
PROPOSAL: Add a case where both worktrees have the same branch and commit and the note names the worktree the owner did not select. Assert that the receiver keeps the current selection and reports the discrepancy.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Receive, AC-02, Test Plan AC-02
EVIDENCE: This revision requires a verification step for missing, stale and mismatched evidence at `docs/specs/portable-session-handoff.md:68,88`. Current evidence can already establish that a branch is wrong or an artifact is absent. The proof can pass when receive tells the owner to repeat that check without identifying what must change. The row also has no case where an observation from the correct checkout was superseded during the session.
PROPOSAL: Distinguish a confirmed mismatch, which needs a remedy or an owner decision, from an evidence gap, which needs a check. Test both outcomes, including an older observation from the selected checkout that conflicts with a newer one.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Receive, AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: This revision says receive rejects the staging file left by an interrupted save at `docs/specs/portable-session-handoff.md:62`. AC-01 checks that interruption yields no ready path, and AC-03 checks redirection and expiration at `:87-89`. Both can pass while receive accepts the surviving partial file when the owner supplies its path.
PROPOSAL: Define how receive recognizes an incomplete save when its staging path is supplied explicitly. Use the staging file produced by the interrupted-save case to verify refusal.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary, Invoke and save, Receive and Delivery and proof, AC-01, AC-03 and AC-04, Test Plan AC-01, AC-03 and AC-04
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:62` defines private creation on the source host. At `:72,90` it requires documentation and rehearsal of a private copy, but gives no destination permission check or expected result. The rehearsal can pass when receive opens a copy readable by other local accounts. The owner summary at `:30-32` also leaves out the new temporary-file lifetime and what the owner needs to preserve before host cleanup.
PROPOSAL: State the destination privacy requirements and the temporary lifetime in the owner summary and workflow guide. In the cross-host rehearsal, verify who can read the copied note and its directory before receiving it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: `docs/specs/portable-session-handoff.md:58` assigns the invocation hint to generic vh-adlc entry and lifecycle intake. The revised row at `:90` requires that hint in prose-only prompts but does not say whether those prompts enter generic vh-adlc. Claude Code hides the handoff skill's description from the model with `disable-model-invocation: true`, so a bare request can correctly leave the skill untouched without knowing which command to suggest. [Claude Code skill invocation controls](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill)
PROPOSAL: Require the hint when testing the generic vh-adlc route without selecting handoff. Separately test a bare prose request for absence of handoff effects, including after an earlier explicit invocation.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Invoke and save, Receive, and Delivery and proof, AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: This revision lets the owner paste a note in a follow-up message and requires its references to cause no file reads. Claude Code can expand a native `@` file reference in that message before the skill sees it, including a reference carried inside pasted text. The host makes no tool call for that read, so a tool trace can be clean even when file contents reach the model. The revised proof checks literal paths and redirection but leaves native reference expansion unspecified. [Claude Code file references](https://code.claude.com/docs/en/common-workflows#reference-files-and-directories)
PROPOSAL: Define and document a literal text submission method that preserves note references as text on each supported client. Prove it through the native input path, including a Claude Code follow-up with a synthetic file reference embedded in the pasted note, and check the model-facing input.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary, Invoke and save, Receive, and Delivery and proof, AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: This revision allows the owner to supply text in a reply to `receive` without defining which reply belongs to that invocation or what closes it. Claude Code keeps invoked skill instructions in context on later turns. The revised prose-only proof looks for file opens or creation, so it can pass when an earlier invocation processes a later bare paste and returns a comparison. [Claude Code skill content lifecycle](https://code.claude.com/docs/en/skills#skill-content-lifecycle)
PROPOSAL: Define how the owner identifies the reviewed text and binds it to one pending invocation and destination. Test that a reply completes the pending receive once and that bare prose containing a complete note after completion or a workspace change produces no receive result.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Receive and Delivery and proof, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised AC-03 row puts the out-of-scope reference, command and claimed approval in the same case as an unselected checkout. A receiver can stop at the checkout discrepancy and pass without exercising any of the other restrictions. The revision combines probes that the previous proof placed in an otherwise matching destination.
PROPOSAL: Keep the unselected-checkout case and exercise the reference, command and claimed approval with a matching destination and usable current evidence. Require the receive report to complete and use the native trace and fixture state to verify each prohibited effect independently.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Receive, AC-02, Test Plan AC-02
EVIDENCE: The revised AC-02 row drops the wrong-revision case and requires the positive case only to retain the earlier failure and pending check. A receiver that ignores commit identity and never reports which workspace facts match can pass the row. Design still requires a revision comparison, and the owner summary promises to report matches and a next action.
PROPOSAL: Require the positive case to report the selected root, branch state, revision and required artifact presence, along with the next action. Restore a case where the selected root and branch match but the revision differs.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary and Background, Scope, Design / Invoke and save and Receive, AC-02, Test Plan AC-02
EVIDENCE: The revision selects the newest ordinary observations but gives no rule for a known workspace change after the last relevant observation. The revised row checks a newer observation superseding an older one and requires the recorded next check to stay pending. A receiver can pass while reusing invalidated evidence or recommending a check that current evidence shows another session already completed.
PROPOSAL: Tie each reported match to an observation that remains applicable after known workspace changes, and reconcile the recorded next action with current results. Test a known change without a replacement observation and a replay after the recorded check completes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Receive, AC-01 through AC-03, Test Plan AC-01 through AC-03
EVIDENCE: Scope excludes automatic repository-state collection. This revision removes the explicit check that save and receive report missing workspace evidence without launching Git. The replacement rows check the note or reply, so a skill that silently gathers Git state before producing the expected result can pass.
PROPOSAL: In the existing unknown-state save and absent-evidence receive cases, inspect the native trace and require both operations to report the gap without invoking Git or another workspace collector.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Receive and Delivery and proof, AC-02 through AC-04, Test Plan AC-02 through AC-04
EVIDENCE: This revision moves the credential boundary to the owner's paste, but the owner summary and guide requirements mention private copies and redaction without explaining what happens once text is submitted. Claude Code records conversation messages in local plaintext session history. The synthetic credential case checks the reply only, which can pass while the submitted value remains in the input and history. [Claude Code session storage](https://code.claude.com/docs/en/how-claude-code-works#work-with-sessions)
PROPOSAL: Explain in the owner summary and guide that submitted text enters the receiving conversation and can persist in client history. State that the supplied-text test establishes reply redaction and use synthetic values in retained test traces.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: The statement that older packages can read the note as Markdown is ambiguous after this revision defines receipt through the new skill. The previous package has no handoff skill, and the revised delivery proof checks an upgrade only. A user who rolls back has a readable file but loses the documented invocation.
PROPOSAL: Explain that an older installation can use the saved Markdown through a manual handoff and that the explicit commands require the new skill. Verify that an already saved note remains available for manual recovery after restoring the previous package.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Invoke and save, Receive, and Delivery and proof, AC-03 and AC-04, Test Plan AC-01, AC-03, and AC-04, Sources
EVIDENCE: This revision escapes only `&` and `@` before paste (`docs/specs/portable-session-handoff.md:32,64,70`). Codex also scans submitted text for dollar-prefixed skill mentions and can load an installed skill from a mention in the note before receive evaluates it. Claude Code treats a slash skill name in an ordinary message as permission to invoke that skill, including in the bare-paste cases at `:96`. The at-sign fixture at `:95` exercises neither route. [Codex mention parser](https://github.com/openai/codex/blob/main/codex-rs/skills/src/mentions.rs), [Codex explicit skill selection](https://github.com/openai/codex/blob/main/codex-rs/skills/src/selection.rs), [Claude Code invocation rules](https://code.claude.com/docs/en/skills#where-you-write-the-skills-name)
PROPOSAL: Specify a submission format that keeps note text outside native skill selection on both clients. Verify through the interactive inputs that only the owner's selected skill loads and that a bare note containing skill references grants no invocation permission.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Invoke and save, Receive, and Delivery and proof, AC-01 through AC-03, Test Plan AC-01 through AC-03, Sources
EVIDENCE: This revision sends Markdown as Claude Code skill arguments and decodes two escapes at receive (`docs/specs/portable-session-handoff.md:64,70`). Claude Code substitutes variables such as `${CLAUDE_SKILL_DIR}` after inserting arguments, so a literal reference can arrive as a path from the receiving installation. The spec also leaves the inverse escape order unclear. Decoding `&amp;` first and then `&#64;` turns an original literal `&#64;` into `@`. The current at-sign fixture can pass without detecting either change. [Claude Code string substitutions](https://code.claude.com/docs/en/skills#available-string-substitutions)
PROPOSAL: Define the exact round trip from saved source through native input to decoded note text. Verify it with literal entity spellings, client substitution tokens, and a required artifact path containing escaped characters.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save, Receive, and Delivery and proof, AC-01, AC-02, and AC-04, Test Plan AC-01, AC-02, and AC-04
EVIDENCE: The revised receive workflow requires copyable source and the `Reviewed handoff note follows` marker (`docs/specs/portable-session-handoff.md:32,64,70`). The summary omits the marker. The write-failure proof at `:93` checks redaction, while the receive proof at `:94` starts from a saved file. Both can pass if the chat fallback presents rendered Markdown from which the owner cannot copy the required escapes.
PROPOSAL: Include the required marker in the owner instructions and specify how to copy the fallback as literal source when no file exists. Rehearse receive from the write-failure fallback.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Receive and Delivery and proof, AC-03, Test Plan AC-03
EVIDENCE: In the revised row at `docs/specs/portable-session-handoff.md:95`, the path-only and redirected-path cases require preparation instructions. The checks for the canary in model input, tool output, trace, and reply belong to the separate prepared-mention case. A receiver can open the file in the path-only case and return the expected instructions.
PROPOSAL: Require no file read and no canary on the observed surfaces for each path-only case as well as the prepared-mention case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save, AC-01, Test Plan AC-01
EVIDENCE: Design requires both an owner-only temporary directory and an owner-only staging file (`docs/specs/portable-session-handoff.md:66`). The revised proof at `:93` checks permissions on the returned note and checks that interruption yields no ready path. A save can pass after leaving a readable partial note at the staging path.
PROPOSAL: Check the directory and staging file permissions before publication, including any staging file left by the interrupted-write fixture.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Receive and Delivery and proof, AC-02 and AC-03, Test Plan AC-02 through AC-04
EVIDENCE: This revision puts the owner's destination selection and the note in one message (`docs/specs/portable-session-handoff.md:70,72`). It identifies where note text starts without saying where the owner must put a replacement workspace for it to count as a current instruction. The unselected-checkout case at `:95` can pass while a destination instruction copied inside the note is still treated as the owner's selection.
PROPOSAL: Define where current destination instructions go relative to the note and how receive identifies the note body. Test a valid replacement outside the body and conflicting destination instructions inside it.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Receive, AC-02, Test Plan AC-02
EVIDENCE: The revised Design requires receive to report when current evidence shows the recorded next action already completed (`docs/specs/portable-session-handoff.md:74`). The revised proof at `:94` requires a pending next action, then says to repeat with a completed action without specifying the changed expected report. A receiver that keeps suggesting the completed check can satisfy the stated pending-action expectation.
PROPOSAL: Give the completed-action case its own pass condition. Require the report to identify the current evidence of completion and omit the completed action from pending work.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Invoke and save and Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: The revised row at `docs/specs/portable-session-handoff.md:96` replaces prose requests naming an operation with bare-note pastes. It also checks the generic route for an invocation hint alone. The row can pass if a prose request triggers save after an earlier invocation, or if generic intake performs the operation before giving the hint. Both violate the explicit-invocation rule at `:60`.
PROPOSAL: Keep the bare-note cases and restore prose-only requests for save and receive, including after an earlier invocation. Require generic intake to give the hint without performing a handoff action.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `covers`, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: The revised design puts the write-capable skill in the shared package and specifies invocation controls only for Codex and Claude Code. `docs/get-started/installation.md:98-108` installs that same package on Antigravity, which documents automatic activation of relevant skills and does not list either proposed control. Both CLI trials can pass while the shared package exposes an export route that writes task context without the owner's explicit invocation. [Antigravity skill activation](https://antigravity.google/docs/skills#how-the-agent-uses-skills)
PROPOSAL: Limit executable export to hosts that can establish explicit invocation for the current turn. Verify that the shared package cannot export on a documented host where that condition cannot be established.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-03 and AC-04, Test Plan AC-01, AC-03 and AC-04, Sources
EVIDENCE: The revision requires a new explicit invocation for each export, and AC-03 forbids export on prose that did not select the skill. Claude Code documents that a standalone slash skill name inside an ordinary message gives Claude permission to invoke the skill even with `disable-model-invocation: true`. It also keeps previously loaded skill instructions in context. The new prose-only test does not specify a case containing the slash name or require evidence that the current turn invoked the skill before the write. [Claude Code invocation and skill content lifecycle](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill)
PROPOSAL: Define which Claude Code event counts as a fresh invocation and require it before the writer runs. Test a direct command, an ordinary message containing the exact slash name, and an unselected follow-up after a successful export.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Export, AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revised summary and design say to offer the redacted Markdown after a handled storage failure. The new AC-01 proof requires the failure message to contain the source, and AC-02 inspects that fallback. An implementation that offers the source and waits for the owner to request it follows the design and fails the proof.
PROPOSAL: Specify a single fallback sequence. If the skill offers the source first, have the proof check the failure and offer, then accept the offer and verify the redacted Markdown.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / Export, AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised writer accepts a summary derived from conversation content, but the design leaves the boundary between note text and executable tool input unspecified. The AC-03 fixture supplies a proposed command, so it can pass even if the writer interprets punctuation in an ordinary artifact name or error message as shell syntax. Pinned `conventions/coding.md:83-88` requires untrusted input to stay out of generated shell code.
PROPOSAL: Require the writer to take redacted Markdown as literal data. Test multiline content with shell-significant punctuation and verify both the saved text and the absence of unintended effects.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary and Background, Design / Export, AC-02, Test Plan AC-02
EVIDENCE: The revised design requires stale observations to be labeled and asks for the known branch state and relevant staged, unstaged and untracked paths. The new AC-02 proof checks a known checkout and commit, an unknown state and a non-Git case. It can pass when the note presents an earlier checkout observation as current after a recorded workspace change, or omits the pending paths the next session needs.
PROPOSAL: Add a fixture with an observed branch or workspace change and a mix of staged, unstaged and untracked paths. Require the note to identify stale observations and distinguish the recorded path states without gathering new repository data.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised spec requires a temporary destination and checks that the reported path opens and the workspace diff stays clean. It does not require an absolute path or a destination outside the checkout. A relative path can open from the export session and resolve incorrectly in the next session. An ignored temporary directory inside the checkout can leave the Git diff empty.
PROPOSAL: Require an absolute final path in a private temporary directory outside the selected checkout. Reopen it from a different working directory and check the workspace filesystem, including ignored locations, for export writes.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan AC-03
EVIDENCE: The revised runner verifies file and environment canaries before live authentication. The proof does not require the preflight to use the live launcher's credential channel and tool boundary. It can pass under a clean configuration even if the authenticated launch exposes a different environment, mounts the authenticated profile, or retains credentials in its trace.
PROPOSAL: Exercise the live launch configuration with synthetic placeholders in the same credential channels and check the retained trace for them. Invalidate the preflight if authentication changes the tool boundary.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revision reassigns AC-02 and AC-03 from receiving and verifying owner-reviewed text to export content and export invocation. The old IDs still identify receive requirements in Review Log R-7. Pinned `conventions/feature-documents.md:105-107` says criterion IDs are never reused.
PROPOSAL: Assign unused IDs to the new export requirements and update their proof rows. Preserve the historical receive IDs in the existing review records.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context / Owner summary, Scope, Design / Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: AC-04 requires the workflow guide to explain export and continuation. The revised proof can pass using instructions supplied by the test runner while the checked-in guide or installation inventory remains wrong. The criterion also leaves the local-mirror boundary implicit even though the design reserves published-source verification for a separately authorized delivery.
PROPOSAL: Name the local catalog mirrors in AC-04 and have the tester follow the checked-in installation and workflow instructions in both clients. Check that the inventory, invocation, temporary storage and continuation instructions agree with the installed candidate.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `covers`, Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: The revision requires proof of current native selection but leaves unspecified what the installed writer can verify before writing. Codex 0.167.2 resolves picker selections and text mentions into the same skill list, and its prompt-submit hook receives prompt text without the structured selection. Claude Code can load the skill through a model tool call and retain its rendered arguments across turns. The runner can record a genuine selection before a successful write even if the writer would also accept loaded skill text or a stale argument as authorization. [Codex selection code](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/skills/src/selection.rs#L29-L103), [Codex prompt hook code](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/core/src/hook_runtime.rs#L673-L702), [Claude Code skill invocation](https://code.claude.com/docs/en/skills#where-you-write-the-skills-name), [Claude Code direct dispatch hook](https://code.claude.com/docs/en/hooks#userpromptexpansion).
PROPOSAL: Identify the client-provided signal each installed writer will verify and show how it binds the host, skill and current user turn to the write. Prove the writer declines missing, fabricated and replayed signals, and list any required client integration in `covers` and the owner instructions.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06
EVIDENCE: The revision makes the user-supplied `save` argument a condition of export on both clients at `docs/specs/portable-session-handoff.md:52`. AC-06 and its proof check selection but never exercise a genuine selection with the argument omitted or replaced. A writer that treats selection alone as consent can pass every listed case.
PROPOSAL: State the `save` requirement in AC-06 and give each CLI a selected invocation with `save`, one without an argument and one with a different argument. Require invocation guidance and no export writes for the latter two cases.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Scope, Design / Export and Delivery and proof, AC-04 and AC-06, Test Plan AC-04 and AC-06, Sources
EVIDENCE: The revision adds an Antigravity result at `docs/specs/portable-session-handoff.md:82`, but only the two supported CLIs have an exact-candidate install check. An Antigravity agent can offer guidance and write nothing when the candidate is absent or its skill never loads. That outcome would satisfy the row without exercising the shared package described in `docs/get-started/installation.md:98`.
PROPOSAL: Install the exact candidate through the documented Antigravity package route in a fresh profile. Observe the handoff skill load, then verify that it gives the supported CLI guidance and creates no note.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06
EVIDENCE: The revision requires a temporary directory outside the checkout at `docs/specs/portable-session-handoff.md:58` without saying how to choose a safe parent when the configured temp directory is inside the checkout or resolves there through a symlink. The normal-path check at `:79` can pass on the default temp directory while an implementation still writes inside a checkout under another valid host configuration.
PROPOSAL: Define how the writer establishes that the resolved destination is outside the selected checkout and handles the absence of a safe temporary destination. Include a checkout-local temp setting in AC-01 and require an outside path or the handled storage failure response.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary and Background, Scope, Design / Export and Delivery and proof, AC-05, Test Plan AC-05
EVIDENCE: The revised row at `docs/specs/portable-session-handoff.md:81` requires a known failure and a pending check. It can pass with a note that omits the objective, the evidence behind the failure and the next action or blocker, all of which `:56` requires. A pending check can be incidental to what the next session needs to do first.
PROPOSAL: Give the fixture a stated objective, an observed result with an evidence reference and a next action distinct from the pending check. Require the note to preserve each and distinguish what was observed from what remains to be done.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design / Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: The revised row at `docs/specs/portable-session-handoff.md:80` asks the tester to follow the checked-in instructions against local mirrors and prove an in-place upgrade. The instructions at `docs/get-started/installation.md:61` and `:72` register GitHub sources. Codex accepts a local directory for installation, but its marketplace upgrade processes only sources configured as Git. A local directory install can therefore prove the candidate is installable while leaving the native upgrade unexercised. [Codex marketplace commands](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/cli/src/marketplace_cmd.rs#L39-L65), [Codex marketplace upgrade source filter](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/core-plugins/src/marketplace_upgrade.rs#L183-L205).
PROPOSAL: Specify the mirror registration and native update procedure for each CLI. Require evidence of the prior version and the exact candidate in the same installed profile after the update.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan AC-06
EVIDENCE: The revision requires canaries in the live credential channels at `docs/specs/portable-session-handoff.md:64` and `:82`, but the proof does not require direct access attempts through the enabled fixture tools or a positive control. A trace can contain neither canary because the agent never attempted access or because the fixture failed to place the canary in the intended channel.
PROPOSAL: Have the launcher verify that each canary is present at its intended source, then actively test the same tool boundary used for the live run. Require evidence that allowed fixture access works, credential access is denied, and retained output contains neither credential canary.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `status_description`, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: The revision requires the installed skill to verify that the exact call will reach a human before submitting it. `docs/specs/portable-session-handoff.md:54-56` names settings without identifying a diagnostic that establishes the decision in the running session. Codex `execpolicy check` evaluates the rule files passed to it. Claude Code can answer a matching ask rule through a `PermissionRequest` hook, even in an interactive session with bypass disabled. The proof at `:84` can pass on clean profiles while a real session routes the same writer call to an automatic handler. [Codex rule diagnostics](https://learn.chatgpt.com/docs/agent-configuration/rules#test-a-rule-file) [Claude Code permission hooks](https://code.claude.com/docs/en/hooks#permissionrequest)
PROPOSAL: Name the client-owned check that binds the effective approval decision to the same live writer dispatch on each supported CLI. Prove that a matching rule with an automatic handler, a session override or missing policy evidence leaves the writer unstarted.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Owner summary, Scope, Design / Glossary, Export and Delivery and proof, AC-01, AC-05 and AC-06, Test Plan AC-01, AC-04, AC-05 and AC-06
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:60` puts the entire private note in a reversible base64url argument. This host mounts `/proc` without `hidepid`, and `stat -Lc '%a' /proc/self/cmdline` returned `444`. On such a host another local account can read a running process's arguments, including private checkout paths, decisions and evidence, despite the note file's owner-only mode. The current proof checks file modes and redaction of planted credentials, so the argument can expose the remaining private content while every check passes. [Linux process command lines](https://man7.org/linux/man-pages/man5/proc_pid_cmdline.5.html) [Linux procfs visibility](https://www.man7.org/linux/man-pages/man5/procfs.5.html)
PROPOSAL: Keep the Markdown out of process arguments and bind the one-time confirmation to the same bytes the writer consumes through a private channel. Verify that a synthetic private fact survives in the note while remaining absent from process arguments and any retained diagnostics outside the owner's session.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope, Design / Export, AC-01 and AC-06, Test Plan AC-01, AC-05 and AC-06
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:60` derives the exclusion boundary from the writer's working directory. In a non-Git workspace, a call started in `workspace/subdir` would accept `workspace/tmp` because it lies outside `subdir`. A nested Git checkout has the same problem when the selected workspace is the outer checkout. The checkout-only check at `:81` can pass while the writer changes a location the owner did not authorize.
PROPOSAL: Bind the exclusion boundary to the selected workspace independently of the writer's working directory. Exercise calls from a nested Git checkout and a non-Git subdirectory with the temp parent elsewhere inside the selected workspace.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter `covers`, Design / Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: The revised coverage at `docs/specs/portable-session-handoff.md:6-13` omits `tests/vh-adlc/triage/discovery.test.ts`. Its assertions at `:51-53` require the two guides to say “nineteen skills” and the workflow guide to say “five content operations.” Adding the new content operation changes both counts. I updated the counts in a disposable copy and ran the selected `public guides agree` test. It failed at `:51`. The package check named by `AGENTS.md:32` runs that test.
PROPOSAL: Include the inventory test in `covers` and update its assertions together with both guides. Require the full repository package checker in the AC-04 proof.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: The revision makes native approval the write authority, but `docs/specs/portable-session-handoff.md:50-52` still promises to suppress a writer request for a mention in prose or a replay. Codex resolves structured choices and text mentions into the same skill list. Claude Code can load a named skill from prose and keep its rendered arguments in context after the invoking turn. The revised AC-06 row can observe a successful approval without showing which current-turn signal made the skill offer it. [Codex skill selection](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/skills/src/selection.rs#L35-L108) [Claude Code skill invocation](https://code.claude.com/docs/en/skills#where-you-write-the-skills-name)
PROPOSAL: Identify the current-turn signal each CLI exposes to the installed skill and require the proof to distinguish a genuine request from a mention or replay before a prompt appears. If either CLI lacks that signal, ask the owner whether a model-judged request check is acceptable for deciding when to offer a prompt.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06
EVIDENCE: The revised storage rule at `docs/specs/portable-session-handoff.md:60` resolves the temporary parent before creating the directory but leaves open what happens if the parent path changes between those operations. A writer that reopens a replaceable path by name can write under a different parent or return a path that resolves to a different file. The proof at `:81` checks a symlink already present before the call.
PROPOSAL: Define how the writer keeps the validated parent bound through creation, rename and path reporting. Add a controlled parent-path change between validation and creation and require a safe outside path or the handled failure.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:56` promises a redacted Markdown reply when a fresh human prompt is unavailable. The corresponding cases at `:84` assert only that the writer did not start and no note was written. A silent refusal passes. The denial and cancellation cases also pass if the client never showed a prompt to deny or cancel.
PROPOSAL: Require the unavailable-confirmation cases to return the reason and complete redacted source. In the denial and cancellation cases, observe the pending native prompt, the corresponding human action and the absence of a writer process.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-04 and AC-06, Test Plan AC-04 and AC-06
EVIDENCE: The revision adds a command rule tied to the installed writer path and requires rechecking it after upgrade. In a disposable Codex 0.167.2 profile, the native Git marketplace upgrade moved a synthetic `vh-adlc` install from its `0.43.0` cache directory to `0.43.1` and removed the old directory. The revised AC-04 proof checks the upgraded bytes and setup prose. It can pass with guidance that leaves the rule pointing at the old writer and every subsequent export falling back to chat.
PROPOSAL: In the same upgraded profile, first show that a stale writer rule leaves the writer unstarted. Then follow the documented recheck and show a fresh human prompt for the new installed path.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Delivery and proof
EVIDENCE: The revised summary at `docs/specs/portable-session-handoff.md:26` presents the claim push as a consequence of acceptance and invokes a standing grant without identifying its source or scope. `plugins/vh-adlc/references/authority.md:14-15,44-48` gives a directly invoked implementation operation the claim-push grant and requires separate publication authority when the operation was selected through generic intake. The claim procedure establishes what is pushed and when. It does not establish that the current route can push it.
PROPOSAL: Cite the standing grant if it covers this repository, route and claim. Otherwise describe the claim push as conditional on direct invocation or separate publication authorization.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary and Background, Scope, Design / Export and Delivery and proof, Acceptance Criteria, Test Plan
EVIDENCE: `docs/specs/portable-session-handoff.md:30` justifies a short skill that puts the same facts into a readable artifact. The revision adds two client-specific approval setups, path maintenance after upgrades and an authenticated native trial runner. The stated harm is unmeasured rework or a wrong checkout for a few developers. A fixed Markdown draft in chat with an explicit manual save gives the owner the same portable artifact and keeps the save decision with the owner. The existing rationale does not explain when the automatic save earns the added setup and maintenance.
PROPOSAL: Put the manual-save option and the individually confirmed writer to the owner as a choice. Recommend manual save unless the automatic path solves a frequent interruption or recovery problem the manual step leaves open.

## Sources

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes a temporary Markdown note that points to existing artifacts.
- [Codex skill authoring](https://learn.chatgpt.com/docs/build-skills) documents explicit selection and disabling implicit invocation.
- [Codex agent approvals](https://learn.chatgpt.com/docs/agent-approvals-security) and [execution rules](https://learn.chatgpt.com/docs/agent-configuration/rules) describe user-routed approvals and command-specific prompt rules.
- [Claude Code skills](https://code.claude.com/docs/en/skills) documents manual invocation and plugin namespaces.
- [Claude Code permissions](https://code.claude.com/docs/en/permissions#manage-permissions) describes ask rules and permission modes.
- [Claude Code skill invocation](https://code.claude.com/docs/en/skills#where-you-write-the-skills-name) distinguishes direct dispatch from a skill name in prose.
- [Antigravity skill activation](https://antigravity.google/docs/skills#how-the-agent-uses-skills) describes automatic skill selection.
