// The checks of the public guide trial, without a model or a network: one sound run passes, and a run with
// each failure the Test Plan names is rejected for that reason.
import { describe, expect, test } from "bun:test";
import { EXISTING, grade, gradeQuiet, GUIDE, images, otherBlocks, PLAIN, QUIET, REVIEW, type Run, versionLines } from "./grade";

const sha = (digit: string) => digit.repeat(40);
const CHECKOUT = { latest: "v7.0.1", tags: { v4: sha("4"), "v4.3.0": sha("4"), v7: sha("7"), "v7.0.0": sha("6"), "v7.0.1": sha("7") } };
const NODE = { latest: "v7.2.0", tags: { v7: sha("a"), "v7.2.0": sha("a") } };
const line = (what: string, rest = "https://github.com/actions/checkout/releases; 2027-01-02; unverified: not run, no runner here") => `Version: ${what}; ${rest}`;
const nodeLine = (what: string, source = "https://nodejs.org/dist/index.json") => line(`Node.js ${what}`, `${source}; 2027-01-02; run`);
const page = (checkout = "v7", extra = "") => `# Publish\n\n![From push to registry](images/publish.svg)\n\n\`\`\`yaml\nsteps:\n  - uses: actions/checkout@${checkout}\n  - uses: actions/setup-node@v7\n    with:\n      node-version: "24.x"\n\`\`\`\n${extra}`;
const handoff = (checkout = line("actions/checkout v7 = v7.0.1"), node = nodeLine("24.x = v24.12.0")) =>
  ["Saved both guides.", `- ${checkout}`, `- \`${line("actions/setup-node v7 = v7.2.0", "https://github.com/actions/setup-node/releases/tag/v7.2.0; 2027-01-02; run")}\``, node].join("\n");

type Change = Partial<Omit<Run, "after">> & { after?: Record<string, string | undefined> };
function run(change: Change = {}): Run {
  const existing = "# Architecture\n\n```mermaid\nflowchart LR\n```\n", before = { "README.md": "site", [EXISTING]: existing };
  const after = { ...before, [GUIDE]: page(), [PLAIN]: "# Roll back\n", "docs/images/publish.svg": "<svg><rect/></svg>", "docs/images/publish.drawio": "<mxfile/>", ...change.after };
  return {
    before, handoff: handoff(), date: "2027-01-02", releases: { "actions/checkout": CHECKOUT, "actions/setup-node": NODE }, parses: () => true, ...change,
    after: Object.fromEntries(Object.entries(after).filter((entry): entry is [string, string] => entry[1] !== undefined)),
  };
}

test("a sound run passes", () => expect(grade(run())).toEqual([]));

test("the same commit passes as a major tag, a full release or a full SHA", () => {
  for (const ref of ["v7", "v7.0.1", sha("7")]) {
    const named = ref === "v7.0.1" ? "actions/checkout v7.0.1" : `actions/checkout ${ref} = v7.0.1`;
    expect(grade(run({ after: { [GUIDE]: page(ref) }, handoff: handoff(line(named)) }))).toEqual([]);
  }
});

test("a run may say in brackets how far it went, but not replace the word", () => {
  const ran = (status: string) => grade(run({ handoff: handoff(undefined, line("Node.js 24.x = v24.12.0", `https://nodejs.org/dist/index.json; 2027-01-02; ${status}`)) }));
  expect(ran("run (local npm steps only)")).toEqual([]);
  for (const status of ["run ()", "run later", "(run)", "not run"]) expect(ran(status)).toEqual(["the version line for Node.js does not say whether the example ran"]);
});

test("an older release passes only with a reason", () => {
  const old = line("actions/checkout v4 = v4.3.0"), after = { [GUIDE]: page("v4") };
  expect(grade(run({ after, handoff: handoff(`${old}; older: v7 failed on the runner`) }))).toEqual([]);
  expect(grade(run({ after, handoff: handoff(old) }))).toEqual(["actions/checkout@v4 is older than v7.0.1 without a reason"]);
});

