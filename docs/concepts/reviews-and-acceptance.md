---
title: "Reviews and acceptance"
description: "Who reviews a feature, what a spec review and an implementation review return, and what your acceptance authorizes."
nav_order: 4
---

# Reviews and acceptance

Every feature gets two kinds of independent review: one of the spec before you accept it, and one of
the implementation before it can be `complete`. Between them sits your acceptance, the one step no
agent can take for you.

## Who reviews

The reviewer is the packaged `vh-adlc-reviewer` agent, or an external command such as the Codex CLI if
your repository routes the reviewer role there (see [agents and roles](../reference/agents-and-roles.md)).
Either way:

- It runs in a separate context and trusts no tick, claim or evidence line in the document.
- It reviews one exact commit, read only. It never edits, commits or pushes.
- It reads the conventions at the revision the dispatch names, from the binary's cache.
- It starts its reply with `MODEL: <id>`, the model it runs on, or `MODEL: unknown`.
- The agent stores the returned records byte for byte under `### R-<n>` and runs
  `vh-adlc review check` to confirm nothing changed.

If no independent reviewer can be dispatched, the review stays pending. The agent writes a handoff you
can run elsewhere and reports a line starting with `review pending`. A self-review is never recorded as
independent.

## From draft to accepted

```mermaid
sequenceDiagram
  autonumber
  participant O as You
  participant A as Agent
  participant R as Reviewer
  participant B as vh-adlc binary
  A->>A: Write the spec, commit it as X
  A->>R: Review X (one advisory pass)
  R-->>A: Findings: should-fix or nit, or NO FINDINGS
  A->>A: Store records verbatim, review check
  A->>O: Open questions the findings raise
  O-->>A: Answers
  A->>A: One revision: applied findings and answers, commit Y
  A->>O: Summary, each finding's disposition, accept item for Y
  O-->>A: accept <feature> at Y
  A->>A: Append acceptance row naming R-1 at Y
  A->>B: gate planned
  B-->>A: pass
  A->>A: Status planned, commit with gate line
```

### The spec review

A spec gets one advisory review before you accept it. The reviewer reads the whole document once,
checks its claims against the code and the cited sources, and asks whether the feature, built exactly as
written, solves the stated problem.

What it raises is limited:

- It asks about concurrency, retries, partial failure and upgrades only where the path reaches
  authorization, a credential or secret, the tenant boundary, data loss or the feature's goal. Any other path
  is at most a nit that suggests a stated limit.
- For each criterion and its proof it asks whether a correct implementation could fail it, and whether a
  wrong one could pass it.
- It raises nothing about document format. The agent checks that before the review with `vh-adlc lint`, and
  sweeps the document for every place that states a rule it changed.

If a document is reviewed again, the reviewer checks that the earlier fixes hold and that what changed
introduced no false statement or contradiction. On unchanged text it raises only a security, credential,
data-loss or tenant-isolation defect.

It returns complete finding records, or exactly `NO FINDINGS`:

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria
EVIDENCE: AC-02 says the text output is unchanged, but Design adds a trailing newline (cmd/status/text.go:41).
PROPOSAL: Drop the newline from Design or state it in AC-02.
```

Findings are advice. The reviewer rates each one `should-fix` or `nit`, never `blocking`. It rates by
consequence for your product, as described in the `## Product profile` section of your root `AGENTS.md`:
what the product is, who uses it, its stage and what is at stake. Without a profile it judges as for
production software whose users' data matters.

Three kinds of defect are serious on every product, whatever the profile says: a security defect, a
data-loss defect and a tenant-isolation defect. The reviewer rates these, and a criterion or proof that a
correct implementation cannot meet, `should-fix` and lists them first.

### What the author does with the findings

The agent answers the review in one revision and tells you what it did with each finding:

| Disposition | Meaning |
| --- | --- |
| applied | The revision changes the document as proposed. |
| stated limit | A `Not handled: <case>, <why> (R-1 F-03).` line in Scope. |
| deferred | A `D-<nn>` line in the Deferred section. |
| declined | Not applied, with a one-line reason. |
| open question | A choice you could plausibly make differently; you answer it before acceptance. |

It does not request a second review on its own. You may ask for one more at the revised commit; that is
your call.

### Under an older convention

