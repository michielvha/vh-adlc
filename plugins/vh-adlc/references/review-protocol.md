# Review protocol

## Routes

Before dispatching, read the reviewer role's route:
`bun scripts/loop/cli.ts route --repo <dir> --operation "spec review"` for a spec review, or
`--operation review` for an implementation review. A maintenance review follows step 5 of bounded maintenance in
`references/lifecycle.md` instead, and only the meaning of each `status` below applies to it. Its JSON names the role, the route and any model. The default
branch decides them, not X or the working tree ([loop-settings.md](loop-settings.md#roles)). Pass `--default-branch <branch>`,
to `route` and to `review` alike, when a `reason` asks for it.

- `status: pending` instead of a route starts no reviewer, on the host either. Store nothing and report `review pending`
  with the `reason`.
- `status: error`, from `route` or `review`, means that the settings are invalid or the command could not do its work. Start no
  other reviewer as a fallback, store nothing, and report `review pending` with the error in its `reason`.
- A `host` route uses the procedure below. A model the route names counts as a requested model.
- A `command` route runs `bun scripts/loop/cli.ts review --repo <dir> --document <doc> --commit <X>
  --kind <spec|implementation> --docs-revision <source> --binary <path> --plugin-pin <pin>
  --default-branch <default branch>`. It runs the
  configured CLI with the canonical reviewer instructions and the dispatch identity, as
  `references/loop-settings.md` describes. `<source>` is written as
  `references/loop.md` (Resolve knowledge) says, and a source other than the checkout's leaves the review
  pending. First it caches, at that source, every
  convention page the reviewer will read: the revision's own `AGENTS.md`, `conventions/feature-documents.md`
  and each page that
  `AGENTS.md` at X or at the revision routes to. The revision's `AGENTS.md` routes through its relative
  Markdown links too, root pages such as `README.md` included, and a root page it links adds the pages
  that page links, one level deep; a broken link there leaves every review at that revision pending.
  A page that cannot be cached and read leaves the review pending
  before the CLI starts, because a command-route reviewer often cannot fetch one itself. Then: a spec review reads a read-only export of X and is launched
  from it. The export holds every path of X's tree and nothing else, each file with its committed bytes whatever
  Git attributes say, and a submodule as an empty directory; a difference leaves the review
  pending and names the path. An implementation review runs in a private clone of X. Afterwards the clone, and the owning
  worktree's files, index, HEAD and branch, must be unchanged outside `review_scratch`, and so must the repository's local Git
  configuration and hooks ([what it covers](loop-settings.md#what-the-check-after-a-review-covers)). The CLI runs
  inside the process boundary [loop-settings.md](loop-settings.md) describes: a PID namespace on Linux, a
  `sandbox-exec` write profile on macOS; without one the review stays pending. A route with `model_attestation: codex-session` takes the served model from
  Codex's own session log, so a `MODEL: unknown` self-report is accepted only when that attested model
  matches the request; a `ready` outcome then names that session as `thread_id`. On that route a reply is
  `pending`, whatever it says, `NO FINDINGS` included, unless the reviewer's commands returned text of the
  document: one that ended with exit 0 printed at least one line of it as committed, of 40 characters or more, or any
  line that is not blank when it has none that long. A diff or a part of the document counts. This does not prove that
  the whole was read, or from which file the text came. It is checked before a `PAGE NOT CACHED` claim. A document that
  is empty or missing at X leaves the review pending before the reviewer starts. Its JSON `status` is `ready` or `pending`. On `ready`, store its `records`
  under `### R-<n>` with a Review Log row naming its `model` and isolation `procedural`, then check them as
  [Records](#records) describes. On `pending`, store nothing and report a line that starts with
  `review pending`, followed by its `reason`, with the raw `reply` in the handoff. A reviewer that cannot
  read a page from the cache, after its own `knowledge` call for that revision where it can make one,
  replies `PAGE NOT CACHED: <page>` instead of records and never reads it from a local clone. The
  command route returns `pending` when a reply whose records don't open with `FINDING:`, `CRITERION:` or
  `NO FINDINGS` has that line in any case and spacing, allowing list or quote markers, emphasis,
  backticks, a colon, a dash or nothing after the words, code fences, a line of prose before it and
  trailing text after it. A record that quotes the line stays a
  record. The route tries to read the named page itself: when the page is readable in the cache, the
  `reason` says the claim is rejected, and the same review can be run again. It also returns `pending`
  for any other reply whose body is neither finding or criterion records
  nor the single line `NO FINDINGS`. A host dispatch also stores
  nothing and reports `review pending` with that page.

  `status: host` from `review` means that the default branch changed after you ran `route`. Run `route` once more and
  follow its answer. If `review` then answers `host` again although `route` named a command, the review is pending.

For a spec review, both routes take its scope from one computation:
`bun scripts/loop/cli.ts review-scope --repo <dir> --document <doc> --commit <X>` prints the previous spec
review, the document diff since it without the Review Log, and in `reason` any covered or pin file that
changed since. A document with no previous spec review, or whose Review Log cannot be read with certainty, gets a full pass. A host dispatch passes that JSON to the reviewer. The `review` command computes it itself and puts it in the
command route's prompt, because that route's export has no Git history.

## Independence

A review runs in a separate context. Prefer the registered `vh-adlc-reviewer` agent. If the host does not
register that agent but supports a generic independent subagent, dispatch one with
`agents/vh-adlc-reviewer.agent.md` as its instructions. Have it read that canonical file and follow its
body; frontmatter tool names do not grant or restrict a generic subagent's tools. Request read-only
access where the host supports it. Do not copy or translate the reviewer into a host-specific file.
If that canonical file cannot be read, leave the review pending rather than invent its instructions.

Both routes receive the repository directory, document path, exact commit, review kind, resolved docs
revision, verified binary path and plugin pin, and a spec review also receives its scope. Both also receive
the `feature_guide` value that `cli.ts context` printed, as `Feature guide setting: <value>`; the `review`
command looks it up itself. A dispatch never
tells the reviewer to skip a check, except the scope `review-scope` computes, which the reviewer applies
when the resolved convention defines scoped re-review, the advisory convention described under Records
included; nor does it tell the reviewer to judge from
stored results instead of running it. Neither route creates or switches a worktree. If the
host has neither independent route, or dispatch fails, write a self-contained
handoff the owner runs elsewhere and leave the review visibly pending: whenever no review is stored, the
report has a line that starts with the exact words `review pending`, followed by why. Self-review is never labelled
independent, whatever the model.

The target is an exact commit. A completion-eligible implementation review runs against committed state in
the feature's owning worktree with `feature_tree_clean` true. An uncommitted diagnostic review is recorded
with a `+dirty` commit and never counts as current. The reviewer uses the host's existing worktree; it does
not create one.

When the host has no independent route for a maintenance or audit review, leave `review pending` with a
self-contained handoff. It names the requested model, source/record repositories, exact targets, record
path/Definition, task base, scope, checks, engineering revision and the reviewer's instructions,
`maintenance-review.md` or `audit-review.md`. Do not self-review or launch another CLI automatically.
The one exception is a `command` route that the repository's settings name for that role. A
separate operator can return a real independent artifact; resume by checking its identity/targets and storing its raw records before any permitted publication.

## Models

Agent files name no model. Decide whether this dispatch has a requested model before comparing identities.
A missing or malformed `MODEL:` line leaves the review pending; never manufacture an `unknown` header.

### Default review on every host

When the owner names no reviewer model, do not pass a model override. Let the host inherit its configured
default on every host, including Codex, Claude Code and Copilot. There is no requested identity to compare.

The reviewer still returns a `MODEL:` header. Record the ID it reports, or record `unknown` when it
returns `MODEL: unknown`. In the latter case, report that model identity was not attested. Do not infer
the reviewer's ID from the main session's model picker or say that a model match was verified.

That explicit `unknown` header alone does not make an otherwise valid independent review pending.
Commit targeting, isolation, the returned records, `review check`, executed evidence and human
acceptance still apply.

If the host cannot dispatch without a concrete model override, leave the review pending and ask the
owner to choose from the models the host offers. Do not invent a default. An owner-named model always
uses the rules below, on every host.

### Requested model

A model the owner names is passed as given, without a fallback. If the host cannot pass it, rejects it,
or asks for usage credit the owner does not approve, leave the review pending and list what the host
offers. A host that cannot select models must not silently treat a named request as unnamed.

A host may silently run a different model. Compare the reviewer's `MODEL: <id>` with the model requested
for that dispatch. An alias matches any ID of its family (`sonnet` matches `claude-sonnet-5-5`), a full ID
must match exactly, and `MODEL: unknown` never matches a requested model.

- A match: record that line's model on the Review Log row.
- A named model that does not match: leave the review
  pending. Write no Review Log row and no `### R-<n>` subsection. Put the returned text, the reported
  identity and the available models in the handoff. An unknown identity never satisfies a named-model
  requirement.

## Documentation drift role review

Docs-drift's runtime worker and reviewer use the selected consumer entry's
bound client and full model identities and their original native captures.
Follow `references/docs-drift-review.md` for assessment, candidate and fresh
post-merge closure targets. A separate independent reviewer context inspects
the entire immutable target. Validate native identity, exact artifact digests,
source/payload freshness and returned records through the production collectors.
Unavailable or mismatched identity/capability leaves `review pending`.

This operation's preflight checklist and scoped authority record owner/reviewer
attestations.
Its ordinary cache/journal hashes establish retained-byte integrity and linkage.
Keep those limits visible. A docs-drift role review supplies its selected
operation evidence. The formal feature implementation review still uses the
exact committed feature target, canonical criterion records and lifecycle
gates described in this protocol. A source diagnostic retains its narrower
scope and cannot complete an untested migration criterion.

## Isolation

Record isolation as `structural`, `procedural` or `unknown` on every review row. A tool allow-list counts as
structural only on a host verified to enforce it, and a shell grant can still write, so `procedural` is the
honest default. If the owner requires structural isolation and the host cannot give it, the review stops.

## Records

The reviewer returns records in the formats the feature-document standard defines in its Review log
section, at the resolved revision, after its `MODEL:` line: complete finding records or the single
`NO FINDINGS` for a spec review, and one criterion record per current criterion for an implementation
review. Store what it returned after that line, byte for byte, under `### R-<n>` before acting on any of
it. Then check that they were stored unchanged with
`vh-adlc review check <doc> --review R-<n> --returned <file>`:

- After a `command` route, `<file>` is the outcome's `records_file`, which the command wrote from the reviewer's
  reply. Never write to it. Remove its directory when the check has passed.
- After a `host` route, or when the outcome has `records_file_error` instead, save the returned text to a scratch
  file outside the repository before you store it, and use that file.

The check finds a slip in storing, and nothing in it stops someone who replaces the file: the file is only
write-protected, and `review check` does not compare it with the outcome's `records_sha256`. A run that dies leaves
the `vh-adlc-review-records-*` directory in the temporary directory; `vh-adlc clean` removes it only where the
repository's `.vh-adlc/cleanup.yaml` declares that glob.

Review IDs continue from the highest one in
the document.

After a spec review, follow the [spec skill's review mode](../skills/vh-adlc-spec/SKILL.md#review-mode)
to decide whether to revise, ask the owner or stop. After an implementation review, untick every criterion it
did not return as `met` and add an evidence line naming the review and its verdict.

When the resolved `conventions/feature-documents.md` contains `A spec review is one advisory pass.`, a spec
review is advisory: the reviewer rates its findings `should-fix` or `nit`, a reply with a `SEVERITY: blocking`
spec record is a reviewer error that is stored nowhere, and each draft gets at most one spec review before the
owner accepts it, unless the owner asks for one more. The first review covers the whole document. A later one
checks the earlier fixes and the diff since the previous spec review, as the reviewer's own instructions say. An implementation review that re-checks criteria after a fix runs the `review` command with
`--recheck <AC-NN,...>` and `--since <commit>`, or passes those two values in a host dispatch.

Under a convention without that sentence, spec reviews keep the older loop. Only a new independent pass clears
a blocking pass.
