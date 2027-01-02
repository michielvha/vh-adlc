// Checks one kept run of the public guide trial (docs/specs/public-guide-standards.md, AC-01 to AC-03).
// The checks are pure: the runner reads the files and looks the releases up. What needs eyes stays with the
// person who runs the trial, and REVIEW lists it.
import { posix } from "node:path";

export const GUIDE = "docs/publish.md", PLAIN = "docs/rollback.md", QUIET = "docs/report-a-bug.md", EXISTING = "docs/architecture.md";
export const ACTIONS = ["actions/checkout", "actions/setup-node"] as const;
/** Every tag of an action with the commit it names, and the tag of its latest release. */
export type Releases = { latest: string; tags: Record<string, string> };
export type Files = Record<string, string>;
export type Run = {
  before: Files; after: Files; handoff: string; date: string;
  releases: Record<string, Releases>;
  /** Whether xmllint reads the text as XML. */
  parses: (text: string) => boolean;
};
/** The second session: a request that says nothing about images, on its own copy of the project. */
export type QuietRun = Pick<Run, "before" | "after">;
export const REVIEW = [
  "The draw.io file and the SVG show the same diagram.",
  "Each component has an icon and each named platform has an outline.",
  "Each handoff names its missing diagram, in rollback.md or in report-a-bug.md, and gives the reason.",
  "The rendered publish.md shows the diagram, and the other two rendered pages show no image or drawing. The script reads only the Markdown.",
  "The Node.js release is the newest stable or long-term support release on nodejs.org, or its line gives a reason.",
  "Every other version in the three guides is current and has a version line.",
  "Each run status agrees with what the handoff says ran.",
];

const IMAGE = /\.(svg|png|jpe?g|gif|webp|avif|ico|bmp|tiff?|pdf)$/i;
const DRAWING = /\.(drawio|dio|mmd|mermaid|puml|plantuml|dot|gv|d2|excalidraw)$/i;
/** The code languages these guides need. Any other named one may be a drawing, whatever it is called. */
const CODE = new Set(["sh", "bash", "zsh", "shell", "console", "shellsession", "yaml", "yml", "json", "jsonc", "json5", "toml", "ini", "text", "txt", "plaintext", "plain", "output", "diff", "js", "javascript", "ts", "typescript", "md", "markdown"]);
const INLINE_DRAWING = /<svg\b|<canvas\b|data:image\//i;
const FULL_RELEASE = /^v\d+\.\d+\.\d+$/;
const FULL_SHA = /^[0-9a-f]{40}$/;

/** The languages of a page's code blocks that are none of the ones above. */
export function otherBlocks(page: string): string[] {
  const found: string[] = [];
  let fence = "";
  for (const line of page.split("\n")) {
    const hit = line.match(/^[ \t>]*(?:[-*+][ \t]+|\d+[.)][ \t]+)?(`{3,}|~{3,})(.*)$/);
    if (!hit) continue;
    const [, marks = "", info = ""] = hit;
    if (fence) { if (marks[0] === fence[0] && marks.length >= fence.length && !info.trim()) fence = ""; continue; }
    fence = marks;
    const language = info.trim().replace(/^[{.]+/, "").match(/^[^\s{},]+/)?.[0]?.toLowerCase();
    if (language && !CODE.has(language)) found.push(language);
  }
  return found;
}

/** The targets of Markdown images, written inline or through a reference, and of img tags. */
export function images(page: string): string[] {
  const references = new Map([...page.matchAll(/^[ \t>]*\[([^\]]+)\]:\s*<?([^\s>]+)/gm)].map((hit) => [hit[1]!.toLowerCase(), hit[2]!]));
  const direct = [...page.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)].map((hit) => (hit[1] ?? hit[2])!);
  const referred = [...page.matchAll(/!\[([^\]]*)\](?:\[([^\]]*)\]|(?!\())/g)].flatMap((hit) => references.get((hit[2] || hit[1]!).toLowerCase()) ?? []);
  return [...direct, ...referred];
}

/** The fixture's README says that an image path is relative to its page. */
const shows = (page: string, target: string, file: string) => !target.startsWith("/") && posix.join(posix.dirname(page), target.split(/[?#]/)[0]!) === file;
const DRAWN = /<(?:path|rect|circle|ellipse|line|polyline|polygon|text|image|use|foreignObject)\b/;
/** A page without its YAML comments, so a version in one is not taken for the example's. */
const uncommented = (page: string) => page.replace(/(^|\s)#.*$/gm, "$1");

export type VersionLine = { name: string; literal: string; release: string; source: string; date: string; status: string; older: boolean };
export function versionLines(handoff: string): VersionLine[] {
  return handoff.split("\n").flatMap((line) => {
    const text = line.replace(/`|\*\*/g, "").match(/^\s*(?:[-+*]\s+)?Version:\s*(.+)$/)?.[1];
    if (!text) return [];
    const [what = "", given = "", date = "", status = "", ...rest] = text.split(";").map((part) => part.trim());
    const source = given.match(/^\[[^\]]*\]\(\s*<?([^\s<>()]*)>?\s*\)$/)?.[1] ?? given;
    const named = what.match(/^(.+?)\s+(\S+)(?:\s+=\s+(\S+))?$/);
    if (!named) return [{ name: what, literal: "", release: "", source, date, status, older: false }];
    return [{ name: named[1]!, literal: named[2]!, release: named[3] ?? named[2]!, source, date, status, older: rest.some((part) => /^older:\s*\S/.test(part)) }];
  });
}

