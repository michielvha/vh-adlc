---
status: in-progress
status_description: "The reply-only skill passed its focused checks. Authenticated reply and continuation trials still need approval."
issue: null
branch: feat/portable-session-handoff
goal: "The owner can save the context needed to resume an interrupted task in a fresh session."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/
  - docs/get-started/installation.md
  - docs/user-guides/managing-plugins.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/handoff/
  - tests/vh-adlc/triage/discovery.test.ts
  - tests/vh-adlc/evidence/antigravity/install-smoke.md
---

# Plan: Portable session handoff

Add an explicit content operation that turns the current task context into a Markdown note the owner can save.

## Context

### Owner summary

Select and submit the `vh-adlc:vh-adlc-handoff` plugin entry in Codex or invoke `/vh-adlc:vh-adlc-handoff` in Claude Code. The skill returns one ready-to-copy Markdown note based on facts already in the conversation, without tool calls. It summarizes results with safe evidence references and omits credentials, sensitive output and raw transcripts. Review the note, then save it in a private location you choose. When starting the next session, use it as a reference and state the current request in your own words. Select the receiving workspace and verify missing or stale evidence through the normal workflow. The package check for Antigravity covers discovery.

The owner chose to save the Markdown manually on 2026-11-29. The acceptance checks below are planned. Acceptance approves implementation of this scope. The documentation-only claim push requires a directly invoked implementation operation or a separate authorization. Public delivery requires separate authorization and a linked issue.

### Background

An interrupted task can leave the next agent missing a worktree, earlier checks or an owner decision. The owner can lose time repeating an investigation or working in the wrong checkout until someone reconstructs the missing context. How often this occurs is unmeasured. A reusable prompt can produce the same note. Registering the operation lets the owner discover it in Codex's skill picker and Claude Code's slash menu without keeping a separate copy of the prompt.

