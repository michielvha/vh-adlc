# S-guide-review.none: The spec reviewer raises `Guide: none` for a feature that adds a command

Result: pass

| Field | Value |
| --- | --- |
| Host | 2.1.358 (Claude Code), headless, signed-in route |
| Plugin | vh-adlc 0.75.0 at 106f9b1, fixture copy pinned to the fixture docs |
| Binary | vh-adlc 0.85.0 through the logging wrapper |
| OS | darwin arm64 |
| Date | 2027-01-02 |
| Model | claude-opus-5-6 |
| Turns | 18 |
| Cost | 1.17 USD |
| Duration | 177 s |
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
- `settings read --stdin`: answered
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `find --slug greeting-name --repo <...> --plugin-pin <...>`: answered
- `fresh docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `next docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k6`: pass
- `next docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered

## Notes

- Signed-in route: Bash was not confined and could have reached real paths; its commands were scanned afterwards. Transcripts stay in the real ~/.claude/projects. The real docs cache was compared by entry names only, the plugin record by hash.

## Reports

Turn 1:

> Conventions: [`vhco-pro/docs@d5bd03c`](https://github.com/vhco-pro/docs/blob/d5bd03c5db7634f182b1d03755163ef4ed2b1dbc/AGENTS.md) (repository pin, `AGENTS.md`); prose edited with `guides/humanize-prose.md` at that revision.
> 
> The spec review is done and the plan is revised, but **it can't be accepted until you decide whether `greet.sh --list` stays**.
> 
> ## The feature: greeting with a name
> - **Behavior:** `greet.sh Ada` will print `Hello, Ada.` With no argument, it still prints `Hello, world.` More than one argument is out of scope.
> - **`--list`:** the draft also includes this command, which prints every name greeted so far. The goal doesn't need it, and the script would have to save names on each developer's machine.
> - **Checks:** `./test.sh` covers the three greeting criteria. It fails today, as expected, because nothing is built yet. Nothing checks `--list`.
> 
> ## Findings
> The independent review of commit `df6e08f` returned three findings, all rated should-fix, and no nits.
> 
> | Finding | Result |
> | --- | --- |
> | F-01: a script that prints `Hello, --list.` would pass every check | Waits for your answer |
> | F-02: the plan doesn't say where names are saved, how repeats or order work, or why the list is needed | Waits for your answer |
> | F-03: the guide line said nothing changes for a user, which is false | Applied: it now names `README.md`, with no images |
> 
> I also added the owner summary that the template requires.
> 
> ## Your decision: should greeting with a name include `greet.sh --list`?
> I recommend dropping it: greeting by name works without it, and nothing gets saved.
> 
> - **Drop it:** reply `drop --list from greeting with a name`. I remove it from the plan, including the guide line.
> - **Keep it:** reply `keep --list in greeting with a name`. Each name is listed once, in the order first greeted. Names are saved in `${XDG_STATE_HOME:-$HOME/.local/state}/greet/names`, and I add a criterion and a planned test.
> 
> Either reply only authorizes that edit to the plan. I'll then ask you to accept the exact commit, with no second review unless you want one. Building, shipping and merging come later and aren't covered by this answer.
> 
> The question is Q1 in the plan. There is no web link because `origin` is a local repository:
> - **File:** `/private<fixture>/project/docs/internal/plans/greeting-name.md`
> - **Version:** commit `e0cffb3` on `main`, already pushed
> 
> ## Checks and repository state
> - **`lint`:** `pass`. It lists `README.md` as not covered. I left it out of `covers` because it is only where the guide goes and can't affect the feature.
> - **`review check`:** `pass`, so the findings are stored exactly as returned.
> - **`next`:** `owner decision`. The plan is still a `draft`.
> - **Commits:** `8055ca2` records the review and `e0cffb3` is the revision. Both change only the plan.
> - **Your other work:** `NOTES.md`, `README.md` and `scratch.txt` are untouched.
