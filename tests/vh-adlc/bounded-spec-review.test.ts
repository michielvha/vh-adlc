// The five limits on what a spec review raises and the author's check before it
// (docs/internal/maintenance/bounded-spec-review.md). Each guard matches the text inside the section its
// reader follows, with whitespace collapsed because prose wraps at any word.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const plugin = resolve(import.meta.dir, "../../plugins/vh-adlc");
const read = (path: string) => readFileSync(join(plugin, path), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");
/** The text from a heading to the next heading of the same or a higher level. */
function section(text: string, heading: string): string {
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) throw Error(`missing: ${heading}`);
  const level = heading.indexOf(" ");
  const next = text.slice(start + heading.length + 1).search(new RegExp(`\n#{2,${level}} `));
  return flat(next < 0 ? text.slice(start) : text.slice(start, start + heading.length + 1 + next));
}

const reviewer = read("agents/vh-adlc-reviewer.agent.md");
const spec = read("skills/vh-adlc-spec/SKILL.md");

describe("what a spec review raises", () => {
  const rules = section(reviewer, "### What a spec review raises");

  test("applies in both modes and over the mode sections", () => {
    expect(rules).toContain("Apply this section in both spec review modes when the resolved `conventions/feature-documents.md` contains `A spec review is one advisory pass.` or names the product profile as the context for severity");
    expect(rules).toContain("over the mode sections below and over that page, which still decides the record format");
  });

  test("a re-review checks the fixes and what changed, and nothing else below the always-blocking defects", () => {
    expect(rules).toContain("First, that the fix for each finding of the previous spec review holds");
    expect(rules).toContain("an always-blocking defect that is still there, whatever its rating and even behind a stated limit or Deferred entry");
    expect(rules).toContain("introduced no false statement and no contradiction with the rest of the document");
    expect(rules).toContain("On text and behavior that did not change, raise only an always-blocking defect.");
    expect(section(reviewer, "### The advisory spec review")).not.toContain("whatever scope the dispatch names");
  });

  test("failure paths are limited to the four harms, and any other path is one nit with a stated limit", () => {
    expect(rules).toContain("only where the path reaches authorization, a credential or secret, the tenant boundary, data loss or the feature's stated goal");
    expect(rules).toContain("Any other path is at most one `nit` whose `PROPOSAL` is a stated limit, `Not handled: <the case>, <why>`, never a mechanism, a criterion or a proof.");
  });

  test("proof findings answer one of two questions", () => {
    expect(rules).toContain("can a correct implementation fail it, and can a wrong one pass it. Raise a finding only for a yes");
  });

  test("format is out of the brief", () => {
    expect(rules).toContain("Return no finding about whether `covers` is complete, about frontmatter, or about the shape of the Review Log, its rows or its records.");
  });

  test("top severity is kept for the always-blocking defects and unmeetable criteria, and facts come first", () => {
    expect(rules).toContain("Keep it for an always-blocking defect and for a criterion or proof that a correct implementation cannot meet");
    expect(rules).toContain("Spend your reads on the claims a reader or implementer acts on");
  });

  test("the implementation review keeps its depth", () => {
    expect(section(reviewer, "## An implementation review")).toContain("An implementation review keeps its full depth on every pass.");
  });
});

describe("the author's check before each review", () => {
  const before = section(spec, "## Before each review");

  test("sweeps every location of a changed rule, then runs the format checks the reviewer leaves out", () => {
    expect(before).toContain("Do this before every spec review and before you ask for acceptance.");
    expect(before).toContain("search the whole document for every place that states it");
    expect(before).toContain("Run `vh-adlc lint <doc>` and fix what it reports until its result is `pass`.");
    expect(before).toContain("`data.uncovered_paths`");
  });

  test("both review modes point at it before the commit under review, and the advisory revision runs it again", () => {
    const step = "1. Do [Before each review](#before-each-review), then commit the document";
    expect(section(spec, "### Advisory review")).toContain(step);
    expect(section(spec, "### Advisory review")).toContain("Do [Before each review](#before-each-review) again on the revision.");
    expect(section(spec, "### Review under an older convention")).toContain(step);
  });

  test("the review after a normative revision is scoped", () => {
    expect(section(spec, "### Advisory review")).toContain("It checks the earlier fixes and the diff `review-scope` computes, not the whole document again.");
  });
});
