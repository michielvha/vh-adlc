---
name: vh-adlc-blog
description: Draft, revise or review public-facing product copy and articles using project evidence and the adopter's voice. Use for launch announcements, forum posts, community replies, public install and recovery guides, support instructions and social drafts, and for a requested discoverability review of an article. Rehearse the actions readers are asked to take. Drafting only.
---

# vh-adlc-blog

Use `references/blog.md` for the writer and promotion procedure. The plugin root
is two directories above this skill, and the referenced paths start there.

Resolve the verified binary with `scripts/ensure-vh-adlc.sh` through Bash, then
request `conventions/documentation.md`, `conventions/feature-documents.md` and
`guides/humanize-prose.md` with `knowledge`, using the plugin pin in `knowledge.md`.
Read the resolved pages and report the revision. Use the feature loop's knowledge
failure handling; article authoring itself needs no software feature document.

Input is a writing brief, existing copy, editorial request or
`promote <project or article>`. A natural request for product copy selects this
procedure without the command name. Before handing off public-facing copy,
follow the reader rehearsal in `references/blog.md`. For task guides, use its
short path and real UI screenshot checks. Read the adopter's instructions before
writing. For a new long-form article, complete the visual reading pass in
`references/blog.md`, including for nontechnical stories; revisions follow its
three revision kinds. Publication remains subject to `references/authority.md`.
Name hosted items in your report to the owner as `references/loop.md` step 5 says.

Write a guide, tutorial or reference page in docs mode, as Write a task guide in `references/blog.md`
says. In docs mode the visual reading pass, the three revision kinds and the handoff's line for each
placed treatment do not apply.

Check the rendered page on desktop and phone in each theme the site supports.
When rendering is unavailable, the handoff says `Rendered checks: unverified, <reason>`
and names the missing assets; a Markdown-only inspection is never called a rendered review.

For an article, the handoff names each treatment placed on its own line with the point it serves.
Every handoff quotes every entry of the editor's last `Presentation repairs` line, marked
`applied` or `open`, as `references/blog.md` shows; a summary never replaces them.

When the request or the adopter's instructions ask for discoverability or content SEO
on an article, also run Article discoverability in `references/blog.md` and give the
editor the opt-in and the reader questions. A `promote` request can ask for several
drafts from one article; follow Promote mode there for the set and any shortage.

Run `references/llm-tell-hunter.md` on all copy, including reviews and
promotion drafts. Require the editor to run it independently. Follow
Check the prose in `references/blog.md` for the final pass and handoff.

Dispatch the prose and presentation editor at `agents/vh-adlc-blog-editor.agent.md`
without parent history, as `references/blog.md` says, with the original or source
notes, candidate, source-position inventory, edit reasons, voice references,
protected content and the Presentation inputs in `references/blog.md`.
The editor's role differs from the feature reviewer: it reviews articles, not lifecycle gates.

For task guides, also give the editor the rehearsal results and actual screenshots
with their source and intended placements.
