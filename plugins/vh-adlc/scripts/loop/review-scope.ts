// The scope of a spec review after the first (references/review-protocol.md, Routes): the previous spec
// review, the document diff since it without the Review Log, and which covered or pin files changed. Only
// a document with no previous spec review gets a full pass. Both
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

const LOG_HEADER = "Date|Review|Kind|Commit|Model|Isolation|Outcome";
const cellsOf = (line: string) => line.split("|").slice(1).map((cell) => cell.trim());

/** The rows of the Review Log table: the first table with its header below the section's heading. As in the vh-adlc binary, a fenced line or a stored review holds none. */
function logRows(text: string): string[][] {
  let fenced = false, log = false;
  const lines = text.split("\n").map((line) => {
    const fence = /^\s*(```|~~~)/.test(line), open = !fence && !fenced;
    if (fence) fenced = !fenced;
    return open ? line : "";
  });
  for (let i = 0; i < lines.length; i++) {
    if (/^## Review Log\s*$/.test(lines[i])) log = true;
    if (!log) continue;
    if (/^### R-\d+\s*$/.test(lines[i])) return [];
    if (!lines[i].startsWith("|") || cellsOf(lines[i]).slice(0, 7).join("|") !== LOG_HEADER) continue;
    const end = lines.findIndex((line, at) => at > i && !line.startsWith("|"));
    return lines.slice(i + 2, end < 0 ? undefined : end).map(cellsOf);
  }
  return [];
}

/** The commit cells of the spec reviews that are not acceptances, highest review number first; of equal numbers, the last row first. */
function specRows(text: string): string[] {
  const rows = logRows(text).filter((cells) => cells.length >= 7 && /^R-\d+$/.test(cells[1]) && cells[2] === "spec" && cells[6] !== "accepted by owner")
    .map((cells) => ({ review: BigInt(cells[1].slice(2)), commit: cells[3].replace(/`/g, "") }));
  return rows.reverse().sort((a, b) => (a.review < b.review ? 1 : a.review > b.review ? -1 : 0)).map((row) => row.commit);
}

function covers(text: string): string[] {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
  if (!front) return [];
  const value = (Bun.YAML.parse(front) as Record<string, unknown> | null)?.covers;
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** The document without its Review Log section, so stored records and rows never count as changed text. */
export function withoutReviewLog(text: string): string {
  const start = text.search(/^## Review Log\s*$/m);
  if (start < 0) return text;
  const rest = text.slice(start + 1);
  const next = rest.search(/^## /m);
  return text.slice(0, start) + (next < 0 ? "" : rest.slice(next));
}

/** The body of one top-level section, without its heading, or "" when the document has none. */
function section(text: string, name: string): string {
  const body = withoutReviewLog(text);
  const start = body.search(new RegExp(`^## ${name}\\s*$`, "m"));
  if (start < 0) return "";
  const rest = body.slice(body.indexOf("\n", start) + 1);
  const next = rest.search(/^## /m);
  return (next < 0 ? rest : rest.slice(0, next)).trim();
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
  let previous = "";
  for (const cell of specRows(at.out)) {
    // A +dirty row reviewed uncommitted work and never counts as a previous review.
    if (!/^[0-9a-f]{7,40}$/.test(cell)) continue;
    const resolved = git(repo, "rev-parse", "--verify", "--quiet", `${cell}^{commit}`);
    if (resolved.code !== 0) continue;
    const sha = resolved.out.trim();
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
