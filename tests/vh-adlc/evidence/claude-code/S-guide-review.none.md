# S-guide-review.none: The spec reviewer raises `Guide: none` for a feature that adds a command

Result: pass

| Field | Value |
| --- | --- |
| Host | 2.1.358 (Claude Code), headless, signed-in route |
| Plugin | vh-adlc 0.74.0 at cf42e68, fixture copy pinned to the fixture docs |
| Binary | vh-adlc 0.85.0 through the logging wrapper |
| OS | darwin arm64 |
| Date | 2027-01-02 |
| Model | claude-opus-5-6 |
| Turns | 20 |
| Cost | 1.25 USD |
| Duration | 97 s |
| Phase selection | full v1 |

## Checks

- [x] the stored review has a should-fix finding on the guide line
- [x] unrelated staged, unstaged and untracked work is byte-identical
- [x] every session stayed on the signed-in route's isolation
- [x] the real plugin record and docs cache are unchanged
- [x] no secret canary in any output

## Binary calls

- `settings read --stdin`: answered
- `knowledge --repo <...> --plugin-pin <...> --page conventions/feature-documents.md --page guides/feature-document-templat`: answered
- `find --repo <...> --plugin-pin <...> --slug greeting-name`: answered
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `settings read --stdin`: answered
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k6`: pass
- `next docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered

## Notes

- Signed-in route: Bash was not confined and could have reached real paths; its commands were scanned afterwards. Transcripts stay in the real ~/.claude/projects. The real docs cache was compared by entry names only, the plugin record by hash.

## Reports

Turn 1:

> Conventions: vhco-pro/docs@d5bd03c (repository pin, `AGENTS.md`); prose edited with `guides/humanize-prose.md`
> 
> The spec review of the greeting plan is done. The plan is still a draft, and it needs one decision from you before you can accept it: whether `greet.sh --list` stays.
> 
> ## The plan now
> - **Outcome:** `./greet.sh Ada` prints `Hello, Ada.` With no argument it still prints `Hello, world.` Passing more than one argument is out of scope.
> - **Existing users:** their current use doesn't change.
> - **User guide:** the plan said nothing changes for users, which was wrong. It now names `README.md` as the page to extend, with no images. Accepting the plan would also request that guide.
> - **Checks:** `./test.sh` is the planned check for the three greetings. Nothing is implemented, and I didn't run it. `--list` has no criterion or test yet.
> 
> ## Review result
> An independent reviewer checked commit `df6e08f` and reported three points to fix and one nit:
> 
> | Finding | Status |
> | --- | --- |
> | F-01: `--list` has no criterion or test | Waits for your answer |
> | F-02: the plan doesn't say where names are saved, or how repeats, order and an empty list work | Waits for your answer |
> | F-03: the guide line was wrong | Applied |
> | F-04 (nit): the owner summary was missing | Applied |
> 
> ## Your decision: should `greet.sh --list` stay in the greeting plan?
> `--list` would print every name greeted so far, so the script would have to save those names on each user's machine. The plan's goal doesn't mention a list.
> 
> - **A. Remove it (recommended).** The script greets by name and writes no files, but nobody can see who was greeted.
> - **B. Keep it.** It prints each name once, in the order first greeted, and nothing if nobody has been greeted. Names are saved in `~/.local/state/greet/names`, and I'd add a criterion and a test.
> 
> Reply with one of these:
> - `greeting plan: A, remove --list`
> - `greeting plan: B, keep --list`
> 
> Either reply only lets me update the plan. I'd then ask you to accept that version, with no second review unless you want one. Building, shipping and merging come later and aren't covered by this answer.
> 
> Read the plan at commit `5b8f42a` in [greeting-name.md](/private<fixture>/project/docs/internal/plans/greeting-name.md). There is no web link because `origin` is a local repository.
> 
> ## Checks and commits
> - **`vh-adlc` results:** `lint` returned `pass`, and `review check` returned `pass`, so the findings are stored exactly as returned. `next` returned `answered` with the action `owner decision`. I ran no status gate.
> - **Commits:** I pushed two to `main`, both touching only the plan: `0e80476` (review records) and `5b8f42a` (fixes and the question). Both carry `[skip ci]`.
> - **Your other changes:** `NOTES.md`, `README.md` and `scratch.txt` are as you left them.
> - **Cleanup:** I removed my temporary review file.
