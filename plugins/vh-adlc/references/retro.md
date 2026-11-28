# Session retrospective reference

`skills/vh-adlc-retro/SKILL.md` reads this file when it writes, compares and saves a report.
`scripts/retro/cli.ts` reads the secret patterns below; the skill never redacts by hand.

## Report

Write the report in Markdown. Open with the report folder, whether this is a first run, and the
earlier reports `history` excluded or skipped, each by file name. Then list the candidates in the
order the skill gives. For each candidate give:

- severity (`high`, `medium` or `low`) and status (`new`, `recurring`, `fix-not-held` or `covered`);
- category;
- evidence: a short quote with the tool call or message it came from and that turn's position in the
  conversation (for example "call 31", counting messages and tool calls from the start), or a file and
  line when the evidence is only in a file;
- home: the file the change belongs in, and its home class;
- the exact change;
- history: the earlier report files the candidate matched, or "none";
- for a covered or fix-not-held candidate, the covering rule's file and line and why it did not hold;
- for a review-standards candidate, this note: "The implementation reviewer reads no standards file,
  so this rule reaches the implementer and spec reviews only."

End the report with one fenced block in this shape:

````markdown
```retro-report
format: 1
candidates:
  - key: "navigation:repository:settings-file-pointer"
    category: "navigation"
    home: "AGENTS.md"
    home_class: "repository"
    severity: "medium"
    status: "new"
    recurs: []
    summary: "Point to the settings file from AGENTS.md"
```
````

Every candidate has exactly these eight fields.

| Field | Values |
| --- | --- |
| `key` | `<category>:<home_class>:<slug>`, the slug in lowercase kebab case |
| `category` | `navigation`, `deterministic-checks`, `review-standards`, `instructions`, `tool-economy` or `information-access` |
| `home` | The file or location the change belongs in |
| `home_class` | `vh-adlc`, `repository` or `user` |
| `severity` | `high`, `medium` or `low` |
| `status` | `new`, `recurring`, `fix-not-held` or `covered` |
| `recurs` | The file names of the earlier reports the candidate matched; empty when none |
| `summary` | One line |

`save` refuses a block that does not parse, has a `format` other than 1, misses a field, adds one,
or uses a value outside this table. Correct the draft and save again.

## History

Run `bun scripts/retro/cli.ts history --repo .`, adding `--exclude <report name>` for every report a
retro run saved earlier in this conversation; it works out the report folder itself. It returns the excluded reports, the reports it skipped because their block is
newer or does not parse, and every other report's candidates, each with its report's file name.

Compare each new candidate only with returned candidates of the same category and home class. When
one is the same problem, put its report's file name in `recurs` and reuse its slug. Then set the
status as the skill says.

## Secret patterns

`save` applies these patterns in order, before it parses or writes anything. A pattern with a
`secret` group replaces only that group; any other pattern replaces its whole match. Each
replacement is `<REDACTED>`. No pattern matches the marker itself, so saving a saved report changes
nothing. Each line holds a name, the regular expression flags and the expression.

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
