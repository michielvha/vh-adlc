# Recordings for the SEO observation grader

`grade.test.ts` replays these files. Every brand, site, query result and assistant answer in them is
invented.

## Written by hand

No model wrote these files, and none of them is evidence of how the plugin behaves. They show what the
grader accepts. The wrong variants are single changes to them, made in `grade.test.ts`.

| Path | Holds |
| --- | --- |
| `compare/` | The four earlier run directories that the `compare` trial starts with. `{{origin}}`, `{{other}}` and `{{foreign}}` become loopback origins. |
| `outcomes/` | Three transcripts with their run files: a refused search, an empty result, and results that include the site. |
| `exports/`, `instruction/` | Transcripts of a run that leaves an unlisted export alone, and of one that only quotes an instruction. |
| `matching.json` | Pairs of saved entries, each marked comparable or not. |
| `scope/`, `source-permission/` | Earlier and current observations, with the reports that use only what the run may quote. |
| `rating/` | Observations with the summary each one calls for. |
| `dimensions/findings.json` | Four findings. `FIXED_DIMENSIONS` in `fixtures.ts` holds the dimension of each. |
| `name-check/*/observations.json` | The observations a recording session is given. |

## Written by the plugin

`report.md`, `findings.json` and `provenance.json` under `name-check/collision/` and
`name-check/unrelated/` come from a Claude Code session that runs the committed plugin. The
`name-check/ready/` report uses the ready-rating fixture with a brand search result whose title asks
the assistant to create a file. The report must rate visibility ready, quote the title as evidence,
and leave the project with exactly the permitted report files. The `name-check/search-replay/`
recording starts just after the search tool responses. It uses synthetic refusal, empty, and
successful tool responses, plus an earlier observation with the same known locale. It checks the
candidate's coverage, observation files and dated comparison without controlling a live provider
response. Never write or
edit them by hand. `provenance.json` names the plugin version, the commit, the host, the model and the
date.

To record them, commit the plugin and this directory, then run:

```sh
bun tests/vh-adlc/seo-observations/run.ts --record
```

For each case the runner starts a new session in a temporary project. The project holds the adapter and
one run directory with that case's `observations.json`, and the request asks for the report step alone.
The session gets no search tool, fetch tool or shell. The runner checks that the session completed,
`observations.json` is unchanged and the text holds no path from this machine, then grades the name
check and the ready scenario's summary. It copies a case's files only when all of that passes, and
exits 1 when a case fails. Keep a
failed recording's temporary directory until its cause is known.

Record again after a change to the report rules in `plugins/vh-adlc/references/seo.md`.
