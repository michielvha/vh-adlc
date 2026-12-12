// The ship operation asks for another implementation review only when `vh-adlc fresh` reports the
// current one stale (docs/specs/version-only-freshness.md, AC-07).
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SHIP = join(import.meta.dir, "../../plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md");
const OLD = "A fix under `covers` makes the implementation review stale.";

function section(text: string, heading: string): string {
  const start = text.indexOf(`## ${heading}\n`);
  if (start < 0) return "";
  const next = text.indexOf("\n## ", start + 1);
  return next < 0 ? text.slice(start) : text.slice(start, next);
}
const sentences = (text: string) => text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-Z`])/);
const asksFresh = (text: string) =>
  sentences(section(text, "Make the feature shippable")).some(s => s.includes("vh-adlc fresh") && s.includes("reports the implementation review stale"))
  && !text.replace(/\s+/g, " ").includes(OLD);

test("the pattern accepts the planned sentence and rejects today's step", () => {
  expect(asksFresh("## Make the feature shippable\n\n1. Obtain a new review only when `vh-adlc fresh` reports the implementation review stale.\n")).toBe(true);
  expect(asksFresh(`## Make the feature shippable\n\n1. **Doc impact.** ${OLD} Obtain a fresh one in this run.\n`)).toBe(false);
  expect(asksFresh("## Other\n\nObtain a new review only when `vh-adlc fresh` reports the implementation review stale.\n")).toBe(false);
});

test("the ship skill asks fresh before another implementation review", () => {
  expect(asksFresh(readFileSync(SHIP, "utf8"))).toBe(true);
});
