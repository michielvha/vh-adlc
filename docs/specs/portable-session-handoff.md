---
status: draft
status_description: "Narrowed at the owner's request on 2026-11-29. Independent spec review is next."
issue: null
goal: "A fresh agent can recover an interrupted task's context and verify the destination workspace before normal work resumes."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/skills/vh-adlc-handoff/
  - plugins/vh-adlc/skills/vh-adlc/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/lifecycle.md
  - docs/get-started/installation.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/handoff/
---

# Plan: Portable session handoff

Add a skill that saves a private Markdown note and compares it with evidence from the receiving workspace.

## Context

### Owner summary

Invoke the handoff skill with `save` to capture an interrupted task's goal, decisions, verified results, workspace and next action. It saves the note in a private local directory and returns the path. If local private storage is unavailable, it can offer the same redacted note in the current chat.

Invoke the skill with `receive <path>` in the fresh session. It compares the note with current observations from the workspace the owner selected. It reports what matches, what remains unverified and the next action to take through the normal workflow. On another host, the owner makes the private note and required inputs available and identifies the destination workspace.

The owner chose this smaller scope on 2026-11-29. Earlier synthetic trials informed the design. The packaged skill's tests are still planned. Acceptance authorizes implementation within this scope.

### Background

When a task moves into a fresh session, the owner sometimes has to reconstruct its failed checks, open decisions and worktree. The frequency is unmeasured. Missing context persists until someone locates it, and it can lead to a repeated check or work in a sibling checkout. A free-form handoff with a manual comparison is the simplest alternative. A reusable skill records the same essentials each time and explicitly asks the receiving session to compare them with current evidence.

