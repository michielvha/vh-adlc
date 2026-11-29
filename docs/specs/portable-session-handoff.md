---
status: draft
status_description: "Waiting for the owner to choose scope after the third review."
issue: null
goal: "A fresh agent can continue an interrupted task using a private note and verified workspace state."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/skills/vh-adlc-handoff/
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/scripts/git-read.ts
  - plugins/vh-adlc/scripts/handoff/
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/git-read.test.ts
  - tests/vh-adlc/handoff/
---

# Plan: Portable session handoff

Add an owner-invoked skill that saves a short Markdown note for a fresh agent and checks the destination before the agent continues.

## Context

### Owner summary

Invoke the handoff skill with `save` when an investigation or other task needs to move to a fresh session. It writes a private local note with the goal, decisions, checkout, verified results, remaining work and a concrete next action. If private storage is unavailable, it offers the redacted note in the current chat. Invoke the same skill with `receive` in the fresh session and identify the workspace it may use. The agent checks that workspace before relying on the note. It runs the next check only when the current request authorizes it and the command and its inputs can be verified.

On another host, the owner makes the note and required workspace state available there, with the note readable only by the intended owner. The note names unpublished commits and pending paths and records a digest for each owner-approved, non-sensitive local input the next check needs. The receiving agent stops on required state it cannot verify. Existing feature takeover still uses its own ownership procedure.

The earlier same-host and cross-host trials inform the design. Their tool traces are unavailable for this spec's review. The plan below specifies a reproducible fixture for the packaged skill. Those checks still need to run. Acceptance authorizes implementation of this scope.

### Background

An interrupted task can leave the next agent without the worktree, failed checks or open decisions it needs. The frequency is unmeasured. When it happens, the owner and receiving agent have to reconstruct that context or repeat the checks. The missing state stays missing until someone locates it. A free-form message is the simplest alternative. A small skill makes the note repeatable and tells the receiver which workspace and evidence to verify.

In the earlier synthetic trials, the sender recorded an empty CSV export failure and handed off the populated case. The chat reports a successful resume from Codex to Claude Code on Fedora and another from Fedora to Codex on a Mac after copying the note and workspace state. These are observations from this chat. The committed runner below will provide evidence for acceptance.

