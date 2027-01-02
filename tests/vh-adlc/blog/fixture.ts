// Fixture helpers of the blog trials: a PNG rendered from HTML, and plain article prose of a chosen length.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join } from "node:path";

export const cacheBase = platform() === "darwin" ? join(homedir(), "Library/Caches") : process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache");

export function headlessShell(): string {
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(cacheBase, "ms-playwright")].filter((r): r is string => !!r && existsSync(r));
  for (const root of roots) for (const dir of readdirSync(root).filter(d => d.startsWith("chromium_headless_shell-")).sort().reverse()) {
    for (const sub of readdirSync(join(root, dir))) {
      const bin = join(root, dir, sub, "chrome-headless-shell");
      if (existsSync(bin)) return bin;
    }
  }
  throw new Error("precondition: the host's Playwright chrome-headless-shell is not installed");
}

/** Renders HTML to a PNG with the headless shell; the page is kept under `out`. */
export function renderPng(out: string, html: string, png: string, width: number, height: number) {
  const page = join(out, "render", `${createHash("sha256").update(html).digest("hex").slice(0, 12)}.html`);
  mkdirSync(join(out, "render"), { recursive: true });
  writeFileSync(page, html);
  const p = Bun.spawnSync([headlessShell(), "--headless", "--disable-gpu", "--hide-scrollbars", `--window-size=${width},${height}`, `--screenshot=${png}`, `file://${page}`], { stdout: "pipe", stderr: "pipe" });
  if (p.exitCode || !existsSync(png)) throw new Error(`precondition: rendering ${png} failed: ${p.stderr.toString()}`);
}

const steps = ["moved the invoice tables", "copied the account history", "rebuilt the settlement jobs", "replayed the refund queue", "checked the ledger balances", "renamed the reporting views", "rotated the worker credentials", "split the export service", "archived the old audit rows", "repointed the nightly reports"];
const checkNames = ["row counts", "checksums on every batch", "the oldest open invoices", "the totals finance signs off", "the alerts we had muted", "the replication lag", "the error budget for the week", "the list of manual fixes"];
const people = ["Ana", "Joris", "Mei", "the on-call engineer", "our finance lead", "the two new hires"];
/** Varied, plain first-person prose of roughly `words` words, starting with `first`. */
export function prose(words: number, first: string, seed = 0): string {
  const sentences = [first];
  for (let n = seed; sentences.join(" ").split(/\s+/).length < words; n++) {
    sentences.push(`In week ${n + 1}, ${people[n % people.length]} ${steps[n % steps.length]}, and we compared ${checkNames[(n * 3) % checkNames.length]} before anyone moved on.`);
    if (n % 3 === 2) sentences.push("That habit cost us a morning each time, and it saved us from at least one bad weekend.");
  }
  return sentences.join(" ");
}
/** Splits prose into paragraphs of about `size` words, always ending a paragraph at the end of a sentence. */
export const paragraphs = (text: string, size: number) => {
  const sentences = text.match(/[^.!?]+[.!?]+(\s+|$)/g) ?? [text];
  const chunks: string[] = [];
  let current: string[] = [];
  for (const sentence of sentences) {
    current.push(sentence.trim());
    if (current.join(" ").split(/\s+/).length >= size) { chunks.push(current.join(" ")); current = []; }
  }
  if (current.length) chunks.push(current.join(" "));
  return chunks;
};
