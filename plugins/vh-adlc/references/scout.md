# Source records

`vh-adlc-scout` keeps what it learned from each outside source in one Markdown file, a source record.
This page holds the record's format, the helper's commands and the privacy rules.

## Where records live

A repository joins with one line in its root `AGENTS.md`:

```markdown
Research sources: docs/research/sources/
```

The helper writes the index to the file beside that folder, here `docs/research/sources.md`. A
repository that generates its own indexes adds a second line, and its command replaces the helper's index:

```markdown
Research sources index: `node scripts/build-docs-index.js`
```

`find` and `publish` read both lines from the default branch on the origin. `index` reads them from the
files in front of it.

## Verdicts

| Verdict | Description starts with | Meaning |
| --- | --- | --- |
| `have` | Already have it | The project does this now, or an issue or spec already covers it. Link to it. |
| `better` | Better than ours | The source shows a better way to do something the project does or needs, with evidence good enough to propose it. |
| `try` | Try it first | It could help, and only a trial on our own work can tell. |
| `no` | No | It does not fit, costs more than it gives, or takes something away from the product. Say why, and what would change the answer if anything would. |
| `open` | Open | The source could not be read, or an older entry never recorded a verdict. |

An issue or spec covers an idea when it already holds what the source adds. When an open issue still has to
try or decide the idea and the source brings facts it lacks, the verdict is `try` or `better`, and the
proposal is a comment with those facts on that issue.

A record with several ideas takes the first that applies of `better`, `try`, `have`, `no`.

## The record

The file is named `source-<slug>.md`. The slug comes from the title, in lowercase letters, digits and
hyphens.

```markdown
---
title: "Semantic Gravity Fields"
description: "No: it helps only when we host our own models. Look again if that starts."
verdict: "no"
received: "2026-12-14"
urls:
  - https://arxiv.org/abs/2612.17084v1
follow_ups: []
---
```

| Field | Rule |
| --- | --- |
| `title` | Name of the source, unique in the folder. Choose one that still fits after an `open` source has been read. No brackets, code marks, issue reference or address, because it becomes a commit message. |
| `description` | One line of at most 200 characters: the words for the verdict, a colon and the reason. No double quote, backslash or pipe. |
| `verdict` | One of the five above. |
| `received` | The date the source came in. |
| `urls` | Every address of the source: the post, short links and the original, without tracking parameters. `[]` for a screenshot with no known address. |
| `follow_ups` | Links to issues, or repository paths of specs, that carry an idea further. |
| `anchors` | Only on entries moved from an older list: the old heading's anchor. |

Add the fields a repository's own documentation rules ask for; the helper keeps fields it does not know.

The body is short and in your own words:

- what the source is, with author, date, version and license;
- what was not read;
- each idea with its verdict, reason and evidence;
- the proposals, with the owner's answer.

A record that covers several sources gives each its own paragraph or table row with its own reason,
because `find` returns that passage.

## Commands

Run `bun scripts/scout/cli.ts <command> --repo <checkout>`. Every command prints JSON.

| Command | Use |
| --- | --- |
| `find --url '<link>'` or `find --words '<words>'` | Search all records on the default branch. A match has the path, verdict, description, follow-ups, up to three matching passages and the record's `blob`. Read one record in full with `git cat-file blob <blob>`. |
| `index [--check]` | Check every record and write the index. `--check` writes nothing and fails when the index is out of date. |
| `publish --record <file>` | Commit one record with the index, check the commit for private information and push it. |

Write the record file in the project's temp root, outside the checkout. `publish` works in its own
temporary worktree and leaves the user's checkout and branch alone. That is one short checkout and no
fan-out, so it needs no capacity check from `references/loop.md`: on a full disk it answers `failed` and
the record file stays. Its options:

| Option | When |
| --- | --- |
| `--replaces <blob>` | You update a record. Give the `blob` that `find` or the last `publish` printed for the version you started from. |
| `--join` | The owner said yes to joining. The commit then also adds the `Research sources:` line. |
| `--confirm-names` | You read every entry under `names` and none refers to the private repository. |
| `--skip-ci` | The repository's delivery rules allow a CI skip marker for these paths. |

What `publish` answers:

| `status` | What to do |
| --- | --- |
| `published` | Done. Mention files under `left_out` in the report: the index command changed them, and they were not committed. |
| `side-branch` | The default branch refuses direct pushes, so the record is on the branch it names. Report the branch. Open no pull request. |
| `conflict` | Another run changed the same record, and that version stands. Merge your text into it, then publish with `--replaces` and the `current` value. Ask the owner only when the verdicts disagree. |
| `refused` | Private information at the lines under `findings`. Reword them and publish again. |
| `confirm-names` | Each entry under `names` gives a line and the private repository's name it holds. Reword it, or use `--confirm-names` when the word means something else. |
| `not-joined` | Nothing was written. Offer to join in the run's question. |
| `not-pushed`, `failed` | Report the reason and the path of the record file, and keep that file. |

## Private information

A public repository receives nothing private through a record. `publish` asks GitHub whether the
repository is public and treats every answer but private as public. It refuses:

- secrets and email addresses;
- a link with a user name, or with a query parameter other than `v`, `id`, `p` or a tracking name.
  Signed download links carry their key there. Remove the parameter; when the link does not open without
  it, leave the link out and name the source in words;
- in a public repository, the name or link of a repository that is private for the current account,
  unless a tracked file on the default branch already names it.

The secret patterns also match harmless prose such as a colon after "token". Reword the line.

The rest depends on you, because no pattern can see it. In a public repository:

- Name people only as the source itself publishes them, and call the owner "the owner".
- Leave out the chat, clients, colleagues and private projects.
- Give a source that is itself private no record, such as a client document or a page that only people
  with the link can open. Say so in the report.
