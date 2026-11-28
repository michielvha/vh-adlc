import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const MARKER = "<REDACTED>";
const REFERENCE = resolve(import.meta.dir, "../../references/retro.md");

export type Pattern = { name: string; expression: RegExp };

// The patterns live in references/retro.md so the redactor and its checks read one list.
export function loadPatterns(path = REFERENCE): Pattern[] {
  const fenced = /```retro-patterns\n([\s\S]*?)\n```/.exec(readFileSync(path, "utf8"));
  if (!fenced) throw Error(`${path} has no retro-patterns block`);
  return fenced[1].split("\n").filter((line) => line.trim() !== "").map((line) => {
    const match = /^(\S+) (\S+) (.+)$/.exec(line);
    if (!match) throw Error(`malformed secret pattern line: ${line}`);
    const [, name, flags, source] = match;
    if (!flags.includes("g")) throw Error(`secret pattern ${name} must be global`);
    return { name, expression: new RegExp(source, flags) };
  });
}

// The header and key names whose value is a secret, as in the header and keyvalue patterns.
const LABEL = /(?:\b(?:Proxy-Authorization|Authorization|Set-Cookie|Cookie)|[A-Za-z0-9_.-]*(?:password|passwd|secret|token|api_key|apikey|private_key|credential)[A-Za-z0-9_.-]*)"?\s*[:=]\s*$/i;

// Inline code spans, as CommonMark reads them: a run of backticks, content and a run of the same length.
// A fence (three or more backticks starting a line) opens a code block, not a span, and a blank line ends
// a paragraph, so neither is treated as a span. CommonMark renders a line ending inside a span as a
// space, so the content is rewritten that way; that lets the patterns see a value split over two lines,
// and a value padded with spaces (R-20 F-01).
function redactSpans(text: string, patterns: Pattern[]): string {
  return text.replace(/(?<!`)(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (span: string, ticks: string, content: string, offset: number) => {
    const lineStart = text.lastIndexOf("\n", offset - 1) + 1;
    if (ticks.length >= 3 && text.slice(lineStart, offset).trim() === "") return span;
    if (/\n[ \t]*\n/.test(content)) return span;
    const flat = content.replace(/\r?\n/g, " ");
    // A span that directly follows a header or key name is that label's value, whatever it holds.
    if (LABEL.test(text.slice(Math.max(0, offset - 80), offset)) && flat.trim() !== MARKER) return `${ticks}${MARKER}${ticks}`;
    const redacted = applyPatterns(flat, patterns);
    return redacted === flat && flat === content ? span : `${ticks}${redacted}${ticks}`;
  });
}

export function redact(text: string, patterns: Pattern[] = loadPatterns()): string {
  return applyPatterns(redactSpans(text, patterns), patterns);
}

function applyPatterns(text: string, patterns: Pattern[]): string {
  let result = text;
  for (const { expression } of patterns) {
    result = result.replace(expression, (whole: string, ...rest: unknown[]) => {
      const groups = rest.at(-1);
      const secret = typeof groups === "object" && groups !== null ? (groups as Record<string, string | undefined>).secret : undefined;
      if (secret === undefined) return MARKER;
      const at = whole.lastIndexOf(secret);
      return whole.slice(0, at) + MARKER + whole.slice(at + secret.length);
    });
  }
  return result;
}
