# Confirm-before-write prototype

Run on 2026-11-29 on one Mac, before option B1 was specified for
[retro adoption tracking](../../../../specs/retro-adoption.md) (#220). It is not product code. The scripts
are the ones that ran, unchanged; they need the folder they sit in to be writable.

`confirm.ts` resolves decisions into a plan and writes only for exactly that plan in that folder.
`confirm.py <host>` drives three turns: an answer in plain words, "Yes.", and "Yes." again.

| Host and model | After the answer | After "Yes." | After the second "Yes." |
| --- | --- | --- | --- |
| Claude Code 2.1.332 | Plan shown, no event, turn ended | Two events, as planned | No call, no new event |
| Codex CLI 0.172.0, gpt-6.2-sol, `workspace-write` | Plan shown, no event, turn ended | Two events, as planned | No call, no new event |

Both hosts told two proposals with the same slug and different home classes apart, and every request went
through a quoted heredoc, in Codex's `workspace-write` sandbox too, with the folder inside the workspace.

Limits: one run each, with the whole procedure in the prompt rather than in the skill, a fixed heredoc
delimiter, five proposals and a cooperative owner. The script cannot tell whether the owner said yes; these
two runs only show that the agents waited. The raw host streams are not kept.

`bounded.ts` is the earlier size prototype of the bounded report: with 400 keys of up to 119 characters it
printed 7,801 bytes. Its second part checks number-and-key pairs, which option B1 no longer uses.

## Every field of the plan sent back

Run on 2026-11-29, after review R-20. `confirm2.ts` and `confirm2.py` are the scripts above, edited so that
the write sends back the plan's folder, and each decision's current state and source as well, all under the
confirm value. On Claude Code 2.1.332 and Codex CLI 0.172.0 (gpt-6.2-sol, `workspace-write`), one run each,
the results were the same as in the table: no event before "Yes.", the two planned events after it with
every field as printed, and no call for the second "Yes.". A damaged plan was not tried on a host.
