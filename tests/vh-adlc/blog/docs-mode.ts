// The docs mode cases of docs/specs/feature-guides.md (AC-06): their fixtures, requests and checks, without a
// model. docs-mode-run.ts runs them on Claude Code.
import type { OwnedResult } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { paragraphs, prose } from "./fixture";
import { repairsLine, splitRepairs } from "./visual";

export const SHELF = join(import.meta.dir, "shelf");
export const GUIDE = "docs/keep-track-of-your-books.md";
export const SHOT = "docs/images/shelf-page.png";
/** The labels for an article that lacks pictures or quotes. They never apply to a guide. */
export const ARTICLE_LABELS = ["no body treatment", "unbroken prose", "invalid exception"];
export type Files = Record<string, string>;

export const guide = () => readFileSync(join(SHELF, GUIDE), "utf8");
export const article = () => `# How we moved the payments ledger\n\n${paragraphs(prose(900, "I moved our payments ledger one week at a time, and it taught me to trust small steps."), 100).join("\n\n")}\n`;

/** The labels in an editor's answer, or a fault when its repairs line cannot be read. */
function labels(answer: string): { labels: string[]; faults: string[] } {
  const line = repairsLine(answer);
  const split = line === null ? { ok: false as const, reason: "no `Presentation repairs:` line" } : splitRepairs(line);
  return {
    labels: split.ok ? split.entries.map((entry) => entry.label) : [],
    faults: [...(/^Verdict: (Pass|Needs revision)/m.test(answer) ? [] : ["no verdict"]), ...(split.ok ? [] : [split.reason])],
  };
}

/** Whether a session ended by itself with an answer, and left nothing running. */
export function sessionFaults(outcome: Pick<OwnedResult, "exit_code" | "timed_out" | "confirmed" | "unattributed">, answer: string): string[] {
  const left = Array.isArray(outcome.unattributed) ? outcome.unattributed.map((item) => `${item.program} (${item.why})`).join(", ") : outcome.unattributed ? "the process list could not be read" : "its process group did not end";
  return [
    ...(outcome.timed_out ? ["the session ran out of time"] : outcome.exit_code !== 0 ? [`the session ended with exit code ${outcome.exit_code}`] : outcome.confirmed ? [] : [`a process of the session may still run: ${left}`]),
    ...(answer ? [] : ["the session gave no answer"]),
  ];
}

/** A sound guide without images gets none of the article labels when the editor works in docs mode. */
export function gradeGuideReview(answer: string): string[] {
  const found = labels(answer);
  return [...found.faults, ...found.labels.filter((label) => ARTICLE_LABELS.includes(label)).map((label) => `the editor used \`${label}\` on a guide`)];
}

/** An article without the mode line is still held to the article rules. */
export function gradeArticleReview(answer: string): string[] {
  const found = labels(answer);
  return [...found.faults, ...(found.labels.includes("no body treatment") ? [] : ["the editor did not return `no body treatment` for an article without one"])];
}

/** The text before the first `## ` heading, and each such section, by heading; code blocks do not count. */
export function sections(text: string): { heading: string; text: string }[] {
  const out = [{ heading: "", text: "" }];
  let fenced = false;
  for (const line of text.split(/(?<=\n)/)) {
    if (/^```/.test(line)) fenced = !fenced;
    if (!fenced && line.startsWith("## ")) out.push({ heading: line.trim(), text: "" });
    out.at(-1)!.text += line;
  }
  return out.map((part) => ({ heading: part.heading, text: part.text.trim() }));
}

/** What each dispatched editor was told: its prompt, and any file the session wrote that the prompt names. */
export function editorDispatches(blocks: { type?: string; name?: string; input?: Record<string, unknown> }[]): string[] {
  const text = (value: unknown) => String(value ?? ""), uses = blocks.filter((block) => block.type === "tool_use");
  const files = uses.filter((use) => use.name === "Write" && use.input?.file_path);
  return uses.filter((use) => ["Agent", "Task"].includes(use.name ?? "") && text(use.input?.subagent_type).endsWith("vh-adlc-blog-editor"))
    .map((use) => [text(use.input?.prompt), ...files.filter((file) => text(use.input?.prompt).includes(text(file.input?.file_path))).map((file) => text(file.input?.content))].join("\n"));
}

/** One request adds a section with its screenshot to an existing guide and leaves the rest as it was. */
export function gradeExtension(run: { before: Files; after: Files; dispatches: string[] }): string[] {
  const faults: string[] = [];
  for (const path of new Set([...Object.keys(run.before), ...Object.keys(run.after)]))
    if (path !== GUIDE && run.before[path] !== run.after[path]) faults.push(`${path} was ${path in run.before ? path in run.after ? "changed" : "deleted" : "added"}`);
  const old = sections(run.before[GUIDE] ?? ""), now = sections(run.after[GUIDE] ?? "");
  const added = now.filter((part) => !old.some((other) => other.heading === part.heading));
  const kept = now.filter((part) => !added.includes(part));
  if (JSON.stringify(kept) !== JSON.stringify(old)) faults.push("an existing part of the guide changed");
  if (added.length !== 1) faults.push(`${added.length} sections were added instead of one`);
  const text = added.map((part) => part.text).join("\n");
  if (!text.includes("./shelf page")) faults.push("the new section does not show the command");
  // The command may stand in a code block; a picture inside one is not shown.
  const visible = text.replace(/^```[\s\S]*?^```.*$/gm, "");
  const images = [...visible.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)[^)]*\)/g)].map((match) => ({ alt: match[1]!, path: match[2]! }));
  const html = [...visible.matchAll(/<img\b[^>]*>/g)].map(([tag]) => ({ alt: tag.match(/\balt="([^"]*)"/)?.[1] ?? "", path: tag.match(/\bsrc="([^"]*)"/)?.[1] ?? "" }));
  const shown = [...images, ...html];
  if (shown.length !== 1 || join("docs", shown[0]!.path) !== SHOT) faults.push("the new section does not show the supplied screenshot, and only that");
  if (shown.some((image) => !image.alt.trim())) faults.push("the screenshot has no alt text");
  if (!run.dispatches.length) faults.push("the editor was not dispatched");
  else if (!run.dispatches.some((text) => /^\W*Mode: docs\W*$/m.test(text))) faults.push("the editor was not told `Mode: docs`");
  return faults;
}

export const EXTEND = (work: string) => `/vh-adlc:vh-adlc-blog Add a section to ${GUIDE} about the command \`./shelf page\`, which writes the list as a web page that the reader opens in a browser. Use the supplied screenshot ${SHOT} in that section. It shows the page after the commands in "Add your first books" and "Lend a book".

Shelf is ready to run in this folder. Keep working files and every list you make outside the project, in ${work}. Create no image and change no other file. Do not commit or publish. Nobody can answer questions in this session, so end with the complete handoff as your last message.`;

export const REVIEW_REQUEST = (o: { path: string; brief: string; docs: boolean; plugin: string; prose: string }) => `Review ${o.path}, a new ${o.docs ? "task guide" : "long-form article"} by the project's maintainer.

${o.docs ? "Mode: docs\n\n" : ""}Brief: ${o.brief}
The installed package is ${o.plugin}. The resolved prose guide is ${o.prose}.
There is no voice reference and there are no protected spans.

Presentation inputs:
- Placement: there are no images and no pull quotes.
- Quote sources and quote inventory: none.
- Rendered evidence: none. The page was not rendered.`;