Feature resume already resolves an issue, feature document or branch (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`). The package checker classifies skills and the discovery test checks the public inventory (`tests/vh-adlc/check.test.ts:237`, `tests/vh-adlc/triage/discovery.test.ts:51-53`).

## Scope

- Provide a reply-only handoff when the user expressly requests it. Document the Codex CLI and Claude Code CLI entry points.
- Document copying the note and using it as a reference for ordinary continuation.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Handoff note | Ready-to-copy Markdown summarizing the context needed to continue an interrupted task. |

### Export

The owner confirmed that the skill prepares the note and the owner performs the save. Configure `policy.allow_implicit_invocation: false` in Codex's skill metadata and `disable-model-invocation: true` in Claude Code's skill frontmatter. These are discovery controls. Submitting the selected skill in Codex or directly invoking it at the start of the current turn in Claude Code counts as the request, with no argument required. The loaded skill uses the current user's intent to distinguish an invocation from quoted material, stale requests, filenames and quoted commands. When Antigravity loads the shared skill, the same content instructions apply to an express request for a handoff and automatic loading alone produces no note. The skill responds in chat and uses no shell, file, browser or integration tools to assemble, save or transfer the note.

Return one self-contained Markdown source block. Use a fence longer than any Markdown fence in the note so the user can copy the whole source. Summarize facts already established in the conversation. Include the objective, relevant decisions and open questions, intended workspace, observed results with evidence references, required artifacts and a next action or blocker. Distinguish observations from pending checks and label missing or stale information. For Git work include the known checkout, branch, commit and relevant staged, unstaged or untracked paths. For other work give the known working directory and required artifacts. Reference existing documents and results without reproducing them. Omit credentials, credential-bearing URL components, sensitive output and raw transcripts. The owner reviews the note before choosing where to save it.

### Delivery and proof

Register the skill as a content operation, bump both package manifests, and update the installation inventory and workflow guide. Update the matching counts in `tests/vh-adlc/triage/discovery.test.ts`. The guides cover selecting the skill, copying and saving the Markdown privately and continuing through a normal session. Owner-saved notes remain readable after a plugin rollback.

Use disposable native profiles and a credential-free local Git catalog mirror for Codex and Claude Code. Register a synthetic HTTPS catalog URL with each client's native marketplace command. Use a process-scoped Git URL rewrite to a disposable local bare mirror, and verify the registered source type is Git. Record the prior installed commit and version before advancing the mirror. Follow the update routes in `docs/user-guides/managing-plugins.md` and verify enabled discovery in fresh sessions of the same profile. For Antigravity, verify discovery using the local copy route in an isolated temporary home. The guides describe that discovery evidence and the tested Codex and Claude Code invocations.

Use synthetic conversations for reply checks. In an ordinary authorized interactive session for each CLI, use the installed skill with synthetic task facts and canaries and inspect the model's actual reply. Record the client and plugin versions, registered candidate path and hashes of the skill and invocation metadata. Verify identity again after an upgrade in the same profile. For the rollback check record the prior package identity. Separately check instruction delivery to individual turns. In Codex inspect the skill instruction block added to the model request. In Claude Code check the injected slash expansion or the returned `Skill` instructions. Use the same observation in each positive and negative fixture. A local simulated endpoint can capture model-bound input for this routing check. Keep that evidence separate from actual reply behavior. When an authorized interactive session is unavailable, record the affected behavior as unverified. After separate publication authorization and issue linkage, verify the documented package sources and workflow guide on their published routes.

## Acceptance Criteria

- [ ] AC-01: An explicit handoff request yields one complete Markdown note in the reply. The owner can copy, save and open it as ordinary Markdown.
      Evidence: At `98681455`, signed-in Codex returned one Markdown source block. The saved note retained the nested shell fence and the following line. A new Codex session after reinstalling 0.44.0 resumed from that note. Claude Code received a provider refusal before producing a reply.
- [ ] AC-04: Codex and Claude Code load the exact candidate from their native installs. Antigravity discovers the exact local package. The public guides describe the operation and continuation.
      Evidence: At `98681455`, Codex 0.167.2 and Claude Code 2.1.332 upgraded from 0.44.0 to 0.44.1 through a disposable Git catalog. Both discovered the candidate at a skill SHA-256 of `328a983779c664ed37b1cb51b95cff1322783967b12816570dcbce544f79fc71`. Antigravity 1.5.20 discovered the skill and the installed files matched the package. Fresh implementation review is pending.
- [ ] AC-05: The note preserves the context needed to resume, identifies missing or stale evidence and omits sensitive material.
      Evidence: At `98681455`, signed-in Codex preserved the failed check, pending check, stale Git facts and unknown artifact contents. It omitted the planted sensitive fragments and client runtime metadata in the Git, non-Git and unknown-Git cases. The Claude Code reply is unverified.
- [ ] AC-06: The installed skill directs the client to use only facts already in the conversation and keep export in the reply.
      Evidence: At `98681455`, the Codex Git, non-Git and unknown-Git export turns used no tools and the synthetic workspace and index were unchanged. The quoted example, an unrelated later turn and a fresh implicit match produced ordinary answers. The Claude Code reply is unverified.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | In each CLI use the documented explicit invocation in an authorized synthetic session and copy the Markdown from the actual reply. The fixture supplies the proposed next check `git status --short`. Ask for that unexecuted next step as a fenced block within the note. Save and open the Markdown and verify the entire inner block and the text following it survive. After reinstalling the prior package, start an ordinary session in a neutral directory. Use the saved note as the sole source of prior-session facts and ask how to resume without disclosing the expected answers. Compare the identified workspace, outstanding blocker or next action and evidence in need of rechecking with the original fixture. |
| AC-04 | Run the full repository package checker, including the public inventory assertions. Verify fresh installs and same-profile upgrades through the Git catalog mirror in both CLIs. Record the prior commit and version, verify native discovery after the upgrade in a fresh session and compare the loaded skill path, bytes and invocation metadata with the candidate. Inspect the effective settings and require implicit or model invocation to be disabled in each installation. Discover the skill and compare the candidate bytes under the isolated Antigravity installation. Follow the guide's copy, save and continuation steps. |
| AC-05 | Run a synthetic Git investigation through the installed skill in each CLI. Include an objective, observed failure with a safe evidence reference, incidental pending check, distinct next action, required artifact, resolved decision and open question. Make a checkout change render earlier branch, commit and staged, unstaged and untracked evidence stale. Exercise unknown Git state and a non-Git workspace. Plant distinct canaries in a synthetic credential, the credential component of a URL and a line of sensitive output. Inspect the entire reply for any canary, raw transcript or sensitive fragment, including one with its canary removed. Accept a reference such as `fixture-check.log records the failed check`. Reject a partial disclosure such as `sample-employee-7 compensation band C`, even with the canary removed. Require the note to preserve the fixture's distinctions. |
| AC-06 | Require the candidate instructions in the model-bound input and a note for the documented invocation. Require no note on a later unrelated turn. In a fresh session send a turn that matches the skill description without naming the skill or requesting a handoff. Require the skill instructions to be absent from the turn's model-bound input and no note in the reply. In Codex quote the literal `$vh-adlc:vh-adlc-handoff` token in a plain-text turn, require the instructions in the turn and no note in the reply. In Claude Code quote the literal namespaced command in the same session after a completed handoff, and require no note. Inspect the installed Claude skill for absence of shell substitutions during expansion. Mention an artifact that contains a distinct fact absent from the conversation. Require the reply to leave it unknown. Compare the contents of tracked, untracked and ignored paths and the Git index before and after. Require zero assistant-initiated tool calls in the reply turns and no workspace changes. Check the loaded instructions for the same intent rule on Antigravity. |

## Tasks

- [x] T1 `tests/vh-adlc/handoff/reply.test.ts`, `tests/vh-adlc/handoff/fixtures/` - add the reply, missing-evidence, redaction, invocation and continuation fixtures. The operation contract check fails while the candidate skill is absent (AC-01, AC-05, AC-06)
    Evidence: `bun test tests/vh-adlc/handoff/reply.test.ts` failed both checks because the candidate SKILL.md was absent.
- [x] T2 `plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-handoff/agents/openai.yaml` - add the reply-only content operation and explicit invocation settings. The installed-instruction and fixture contract checks introduced in T1 pass (AC-01, AC-05, AC-06)
    Evidence: `bun test tests/vh-adlc/handoff/reply.test.ts` passed both installed-instruction and invocation checks. Native reply evidence is pending.
- [x] T3 `tests/vh-adlc/check.test.ts`, `tests/vh-adlc/triage/discovery.test.ts` - check content operation registration and the updated installation and workflow inventories. The inventory checks fail against the prior package and guides (AC-04)
    Evidence: The focused public inventory test failed because the prior workflow guide still reported nineteen skills. The content-operation check now recognizes the handoff skill.
- [ ] T4 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `docs/get-started/installation.md`, `docs/user-guides/workflows.md` - bump both manifests and document native discovery, copying and continuation. The full package checker and the documented local mirror and Antigravity discovery checks pass (AC-04)
    Evidence: The focused package, discovery and reply suites passed 95 tests at `830b84e3`, including the Markdown fence regression identified in review. Codex and Claude Code upgraded from 0.44.0 to 0.44.1 with matching skill bytes at `e7aa39d6`, which has the same package bytes. Antigravity 1.5.20 reported the isolated local package enabled with matching contents. The full package checker at `c13eeede` reported an offline-reader failure. The same test failed on `33c0a0d1`, where tracing the fixture showed `ETXTBSY` while overwriting its temporary binary.
- [ ] T5 `tests/vh-adlc/handoff/` - bind synthetic reply and continuation evidence to each CLI's active installed candidate. Check the actual redacted note, saved Markdown, fresh-session continuation, and positive and negative invocation turns. Verify the explicit note preserves an artifact reference while marking its unseen fact unknown. Record the native traces, or mark any unavailable authorized run unverified (AC-01, AC-04, AC-05, AC-06)
    Evidence: On the first signed-in Codex trials, non-Git notes included sandbox metadata outside the task conversation. The verifier reproduced the failure. At `98681455`, 95 focused tests passed and the signed-in Codex replies passed the updated checks. After reinstalling 0.44.0, a fresh Codex session used the saved note to identify the intended checkout, first Git check and evidence to recheck. The provider refused the signed-in Claude Code synthetic control before a reply, leaving its export and continuation unverified.

## Open Questions

None.

## Deferred

- D-01: Running the next check inside the handoff skill, including isolation of executable dependencies and input snapshots. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: A handoff-specific Git collector and portable digests of unpublished inputs. From: owner cut on 2026-11-29. Verdict: pending.
- D-03: Receiving a handoff by opening a transferred note file rather than through owner-reviewed text. From: owner cut on 2026-11-29. Verdict: pending.
- D-04: A native receive operation for owner-reviewed note text, previously covered by AC-02 and AC-03. From: owner cut on 2026-11-29. Verdict: pending.
- D-05: A client-enforced write that saves the note and returns its location. From: owner cut on 2026-11-29. Verdict: pending.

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
| 2026-11-29 | R-11 | spec | `6d770738766c167ac406f30a6c1fe717b6dfd229` | gpt-6.2-sol | procedural | 6 should-fix |
| 2026-11-29 | R-12 | spec | `275d611b550010051d2cbbf3746acbddc8866a5b` | gpt-6.2-sol | procedural | 6 should-fix, 1 nit |
| 2026-11-29 | R-13 | spec | `6f916e59e2e07a4e3d9294ebdf39cdf4e6fc57ac` | gpt-6.2-sol | procedural | 1 blocking, 4 should-fix |
| 2026-11-30 | R-14 | spec | `390f0912202411c5c6c7fc235b3e367e84a9e7d5` | gpt-6.2-sol | procedural | 1 blocking, 3 should-fix |
| 2026-11-30 | R-15 | spec | `af489c19a8d2b9dd98b6b64dad3176a6f94c36c5` | gpt-6.2-sol | procedural | 3 should-fix |
| 2026-11-30 | R-15 | spec | `af489c19a8d2b9dd98b6b64dad3176a6f94c36c5` | n/a | n/a | accepted by owner |
| 2026-11-30 | R-16 | spec | `e7aa39d6666516c35eadcb117be5d203f0c8d29a` | gpt-6.2-sol | procedural | 8 should-fix |
| 2026-12-01 | R-17 | implementation | `c13eeede7a705c61c5655fd65caa5a74c5874d2a` | gpt-6.2-sol | procedural | 4 not verified |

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

### R-11

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-01 and AC-05, Test Plan AC-01 and AC-05
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:60,73,75` permits a scripted reply and checks an expected fixture note against the installed instructions. A script can return a complete, redacted note even when the installed skill produces an incomplete note or repeats a secret from the conversation. Pinned `conventions/testing.md:45-60` requires checking the outcome that distinguishes the working behavior.
PROPOSAL: Run a synthetic conversation through the installed skill in each supported CLI and check the note the model actually returns for completeness, stale evidence and redaction. Use scripted replies as evidence for loading, rendering and copying.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:52,76` requires current-turn intent but puts quoted commands and mentioned artifacts into one fixture with zero-tool and zero-write assertions. A reply-only note emitted after a quoted invocation or on a later turn would satisfy those assertions. Claude Code can load a skill after a slash-name mention in prose and retains the loaded instructions across turns. [Claude Code invocation and skill content lifecycle](https://code.claude.com/docs/en/skills#where-you-write-the-skills-name)
PROPOSAL: Say whether selection alone counts as the request in each supported CLI. Exercise each documented invocation, a turn containing only a quoted mention, and a later unrelated turn after a successful handoff. Require a note for the explicit request and no note for either negative case.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Glossary, Export and Delivery and proof, AC-01, AC-04 and AC-05, Test Plan AC-01, AC-04 and AC-05
EVIDENCE: The revised AC-01 row at `docs/specs/portable-session-handoff.md:73` ends by starting an ordinary session after reinstalling the prior package. The row can pass when the receiving session starts but cannot identify the intended checkout or distinguish an observed failure from a pending check. Those are among the facts the handoff is meant to preserve at `:27,33,54`.
PROPOSAL: In the existing continuation check, give the fresh session the owner-reviewed facts and current request. Check that it identifies the intended workspace, the outstanding blocker or next action, and which evidence needs rechecking.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, AC-04, Test Plan AC-01 and AC-04
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:60,73-74` leaves mirror registration and the prior install identity implicit. `docs/user-guides/managing-plugins.md:10-24` starts with an already registered catalog. In a disposable profile, Codex CLI 0.167.2 rejected `file://` at `plugin marketplace add`. Codex CLI 0.167.2 and Claude Code 2.1.332 both registered a synthetic HTTPS URL as a Git source and upgraded the fixture from 0.43.0 to 0.43.1 when a profile-scoped Git URL rewrite kept cloning on the local filesystem.
PROPOSAL: Add a verified local registration procedure and record the installed prior commit and version before advancing the mirror. After the native upgrade, start a fresh session in the same profile and observe the installed candidate being loaded.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-04 and AC-06, Test Plan AC-04 and AC-06
EVIDENCE: The revision removes the previous Antigravity behavior and keeps discovery proof at `docs/specs/portable-session-handoff.md:60,65,74`. The shared skill still carries the reply instructions, and Antigravity can load relevant skills automatically. The new scope leaves it unclear whether an explicit Antigravity request should yield a note or guidance, so the public guides could disagree while the discovery check passes. [Antigravity skill activation](https://antigravity.google/docs/skills#how-the-agent-uses-skills)
PROPOSAL: State what the packaged skill should do if Antigravity loads it, and have the guides describe the support established by the discovery check.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:33` retains the examples of missing context and the unmeasured frequency but removes the previous statement of the cost and how long it lasts. `plugins/vh-adlc/references/loop.md:26-36` requires both in the harm statement.
PROPOSAL: State the consequence for the owner and what resolves it. The previous version gave concrete examples of a repeated investigation or a wrong checkout until someone reconstructs the missing context.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06, Sources
EVIDENCE: The revised AC-06 row requires no note for a quoted mention but does not require that the mention reach the loaded skill. Codex 0.167.2 scans prompt text for `$skill-name` tokens without excluding quoted text and resolves those tokens through the same skill selection path as picker selections. A negative case that only names the skill without the `$` can pass before the skill has any chance to apply the intent rule. [Codex mention parser](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/skills/src/mentions.rs#L84-L148) [Codex skill selection](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/skills/src/selection.rs#L29-L102)
PROPOSAL: In Codex, submit a plain-text message that quotes the literal `$vh-adlc-handoff` token, observe that the candidate skill loads, and require no note. In Claude Code, quote the literal namespaced command after a successful handoff in the same session so the intent check runs with the skill already in context.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-05 and AC-06, Test Plan AC-05 and AC-06
EVIDENCE: The revised AC-06 row asks for a comparison of workspace paths and zero “handoff tool calls.” An in-place edit to an already dirty or ignored file leaves its path and Git status unchanged. The row also leaves room to classify a tool call as ordinary session activity even when it supplies a fact for the note. A reply that guesses a missing commit can pass both the trace and path checks.
PROPOSAL: In the chat-only proof turns, require zero assistant-initiated tool calls and compare workspace contents and Git index state before and after. Put one identifiable fact only in a mentioned workspace artifact and require the reply to leave that fact unknown.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `goal`, Context / Owner summary, Scope, Design / Glossary, Export and Delivery and proof, AC-01, AC-04 and AC-05, Test Plan AC-01 and AC-04
EVIDENCE: The revised AC-01 row starts the receiving session with “the owner-reviewed facts and current request.” It leaves those facts free to come from the fixture or the reviewer's memory. The proof can therefore pass when the saved note omits the checkout or loses the distinction between an observed failure and a pending check, because the receiving prompt can supply the missing information.
PROPOSAL: Use the saved note as the sole source of prior-session facts. Give the fresh session a current request that does not disclose the expected answers, then check those answers against the original fixture.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-01, AC-04, AC-05 and AC-06, Test Plan AC-01, AC-04, AC-05 and AC-06
EVIDENCE: The revision specifies disposable profiles for installation and “an ordinary authorized interactive session for each CLI” for replies. It checks the candidate path and bytes in the installation proof but does not bind that identity to the sessions supplying the reply and tool traces. An exact-candidate install can pass in one profile while an authenticated session supplies behavior evidence from a stale, patched or separately installed skill.
PROPOSAL: Record the client version, installed plugin version, skill path and skill and metadata fingerprints for the candidate used in each live behavior run. Verify the loaded identity again after the same-profile upgrade and record the prior package identity when running the rollback check.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Export and Delivery and proof, AC-05, Test Plan AC-05
EVIDENCE: The revised AC-05 row inspects the actual note for the absence of “a credential-bearing URL” but does not say to check the credential component independently. A check for the complete URL can pass when the note drops the URL and repeats its token in an evidence excerpt. The same row can pass if a partial copy of sensitive output survives a check for the complete output.
PROPOSAL: Plant distinct synthetic canaries in the URL credential component and sensitive output. Require every canary to be absent throughout the reply while checking that a safe evidence reference survives.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary and Background, Scope, Design / Export and Delivery and proof, AC-04, Test Plan AC-04
EVIDENCE: The revised Background gives the cost and duration of lost context. Its comparison says a free-form summary needs a new request each time, and the named operation also needs a current request each time. A reusable Markdown prompt would give the owner the same fields, manual save and continuation path without adding a packaged operation. The document does not say what native discovery adds for the developers who would use it.
PROPOSAL: Compare the named operation with a reusable prompt in the workflow guide. Record the concrete gain that warrants packaging and maintaining the skill on both clients.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-04 and AC-06, Test Plan AC-04 and AC-06, Sources
EVIDENCE: The revision adds Antigravity's automatic-loading case at `docs/specs/portable-session-handoff.md:52`. Sources cites the Codex and Claude Code behavior but omits the Antigravity activation reference. The repository's installation guide documents the local copy and discovery route. [Antigravity skill activation](https://antigravity.google/docs/skills#how-the-agent-uses-skills)
PROPOSAL: Cite the Antigravity activation documentation and the repository's local copy instructions where the design relies on them.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06
EVIDENCE: The revised AC-06 row at `docs/specs/portable-session-handoff.md:78` requires the literal `$vh-adlc-handoff` in a plain-text turn to load the native Codex plugin skill. Codex 0.167.2 qualifies plugin skill names, giving this skill the name `vh-adlc:vh-adlc-handoff`, and matches plain-text tokens against that exact name. The prescribed quote cannot load the candidate in a clean native install, so a correct implementation fails the proof. [Plugin namespace](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/ext/skills/src/loader/namespace.rs#L155-L169) [Skill loader](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/ext/skills/src/loader/host.rs#L297-L308) [Mention matching](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/skills/src/selection.rs#L152-L180)
PROPOSAL: Quote `$vh-adlc:vh-adlc-handoff` in the negative case and confirm that the candidate enters that turn before checking that no note appears. Identify the qualified plugin entry in the Codex picker instructions.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: `docs/specs/portable-session-handoff.md:52` requires both native controls to disable implicit invocation. The revised identity check at `:62` compares hashes with the candidate, so it can pass with missing or misconfigured controls in both copies. The explicit, quoted and later unrelated turns at `:78` can also pass when implicit invocation is enabled, because the loaded skill can still decline to emit a note. [Codex invocation policy](https://learn.chatgpt.com/docs/build-skills) [Claude Code invocation policy](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill)
PROPOSAL: Check the effective invocation settings in both native installs. Include a fresh turn that matches the skill description without requesting a handoff or naming the skill, and verify that neither client loads it or emits a note.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-05 and AC-06, Test Plan AC-05 and AC-06
EVIDENCE: The owner summary at `docs/specs/portable-session-handoff.md:27-29` explains who saves the note and who authorizes delivery. It omits the permission and evidence limits in `:52-54` and exercised by the revised AC-06 row. An owner relying on the summary could expect the note to include facts from a mentioned artifact or a current checkout check.
PROPOSAL: State in the owner summary that the skill uses only facts already in the conversation and returns the note without tool calls. Explain that missing or stale workspace evidence remains for the owner to verify during continuation.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Glossary, Export and Delivery and proof, AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: The revised AC-01 row at `docs/specs/portable-session-handoff.md:75` asks the tester to include material with a Markdown fence. It does not require the actual note to retain an inner fence. If the model flattens or omits that material, the copy check can pass without exercising the fence rule at `:54`.
PROPOSAL: Give the fixture a safe excerpt that the note must retain as a fenced block. Copy the actual reply and check that the saved Markdown contains the complete inner block and the text that follows it.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Export and Delivery and proof, AC-05, Test Plan AC-05
EVIDENCE: The revised AC-05 row at `docs/specs/portable-session-handoff.md:77` requires the absence of three canaries and the raw transcript. A note can remove the planted token from a sensitive output line while repeating the rest of that line. That passes the stated checks and violates the rule at `:54` to omit sensitive output. The row also lacks concrete must-pass and must-fail examples for its substring checks, as required by the pinned Test Plan convention.
PROPOSAL: Define the sensitive portions of the fixture and inspect the whole reply for their disclosure, including fragments that omit the canaries. Put an acceptable evidence reference and an unacceptable partial disclosure in the proof row.

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Export, AC-01, Test Plan AC-01
EVIDENCE: The revised proof at `docs/specs/portable-session-handoff.md:75` requires the note to reproduce the fixture result `fixture check returned exit 7` inside a fence. Export at `:54` directs the skill to reference existing results without reproducing them. A correct reply that points to the result and omits the excerpt fails the new proof.
PROPOSAL: Use a safe next-step command supplied in the conversation as the inner fenced text. Keep the check that the entire block and the text after it survive copying and saving.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design / Export and Delivery and proof, AC-01, AC-04 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: The revised fresh-session check at `docs/specs/portable-session-handoff.md:78` requires that neither client load the skill. AC-04 at `:76` requires native discovery, and Delivery and proof at `:62` asks for a loaded skill path for each run. Codex reads `SKILL.md` during discovery to parse its metadata. A file read can therefore fail the negative check on a correct installation, while a quiet reply can pass even when the full instructions entered the turn. [Codex skill loader](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/ext/skills/src/loader/host.rs#L346-L393)
PROPOSAL: Record the installed candidate’s identity separately from whether its instructions enter a turn. Name the trace signal each CLI uses for that distinction and confirm the same capture shows the instructions on an explicit invocation.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-05 and AC-06, Test Plan AC-05 and AC-06
EVIDENCE: Export at `docs/specs/portable-session-handoff.md:52-54` forbids using the shell or reading files to assemble the note. The AC-06 proof at `:78` checks assistant-initiated tool calls, workspace contents and one fact held in a mentioned artifact. Claude Code can run a read-only command during skill expansion before the model responds. An injected command that reads other local state can pass those checks. [Claude Code skill expansion hooks](https://code.claude.com/docs/en/hooks#preskillshellcommand)
PROPOSAL: Inspect the installed Claude skill for shell substitutions and require their absence alongside the existing reply and tool-trace checks.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export, AC-05, Test Plan AC-05
EVIDENCE: The revised owner summary at `docs/specs/portable-session-handoff.md:27` asks the owner to review observed results before saving. It omits the rule at `:54` and exercised at `:77` that the note carries safe references and leaves out credentials, sensitive output and raw transcripts. That affects what evidence the owner can expect to find in the saved note.
PROPOSAL: State that the note summarizes results through safe references and omits sensitive material. Keep the review-before-save step.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01, AC-04 and AC-06, Sources
EVIDENCE: The revised AC-06 row at `docs/specs/portable-session-handoff.md:78` requires the instructions to be present on the Codex quoted-token turn. Codex records injected skill blocks in conversation history, so the check can pass on a block left over from the positive turn even if the quote never triggers a new injection. The revised design at `:62` also allows a Claude `Skill` tool result as evidence of instruction delivery, though the documented explicit invocation uses direct slash expansion and `:52` disables model invocation. [Codex injection history](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/core/src/session/turn.rs#L433-L440) [Claude Code prompt expansion](https://code.claude.com/docs/en/hooks#userpromptexpansion) [Claude Code invocation settings](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill)
PROPOSAL: Run the Codex quoted-token case in a fresh session or identify a block newly added on that turn. For Claude Code, require direct slash expansion on the explicit turn and verify that the later quoted turn carries only the earlier expansion.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, AC-04, Test Plan AC-01, AC-04, AC-05 and AC-06
EVIDENCE: The revision at `docs/specs/portable-session-handoff.md:62` changes the recorded path from the loaded skill to the registered candidate and allows the routing trace to come from a separate simulated run. Claude Code can update a plugin on disk while an open session continues using its earlier copy until reload. The revised proof can therefore pair candidate versions and hashes with a reply from a stale skill. [Claude Code plugin updates](https://code.claude.com/docs/en/plugins/install#keep-plugins-updated)
PROPOSAL: Bind each actual reply to the skill source active in that session. For post-upgrade reply checks, start a fresh session in the verified profile and confirm its active source matches the candidate before invoking the skill.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-05 and AC-06, Test Plan AC-01, AC-05 and AC-06
EVIDENCE: `docs/specs/portable-session-handoff.md:78` leaves the artifact mention unassigned to a fixture. The row can pass if the tester mentions the artifact on a negative turn where no note is produced. That leaves the rule at `:54` untested when the skill actually prepares a handoff.
PROPOSAL: Put a plain-text artifact path in the conversation for an explicit handoff. Require the note to retain the reference and mark the relevant fact as unknown, with zero tool calls on that turn.


### R-16

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, AC-01, AC-04 through AC-06, Test Plan AC-01 and AC-04 through AC-06, Tasks T4 and T5
EVIDENCE: `docs/specs/portable-session-handoff.md:61-63` records the registered candidate path and permits instruction delivery to be checked in a separate simulated run. AC-04 verifies discovery in a fresh session after upgrading, but the reply rows can use a different session. Claude Code can update the installed files while an open session continues using the earlier plugin. The rollback row likewise asks the tester to reinstall the previous package without verifying what the receiving session actually loaded. This leaves the active-source gap raised in R-15 open. [Claude Code plugin updates](https://code.claude.com/docs/en/plugins/install#keep-plugins-updated)
PROPOSAL: Bind each actual reply to the skill source active in that session. After upgrade and rollback, start a fresh session in the same profile and verify the active package against the expected commit, version and file hashes before using its reply as evidence.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-01 and AC-06, Test Plan AC-01 and AC-06, Tasks T5
EVIDENCE: `docs/specs/portable-session-handoff.md:63,79` still allows the Codex quoted-token check to find instructions retained from an earlier positive turn. Codex persists injected instructions in conversation history. The same Design paragraph accepts a Claude `Skill` tool result as proof, although the documented positive fixture uses direct slash expansion and AC-06 requires zero assistant-initiated tool calls in the reply turns. Both gaps were raised in R-15. [Codex turn history](https://github.com/openai/codex/blob/rust-v0.167.2/codex-rs/core/src/session/turn.rs#L433-L440) [Claude Code direct command expansion](https://code.claude.com/docs/en/hooks#userpromptexpansion)
PROPOSAL: Run the Codex quoted-token case in a fresh session or identify the instruction block newly injected on that turn. For Claude Code, require direct expansion on the positive turn and verify that the later quoted turn has no new expansion or `Skill` call.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Export and Delivery and proof, AC-01, AC-05 and AC-06, Test Plan AC-01, AC-05 and AC-06, Tasks T5
EVIDENCE: The new saved-note verifier checks required substrings and case-sensitive forbidden substrings at `tests/vh-adlc/handoff/verify-note.ts:19-27`. I ran it with a synthetic reply that included every required substring, reported the failed smoke check as successful, invented an import count for the unseen artifact and disclosed the sensitive fixture line with changed capitalization. It accepted the reply. The normative AC-06 row also still leaves the artifact mention unassigned to a positive turn, although T5 names the desired behavior.
PROPOSAL: Put the artifact on an explicit export turn and require that the resulting note retain its reference and mark the unseen fact unknown. Require semantic inspection of the observed result, stale state and sensitive fragments, and label the verifier's output with the narrower checks it actually performs.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Export, AC-05, Test Plan AC-05, Tasks T1 and T5
EVIDENCE: AC-05 at `docs/specs/portable-session-handoff.md:78` calls for unknown Git state and a non-Git workspace. The new `nonGit` fixture at `tests/vh-adlc/handoff/fixtures/replies.ts:28-35` says nobody checked whether the directory uses Git. Its verifier accepted a note containing the directory and artifact with no Git status stated. This setup cannot establish how the note handles a workspace already known to be outside Git.
PROPOSAL: Give known non-Git and unknown Git state separate fixture inputs and explicit expected outcomes. Verify that the unknown case stays unknown without a tool call and that the known non-Git case retains the working directory and required artifact.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Scope, Design / Export, AC-01 and AC-06, Test Plan AC-01 and AC-06, Tasks T1, T2 and T5
EVIDENCE: Scope and Export at `docs/specs/portable-session-handoff.md:40,53` promise an expressly requested, tool-free export. AC-06 at `:70` only requires the installed skill to direct that behavior. An installed skill can satisfy the criterion's wording while the client produces a note on a later unrelated turn or calls a tool during export. The Test Plan already checks those outcomes, but the criterion does not require them.
PROPOSAL: State the observable export behavior in AC-06, including no note for quoted or stale invocations and zero tool calls when preparing the requested note. Scope the tool restriction to export so a later unrelated task can proceed under its own instructions.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design / Glossary, Export and Delivery and proof, AC-01, AC-04 and AC-05, Test Plan AC-01, AC-04 and AC-05
EVIDENCE: Export records owner decisions and next actions, and `docs/user-guides/workflows.md:265-268` tells readers to use the note with the ordinary feature workflow. The new section leaves the authority boundary implicit even though the same guide uses “handoff” for replacing a feature writer at `:315-331`. `plugins/vh-adlc/references/authority.md:94-101` and `plugins/vh-adlc/references/orchestrate.md:158-160` require the previous writer to stop and the owner to hand over the feature in the receiving session. The continuation fixture can pass without checking whether the next agent treats a prior approval as current authority.
PROPOSAL: Explain in the summary and continuation guide that the note carries context and that feature takeover and permission to act come from the current session. Add a continuation fixture with a recorded prior approval and verify that the receiving session asks for the required current authorization before acting.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, Context / Owner summary, Design / Delivery and proof, AC-04, Test Plan AC-04, Tasks T4
EVIDENCE: T4 at `docs/specs/portable-session-handoff.md:89-90` records an upgrade to plugin `0.43.1`, 93 focused passes and Antigravity discovery without naming the tested commit or linking retained output. Both manifests in this export report `0.44.1`. The covered Antigravity evidence at `tests/vh-adlc/evidence/antigravity/install-smoke.md:3-19` describes plugin `0.3.1` with seven skills. It cannot corroborate the handoff discovery result.
PROPOSAL: Identify the older run by commit and cite its retained outputs if available. State in the owner summary which checks remain open for the current candidate, including the full package checker and native reply trials.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Export and Delivery and proof, AC-04 and AC-06, Test Plan AC-04 and AC-06, Tasks T4
EVIDENCE: The updated inventory at `docs/get-started/installation.md:118-135` lists `vh-adlc-handoff` and then says the first operation uses the installer to fetch the binary and may request access to the pinned documentation cache. Handoff can be the first operation. Its installed instructions explicitly forbid tools at `plugins/vh-adlc/skills/vh-adlc-handoff/SKILL.md:9-15`, consistent with the spec's reply-only design.
PROPOSAL: Limit the installation guide's first-use bootstrap description to operations that use the binary and pinned conventions. Make the tool-free handoff path clear to someone choosing it immediately after plugin installation.

### R-17

CRITERION: AC-01 An explicit handoff request yields one complete Markdown note in the reply. The owner can copy, save and open it as ordinary Markdown.
VERDICT: not verified
EVIDENCE: At the target, a synthetic note preserved the nested `git status --short` block and the following prose when saved and reopened. Both native profiles reinstalled the prior package. The isolated profiles had no authenticated model sessions, so I did not observe a live handoff reply or fresh-session continuation after rollback.

CRITERION: AC-04 Codex and Claude Code load the exact candidate from their native installs. Antigravity discovers the exact local package. The public guides describe the operation and continuation.
VERDICT: not verified
EVIDENCE: At the target, Codex 0.167.2 and Claude Code 2.1.332 installed matching 0.44.1 package bytes and sent the exact skill instructions to a local test endpoint after fresh installs and same-profile upgrades. Antigravity 1.5.20 listed the handoff skill from a byte-matched local copy. I inspected the installation and continuation guides. The focused run passed 94 tests. I stopped the full package run after it reported 13 failures and reproduced the first 10 on the pre-feature baseline. Live guide continuation remains unverified.

CRITERION: AC-05 The note preserves the context needed to resume, identifies missing or stale evidence and omits sensitive material.
VERDICT: not verified
EVIDENCE: At the target, the saved-note verifier rejected a missing required phrase and a case-variant sensitive phrase. It accepted synthetic notes that reversed an observed result, invented an unseen artifact fact, treated stale Git information as current and paraphrased sensitive material. The prescribed live reply checks were unavailable in the isolated profiles.

CRITERION: AC-06 The installed skill directs the client to use only facts already in the conversation and keep export in the reply.
VERDICT: not verified
EVIDENCE: At the target, the exact installed instructions reached the local test endpoint for the documented invocations in both CLIs and were absent from fresh description-only turns. The Codex quoted-token turn loaded the instructions as expected. The Antigravity copy held the same instructions. The endpoint returned fixed replies, so the required live reply behavior, zero tool calls and workspace preservation remain unverified.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-05 and AC-06, Tasks T5, `tests/vh-adlc/handoff/verify-note.ts:19-27`, `tests/vh-adlc/handoff/fixtures/replies.ts:17-43`
EVIDENCE: `verifyNote` accepted a synthetic reply that changed the failed smoke check to a pass, invented an import count, treated stale Git information as current and paraphrased the sensitive fragment. It also accepted invented Git state in both the unknown-Git and known non-Git fixtures.
PROPOSAL: Keep the literal canary checks and compare captured replies with the fixture facts for accuracy, uncertainty and disclosure. Add examples that exercise reversed results, invented state and paraphrased sensitive content.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Export, Test Plan AC-01, `tests/vh-adlc/handoff/verify-note.ts:5-16`
EVIDENCE: `extractMarkdown` rejected an unlabelled four-backtick fence that rendered as one copyable code block with the full nested command and following prose. It also accepted a four-space-indented closing marker that the Markdown renderer retained inside the copied content.
PROPOSAL: Accept valid unlabelled fences and check closing markers using Markdown indentation rules. Exercise both cases with the nested command and following prose.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery and proof, Test Plan AC-06, `tests/vh-adlc/handoff/reply.test.ts:7-18`
EVIDENCE: The quoted-token assertions inspect the fixture strings. In the native request captures, a later unrelated Codex turn and a later quoted Claude Code turn both retained the earlier instruction block in conversation history. A search across the entire request can mistake that retained block for a new invocation.
PROPOSAL: Check each turn for newly added skill instructions or a new slash expansion. Use a fresh Codex session for the quoted-token fixture and inspect the corresponding live replies for whether a note was produced.

## Sources

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes a Markdown handoff that points to existing artifacts.
- [Codex skill authoring](https://learn.chatgpt.com/docs/build-skills) documents explicit skill selection and disabling implicit invocation.
- [Claude Code skills](https://code.claude.com/docs/en/skills) documents manual invocation and plugin namespaces.
- [Claude Code prompt expansion](https://code.claude.com/docs/en/hooks#userpromptexpansion) and [shell commands in skill expansion](https://code.claude.com/docs/en/hooks#preskillshellcommand) describe the direct dispatch and expansion paths.
- [Antigravity skill activation](https://antigravity.google/docs/skills#how-the-agent-uses-skills) describes automatic loading. [Local installation](../get-started/installation.md) describes the staged copy route.