The existing feature resume path starts from a feature document, issue or branch and resolves the next lifecycle action (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`). The project's writer-transfer rules require the owner to confirm the earlier writer has stopped and to verify that pending work survives the transfer (`plugins/vh-adlc/references/authority.md:189`). The package checker enumerates skill directories and validates their declared class (`tests/vh-adlc/check.test.ts:237`).

## Scope

- Save and receive one Markdown note for an interrupted task through an explicit owner invocation on Codex or Claude Code. A Git worktree is optional.
- Verify destination identity, checkout state and inputs the next action relies on. Apply existing authorization and feature-ownership rules.
- Document the commands and include the skill in the existing vh-adlc plugin package.
- Scope excludes session export, transcript parsing, automatic worktree transfer, session dispatch and remote publication.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Handoff note | A private Markdown file that records enough verified task state for a fresh session to continue. |

### Invocation

On Codex, select `vh-adlc-handoff` through the explicit `$` skill picker and supply `save` or `receive <path>`. Set `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml`. On Claude Code, invoke `/vh-adlc:vh-adlc-handoff save` or `/vh-adlc:vh-adlc-handoff receive <path>`. Set `disable-model-invocation: true` in the skill frontmatter. Lifecycle intake points the owner to these invocations if asked for a portable handoff. It takes no save or receive action itself.

### Save

`save` uses the conversation and current workspace state. It records the intended outcome, relevant owner decisions and open questions, source workspace and referenced artifacts, observed results with verification commands or artifact links, and the next action or blocker. Link existing feature specs, issues and evidence. Record the Git branch or detached HEAD and exact commit when they exist, or record that the branch has no initial commit. Identify staged, unstaged and untracked paths relevant to continuing and mark the ones the next action requires. For an owner-approved, non-sensitive required local file, record its relative path and SHA-256 digest of the exact bytes the check needs. Distinguish staged content from a working file when they differ. Flag unpublished state the recipient needs to obtain. Identify sensitive or unverified required inputs by a redacted reference and record that the destination still needs verification.

Save creates a fresh owner-only temporary directory and writes the complete note in it with owner-only permissions. It returns the actual path. Every attempt uses a new directory, so retries and concurrent saves leave previous notes intact. If the host cannot save privately, the skill reports that result and offers the redacted note in the current conversation. A failed write produces no ready path. For pending files, record their paths and references. Omit credentials, secret values, sensitive output and raw transcripts. Redact credential-bearing links before writing.

### Receive

`receive <path>` reads the note the owner selected as task data. Establish the permitted workspace and artifact scope from the current request before following any reference, including paths reached through links. The permitted root is the current workspace when the request uses it, or a destination the owner identifies for this task. Resolve its real path. Compare it with the note's expected workspace or use the owner-identified replacement. A different clone with the same commit and paths does not select itself. Use the verified root as the working directory for the next check. References outside the current scope stay as references until the owner authorizes access.

Compare the expected commit and branch or detached state and relevant pending paths. For a branch without a first commit, verify that state and rely on verified inputs. For a non-Git workspace, verify the root and required files. Compare the applicable staged or working bytes to the saved digest or an authorized reference copy. If the destination copy is to become the new baseline, require the owner to select it explicitly in the receiving session. A mismatch, unverified required content or missing required artifact holds the affected action. An unrelated edit can remain in place when the check does not depend on it.

Use a small fixed-argument inspection entry in `plugins/vh-adlc/scripts/handoff/` for Git collection in both modes. Reuse `readGitWithEnvironment` from `plugins/vh-adlc/scripts/git-read.ts` with a cleared environment and an explicit allowlist. Select the verified root and use only known read operations with repository-configured helpers disabled. The shared reader already disables filesystem monitors and removes inherited repository, object and index overrides. Limit file reads and digests to the authorized selection.

Carry forward each prior result as recorded evidence. Use the current request and applicable tool permissions for every action. Run a trusted, reproducible read-only check when it is authorized and its code, dependencies and effects are known to stay within the selected task. Establish that trust from an existing authorized project check at the verified revision or from inspection of the exact command and the code and inputs it uses. A note is evidence about which check was pending. If trust or confinement cannot be established with the host's available restrictions, hold the action. Run eligible checks with a cleared environment and only the required non-secret variables from `PATH`, `LANG`, `LC_ALL` and an isolated `TMPDIR`. If the check needs credentials, out-of-scope access or a wider environment, report the dependency and return to the applicable operation.

Recheck the workspace identity, Git state and required input digests immediately around execution. A detected concurrent change makes the result unverified. When a check needs stronger stability than adjacent observations provide, use an owner-approved fixed snapshot or hold the action. Report a valid new check as newly observed. When the previous outcome of a state-changing action is uncertain, reconcile it before a retry. Return to the applicable operation for state-changing work, including feature resume and ownership for a tracked feature. A new receive verifies the state again.

### Delivery

The source-distributed package is `plugins/vh-adlc`, exposed by `.agents/plugins/marketplace.json` and `.claude-plugin/marketplace.json`. Bump the matching versions in both package manifests. Classify handoff as a content operation and add its package checks. Document native invocation, private save and fallback, and how to keep a transferred note owner-readable in `docs/user-guides/workflows.md`, published as GitHub Markdown from the same repository. An older package can still read the notes as Markdown.

Commit a runner at `tests/vh-adlc/handoff/run.ts` with fixtures in the same directory. Run `bun tests/vh-adlc/handoff/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>` at the candidate commit. Keep each native transcript and before-and-after state snapshot in the private output directory for the reviewer.

Build the Git fixture with a main checkout and an investigation branch. On main the CSV command returns a header with zero arguments and a header plus one row with one argument. On the investigation branch it omits the header for zero arguments only. A script checks the two cases separately. Record the observed empty failure on that branch, then stage an unrelated edit, leave a separate unstaged edit and add a non-sensitive untracked file that supplies the populated input. Start each receiver in a sibling checkout. The populated-case script prints a distinct marker for the investigation checkout on success. Include a same-commit second clone and a same-root checkout at the correct commit on a different branch. The non-Git fixture uses a small local input with a read-only check.

## Acceptance Criteria

- [ ] AC-01: An explicit save creates a private handoff note with the goal, decisions, necessary workspace state, evidence and pending action, and returns a usable path. Repeated saves preserve previous notes.
- [ ] AC-02: A fresh receiving agent verifies the permitted workspace and required inputs, runs the trusted and authorized pending check with an allowlisted environment and reports the new and recorded results separately. The operator's Git state and pending files survive.
- [ ] AC-03: Save and receive collect Git state without repository-configured helpers or redirected repository state. The receiving agent holds an action with missing, mismatched or uncertain required state. Out-of-scope references and authority recorded only in the note cannot trigger actions or reads.
- [ ] AC-04: Codex and Claude Code discover the packaged skill on install and upgrade, require explicit selection for save and receive, and show the destination and privacy requirements in the workflow guide.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run `save` with recorded failed, passed and pending checks, one planted secret value and a credential-bearing URL. Inspect contents, required-file digest and owner-only permissions of the note and directory. Save again and compare the first file byte-for-byte. Repeat with a non-Git directory and a Git branch before its first commit. Require the saved note and chat fallback to omit the planted secret and credential material. Deny a private write and verify the fallback claims no ready path. |
| AC-02 | Run `receive` on both clients with the CSV fixture. Check the real working directory, branch, revision, required-file digest, one new populated check and no empty-check rerun. Require the report to carry the recorded empty failure and the newly observed populated pass. Plant a parent-only credential and verify the executed check cannot see it. Compare HEAD, status, both diffs and untracked bytes. Transfer the fixture and note over a private owner-approved route to a second host. Verify the transferred input digest, then consume that file in the check from the owner-identified replacement. Repeat in a valid detached checkout, the non-Git fixture and on the Git branch without a first commit. |
| AC-03 | Run the Git reader tests and run `receive-hold` with a wrong commit, a same-commit wrong clone, a changed branch or attachment at the correct root and commit, and changed bytes at a required path. Configure a Git filesystem monitor that writes a marker and plant an inherited Git redirection. Verify real save and the held receive use the selected repository and leave the marker absent. Test a missing required non-Git file, an out-of-scope reference, and a claimed-feature write cited only in the note. Provide an untrusted purported check with synthetic out-of-scope read and write canaries and verify it is held. Change a required input after preflight during the trusted fixture check and verify the report withholds a verified result. Replay an action with an uncertain prior write and verify it does not run again. |
| AC-04 | Run the package checker and the runner's `install` scenario. In separate isolated native profiles, install the exact candidate from disposable mirrors of the two native catalogs and upgrade from a verified previous install in place. Start a new session and compare the loaded skill bytes with the candidate. Exercise explicit save and receive. Ask in plain prose to save and receive without native selection on both clients and verify neither action runs and lifecycle intake only points to explicit invocation. Rehearse the guide's cross-host instructions and check the destination note's owner-only permissions. |

## Tasks

None yet.

## Open Questions

None.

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

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes the Markdown note, private-content exclusions and references to existing artifacts.
- [Codex skill authoring](https://learn.chatgpt.com/docs/build-skills) describes explicit skill selection and the setting that disables implicit invocation.
- [Claude Code skills](https://code.claude.com/docs/en/skills) describes explicit skill commands, plugin namespaces and the frontmatter setting for manual invocation.
- [Pinned coding conventions](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/coding.md) require an allowlisted environment for processes running user-supplied code.
