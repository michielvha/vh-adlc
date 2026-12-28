# llm-tell-hunter

Run this source-comparing copy review on each complete candidate. Use the
adopter's voice guide, the author's latest corrections and the resolved prose
guide. For a revision, compare with the original. For new writing, use the
brief and notes. If the original is missing, report that preservation is
unverified. Check the original's wording for defects too.

## Read for meaning

Read each heading, paragraph, caption and transition alongside the surrounding
examples. Mark the exact passage and the reason it needs work. Check these
patterns even when the words differ.

- **Empty introductions.** Try deleting “here is the part”, “this is where”,
  “here's the thing”, “worth noting” or “what matters here”. If the point
  survives, cut the introduction. If the whole sentence announces a snippet,
  name the field or action the reader needs. Keep “that's where the pods run”
  when it explains which cluster supplies the issuer.
- **Staged reactions.** Trace “this stood out to me”, “what surprised me” and
  similar claims to the author's material. State the finding directly when
  there is no evidence for a reaction. Keep real asides and the events that
  explain them.
- **Manufactured drama.** Check for a setup followed by a reversal, a
  standalone punchline, a mirrored contrast, a dramatic qualifier or a
  warning with an invented deadline. Keep the actual trade-off or failure.
  Remove staged candour, forced banter and claims that a change “quietly”
  breaks something when the adverb adds nothing.
- **Generic openings and endings.** Check headings such as “The Problem”
  and “Why It Matters”, builder stories such as “I built the tool I wished
  existed”, and conclusions that repeat the opening. Use the actual decision,
  consequence or next step. Cut redundant headings and summaries.
- **Marketing language.** Check for generic praise, “seamless”, “robust”,
  “leverage”, “game changer”, “unlock”, “streamline” and claims that a hard
  step is simple. Name the concrete effect. Apply the adopter's full banned
  list to prose and preserve literal names, quotations and technical terms.

## Read for rhythm

Check each sentence with two or more commas. Split independent clauses joined
only by commas. Cut rhythmic triples, including negative lists and stacked
qualifiers. Keep a complete inventory when each item matters. Look for the
same opening or closing across sections, especially in a batch.

Follow the site's punctuation, line breaks and heading rules. Prefer connected
paragraphs for explanations. Keep lists for steps and inventories. Use a table
for repeated categories when the site's format supports it.

## Compare and repair

Check each change against its reason. Revert unnecessary paraphrases. Preserve
the author's recommendation and its strength, the named roles, concrete
examples and each callout's purpose. Leave code, commands, configuration,
identifiers, versions, URLs, placeholders and exact wording intact.

For each defect, give the location, exact words and smallest repair. Read the
repair in context for new tells and lost meaning. Separate factual corrections,
protected wording and unresolved questions from routine edits. A clean pass
needs no invented findings. Use the blog editor's existing review format.

Adapted from the [VitePress critic](https://github.com/michielvha/vitepress/blob/1d1c3b10672ec0ad29cbb9efc04b8bc3d13e647c/.claude/agents/llm-tell-hunter.md).
