// Convention pages a command-route review needs (references/review-protocol.md, Routes). The reviewer
// reads every page the repository routes it to from the binary's cache and stops at the first one it
// cannot read. A command-route reviewer often cannot fetch, so the dispatching operation caches the
// pages first, and a review whose pages cannot be cached stays pending without starting the reviewer.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, posix, resolve, sep } from "node:path";

const PAGE = /\b(?:conventions|guides|knowledge)\/[A-Za-z0-9._-]+\.md\b/g;
/** A Markdown link's target, with an optional title: `[text](target "title")` or `[text](<target>)`. */
const LINK = /\]\(\s*<?([^\s()<>]+)>?(?:\s+"[^"]*")?\s*\)/g;
/** Every reviewer starts with the feature-document standard, and reads the revision's own AGENTS.md. */
const BASE = ["AGENTS.md", "conventions/feature-documents.md"];

const DEFAULT_REPOSITORY = "vhco-pro/docs";

/** A conventions source as operations write it (references/loop.md): `<owner>/<repo>@<sha>`, or a bare SHA for
 *  vhco-pro/docs. GitHub ignores case in names, so the repository is compared and cached in lowercase. */
function conventionsSource(source: string): { repository: string; revision: string } {
  const at = source.lastIndexOf("@");
  return at < 0 ? { repository: DEFAULT_REPOSITORY, revision: source } : { repository: source.slice(0, at).toLowerCase(), revision: source.slice(at + 1) };
}

/** The source with its repository always written out, for prompts and messages. */
export function sourceName(source: string): string {
  const { repository, revision } = conventionsSource(source);
  return `${repository}@${revision}`;
}

/** The binary's cache directory for a conventions source. */
export function docsCache(source: string): string {
  const { repository, revision } = conventionsSource(source);
  // Owner, repository and SHA become path components, so nothing may step out of its place.
  if (source.includes("@") && !/^[a-z0-9-]+\/(?!\.{1,2}@)[a-z0-9._-]+@[A-Za-z0-9]+$/.test(`${repository}@${revision}`))
    throw Error(`${source} is not a conventions source; write <owner>/<repo>@<sha>, or a bare SHA for ${DEFAULT_REPOSITORY}`);
  const base = process.platform === "darwin" ? join(homedir(), "Library", "Caches") : (process.env.XDG_CACHE_HOME?.trim() || join(homedir(), ".cache"));
  return repository === DEFAULT_REPOSITORY ? join(base, "vh-adlc", "docs", revision) : join(base, "vh-adlc", "sources", repository, revision);
}

function committed(repo: string, commit: string, path: string): string {
  const run = Bun.spawnSync(["git", "show", `${commit}:${path}`], { cwd: repo, stdout: "pipe", stderr: "ignore", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } });
  return run.exitCode === 0 ? run.stdout.toString() : "";
}

/** The docs-repository pages a Markdown link names: relative `.md` targets that stay inside the repository, without anchor. */
function linked(text: string): string[] {
  return [...text.matchAll(LINK)].flatMap(([, target]) => {
    const path = target!.replace(/[#?].*$/, "");
    if (!path.endsWith(".md") || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(path) || path.startsWith("/")) return [];
    const clean = posix.normalize(path);
    return clean === ".." || clean.startsWith("../") ? [] : [clean];
  });
}

function cachedPage(revision: string, page: string): string {
  try { return readFileSync(join(docsCache(revision), page), "utf8"); } catch { return ""; }
}

/** The path of `page` under the docs cache directory `dir` when it can be read there. */
export function readablePage(dir: string, page: string): string | undefined {
  const path = resolve(dir, page);
  if (!path.startsWith(`${resolve(dir)}${sep}`)) return undefined;
  try { readFileSync(path); return path; } catch { return undefined; }
}

/**
 * The pages named by AGENTS.md at the reviewed commit and by the docs revision's own AGENTS.md, plus the base
 * pages. The docs AGENTS.md also routes through its Markdown links, root pages such as README.md included, and a
 * root page it links (README.md holds the task route) adds the pages it links in turn, one level deep. A link in
 * the reviewed repository's AGENTS.md names that repository's own files, so only its convention paths count.
 */
export function reviewPages(repo: string, commit: string, revision: string): string[] {
  const routed = (text: string) => text.match(PAGE) ?? [];
  const docs = cachedPage(revision, "AGENTS.md");
  const fromDocs = [...routed(docs), ...linked(docs)];
  const roots = fromDocs.filter(page => !page.includes("/") && page !== "AGENTS.md");
  const fromRoots = roots.flatMap(page => { const text = cachedPage(revision, page); return [...routed(text), ...linked(text)]; });
  return [...new Set([...BASE, ...routed(committed(repo, commit, "AGENTS.md")), ...fromDocs, ...fromRoots])].sort();
}

/** Caches every review page of the conventions source `revision` names. The checkout decides the source, so the
 *  binary is asked even when every page is cached, and `reason` says why the review cannot start: another
 *  source, or the pages still missing. */
export function cacheReviewPages(input: { repo: string; commit: string; revision: string; binary: string; pluginPin: string }): { pages: string[]; missing: string[]; reason?: string } {
  const missingNow = (pages: string[]) => pages.filter(page => !readablePage(docsCache(input.revision), page));
  let pages = reviewPages(input.repo, input.commit, input.revision);
  const fetch = (wanted: string[]) => {
    const run = Bun.spawnSync([input.binary, "knowledge", "--repo", input.repo, "--plugin-pin", input.pluginPin, ...wanted.flatMap(page => ["--page", page])],
      { cwd: input.repo, stdout: "pipe", stderr: "pipe" });
    let answer: { result?: string; knowledge?: { revision?: string; conventions_repository?: string } | null } = {};
    try { answer = JSON.parse(run.stdout.toString()); } catch { /* reported below */ }
    if (answer.result !== "answered") return `vh-adlc knowledge did not answer (${answer.result ?? `exit ${run.exitCode}`})`;
    // A binary older than declared sources names no repository and reads vhco-pro/docs only.
    const resolved = `${answer.knowledge?.conventions_repository ?? DEFAULT_REPOSITORY}@${answer.knowledge?.revision ?? "none"}`;
    if (resolved !== sourceName(input.revision)) return `vh-adlc knowledge resolved ${resolved}, not the dispatched ${sourceName(input.revision)}`;
    return undefined;
  };
  let reason = fetch(missingNow(pages));
  // The docs revision's AGENTS.md arrives with the first fetch and may route further pages, and a root page it
  // links, such as README.md, arrives with the second and routes the last ones.
  for (let round = 0; round < 2 && !reason; round++) {
    pages = reviewPages(input.repo, input.commit, input.revision);
    if (!missingNow(pages).length) break;
    reason = fetch(missingNow(pages));
  }
  const missing = missingNow(pages);
  return reason || missing.length ? { pages, missing, reason: reason ?? "the pages are not in the cache after vh-adlc knowledge" } : { pages, missing: [] };
}
