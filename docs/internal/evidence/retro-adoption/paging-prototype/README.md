# Paging prototype

Run on 2026-11-29 on one Mac, before the paged design was specified for
[retro adoption tracking](../../../../specs/retro-adoption.md) (#220). It is not product code.

`proto.ts` prints pages of at most 8,000 bytes with a two-character code on every row, gives the next page
only for the codes of the page before, and prints a ticket after the last page. The scripts are the ones
that ran, unchanged.

## Simulated cuts

`bun proto.ts selftest` removes every contiguous block of rows, short of a whole page, from every page and
sends the remaining codes as the proof.

| Keys | Pages | Largest page in bytes | Cuts tried | Cuts that verified |
| --- | --- | --- | --- | --- |
| 0 | 1 | 953 | 27 | 0 |
| 10 | 1 | 4,073 | 152 | 0 |
| 24 | 2 | 7,727 | 436 | 0 |
| 60 | 3 | 7,854 | 933 | 0 |
| 200 | 8 | 7,888 | 3,128 | 0 |

This covers missing rows only. It doesn't cover a changed value inside a row that is present.

## One walk per host, 60 keys, three pages

| Host and model | Result |
| --- | --- |
| Claude Code 2.1.332, claude-opus-5-5 | Four requests, none refused, the right ticket |
| Codex CLI 0.172.0, gpt-6.2-sol, read-only sandbox | Four answered requests, none refused, the right ticket |

In the Codex run:

- it set `max_output_tokens` to 5,000 or 6,000 itself, and the pages still arrived whole;
- it wrote each proof as a literal in its request, so no script extracted the codes;
- its first three attempts, through a heredoc, printed no page, and it then sent the JSON through a
  terminal session. The sandbox was read-only. The cause was not diagnosed and `workspace-write` was not
  tried.

One run each, so this shows the walk is possible, not how often it succeeds. The raw host streams are not
kept.

## Check value on each key row

Run on 2026-11-29, after review R-17. `check.ts` gives each key row the first four hex digits of the
SHA-256 of `key:` and its key, removes every contiguous piece of the row's text, and keeps the results
that still parse and still hold the row's number and code. The 11 keys were chosen so that cutting one can
spell another.

| Check value placed | Cuts | Still parse with number and code | Show another listed key | Accepted by the check |
| --- | --- | --- | --- | --- |
| At the row's start | 78,877 | 20,167 | 24 | 0 |
| At its end | 78,877 | 20,167 | 27 | 0 |
| Half at each end | 95,455 | 23,543 | 27 | 0 |

The script also cuts across two neighbouring rows. Its `check_matches_the_key_shown` count is of keys shown
with their own check value, so those keys are intact; it is not a count of wrong keys. The script does not
judge which number, state or sequence is shown beside an intact key.

Four digits give 65,536 values; among 200 sample keys, 198 were distinct. With the check value, folders of
24, 60 and 200 keys took 2, 3 and 8 pages, the largest 7,793 bytes. No host was run for this part.
