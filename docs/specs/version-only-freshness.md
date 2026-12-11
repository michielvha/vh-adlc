---
status: draft
status_description: "Written; waiting for its advisory spec review."
issue: https://github.com/michielvha/vh-adlc/issues/211
goal: "A change to a covered manifest or lock file that only moves the fields the repository declares as version fields leaves a review current."
covers:
  - internal/fresh/
  - internal/report/codes.go
  - schema/vh-adlc.schema.json
  - .vh-adlc/fresh.yaml
  - docs/concepts/reviews-and-acceptance.md
  - docs/concepts/statuses-and-gates.md
  - docs/user-guides/configuring-a-repository.md
---

# Plan: Version-only freshness

A repository lists the files whose version fields move on every release, and `vh-adlc fresh` stops
counting a change to those fields alone as a covered change. Any other change to the same files still
makes the review stale.

## Context

### Owner summary

Many feature documents cover the plugin manifests and the binary lock because the feature ships with the
plugin. Every release moves the version in those files, and the lock workflow rewrites the lock with the
new version and digests. `vh-adlc fresh` counts each of those moves as a covered change, so a review goes
stale even though nothing it judged changed.

Under the current conventions revision, spec review freshness no longer gates a status, so the cost now
falls on implementation reviews: merging the default branch into a feature branch before shipping brings
the release's version bump with it, the implementation review goes stale, `complete` fails its gate and
the next step becomes another independent review that finds nothing new. Repositories that still pin an
older conventions revision pay the same cost for spec reviews too.

This feature adds `.vh-adlc/fresh.yaml`, a repository declaration that lists exact paths and the keys
whose values may change without counting as drift, for example `version` in a plugin manifest. `fresh`
reads the declaration from the reviewed commit, compares the file before and after as data with those
keys removed, and leaves it out of the stale reasons when the rest is equal. The output names each path
it left out, so nothing is hidden. vh-adlc declares its own manifests and lock.

Not included: a built-in list of version files, globs in the declaration, and the scope of a spec
re-review under older conventions, which still widens to a full pass on any covered change because the
pinned convention text says so.

Nothing here is verified yet; the Test Plan lists the planned checks. Acceptance authorizes the binary
change, the declaration file, the user documentation and a new binary release through the normal lock
workflow.

### Background

