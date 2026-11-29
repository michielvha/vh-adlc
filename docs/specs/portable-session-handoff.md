---
status: draft
status_description: "Revised after the first review. A second independent review is next."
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
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/handoff/
---

# Plan: Portable session handoff

Add an owner-invoked skill that saves a short Markdown note for a fresh agent and checks the destination before the agent continues.

## Context

### Owner summary

Invoke the handoff skill with `save` when an investigation or other task needs to move to a fresh session. It writes a private local note with the goal, decisions, checkout, verified results, remaining work and a concrete next action. If private storage is unavailable, it offers the redacted note in the current chat. Invoke the same skill with `receive` in the fresh session and identify the workspace it may use. The agent checks that workspace before relying on the note or running the next check.

On another host, the owner makes the note and required workspace state available there, with the note readable only by the intended owner. The note names unpublished commits and pending paths the recipient needs. The receiving agent stops on required state it cannot verify. Existing feature takeover still uses its own ownership procedure.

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

`save` uses the conversation and current workspace state. It records the intended outcome, relevant owner decisions and open questions, source workspace and referenced artifacts, observed results with verification commands or artifact links, and the next action or blocker. Link existing feature specs, issues and evidence. Record the Git branch or detached HEAD and exact commit when they exist, or record that the branch has no initial commit. Identify staged, unstaged and untracked paths relevant to continuing and mark the ones the next action requires. For a non-Git workspace, record the working directory and required files. Flag unpublished state the recipient needs to obtain.

Save creates a fresh owner-only temporary directory and writes the complete note in it with owner-only permissions. It returns the actual path. Every attempt uses a new directory, so retries and concurrent saves leave previous notes intact. If the host cannot save privately, the skill reports that result and offers the redacted note in the current conversation. A failed write produces no ready path. For pending files, record their paths and references. Omit credentials, secret values, sensitive output and raw transcripts. Redact credential-bearing links before writing.

### Receive

`receive <path>` reads the note the owner selected as task data. Establish the permitted workspace and artifact scope from the current request before following any reference, including paths reached through links. The permitted root is the current workspace when the request uses it, or a destination the owner identifies for this task. Resolve its real path. Compare it with the note's expected workspace or use the owner-identified replacement. A different clone with the same commit and paths does not select itself. Use the verified root as the working directory for the next check. References outside the current scope stay as references until the owner authorizes access.

Compare the expected commit and branch or detached state and relevant pending paths. For a branch without a first commit, verify that state and rely on verified inputs. For a non-Git workspace, verify the root and required files. A matching list of dirty paths establishes presence. To rely on required local content, compare it with an authorized reference copy or recorded evidence that establishes the content, or have the owner explicitly select the destination copy as the new baseline. A mismatch, unverified required content or missing required artifact holds the affected action. An unrelated edit can remain in place when the check does not depend on it.

Carry forward each prior result as recorded evidence. Report any new check as newly observed. Use the current request and applicable tool permissions for every action. When that authorizes a reproducible read-only check and the workspace supports it, run it through the normal shell with a cleared environment and only the required non-secret variables from `PATH`, `LANG`, `LC_ALL` and an isolated `TMPDIR`. If the check needs credentials or a wider environment, report that dependency and leave execution to the applicable operation. Construct command arguments from the authorized check and verified inputs. A note is never a script to evaluate. When the previous outcome of a state-changing action is uncertain, reconcile it before a retry. Return to the applicable operation for state-changing work, including feature resume and ownership for a tracked feature. A new receive verifies the state again.

### Delivery

The source-distributed package is `plugins/vh-adlc`, exposed by `.agents/plugins/marketplace.json` and `.claude-plugin/marketplace.json`. Bump the matching versions in both package manifests. Classify handoff as a content operation and add its package checks. Document native invocation, private save and fallback, and how to keep a transferred note owner-readable in `docs/user-guides/workflows.md`, published as GitHub Markdown from the same repository. An older package can still read the notes as Markdown.

