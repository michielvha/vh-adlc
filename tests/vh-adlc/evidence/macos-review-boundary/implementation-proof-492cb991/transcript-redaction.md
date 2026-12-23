# Redaction of transcript.jsonl.gz

`transcript.jsonl.gz` is not the untouched original. On 2026-12-23 a personal address, which appeared twice in recorded
`git log` output, was replaced with `owner@example.invalid`. Nothing else in the transcript changed.

| | Before | After |
| --- | --- | --- |
| SHA-256 of `transcript.jsonl.gz` | `8b9802a14716032574f0b318db8f5173e538a5c5b261e957e9fdaa1f6b601584` | `6d90272a865b141c9e2298cc5da5d355f090f4740da549ebc95f44c49b8871de` |
| SHA-256 of the unpacked transcript | `8dcd9201698acbf0313e1e67a271b2f55aa8c0472d1c18b64c32e0f41bdfec55` | `acad74e4e0f33723b7f2c308133654086f8f4ce1d786fbd2c1728100a0a4d790` |
| Git blob of `transcript.jsonl.gz` | `275cb3908a1f955ec9b357e53f2a8d1cc1fbe26c` | `5f3ca22ca96997afa222cf3a2264116bc85586a4` |

`state-before.txt.gz` and `state-after.txt.gz` in `../implementation-review-bc2af4d5/` still list the earlier Git blob.
They record the repository as it was at commit `bc2af4d5`, so they were left as they are.
