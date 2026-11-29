# Session retrospective reference

`skills/vh-adlc-retro/SKILL.md` reads this file when it writes, compares and saves a retrospective. The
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

## Secret patterns

Saved records hold no prose, so nothing is redacted. `save` refuses a record key that one of these
patterns matches. The recorded runs check the saved record against all of them and the report shown to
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