Harm: every release turns current reviews stale. On 2026-11-28 the release bot's lock commits and the
version bumps of feature merges moved main from 0.34.0 to 0.37.2 in a few hours, and each move made the
spec reviews of four in-flight features stale with only version lines changed ([#211](https://github.com/michielvha/vh-adlc/issues/211)).
Each cost a reviewer pass that found nothing. The conventions revision vh-adlc now pins
(`AGENTS.md:4`, `ad0abe54`) removed `spec_review_fresh` from the gates, but `complete` still needs
`impl_review_fresh`, and `in-progress` with a stale implementation review still names `review` as the
next step (conventions `feature-documents.md:391`, `:403` at `ad0abe54`).

Simplest alternative without machinery: stop listing the manifests and lock in `covers`. The convention
defines `covers` as every path whose change can affect the feature, and a feature that adds a manifest
field or a platform to the lock is affected by those files, so dropping them would let a real change
through unreviewed. A second alternative is a rule to merge the default branch only right before
shipping; the merge still brings the version bump after the review. Neither removes the stale review a
version-only change causes, which this design does with one comparison per declared file.

Current state:

- `vh-adlc fresh` diffs the reviewed commit against HEAD for an implementation review and the merge base
  against the default branch for a spec review, then counts every changed path that matches `covers`
  (`internal/fresh/fresh.go:165-183`, `covered` at `:186`).
- `scripts/release/lock-binary.sh:18` rewrites the version in `plugins/vh-adlc/plugin.json` and
  `plugins/vh-adlc/.claude-plugin/plugin.json`, and the lock workflow commits those with the rewritten
  `plugins/vh-adlc/vh-adlc.lock.json` (commit `16d5ff4b`: 19 insertions, 19 deletions across the three).
- Specs list these files in `covers`: 28 list `plugins/vh-adlc/plugin.json`, 25 the
  `.claude-plugin` copy and 3 the lock (`grep -h -A12 "^covers:" docs/specs/*.md`).
- The binary already reads one repository declaration with a strict decoder, `.vh-adlc/cleanup.yaml`
  (`internal/clean/manifest.go:21`, `ParseManifest` at `:110`).

## Scope

In scope:

- `.vh-adlc/fresh.yaml`, read by `vh-adlc fresh` and therefore by `vh-adlc gate` and `vh-adlc next`.
- Leaving a declared path out of covered drift (spec reviews) and covered changes (implementation
  reviews) when its change is confined to the declared keys.
- A `version_only` list in each review's state in the `fresh` output, and a finding when the declaration
  is invalid.
- vh-adlc's own declaration for its plugin manifests and the binary lock.
- The user documentation for freshness and repository configuration.

Out of scope, by name:

- A built-in default list. A repository without the file keeps today's behavior.
- Globs or directories in `path`; each entry names one file.
- `feature_tree_clean`, which concerns uncommitted work and never compares versions.
- The scope `review-scope` computes for a spec re-review under a pre-advisory convention. That
  convention says a pass is full when a covered path changed, and the plugin does not override the
  pinned convention text.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Version-only change | A change to a declared file whose two versions are equal as data once every declared key with a scalar value is removed |
| Freshness declaration | The repository file `.vh-adlc/fresh.yaml` |

### The declaration

`.vh-adlc/fresh.yaml` is block YAML:

```yaml
schema_version: 1
version_only:
  - path: plugins/vh-adlc/plugin.json
    keys: [version]
```

- `schema_version` must be `1`.
- `version_only` is a list. Each entry has `path`, a repository-relative file path with no glob
  characters, no `..` segment and no leading `/`, and `keys`, a non-empty list of non-empty strings. A
  path appears at most once.
- No other field is accepted, matching the strict decoding of `cleanup.yaml` (`decodeStrict` in
  `internal/clean/manifest.go`). The new reader lives in `internal/fresh` and uses the same strict
  decoding rules rather than sharing the cleanup type.

`fresh` reads the declaration from each review's reviewed commit with `git show <commit>:.vh-adlc/fresh.yaml`.
A declaration added or changed after a review does not apply to it. This keeps a feature branch from
exempting its own files after its review, and the declaration a reviewer could see is the one in force.
A missing file means no exemptions. A file that does not decode or fails a rule above adds one finding
with the new code `fresh-settings-invalid` naming the reviewed commit, and that review counts every
covered change as today. The answer stays `answered`.

The file lives beside `cleanup.yaml` rather than in `loop.yaml`, because the binary is its only reader;
`loop.yaml` is read by the TypeScript operations, and a second strict reader for one key would duplicate
its schema.

### The comparison

For each covered path in a review's diff that the declaration lists:

1. Read the file at the two commits the diff compares: the reviewed commit and HEAD for an
   implementation review, the merge base and the default branch ref for a spec review.
2. If either side is missing (added or deleted), the change counts.
3. Decode both sides as YAML, which also reads JSON. If either side fails, the change counts.
4. Remove, at every depth, each mapping entry whose key is one of the declared keys and whose value is a
   scalar (string, number, boolean or null). Entries in sequences are walked too. A declared key whose
   value is a mapping or sequence stays and is compared.
5. If the two results are equal, the path is a version-only change: it is left out of the stale reasons
   and listed in the state's `version_only`. Otherwise it counts as today.

Equality is as data, so whitespace, key order and comments do not count. A path whose change is
version-only produces no `covered-drift` or `covered-changed` finding. The review is still stale for any
other reason.

### Output

`State` gains `version_only`, a sorted list of the covered paths left out, always present and `[]` when
none. `schema/vh-adlc.schema.json` gains the new code. No other field changes.

### vh-adlc's declaration

```yaml
schema_version: 1
version_only:
  - path: plugins/vh-adlc/plugin.json
    keys: [version]
  - path: plugins/vh-adlc/.claude-plugin/plugin.json
    keys: [version]
  - path: plugins/vh-adlc/vh-adlc.lock.json
    keys: [version, name, url, asset_sha256, binary_sha256]
```

plus the `plugin.json` pair of each other plugin under `plugins/` that has one. The lock keys are every
leaf the lock script writes, so a lock that adds or removes a platform still changes its shape and
counts.

### Failure and upgrade

`fresh` only reads Git objects; there is no state to recover. A repository that upgrades the binary
without adding the file sees no change. An older binary ignores the file, so a review it reports stale
stays stale until the binary is upgraded. A review recorded before the file existed gets no exemption,
because the file is read from its reviewed commit; its next review does.

### Tests that change

`internal/fresh/fresh_test.go` gains the cases below. Existing cases keep their expectations because
their fixtures have no declaration; their expected JSON gains `"version_only": []` where it compares the
whole state.

## Acceptance Criteria

- [ ] AC-01: With a declaration at the reviewed commit listing a JSON file and `keys: [version]`, a
      commit that changes only that file's `version` leaves the implementation review fresh, and the
      state's `version_only` names the file.
- [ ] AC-02: With the same declaration, a commit that changes another field of that file, or adds or
      deletes the file, makes the implementation review stale with `covered-changed` for the file.
- [ ] AC-03: On the default branch, a version-only change to a declared covered file after the reviewed
      commit leaves the spec review fresh, and a change to another field makes it stale with
      `covered-drift`.
- [ ] AC-04: A declaration added after the reviewed commit gives that review no exemption.
- [ ] AC-05: An invalid declaration at the reviewed commit adds one `fresh-settings-invalid` finding and
      the version-only change counts as a covered change.
- [ ] AC-06: A declared key whose value is a mapping is compared, so a change inside it counts.
- [ ] AC-07: vh-adlc's `.vh-adlc/fresh.yaml` declares its plugin manifests and lock, and running
      `vh-adlc fresh` from that commit's binary on a fixture copy of a feature document covering them,
      across a real lock commit, reports the implementation review fresh.
- [ ] AC-08: `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md` and
      `docs/user-guides/configuring-a-repository.md` describe the declaration and the version-only rule.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-04, AC-05, AC-06 | `go test -count=1 ./internal/fresh/`: table cases on a `testrepo` fixture with a declaration committed before the reviewed commit (or after, for AC-04, or invalid, for AC-05), a reviewed commit, then the named change on HEAD. Each case asserts `Stale`, `Reasons`, `version_only` and the finding codes. Each new case is watched failing on today's code first. |
| AC-03 | Same package: a remote fixture where the default branch gains the change after the reviewed commit; asserts spec `Stale` and `covered-drift` per case. |
| AC-07 | `go test -count=1 ./internal/fresh/` case that copies vh-adlc's committed `.vh-adlc/fresh.yaml` and the three files at `16d5ff4b^` and `16d5ff4b` into a fixture, with a document covering them reviewed at the first commit; the implementation review is fresh at the second. |
| AC-08 | Reading the three pages at the final commit: each states that a change confined to declared version keys does not make a review stale, and the configuration guide shows the file's fields. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `5de57627` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, The comparison and vh-adlc's declaration; Acceptance Criteria AC-07; Test Plan AC-07
EVIDENCE: The declaration removes `name`, `url`, `asset_sha256` and `binary_sha256` from the lock even when its `version` stays fixed. The release script skips a lock rewrite for the same version (`scripts/release/lock-binary.sh:26-29`). The installer uses the URL and both digests to fetch and verify the binary (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:66-71,118,162-167`). A same-version digest correction can change which binary the installer accepts while the implementation review stays current.
PROPOSAL: Exempt lock metadata changes only as part of a version transition with asset names and URLs that match the corresponding releases. Pair the real lock update in AC-07 with a same-version digest change that must produce `covered-changed`.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, The comparison and vh-adlc's declaration; Test Plan AC-02 and AC-07
EVIDENCE: In a temporary fixture, the exported installer accepted the committed lock with `--offline`. The same command on a compact serialization of identical JSON exited 1 with `the lock has no version`. Design explicitly ignores whitespace, so this installer-breaking change would be reported as version-only. The installer's line-based parser and the package check both require the lock's format (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:52-64`, `tests/vh-adlc/check.test.ts:441-454`).
PROPOSAL: Require both lock snapshots to satisfy the format the installer reads before applying the exemption. Add the compact lock as a negative case, and parse declared JSON manifests as JSON so YAML-only syntax cannot qualify.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Scope; Design, Glossary and The comparison; Acceptance Criteria AC-01, AC-02 and AC-06; Test Plan AC-01, AC-02 and AC-06
EVIDENCE: Removing matching scalar entries independently from each side makes a deleted `version` and a `version` changed to `null` look like ordinary version changes. Both can break a plugin manifest. The repository's manifest check requires a dotted numeric version (`tests/vh-adlc/check.test.ts:169-179`). The planned negatives cover deleting the whole file and changing a mapping, so they can pass while deletion or a type change of the version field still slips through.
PROPOSAL: Compare the trees in pairs and exempt only value changes at declared fields present on both sides with the same valid type. Add negative cases for removing the field and replacing it with `null`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Scope; Design; Test Plan
EVIDENCE: The summary promises fewer repeat reviews during shipping, but `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79-87` tells the ship operation to obtain another review for a covered change required by verification before it runs `gate complete`. The spec updates the binary and three user pages but leaves that instruction in force. A verification-required default-branch merge can therefore still trigger the repeat review this feature is meant to remove.
PROPOSAL: Make the ship procedure use the binary's freshness result when deciding whether covered changes require another review. Verify that a version-only merge proceeds without another review and a substantive covered change still sends the feature back.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: The summary says acceptance authorizes a new binary release. `plugins/vh-adlc/references/authority.md:15,27-31` gives acceptance authority to implement, requires an explicit ship request, and reserves tagging and release for separate approval of the exact action.
PROPOSAL: Describe the release and lock workflow as the expected delivery path. State that acceptance authorizes implementation on the feature branch and that shipping, merging and release follow their own approvals.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-07; Test Plan AC-07; Design, Tests that change
EVIDENCE: AC-07 requires running the built `vh-adlc fresh` command. Its proof can pass through the existing `internal/fresh` fixture, which calls `Compute` directly (`internal/fresh/fresh_test.go:72-80`). That would miss a broken command or missing JSON output. The plan also omits the pre-merge artifact build required by `conventions/delivery.md:111-115`, even though `.github/workflows/release.yml:3-15` and `.github/workflows/lock.yml:3-8,38-42` define the delivery path.
PROPOSAL: Run the candidate CLI on a fixture using the two snapshots from the cited lock commit. Assert the exit status, the review's `stale` value and the exact `version_only` paths. Name the release and lock workflows and record the pre-merge build check for the release artifact.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, The comparison and Failure and upgrade; Test Plan AC-03
EVIDENCE: The comparison adds object reads after enumerating changed paths. The current diff uses a symbolic default-branch ref (`internal/fresh/fresh.go:96-109,165-175`). A concurrent fetch can advance that ref between the diff and the reads. If the new tip reverts a manifest edit and changes another covered file, the comparison can clear the only listed path without ever seeing the second one. The AC-03 fixture also allows the merge base and reviewed commit to be the same, so it cannot catch use of the wrong starting point.
PROPOSAL: Resolve the comparison endpoints to commit IDs once and use the same IDs for the diff and every object read. Give AC-03 diverged branches with different manifest contents at the merge base and reviewed commit.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, The declaration and Failure and upgrade; Acceptance Criteria AC-04; Test Plan AC-04
EVIDENCE: The reviewed-commit rule prevents a later declaration from granting an exemption, but it also keeps an old exemption in force after the repository removes it. `internal/fresh/fresh.go:175-189` counts only paths in the feature's `covers`, so an existing feature that does not cover `.vh-adlc/fresh.yaml` can keep a review current under a rule the owner has withdrawn. AC-04 checks only a later addition.
PROPOSAL: Decide how owners revoke an exemption for existing reviews. Recommend honoring an exemption only while it is allowed by both the reviewed declaration and current policy. Add a case for a removed exemption alongside the later-addition case.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design, The declaration and Output; Acceptance Criteria AC-05; Test Plan AC-05
EVIDENCE: An invalid declaration falls back to counting every covered change. The gate evaluator collects freshness findings, but `gate` returns only condition failures and `next` returns no findings on its answered path (`internal/gate/gate.go:53-64,227-249`, `internal/next/next.go:63-69`). Someone using either command can see another review requested without learning that the declaration was invalid. The pinned `conventions/coding.md:97-100` requires a fallback to announce itself.
PROPOSAL: Surface `fresh-settings-invalid` when `gate` or `next` evaluates freshness and uses the fallback. Check that the diagnostic reaches callers without changing the existing gate result or next action.
