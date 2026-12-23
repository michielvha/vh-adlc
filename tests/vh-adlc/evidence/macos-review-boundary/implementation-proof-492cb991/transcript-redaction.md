# Redaction of transcript.jsonl.gz

`transcript.jsonl.gz` is not the untouched original. On 2026-12-23 a personal address, which appeared twice in recorded
`git log` output, was replaced with `owner@example.invalid`. A second change on the same day replaced the Codex account
and user identifiers on line 1, once each, with synthetic values: `creator_account_id` is now
`00000000-0000-4000-8000-000000000003` and `creator_user_id` is `user-synthetic`. Nothing else in the transcript
changed. Recompressing the file also dropped the original file name and time from
its gzip header.

| | Before | After the address | After the identifiers |
| --- | --- | --- | --- |
| SHA-256 of `transcript.jsonl.gz` | `8b9802a14716032574f0b318db8f5173e538a5c5b261e957e9fdaa1f6b601584` | `6d90272a865b141c9e2298cc5da5d355f090f4740da549ebc95f44c49b8871de` | `2d9714727a13366f53326c07b908264ea5e2947b23796761e1b3845ee20c2b0e` |
| SHA-256 of the unpacked transcript | `8dcd9201698acbf0313e1e67a271b2f55aa8c0472d1c18b64c32e0f41bdfec55` | `acad74e4e0f33723b7f2c308133654086f8f4ce1d786fbd2c1728100a0a4d790` | `7848793d606fd36709872f564b7c6de306ffca29435c9c9562330688064e207b` |
| Git blob of `transcript.jsonl.gz` | `275cb3908a1f955ec9b357e53f2a8d1cc1fbe26c` | `5f3ca22ca96997afa222cf3a2264116bc85586a4` | `fd658d72c7539931d26febf1a4b8e1da51948bab` |

`state-before.txt.gz` and `state-after.txt.gz` in `../implementation-review-bc2af4d5/` still list the earlier Git blob.
They record the repository as it was at commit `bc2af4d5`, so they were left as they are.
