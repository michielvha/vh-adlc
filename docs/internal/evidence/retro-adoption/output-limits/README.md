# How much command output each host hands the model

Measured on 2026-11-28 on one Mac (macOS, Darwin 25.6.0, arm64), for
[retro adoption tracking](../../../../specs/retro-adoption.md) (#220). One call per host and model.

## Method

`gen.ts` prints one line of JSON of about the size asked for, each row carrying a number, and
`"complete":true` as the last field. `measure.py <host>` has the host run it at each size and counts the
row numbers in what the host returned to the model: Claude Code's stream tool results, and the
function-call outputs in Codex's own session log. `measure62.py` is the same script edited to the two
larger sizes and `-m gpt-6.2-sol`. `model.py` and `model62.py` read the model from Codex's session log.
The scripts are the ones that ran, unchanged. The prompt told the model to set no output limit.
`BASH_MAX_OUTPUT_LENGTH` and `tool_output_token_limit` were not set.

## Results

Rows received, out of the rows printed:

| Bytes printed | Claude Code 2.1.332, claude-opus-5-5 | Codex CLI 0.172.0, gpt-6.1-sol | Codex CLI 0.172.0, gpt-6.2-sol |
| --- | --- | --- | --- |
| 3,972 | 27 of 27 | 27 of 27 | not run |
| 7,914 | 54 of 54 | 54 of 54 | not run |
| 15,955 | 109 of 109 | 109 of 109 | not run |
| 23,893 | 163 of 163 | 163 of 163 | not run |
| 31,978 | 14 of 218; rows 15 to 218 and the end missing | 218 of 218 | 218 of 218 |
| 63,877 | 14 of 435; rows 15 to 435 and the end missing | 242 of 435; rows missing between 122 and 314, end present | 272 of 435; rows missing between 138 and 300, end present |

"Missing between" gives the first and last missing row. For Codex the counts, 193 and 163 missing rows,
equal the length of those ranges, so each gap is one block.

## Limits

- One run each. There is no exact limit here, and the two Codex models kept different amounts.
- Only these default settings were tested. A setting can lower a limit, and a model can choose its own
  output limit or print part of a result; neither was tested.
- gpt-6.2-sol passed on only the command's `.output`, gpt-6.1-sol the whole result object.
- The raw host streams are not kept: they hold session details. These results can be repeated, not
  rechecked from the original output.
