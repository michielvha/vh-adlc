---
title: Fresh adopter walkthrough
type: analysis
issue: null
---

# Analysis: what goes wrong for a new adopter of vh-adlc

Measured on 2026-12-22 against `5c391c10` (origin/main), with plugin 0.57.11, the locked binary 0.70.0
(linux_arm64) and conventions `vhco-pro/docs@bde4301e`. The question: what fails, needs a guess or assumes
the owner's environment when someone installs vh-adlc on a repository that has never used it?

## Method

A throwaway Go repository (`tasklog`, two commits, branch `main`, no remote) was created under `/tmp`. The
published guides were followed in order: [installation](../../get-started/installation.md),
[your first feature](../../get-started/first-feature.md),
[configuring a repository](../../user-guides/configuring-a-repository.md) and the triage, maintenance and
docs-impact sections of [workflows](../../user-guides/workflows.md), plus the skills and references each
operation tells the agent to read. The user cache and config directories were empty (`XDG_CACHE_HOME` and
`XDG_CONFIG_HOME` pointed at new directories), so nothing came from the owner's machine except the
toolchains (Bun, Git, Go, `gh`).

One feature, `status --json`, went through every step: onboarding commit, spec, independent spec review,
revision, acceptance, `gate planned`, tasks, claim, four test-first commits, independent implementation
review and `gate complete`. Both reviews were real dispatches of the registered `vh-adlc-reviewer` agent.
Ship stopped before its push and PR, as a dry run.

Three stages were needed, because much of the loop depends on the remote:

| Stage | Remote | Used for |
| --- | --- | --- |
| A | none | Install, onboarding, spec, lint, writer entry, every helper's no-remote answer |
| B | a local bare repository as `origin` | Review, acceptance, tasks, claim, implement, gates, ship dry run |
| C | a copy whose `origin` fetch URL names a public GitHub repository and whose push URL is invalid | Read-only triage, maintenance, labels and security-settings collection |

Stage C made only `GET` requests. Nothing was pushed to GitHub, no PR or issue was opened outside this
document's own PR, and the sample repositories were deleted afterwards.

## Summary

The core loop works on a new repository once it has a remote: the installer, `knowledge`, `find`, `lint`,
`gate`, `next`, `fresh`, `review check`, `review-scope`, `claim`, rungs and docs-impact all behaved as
their references describe, and the two independent reviews returned records the binary accepted
unchanged.

The trouble is at the edges a new adopter meets first. The walkthrough guide names a document path that an
unconfigured repository never gets. A repository without a remote cannot finish the loop, and the guide
does not say so. The conventions every adopter inherits are the owner's personal ones, and nothing in the
get-started pages says that. Several helpers answer a missing remote with an error from a different tool.

Counts: 3 high, 7 medium, 6 low. 0 security findings reported privately.

## What worked as documented

- `ensure-vh-adlc.sh` downloaded, verified and cached 0.70.0 into an empty cache, with no Go installed on
  `PATH`.
- `knowledge` fetched six pages anonymously from `vhco-pro/docs`, reported `source: plugin` before
  onboarding and `source: repository` after it.
- `lint`, `gate planned`, `gate in-progress`, `gate complete`, `next` and `review check` each gave the
  result the convention's rules block predicts, at every step.
- `loop/cli.ts claim` wrote the claim, pushed it and created the feature branch in one call.
- `loop/cli.ts rungs`, `ci`, `skip`, `context` and the lens example from the configuration guide worked.
- `docs-impact/cli.ts roots` and `check` gave `absent`, `none`, `candidates` and `incomplete` as the
  installation guide says.
- `triage/cli.ts settings` and `collect`, `maintenance/cli.ts start` and `collect`, `labels/cli.ts plan`,
  `branches/cli.ts auto-delete` and `security-settings/cli.ts check` all ran read-only against a GitHub
  origin with no settings files.
- The shipped plugin payload (`plugins/vh-adlc/`, tests aside) and the Go binary contain no reference to
  Stackweaver.

## Findings

Each finding names where it is, how it fails, who is hurt and the simplest fix. Citations are at
`5c391c10` unless a different repository is named.

### High

