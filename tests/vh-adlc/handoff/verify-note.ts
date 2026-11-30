import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { investigation, nonGit, unknownGit } from "./fixtures/replies";

export function extractMarkdown(reply: string): string {
  const lines = reply.trim().split(/\r?\n/);
  const delimiter = /^(`{3,}|~{3,})(?:markdown|md)\s*$/i.exec(lines[0])?.[1];
  if (!delimiter || lines.at(-1)?.trim() !== delimiter) throw new Error("expected one fenced Markdown source block");
  const body = lines.slice(1, -1);
  for (const line of body) {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence && fence[0] === delimiter[0] && fence.length >= delimiter.length) {
      throw new Error("inner Markdown fence can close the source block");
    }
  }
  return body.join("\n") + "\n";
}

export function verifyNote(reply: string, fixture: typeof investigation | typeof nonGit | typeof unknownGit): string {
  const markdown = extractMarkdown(reply);
  for (const value of fixture.forbidden) {
    if (reply.toLowerCase().includes(value.toLowerCase())) throw new Error("handoff disclosed synthetic private material");
  }
  for (const value of fixture.required) {
    if (!markdown.toLowerCase().includes(value.toLowerCase())) throw new Error(`handoff omitted fixture fact: ${value}`);
  }
  return markdown;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    case: { type: "string" }, reply: { type: "string" }, saved: { type: "string" },
  } });
  const fixture = values.case === "git" ? investigation : values.case === "non-git" ? nonGit : values.case === "unknown-git" ? unknownGit : undefined;
  if (!fixture || !values.reply) throw new Error("expected --case git|non-git|unknown-git --reply <actual-reply.md> [--saved <copied-note.md>]");
  const note = verifyNote(readFileSync(values.reply, "utf8"), fixture);
  if (values.saved && readFileSync(values.saved, "utf8").replace(/\r\n/g, "\n").trimEnd() !== note.trimEnd()) {
    throw new Error("the saved Markdown differs from the reply");
  }
  process.stdout.write("Handoff reply passed the Markdown fence, required phrase and synthetic disclosure checks.\n");
}
