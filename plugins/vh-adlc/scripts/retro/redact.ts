import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const REFERENCE = resolve(import.meta.dir, "../../references/retro.md");

export type Pattern = { name: string; expression: RegExp };

// The secret patterns live in references/retro.md. Saved records hold no prose, so nothing is redacted;
// the patterns refuse a record key that has a secret's shape, and the recorded runs check the saved record
// and, except for the name-then-value patterns, the report the owner is shown against them.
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

export function secretShaped(text: string, patterns: Pattern[] = loadPatterns()): boolean {
  return patterns.some(({ expression }) => new RegExp(expression.source, expression.flags).test(text));
}