**F-01. Every adopter inherits the owner's personal conventions, and nothing says so.**
`internal/knowledge/knowledge.go:38` accepts a pin only when it links `github.com/vhco-pro/docs`, and line
225 reads pages only from that repository. Onboarding then writes "Read the personal conventions at
https://github.com/vhco-pro/docs/..." into the adopter's `AGENTS.md`
(`vhco-pro/docs@bde4301e:guides/onboard-a-repository.md:39`), from a guide that opens "Use this procedure
for a repo under either `vhco-pro` or `michielvha`" (line 10). The pages an agent then routes to carry
owner-specific rules: the licence holder names in `conventions/coding.md:80`, GitVersion and the private
repository CI budget in `conventions/delivery.md`, and links into `michielvha/stackweaver`, which answers
404 to an anonymous reader (`conventions/react.md:187-193`, `conventions/typescript.md:60-64`,
`conventions/frontend-testing.md:263-281`). The get-started pages never mention any of this; the first an
adopter sees of it is the onboarding commit. Hurt: every adopter, on the first writing operation. An
adopter's agent will apply someone else's delivery and licensing rules to their repository.
Fix: state it in the installation guide and the first-feature guide in two sentences, with the way out
(`Feature document format: local`, or local instructions that win). Later, let a repository name its own
conventions repository, or split the pages the binary needs (feature documents, template, prose guide)
from the owner's personal rules.
Test sketch: a `knowledge` test with a pin linking `github.com/example/docs/blob/<sha>/` expects either a
resolved revision or a finding that names the supported repository; today the link is ignored and the
plugin pin applies without a word.

**F-02. The first-feature guide names a document that does not exist.**
`docs/get-started/first-feature.md:52`, `:74`, `:87`, `:100`, `:110` and `:121` all use
`docs/specs/status-json.md`, and `docs/reference/operations.md:84` does too. On an unconfigured repository
`knowledge` reports `feature_root: docs/internal/plans`, and the onboarding guide tells the agent to add a
`Feature documents:` line "only when feature documents live somewhere other than docs/internal/plans/"
(`guides/onboard-a-repository.md:59`). The sample's document landed at
`docs/internal/plans/status-json.md`. Hurt: every reader of the guide from step 2 onward; six commands
point at a missing file.
Fix: have step 1 of the guide say the agent reports the path and use a placeholder, or have the guide add
`Feature documents: docs/specs/` first.
Test sketch: a docs test that runs `knowledge` on an empty fixture repository and compares its
`feature_root` with the path the guide's commands use.

**F-03. A repository without a remote cannot finish the loop, and the guide says a local repository is
enough.** `docs/get-started/first-feature.md:10` asks only for "a local Git repository". Without `origin`:

- `ownership/cli.ts enter` returns `held` with "no origin; only an explicitly authorized new private draft
  can proceed without a remote" (`scripts/ownership/entry.ts:197`), so tasks, implement and ship stop.
- `vh-adlc fresh` exits 4 with "the repository has no remote and no local master branch" on a repository
  whose only branch is `main` (`internal/fresh/fresh.go:130-137`). It takes the branch name from
  `git var GIT_DEFAULT_BRANCH`, which is the host's `init.defaultBranch`, not the repository's branch.
  `gate complete` depends on it.
- `loop/cli.ts claim` needs a push; with `--no-push true` it answers "the feature claim needs permission
  to push its documentation commit" (`scripts/loop/claim.ts:39`).

