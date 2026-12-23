// The scope of a spec review after the first (references/review-protocol.md, Routes): the previous spec
// review, the document diff since it without the Review Log, and which covered or pin files changed. A
// document with no previous spec review, or whose Review Log cannot be read with certainty, gets a full pass. Both
// routes take it from this one computation: the spec skill passes it in the host dispatch, and the
// `review` command puts it in the command route's prompt, whose export has no Git history.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compileCoverage } from "../docs-impact/matching";

/** The accepted limits a spec review does not raise again: Scope's `Not handled:` paragraphs and items, and the Deferred body. */
export type ReviewLimits = { scope: string[]; deferred: string };
/** `reason` says why a pass is full, or names the covered and pin files that changed since the previous spec review. */
export type ReviewScope = { previous: string; diff: string; full: boolean; reason: string; limits?: ReviewLimits };

/** The files `vh-adlc knowledge` reads a docs pin from; a change to one moves the conventions a review applies. */
export const PIN_BRIDGES = ["AGENTS.md", "CLAUDE.md", ".github/copilot-instructions.md"];

function git(repo: string, ...args: string[]): { code: number; out: string } {
  const run = Bun.spawnSync(["git", "-C", repo, ...args], { stdout: "pipe", stderr: "pipe" });
  return { code: run.exitCode ?? -1, out: run.stdout.toString() };
}

/** The lines of a document, with the ones in the frontmatter or a fenced block marked as not open, as the vh-adlc binary marks them. */
function readLines(text: string): { lines: string[]; open: boolean[] } {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const front = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  let fenced = false;
  const open = lines.map((line, i) => {
    if (i <= front) return false;
    if (!/^\s*(```|~~~)/.test(line)) return !fenced;
    fenced = !fenced;
    return false;
  });
  return { lines, open };
}

/** The cells of a table row, as the binary splits them: `\\|` is a pipe inside a cell. */
function cellsOf(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((cell) => cell.replaceAll("\\|", "|").trim());
}

const LOG_COLUMNS = ["Date", "Review", "Kind", "Commit", "Model", "Isolation", "Outcome"].join("|");
type Log = { start: number; end: number; rows: string[][]; doubt: string };

const isAcceptance = ([, , kind, , model, isolation, outcome]: string[]) => kind === "spec" && model === "n/a" && isolation === "n/a" && outcome === "accepted by owner";

/**
 * The Review Log: its lines, from the heading to the next section, and the rows of its table. A stored review holds
 * neither. `doubt` says why the rows may not be the ones the binary reads; a document without the section has none.
 */
function reviewLog(text: string): Log | null {
  const { lines, open } = readLines(text);
  const headings = lines.flatMap((line, i) => (open[i] && line.startsWith("## ") && line.slice(3).trim() === "Review Log" ? [i] : []));
  if (!headings.length) return null;
  const start = headings[0], rest = lines.findIndex((line, i) => i > start && open[i] && line.startsWith("## "));
  const end = rest < 0 ? lines.length : rest;
  const stored = lines.findIndex((line, i) => i > start && i < end && open[i] && /^### \s*R-\d+\s*$/.test(line));
  const last = stored < 0 ? end : stored;
  const row = (i: number) => i < last && open[i] && lines[i].startsWith("|");
  const log: Log = { start, end, rows: [], doubt: headings.length > 1 ? "the heading stands there twice" : "it has no review table" };
  for (let i = start + 1; i < last; i++) {
    if (!row(i)) continue;
    const first = i;
    while (row(i)) i++;
    if (cellsOf(lines[first]).join("|") !== LOG_COLUMNS || i - first < 2 || !cellsOf(lines[first + 1]).every((cell) => /^:?-+:?$/.test(cell))) continue;
    log.rows = lines.slice(first + 2, i).map(cellsOf);
    const seen = new Set<bigint>();
    const bad = log.rows.find((cells) => {
      if (cells.length !== 7 || !/^R-\d+$/.test(cells[1])) return true;
      if (isAcceptance(cells)) return false;
      const review = BigInt(cells[1].slice(2)), twice = seen.has(review);
      seen.add(review);
      return twice || !/^`?[0-9a-f]{7,40}(\+dirty)?`?$/.test(cells[3]);
    });
    if (headings.length === 1) log.doubt = bad ? `the row "${bad.join(" | ").slice(0, 80)}" cannot be read or repeats a review` : "";
    break;
  }
  return log;
}

/** The commit cells of the spec reviews that are not acceptances, highest review number first; of equal numbers, the last row first. */
function specRows(log: Log): string[] {
  return log.rows.filter((cells) => cells[2] === "spec" && !isAcceptance(cells))
    .map((cells) => ({ review: BigInt(cells[1].slice(2)), commit: cells[3].replace(/`/g, "") }))
    .reverse().sort((a, b) => (a.review < b.review ? 1 : a.review > b.review ? -1 : 0)).map((row) => row.commit);
}

