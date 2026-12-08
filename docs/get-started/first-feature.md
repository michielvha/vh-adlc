[Documentation](../README.md) / Your first feature

# Your first feature

Start in a local Git repository with [vh-adlc installed](installation.md).
Pick a change with a clear result, such as adding a `--json` option to a CLI.
Invocation syntax varies by client; the names below are operation names you can
choose from your client's suggestions.

Directly named spec and task operations can push feature documents to the default
branch. Include `Keep all work local until I ask you to ship` in your request if
you want to prepare the feature locally. See
[authority and publication](../user-guides/workflows.md#authority-and-publication).

## 1. Write the spec

Invoke `vh-adlc-spec` and describe the result you want:

```text
Add a --json option to the status command. Keep the existing text output as the default.
```

The agent checks for an existing feature document before creating one. That
document holds the requirements, acceptance criteria, test plan, and later tasks.
The agent asks you to resolve choices that affect the feature's scope.

When your resolved shared template includes an Owner summary, it appears first inside Context.
The saved summary gives you the outcome, scope, approach, meaningful trade-offs and proof status.
For the example above, a short draft could say:

> Add `status --json` for scripts while keeping text as the default. The change covers output formatting;
> it does not change how status is calculated or add a background service.
>
> JSON needs stable fields for callers. Tests will cover valid JSON, unchanged text output and failures.
> Those checks and independent review are still planned. Acceptance permits implementation; publication
> and merge retain their existing authority requirements.

That is an illustration, not evidence that the example feature exists. The author refreshes the summary
when scope, proof or decisions change. The detailed sections remain authoritative, and old specs stay
valid without a bulk rewrite.

Run `vh-adlc-spec review <path>` for an independent spec review. Under the conventions plugin 0.46.0 pins, a
spec gets one advisory review: the reviewer rates findings should-fix or nit and never blocking, leaves your
stated limits and Deferred entries alone unless one hides a serious defect, and the agent answers the review
in one revision and lists what it did with each finding. You then accept that revision without another review.
A repository that pins an older convention keeps the loop the rest of this paragraph describes. The reviewer rates each finding
blocking, should-fix or nit by its consequence for the product your `AGENTS.md` describes in its
`## Product profile` section; security, data-loss and tenant-isolation defects are always blocking. After
the first pass, a review covers what changed since the previous one and reports only blocking findings
elsewhere. The agent applies a pass's findings as one revision: it asks you only about choices you could
plausibly make differently, settles the rest in Design, then makes the fixes and your answers in one
commit. It may answer a finding with a stated limit, a `Not handled:` line in Scope, and records every
deferred item in the spec's `## Deferred` section. It removes an extra it added on its own, which nothing
you decided needs, without asking. A nit never causes a revision on its own; it is fixed alongside other
fixes or listed for you. If two passes in a row are blocking
and the blocking count does not fall, the agent stops and asks whether the feature is still worth its
machinery. Before asking you to accept, the agent summarizes the proposed behavior,
scope, significant permissions and side effects, migration, and validation status
in the conversation. It identifies deferred tests and explains what your acceptance
authorizes, so you can decide without reading the full document. Revised specs get
a fresh summary of what changed. The full document remains available for details.

Accept the reviewed scope when you are satisfied. The binary checks whether the
document can move to `planned`.

## 2. Plan the work

Invoke `vh-adlc-tasks` for the accepted document. The agent adds ordered tasks
small enough to commit individually, with checks tied to the acceptance criteria.
The plan stays in the feature document.

## 3. Implement

Invoke `vh-adlc-implement`. The agent claims the feature on its branch and works
through the tasks, starting with tests. It runs the repository's required checks
and records evidence in the document.

Existing local instructions still apply. If another session owns the feature,
confirm that it has stopped and hand it over before a new session writes to it.

## 4. Review

Invoke `vh-adlc-review` to review the committed implementation independently.
The review targets an exact commit. Fix blocking findings and obtain a current
review before completion; a changed implementation can make an older review stale. Under the conventions
plugin 0.46.0 pins, the review returns one verdict per criterion from checks it ran, and its other findings
are advice that never block. Only a criterion that is not met leads to one re-check review, and a third
review needs your yes.

The binary checks the document, evidence, and review state before allowing
`complete`. If the host cannot dispatch an independent reviewer, the review stays
pending. See [review requirements](../user-guides/workflows.md#reviews).

## 5. Ship when ready

Explicitly ask to ship, or invoke `vh-adlc-ship`. It checks the completed feature,
pushes the branch, opens or updates the PR, and updates the linked issue when
authorized. Merging requires a separate request.

For a generic request such as `Use vh-adlc to add this option`, publication needs
a separate request. Directly named operations retain their documented authority.

## Coming back later

Invoke `vh-adlc-resume` with the feature document or goal. The agent reconstructs
the state from the document and Git history, checks what is current, and continues
the next authorized step.

For small fixes and documentation edits, see [workflows](../user-guides/workflows.md).
