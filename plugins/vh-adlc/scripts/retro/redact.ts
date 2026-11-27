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

export function redact(text: string, patterns: Pattern[] = loadPatterns()): string {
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