function covers(text: string): string[] {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
  if (!front) return [];
  const value = (Bun.YAML.parse(front) as Record<string, unknown> | null)?.covers;
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** The document without its Review Log section, so stored records and rows never count as changed text. */
export function withoutReviewLog(text: string): string {
  const log = reviewLog(text);
  if (!log) return text;
  return readLines(text).lines.filter((_, i) => i < log.start || i >= log.end).join("\n") + "\n";
}

/** The body of one top-level section, without its heading, or "" when the document has none. */
function section(text: string, name: string): string {
  const { lines, open } = readLines(withoutReviewLog(text));
  const heading = (i: number) => open[i] && lines[i].startsWith("## ");
  const start = lines.findIndex((line, i) => heading(i) && line.slice(3).trim() === name);
  if (start < 0) return "";
  const end = lines.findIndex((_, i) => i > start && heading(i));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
}

/**
 * The document's accepted limits, each Scope limit whole: a wrapped paragraph or list item is one line. A list
 * item, numbered or not, owns every following line indented deeper than its marker, nested items and lines after
 * a blank line included, except a nested item that opens with `Not handled:`, which is a limit of its own. A
 * heading is a block of its own, a blank line ends a paragraph, and a line that opens a limit starts one.
 */
export function reviewLimits(text: string): ReviewLimits {
  type Block = { lines: string[]; kind: "item" | "paragraph" | "heading"; indent: number };
  const blocks: Block[] = [];
  const open: Block[] = []; // the list items a deeper line can still belong to, innermost last
  let gap = true;
  for (const line of section(text, "Scope").split("\n")) {
    if (!line.trim()) { gap = true; continue; }
    const indent = line.length - line.trimStart().length, body = line.trim();
    const marker = /^(?:[-*+]|\d+[.)])\s/.exec(body), heading = /^\s{0,3}#{1,6}\s/.test(line);
    const opensLimit = (marker ? body.slice(marker[0].length) : body).trimStart().startsWith("Not handled:");
    while (open.length && open.at(-1)!.indent >= indent) open.pop();
    const owner = open.at(-1), last = blocks.at(-1);
    if (heading) { blocks.push({ lines: [body], kind: "heading", indent }); open.length = 0; }
    else if (owner && !(marker && opensLimit)) owner.lines.push(body);
    else if (marker) { const item: Block = { lines: [body], kind: "item", indent }; blocks.push(item); open.push(item); }
    else if (last && !gap && !opensLimit && last.kind !== "heading") last.lines.push(body);
    else { blocks.push({ lines: [body], kind: "paragraph", indent }); open.length = 0; }
    gap = false;
  }
  const scope = blocks.map((block) => block.lines.join(" ")).filter((block) => block.includes("Not handled:"));
  return { scope, deferred: section(text, "Deferred") };
}

export function reviewScope(repo: string, document: string, commit: string): ReviewScope {
  const at = git(repo, "show", `${commit}:${document}`);
  if (at.code !== 0) throw Error(`${document} does not exist at ${commit}`);
  const limits = reviewLimits(at.out);
  const full = (reason: string): ReviewScope => ({ previous: "", diff: "", full: true, reason, limits });
  const log = reviewLog(at.out);
  if (log?.doubt) return full(`the Review Log could not be read with certainty: ${log.doubt}`);
  let previous = "";
  for (const cell of log ? specRows(log) : []) {
    // A +dirty row reviewed uncommitted work and never counts as a previous review.
    if (!/^[0-9a-f]{7,40}$/.test(cell)) continue;
    const resolved = git(repo, "rev-parse", "--verify", "--quiet", `${cell}^{commit}`);
    if (resolved.code !== 0) continue;
    const sha = resolved.out.trim();
    // Git follows a tag object to its commit; the binary refuses such a cell.
    if (!sha.startsWith(cell)) return full(`the Review Log could not be read with certainty: ${cell} is not a commit`);
    if (git(repo, "merge-base", "--is-ancestor", sha, commit).code === 0) { previous = sha; break; }
  }
  if (!previous) return full("no previous spec review");
  const changed = git(repo, "diff", "--name-only", "-z", previous, commit).out.split("\0").filter(Boolean);
  const patterns = covers(at.out).map((pattern) => compileCoverage(pattern, "feature"));
  const moved = changed.filter((path) => PIN_BRIDGES.includes(path) || (path !== document && patterns.some((matches) => matches(path))));
  const reason = moved.length ? `changed since the previous spec review: ${moved.join(", ")}` : "";
  const before = git(repo, "show", `${previous}:${document}`);
  const scratch = mkdtempSync(join(tmpdir(), "vh-review-scope-"));
  try {
    const a = join(scratch, "a"), b = join(scratch, "b");
    writeFileSync(a, withoutReviewLog(before.code === 0 ? before.out : ""));
    writeFileSync(b, withoutReviewLog(at.out));
    const diff = git(scratch, "diff", "--no-index", "--no-color", "-U3", "a", "b").out
      .replace(/^diff --git a\/a b\/b$/m, `diff --git a/${document} b/${document}`)
      .replace(/^--- a\/a$/m, `--- a/${document}`).replace(/^\+\+\+ b\/b$/m, `+++ b/${document}`);
    return { previous, diff, full: false, reason, limits };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
