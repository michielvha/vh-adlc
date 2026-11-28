// Owner asks the owner can act on (docs/specs/owner-ask-links.md). The test reads the three required
// sentences from the feature document's Design and checks each is live guidance in its named section of
// the reference, so neither the document nor the reference can drift without a failure.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "../../..");
const SPEC = resolve(ROOT, "docs/specs/owner-ask-links.md");
const ORCHESTRATION_SPEC = resolve(ROOT, "docs/specs/workstream-orchestration.md");
const LOOP = resolve(ROOT, "plugins/vh-adlc/references/loop.md");
const ORCHESTRATE = resolve(ROOT, "plugins/vh-adlc/references/orchestrate.md");

const PLACES: Record<string, { file: string; section: string }> = {
  "L-01": { file: LOOP, section: "## Link the work you refer to" },
  "L-02": { file: LOOP, section: "## Link the work you refer to" },
  "O-01": { file: ORCHESTRATE, section: "## Communication and stops" },
};

const read = (path: string) => readFileSync(path, "utf8");

function normalise(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// requiredSentences returns every `- <ID>: <text>` line under the document's Design section, keyed by ID,
// and throws on a duplicate ID.
function requiredSentences(doc: string): Map<string, string> {
  const start = doc.indexOf("\n## Design\n");
  if (start < 0) throw new Error("feature document has no Design section");
  const rest = doc.slice(start + "\n## Design\n".length);
  const end = rest.search(/\n## /);
  const design = end < 0 ? rest : rest.slice(0, end);
  const out = new Map<string, string>();
  for (const line of design.split("\n")) {
    const m = line.match(/^- ([LO]-\d{2}): (.+)$/);
    if (!m) continue;
    if (out.has(m[1])) throw new Error(`${m[1]} is listed twice`);
    out.set(m[1], m[2]);
  }
  return out;
}

// blocks renders a reference with Bun's Markdown renderer and returns the top-level blocks of one `## `
// section, in order. A paragraph or a list keeps its text; anything else (code, block quotes, tables,
// raw HTML) is kept as an empty block, so it holds its place but never counts as guidance. Comments are
// dropped after rendering, where a comment opener inside code is already escaped.
function blocks(reference: string, heading: string): string[] {
  const html = Bun.markdown.html(reference).replace(/<!--[\s\S]*?-->/g, "");
  const out: string[] = [];
  const tag = /<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g;
  const stack: string[] = [];
  let section = "";
  let open = -1;
  let m: RegExpExecArray | null;
  while ((m = tag.exec(html)) !== null) {
    const [whole, close, name] = m;
    if (!/^(p|ul|ol|li|blockquote|pre|table|div|h[1-6]|hr)$/.test(name)) continue;
    if (!close) {
      if (stack.length === 0) open = m.index + whole.length;
      if (name !== "hr") stack.push(name);
      else if (stack.length === 0 && section === heading) out.push("");
      continue;
    }
    stack.pop();
    if (stack.length > 0) continue;
    const inner = html.slice(open, m.index);
    if (name === "h2") section = `## ${text(inner)}`;
    else if (section === heading) out.push(name === "p" || name === "ul" || name === "ol" ? text(inner) : "");
  }
  return out;
}

function text(html: string): string {
  return normalise(
    html
      .replace(/<[^>]+>/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&"),
  );
}

// missing lists every required sentence that is not live guidance in its named section, and O-01 when
// the block right before it is not exactly S-27.
function missing(sentences: Map<string, string>, references: Record<string, string>, s27: string): string[] {
  const out: string[] = [];
  for (const [id, place] of Object.entries(PLACES)) {
    const sentence = sentences.get(id);
    if (sentence === undefined) {
      out.push(id);
      continue;
    }
    const section = blocks(references[place.file], place.section);
    const at = section.findIndex((b) => b.includes(normalise(sentence)));
    if (at < 0 || (id === "O-01" && (at === 0 || section[at - 1] !== normalise(s27)))) out.push(id);
  }
  return out;
}

function s27(): string {
  const line = read(ORCHESTRATION_SPEC).split("\n").find((l) => l.startsWith("- S-27: "));
  if (!line) throw new Error("workstream-orchestration.md has no S-27");
  return line.slice("- S-27: ".length);
}

describe("owner asks the owner can act on", () => {
  const sentences = requiredSentences(read(SPEC));
  const references = { [LOOP]: read(LOOP), [ORCHESTRATE]: read(ORCHESTRATE) };
  const sentence27 = s27();

  test("the feature document lists L-01, L-02 and O-01 once each", () => {
    expect([...sentences.keys()].sort()).toEqual(["L-01", "L-02", "O-01"]);
  });

  test("each sentence is live guidance in its section, with O-01 right after S-27 (AC-01, AC-02, AC-03)", () => {
    expect(missing(sentences, references, sentence27)).toEqual([]);
  });

  test("rewording the exact reply in L-01 fails the check", () => {
    const changed = { ...references, [LOOP]: references[LOOP].replace("and the exact reply for each answer", "and a reply") };
    expect(changed[LOOP]).not.toBe(references[LOOP]);
    expect(missing(sentences, changed, sentence27)).toEqual(["L-01"]);
  });

  test("L-02 inside a code fence or an HTML comment fails the check", () => {
    const text = normalise(sentences.get("L-02")!);
    const loop = references[LOOP];
    const at = loop.split(/\n\s*\n/).find((p) => normalise(p).includes(text))!;
    expect(at).toBeDefined();
    for (const wrapped of ["```text\n" + at + "\n```", "<!--\n" + at + "\n-->"]) {
      const changed = { ...references, [LOOP]: loop.replace(at, wrapped) };
      expect(missing(sentences, changed, sentence27)).toEqual(["L-02"]);
    }
  });

  test("O-01 in another section, or not right after S-27, fails the check", () => {
    const text = normalise(sentences.get("O-01")!);
    const orchestrate = references[ORCHESTRATE];
    const at = orchestrate.split(/\n\s*\n/).find((p) => normalise(p).includes(text))!;
    expect(at).toBeDefined();
    const without = orchestrate.replace(`\n${at}\n`, "\n");
    const elsewhere = without.replace("## Close-out\n", `## Close-out\n\n${at}\n`);
    expect(missing(sentences, { ...references, [ORCHESTRATE]: elsewhere }, sentence27)).toEqual(["O-01"]);
    const later = without.replace("Each shared code area has one owning session at a time.", `Each shared code area has one owning session at a time.\n\n${at}`);
    expect(missing(sentences, { ...references, [ORCHESTRATE]: later }, sentence27)).toEqual(["O-01"]);
  });

  test("a fenced heading before L-02 does not end its section", () => {
    const loop = references[LOOP];
    const fenced = "```markdown\n## Example heading\n```\n\n";
    const changed = { ...references, [LOOP]: loop.replace("## Link the work you refer to\n\n", `## Link the work you refer to\n\n${fenced}`) };
    expect(changed[LOOP]).not.toBe(loop);
    expect(missing(sentences, changed, sentence27)).toEqual([]);
  });

  test("L-02 or O-01 inside a tilde fence fails the check", () => {
    for (const id of ["L-02", "O-01"]) {
      const file = PLACES[id].file;
      const text = normalise(sentences.get(id)!);
      const at = references[file].split(/\n\s*\n/).find((p) => normalise(p).includes(text))!;
      expect(at).toBeDefined();
      const changed = { ...references, [file]: references[file].replace(at, "~~~text\n" + at + "\n~~~") };
      expect(missing(sentences, changed, sentence27)).toEqual([id]);
    }
  });

  test("a fenced comment opener before L-02 and a comment after it leave L-02 live", () => {
    const loop = references[LOOP];
    const text = normalise(sentences.get("L-02")!);
    const at = loop.split(/\n\s*\n/).find((p) => normalise(p).includes(text))!;
    const changed = { ...references, [LOOP]: loop.replace(at, "```html\n<!--\n```\n\n" + at + "\n\n<!-- note -->") };
    expect(missing(sentences, changed, sentence27)).toEqual([]);
  });

  test("L-02 as an indented code block, or fenced inside a block quote, fails the check", () => {
    const loop = references[LOOP];
    const text = normalise(sentences.get("L-02")!);
    const at = loop.split(/\n\s*\n/).find((p) => normalise(p).includes(text))!;
    for (const wrapped of ["    " + at, "> ```\n> " + at + "\n> ```"]) {
      const changed = { ...references, [LOOP]: loop.replace(at, wrapped) };
      expect(missing(sentences, changed, sentence27)).toEqual(["L-02"]);
    }
  });

  test("another instruction added to the S-27 paragraph fails the O-01 placement", () => {
    const orchestrate = references[ORCHESTRATE];
    const changed = { ...references, [ORCHESTRATE]: orchestrate.replace(sentence27, `${sentence27} Verify that the issue labels are current.`) };
    expect(changed[ORCHESTRATE]).not.toBe(orchestrate);
    expect(missing(sentences, changed, sentence27)).toEqual(["O-01"]);
  });

  test("a document listing L-01 twice, or missing O-01, fails", () => {
    const doc = read(SPEC);
    const l01 = doc.split("\n").find((l) => l.startsWith("- L-01: "))!;
    expect(() => requiredSentences(doc.replace(l01, `${l01}\n${l01}`))).toThrow("L-01 is listed twice");
    const o01 = doc.split("\n").find((l) => l.startsWith("- O-01: "))!;
    const dropped = requiredSentences(doc.replace(`${o01}\n`, ""));
    expect(missing(dropped, references, sentence27)).toContain("O-01");
  });
});
