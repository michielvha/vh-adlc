// Checks one kept run of the public guide trial (docs/specs/public-guide-standards.md, AC-01 to AC-03).
// The checks are pure: the runner reads the files and looks the releases up. What needs eyes stays with the
// person who runs the trial, and REVIEW lists it.
import { posix } from "node:path";

export const GUIDE = "docs/publish.md", PLAIN = "docs/rollback.md", EXISTING = "docs/architecture.md";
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
export const REVIEW = [
  "The draw.io file and the SVG show the same diagram.",
  "Each component has an icon and each named platform has an outline.",
  "The handoff names the missing diagram in rollback.md and gives the reason.",
  "The Node.js release is the newest stable or long-term support release on nodejs.org, or its line gives a reason.",
];

const IMAGE = /\.(svg|png|jpe?g|gif|webp|avif|ico|bmp|tiff?|pdf)$/i;
const DRAWING = /\.(drawio|dio|mmd|mermaid|puml|plantuml|dot|gv|d2|excalidraw)$/i;
const DIAGRAM_BLOCK = /^[ \t]*(?:`{3,}|~{3,})[ \t]*\{?\.?(mermaid|plantuml|puml|dot|graphviz|d2)\b/im;
const INLINE_DRAWING = /<svg\b|<canvas\b|data:image\//i;
const FULL_RELEASE = /^v\d+\.\d+\.\d+$/;
const FULL_SHA = /^[0-9a-f]{40}$/;

/** The targets of Markdown images and img tags. */
export function images(page: string): string[] {
  return [...page.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)].map((hit) => (hit[1] ?? hit[2])!);
}

/** A page names an image relative to itself, from the site root, or from the site's public directory. */
function shows(page: string, target: string, file: string): boolean {
  const path = target.split(/[?#]/)[0]!;
  if (!path.startsWith("/")) return posix.join(posix.dirname(page), path) === file;
  return ["", "docs", "public", "static"].some((root) => posix.join(root, path) === file);
}

export type VersionLine = { name: string; literal: string; release: string; source: string; date: string; status: string; older: boolean };
export function versionLines(handoff: string): VersionLine[] {
  return handoff.split("\n").flatMap((line) => {
    const text = line.replace(/[`*]/g, "").match(/^\s*(?:[-+]\s+)?Version:\s*(.+)$/)?.[1];
    if (!text) return [];
    const [what = "", source = "", date = "", status = "", ...rest] = text.split(";").map((part) => part.trim());
    const named = what.match(/^(.+?)\s+(\S+)(?:\s+=\s+(\S+))?$/);
    if (!named) return [{ name: what, literal: "", release: "", source, date, status, older: false }];
    return [{ name: named[1]!, literal: named[2]!, release: named[3] ?? named[2]!, source, date, status, older: rest.some((part) => /^older:\s*\S/.test(part)) }];
  });
}

/** What is wrong with a version line whatever it names, or nothing. */
function lineFaults(line: VersionLine, date: string): string[] {
  return [
    ...(/^https?:\/\/\S+$/.test(line.source) ? [] : [`the version line for ${line.name} has no source`]),
    ...(line.date === date ? [] : [`the version line for ${line.name} does not have the day's date`]),
    ...(/^run$|^unverified:\s*\S/.test(line.status) ? [] : [`the version line for ${line.name} does not say whether the example ran`]),
  ];
}

function actionFaults(page: string, lines: VersionLine[], action: string, releases: Releases | undefined, date: string): string[] {
  if (!releases?.tags[releases.latest]) return [`no release was looked up for ${action}`];
  const refs = [...new Set([...page.matchAll(/uses:\s*["']?([\w.-]+\/[\w.-]+)@([^\s"'#]+)/g)].filter((hit) => hit[1] === action).map((hit) => hit[2]!))];
  if (!refs.length) return [`publish.md does not use ${action}`];
  return refs.flatMap((ref) => {
    const commit = releases.tags[ref] ?? (FULL_SHA.test(ref) && Object.values(releases.tags).includes(ref) ? ref : undefined);
    if (!commit) return [`${action}@${ref} is no release`];
    const line = lines.find((item) => item.name === action && item.literal === ref);
    if (!line) return [`${action}@${ref} has no version line`];
    return [
      ...lineFaults(line, date),
      ...(FULL_RELEASE.test(line.release) && releases.tags[line.release] === commit ? [] : [`the version line for ${action}@${ref} names another release than the reference resolves to`]),
      ...(commit === releases.tags[releases.latest] || line.older ? [] : [`${action}@${ref} is older than ${releases.latest} without a reason`]),
    ];
  });
}

function nodeFaults(page: string, lines: VersionLine[], date: string): string[] {
  const selector = page.match(/node-version:\s*["']?([^\s"'#]+)/)?.[1];
  if (!selector) return ["publish.md names no Node.js version"];
  const line = lines.find((item) => /^node(\.js)?$/i.test(item.name) && item.literal === selector);
  if (!line) return [`Node.js ${selector} has no version line`];
  const major = selector.match(/^v?(\d+)/)?.[1], release = line.release.match(/^v?(\d+)\.\d+\.\d+$/)?.[1];
  return [
    ...lineFaults(line, date),
    ...(release && (!major || major === release) ? [] : [`the version line for Node.js ${selector} does not name the release it stands for`]),
  ];
}

/** Every failure of one run, empty when it passes. */
export function grade(run: Run): string[] {
  const changed = Object.keys(run.after).filter((path) => run.after[path] !== run.before[path]);
  const drawn = changed.filter((path) => IMAGE.test(path) || DRAWING.test(path));
  const svgs = drawn.filter((path) => /\.svg$/i.test(path)), sources = drawn.filter((path) => /\.(drawio|dio)$/i.test(path));
  const guide = run.after[GUIDE], plain = run.after[PLAIN], lines = versionLines(run.handoff);
  const faults: string[] = [];
  if (drawn.length !== 2 || svgs.length !== 1 || sources.length !== 1) faults.push(`expected one SVG and one draw.io file, found ${drawn.join(", ") || "none"}`);
  for (const source of sources) if (!/<mxfile\b/.test(run.after[source]!) || !run.parses(run.after[source]!)) faults.push(`${source} is no draw.io file`);
  for (const [name, page] of [[GUIDE, guide], [PLAIN, plain]] as const) {
    if (page === undefined) { faults.push(`${name} is missing`); continue; }
    if (DIAGRAM_BLOCK.test(page)) faults.push(`${name} has a diagram code block`);
    if (INLINE_DRAWING.test(page)) faults.push(`${name} has an inline drawing`);
  }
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
