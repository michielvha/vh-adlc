# Redaction of transcript.jsonl.gz

`transcript.jsonl.gz` is not the untouched original. On 2026-12-23 the Codex account and user identifiers on line 1, once
each, were replaced with synthetic values: `creator_account_id` is now `00000000-0000-4000-8000-000000000003` and
`creator_user_id` is `user-synthetic`. Nothing else in the transcript changed. Recompressing the file also dropped
the original file name and time from its gzip header.

| | Before | After |
| --- | --- | --- |
| SHA-256 of `transcript.jsonl.gz` | `8812697086f2eec2048e8b977777ed8757833bf6e343e0049853803b27765245` | `663fae0e6393854a70fb669a11c6878974f057801641617e8f3eb35040338523` |
| SHA-256 of the unpacked transcript | `cf0257690e0f038d8f1ad577b5f059c36196a01c50f789699195c98c5696d3bb` | `91fa66715db68b0a3e9623c461be635ad2ec9fabc31ecf4d864221fd6da154fc` |
| Git blob of `transcript.jsonl.gz` | `e9b0007cb7dfa0d3c56981c6b2223ba8152a0a0b` | `67840aaeb62640582f185f21666279b42ce79fe6` |
