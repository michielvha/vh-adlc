// Owner asks the owner can act on (docs/specs/owner-ask-links.md). The test reads the required sentences
// from the feature document's Design and checks each is live guidance at its named place in the reference,
// so neither the document nor the references can drift without a failure.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "../../..");
const SPEC = resolve(ROOT, "docs/specs/owner-ask-links.md");
const ORCHESTRATION_SPEC = resolve(ROOT, "docs/specs/workstream-orchestration.md");
const LOOP = resolve(ROOT, "plugins/vh-adlc/references/loop.md");
const ORCHESTRATE = resolve(ROOT, "plugins/vh-adlc/references/orchestrate.md");
const SPEC_SKILL = resolve(ROOT, "plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md");

// The text that must follow L-03 and K-01 in the same block, and the wording each replaced.
const AFTER_L03 = "Keep the full document and review status available as supporting detail.";
const AFTER_K01 = "On acceptance in session, append the acceptance row at X";
const OLD_L03 = "before the acceptance question";
const OLD_K01 = "then ask the owner to accept";

const PLACES: Record<string, { file: string; section: string }> = {
  "L-01": { file: LOOP, section: "## Link the work you refer to" },
  "L-02": { file: LOOP, section: "## Link the work you refer to" },
  "L-03": { file: LOOP, section: "## 5. Report" },
  "O-01": { file: ORCHESTRATE, section: "## Communication and stops" },
  "K-01": { file: SPEC_SKILL, section: "## Review mode" },
  "K-02": { file: SPEC_SKILL, section: "## Owner-facing summary" },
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
    const m = line.match(/^- ([LOK]-\d{2}): (.+)$/);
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

// placed says whether a sentence sits where Design puts it, given the section's blocks and the index of the
// block holding it.
function placed(id: string, sentence: string, section: string[], at: number, s27: string): boolean {
  const all = section.join(" ");
  switch (id) {
    case "O-01":
      return at > 0 && section[at - 1] === normalise(s27);
    case "L-03":
      return section[at].includes(normalise(`${sentence} ${AFTER_L03}`)) && !all.includes(OLD_L03);
    case "K-01":
      return section[at].includes(normalise(`${sentence} ${AFTER_K01}`)) && !all.includes(OLD_K01);
    case "K-02":
      return at === section.length - 1;
    default:
      return true;
  }
}

// missing lists every required sentence that is not live guidance at its named place.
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
    if (at < 0 || !placed(id, sentence, section, at, s27)) out.push(id);
  }
  return out;
}

function s27(): string {
  const line = read(ORCHESTRATION_SPEC).split("\n").find((l) => l.startsWith("- S-27: "));
  if (!line) throw new Error("workstream-orchestration.md has no S-27");
  return line.slice("- S-27: ".length);
}

// paragraphOf returns the raw Markdown paragraph of a reference that holds a sentence.
function paragraphOf(reference: string, sentence: string): string {
  const at = reference.split(/\n\s*\n/).find((p) => normalise(p).includes(normalise(sentence)));
  if (at === undefined) throw new Error(`no paragraph holds: ${sentence.slice(0, 40)}`);
  return at;
}

