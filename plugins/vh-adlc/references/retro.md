# Session retrospective reference

`skills/vh-adlc-retro/SKILL.md` reads this file when it writes, compares and saves a retrospective, and when
it records or shows what became of its proposals. The
report is shown to the owner in the conversation and never saved; `save` stores only a structured record
of machine fields (owner decision 2026-11-28, "101 b").

## Report

Write the report in Markdown and show it in full. Open with the knowledge line `references/loop.md`
requires, then the report folder, whether this is a first
run, the earlier reports `history` excluded or skipped, each by file name, and any user-level memory or
instruction file the host did not load, or loaded only in part. Then list the candidates in the order
the skill gives. For each candidate give:

- its key (`<category>:<home_class>:<slug>`), severity (`high`, `medium` or `low`) and status (`new`,
  `recurring`, `fix-not-held` or `covered`);
- category;
- evidence: a short description or quote with the tool call or message it came from and that turn's
  position in the conversation (for example "call 31", counting messages and tool calls from the
  start), or a file and line when the evidence is only in a file. Never quote a credential value;
  describe it instead;
- home: the file the change belongs in, and its home class;
- the exact change;
- history: the earlier report files the candidate matched, or "none";
- for a covered or fix-not-held candidate, the covering rule's file and line and why it did not hold;
- for a review-standards candidate, this note: "The implementation reviewer reads no standards file,
  so this rule reaches the implementer and spec reviews only."

## Record

After showing the report, save one record through `save`, in this shape:

```json
{
  "format": 2,
  "candidates": [
    {
      "key": "navigation:repository:settings-file-pointer",
      "category": "navigation",
      "home_class": "repository",
      "severity": "medium",
      "status": "new",
      "recurs": []
    }
  ]
}
```

Every candidate has exactly these six fields, each from a fixed set:

| Field | Values |
| --- | --- |
| `key` | `<category>:<home_class>:<slug>`, the slug in lowercase kebab case, at most 120 characters, and not shaped like a secret |
| `category` | `navigation`, `deterministic-checks`, `review-standards`, `instructions`, `tool-economy` or `information-access` |
| `home_class` | `vh-adlc`, `repository` or `user` |
| `severity` | `high`, `medium` or `low` |
| `status` | `new`, `recurring`, `fix-not-held` or `covered` |
| `recurs` | The names of the earlier reports the candidate matched, as `history` printed them; empty when none |

`save` refuses a record that is not this JSON, has a `format` other than 2, misses a field, adds one, or
uses a value outside this table; its reason names the field, never the value. It writes the record in
canonical form as `<UTC time>-<6 hex>.json`, owner-only. Correct the record and save again.

## History

Run `bun scripts/retro/cli.ts history --repo .`, adding `--exclude <report name>` for every report a
retro run saved earlier in this conversation; it works out the report folder itself. It reads records
(`.json`) and the legacy Markdown reports earlier versions saved (`.md`), from which it takes only the
machine fields of their `retro-report` block. It returns the excluded reports, the reports it skipped
because they are newer or cannot be read, and every other report's candidates, each with its report's
file name. It never returns saved prose.

Compare each new candidate only with returned candidates of the same category and home class. When
one is the same problem, put its report's file name in `recurs` and reuse its slug; when several
matching reports use different slugs, reuse the slug of the most recent one, by the time in its name,
with the name that sorts last winning a tie, and list all their names. Then set the
status as the skill says.

`save` reports `unconfirmed` when the record is visible but its name may not survive a crash. It is saved
under that name: never save it again.

## Adoption events

`adopt` writes one file per decision, `<SHA-256 of the key, 64 hex>-<six-digit sequence>.adoption.json`,
owner-only, and never changes or removes one. The highest sequence decides. An event holds:

```json
{
  "format": 1,
  "key": "navigation:repository:settings-file-pointer",
  "report": "2026-11-20T09-40-00Z-c0ffee.json",
  "state": "applied",
  "at": "2026-11-28T17:45:42.123Z"
}
```

`report` is the latest valid report when the event was written. An entry that is not exactly such a file, is
readable by others, has another format or is a link is skipped. While it is the highest entry for its key, that key is
"latest entry unreadable" and cannot be decided.

Run `bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'` with one JSON object on standard input. A plan
request has a null `folder` and `confirm`, and 1 to 20 decisions with distinct keys:

```json
{
  "folder": null,
  "decisions": [{ "key": "navigation:repository:settings-file-pointer", "state": "applied" }],
  "confirm": null
}
```

It writes nothing and prints `status` `plan`, the `folder`, the `decisions` and a `confirm` value. Each decision
gains `after`, the key's highest sequence; `current`, its state now; and `source`, the latest valid report
that lists it. The write sends `folder`, `decisions` and `confirm` back exactly as printed. The confirm value
shows that a request agrees with itself and this folder; only the owner's yes makes it one to send.

A request refused as a whole has `status` `refused`, a `code` and a `reason`, and wrote nothing:

| Code | Meaning |
| --- | --- |
| `input` | The request is outside this format, holds a key no record may hold, or its plan would be too long |
| `folder` | The report folder is missing, or `history` would refuse it |
| `confirm` | A write that is not one plan of this folder, whole and as printed |
| `unlisted` | A plan for a key no valid report lists |
| `unreadable` | A plan for a key whose latest entry is unreadable |

Any other write has `status` `done` and `results`, one per decision in order:

| Status | Meaning |
| --- | --- |
| `saved` | Recorded, in the file `event` names |
| `unchanged` | That decision was already recorded at that place |
| `unconfirmed` | The event is visible but may not survive a crash |
| `unsaved` | Nothing was recorded, for the `reason` given |
| `refused` | Nothing was recorded: `unlisted` or `unreadable` as above, `conflict` when another decision, `current`, came since the plan, or `changed` when the planned state or source no longer holds |

A `warning` says that the temporary file `temporary` names was left in the report folder.

## Usefulness

`bun scripts/retro/cli.ts usefulness --repo .`, adding `--exclude <report name>` as for `history`, only
reads. It prints at most 8,000 bytes:

| Field | Content |
| --- | --- |
| `totals` | Keys, proposed, applied, declined, latest entry unreadable, valid and skipped reports, skipped events |
| `counts` | Proposed, applied and declined per category and home class |
| `eligible`, `proposals` | How many proposals can be decided, and the newest 20, each with its `number`, `key` and `source`, the latest report outside `--exclude` that lists it |
| `unreadable` | Up to five keys whose latest entry is unreadable, each with its last readable decision or null |
| `decisions` | The ten latest decisions, by the clock when they were written; an applied one with `retros_since`, the valid reports after its event's report, and `recurred`, how many of those list it as `recurring` or `fix-not-held`, with up to three of them in `recurred_in` |
| `skipped` | Up to five names of skipped reports and events |

Each `_left_out` field says how many entries its part left out.

## Secret patterns

Saved records hold no prose, so nothing is redacted. `save` refuses a record key that one of these
patterns matches, and `adopt` a request key. The recorded runs check the saved record against all of them and the report shown to
the owner against all but `header`, `keyvalue` and `bearer`, since a report may describe a credential in
its own words; a planted value is found literally. Each line holds a name, the regular expression flags and the expression.

```retro-patterns
pem g -----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----
header gi \b(?:Proxy-Authorization|Authorization|Set-Cookie|Cookie)"?[ \t]*:[ \t]*(?:``+ ?|`)?(?<secret>(?![ \t`*]|<REDACTED>|"<REDACTED>")(?:"(?:[^"\\\r\n]|\\.)*"|[^\r\n"`]+))
bearer gi \bBearer[ \t]+(?<secret>(?!<REDACTED>)[A-Za-z0-9._~+/=-]{16,})
url g \b[A-Za-z][A-Za-z0-9+.-]*://[^\s:/@]+:(?<secret>(?!<REDACTED>)[^\s@/]+)@
aws g \b(?:AKIA|ASIA)[A-Z0-9]{16}\b
github g \b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}
slack g \bxox[abposr]-[A-Za-z0-9-]+
sk g \bsk-[A-Za-z0-9_-]{20,}
jwt g \beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+
keyvalue gi [A-Za-z0-9_.-]*(?:password|passwd|secret|token|api_key|apikey|private_key|credential)[A-Za-z0-9_.-]*"?[ \t]*[:=][ \t]*(?:``+ ?|`)?(?<secret>(?![*`]|<REDACTED>|"<REDACTED>"|'<REDACTED>')(?:"(?:[^"\\\r\n]|\\.)*"|'(?:[^'\\\r\n]|\\.)*'|[^\s"',;}`]+))
```
