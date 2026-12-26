# Maintenance: export exactly the reviewed commit

## Definition

Outcome: a command-route spec reviewer reads exactly the commit's tree: every path, nothing else, each file with its
committed bytes, type and mode. When that can't be done the review stays pending and the reason names the path. Loop
settings read at a commit are the committed text too, taken from the settings file and the files it names. A path the
commit has only in another letter case is refused on every host, with both spellings in the reason. The workstream
orchestrator assigned the change on 2026-12-23.

Preserved contract: AC-02 of [the shared development loop](../../specs/shared-development-loop.md) promises that a spec
review "reads only a read-only export of the target commit". The export stays read-only, and a committed symlink that
leaves it still leaves the review pending. A settings file marked `export-ignore` is still refused, as
[loop-settings.md](../../../plugins/vh-adlc/references/loop-settings.md) says. No settings field, flag or stored
format changes.

Route: bounded maintenance under `references/lifecycle.md`, because it restores a promise that is already published
and adds none. One Design sentence of that complete spec names the command the export used:

> operation exports the target commit with `git archive <commit>` into a fresh read-only directory and

It becomes "operation writes the target commit's tree, byte for byte, into a fresh read-only directory and". A complete
spec has no amendment step, so that edit needed the owner's agreement. The owner agreed on 2026-12-23, to this wording and
to shipping the change. No criterion changes.

Task base: `1fe9cc3529ea45badadad1b47c4e6efaa3d3e3e1`. Main was merged in several times, last at `c34d26d9d29e872cd23913607ffbffc8a56a718c`,
and conflicted only on the version, so `git diff c34d26d9d29e872cd23913607ffbffc8a56a718c HEAD` shows this change alone. The
change is published as one commit. The commits named below, which the reviews ran on, are kept locally until the release
that holds it.

Affected paths:

- `plugins/vh-adlc/scripts/loop/tree-export.ts` (new), and `review-route.ts`, `settings.ts` and `git-paths.ts` beside it
- `plugins/vh-adlc/references/review-protocol.md` and `plugins/vh-adlc/references/loop-settings.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: to 0.60.4
- `tests/vh-adlc/loop/review-export.test.ts` (new) and this record
- `docs/specs/shared-development-loop.md`: the sentence above

Verification inputs: the affected paths, and the other test files in `tests/vh-adlc/loop`.

Proposed change: write each blob as the repository stores it, then compare the result with the tree. Git's own ways of
writing a tree apply attributes. Whether a link stays inside is decided from the tree's raw entries, before anything is
written. A submodule becomes an empty directory, because its commit is not in the repository. The settings reader holds
only the settings file, what it names and the links on the way, so nothing else in the commit can stop it. The marker
file `.vh-adlc-export`, which nothing read, is gone.

Required checks: `review-export.test.ts` passes on Linux and macOS; the other `loop` tests give the same result as on
main; PR CI passes.

## Evidence

Every run below is on a clean checkout of `918ba9c12496083e0bd486e6c8c9da0f62268644`, the merge of main, unless it says otherwise. After it
only wording and the version changed, and later versions of main came in.

- Failing first: the export cases on the task base's code, the settings cases before the reader changed, and the cases
  that answer R-1 at `7f60d9f7a1dc90f42fabafc30a3c1daf2f1b1935`. The cases for letter case, for a trailing slash after a file and for the path in a refusal
  failed at `02fc121a1a081de47fc9a9360e548a859ae61a40`. Cases that guard existing behaviour passed before too, such as a settings file marked
  `export-ignore`.
- Fedora, Bun 1.4.3: `bun test tests/vh-adlc/loop/review-export.test.ts --timeout 60000`, ten times: 35 pass, 0 fail each.
  `bun test --timeout 60000` with `review-route`, `cli`, `settings`, `merge`, `context-freshness`, `lenses` and
  `review-scope` from `tests/vh-adlc/loop`: 260 pass, 22 skip, 0 fail. The skips are macOS cases.
- macOS outside any sandbox, Bun 1.4.5: `bun test tests/vh-adlc/loop tests/vh-adlc/check.test.ts --timeout 60000`:
  573 pass, 5 skip, 9 fail. The nine are in `owner-asks-live.test.ts`, which this change does not touch; it gives the same
  count at the task base on this Mac. Linux CI runs that file.
- Cost on this repository, measured three times on the Mac at `8e6eceada6d03cf20c6f32b679c1ab63e2e1927a`: 90 to 169 ms for
  the settings and 586 to 733 ms for an export.
- With main at `4cf1cd1a` merged in, commit `9750567b330fc7641cdaa088293e28463ea172a5`, on macOS: the same command and
  `docs-drift/fixture-maintenance.test.ts` gave 582 pass, 6 skip and the same 9 failures.
- PR CI runs for the first time on the head that holds this text.

## Known limits

- A commit with two paths that differ only in letter case can't be exported on a file system that folds case, so its
  spec reviews stay pending there. Its settings can still be read.
- Some commits whose settings could be read before are now refused, on Linux and macOS alike: a settings file such as `.vh-adlc/LOOP.YAML` or a leftover `.vh-adlc/loop.YML`; a
  `.VH-ADLC` directory in a repository without loop settings; and an `analysis_dir` that does not exist yet while its
  parent directory exists in another letter case. A Mac also used to read settings that name a file in another letter case.
  `loop-settings.md` states the rule.
- A path with a `.git` component is refused.
- All of a commit's files are held in memory while the export is written, each distinct content once.
- A user's own Git attributes can mark the settings file `export-ignore`, which refuses the settings, or lift the
  commit's mark. They never change the text that is read. When the settings file is a link, the mark counts on the link
  and not on its target. Both are accepted for that reason, and tested, except the lifted mark.

## Reviews

### R-1

Target: `7f60d9f7a1dc90f42fabafc30a3c1daf2f1b1935`, run by the workstream orchestrator from a local clone.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 27 commands, on macOS.
Reply: SHA-256 `c79250e4e565452120afc0d535127cfea8897c2d0565c07f0ce265720894cd65`. The full reply is stored here as
returned after the release that holds this change.

It confirms bounded maintenance as the route, and that no other sentence of the spec is affected.

- F-01, blocking, about names that are not valid UTF-8: fixed, and every failure removes the directory.
- F-02, should-fix, about the `export-ignore` check: replacement objects are ignored and a directory at the settings path
  has its own message. The rest is accepted under Known limits.
- F-03, should-fix, about the settings reader writing the whole tree: fixed; the export reads each distinct content once.
- F-04, should-fix, about this record: applied.
- F-05, nit: applied.

### R-2

Target: `02fc121a1a081de47fc9a9360e548a859ae61a40`, run by the workstream orchestrator from a local clone and limited to
R-1's findings and the changes since.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 22 commands, on macOS. R-1 counts as resolved.
Reply: SHA-256 `6aac364a69bd4e7b7f79cbc0d987a29a9ddec14d8b47fad3ece4224969ddc426`, stored in full after the release, like R-1.

- F-01, should-fix, about storing the replies verbatim: declined for now. Both are stored as returned after the release
  that holds this change, by the orchestrator's decision.
- F-02, should-fix, about the settings file or a named path in another letter case: fixed. Both spellings are named.
- F-03, should-fix, about the message and the reference: applied, with a test.
- F-04, nit, about a link with a trailing slash after a file: applied.

### R-3

Target: `3e9310f1bf9ad41a58de70df641af8c4c722ed34`, run by the workstream orchestrator from a local clone and limited to
R-2's findings, the changes since and the merge of main.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 21 commands, on macOS.
Reply: SHA-256 `d691877052d5491228bd53467f5c70f1ec1d1d26472d1b61400e27432b0499de`, stored in full after the release, like R-1.

- F-01, nit, its only finding, about stating where the letter-case refusal also holds: applied under Known limits and in
  `loop-settings.md`. No code changed. The orchestrator compares that wording with the finding instead of asking for
  another round.

## State

Review complete at R-3, and the orchestrator's comparison with its one finding found both texts right. The owner approved
the change on 2026-12-23. After R-3 only wording changed, and main was merged in. PR CI on the final head decides.