describe("owner asks the owner can act on", () => {
  const sentences = requiredSentences(read(SPEC));
  const references = { [LOOP]: read(LOOP), [ORCHESTRATE]: read(ORCHESTRATE), [SPEC_SKILL]: read(SPEC_SKILL) };
  const sentence27 = s27();
  const without = (file: string, edit: (text: string) => string) => {
    const changed = { ...references, [file]: edit(references[file]) };
    expect(changed[file]).not.toBe(references[file]);
    return missing(sentences, changed, sentence27);
  };

  test("the feature document lists each required sentence once", () => {
    expect([...sentences.keys()].sort()).toEqual(["K-01", "K-02", "L-01", "L-02", "L-03", "O-01"]);
  });

  test("each sentence is live guidance at its place (AC-01, AC-02, AC-03, AC-06)", () => {
    expect(missing(sentences, references, sentence27)).toEqual([]);
  });

  test("rewording the exact reply in L-01 fails the check", () => {
    expect(without(LOOP, (t) => t.replace("and the exact reply for each answer", "and a reply"))).toEqual(["L-01"]);
  });

  test("L-02 inside a code fence or an HTML comment fails the check", () => {
    const at = paragraphOf(references[LOOP], sentences.get("L-02")!);
    for (const wrapped of ["```text\n" + at + "\n```", "<!--\n" + at + "\n-->"]) {
      expect(without(LOOP, (t) => t.replace(at, wrapped))).toEqual(["L-02"]);
    }
  });

  test("O-01 in another section, or not right after S-27, fails the check", () => {
    const at = paragraphOf(references[ORCHESTRATE], sentences.get("O-01")!);
    const rest = references[ORCHESTRATE].replace(`\n${at}\n`, "\n");
    expect(without(ORCHESTRATE, () => rest.replace("## Close-out\n", `## Close-out\n\n${at}\n`))).toEqual(["O-01"]);
    const last = "Each shared code area has one owning session at a time.";
    expect(without(ORCHESTRATE, () => rest.replace(last, `${last}\n\n${at}`))).toEqual(["O-01"]);
  });

  test("a fenced heading before L-02 does not end its section", () => {
    const fenced = "```markdown\n## Example heading\n```\n\n";
    expect(without(LOOP, (t) => t.replace("## Link the work you refer to\n\n", `## Link the work you refer to\n\n${fenced}`))).toEqual([]);
  });

  test("L-02 or O-01 inside a tilde fence fails the check", () => {
    for (const id of ["L-02", "O-01"]) {
      const file = PLACES[id].file;
      const at = paragraphOf(references[file], sentences.get(id)!);
      expect(without(file, (t) => t.replace(at, "~~~text\n" + at + "\n~~~"))).toEqual([id]);
    }
  });

  test("a fenced comment opener before L-02 and a comment after it leave L-02 live", () => {
    const at = paragraphOf(references[LOOP], sentences.get("L-02")!);
    expect(without(LOOP, (t) => t.replace(at, "```html\n<!--\n```\n\n" + at + "\n\n<!-- note -->"))).toEqual([]);
  });

  test("L-02 as an indented code block, or fenced inside a block quote, fails the check", () => {
    const at = paragraphOf(references[LOOP], sentences.get("L-02")!);
    for (const wrapped of ["    " + at, "> ```\n> " + at + "\n> ```"]) {
      expect(without(LOOP, (t) => t.replace(at, wrapped))).toEqual(["L-02"]);
    }
  });

  test("another instruction added to the S-27 paragraph fails the O-01 placement", () => {
    expect(without(ORCHESTRATE, (t) => t.replace(sentence27, `${sentence27} Verify that the issue labels are current.`))).toEqual(["O-01"]);
  });

  test("L-03 removed, or moved within Report away from the kept sentence, fails the check", () => {
    const l03 = sentences.get("L-03")!;
    const at = paragraphOf(references[LOOP], l03);
    expect(without(LOOP, (t) => t.replace(at, AFTER_L03))).toEqual(["L-03"]);
    const moved = `${l03}\n\n${AFTER_L03}`;
    expect(without(LOOP, (t) => t.replace(at, moved))).toEqual(["L-03"]);
  });

  test("K-01 moved to step 4, or replaced by the old wording, fails the check", () => {
    const k01 = sentences.get("K-01")!;
    const skill = references[SPEC_SKILL];
    const raw = skill.split("\n").find((l) => normalise(l).length > 0 && normalise(k01).startsWith(normalise(l)))!;
    expect(raw).toBeDefined();
    const step5 = skill.slice(skill.indexOf(raw.trimStart()), skill.indexOf(AFTER_K01));
    expect(normalise(step5)).toBe(normalise(k01));
    const old = "When a clean review at X exists, Open Questions is empty and acceptance is needed, present the\n   owner-facing summary below, then ask the owner to accept. ";
    expect(without(SPEC_SKILL, (t) => t.replace(step5, old))).toEqual(["K-01"]);
    const step4 = "4. Check the [drift re-review limit]";
    expect(skill).toContain(step4);
    expect(without(SPEC_SKILL, (t) => t.replace(step5, "").replace(step4, `4. ${k01} Check the [drift re-review limit]`))).toEqual(["K-01"]);
  });

  test("K-02 removed, or followed by another paragraph in its section, fails the check", () => {
    const k02 = sentences.get("K-02")!;
    const at = paragraphOf(references[SPEC_SKILL], k02);
    expect(without(SPEC_SKILL, (t) => t.replace(`\n${at}\n`, "\n"))).toEqual(["K-02"]);
    expect(without(SPEC_SKILL, (t) => t.replace(at, `${at}\n\nA later paragraph.`))).toEqual(["K-02"]);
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