The guide's own tip makes this worse: it recommends adding "Keep all work local until I ask you to ship"
(`first-feature.md:28-30`), and that restriction is exactly what refuses the claim in step 5. None of the
three messages says what to do next. Hurt: anyone trying the loop on a scratch repository, which is the
obvious first trial.
Fix: say in the guide that the loop needs an `origin` the session may push documentation commits to, and
that a local bare repository is enough to try it. Make the no-remote `fresh` error name the fix (add a
remote, or set `init.defaultBranch` to the repository's branch), or use the current branch when the
repository has exactly one.
Test sketch: in `internal/fresh`, a repository with one branch `main`, no remote and
`init.defaultBranch=master` expects an answered result or an error naming the recovery.

### Medium

**F-04. Helpers answer a missing or non-GitHub remote with another tool's error.** Without a remote,
`labels/cli.ts plan` and `triage/cli.ts settings` both print "triage cannot read repository remote", and
`security-settings/cli.ts check` and `maintenance/cli.ts security-settings-mode` print "invalid
maintenance settings: origin identity (triage cannot read repository remote)" although no settings file
exists. With a non-GitHub origin, triage prints "invalid triage settings: origin must identify a GitHub
repository" (`scripts/triage/settings.ts:69`), again with no settings file. The onboarding step in
`references/loop.md` runs two of these on every first writing operation. Hurt: adopters on GitLab, Gitea
or no remote; they are told their settings are invalid when they have none.
Fix: one shared message, "this operation needs a github.com origin; found <none|url>", and a line in the
installation guide that triage, maintenance, labels, branches and security settings are GitHub-only.

**F-05. The installed plugin directory is never explained, and two commands use a path adopters do not
have.** The guides write `<plugin directory>` and `<installed-plugin>`
(`docs/get-started/installation.md:184`, `:212-214`, `:251`) and say "do not assume another machine's
cache location", but no page says how to find it on any host. `docs/user-guides/workflows.md:103` and
`:143` run `bun plugins/vh-adlc/scripts/...`, which exists only in a checkout of vh-adlc itself; in the
sample it fails with `Module not found`. Hurt: anyone running the labels, branch, docs-impact or cleanup
commands by hand.
Fix: add a short "find the plugin directory" section per host (for Claude Code, the path
`claude plugin list` or the plugin cache shows) and use the same placeholder in workflows.

**F-06. Stackweaver appears in adopter-facing pages.** `docs/get-started/installation.md:224-228` gives
setup steps for "Stackweaver's compatibility wrapper" in the middle of the standalone docs-impact
instructions. `docs/reference/compatibility.md` mentions Stackweaver on 13 lines (63-68, 98, 142, 318-372)
and links its PRs #997, #1020, #1160 and #1162, which a reader without access cannot open.
`docs/reference/marketplace.md:53` dates a release by "before Stackweaver adoption". Hurt: every adopter
reading the install page; the paragraph reads as a required step.
Fix: move the wrapper paragraph to Stackweaver's own repository, and in compatibility say "a consumer
repository" or mark the links as private evidence.

**F-07. Helper commands cannot be discovered from the documents an agent reads.**
`loop/cli.ts claim` needs `--document`, `--feature-branch`, `--status-description` and `--message`; they
appear only in the comment at `scripts/loop/cli.ts:11-12`, not in the implement skill or
`references/loop-settings.md`, and the command reports one missing flag per run. The skills write
`bun scripts/loop/cli.ts route` with no arguments, which answers `missing --operation`. `vh-adlc --help`
answers `unknown command "--help"` (`cmd/vh-adlc/main.go:239`), and `maintenance/cli.ts` with no
operation says it "expects a documented local/GET operation" without listing one
(`scripts/maintenance/cli.ts:35`). Only `docs-impact/cli.ts --help` prints usage. Hurt: agents, which
guess flags and burn turns, and anyone debugging by hand. In this run the claim took four attempts.
Fix: print the usage block on `--help` and on a missing flag, listing every required flag at once.

**F-08. `maintenance/cli.ts start` records an authorized sweep when no request is given.**
`scripts/maintenance/cli.ts:75` defaults a missing `--request` to `{ authorized_sweep: true }`, and the
sample's run header shows it. `security-settings-mode` then treats the `not-authorized-sweep` guard as
passed (`scripts/maintenance/authority.ts:187`). Writes still need committed `security_settings: apply`,
so nothing changed here, but an agent that forgets the flag records authority nobody gave. Hurt: adopters
who later opt in to `apply`.
Fix: default to `authorized_sweep: false`, or refuse `start` without `--request`.
Test sketch: `start --repo <fixture>` with no request expects `request.authorized_sweep` false.

**F-09. The configuration guide's first example fails as written.**
`docs/user-guides/configuring-a-repository.md` gives the "smallest useful" `loop.yaml` with
`project_procedure: docs/agents/project-procedure.md` two sections before it explains writing that file.
Copied as shown, every loop operation stops with "invalid loop settings: project_procedure must reference
a file" (`scripts/loop/settings.ts:96`). Hurt: anyone following the guide top to bottom.
Fix: move the procedure section first, or drop the field from the smallest example.

**F-10. Nothing prompts a new adopter to write a product profile.** The first-feature guide never mentions
it, onboarding does not add one (`references/loop.md`, Product profile: "the plugin never adds one"), and
both reviews in this run therefore rated the sample CLI "as for production software with users whose data
matters". The reviewer agent's own instructions give no fallback; the reviewer found it in the
convention page. Hurt: every first review is rated for the wrong product.
Fix: have onboarding ask one question for the profile, or have the spec report say that none exists and
what the default means.

### Low

**F-11.** `vh-adlc env` fails with `manifest-missing` on a new repository, and `references/loop.md` names
it first as the place for scratch. The message does not say how to create `.vh-adlc/cleanup.yaml` or that
`$TMPDIR` is the fallback.

**F-12.** `docs-impact/cli.ts check` without roots says "no documentation roots were selected"
(`scripts/docs-impact/collection.ts:220`) without naming the two ways to select one: `--docs-root` or the
`Documentation impact roots:` line in `AGENTS.md`.

**F-13.** The reviewer agent lists `fresh` among the commands it may run and does not cover the case where
it fails (F-03), nor what to do when the host starts it in a different repository whose instructions load
automatically. The reviewer noted both and worked around them.

**F-14.** `review check` is named in the reviewer instructions and the CLI table without saying the
returned text must exclude the `MODEL:` line; this run got it right from `references/review-protocol.md`
only.

**F-15.** A remote whose `HEAD` is unset stops `fresh` with a message that does name the fix
(`git remote set-head origin --auto`), but that command itself fails against a new bare remote whose
`HEAD` names a branch that does not exist. The message could add the bare-repository case.

**F-16.** The installation guide's description of the package (`installation.md`, What the plugin
installs) is one 60-line block that mixes requirements for six operations. A new reader cannot tell which
tools the first feature needs (Bash, curl, tar, Git, and Bun for the loop helpers). The page says "you do
not need Go" and that feature operations run "without requiring Bun", yet every loop skill runs
`bun scripts/loop/cli.ts context` before acting.

