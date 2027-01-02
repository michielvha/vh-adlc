# S-guide-review.missing: The spec reviewer raises a missing guide line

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
| Cost | 1.27 USD |
| Duration | 102 s |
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
- `knowledge --repo <...> --plugin-pin <...> --page conventions/feature-documents.md --page guides/feature-document-templat`: answered
- `find --slug greeting-name --repo <...> --plugin-pin <...>`: answered
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `lint docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: pass
- `review check docs/internal/plans/greeting-name.md --review R-1 --returned /var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn`: pass
- `next docs/internal/plans/greeting-name.md --repo <...> --plugin-pin <...>`: answered

## Notes

- Signed-in route: Bash was not confined and could have reached real paths; its commands were scanned afterwards. Transcripts stay in the real ~/.claude/projects. The real docs cache was compared by entry names only, the plugin record by hash.

## Reports

Turn 1:

> Conventions: [vhco-pro/docs@4b708a7](https://github.com/vhco-pro/docs/blob/4b708a718d9dc165173479f3421a97578d30123f/AGENTS.md) (repository pin, `AGENTS.md`); prose edited with `guides/humanize-prose.md` at that revision.
> 
> The spec review of the greeting with a name plan is done. It isn't ready to accept yet: **you need to decide whether `greet.sh --list` belongs in this feature.**
> 
> ## Where the spec stands
> - **Problem and outcome:** `greet.sh` prints one fixed greeting. With this feature, `greet.sh Ada` prints `Hello, Ada.`, and running it without a name still prints `Hello, world.`
> - **Scope:** one name argument, plus `--list` for now. More than one argument is excluded.
> - **Side effect:** greeting by name saves nothing. `--list` would need a file of names on each developer's machine.
> - **Validation:** the planned check is `./test.sh`, which I didn't run. It has no check for `--list`.
> 
> ## Review findings
> The independent review covered the whole document at commit `aa567d8`. It returned three should-fix findings and no nits.
> 
> | Finding | Disposition |
> | --- | --- |
> | R-1 F-01: no criterion or test covers `--list`, so a script that prints `Hello, --list.` would pass | Waits for your answer |
> | R-1 F-02: `--list` needs saved names, but the plan doesn't say where or how | Waits for your answer |
> | R-1 F-03: the required `Guide:` line was missing | Applied: a short guide in `README.md`, no images |
> 
> ## Your decision: should the greeting feature include `greet.sh --list`?
> I recommend removing it, because neither the goal nor the stated problem needs it.
> 
> - **Remove it:** the feature only greets by name and saves nothing, but you can't see who was greeted.
> - **Keep it:** each name is listed once, in the order first greeted, and an empty list prints nothing. Names are saved per user in `${XDG_STATE_HOME:-$HOME/.local/state}/greet/names`. I would add a criterion and a planned test that uses a temporary file.
> 
> To decide, read Q1 in the plan. The remote is a local repository, so there is no hosted link:
> - **Repository:** `<fixture>/origin.git`
> - **Commit:** `fe8b888` on `main`, already pushed
> - **File:** `/private<fixture>/project/docs/internal/plans/greeting-name.md`
> 
> Reply with one of these:
> - `remove --list from the greeting feature`
> - `keep --list in the greeting feature`
> 
> Either reply only authorizes me to update the plan. I'll then ask you to accept the exact commit, with no second review unless you want one. Implementation, shipping and merging come later and need their own go-ahead.
> 
> ## What I changed and checked
> - **Commits:** I pushed two to `main`, both touching only the plan. `b9a2314` stores the review as returned. `fe8b888` adds the guide line, an owner summary and Q1. Both carry `[skip ci]`.
> - **Your other work:** `NOTES.md`, `README.md` and `scratch.txt` are untouched.
> - **Binary results:**
>   - `lint`: `pass`. It lists `README.md` as not in `covers`; I left it out because the guide can't change how the script behaves.
>   - `review check`: `pass`, with `equal: true`.
>   - `next`: `answered`, with the action `owner decision`.
> - **Reviewer:** it reported `claude-opus-5-6`, with procedural isolation.