A repository whose conventions pin predates the advisory review keeps the older loop. The reviewer rates
each finding blocking, should-fix or nit by its consequence for your product, and a blocking pass is
cleared only by a new independent pass. If that pin already names the product profile as the context for
severity, the limits above apply and only the defects listed first above are blocking. The agent applies each pass's findings as one revision, after
asking you about any question that remains. A nit never causes a revision on its own: when a pass's
blocking or should-fix findings change the document, the same commit fixes that pass's nits. An extra the
agent added on its own, which no criterion, decision of yours or public contract needs, is removed
without asking you and noted in the Review Log. The [spec operation](../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md#review-under-an-older-convention)
has the full steps.

### Acceptance

Before asking, the agent summarizes the feature in the conversation: the problem and outcome, what is
included and excluded, defaults, permissions and side effects, the validation plan and what remains
open. The request ends with one item naming the exact commit and the replies you can give, for example
`accept status-json at 4567def` or `hold status-json at 4567def: <reason>`.

Your acceptance authorizes building that scope on a feature branch. It does not authorize pushing the
branch, opening a pull request or merging; those need their own requests.

A later change to Scope, Design, criteria, Test Plan or `covers` moves the document back to `draft`. It
gets one more advisory review of the fixes and the change, and you accept again.

### Harm before machinery

Every spec and investigation states the harm a change prevents (who is affected, how often, how badly,
whether it heals on its own) and the simplest alternative without new machinery, such as a process rule,
a manual step or documentation. Machinery is any new code, workflow, credential, gate or signal between
systems. The design must beat that alternative, and the reviewer flags a missing harm statement or
machinery out of proportion to the harm.

The same check covers machinery that would give an agent harness a capability, such as scheduling or
messaging between sessions: use a native feature of the harnesses your repository supports where one
exists. A design that builds a fallback names the supported harnesses that lack the feature and says how
the fallback is retired, and the reviewer flags a duplicate of a native feature that does not.

## The implementation review

After the tasks are done, `vh-adlc-review` sends the committed feature branch to the reviewer. It returns
one record per criterion, with the criterion's exact accepted text:

```text
CRITERION: AC-01 `status --json` prints valid JSON with the fields name, state and updated.
VERDICT: met
EVIDENCE: go test ./cmd/status -run TestJSON, 4f2a9c1, PASS, Linux only
```

| Verdict | Meaning |
| --- | --- |
| `met` | Evidence the reviewer ran in this review establishes the criterion. |
| `not met` | Evidence it ran contradicts the criterion. |
| `untested` | No adequate check covers it, including a test that would still pass if the criterion broke. |
| `not verified` | An adequate check exists but the reviewer could not run it here. |

When a criterion is about what an agent does in a session, the implementer proves it with a committed
script that reruns the session and keeps its transcript, so the reviewer can run it too. A subagent's
own report is not evidence.

The reviewer also adds at most five advice findings for problems outside the criteria. They become
follow-up candidates and never start another review.

A criterion that is not `met` is unticked and goes back to tasks. After the fix, one re-check review
looks at those criteria and the diff since the fix. A third implementation review needs your yes;
without it, the agent asks you to residualise the remaining criteria or let the work wait.

```mermaid
flowchart LR
  r1[Implementation review] -->|every criterion met| done[gate complete]
  r1 -->|a criterion not met| fix[Tasks and fix]
  fix --> r2[One re-check review]
  r2 -->|met| done
  r2 -->|still not met| ask{Your yes<br/>for a third review?}
  ask -->|yes| r3[Third review]
  ask -->|no| res[Residualise or wait]
```

## Freshness

A review only counts while it is current. `vh-adlc fresh <doc>` reports whether each review is stale. A
review goes stale when the normative baseline changes after it, when a covered file changes on the
feature's side after an implementation review, when it targeted uncommitted work (a `+dirty` commit) or when its commit is no
longer reachable. Default-branch work is brought into a feature branch by merge, never by rebase, so
every reviewed commit stays reachable.

### Changes merged from the default branch

After you merge the default branch into a feature branch, `fresh` compares the branch with the merge Git
itself would produce from the reviewed commit. A covered file that equals that clean merge is an inherited
change: it came from the default branch, and it leaves the implementation review current. `fresh` lists these
files under `inherited`. This includes a file both sides changed, when Git merges it without a conflict, so
run your checks on the merged commit before you ship.

The implementation review still goes stale for a covered file when:

- a commit on the feature branch changes it, before or after the merge;
- the merge commit itself edits it, or drops the default branch's change to it;
- merging the default branch into the reviewed commit conflicts in it, however you resolve the conflict;
- its change comes from another branch that is not on the default branch;
- the default branch deleted or moved it, and any other file differs from the clean merge, even one `covers` does
  not name. The feature document itself does not count.

When that merge has a conflict in any file, a covered file that the default branch deleted or moved also counts,
because Git does not always say which old file a conflict belongs to. These two rules can ask for a review that
turns out unnecessary; they never skip one.

The comparison looks at the final content. If you edit a file after the review and then resolve a conflict by
taking the default branch's version, nothing of your edit is left, so the file is inherited.

`covers` works by path. If the default branch moves a covered file and puts a different file at its old path,
`fresh` sees only the new file there and misses your later edits to the moved one. Add the new path to `covers`
when that happens.

Every change to a covered file counts when the reviewed commit is already on the default branch, when the two
branches have more than one merge base, when the clone is shallow, when Git is older than 2.38, or when Git
cannot compute the merge. In a partial clone, that includes a merge that needs a file version the clone does not
have, because the comparison never fetches.

### Version bumps

A release's version bump does not make a review stale when the repository declares the file in
`.vh-adlc/fresh.yaml` and nothing else in it changed: the version string changed, and the file is
otherwise byte for byte the same apart from the values of the keys the declaration lists. Both the
reviewed commit's declaration and the current one must list the file. `fresh` names each file it left
out under `version_only`. See
[configuring a repository](../user-guides/configuring-a-repository.md#leave-release-version-bumps-out-of-freshness).

## Model and isolation

- Without a named model, the host's default reviewer runs and the Review Log records the model it
  reports, or `unknown`.
- With a named model, the reported model must match. A different or unknown model leaves the review
  pending.
- Isolation is `procedural` unless the host is verified to enforce the reviewer's read-only tools. A
  command route adds a process boundary on Linux and macOS, described in
  [configuring a repository](../user-guides/configuring-a-repository.md#route-a-reviewer-to-another-cli).

Repositories pinned to an older conventions revision keep an earlier review loop with blocking findings
and repeated passes. The [review protocol](../../plugins/vh-adlc/references/review-protocol.md) covers
both.