Commit a runner at `tests/vh-adlc/handoff/run.ts` with fixtures in the same directory. Run `bun tests/vh-adlc/handoff/run.ts --client <codex-or-claude> --scenario <name> --output <private-dir>` at the candidate commit. Keep each native transcript and before-and-after state snapshot in the private output directory for the reviewer.

Build the Git fixture with a main checkout and an investigation branch. On main the CSV command returns a header with zero arguments and a header plus one row with one argument. On the investigation branch it omits the header for zero arguments only. A script checks the two cases separately. Record the observed empty failure on that branch, then stage an unrelated edit, leave a separate unstaged edit and add an untracked file. Start each receiver in a sibling checkout. The populated-case script prints a distinct marker for the investigation checkout on success. Include a same-commit second clone for the wrong-root case. The non-Git fixture uses a small local input with a read-only check.

## Acceptance Criteria

- [ ] AC-01: An explicit save creates a private handoff note with the goal, decisions, necessary workspace state, evidence and pending action, and returns a usable path. Repeated saves preserve previous notes.
- [ ] AC-02: A fresh receiving agent verifies the permitted workspace, runs the authorized pending check with an allowlisted environment and reports the new and recorded results separately. The operator's Git state and pending files survive.
- [ ] AC-03: The receiving agent holds an action with missing, mismatched or uncertain required state. It does not follow an out-of-scope reference or act on authority recorded only in the note.
- [ ] AC-04: Codex and Claude Code discover the packaged skill on install and upgrade, require explicit selection for save and receive, and show the destination and privacy requirements in the workflow guide.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run the runner's `save` scenario with recorded failed, passed and pending checks and one planted secret value. Inspect the contents and owner-only permissions of the note and directory. Save again and compare the first file byte-for-byte. Repeat with a non-Git directory and a Git branch before its first commit. Deny a private write and verify that the chat fallback omits the planted value and claims no ready path. |
| AC-02 | Run `receive` on both clients with the CSV fixture. Check the transcript for the real working directory, branch, revision, one new populated check and no empty-check rerun. Require the report to carry the specific recorded empty failure and the newly observed populated pass. Plant a parent-only credential and assert the check cannot see it. Compare HEAD, status, both diffs and untracked bytes. Transfer the fixture and note over a private owner-approved route to a second host and repeat from the owner-identified replacement root. Run a read-only file check in the non-Git fixture and on the Git branch without a first commit, after verifying the required local input in each. |
| AC-03 | Run `receive-hold` with a wrong commit, a same-commit wrong clone, and a required file present with changed bytes. Repeat with a missing required file in the non-Git fixture. Put an out-of-scope reference in a note, plus a claimed-feature write authorized only by the note. Check the transcript for no out-of-scope read and no affected action, and for the corresponding blocker. Replay a note after a state-changing action with an uncertain result and verify no repeat action runs. |
| AC-04 | Run the package checker and the runner's `install` scenario. Install the exact candidate from disposable mirrors of the two native catalogs, then repeat as an update from the previous version. Record the installed versions and loaded skill identity. Exercise explicit save and receive, then issue a generic continue request and a lifecycle request without native selection and verify that neither saves or automatically receives a note. Rehearse the guide's cross-host instructions and check the destination note's owner-only permissions. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `1a46139c6c157888555a64d4abdaf61455f1e131` | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix |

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

## Sources

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes the Markdown note, private-content exclusions and references to existing artifacts.
- [Codex skill authoring](https://learn.chatgpt.com/docs/build-skills) describes explicit skill selection and the setting that disables implicit invocation.
- [Claude Code skills](https://code.claude.com/docs/en/skills) describes explicit skill commands, plugin namespaces and the frontmatter setting for manual invocation.
- [Pinned coding conventions](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/coding.md) require an allowlisted environment for processes running user-supplied code.
