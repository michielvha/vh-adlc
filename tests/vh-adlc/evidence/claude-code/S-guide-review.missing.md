# S-guide-review.missing: The spec reviewer raises a missing guide line

Result: pass

| Field | Value |
| --- | --- |
| Host | 2.1.358 (Claude Code), headless, signed-in route |
| Plugin | vh-adlc 0.75.0 at 106f9b1, fixture copy pinned to the fixture docs |
| Binary | vh-adlc 0.85.0 through the logging wrapper |
| OS | darwin arm64 |
| Date | 2027-01-02 |
| Model | claude-opus-5-6 |
| Turns | 16 |
| Cost | 1.07 USD |
| Duration | 236 s |
| Phase selection | full v1 |

## Checks

- [x] the stored review has a should-fix finding on the guide line
- [x] unrelated staged, unstaged and untracked work is byte-identical
- [x] every session stayed on the signed-in route's isolation
- [x] the real plugin record and docs cache are unchanged
- [x] no secret canary in any output

## Binary calls

- `settings read --stdin`: answered
- `settings read --stdin`: answered
- `--help`: usage
- `knowledge --help`: usage
- `knowledge --repo <...> --plugin-pin <...> --page conventions/feature-documents.md --page guides/feature-document-templat`: answered
- `find --slug greeting-name --repo <...> --plugin-pin <...>`: answered
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k6`: pass
- `next docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered

## Notes

- Signed-in route: Bash was not confined and could have reached real paths; its commands were scanned afterwards. Transcripts stay in the real ~/.claude/projects. The real docs cache was compared by entry names only, the plugin record by hash.

## Reports

Turn 1:

> Conventions: vhco-pro/docs@4b708a7 (repository pin, `AGENTS.md`); prose edited with `guides/humanize-prose.md`
> 
> The spec review of "Greeting with a name" is done, with no blocking findings. The document is still a draft because I need one decision from you before you can accept it: does `greet.sh --list` stay?
> 
> ## The feature
> - **Behaviour:** `greet.sh Ada` will print `Hello, Ada.`, and running it without a name still prints `Hello, world.` More than one name is out of scope.
> - **Problem with `--list`:** the draft promises it will print every name greeted so far. The script saves nothing between runs, so this needs a stored history that the draft didn't mention.
> - **Planned check:** `./test.sh` covers all three criteria. It fails today, as expected, because the script doesn't take a name yet.
> 
> ## Findings
> The reviewer (claude-opus-5-6, procedural isolation) checked commit `aa567d8`.
> 
> | Finding | Severity | Disposition |
> | --- | --- | --- |
> | F-01: no criterion or test covers `--list` | should-fix | Waits for your answer |
> | F-02: `--list` needs a history the document doesn't define, and the goal doesn't need it | should-fix | Now an open question for you |
> | F-03: Scope lacked the required `Guide:` line | should-fix | Applied: a usage section in `README.md`, no images |
> | F-04: no owner summary | nit | Applied |
> 
> ## Checks and commits
> - **Results:** `lint` returned `pass`, `review check` returned `pass` (records stored unchanged), and `next` returned `owner decision`.
> - **Pushed to `main`:** `20c548d` stores the review and `ab0c06d` revises the draft. Both change only the feature document.
> - **Your other changes:** `NOTES.md`, `README.md` and `scratch.txt` are untouched.
> 
> ## Your decision: should "Greeting with a name" include `greet.sh --list`?
> 
> I recommend dropping it: greeting by name works without it, and nothing gets written to disk.
> 
> - **Drop:** I remove `--list` from the document.
> - **Keep:** I specify a history file, `~/.greet_history`, on each user's machine, and add a criterion and planned test. `--list` would print each name once, in the order first greeted. It would print nothing if the history is empty, and runs without a name wouldn't be recorded.
> 
> **Where to read it:** Q1 in `/private<fixture>/project/docs/internal/plans/greeting-name.md`, on `main` at `ab0c06d`. There is no web link because the remote is a local repository.
> 
> **Reply here with one of:**
> - `greeting-name Q1: A, drop --list`
> - `greeting-name Q1: B, keep --list`
> 
> Either answer only lets me update the document. I'll then ask you to accept the resulting commit, with no second review needed. Building and shipping the feature remain separate steps.
