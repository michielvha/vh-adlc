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