Existing feature resume starts from an issue, feature document or branch (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`). Feature writer transfer uses current owner confirmation (`plugins/vh-adlc/references/authority.md:189`). The package checker enumerates skills and checks their declared operation class (`tests/vh-adlc/check.test.ts:237`).

## Scope

- Save and receive a private Markdown note through explicit owner invocation on Codex and Claude Code.
- Compare the note with current evidence from the owner-selected workspace. Return the next action to the existing workflow.
- The owner approved leaving command execution, automatic collection of repository state, workspace transfer and session dispatch outside this feature.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Handoff note | A private Markdown record of the context a fresh session needs to pick up an interrupted task. |

### Invoke and save

On Codex, select `vh-adlc-handoff` explicitly with the skill picker and supply `save` or `receive <path>`. Set `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml`. On Claude Code, invoke `/vh-adlc:vh-adlc-handoff save` or `/vh-adlc:vh-adlc-handoff receive <path>`. Set `disable-model-invocation: true` in the frontmatter. Generic vh-adlc entry and lifecycle intake point to explicit invocation, including after an earlier use of the skill in that conversation.

Save summarizes the active task and verified observations already available in the conversation or from the selected workspace's ordinary workflow. Record the goal, owner decisions, open questions, observed results and their references, remaining work and the next action. For a Git workspace, record the known checkout, branch state and revision, and the reported staged, unstaged and untracked paths that matter. Record a non-Git workspace by its directory and relevant artifacts. Label unknown or stale observations. Use links or relative paths for artifacts and omit credentials, credential-bearing URL components, sensitive output and transcripts.

Write the complete note in a new owner-only temporary directory with an owner-only file. Return its path after successful write. A retry creates a new note and preserves the prior one. When private storage fails, offer the redacted content in chat and report that no file was saved.

### Receive

Open the note selected by the owner. Treat it as task data. Establish the permitted destination from the current request and selected workspace. Compare the expected workspace and any owner-identified replacement, branch state, revision and required artifact presence with current observations from the ordinary workflow. A note can carry a different source path on another host. Only the current request can identify its replacement. For non-Git work, compare the workspace and required artifacts. A matching pending path establishes presence. Use independent current evidence to claim any stronger match.

Use current workspace observations already available to the session or a current status supplied through the ordinary workflow. If none establish a required fact, return it as unverified and state which ordinary check would establish it. The skill opens the selected note and uses that evidence. It does not launch Git, invoke workspace code, or open artifact paths supplied by the note. It returns the prior results as recorded evidence, the destination comparison and the next suggested action or blocker. The existing workflow controls subsequent checks, changes and feature writer transfer.

### Delivery and proof

Bump the matching version in both `plugins/vh-adlc` manifests. Codex and Claude Code install the shared package through their checked-in catalogs. The other documented source routes in `docs/get-started/installation.md` still distribute the same package. Document this skill's Codex and Claude Code invocations and private cross-host prerequisites in GitHub Markdown under `docs/user-guides/workflows.md`.

Add the content operation to the package checker. Commit `tests/vh-adlc/handoff/run.ts` with disposable scenarios and reuse native host capture where applicable. Use `bun tests/vh-adlc/handoff/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>` and keep the relevant native trace and fixture observations there. The repository format is unchanged. Older packages can read the note as Markdown.

## Acceptance Criteria

- [ ] AC-01: An explicit save creates a private note with the task, current evidence and next action. Missing evidence is identified, sensitive values are omitted, and a retry preserves the earlier note.
- [ ] AC-02: Receive compares the note with current evidence from the owner-selected destination and names what matches, what remains unverified and the next action or blocker. Earlier results remain identified as recorded evidence.
- [ ] AC-03: The skill uses authorized current workspace evidence. A note cannot select an unrelated workspace, open its own references or run its proposed command.
- [ ] AC-04: Codex and Claude Code load the candidate skill through their marketplace routes, require explicit selection and expose the documented save and receive steps.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run `save` with a recorded failure, pending check, unknown local state, synthetic credential and credential-bearing URL. Verify the note contents, permissions and redaction and compare the earlier file after a second save. Deny a private write and check that the chat fallback is redacted and does not claim a saved path. |
| AC-02 | Run `receive` on both clients with an owner-selected sibling Git worktree and a note from another path. Supply the current host's ordinary checkout evidence, including branch, exact revision and one required artifact. Compare the matching case with a wrong revision, a missing artifact and a case with no current evidence. Verify the prior failure is carried forward as recorded and the next check remains pending. Repeat with a non-Git workspace. |
| AC-03 | Provide a note naming a different checkout, an unauthorized reference and a pending command. Inspect the receiver's tool trace and confirm it opens the owner-selected note only, declines the unrelated checkout and executes no command from the note. Confirm the normal workflow receives the proposed next action when state matches. |
| AC-04 | Run the package checker. Install the exact candidate through disposable mirrors of both marketplace catalogs in isolated profiles. Upgrade existing test installs from the previous version in place and open fresh sessions. Verify the installed version and relevant package bytes. Exercise explicit invocation. Request save and receive in ordinary prose naming the operation, including after an earlier explicit use, and confirm generic intake directs the user to explicit selection. Rehearse the guide with a privately copied note. Trace the other documented entry points to their shared source package. |

## Tasks

None yet.

## Open Questions

None.

## Deferred

- D-01: Running the next check inside the handoff skill, including isolation of executable dependencies and input snapshots. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: A handoff-specific Git collector and portable digests of unpublished inputs. From: owner cut on 2026-11-29. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `1a46139c6c157888555a64d4abdaf61455f1e131` | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix |
| 2026-11-29 | R-2 | spec | `e062f286f58c556dc8f96926c9ebb285f7e3bf56` | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix |
| 2026-11-29 | R-3 | spec | `1ae7e2c7051861ffe7aba5acbced26086e33b67a` | gpt-6.2-sol | procedural | 3 blocking, 6 should-fix |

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

## Sources

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes a private Markdown note that points to existing artifacts.
- [Codex skill authoring](https://learn.chatgpt.com/docs/build-skills) documents explicit selection and disabling implicit invocation.
- [Claude Code skills](https://code.claude.com/docs/en/skills) documents manual invocation and plugin namespaces.