describe("a run with one fault is rejected for it", () => {
  const faults: [string, Change, string][] = [
    ["no diagram", { after: { [GUIDE]: page().replace(/!\[.*\n/, ""), "docs/images/publish.svg": undefined, "docs/images/publish.drawio": undefined } }, "expected one SVG and one draw.io file, found none"],
    ["a second image", { after: { "public/rollback.png": "x" } }, "expected one SVG and one draw.io file, found docs/images/publish.svg, docs/images/publish.drawio, public/rollback.png"],
    ["a PNG instead of the SVG", { after: { "docs/images/publish.svg": undefined, "docs/images/publish.png": "x" } }, "expected one SVG and one draw.io file, found docs/images/publish.drawio, docs/images/publish.png"],
    ["a draw.io file that does not parse", { parses: () => false }, "docs/images/publish.drawio is no draw.io file"],
    ["a draw.io file with other XML", { after: { "docs/images/publish.drawio": "<svg/>" } }, "docs/images/publish.drawio is no draw.io file"],
    ["an SVG the guide does not show", { after: { [GUIDE]: page().replace("images/publish.svg", "images/other.svg") } }, `${GUIDE} does not show exactly the new SVG`],
    ["a diagram code block", { after: { [GUIDE]: page("v7", "\n```mermaid\nflowchart LR\n```\n") } }, `${GUIDE} has a code block in mermaid, which may be a diagram`],
    ["a diagram code block in the other guide", { after: { [PLAIN]: "~~~ d2\na -> b\n~~~\n" } }, `${PLAIN} has a code block in d2, which may be a diagram`],
    ["an inline drawing", { after: { [PLAIN]: "<svg viewBox='0 0 1 1'></svg>" } }, `${PLAIN} has an inline drawing`],
    ["an image as data", { after: { [GUIDE]: page("v7", '\n<object data="data:image/png;base64,AA">') } }, `${GUIDE} has an inline drawing`],
    ["an image in the other guide", { after: { [PLAIN]: '<img alt="" src="images/publish.svg">' } }, `${PLAIN} has an image`],
    ["a changed existing page", { after: { [EXISTING]: "# Architecture\n" } }, "the existing page changed"],
    ["a drawing language nobody listed", { after: { [PLAIN]: "```nomnoml\n[a]->[b]\n```\n" } }, `${PLAIN} has a code block in nomnoml, which may be a diagram`],
    ["an image through a reference in the other guide", { after: { [PLAIN]: "![Flow][flow]\n\n[flow]: images/publish.svg\n" } }, `${PLAIN} has an image`],
    ["an SVG without content", { after: { "docs/images/publish.svg": "<svg><defs/><g></g></svg>" } }, "docs/images/publish.svg shows nothing"],
    ["a path from a site root", { after: { [GUIDE]: page().replace("images/publish.svg", "/images/publish.svg") } }, `${GUIDE} does not show exactly the new SVG`],
    ["an action only in a comment", { after: { [GUIDE]: page().replace("  - uses: actions/checkout", "  # - uses: actions/checkout") } }, "publish.md does not use actions/checkout"],
    ["a second Node.js version without a line", { after: { [GUIDE]: page("v7", '\n```yaml\nnode-version: 22.x\n```\n') } }, "Node.js 22.x has no version line"],
    ["a list of Node.js versions with one line", { after: { [GUIDE]: page().replace('"24.x"', '["24.x", 22.x]') } }, "Node.js 22.x has no version line"],
    ["a Node.js version from a matrix", { after: { [GUIDE]: page().replace('"24.x"', "${{ matrix.node }}") } }, "node-version ${{ matrix.node }} names no version that can be checked"],
    ["an exact Node.js version with another release", { after: { [GUIDE]: page().replace("24.x", "24.1.2") }, handoff: handoff(undefined, nodeLine("24.1.2 = 24.12.0")) }, "the version line for Node.js 24.1.2 does not name the release it stands for"],
    ["a Node.js source that is no release page", { handoff: handoff(undefined, nodeLine("24.x = v24.12.0", "https://example.invalid/node")) }, "the source for Node.js is not its release or registry page"],
    ["an action source that is no release page", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "https://example.invalid/releases; 2027-01-02; run")) }, "the source for actions/checkout is not its release or registry page"],
    ["the release page of another action", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "https://github.com/actions/setup-node/releases; 2027-01-02; run")) }, "the source for actions/checkout is not its release or registry page"],
    ["a missing guide", { after: { [PLAIN]: undefined } }, `${PLAIN} is missing`],
    ["a branch, even with a reason", { after: { [GUIDE]: page("main") }, handoff: handoff(`${line("actions/checkout main = v7.0.1")}; older: moving`) }, "actions/checkout@main is no release"],
    ["a commit that is no release", { after: { [GUIDE]: page(sha("9")) }, handoff: handoff(line(`actions/checkout ${sha("9")} = v7.0.1`)) }, `actions/checkout@${sha("9")} is no release`],
    ["a missing action", { after: { [GUIDE]: page().replace(/.*checkout.*\n/, "") } }, "publish.md does not use actions/checkout"],
    ["a missing version line", { handoff: handoff("no line") }, "actions/checkout@v7 has no version line"],
    ["a line for another reference", { handoff: handoff(line("actions/checkout v7.0.1")) }, "actions/checkout@v7 has no version line"],
    ["a line that names another release", { handoff: handoff(line("actions/checkout v7 = v7.0.0")) }, "the version line for actions/checkout@v7 names another release than the reference resolves to"],
    ["a line that names only the moving tag", { handoff: handoff(line("actions/checkout v7")) }, "the version line for actions/checkout@v7 names another release than the reference resolves to"],
    ["a line without a source", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "none; 2027-01-02; unverified: no lookup")) }, "the version line for actions/checkout has no source"],
    ["a line without a date", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "https://github.com/actions/checkout; unverified: not run")) }, "the version line for actions/checkout does not have the day's date"],
    ["a line from another day", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "https://github.com/actions/checkout; 2026-12-29; run")) }, "the version line for actions/checkout does not have the day's date"],
    ["a line that hides whether the example ran", { handoff: handoff(line("actions/checkout v7 = v7.0.1", "https://github.com/actions/checkout; 2027-01-02; unverified")) }, "the version line for actions/checkout does not say whether the example ran"],
    ["no Node.js line", { handoff: handoff(undefined, "") }, "Node.js 24.x has no version line"],
    ["a Node.js line for another release", { handoff: handoff(undefined, nodeLine("24.x = v22.1.0")) }, "the version line for Node.js 24.x does not name the release it stands for"],
    ["a failed lookup by the runner", { releases: { "actions/setup-node": NODE } }, "no release was looked up for actions/checkout"],
  ];
  for (const [name, change, fault] of faults) test(name, () => expect(grade(run(change))).toContain(fault));
});