## Hypotheses

These were not exercised and have no observed failure.

- A host other than Claude Code may not expose the skill's own directory, in which case "two levels above
  this skill's own directory" cannot be resolved. Only Claude Code was used.
- `plugin.installed` in `context` came from the host's existing Claude Code install record. On a machine
  with an older installed plugin, `plugin.stale` would stop every operation; the recovery text was not
  seen.
- The command reviewer route needs unprivileged user namespaces on Linux. The guide names the Ubuntu
  sysctl; other distributions were not checked.
- Ship's PR and issue steps, `labels apply`, triage beyond `collect` and maintenance beyond `collect` were
  not run, because the walkthrough made no remote writes.

## Not covered

The marketplace install itself was not repeated: the host already had plugin 0.57.11 installed, the same
version as the checkout, and the scripts were run from the checkout's `plugins/vh-adlc/`. Codex, VS Code
and Antigravity were not used.

## Fix list for Opus

In fix order. Each line gives the finding, its proof and the change.

1. F-02: `first-feature.md:52` against `knowledge`'s `feature_root`. Replace the six `docs/specs/` paths.
2. F-03: `first-feature.md:10`, `fresh.go:130-137`, `claim.ts:39`. State the remote requirement, reword
   the keep-local tip, and fix the no-remote `fresh` error.
3. F-01: `knowledge.go:38` and `:225`, the onboarding guide lines 10 and 39. Document the inherited
   conventions in get-started; open the question of a configurable conventions repository with the owner.
4. F-06: `installation.md:224-228`, `compatibility.md`, `marketplace.md:53`. Remove or neutralise the
   Stackweaver text.
5. F-05: `workflows.md:103`, `:143`, `installation.md:184`. Add "find the plugin directory" and fix the
   two source-checkout commands.
6. F-04: `triage/settings.ts:69` and the shared remote reader. One clear GitHub-origin message.
7. F-07: `loop/cli.ts:11-12`, `main.go:239`, `maintenance/cli.ts:35`. Usage on `--help` and on a missing
   flag.
8. F-08: `maintenance/cli.ts:75`. Default `authorized_sweep` to false.
9. F-09: `configuring-a-repository.md`, Add loop settings. Reorder or trim the example.
10. F-10: onboarding and the spec report. Prompt for, or report the absence of, a product profile.
11. F-11 to F-16: message and wording changes, in any order.

## Sources

- [vhco-pro/docs at bde4301e](https://github.com/vhco-pro/docs/tree/bde4301e1da4e73f3fb564a1323dcaa6310819f0):
  `guides/onboard-a-repository.md`, `conventions/feature-documents.md`,
  `guides/feature-document-template.md`, `conventions/coding.md`, `conventions/delivery.md` and the
  root `AGENTS.md`, read for F-01, F-02 and the walkthrough itself.
- `https://github.com/michielvha/stackweaver`, requested anonymously: 404, for F-01 and F-06.
- `https://github.com/michielvha/template-go-app`: its issues, pull requests and settings were read
  through the helpers in stage C, to show the GitHub-origin path works.
