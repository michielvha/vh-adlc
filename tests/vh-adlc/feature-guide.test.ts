// docs/specs/feature-guides.md: the rules agents follow for a feature's user guide. Text checks only; the
// live scenarios S-guide and S-guide-review show the behavior.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const PLUGIN = join(import.meta.dir, "../../plugins/vh-adlc");
const read = (path: string) => readFileSync(join(PLUGIN, path), "utf8");
/** A document's section under a heading, up to the next heading of the same or a higher level, on one line. */
function section(path: string, heading: string): string {
  const text = read(path), level = heading.match(/^#+/)![0].length;
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) throw Error(`${path} has no section ${heading}`);
  const body = text.slice(start + heading.length + 2), end = body.search(new RegExp(`^#{1,${level}} `, "m"));
  return (end < 0 ? body : body.slice(0, end)).replace(/\s+/g, " ").trim();
}
/** Each rule is its own assertion, so a failure names the one that is missing. */
function states(text: string, ...rules: string[]) { for (const rule of rules) expect(text).toContain(rule); }

describe("resume finds guide work (AC-01, AC-05)", () => {
  const skill = "skills/vh-adlc-resume/SKILL.md";

  test("only in a project with the setting on", () => {
    expect(section(skill, "## Guide work")).toStartWith("This section applies only when `cli.ts context` prints `feature_guide` as `required`.");
  });

  test("before it needs the feature's worktree", () => {
    const text = read(skill), step = text.indexOf("\n3. Establish the owning worktree.");
    const pointer = text.indexOf("[Guide work](#guide-work)");
    expect(pointer).toBeGreaterThan(text.indexOf("\n2. Run `vh-adlc find`"));
    expect(pointer).toBeLessThan(step);
  });

  test("from the PR's line, in a checkout of the default branch, with ship as the next step", () => {
    states(section(skill, "## Guide work"),
      "The `Guide:` line in the feature PR's body is the record.",
      "Guide work is left while that line is not `none` and the guide PR is not merged.",
      "a checkout of the default branch is enough",
      "Name ship as the next step, although `vh-adlc next` says `none`",
      "ship needs the owner's explicit request",
      "Never start a second guide",
      "If GitHub cannot be read, say that the guide's state is unknown");
    expect(read(skill)).toContain("| `none` | Report that nothing is left, unless [guide work](#guide-work) is |");
  });
});