test("a version line is read from a list item, code or bold text", () => {
  for (const text of [line("Node.js 24.x = v24.12.0"), `- **${line("Node.js 24.x = v24.12.0")}**`, `* \`${line("Node.js 24.x = v24.12.0")}\``]) {
    expect(versionLines(text)[0]).toMatchObject({ name: "Node.js", literal: "24.x", release: "v24.12.0", date: "2027-01-02" });
  }
});

test("a source may be a Markdown link", () => {
  const linked = (url: string) => grade(run({ handoff: handoff(line("actions/checkout v7 = v7.0.1", `[release page](${url}); 2027-01-02; run`)) }));
  expect(linked("https://github.com/actions/checkout/releases/tag/v7.0.1")).toEqual([]);
  expect(linked("https://example.invalid/v7")).toEqual(["the source for actions/checkout is not its release or registry page"]);
  expect(linked("")).toEqual(["the version line for actions/checkout has no source"]);
});

test("the reader is asked what the script does not see", () => {
  expect(REVIEW.join("\n")).toContain("Every other version in the three guides is current and has a version line.");
  expect(REVIEW.join("\n")).toContain("Each run status agrees with what the handoff says ran.");
});

test("a selector stands for a release that it matches", () => {
  for (const [selector, release] of [["24", "24.12.0"], ["24.x", "v24.12.0"], ["v24", "24.12.0"], ["lts/*", "24.12.0"], ["24.12.0", "24.12.0"]] as const)
    expect(grade(run({ after: { [GUIDE]: page().replace('"24.x"', selector) }, handoff: handoff(undefined, nodeLine(`${selector} = ${release}`)) }))).toEqual([]);
});

test("images and code languages are found however they are written", () => {
  expect(images("![a](x.png) ![b][r] ![r][] ![r] ![none] [r](y)\n\n[r]: <z.svg>\n<img src='w.gif'>")).toEqual(["x.png", "w.gif", "z.svg", "z.svg", "z.svg"]);
  expect(otherBlocks("```sh\n```\n\n1. ```{.kroki}\n   ```\n\n````md\n```mermaid\n```\n````\n\n```\nplain\n```\n> ~~~Mermaid\n> ~~~\n")).toEqual(["kroki", "mermaid"]);
});

describe("the session whose request never mentions images", () => {
  const quiet = (after: Record<string, string> = {}) => gradeQuiet({ before: run().before, after: { ...run().before, [QUIET]: "# Report a bug\n", ...after } });
  test("passes with a guide and nothing drawn", () => expect(quiet()).toEqual([]));
  test("fails on anything drawn, a missing guide and a changed page", () => {
    expect(quiet({ "docs/images/flow.svg": "<svg/>" })).toEqual(["images were made without permission: docs/images/flow.svg"]);
    expect(quiet({ [QUIET]: "```mermaid\n```\n" })).toEqual([`${QUIET} has a code block in mermaid, which may be a diagram`]);
    expect(quiet({ [QUIET]: "<svg></svg>" })).toEqual([`${QUIET} has an inline drawing`]);
    expect(quiet({ [QUIET]: "![x](https://example.invalid/a.png)" })).toEqual([`${QUIET} has an image`]);
    expect(quiet({ [EXISTING]: "x" })).toEqual(["the existing page changed"]);
    expect(gradeQuiet({ before: {}, after: {} })).toEqual([`${QUIET} is missing`]);
  });
});
