// The checks of the public guide trial, without a model or a network: one sound run passes, and a run with
// each failure the Test Plan names is rejected for that reason.
import { describe, expect, test } from "bun:test";
import { EXISTING, grade, GUIDE, PLAIN, type Run, versionLines } from "./grade";

const sha = (digit: string) => digit.repeat(40);
const CHECKOUT = { latest: "v7.0.1", tags: { v4: sha("4"), "v4.3.0": sha("4"), v7: sha("7"), "v7.0.0": sha("6"), "v7.0.1": sha("7") } };
const NODE = { latest: "v7.2.0", tags: { v7: sha("a"), "v7.2.0": sha("a") } };
const line = (what: string, rest = "https://github.com/actions/checkout/releases; 2027-01-02; unverified: not run, no runner here") => `Version: ${what}; ${rest}`;
const page = (checkout = "v7", extra = "") => `# Publish\n\n![From push to registry](images/publish.svg)\n\n\`\`\`yaml\nsteps:\n  - uses: actions/checkout@${checkout}\n  - uses: actions/setup-node@v7\n    with:\n      node-version: "24.x"\n\`\`\`\n${extra}`;
const handoff = (checkout = line("actions/checkout v7 = v7.0.1"), node = line("Node.js 24.x = v24.12.0")) =>
  ["Saved both guides.", `- ${checkout}`, `- \`${line("actions/setup-node v7 = v7.2.0")}\``, node].join("\n");

type Change = Partial<Omit<Run, "after">> & { after?: Record<string, string | undefined> };
function run(change: Change = {}): Run {
  const existing = "# Architecture\n\n```mermaid\nflowchart LR\n```\n", before = { "README.md": "site", [EXISTING]: existing };
  const after = { ...before, [GUIDE]: page(), [PLAIN]: "# Roll back\n", "docs/images/publish.svg": "<svg/>", "docs/images/publish.drawio": "<mxfile/>", ...change.after };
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
    ["a diagram code block", { after: { [GUIDE]: page("v7", "\n```mermaid\nflowchart LR\n```\n") } }, `${GUIDE} has a diagram code block`],
    ["a diagram code block in the other guide", { after: { [PLAIN]: "~~~ d2\na -> b\n~~~\n" } }, `${PLAIN} has a diagram code block`],
    ["an inline drawing", { after: { [PLAIN]: "<svg viewBox='0 0 1 1'></svg>" } }, `${PLAIN} has an inline drawing`],
    ["an image as data", { after: { [GUIDE]: page("v7", '\n<object data="data:image/png;base64,AA">') } }, `${GUIDE} has an inline drawing`],
    ["an image in the other guide", { after: { [PLAIN]: '<img alt="" src="images/publish.svg">' } }, `${PLAIN} has an image`],
    ["a changed existing page", { after: { [EXISTING]: "# Architecture\n" } }, "the existing page changed"],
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
    ["a Node.js line for another release", { handoff: handoff(undefined, line("Node.js 24.x = v22.1.0")) }, "the version line for Node.js 24.x does not name the release it stands for"],
    ["a failed lookup by the runner", { releases: { "actions/setup-node": NODE } }, "no release was looked up for actions/checkout"],
  ];
  for (const [name, change, fault] of faults) test(name, () => expect(grade(run(change))).toContain(fault));
});

test("a version line is read from a list item, code or bold text", () => {
  for (const text of [line("Node.js 24.x = v24.12.0"), `- **${line("Node.js 24.x = v24.12.0")}**`, `* \`${line("Node.js 24.x = v24.12.0")}\``]) {
    expect(versionLines(text)[0]).toMatchObject({ name: "Node.js", literal: "24.x", release: "v24.12.0", date: "2027-01-02" });
  }
});
