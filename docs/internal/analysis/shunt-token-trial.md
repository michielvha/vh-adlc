---
issue: https://github.com/michielvha/vh-adlc/issues/80
---

# Shunt bulk-read trial

Keep targeted reads as the default. The two trials on 10 and 11 December 2026 showed limited savings on the primary model compared with targeted reads. Delegation increased total input, took longer, and lost details needed to act on the findings.

## Results

| Workload and method | Primary input tokens | Worker input tokens | Total input tokens | Wall time |
| --- | ---: | ---: | ---: | ---: |
| Synthetic CI logs, full reads | 106,915 | 0 | 106,915 | 9.4 s |
| Synthetic CI logs, targeted reads | 36,874 | 0 | 36,874 | 8.2 s |
| Synthetic CI logs, Shunt | 36,349 | 102,814 | 139,163 | 17.1 s |
| Published docs investigation, full reads | 43,530 | 0 | 43,530 | 26.7 s |
| Published docs investigation, targeted reads | 24,591 | 0 | 24,591 | 32.8 s |
| Published docs investigation, Shunt | 19,415 | 41,466 | 60,881 | 53.4 s |

CI token counts sum two 987-line synthetic logs. Wall time is the mean per log. The cases covered a cached receipt for a different commit and a shallow checkout with a missing default-branch ref. All three methods found both causes. The Shunt answer omitted the exact Git ref to fetch in one case. Against targeted `rg` reads, the primary input saved was 525 tokens, or 1.4%.

The docs trial ran each method once on five published vh-adlc documents at [`b4860062`](https://github.com/michielvha/vh-adlc/commit/b48600628141c70146e4752574936b5cc7fd7e35). It asked how to consolidate stale docs-audit PRs and when to close the originals. All three chose the correct operation. The Shunt answer omitted the exact approval record in `approval.yaml` and the instruction to repeat `close` with the same run directory. Both direct reads preserved those details. Delegation saved 21% on primary input compared with targeted sections and used 2.5 times the total input. [Publication approval](https://github.com/michielvha/vh-adlc/blob/b48600628141c70146e4752574936b5cc7fd7e35/plugins/vh-adlc/references/docs-drift-review.md#L39-L53) · [Closure procedure](https://github.com/michielvha/vh-adlc/blob/b48600628141c70146e4752574936b5cc7fd7e35/plugins/vh-adlc/references/docs-drift.md#L213-L246)

## Method and limits

Both trials used Spotify's bulk-read script at the linked revision. A local adapter sent the worker request to Codex `gpt-6-luna` in place of AiKA. The primary model was Codex `gpt-6.2-sol` in every arm. For the targeted docs arm, the investigator picked sections using search and headings. Wall time covers the measured model calls and delegation overhead. It excludes the manual excerpt selection. The token table includes cached input. The sample covers two synthetic logs and one question over real docs. Live Portal performance and billing remain unmeasured. [Pinned Shunt source](https://github.com/spotify/portal-ai-plugins/tree/aa252eb21df5bbf32b0beb45f84a2c03341ccad8/plugins/shunt)