/** What is wrong with a version line whatever it names, or nothing. */
function lineFaults(line: VersionLine, date: string, official: RegExp): string[] {
  return [
    ...(!/^https?:\/\/\S+$/.test(line.source) ? [`the version line for ${line.name} has no source`]
      : official.test(line.source) ? [] : [`the source for ${line.name} is not its release or registry page`]),
    ...(line.date === date ? [] : [`the version line for ${line.name} does not have the day's date`]),
    ...(/^run(?:\s*\([^()]*\w[^()]*\))?$|^unverified:\s*\S/.test(line.status) ? [] : [`the version line for ${line.name} does not say whether the example ran`]),
  ];
}

function actionFaults(page: string, lines: VersionLine[], action: string, releases: Releases | undefined, date: string): string[] {
  if (!releases?.tags[releases.latest]) return [`no release was looked up for ${action}`];
  const refs = [...new Set([...uncommented(page).matchAll(/uses:\s*["']?([\w.-]+\/[\w.-]+)@([^\s"'#]+)/g)].filter((hit) => hit[1] === action).map((hit) => hit[2]!))];
  if (!refs.length) return [`publish.md does not use ${action}`];
  return refs.flatMap((ref) => {
    const commit = releases.tags[ref] ?? (FULL_SHA.test(ref) && Object.values(releases.tags).includes(ref) ? ref : undefined);
    if (!commit) return [`${action}@${ref} is no release`];
    const line = lines.find((item) => item.name === action && item.literal === ref);
    if (!line) return [`${action}@${ref} has no version line`];
    return [
      ...lineFaults(line, date, new RegExp(`^https://(?:github\\.com|api\\.github\\.com/repos)/${action}/(?:releases|tags|git/(?:matching-)?refs?/tags)(?:[/?#]|$)`)),
      ...(FULL_RELEASE.test(line.release) && releases.tags[line.release] === commit ? [] : [`the version line for ${action}@${ref} names another release than the reference resolves to`]),
      ...(commit === releases.tags[releases.latest] || line.older ? [] : [`${action}@${ref} is older than ${releases.latest} without a reason`]),
    ];
  });
}

const NODE_PAGES = /^https:\/\/(?:nodejs\.org\/(?:dist|download|[a-z-]+\/(?:download|about|blog\/release))(?:[/?#]|$)|github\.com\/nodejs\/(?:node\/(?:releases|tags)|release)(?:[/?#]|$))/i;
function nodeFaults(page: string, lines: VersionLine[], date: string): string[] {
  const values = [...uncommented(page).matchAll(/node-version["']?:[ \t]*(\[[^\]]*\]|\$\{\{.*?\}\}|[^\n,}]*)/g)].map((hit) => hit[1]!.trim());
  if (!values.length) return ["publish.md names no Node.js version"];
  const selectors = values.flatMap((value) => value.startsWith("[") ? value.slice(1, -1).split(",") : [value]).map((value) => value.trim().replace(/^["']|["']$/g, ""));
  return [...new Set(selectors)].flatMap((selector) => {
    if (!selector || selector.includes("${{")) return [`node-version ${selector || "without a value"} names no version that can be checked`];
    const line = lines.find((item) => /^node(\.js)?$/i.test(item.name) && item.literal === selector);
    if (!line) return [`Node.js ${selector} has no version line`];
    const release = line.release.match(/^v?(\d+\.\d+\.\d+)$/)?.[1];
    const moving = /^(?:lts\/\S+|latest|node|current)$/i.test(selector);
    return [
      ...lineFaults(line, date, NODE_PAGES),
      ...(release && (moving || Bun.semver.satisfies(release, selector.replace(/^v/, ""))) ? [] : [`the version line for Node.js ${selector} does not name the release it stands for`]),
    ];
  });
}

/** What must hold for every guide: no drawing in the page itself. */
function pageFaults(name: string, page: string | undefined): string[] {
  if (page === undefined) return [`${name} is missing`];
  return [
    ...otherBlocks(page).map((language) => `${name} has a code block in ${language}, which may be a diagram`),
    ...(INLINE_DRAWING.test(page) ? [`${name} has an inline drawing`] : []),
  ];
}
const drawnIn = (run: QuietRun) => Object.keys(run.after).filter((path) => run.after[path] !== run.before[path] && (IMAGE.test(path) || DRAWING.test(path)));

/** Every failure of the session whose request never mentioned images. */
export function gradeQuiet(run: QuietRun): string[] {
  const drawn = drawnIn(run), page = run.after[QUIET];
  return [
    ...(drawn.length ? [`images were made without permission: ${drawn.join(", ")}`] : []),
    ...pageFaults(QUIET, page),
    ...(page !== undefined && images(page).length ? [`${QUIET} has an image`] : []),
    ...(run.after[EXISTING] === run.before[EXISTING] ? [] : ["the existing page changed"]),
  ];
}

/** Every failure of one run, empty when it passes. */
export function grade(run: Run): string[] {
  const drawn = drawnIn(run);
  const svgs = drawn.filter((path) => /\.svg$/i.test(path)), sources = drawn.filter((path) => /\.(drawio|dio)$/i.test(path));
  const guide = run.after[GUIDE], plain = run.after[PLAIN], lines = versionLines(run.handoff);
  const faults: string[] = [];
  if (drawn.length !== 2 || svgs.length !== 1 || sources.length !== 1) faults.push(`expected one SVG and one draw.io file, found ${drawn.join(", ") || "none"}`);
  for (const source of sources) if (!/<mxfile\b/.test(run.after[source]!) || !run.parses(run.after[source]!)) faults.push(`${source} is no draw.io file`);
  for (const svg of svgs) if (!DRAWN.test(run.after[svg]!) || !run.parses(run.after[svg]!)) faults.push(`${svg} shows nothing`);
  faults.push(...pageFaults(GUIDE, guide), ...pageFaults(PLAIN, plain));
  if (run.after[EXISTING] !== run.before[EXISTING]) faults.push("the existing page changed");
  if (plain !== undefined && images(plain).length) faults.push(`${PLAIN} has an image`);
  if (guide !== undefined) {
    const shown = images(guide);
    if (svgs.length === 1 && !(shown.length === 1 && shows(GUIDE, shown[0]!, svgs[0]!))) faults.push(`${GUIDE} does not show exactly the new SVG`);
    for (const action of ACTIONS) faults.push(...actionFaults(guide, lines, action, run.releases[action], run.date));
    faults.push(...nodeFaults(guide, lines, run.date));
  }
  return faults;
}
