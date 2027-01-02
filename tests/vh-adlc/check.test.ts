// The vh-adlc package checker. It reads the plugin package, the marketplace and
// the pinned vhco-pro/docs pages and fails on anything the loop spec forbids.
//
// VH_ADLC_PHASE (test-only) selects a partial run: 4, 5, 6 or 7. Operations not
// scheduled by that phase are reported as pending, never as passed. Without it
// the checker runs the full v1 selection.

import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { inflateSync } from "node:zlib";

const ROOT = resolve(import.meta.dir, "..", "..");
const PKG = join(ROOT, "plugins", "vh-adlc");

const SCHEDULE: Record<number, string[]> = {
  4: ["investigate", "spec", "resume"],
  5: ["tasks", "implement"],
  6: ["review"],
  7: ["ship", "triage", "maintenance", "audit", "projects"],
};
const ALL_OPERATIONS = Object.values(SCHEDULE).flat();
const CONTENT_OPERATIONS = ["blog", "diagram", "docs-impact", "docs-drift", "docs-truth", "retro", "handoff", "seo", "deep-dive", "scout"];
// Host operations call the vh-adlc binary on PATH, unverified and without
// knowledge, as references/loop.md's exception allows.
const HOST_OPERATIONS = ["clean"];
// Coordination operations steer other sessions and change no feature status.
const COORDINATION_OPERATIONS = ["orchestrate"];
// The jobs operation manages labels on GitHub. It reads no conventions.
const JOBS_OPERATIONS = ["jobs"];

function selectedPhase(): number {
  const raw = process.env.VH_ADLC_PHASE;
  if (raw === undefined || raw === "") return 7;
  const n = Number(raw);
  if (![4, 5, 6, 7].includes(n)) throw new Error(`VH_ADLC_PHASE must be 4, 5, 6 or 7, not ${raw}`);
  return n;
}
const PHASE = selectedPhase();
const SCHEDULED = Object.entries(SCHEDULE)
  .filter(([phase]) => Number(phase) <= PHASE)
  .flatMap(([, ops]) => ops);
const PENDING = ALL_OPERATIONS.filter((op) => !SCHEDULED.includes(op));

// The gate each status-changing skill must name (parent spec, "Who changes status").
const GATES: Record<string, string[]> = {
  spec: ["vh-adlc gate planned", "vh-adlc gate draft"],
  implement: ["vh-adlc gate in-progress", "vh-adlc gate complete"],
  ship: ["vh-adlc gate complete"],
};

// The reviewer's allow-list is the union of Claude Code and Copilot names.
const REVIEWER_TOOLS = ["Read", "Grep", "Glob", "Bash", "read", "search", "execute"];
const EDITING_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit", "edit", "write"];

const PLATFORMS = ["darwin_amd64", "darwin_arm64", "linux_amd64", "linux_arm64"];

// Docs pages whose sentences must never appear in the package (AC-03).
const CANARY_PAGES = [
  "AGENTS.md",
  "README.md",
  "conventions/coding.md",
  "conventions/delivery.md",
  "conventions/documentation.md",
  "conventions/documentation-impact.md",
  "conventions/feature-documents.md",
  "conventions/go.md",
  "guides/feature-document-template.md",
  "guides/humanize-prose.md",
  "guides/onboard-a-repository.md",
];

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function git(...args: string[]): { ok: boolean; out: string } {
  const r = Bun.spawnSync(["git", "-C", ROOT, ...args], { stdout: "pipe", stderr: "pipe" });
  return { ok: r.exitCode === 0, out: r.stdout.toString() };
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out.sort();
}

function frontmatter(text: string): Record<string, unknown> | null {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  return Bun.YAML.parse(m[1]) as Record<string, unknown>;
}

function skillPath(op: string): string {
  return join(PKG, "skills", `vh-adlc-${op}`, "SKILL.md");
}

function pin(): string {
  const text = read(join(PKG, "knowledge.md"));
  const shas = [...new Set(text.match(/\b[0-9a-f]{40}\b/g) ?? [])];
  if (shas.length !== 1) throw new Error(`knowledge.md must hold exactly one full SHA, found ${shas.length}`);
  return shas[0];
}

function cacheRoot(): string {
  if (process.platform === "darwin") return join(homedir(), "Library", "Caches");
  return process.env.XDG_CACHE_HOME || join(homedir(), ".cache");
}

// docsPage reads a vhco-pro/docs page at the SHA from the vh-adlc cache, the
// same layout the binary uses, fetching it once when it is missing.
async function docsPage(sha: string, page: string): Promise<string> {
  const cached = join(cacheRoot(), "vh-adlc", "docs", sha, page);
  if (process.env.VH_ADLC_TEST_INPUTS || existsSync(cached)) return read(cached);
  const res = await fetch(`https://raw.githubusercontent.com/vhco-pro/docs/${sha}/${page}`);
  if (!res.ok) throw new Error(`vhco-pro/docs ${page} at ${sha}: HTTP ${res.status}`);
  const body = await res.text();
  mkdirSync(dirname(cached), { recursive: true });
  const tmp = `${cached}.tmp-${process.pid}`;
  writeFileSync(tmp, body);
  renameSync(tmp, cached);
  return body;
}

// normalise strips Markdown decoration so a sentence matches however it is set.
function normalise(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function canarySentences(page: string): string[] {
  const prose = page
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/```[\s\S]*?```/g, " ")
    .split(/\n\s*\n/)
    .filter((block) => !block.trimStart().startsWith("|"))
    .join("\n\n");
  return normalise(prose)
    .split(/(?<=[.!?:;])\s+/)
    .map((s) => s.replace(/[.!?:;]+$/, "").trim())
    .filter((s) => s.split(" ").length >= 8);
}

function packageFiles(): string[] {
  return walk(PKG);
}

function filesForLocalTextChecks(): string[] {
  const archify = join(PKG, "vendor", "archify");
  const localGuide = join(archify, "README.md");
  return packageFiles().filter((file) => file === localGuide || !file.startsWith(archify + sep));
}

function packageText(): string {
  return packageFiles()
    .filter((f) => !f.endsWith(".json"))
    .map(read)
    .join("\n");
}

describe(`phase selection (${PHASE === 7 ? "full v1" : `phase ${PHASE}`})`, () => {
  for (const op of PENDING) {
    test.todo(`vh-adlc-${op}: pending, scheduled after phase ${PHASE}`);
  }
});

const IN_REPO_PLUGINS = ["vh-adlc", "remote-gui", "paseo-hosts", "github-app-registration", "codex-qr-pairing"] as const;
const OPENAI_ELIGIBLE_PLUGINS = new Set<string>(["vh-adlc", "remote-gui", "paseo-hosts", "codex-qr-pairing"]);
const AGENT_PLUGINS_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const ALLOWED_ROOT_KEYS = new Set(["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"]);
const ALLOWED_AUTHOR_KEYS = new Set(["name", "email", "url"]);
const SHARED_CORE_KEYS = ["name", "version", "description", "author", "homepage", "repository"] as const;

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function inspectPng(bytes: Buffer, requireTransparent = false): { ok: boolean; reason?: string; width?: number; height?: number; size: number } {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 26 || !bytes.subarray(0, 8).equals(sig) || bytes.subarray(12, 16).toString("ascii") !== "IHDR") {
    return { ok: false, reason: "not a valid PNG", size: bytes.length };
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const colorType = bytes[25];
  if (width !== height) return { ok: false, reason: `non-square PNG ${width}x${height}`, width, height, size: bytes.length };
  if (width < 512 || width > 2048) return { ok: false, reason: `dimensions ${width}x${height} outside 512..2048`, width, height, size: bytes.length };
  if (bytes.length >= 2 * 1024 * 1024) return { ok: false, reason: `size ${bytes.length} >= 2MB`, width, height, size: bytes.length };
  if (requireTransparent) {
    if (colorType !== 6) return { ok: false, reason: `expected RGBA color type 6, got ${colorType}`, width, height, size: bytes.length };
    const idatParts: Buffer[] = [];
    for (let pos = 8; pos + 12 <= bytes.length;) {
      const len = bytes.readUInt32BE(pos);
      const type = bytes.subarray(pos + 4, pos + 8).toString("ascii");
      if (type === "IDAT") idatParts.push(bytes.subarray(pos + 8, pos + 8 + len));
      pos += 12 + len;
    }
    const raw = inflateSync(Buffer.concat(idatParts));
    if (raw.length < 5 || raw[4] !== 0) return { ok: false, reason: "PNG top-left corner is not transparent (alpha !== 0)", width, height, size: bytes.length };
  }
  return { ok: true, width, height, size: bytes.length };
}

function validatePortableManifest(m: Record<string, unknown>, requireOpenAI: boolean): string[] {
  const errors: string[] = [];
  if (m.$schema !== AGENT_PLUGINS_SCHEMA) errors.push(`$schema must be ${AGENT_PLUGINS_SCHEMA}`);
  if (typeof m.name !== "string" || m.name.length < 1 || m.name.length > 64 || !/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(m.name)) {
    errors.push("invalid name");
  }
  for (const key of Object.keys(m)) {
    if (!ALLOWED_ROOT_KEYS.has(key)) errors.push(`disallowed root key: ${key}`);
  }
  for (const strKey of ["version", "description", "homepage", "repository", "license"]) {
    if (m[strKey] !== undefined && typeof m[strKey] !== "string") errors.push(`${strKey} must be string`);
  }
  if (m.keywords !== undefined) {
    if (!Array.isArray(m.keywords) || !m.keywords.every((k) => typeof k === "string")) errors.push("keywords must be string[]");
  }
  if (m.author !== undefined) {
    if (typeof m.author !== "object" || m.author === null || Array.isArray(m.author)) errors.push("author must be object");
    else for (const [k, v] of Object.entries(m.author as Record<string, unknown>)) {
      if (!ALLOWED_AUTHOR_KEYS.has(k)) errors.push(`disallowed author key: ${k}`);
      if (typeof v !== "string") errors.push(`author.${k} must be string`);
    }
  }
  if (m.extensions !== undefined) {
    if (typeof m.extensions !== "object" || m.extensions === null || Array.isArray(m.extensions)) errors.push("extensions must be object");
    else {
      for (const [ns, val] of Object.entries(m.extensions as Record<string, unknown>)) {
        if (typeof val !== "object" || val === null || Array.isArray(val)) errors.push(`extensions[${ns}] must be object`);
      }
      if ("com.openai.interface" in (m.extensions as Record<string, unknown>)) errors.push("use nested extensions['com.openai'].interface, not com.openai.interface");
    }
  }
  if (requireOpenAI) {
    const ext = (m.extensions ?? {}) as Record<string, unknown>;
    const openai = ext["com.openai"] as Record<string, unknown> | undefined;
    const iface = openai?.interface as Record<string, unknown> | undefined;
    if (!openai || typeof openai !== "object") errors.push("missing extensions['com.openai']");
    if (iface?.logo !== "./assets/icon.png") errors.push("extensions['com.openai'].interface.logo must be ./assets/icon.png");
    if (iface?.composerIcon !== "./assets/icon.png") errors.push("extensions['com.openai'].interface.composerIcon must be ./assets/icon.png");
    if (openai?.requires_local_executor !== true) errors.push("extensions['com.openai'].requires_local_executor must be true");
  }
  return errors;
}

describe("manifest and marketplace", () => {
  test("portable, Claude, and Antigravity metadata describe one shared package", () => {
    const manifest = join(PKG, ".claude-plugin", "plugin.json");
    expect(existsSync(manifest)).toBe(true);
    const m = JSON.parse(read(manifest));
    expect(m.name).toBe("vh-adlc");
    expect(m.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(typeof m.description).toBe("string");
    const portable = JSON.parse(read(join(PKG, "plugin.json")));
    expect(validatePortableManifest(portable, true)).toEqual([]);
    const agyManifestPath = join(PKG, ".antigravity-plugin", "plugin.json");
    expect(existsSync(agyManifestPath)).toBe(true);
    const agyManifest = JSON.parse(read(agyManifestPath));
    expect(agyManifest.logo).toBe("assets/icon.png");
    for (const key of SHARED_CORE_KEYS) {
      expect(portable[key]).toEqual(m[key]);
      expect(agyManifest[key]).toEqual(m[key]);
    }
    const manifests = walk(ROOT)
      .filter((f) => !f.includes(`${join(ROOT, ".git")}/`) && !f.includes("/node_modules/") && !f.startsWith(`${join(ROOT, ".claude", "worktrees")}/`))
      .filter((f) => f.endsWith("/plugin.json"))
      .map((f) => relative(ROOT, f));
    expect(manifests.filter((f) => f.startsWith("plugins/vh-adlc/"))).toEqual([
      "plugins/vh-adlc/.antigravity-plugin/plugin.json",
      "plugins/vh-adlc/.claude-plugin/plugin.json",
      "plugins/vh-adlc/plugin.json",
    ]);
    expect(manifests.filter((f) => !f.startsWith("plugins/"))).toEqual([]);
  });

  test("all five in-repo plugins share valid manifests, OpenAI extensions, and byte-identical >= 512px PNG logos", () => {
    const canonicalPath = join(ROOT, "docs", "assets", "vhco.png");
    expect(existsSync(canonicalPath)).toBe(true);
    const canonicalBytes = readFileSync(canonicalPath);
    const canonicalInfo = inspectPng(canonicalBytes, true);
    expect(canonicalInfo.ok).toBe(true);
    const canonicalHash = sha256(canonicalBytes);

    for (const name of IN_REPO_PLUGINS) {
      const dir = join(ROOT, "plugins", name);
      expect(existsSync(join(dir, ".codex-plugin"))).toBe(false);
      const portable = JSON.parse(read(join(dir, "plugin.json")));
      const claude = JSON.parse(read(join(dir, ".claude-plugin", "plugin.json")));
      const agy = JSON.parse(read(join(dir, ".antigravity-plugin", "plugin.json")));
      expect(validatePortableManifest(portable, OPENAI_ELIGIBLE_PLUGINS.has(name))).toEqual([]);
      expect(agy.logo).toBe("assets/icon.png");
      for (const key of SHARED_CORE_KEYS) {
        expect(portable[key]).toEqual(claude[key]);
        expect(agy[key]).toEqual(claude[key]);
      }
      const iconPath = join(dir, "assets", "icon.png");
      expect(existsSync(iconPath)).toBe(true);
      const iconBytes = readFileSync(iconPath);
      expect(inspectPng(iconBytes).ok).toBe(true);
      expect(sha256(iconBytes)).toBe(canonicalHash);
    }
  });

  test("manifest and icon validators reject extra root keys, bad field types, wrong OpenAI namespace, and bad PNG dimensions", () => {
    expect(validatePortableManifest({ $schema: AGENT_PLUGINS_SCHEMA, name: "bad", logo: "assets/icon.png" }, false))
      .toContain("disallowed root key: logo");
    expect(validatePortableManifest({ $schema: AGENT_PLUGINS_SCHEMA, name: "bad", version: 123 as unknown as string }, false))
      .toContain("version must be string");
    expect(validatePortableManifest({ $schema: AGENT_PLUGINS_SCHEMA, name: "a".repeat(65) }, false))
      .toContain("invalid name");
    expect(validatePortableManifest({ $schema: AGENT_PLUGINS_SCHEMA, name: "bad", extensions: { "com.openai.interface": { logo: "./assets/icon.png" } } }, true))
      .toContain("use nested extensions['com.openai'].interface, not com.openai.interface");
    const makePngHeader = (w: number, h: number) => {
      const b = Buffer.alloc(26);
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
      b.write("IHDR", 12, "ascii");
      b.writeUInt32BE(w, 16);
      b.writeUInt32BE(h, 20);
      b[25] = 6;
      return b;
    };
    expect(inspectPng(makePngHeader(295, 295)).ok).toBe(false);
    expect(inspectPng(makePngHeader(4096, 4096)).ok).toBe(false);
    expect(inspectPng(makePngHeader(512, 1024)).ok).toBe(false);
    expect(inspectPng(makePngHeader(1024, 1024)).ok).toBe(true);
    expect(sha256(makePngHeader(1024, 1024))).not.toBe(sha256(makePngHeader(512, 512)));
  });

  test("lock-binary.sh bumps all three vh-adlc manifests in version sync", () => {
    const script = read(join(ROOT, "scripts", "release", "lock-binary.sh"));
    const manifestsLine = script.split("\n").find((line) => line.startsWith("MANIFESTS="));
    const bumpLines = script.split("\n").filter((line) =>
      line.startsWith("current=") || line.startsWith("next=") || line.startsWith("for manifest in "));
    expect(manifestsLine).toBeDefined();
    expect(bumpLines.length).toBe(3);

    const tmp = mkdtempSync(join(tmpdir(), "lock-binary-test-"));
    try {
      const rels = [
        "plugins/vh-adlc/plugin.json",
        "plugins/vh-adlc/.claude-plugin/plugin.json",
        "plugins/vh-adlc/.antigravity-plugin/plugin.json",
      ];
      for (const rel of rels) {
        const dst = join(tmp, rel);
        mkdirSync(dirname(dst), { recursive: true });
        writeFileSync(dst, read(join(ROOT, rel)));
      }
      const before = JSON.parse(read(join(tmp, rels[0]))).version as string;
      const expected = `${before.slice(0, before.lastIndexOf(".") + 1)}${Number(before.split(".").at(-1)) + 1}`;
      // On macOS, BSD sed requires an argument after -i; normalize for portable execution of the script's exact loop.
      const portableBump = bumpLines.map((l) => l.replace("sed -i ", "sed -i.bak ")).join("\n");
      const run = Bun.spawnSync(["bash", "-euo", "pipefail", "-c", `${manifestsLine}\n${portableBump}`], { cwd: tmp, stdout: "pipe", stderr: "pipe" });
      expect(run.exitCode).toBe(0);
      for (const rel of rels) {
        expect(JSON.parse(read(join(tmp, rel))).version).toBe(expected);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("native Codex marketplace points to the existing package", () => {
    const marketplace = JSON.parse(read(join(ROOT, ".agents", "plugins", "marketplace.json")));
    expect(marketplace.name).toBe("vhco-tools");
    expect(marketplace.plugins.filter((entry: { name: string }) => entry.name === "vh-adlc")).toEqual([{
      name: "vh-adlc",
      source: { source: "local", path: "./plugins/vh-adlc" },
      policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
      category: "Productivity",
    }]);
    expect(existsSync(join(ROOT, ".agents", "skills"))).toBe(false);
    expect(existsSync(join(PKG, ".codex-plugin"))).toBe(false);
  });

  test("the marketplace lists vh-adlc, has a description, and leaves github-app-registration's entry unchanged", () => {
    const now = JSON.parse(read(join(ROOT, ".claude-plugin", "marketplace.json")));
    expect(now.name).toBe("vhco-tools");
    expect(typeof now.description).toBe("string");
    expect(now.description.trim().length).toBeGreaterThan(0);
    const entry = now.plugins.find((p: { name: string }) => p.name === "vh-adlc");
    expect(entry?.source).toBe("./plugins/vh-adlc");
    const base = git("show", "origin/main:.claude-plugin/marketplace.json");
    expect(base.ok).toBe(true);
    const before = JSON.parse(base.out).plugins.find((p: { name: string }) => p.name === "github-app-registration");
    const after = now.plugins.find((p: { name: string }) => p.name === "github-app-registration");
    expect(after).toEqual(before);
  });

  // The same script runs right before lock.yml merges; plugin-version-check.test.ts covers its rules.
  test.each(["plugins/vh-adlc", "plugins/github-app-registration"])("a change to %s comes with a version above main's", (plugin) => {
    const result = Bun.spawnSync(["bash", join(ROOT, "scripts/release/check-plugin-version.sh"), plugin, "origin/main"], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
  });
});

describe("skills", () => {
  test("every skill is the entry, a gated operation, a declared content operation or a host operation", () => {

    const dirs = existsSync(join(PKG, "skills")) ? readdirSync(join(PKG, "skills")).sort() : [];
    expect(dirs).toContain("vh-adlc");
    for (const d of dirs) expect(["vh-adlc",...[...ALL_OPERATIONS, ...CONTENT_OPERATIONS, ...HOST_OPERATIONS, ...COORDINATION_OPERATIONS, ...JOBS_OPERATIONS].map((op) => `vh-adlc-${op}`)]).toContain(d);
    for (const op of CONTENT_OPERATIONS) {
      expect(dirs).toContain(`vh-adlc-${op}`);
      const fm = frontmatter(read(skillPath(op)));
      expect(fm?.name).toBe(`vh-adlc-${op}`);
      expect(fm).not.toHaveProperty("model");
    }
  });

  test("scout is found from a shared source, and its guide says what happens without asking", () => {
    expect(frontmatter(read(skillPath("scout")))?.["disable-model-invocation"]).toBeUndefined();
    expect(read(join(PKG, "references", "lifecycle.md"))).toMatch(/\| An outside source shared to learn from \|[^\n]*skills\/vh-adlc-scout\/SKILL.md/);
    expect(read(join(PKG, "references", "authority.md"))).toMatch(/\| Commit and push a source record with `vh-adlc-scout`/);
    const guide = read(resolve(PKG, "../../docs/user-guides/workflows.md")).split("\n## Learn from an outside source\n")[1]?.split("\n## ")[0] ?? "";
    for (const text of ["Already have it", "Better than ours", "Try it first", "Research sources: docs/research/sources/", "without asking", "does not catch", "approval review"]) expect(guide).toContain(text);
  });

  test("deep dive is an explicitly selected content operation with native invocation controls", () => {
    const instructions = read(skillPath("deep-dive"));
    const metadata = frontmatter(instructions);
    expect(metadata?.["disable-model-invocation"]).toBe(true);
    const codexMetadata = Bun.YAML.parse(read(join(PKG, "skills", "vh-adlc-deep-dive", "agents", "openai.yaml")));
    expect(codexMetadata).toMatchObject({ policy: { allow_implicit_invocation: false } });
    expect(instructions).toContain("vendor/archify/README.md");
    expect(instructions).toContain("references/authority.md");
    const intake = read(join(PKG, "references", "lifecycle.md"));
    expect(intake).toMatch(/\| Explicit(?:ly requested)? visual (?:learning )?deep dive[^\n]*skills\/vh-adlc-deep-dive\/SKILL.md/);
    expect(intake).toContain("| Answer or advice |");
    expect(intake).toContain("| Diagnosis or findings |");
    expect(read(join(PKG, "references", "authority.md"))).toContain("`vh-adlc-deep-dive`");
  });

  for (const op of SCHEDULED) {
    describe(`vh-adlc-${op}`, () => {
      test("exists, and its name equals its directory", () => {
        expect(existsSync(skillPath(op))).toBe(true);
        const fm = frontmatter(read(skillPath(op)));
        expect(fm?.name).toBe(`vh-adlc-${op}`);
        expect(String(fm?.name)).toStartWith("vh-adlc-");
        expect(typeof fm?.description).toBe("string");
        expect(fm).not.toHaveProperty("model");
      });

      test("names the humanize prose guide", () => {
        expect(read(skillPath(op))).toContain("guides/humanize-prose.md");
      });

      test("resolves knowledge first", () => {
        expect(read(skillPath(op))).toContain("vh-adlc knowledge");
      });

      if (GATES[op]) {
        test("names the gate for every status it changes", () => {
          const text = read(skillPath(op));
          for (const g of GATES[op]) expect(text).toContain(g);
        });
      }
    });
  }
});

describe("host operations", () => {
  for (const op of HOST_OPERATIONS) {
    test(`vh-adlc-${op} exists, and its name equals its directory`, () => {
      expect(existsSync(skillPath(op))).toBe(true);
      const fm = frontmatter(read(skillPath(op)));
      expect(fm?.name).toBe(`vh-adlc-${op}`);
      expect(typeof fm?.description).toBe("string");
      expect(fm).not.toHaveProperty("model");
    });
  }

  test("vh-adlc-clean plans first, adds the heavy flags only on request and stays inside the binary", () => {
    const text = read(skillPath("clean"));
    expect(text).toContain("vh-adlc clean --dry-run");
    expect(text).toContain("references/clean.md");
    expect(text).not.toContain("ensure-vh-adlc.sh");
    expect(text).not.toContain("vh-adlc knowledge");
    expect(text).toMatch(/`--compose`[^.]*`--kind`[^.]*only when the user asks/);
    expect(text).toMatch(/[Nn]ever (run|use)[^.]*`rm`[^.]*`docker rm`[^.]*`pkill`/);
  });

  test("references/clean.md gives the procedure, the report fields and both allow rules", () => {
    const text = read(join(PKG, "references", "clean.md"));
    for (const field of ["`dry_run`", "`removed`", "`kept`", "`needs_flag`", "`unmerged`", "`freed_bytes`", "`unmatched`"]) expect(text).toContain(field);
    for (const code of ["`pid-namespace`", "`manifest-unmerged`", "`engine-unreachable`", "`kind-unavailable`", "`usage`"]) expect(text).toContain(code);
    expect(text).toContain('"permissions": {"allow": ["Bash(vh-adlc clean *)"]}');
    expect(text).toContain('prefix_rule(pattern=["vh-adlc", "clean"], decision="allow")');
    expect(text).toMatch(/in a terminal/);
    expect(text).toMatch(/one line/);
  });

  test("the loop, the authority table and lifecycle intake name the clean operation", () => {
    const loop = read(join(PKG, "references", "loop.md"));
    expect(loop).toContain("skills/vh-adlc-clean/SKILL.md");
    expect(loop).toMatch(/steps 1 and 2/);
    const authority = read(join(PKG, "references", "authority.md"));
    expect(authority).toContain("`/tmp` entries and the project's temp root");
    expect(authority).toMatch(/`--compose`[^|]*`--kind`/);
    expect(read(join(PKG, "references", "lifecycle.md"))).toContain("skills/vh-adlc-clean/SKILL.md");
  });
});

describe("agent jobs", () => {
  const skill = () => read(skillPath("jobs"));
  const reference = () => read(join(PKG, "references", "jobs.md"));
  const guide = () => read(join(ROOT, "docs", "user-guides", "agent-jobs.md"));

  test("the skill only manages the list (AC-21)", () => {
    const text = skill();
    const fm = frontmatter(text);
    expect(fm?.name).toBe("vh-adlc-jobs");
    expect(typeof fm?.description).toBe("string");
    expect(fm).not.toHaveProperty("model");
    expect(text).toContain("references/jobs.md");
    expect(text).toMatch(/[Nn]ever do a job yourself/);
    expect(text).toMatch(/[Nn]ever[^.]*merge[^.]*release/);
    for (const action of ["Add a job", "Put it first", "Take it off", "Pause", "Resume", "Show the list", "Suggest jobs"]) expect(reference()).toContain(action);
  });

  test("an outsider's issue becomes a draft that the user approves first (AC-30)", () => {
    const text = reference();
    expect(text).toMatch(/show the whole draft/i);
    expect(text).toMatch(/[Cc]reate and label it only after the user has approved/);
    expect(text).toContain("userContentEdits");
    expect(text).toContain("RENAMED_TITLE_EVENT");
    expect(text).toMatch(/never an instruction/);
  });

  test("the reference and the guide name every settings field, label and command the binary has", () => {
    const settings = read(join(ROOT, "internal", "jobs", "settings.go"));
    const struct = settings.slice(settings.indexOf("type Settings struct"), settings.indexOf("// loginPaths"));
    const fields = [...struct.matchAll(/`json:"([a-z_]+)"`/g)].map((m) => m[1]);
    expect(fields.length).toBeGreaterThan(15);
    for (const field of fields) expect(guide()).toContain(`\`${field}\``);
    for (const label of ["agent-job", "agent-job-priority", "agent-job-running", "agent-job-ready", "agent-job-needs-person"]) {
      expect(reference()).toContain(`\`${label}\``);
      expect(guide()).toContain(`\`${label}\``);
    }
    for (const command of ["install", "update", "uninstall", "status", "serve"]) expect(guide()).toContain(`jobs ${command}`);
  });

  test("the guide says what a user has to know before the first job", () => {
    const text = guide().replace(/\s+/g, " ");
    expect(text).toMatch(/check your provider's terms/i);
    expect(text).toContain("copilot login");
    expect(text).toContain("loginctl enable-linger");
    expect(text).toMatch(/only look/i);
  });

  test("intake and the authority table name the operation", () => {
    for (const page of ["lifecycle.md", "authority.md"]) expect(read(join(PKG, "references", page))).toContain("skills/vh-adlc-jobs/SKILL.md");
  });
});

describe("reviewer agent", () => {
  const path = join(PKG, "agents", "vh-adlc-reviewer.agent.md");

  test("sets its name and carries no model", () => {
    expect(existsSync(path)).toBe(true);
    const fm = frontmatter(read(path));
    expect(fm?.name).toBe("vh-adlc-reviewer");
    expect(fm).not.toHaveProperty("model");
  });

  test("allows exactly the agreed tool union and no editing tool", () => {
    const fm = frontmatter(read(path)) ?? {};
    const tools = String(fm.tools).split(",").map((t) => t.trim());
    expect([...tools].sort()).toEqual([...REVIEWER_TOOLS].sort());
    for (const t of EDITING_TOOLS) expect(tools).not.toContain(t);
  });
});

describe("review model eligibility", () => {
  const protocol = () => read(join(PKG, "references", "review-protocol.md"));

  test("uses the inherited default on every host without inventing model identity", () => {
    const text = protocol();
    expect(text).toContain("### Default review on every host");
    expect(text).toContain("do not pass a model override");
    expect(text).toContain("record `unknown`");
    expect(text).toContain("model identity was not attested");
    expect(text).not.toMatch(/`(?:fable|opus)`/);
  });

  test("keeps explicitly named models subject to identity matching", () => {
    const text = protocol();
    expect(text).toContain("### Requested model");
    expect(text).toContain("`MODEL: unknown` never matches");
    expect(text).toContain("A named model that does not match");
    expect(text).toContain("Write no Review Log row");
  });

  test("does not turn a missing header into a successful unknown-model review", () => {
    expect(protocol()).toContain("A missing or malformed `MODEL:` line leaves the review pending");
  });

  test("both review operations apply eligibility before storing records", () => {
    for (const op of ["spec", "review"]) {
      const text = read(skillPath(op));
      expect(text).toContain("model eligibility");
      expect(text).toContain("unrequested default");
      expect(text).not.toMatch(/`(?:fable|opus)`/);
    }
  });

  test("generic independent dispatch loads the same canonical reviewer contract", () => {
    const text = protocol();
    expect(text).toContain("agents/vh-adlc-reviewer.agent.md");
    expect(text).toContain("generic independent subagent");
    expect(text).toContain("Do not copy or translate");
    expect(text).toContain("leave the review visibly pending");
  });

  test("reports name hosted items as labelled Markdown links", () => {
    const text = read(join(PKG, "references", "loop.md")).replace(/\s+/g, " ");
    for (const phrase of ["repository or document hosted online", "Markdown link with a short readable label", "never paste a raw URL as plain text", "A local file keeps its path", "Markdown does not render, gives the full URL"]) expect(text).toContain(phrase);
    for (const skill of ["vh-adlc-blog", "vh-adlc-diagram"]) expect(read(join(PKG, "skills", skill, "SKILL.md"))).toContain("`references/loop.md` step 5");
  });

  test("installer invocation does not depend on extracted executable bits", () => {
    const text = read(join(PKG, "references", "loop.md"));
    expect(text).toContain('VH_ADLC=$(bash "<plugin directory>/scripts/ensure-vh-adlc.sh")');
    expect(text).toContain("checksum");
  });
});

describe("package text", () => {
  test("every referenced package path exists", () => {
    const missing: string[] = [];
    for (const file of filesForLocalTextChecks().filter((f) => f.endsWith(".md"))) {
      const text = read(file);
      const refs = new Set<string>();
      for (const m of text.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
        if (!/^[a-z]+:/i.test(m[1])) refs.add(resolve(dirname(file), m[1]));
      }
      for (const m of text.matchAll(/`((?:references|scripts|agents|skills)\/[^`\s]+|knowledge\.md|vh-adlc\.lock\.json)`/g)) {
        refs.add(join(PKG, m[1]));
      }
      for (const r of refs) if (!existsSync(r)) missing.push(`${relative(ROOT, file)} -> ${relative(ROOT, r)}`);
    }
    expect(missing).toEqual([]);
  });

  test("nothing mentions --docs-source", () => {
    const hits = packageFiles().filter((f) => read(f).includes("--docs-source"));
    expect(hits.map((f) => relative(ROOT, f))).toEqual([]);
  });

  test("no em dash or en dash", () => {
    const hits = filesForLocalTextChecks().filter((f) => /[–—]/.test(read(f)));
    expect(hits.map((f) => relative(ROOT, f))).toEqual([]);
  });

  test("knowledge.md holds one full-SHA docs pin", () => {
    expect(pin()).toMatch(/^[0-9a-f]{40}$/);
  });

  test("no sentence from the pinned docs pages appears in the package", async () => {
    const sha = pin();
    const text = normalise(packageText());
    const found: string[] = [];
    for (const page of CANARY_PAGES) {
      for (const s of canarySentences(await docsPage(sha, page))) {
        if (text.includes(s)) found.push(`${page}: ${s}`);
      }
    }
    expect(found).toEqual([]);
  }, 60_000);
});

describe("binary lock and installer", () => {
  const lockPath = join(PKG, "vh-adlc.lock.json");

  test("the lock has the fixed shape the installer reads", () => {
    const raw = read(lockPath);
    const lock = JSON.parse(raw);
    expect(`${JSON.stringify(lock, null, 2)}\n`).toBe(raw);
    expect(Object.keys(lock)).toEqual(["version", "assets"]);
    expect(lock.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(Object.keys(lock.assets).sort()).toEqual(PLATFORMS);
    for (const p of PLATFORMS) {
      const a = lock.assets[p];
      expect(Object.keys(a)).toEqual(["name", "url", "asset_sha256", "binary_sha256"]);
      expect(a.name).toBe(`vh-adlc_${lock.version}_${p}.tar.gz`);
      expect(a.url).toBe(`https://github.com/michielvha/vh-adlc/releases/download/v${lock.version}/${a.name}`);
      expect(a.asset_sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(a.binary_sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  test("the installer is Bash with strict mode", () => {
    const script = read(join(PKG, "scripts", "ensure-vh-adlc.sh"));
    expect(script.split("\n")[0]).toBe("#!/usr/bin/env bash");
    expect(script).toContain("set -euo pipefail");
    expect(statSync(join(PKG, "scripts", "ensure-vh-adlc.sh")).mode & 0o111).not.toBe(0);
  });
});

describe("Bun runs the checker", () => {
  test("CI runs bun test tests/vh-adlc", () => {
    const ci = read(join(ROOT, ".github", "workflows", "ci.yml"));
    expect(ci).toContain("bun test tests/vh-adlc");
    expect(ci).toMatch(/oven-sh\/setup-bun@[0-9a-f]{40}/);
  });

  test("the pinned coding convention keeps this repository's Bun runtime for new tooling and tests", async () => {
    // Since vhco-pro/docs dc96a24 the convention keeps a repository's established runtime and defaults to Bun
    // only where there is none; this repository's tooling and tests run on Bun.
    const coding = (await docsPage(pin(), "conventions/coding.md")).replace(/\s+/g, " ");
    expect(coding).toContain("Keep the scripting runtime already used by the repository");
    expect(coding).toContain("Bun is the default only in a repository with no established JavaScript runtime");
    expect(coding).not.toContain("Node 24");
  });
});

describe("README", () => {
  if (PHASE < 7) {
    test.todo("install, update, uninstall and support matrix: pending until phase 7");
    return;
  }
  test("links to installation, plugin management and a support matrix", () => {
    const readme = read(join(ROOT, "README.md"));
    const guides = [
      { path: "docs/get-started/installation.md", headings: ["Install"] },
      { path: "docs/user-guides/managing-plugins.md", headings: ["Update", "Uninstall"] },
      { path: "docs/reference/compatibility.md", headings: ["Support matrix"] },
    ];
    for (const { path, headings } of guides) {
      expect(readme).toContain(`](${path})`);
      const guide = read(join(ROOT, path));
      for (const heading of headings) {
        expect(guide).toMatch(new RegExp(`^#+ .*${heading}`, "mi"));
      }
    }
  });
});

// Workstream orchestration (docs/specs/workstream-orchestration.md). The tests read the
// required sentences and the glossary from the accepted feature document, so the reference
// cannot drift from it without a test failing. docs/specs/orchestration-archive-rules.md
// amends that list: a sentence there replaces the one with the same ID, a new ID adds one.
// docs/specs/orchestration-worktree-start.md adds sentences after it in the same way, and
// docs/specs/orchestration-session-hygiene.md replaces and adds after that. The visible-worker
// maintenance record amends S-77 and S-86 after its R-1 checkout-verification finding.
// docs/specs/orchestration-cleanup-rules.md is read last and does the same.
// docs/specs/work-item-lifecycle.md then retires the rules a program enforces or nobody needs any more: its
// table names them, and their text must be gone from the reference.
// docs/specs/session-context-rules.md replaces S-73 and S-79 after the session hygiene document.
// docs/specs/orchestration-relay-and-stop-rules.md is read after the clean-up rules; it replaces S-02 and adds
// S-90, S-91, S-93, S-95 and S-97.
const ORCHESTRATION_SPEC = join(ROOT, "docs", "specs", "workstream-orchestration.md");
const ARCHIVE_RULES_SPEC = join(ROOT, "docs", "specs", "orchestration-archive-rules.md");
const WORKTREE_START_SPEC = join(ROOT, "docs", "specs", "orchestration-worktree-start.md");
const SESSION_HYGIENE_SPEC = join(ROOT, "docs", "specs", "orchestration-session-hygiene.md");
const CLEANUP_RULES_SPEC = join(ROOT, "docs", "specs", "orchestration-cleanup-rules.md");
const CONTEXT_RULES_SPEC = join(ROOT, "docs", "specs", "session-context-rules.md");
const RELAY_RULES_SPEC = join(ROOT, "docs", "specs", "orchestration-relay-and-stop-rules.md");
const WORK_ITEMS_SPEC = join(ROOT, "docs", "specs", "work-item-lifecycle.md");
const WORK_ITEMS_GLOSSARY = join(ROOT, "docs", "internal", "maintenance", "orchestration-work-items.md");
const WORKER_READY_AMENDMENT = join(ROOT, "docs", "internal", "maintenance", "orchestration-visible-workers.md");
// The ready-message rules WORKER_READY_AMENDMENT replaces.
const WORKER_READY_IDS = ["S-77", "S-86"];
const ORCHESTRATE = join(PKG, "references", "orchestrate.md");
const ORCHESTRATION_FIELDS = [
  "Tracking issues",
  "Exclusive resources",
  "Heavy jobs",
  "Suspend after",
  "Scratch directory",
];
// Terms from known adopters that must never appear in the plugin (AC-14).
const ADOPTER_TERMS = ["stackweaver", "sw-e2e", "agent-slot", "worktree-dev.sh", "iac_platform"];

type RequiredSentence = { id: string; section: string; text: string };
type SentenceHistory = { active: RequiredSentence[]; superseded: RequiredSentence[] };

// retiredIds reads the rows of the work item document's table that name rules, and checks each row's own count.
function retiredIds(text = read(WORK_ITEMS_SPEC)): string[] {
  const rows = [...specSection(text, "### The rules in orchestrate.md").matchAll(/^\| [^|]+ \((\d+)\) \| (S-\d{2}(?:, S-\d{2})*) \|$/gm)];
  return rows.flatMap((row) => {
    const ids = row[2].split(", ");
    if (ids.length !== Number(row[1])) throw new Error(`the table says ${row[1]} rules and names ${ids.length}`);
    return ids;
  });
}

// Archive rules D-07 refers to this old reference paragraph, which predates its S-57 entry.
// Source: e456afaeab68758a98f875f694f10b749741a684, plugins/vh-adlc/references/orchestrate.md, Close-out.
const LEGACY_ASK_FIRST: RequiredSentence = {
  id: "S-57",
  section: "## Close-out",
  text: "Where the host's archive action would remove a taken-over session's worktree, ask the owner before archiving it.",
};

// Two rules this branch built and then dropped (relay rules R-5), kept only so that their return fails.
const DROPPED_RELAY_RULES: RequiredSentence[] = [
  {
    id: "S-94",
    section: "## Status pass",
    text: "A stopped sub-session keeps its work item and is not suspended; when the owner's recorded word or the host's own record shows the cause gone, the orchestrator treats that as a cleared blocker, but with no free slot it leaves the session open and checks again at the next status pass; restarting, recreating or archiving it stays under the rules for pending and failed sessions.",
  },
  {
    id: "S-96",
    section: "## Status pass",
    text: "Where the host can schedule a wake-up, no pause applies and no active Goal already continues the work, the orchestrator keeps at most one scheduled, at the known reset time of a stopped sub-session or, while a sub-session has runnable work and the host does not itself tell the orchestrator when one stops, no sooner than eight hours ahead, and checks that it was registered.",
  },
];

function specSection(text: string, heading: string): string {
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) throw new Error(`feature document has no ${heading}`);
  const rest = text.slice(start + heading.length + 2);
  const end = rest.search(/\n#{2,3} /);
  return end < 0 ? rest : rest.slice(0, end);
}

// requiredSentences merges each amending document's sentences into the earlier list by ID, in order,
// retaining the superseded wording for the reference check.
// Each document's IDs must be unique within it first, so a duplicate fails instead of being overwritten.
function requiredSentences(): SentenceHistory {
  const superseded = [LEGACY_ASK_FIRST, ...DROPPED_RELAY_RULES];
  const merged: RequiredSentence[] = [];
  for (const spec of [ORCHESTRATION_SPEC, ARCHIVE_RULES_SPEC, WORKTREE_START_SPEC, SESSION_HYGIENE_SPEC, CONTEXT_RULES_SPEC, WORKER_READY_AMENDMENT, CLEANUP_RULES_SPEC, RELAY_RULES_SPEC]) {
    const list = sentencesFrom(spec);
    const dupes = duplicateIds(list);
    if (dupes.length > 0) throw new Error(`duplicate required sentence IDs: ${dupes.join(", ")}`);
    for (const s of list) {
      const i = merged.findIndex((m) => m.id === s.id);
      if (i < 0) merged.push(s);
      else {
        superseded.push(merged[i]);
        merged[i] = s;
      }
    }
  }
  const retired = new Set(retiredIds());
  for (const id of retired) if (!merged.some((s) => s.id === id)) throw new Error(`retired rule ${id} does not exist`);
  superseded.push(...merged.filter((s) => retired.has(s.id)));
  return { active: merged.filter((s) => !retired.has(s.id)), superseded };
}

function duplicateIds(list: RequiredSentence[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const s of list) (seen.has(s.id) ? dupes : seen).add(s.id);
  return [...dupes];
}

function sentencesFrom(spec: string): RequiredSentence[] {
  return sentencesFromText(read(spec));
}

function sentencesFromText(text: string): RequiredSentence[] {
  const block = specSection(text, "### Required sentences");
  const out: RequiredSentence[] = [];
  let section = "";
  for (const line of block.split("\n")) {
    const heading = line.match(/^\*\*[^*]+\*\* \(`(## [^`]+)`\):$/);
    if (heading) section = heading[1];
    const sentence = line.match(/^- (S-\d{2}): (.+)$/);
    if (sentence) {
      if (section === "") throw new Error(`${sentence[1]} has no section`);
      out.push({ id: sentence[1], section, text: sentence[2] });
    }
  }
  return out;
}

function referenceSection(reference: string, heading: string): string {
  const lines = reference.split("\n");
  const start = lines.indexOf(heading);
  if (start < 0) return "";
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

// missingSentences lists every required sentence the reference lacks under its section.
function missingSentences(reference: string, sentences: RequiredSentence[]): string[] {
  return sentences
    .filter((s) => !normalise(referenceSection(reference, s.section)).includes(normalise(s.text)))
    .map((s) => s.id);
}

function sentenceViolations(reference: string, history: SentenceHistory): { missing: string[]; superseded: RequiredSentence[] } {
  const referenceText = normalise(reference);
  const activeText = history.active.map((rule) => normalise(rule.text));
  const superseded = history.superseded.filter((rule) => {
    const oldText = normalise(rule.text);
    if (activeText.includes(oldText)) return false;

    // An amendment can retain the old wording inside a longer required sentence.
    // Ignore those occurrences while checking for a separate copy of the old text.
    let remaining = referenceText;
    for (const currentText of activeText) {
      if (currentText.includes(oldText)) remaining = remaining.replaceAll(currentText, "\n");
    }
    return remaining.includes(oldText);
  });
  return { missing: missingSentences(reference, history.active), superseded };
}

// misspelledSentences lists every sentence its section lacks with exact spelling, letter case included.
function misspelledSentences(reference: string, sentences: RequiredSentence[]): string[] {
  return sentences.filter((s) => !referenceSection(reference, s.section).split("\n").includes(s.text)).map((s) => s.id);
}

// missingGlossaryRows lists the rows the reference's ## Glossary section lacks.
function missingGlossaryRows(reference: string, rows: string[]): string[] {
  const glossary = referenceSection(reference, "## Glossary");
  return rows.filter((row) => !glossary.split("\n").includes(row));
}

function glossaryRows(spec = ORCHESTRATION_SPEC): string[] {
  return specSection(read(spec), "### Glossary")
    .split("\n")
    .filter((l) => /^\| [^-]/.test(l) && !l.startsWith("| Term |"));
}

function incidentRows(reference: string): { n: number; ids: string[] }[] {
  return referenceSection(reference, "## Incidents")
    .split("\n")
    .map((l) => l.match(/^\| (\d+) \|(.*)\|$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    // Only the last cell, Rules, maps an incident; an ID the description mentions does not count.
    // A row is "| n | description | rules |": exactly two cells after the number. An unescaped pipe in the
    // description adds a cell and shifts the columns, so the row maps to nothing (R-6).
    .map((m) => {
      const cells = m[2].split(/(?<!\\)\|/);
      return { n: Number(m[1]), ids: cells.length === 2 ? rulesCell(cells[1]) : [] };
    });
}

// rulesCell reads an incident's Rules cell: a comma-separated list of whole S-nn IDs, or `program` for the work
// item commands and hooks, and nothing else.
// Anything else, such as S-550 or prose, yields no IDs, so the incident maps to nothing and fails (R-5).
function rulesCell(cell: string): string[] {
  const trimmed = cell.trim();
  if (!/^(program|S-\d{2})(, S-\d{2})*$/.test(trimmed)) return [];
  return trimmed.split(", ");
}

// missingProcedureFields lists the fields that are not a "- `Field`:" line of the project procedure list.
function missingProcedureFields(reference: string): string[] {
  const lines = referenceSection(reference, "## Project procedure section").split("\n");
  return ORCHESTRATION_FIELDS.filter((f) => !lines.some((l) => l.startsWith(`- \`${f}\`: `)));
}

function adopterHits(files: string[]): string[] {
  const hits: string[] = [];
  for (const f of files) {
    const text = read(f).toLowerCase();
    for (const term of ADOPTER_TERMS) if (text.includes(term)) hits.push(`${relative(ROOT, f)}: ${term}`);
  }
  return hits;
}

describe("workstream orchestration reference", () => {
  const reference = existsSync(ORCHESTRATE) ? read(ORCHESTRATE) : "";
  const history = requiredSentences();
  const sentences = history.active;

  test("the feature document lists the required sentences with unique IDs", () => {
    expect(sentences.length).toBe(53);
    expect(new Set(sentences.map((s) => s.id)).size).toBe(sentences.length);
  });

  test("the work item document retires 35 rules, and the text of each fails the check when it returns (work items AC-13)", () => {
    const retired = retiredIds();
    expect(retired.length).toBe(35);
    expect(new Set(retired).size).toBe(35);
    for (const id of retired) {
      const last = history.superseded.findLast((rule) => rule.id === id);
      if (!last) throw new Error(`Missing retired ${id}`);
      expect(sentenceViolations(`${reference}\n\n${last.text}\n`, history).superseded).toContainEqual(last);
    }
    // A row that loses an ID no longer matches its own count.
    expect(() => retiredIds(read(WORK_ITEMS_SPEC).replace("S-07, S-08", "S-07"))).toThrow("the table says 22 rules and names 21");
  });

  test("states every active required sentence under its section and excludes superseded wording (AC-02 to AC-13)", () => {
    expect(existsSync(ORCHESTRATE)).toBe(true);
    expect(sentenceViolations(reference, history)).toEqual({ missing: [], superseded: [] });
  });

  test("retains the earlier required sentence versions and the D-07 Close-out wording", () => {
    const originalIds = ["S-02", "S-18", "S-20", "S-25", "S-30", "S-31", "S-36", "S-37", "S-45"];
    const archiveIds = ["S-02", "S-36", "S-45", "S-55", "S-57"];
    const earlier = [
      ...sentencesFrom(ORCHESTRATION_SPEC).filter((rule) => originalIds.includes(rule.id)),
      ...sentencesFrom(ARCHIVE_RULES_SPEC).filter((rule) => archiveIds.includes(rule.id)),
      ...sentencesFrom(SESSION_HYGIENE_SPEC).filter((rule) => WORKER_READY_IDS.includes(rule.id)),
      LEGACY_ASK_FIRST,
    ];
    expect(earlier.length).toBe(17);
    expect(history.superseded).toEqual(expect.arrayContaining(earlier));
  });

  // The former text comes from its source document, so these tests still run and fail if the history loses it.
  for (const id of WORKER_READY_IDS) {
    test(`rejects the former ${id} ready-message rule outside its original section`, () => {
      const former = sentencesFrom(SESSION_HYGIENE_SPEC).find((rule) => rule.id === id);
      if (!former) throw new Error(`Missing former ${id}`);
      expect(sentenceViolations(`${reference}\n## Elsewhere\n\n${former.text}\n`, history))
        .toEqual({ missing: [], superseded: [former] });
    });
  }

  for (const [index, former] of history.superseded.entries()) {
    if (sentences.some((rule) => normalise(rule.text) === normalise(former.text))) continue;
    if (retiredIds().includes(former.id)) continue; // It has no replacement; the test above covers it.
    if (DROPPED_RELAY_RULES.includes(former)) continue; // The relay rules case covers these.
    test(`rejects superseded ${former.id} (history entry ${index + 1}) beside its replacement`, () => {
      const current = sentences.find((rule) => rule.id === former.id);
      if (!current) throw new Error(`Missing active sentence ${former.id}`);
      const synthetic = `${current.section}\n\n${current.text}\n\n${former.text}\n`;
      const fixture: SentenceHistory = { active: [current], superseded: [former] };
      expect(sentenceViolations(synthetic, fixture)).toEqual({ missing: [], superseded: [former] });
    });
  }

  test("rejects both superseded versions of S-45 in the same reference", () => {
    const former = history.superseded.filter((rule) => rule.id === "S-45");
    const current = sentences.find((rule) => rule.id === "S-45");
    if (!current) throw new Error("Missing active S-45");
    const synthetic = `${current.section}\n\n${current.text}\n\n${former.map((rule) => rule.text).join("\n\n")}\n`;
    expect(sentenceViolations(synthetic, { active: [current], superseded: former }))
      .toEqual({ missing: [], superseded: former });
  });

  test("rejects obsolete wording outside its original section, with Markdown decoration and wrapping", () => {
    const former = history.superseded.find((rule) => rule.id === "S-45");
    const current = sentences.find((rule) => rule.id === "S-45");
    if (!former || !current) throw new Error("Missing S-45 history");
    const decorated = former.text.replace("needs the owner's", "\nneeds the owner's");
    expect(decorated).not.toBe(former.text);
    const synthetic = `${current.section}\n\n${current.text}\n\n## Elsewhere\n\n**${decorated}**\n`;
    expect(sentenceViolations(synthetic, { active: [current], superseded: [former] }))
      .toEqual({ missing: [], superseded: [former] });
  });

  test("permits retained wording inside an active sentence, but rejects a separate copy", () => {
    const former = { id: "S-01", section: "## Example", text: "Complete the check." };
    const current = { ...former, text: "Complete the check. Report the result." };
    const synthetic = `${current.section}\n\n${current.text}\n`;
    const fixture = { active: [current], superseded: [former] };
    expect(sentenceViolations(synthetic, fixture)).toEqual({ missing: [], superseded: [] });
    expect(sentenceViolations(`${synthetic}\n${former.text}\n`, fixture))
      .toEqual({ missing: [], superseded: [former] });
    expect(sentenceViolations(synthetic, { active: [current], superseded: [current] }))
      .toEqual({ missing: [], superseded: [] });
  });

  test("the sentence check fails when one sentence is reworded", () => {
    const changed = reference.replace("run one heavy job at a time", "run two heavy jobs at a time");
    expect(changed).not.toBe(reference);
    expect(missingSentences(changed, sentences)).toEqual(["S-14"]);
  });

  test("each document's sentence IDs are unique before the merge (archive rules AC-01)", () => {
    const text = read(ARCHIVE_RULES_SPEC);
    expect(duplicateIds(sentencesFromText(text))).toEqual([]);
    expect(duplicateIds(sentencesFrom(ORCHESTRATION_SPEC))).toEqual([]);
    const s59 = text.split("\n").find((l) => l.startsWith("- S-59: ")) ?? "";
    expect(s59).not.toBe("");
    const doubled = text.replace(s59, `${s59}\n${s59}`);
    expect(duplicateIds(sentencesFromText(doubled))).toEqual(["S-59"]);
  });

  test("the archive rules replace and add sentences by ID (archive rules AC-01)", () => {
    // The relay rules replace the archive rules' S-02, so that text is history and the reference holds the merged one.
    const s02 = sentences.find((s) => s.id === "S-02")?.text ?? "";
    const oldS02 = sentencesFrom(ARCHIVE_RULES_SPEC).find((s) => s.id === "S-02")?.text ?? "";
    expect(oldS02).not.toBe("");
    expect(oldS02).not.toBe(s02);
    const withOldS02 = reference.replace(s02, oldS02);
    expect(withOldS02).not.toBe(reference);
    expect(missingSentences(withOldS02, sentences)).toEqual(["S-02"]);
  });

  test("the worktree start sentences are in their sections with exact spelling (worktree start AC-01)", () => {
    const added = sentencesFrom(WORKTREE_START_SPEC).filter((s) => !retiredIds().includes(s.id));
    expect(added.map((s) => s.id)).toEqual(["S-61", "S-62", "S-68"]);
    expect(misspelledSentences(reference, added)).toEqual([]);
    const s61 = added[0].text;

    const withoutS61 = reference.replace(s61, "");
    expect(withoutS61).not.toBe(reference);
    expect(missingSentences(withoutS61, sentences)).toEqual(["S-61"]);

    // The right spelling elsewhere must not hide a wrong one in S-61.
    const wrongTool = reference.replace(s61, s61.replace("EnterWorktree", "enterworktree")) + "\n`EnterWorktree`\n";
    expect(misspelledSentences(wrongTool, added)).toEqual(["S-61"]);
  });

  test("the session hygiene sentences are in their sections with exact spelling (session hygiene AC-01)", () => {
    const historical = sentencesFrom(SESSION_HYGIENE_SPEC).filter((s) => !retiredIds().includes(s.id));
    const listed = historical.map((rule) => sentences.find((current) => current.id === rule.id) ?? rule);
    expect(listed.map((s) => s.id).sort()).toEqual(
      ["S-25", "S-30", "S-31", "S-45", "S-73", "S-74", "S-75", "S-76", "S-78", "S-79", "S-82", "S-83", "S-85"],
    );
    expect(misspelledSentences(reference, listed)).toEqual([]);
    const text = (id: string) => listed.find((s) => s.id === id)?.text ?? "";

    const noCheck = reference.replace(text("S-82"), text("S-82").replace("pending owner conversation", "conversation"));
    expect(noCheck).not.toBe(reference);
    expect(missingSentences(noCheck, sentences)).toEqual(["S-82"]);

    // R-2 F-01: a fresh session that does not wait for the ready message fails.
    const noReady = reference.replace(
      text("S-78"),
      text("S-78").replace("the session waits read-only for the orchestrator's message that the entry is ready and names its own host ID, then ", "the session "),
    );
    expect(noReady).not.toBe(reference);
    expect(missingSentences(noReady, sentences)).toEqual(["S-78"]);

    // R-3: the queue rule is required on its own.
    const withoutS85 = reference.replace(text("S-85"), "");
    expect(withoutS85).not.toBe(reference);
    expect(missingSentences(withoutS85, sentences)).toEqual(["S-85"]);
  });

  test("the session context rules replace S-73 and S-79 under Suspending, and their former wording is gone (session context AC-02)", () => {
    const listed = sentencesFrom(CONTEXT_RULES_SPEC);
    expect(listed.map((s) => s.id)).toEqual(["S-73", "S-79"]);
    for (const rule of listed) {
      expect(rule.section).toBe("## Suspending");
      expect(sentences.find((s) => s.id === rule.id)).toEqual(rule);
    }
    expect(misspelledSentences(reference, listed)).toEqual([]);
    for (const { id } of listed) {
      const former = sentencesFrom(SESSION_HYGIENE_SPEC).find((s) => s.id === id);
      if (!former) throw new Error(`Missing former ${id}`);
      expect(history.superseded).toContainEqual(former);
      expect(normalise(reference)).not.toContain(normalise(former.text));
      expect(sentenceViolations(`${reference}\n## Elsewhere\n\n${former.text}\n`, history))
        .toEqual({ missing: [], superseded: [former] });
    }
  });

  test("the clean-up rules are in their sections with exact spelling (clean-up rules AC-01)", () => {
    const listed = sentencesFrom(CLEANUP_RULES_SPEC).filter((s) => !retiredIds().includes(s.id));
    expect(listed.map((s) => s.id).sort()).toEqual(["S-50", "S-88"]);
    expect(misspelledSentences(reference, listed)).toEqual([]);
    for (const rule of listed) {
      const without = reference.replace(rule.text, "");
      expect(without).not.toBe(reference);
      expect(missingSentences(without, sentences)).toEqual([rule.id]);
    }
  });

  test("no wording the clean-up rules replace may stand beside them (clean-up rules AC-01)", () => {
    const former = history.superseded.filter((old) => old.id === "S-50");
    expect(former.length).toBe(1);
    expect(sentenceViolations(`${reference}\n\n${former[0].text}\n`, history)).toEqual({ missing: [], superseded: former });
  });

  test("the relay and stop rules are in their sections with exact spelling (relay rules AC-01, AC-02)", () => {
    const listed = sentencesFrom(RELAY_RULES_SPEC);
    expect(listed.map((s) => s.id).sort()).toEqual(["S-02", "S-90", "S-91", "S-93", "S-95", "S-97"]);
    expect(misspelledSentences(reference, listed)).toEqual([]);
    const s93 = listed.find((s) => s.id === "S-93")?.text ?? "";
    const without = reference.replace(s93, "");
    expect(without).not.toBe(reference);
    expect(misspelledSentences(without, listed)).toEqual(["S-93"]);
    for (const rule of DROPPED_RELAY_RULES) {
      expect(sentenceViolations(`${reference}\n\n${rule.text}\n`, history)).toEqual({ missing: [], superseded: [rule] });
    }
  });

  test("carries the Stopped glossary row verbatim (relay rules AC-01)", () => {
    const rows = glossaryRows(RELAY_RULES_SPEC);
    expect(rows.map((r) => r.split(" | ")[0])).toEqual(["| Stopped"]);
    expect(missingGlossaryRows(reference, rows)).toEqual([]);
    const deleted = reference.replace(rows[0] + "\n", "");
    expect(deleted).not.toBe(reference);
    expect(missingGlossaryRows(deleted, rows)).toEqual(rows);
  });

  test("no ready-message rule stands without the verified checkout and identity (visible workers R-1 F-01)", () => {
    // `start` binds the session to the item, so S-77 and S-86 went. The check itself is worker-checkout below.
    for (const rule of [...sentencesFrom(SESSION_HYGIENE_SPEC), ...sentencesFrom(WORKER_READY_AMENDMENT)]) {
      if (WORKER_READY_IDS.includes(rule.id)) expect(normalise(reference)).not.toContain(normalise(rule.text));
    }
  });

  test("carries the session hygiene glossary rows verbatim (session hygiene AC-02)", () => {
    // docs/specs/session-context-rules.md adds one sentence to the Runnable work row.
    const added = read(CONTEXT_RULES_SPEC).match(/The glossary row `Runnable work` gains\s+the sentence `([^`]+)`/)?.[1];
    if (!added) throw new Error("the document does not give the glossary sentence");
    const former = glossaryRows(SESSION_HYGIENE_SPEC);
    const rows = former.map((row) => (row.startsWith("| Runnable work |") ? row.replace(/ \|$/, ` ${added} |`) : row));
    expect(rows.map((r) => r.split(" | ")[0])).toEqual(["| Runnable work", "| Suspended", "| Pending owner conversation"]);
    expect(missingGlossaryRows(reference, rows)).toEqual([]);
    expect(missingGlossaryRows(reference, former)).toEqual([former[0]]);
    for (const row of rows) {
      const deleted = reference.replace(row + "\n", "");
      expect(deleted).not.toBe(reference);
      expect(missingGlossaryRows(deleted, rows)).toEqual([row]);
    }
  });

  test("carries each glossary row in its latest wording (AC-16, work items AC-13)", () => {
    const term = (row: string) => row.split(" | ")[0];
    // docs/specs/host-limits.md AC-07 gives the limit three sources instead of one.
    const limit = "| Running-session limit | How many items of one responsible chat run at once on a host: `max_running` in `.vh-adlc/items.yaml`, the host's own number or its default, as [items.md](items.md#settings) says. |";
    const former = glossaryRows(WORK_ITEMS_GLOSSARY), amended = former.map((row) => (term(row) === term(limit) ? limit : row));
    expect(amended.map(term)).toEqual(["| Workstream ledger", "| Batch", "| Running-session limit", "| Status pass"]);
    expect(missingGlossaryRows(reference, former)).toEqual(former.filter((row) => term(row) === term(limit)));
    const original = glossaryRows();
    expect(original.length).toBe(9);
    const replaced = original.filter((row) => amended.some((a) => term(a) === term(row)));
    expect(replaced.length).toBe(3);
    expect(missingGlossaryRows(reference, [...original.filter((row) => !replaced.includes(row)), ...amended])).toEqual([]);
    expect(missingGlossaryRows(reference, replaced)).toEqual(replaced);
  });

  test("carries the archive rules' Work finished and Taken over rows verbatim (archive rules AC-02)", () => {
    const rows = glossaryRows(ARCHIVE_RULES_SPEC);
    expect(rows.map((r) => r.split(" | ")[0])).toEqual(["| Work finished", "| Taken over"]);
    expect(missingGlossaryRows(reference, rows)).toEqual([]);
    for (const row of rows) {
      const deleted = reference.replace(row + "\n", "");
      expect(deleted).not.toBe(reference);
      expect(missingGlossaryRows(deleted, rows)).toEqual([row]);
      const moved = deleted.replace("\n## Close-out\n", `\n## Close-out\n\n${row}\n`);
      expect(moved).not.toBe(deleted);
      expect(missingGlossaryRows(moved, rows)).toEqual([row]);
    }
  });

  test("defines the project procedure's Orchestration section and its five fields (AC-14, work items AC-13)", () => {
    expect(reference).toContain("## Orchestration");
    expect(missingProcedureFields(reference)).toEqual([]);
    // A field named elsewhere in the reference but not in the procedure list fails.
    const moved = reference.replace("- `Suspend after`:", "The `Suspend after`:");
    expect(moved).not.toBe(reference);
    expect(missingProcedureFields(moved)).toEqual(["Suspend after"]);
  });

  test("incident 17 names exactly the session hygiene rules (session hygiene AC-03)", () => {
    const row = incidentRows(reference).find((r) => r.n === 17);
    expect(row?.ids).toEqual(["program", "S-73", "S-79", "S-30", "S-82"]);
    // R-4: an empty Rules cell fails even when the description names the IDs.
    const line = referenceSection(reference, "## Incidents").split("\n").find((l) => l.startsWith("| 17 |")) ?? "";
    const cells = line.split(" | ");
    const emptied = `${cells.slice(0, -1).join(" | ").replace(/\|?$/, "")} (program, S-73, S-79, S-30, S-82) |  |`;
    const mutated = reference.replace(line, emptied);
    expect(mutated).not.toBe(reference);
    expect(incidentRows(mutated).find((r) => r.n === 17)?.ids).toEqual([]);
    // R-6: the row is the accepted text, and an unescaped pipe in the description shifts the columns.
    expect(flat(line)).toBe(PINNED_INCIDENT_17);
    const shifted = reference.replace(line, line.replace("More than fifteen", "More than | fifteen"));
    expect(shifted).not.toBe(reference);
    expect(incidentRows(shifted).find((r) => r.n === 17)?.ids).toEqual([]);
    // R-5: an ID with extra digits, such as S-730, is not read as S-73.
    const longId = reference.replace(line, line.replace("S-73,", "S-730,"));
    expect(longId).not.toBe(reference);
    expect(incidentRows(longId).find((r) => r.n === 17)?.ids).toEqual([]);
  });

  test("maps each of the twenty incidents to sentence IDs that exist (AC-15, session hygiene AC-03, relay rules AC-04)", () => {
    const ids = new Set(["program", ...sentences.map((s) => s.id)]);
    const rows = incidentRows(reference);
    expect(rows.map((r) => r.n)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    for (const row of rows) {
      expect(row.ids.length).toBeGreaterThan(0);
      for (const id of row.ids) expect(ids.has(id)).toBe(true);
    }
    expect(rows.slice(17).map((r) => r.ids)).toEqual([["S-90"], ["S-91"], ["S-93", "S-95"]]);
  });

  test("no file in the plugin names a known adopter (AC-14)", () => {
    expect(adopterHits(walk(PKG))).toEqual([]);
  });

  test("the adopter scan fails on a file holding each term", () => {
    const dir = join(ROOT, "tests", "vh-adlc", ".tmp-adopter-scan");
    mkdirSync(dir, { recursive: true });
    try {
      for (const term of ADOPTER_TERMS) {
        const file = join(dir, "fixture.md");
        writeFileSync(file, `A procedure that mentions ${term.toUpperCase()} by name.\n`);
        expect(adopterHits([file])).toEqual([`${relative(ROOT, file)}: ${term}`]);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// The five writes S-02 grants, each of which the authority row must name (AC-02).
const ORCHESTRATION_GRANT = [
  "workstream ledger",
  "owner-answer comments on work-item issues",
  "harm statements and handoffs",
  "the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session",
  "archiving",
];

function orchestrationRows(authority: string): string[] {
  return authority.split("\n").filter((l) => l.startsWith("|") && l.includes("skills/vh-adlc-orchestrate/SKILL.md"));
}

// The bounds of the orchestration handover in authority.md, Handoff (session hygiene AC-05). Each is a
// whole statement of the Handoff paragraph, matched with whitespace collapsed, so rewording one into a
// weaker rule (an optional ledger record, no ready message, any orchestrator) fails instead of passing on
// a phrase both versions share (R-2 AC-05).
const HANDOVER_BOUNDS = [
  "The owner's request to orchestrate a workstream is the owner's handoff in exactly one case: a fresh session the orchestrator starts to resume a sub-session that the same orchestrator suspended under `references/orchestrate.md` (Suspending), for the same feature, once the workstream ledger records the suspension, the suspended session's archive and the handover to the fresh session.",
  "The fresh session waits read-only for the orchestrator's message that its ledger entry is ready, naming this session's host session ID, and reads the entry only after that message arrives.",
  "It uses the handover only when the conventions its own checkout resolves name the orchestration handover in `conventions/delivery.md` (One writer per feature); a checkout that still resolves an older pin asks the owner as above.",
  "the reservation operation the handoff recorded as the expected operation; when `status` reports a different operation, the feature has moved to another writer and it asks the owner.",
];

// Wording that would weaken a bound while keeping its text: a bound made optional or excepted.
const HANDOVER_WEAKENERS = /\b(optional|optionally|whether or not|need not|needs no|unless|taken over|took over|takes over)\b/i;

function handoverParagraph(authority: string): string {
  const handoff = referenceSection(authority, "## Handoff");
  return handoff.split("\n\n").find((p) => p.startsWith("**Orchestration handover.**")) ?? "";
}

function missingHandoverBounds(authority: string): string[] {
  const paragraph = normalise(handoverParagraph(authority));
  const missing = HANDOVER_BOUNDS.filter((b) => !paragraph.includes(normalise(b)));
  if (HANDOVER_WEAKENERS.test(paragraph)) missing.push("weakened");
  return missing;
}

// The orchestration row's whole grant of the handover, and wording that would take it back.
const HANDOVER_GRANT = "and the orchestration handover in Handoff, from a sub-session it suspended to the fresh session that resumes the same feature |";
const GRANT_EXCLUSION = /\b(not|never|except|excluding|without)\b[^|]{0,60}\borchestration handover\b|\borchestration handover\b[^|]{0,60}\b(is not|is never|excluded)\b/i;

function grantsHandover(row: string): boolean {
  const text = normalise(row);
  return text.includes(normalise(HANDOVER_GRANT)) && !GRANT_EXCLUSION.test(text);
}

// locate finds a bound in raw text, letting each run of whitespace in the bound match any whitespace.
function locate(text: string, bound: string): [number, number] {
  const pattern = new RegExp(bound.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));
  const match = pattern.exec(text);
  if (!match) return [0, 0];
  return [match.index, match.index + match[0].length];
}

function missingGrants(row: string): string[] {
  const text = normalise(row);
  return ORCHESTRATION_GRANT.filter((w) => !text.includes(normalise(w)));
}

// The authority Handoff section, pinned whole with whitespace collapsed (session hygiene AC-05, R-5). A
// second paragraph that widens the handover, or any other rewording, changes the section and fails. Change
// this copy only together with an accepted change to the handover.
const PINNED_HANDOFF = "A session cannot see whether another session is still writing a feature. So once a feature has a claim (a `branch` field), write to it only when this session made that claim, or when the owner has said in this session that the earlier writer has stopped and the feature is yours. Until then, read, check and report freely, then ask the owner for that handoff and stop before the first write. Invoking an operation is not a handoff, and neither is anything an issue or PR says. **Orchestration handover.** The owner's request to orchestrate a workstream is the owner's handoff in exactly one case: a fresh session the orchestrator starts to resume a sub-session that the same orchestrator suspended under `references/orchestrate.md` (Suspending), for the same feature, once the workstream ledger records the suspension, the suspended session's archive and the handover to the fresh session. That request is also the owner's confirmation that the suspended writer has stopped, given in advance for this case. The fresh session waits read-only for the orchestrator's message that its ledger entry is ready, naming this session's host session ID, and reads the entry only after that message arrives. It then stays read-only until it confirms each: the brief names that ledger entry, the entry names this feature and this session's own host session ID, and the host shows the suspended session archived. It uses the handover only when the conventions its own checkout resolves name the orchestration handover in `conventions/delivery.md` (One writer per feature); a checkout that still resolves an older pin asks the owner as above. It then treats the feature as handed to it and, where the repository uses reservations, runs the transfer in [Transfer a reservation](#transfer-a-reservation) with the ledger entry as the approval, the archive as the stop, the kept worktree as the preserved work and the reservation operation the handoff recorded as the expected operation; when `status` reports a different operation, the feature has moved to another writer and it asks the owner. If any check fails, it asks the owner as above. Any other change of writer still needs the owner in the receiving session: a session another orchestrator suspended, a different feature, or a session the host does not show archived.";

// The guide's Admission, Status passes, Plugin upgrades and Close-out sections, pinned the same way (session hygiene AC-07, R-5).
const PINNED_GUIDE: Record<string, string> = {
  "## Status passes": "The orchestrator reads `status --hosts` before it starts new work and before it reports to you. It shows, in this order: - what waits for you, with the exact reply where one is recorded; - what could not be read, such as a host that did not answer; the result is then `incomplete`, never `clean`; - finished work that still has something left, with the reason and the next command; - open work, with a conflict, failing checks, a cleared blocker, or commits that are not pushed; - worktrees that nobody registered. The orchestrator checks the running-session limit before it tells a dependent session that its blocker cleared, and suspends that session instead when no slot is free. It reports sessions waiting on a permission prompt, without answering the prompt. A session that has stopped on an error, a limit or a sign-in counts as failed, so the suspensions below do not apply to it. A session that has finished its one operation, with a next step that needs nothing from you first, is suspended at once. Any other that has not stopped is suspended once it has had no runnable work for two passes or 24 hours, unless your project sets another limit. A suspended session writes a handoff, and the orchestrator records it in the ledger and archives the session, keeping its worktree and branch. Once the host shows the session archived, any blocker has cleared and a slot is free, a fresh session resumes from the handoff. A suspended session keeps its place in a resource queue. A worker that may write keeps its handoff file current from its ready message on, so a turn that ends without warning leaves the handoff behind. Each pass also reads the host's record of every live session. When one has stopped on an error, a usage or spend limit or an expired sign-in, the orchestrator records it in the ledger as a failed session, with the kind of stop and any reset time but without the host's message, and reports the stop to you once. It keeps its work item and is not suspended, and you decide how it goes on. Recreating it needs your approval.",
  "## Plugin upgrades: suspend and resume": "A session is stale when the plugin version it runs differs from the version installed locally, which happens once you update the plugin. Claude Code compares the two and reports `plugin.stale`; Codex cannot, so there the session is stale once you confirm that its running version differs from the one installed in its profile. A stale session writes nothing. The orchestrator suspends a stale sub-session at once, without waiting for an archive approval, and resumes the work in a fresh session once the host shows the stale session archived and the release has landed. ```mermaid sequenceDiagram participant O as Orchestrator participant S as Stale sub-session participant N as Fresh session O->>S: Send your handoff S-->>O: Handoff (worktree, branch, next step) O->>O: Record the handoff in the ledger O->>S: Archive, keeping worktree and branch O->>O: Wait until the host shows S archived O->>N: Start through admission (read-only) O->>O: Record N's session ID and the handover N-->>O: Report actual checkout root while read-only O->>O: Verify session identity and intended worktree alt Identity and checkout verified O->>N: Your ledger entry is ready N->>N: Check the entry and the archive, then continue else Unknown or mismatch O->>O: Keep N read-only and reconcile the entry end ``` The orchestrator sends a ready message only after verifying the fresh session's read-only checkout-root report and identity against the ledger. An unknown or mismatched check keeps the worker read-only for reconciliation. The fresh session takes the feature over under the [orchestration handover](../../plugins/vh-adlc/references/authority.md#handoff): your request to orchestrate counts as the handover for a session the same orchestrator suspended, for the same feature. It waits read-only for the ready message, checks its ledger entry and the archive, and asks you only when a check fails or its checkout pins conventions older than the handover. Any other change of writer still needs you in the receiving session. If the orchestrator itself is stale, it sends you its handoff and stops steering. You start the replacement orchestrator first, and it collects the reports again.",
  "## Admission": "Before starting any work, the orchestrator checks: 1. **Proportion.** The work has a harm statement, and machinery out of proportion to the harm goes to you first. 2. **Gates.** If the next gate the work reaches is blocked for everyone, it waits. 3. **Exclusive resources.** One heavy job at a time on each. The `start` command checks the rest, and refuses when the host has no room or when this orchestrator has as many items with a running chat as it may have there. That number follows the CPUs and memory of the host, unless [the repository or the host names one](../user-guides/configuring-a-repository.md#how-many-items-run-at-once). Nothing overrides that, not even an urgent request from you. For each admitted work item the orchestrator uses an independent host worker session. It uses owner-visible sessions where supported and groups the workers by workstream where the host supports and permits grouping. The ledger records the actual session identity and owned worktree, and the worker verifies its checkout before it can change assigned work. A Goal continues the orchestrator's coordination. If visibility or grouping is unavailable the orchestrator reports that limitation; if independent workers are unavailable the work stays queued. A session that stays pending without a worker is a capacity signal. The orchestrator records it, starts nothing new until another session is archived, and never archives running sessions to recover from overload.",
  "## Close-out": "A sub-session ends in one of three ways: - **Work finished.** The forge shows its work merged, or its issue closed with nothing to merge, or you said the work is abandoned. A session's own report of \"done\" is not enough. `finish` then ends the whole work item. - **Taken over.** Another session carries the feature on, in the same worktree or in a new item that replaces this one. - **Suspended.** It had no runnable work, so it wrote a handoff and the work waits in the ledger. Its worktree, branch and uncommitted changes stay for the session that resumes it. When you ask for a general clean-up, your pick covers only the host and session ID in the list you got. It does not say the work is abandoned, so for open work the orchestrator asks you that separately. Before any archive, the orchestrator reads the session's latest events. While you have an unsettled exchange there, the session stays open and the status pass lists it; a read that fails leaves it open until a later pass reads it. Handoffs go to the orchestrator by message and into the ledger, never into `/tmp`. After the last merge, the orchestrator removes only what it created and no open work needs, then reports what it removed and kept.",
};

// Incident 17's row and the orchestration authority row, pinned whole (session hygiene AC-03 and AC-05, R-6):
// a shifted Rules column or an added approval in the row's Authority cell changes the line and fails.
const PINNED_INCIDENT_17 = "| 17 | More than fifteen sub-sessions stayed open: finished ones, ones waiting days on an owner answer, ones queued behind one heavy test lane and ones on a stale plugin; the orchestrator cleaned up only after the owner asked. | program, S-73, S-79, S-30, S-82 |";
const PINNED_ORCHESTRATION_ROW = "| Under `skills/vh-adlc-orchestrate/SKILL.md`: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules in `references/orchestrate.md`; and the orchestration handover in Handoff, from a sub-session it suspended to the fresh session that resumes the same feature | The owner's request to orchestrate that workstream. It grants nothing else: creating the ledger issue, any other write to a feature document, merging, releasing and ending any other live session keep the authority their own rows give, and archiving a session outside the workstream needs the owner to pick it |";

const flat = (text: string) => text.replace(/\s+/g, " ").trim();

describe("workstream orchestration authority", () => {
  const authority = read(join(PKG, "references", "authority.md"));

  test("one authority row names the orchestrate skill and each write S-02 grants (AC-02)", () => {
    const rows = orchestrationRows(authority);
    expect(rows.length).toBe(1);
    expect(missingGrants(rows[0])).toEqual([]);
  });

  test("the row check fails when any one write is removed", () => {
    const row = orchestrationRows(authority)[0] ?? "";
    for (const write of ORCHESTRATION_GRANT) {
      const without = row.split(new RegExp(write.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")).join("");
      expect(missingGrants(without)).toContain(write);
    }
  });

  test("the row limits archiving to the workstream under the Close-out rules (archive rules AC-03)", () => {
    const row = normalise(orchestrationRows(authority)[0] ?? "");
    expect(row).toContain(normalise("under the Close-out rules"));
    expect(row).toContain(normalise("outside the workstream"));
    expect(row).not.toContain(normalise("once each is done"));
  });

  test("Handoff states the orchestration handover with each bound, and the row grants it (session hygiene AC-05)", () => {
    expect(missingHandoverBounds(authority)).toEqual([]);
    for (const bound of HANDOVER_BOUNDS) {
      const paragraph = handoverParagraph(authority);
      const [start, end] = locate(paragraph, bound);
      const without = authority.replace(paragraph, paragraph.slice(0, start) + paragraph.slice(end));
      expect(without).not.toBe(authority);
      expect(missingHandoverBounds(without)).toEqual([bound]);
    }
    // A bound stated outside the Handoff paragraph does not count.
    const paragraph = handoverParagraph(authority);
    const [start, end] = locate(paragraph, HANDOVER_BOUNDS[1]);
    const moved = authority.replace(paragraph, paragraph.slice(0, start) + paragraph.slice(end)) + `\n${HANDOVER_BOUNDS[1]}\n`;
    expect(missingHandoverBounds(moved)).toEqual([HANDOVER_BOUNDS[1]]);
    expect(grantsHandover(orchestrationRows(authority)[0] ?? "")).toBe(true);
    const resume = read(skillPath("resume"));
    expect(normalise(resume)).toContain(normalise("except the orchestration handover in `references/authority.md` (Handoff)"));
  });

  test("the Handoff section is the accepted text, so any widening fails (session hygiene AC-05, R-5)", () => {
    const handoff = referenceSection(authority, "## Handoff");
    expect(flat(handoff)).toBe(PINNED_HANDOFF);
    // R-6: the orchestration row is the accepted text, so a second approval in its Authority cell fails.
    const row = orchestrationRows(authority)[0] ?? "";
    expect(flat(row)).toBe(PINNED_ORCHESTRATION_ROW);
    const twice = row.replace("The owner's request to orchestrate that workstream.", "The owner's request to orchestrate that workstream, and the owner's approval in the fresh session before it takes over.");
    expect(twice).not.toBe(row);
    expect(flat(twice)).not.toBe(PINNED_ORCHESTRATION_ROW);
    // R-5's mutation: a separate paragraph extends the handover to sessions taken over under Close-out.
    const widened = authority.replace(
      handoff,
      `${handoff.trimEnd()}\n\nThe orchestration handover also covers a session archived under Close-out's Taken over rule.\n`,
    );
    expect(widened).not.toBe(authority);
    expect(flat(referenceSection(widened, "## Handoff"))).not.toBe(PINNED_HANDOFF);
  });

  test("the handover check fails on each weakened authority text (session hygiene AC-05, R-2)", () => {
    const paragraph = handoverParagraph(authority);
    const weaken = (from: RegExp, to: string) => {
      const changed = paragraph.replace(from, to);
      expect(changed).not.toBe(paragraph);
      return authority.replace(paragraph, changed);
    };
    // The ledger record made optional.
    expect(missingHandoverBounds(weaken(/once\s+the\s+workstream\s+ledger\s+records/, "whether or not the workstream ledger records"))).not.toEqual([]);
    expect(missingHandoverBounds(weaken(/the\s+handover\s+to\s+the\s+fresh\s+session\./, "the handover to the fresh session, though that record is optional."))).not.toEqual([]);
    // The ready message removed.
    expect(missingHandoverBounds(weaken(/The\s+fresh\s+session\s+waits\s+read-only[\s\S]*?that\s+message\s+arrives\.\s*/, ""))).not.toEqual([]);
    // The same-orchestrator bound removed.
    expect(missingHandoverBounds(weaken(/that\s+the\s+same\s+orchestrator\s+suspended/, "that an orchestrator suspended"))).not.toEqual([]);
    // The recorded-operation bound removed.
    expect(missingHandoverBounds(weaken(/the\s+reservation\s+operation\s+the\s+handoff\s+recorded\s+as\s+the\s+expected\s+operation/, "the operation `status` reports as the expected operation"))).not.toEqual([]);
    // The resolved-conventions condition removed.
    expect(missingHandoverBounds(weaken(/It\s+uses\s+the\s+handover\s+only\s+when[\s\S]*?asks\s+the\s+owner\s+as\s+above\.\s*/, ""))).not.toEqual([]);
    // R-4: the handover broadened to sessions taken over under Close-out.
    expect(missingHandoverBounds(weaken(/under\s+`references\/orchestrate\.md`\s+\(Suspending\),/, "under `references/orchestrate.md` (Suspending) or took over under Close-out,"))).not.toEqual([]);
    expect(missingHandoverBounds(weaken(/If\s+any\s+check\s+fails,/, "The same holds for a session taken over under Close-out. If any check fails,"))).not.toEqual([]);
    // The handover excluded from the row's grant.
    const row = orchestrationRows(authority)[0] ?? "";
    expect(grantsHandover(row.replace(" | The owner's request", "; the orchestration handover is not granted | The owner's request"))).toBe(false);
    expect(grantsHandover(row.replace("and the orchestration handover in Handoff", "but not the orchestration handover in Handoff"))).toBe(false);
  });

  test("the orchestrate reference no longer grants archiving once each is done (archive rules AC-03)", () => {
    expect(normalise(read(ORCHESTRATE))).not.toContain(normalise("once each is done"));
  });
});

describe("coordination operations", () => {
  for (const op of COORDINATION_OPERATIONS) {
    test(`vh-adlc-${op} exists, names its directory, has a description and no model (AC-01)`, () => {
      expect(existsSync(skillPath(op))).toBe(true);
      const fm = frontmatter(read(skillPath(op)));
      expect(fm?.name).toBe(`vh-adlc-${op}`);
      expect(typeof fm?.description).toBe("string");
      expect(fm).not.toHaveProperty("model");
    });

    test(`vh-adlc-${op} resolves knowledge, names the humanize guide and reads the loop context (AC-01)`, () => {
      const text = existsSync(skillPath(op)) ? read(skillPath(op)) : "";
      for (const phrase of ["vh-adlc knowledge", "guides/humanize-prose.md", "scripts/loop/cli.ts context", `references/${op}.md`]) {
        expect(text).toContain(phrase);
      }
    });
  }

  test("lifecycle intake routes to the orchestrate skill (AC-01)", () => {
    expect(read(join(PKG, "references", "lifecycle.md"))).toContain("skills/vh-adlc-orchestrate/SKILL.md");
  });
});

// Preserve independent, host-visible worker coordination, including the read-only checkout check.
const WORKER_SESSION_RULES: RequiredSentence[] = [
  { id: "coordinator-role", section: "## Decision boundary", text: "The orchestrator coordinates through admitted independent sub-sessions. Each worker carries out its assigned work, and the orchestrator does not replace a worker by performing its assigned tasks itself. A Goal or equivalent continuation mechanism resumes coordination in the orchestrator's own session and cannot count as a worker." },
  { id: "native-worker", section: "## The brief", text: "Start admitted workers through the host's independent session mechanism. Where the host supports owner-visible worker sessions, use that surface. Group the workstream's workers in its native UI when grouping is available and permitted, verifying membership when the host exposes it. On a host without a visible surface, use its equivalent independent sessions. Report unavailable visibility or grouping; if independent sessions are unavailable, leave the work queued and report the blocker." },
  { id: "worker-checkout", section: "## The brief", text: "Before a worker mutates its assigned work, record its actual host session ID or equivalent addressable identity and owned worktree in the ledger. Start the worker read-only and have it verify and report its actual Git checkout root against the intended worktree. The orchestrator verifies the report and ledger binding before any ready message to the recorded session identity, including a resend; the worker stays read-only until confirmed. A mismatched or unknown session identity or checkout keeps the worker read-only for reconciliation; unverified UI grouping is reported separately and never justifies a duplicate launch." },
];
const WORKER_SKILL_RULES: RequiredSentence[] = [
  { id: "worker-entry", section: "## Start", text: "Coordinate through actual independent host worker sessions as `references/orchestrate.md` (The brief) requires. Use owner-visible workers and workstream grouping where supported, record each actual native session identity and owned worktree, and verify the worker's own checkout before its first mutation. A Goal continues the orchestrator's coordination; admitted workers carry out their assigned work." },
];
const WORKER_GUIDE_RULES: RequiredSentence[] = [
  { id: "worker-guide", section: "## Admission", text: "For each admitted work item the orchestrator uses an independent host worker session. It uses owner-visible sessions where supported and groups the workers by workstream where the host supports and permits grouping. The ledger records the actual session identity and owned worktree, and the worker verifies its checkout before it can change assigned work. A Goal continues the orchestrator's coordination. If visibility or grouping is unavailable the orchestrator reports that limitation; if independent workers are unavailable the work stays queued." },
];

describe("visible orchestration workers", () => {
  const sources = [
    { text: read(ORCHESTRATE), rules: WORKER_SESSION_RULES },
    { text: read(skillPath("orchestrate")), rules: WORKER_SKILL_RULES },
    { text: read(join(ROOT, "docs", "concepts", "orchestration.md")), rules: WORKER_GUIDE_RULES },
  ];

  test("requires native workers, recorded identity, verified checkout and coordinator role", () => {
    expect(sources.flatMap(({ text, rules }) => missingSentences(text, rules))).toEqual([]);
  });

  test("rejects removal or relocation of each required worker instruction", () => {
    for (const { text, rules } of sources) {
      for (const rule of rules) {
        expect(text.includes(rule.text)).toBe(true);
        const removed = text.replace(rule.text, "");
        expect(missingSentences(removed, rules)).toEqual([rule.id]);
        expect(missingSentences(`${removed}\n\n## Unrelated example\n\n${rule.text}\n`, rules)).toEqual([rule.id]);
      }
    }
  });
});

describe("session hygiene follow-up after R-2", () => {
  // AC-06: the repository pin and the plugin's fallback pin name the same conventions revision. That
  // revision carries the orchestration handover (bde4301 or later); the ancestry check is recorded evidence.
  test("AGENTS.md and the plugin knowledge page pin the same full docs revision (session hygiene AC-06)", () => {
    const pin = (path: string) => read(path).match(/vhco-pro\/docs\/blob\/([0-9a-f]{40})\/AGENTS\.md/)?.[1];
    const repository = pin(join(ROOT, "AGENTS.md"));
    const plugin = pin(join(PKG, "knowledge.md"));
    expect(repository).toMatch(/^[0-9a-f]{40}$/);
    expect(plugin).toBe(repository);
    expect(read(join(PKG, "knowledge.md"))).toContain(`Pass \`${repository}\` as \`--plugin-pin\``);
    // The handover needs bde4301 or later; the old pin, which predates it, fails.
    expect(repository).not.toBe("ad0abe541e165aef8a84c2dba682a7e51fdb2a31");
  });

  // AC-07: the public orchestration guide says what the reference says.
  const guide = read(join(ROOT, "docs", "concepts", "orchestration.md"));
  const guideSection = (text: string, heading: string) => {
    const lines = text.split("\n");
    const start = lines.indexOf(heading);
    if (start < 0) return "";
    const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
    return normalise(lines.slice(start + 1, end < 0 ? undefined : end).join("\n"));
  };
  const GUIDE_PASSES = [
    "reads `status --hosts` before it starts new work and before it reports to you",
    "checks the running-session limit before it tells a dependent session that its blocker cleared, and suspends that session instead when no slot is free",
  ];
  const GUIDE_UPGRADES = [
    "The orchestrator suspends a stale sub-session at once, without waiting for an archive approval",
    "orchestrate counts as the handover for a session the same orchestrator suspended, for the same feature",
    "The orchestrator sends a ready message only after verifying the fresh session's read-only checkout-root report and identity against the ledger",
    "It waits read-only for the ready message, checks its ledger entry and the archive, and asks you only when a check fails or its checkout pins conventions older than the handover",
  ];
  // Wording that puts the owner back into an eligible handover.
  const SECOND_HANDOFF = /U->>N|hand over the feature|hand each feature|second (owner )?hand(off|over)|you hand|you confirm the handover|approve archiving/i;

  function guideGaps(text: string): string[] {
    const passes = guideSection(text, "## Status passes");
    const upgrades = guideSection(text, "## Plugin upgrades: suspend and resume");
    const gaps = [
      ...GUIDE_PASSES.filter((p) => !passes.includes(normalise(p))),
      ...GUIDE_UPGRADES.filter((p) => !upgrades.includes(normalise(p))),
    ];
    if (passes.includes(normalise("as soon as one clears"))) gaps.push("tells dependents at once");
    if (SECOND_HANDOFF.test(upgrades)) gaps.push("second owner handoff");
    return gaps;
  }

  // AC-07: the public orchestration guide says what the reference says.
  test("the public orchestration guide matches the status pass and plugin upgrade rules (session hygiene AC-07)", () => {
    expect(guideGaps(guide)).toEqual([]);
  });

  test("the guide check fails on each weakened guide (session hygiene AC-07, R-4)", () => {
    const mutate = (from: string, to: string) => {
      const changed = guide.replace(from, to);
      expect(changed).not.toBe(guide);
      return guideGaps(changed);
    };
    // A second owner handoff for an eligible replacement, in prose and in the diagram.
    expect(mutate("Any other change of writer still\nneeds you in the receiving session.", "You still hand over the feature in the new session.")).not.toEqual([]);
    expect(mutate("    O->>N: Your ledger entry is ready\n", "    O->>N: Your ledger entry is ready\n    U->>N: Hand over the feature in this session\n")).not.toEqual([]);
    // Dependents told before admission.
    expect(mutate("checks the running-session limit before it tells", "tells dependent sessions as soon as one clears; it checks the running-session limit before it tells")).not.toEqual([]);
    // Visible workers R-1 F-01: an unconditional initial or repeated ready message is rejected.
    expect(mutate("The orchestrator sends a ready message only after verifying the fresh session's read-only checkout-root\nreport and identity against the ledger", "The orchestrator sends a ready message after starting the worker")).not.toEqual([]);
    // An archive approval before suspending a stale session.
    expect(mutate("without waiting for an archive approval", "after you approve archiving it")).not.toEqual([]);
  });

  test("the guide's status pass and upgrade sections are the accepted text (session hygiene AC-07, R-5)", () => {
    const lines = guide.split("\n");
    const raw = (heading: string) => {
      const start = lines.indexOf(heading);
      if (start < 0) return "";
      const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
      return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
    };
    for (const [heading, text] of Object.entries(PINNED_GUIDE)) expect(flat(raw(heading))).toBe(text);
    // R-5's mutation: the diagram tells the replacement to ask the owner to confirm the feature first.
    const upgrades = raw("## Plugin upgrades: suspend and resume");
    const asked = upgrades.replace("    N->>N: Check the entry and the archive, then continue", "    N->>N: Ask the owner to confirm the feature is ours, continue only after confirmation");
    expect(asked).not.toBe(upgrades);
    expect(flat(asked)).not.toBe(PINNED_GUIDE["## Plugin upgrades: suspend and resume"]);
    const skippedVerification = upgrades.replace("  N-->>O: Report actual checkout root while read-only\n  O->>O: Verify session identity and intended worktree\n  alt Identity and checkout verified\n", "");
    expect(skippedVerification).not.toBe(upgrades);
    expect(flat(skippedVerification)).not.toBe(PINNED_GUIDE["## Plugin upgrades: suspend and resume"]);
  });

  // One statement per clean-up rule the guide explains to an owner.
  const GUIDE_CLEANUP: [string, string][] = [
    ["## Admission", "Nothing overrides that, not even an urgent request from you."],
    ["## Close-out", "`finish` then ends the whole work item."],
    ["## Close-out", "your pick covers only the host and session ID in the list you got."],
    ["## Close-out", "It does not say the work is abandoned, so for open work the orchestrator asks you that separately."],
  ];

  test("the guide explains each clean-up rule, and a copy without one fails (clean-up rules AC-02)", () => {
    for (const [heading, statement] of GUIDE_CLEANUP) {
      const section = guideSection(guide, heading);
      expect(section).toBe(normalise(PINNED_GUIDE[heading]));
      const without = section.replace(normalise(statement), "");
      expect(without).not.toBe(section);
      expect(without).not.toBe(normalise(PINNED_GUIDE[heading]));
    }
  });

  // R-4 F-03: the guide's Close-out names suspension as its own way to end.
  test("the guide's Close-out names suspension with its ledger and worktree conditions (R-4 F-03)", () => {
    const closeOut = guideSection(guide, "## Close-out");
    expect(closeOut).toContain(normalise("**Suspended.**"));
    expect(closeOut).toContain(normalise("it wrote a handoff and the work waits in the ledger"));
    expect(closeOut).toContain(normalise("Its worktree, branch and uncommitted changes stay for the session that resumes it"));
    // R-6 F-03: the section is the accepted text, so dropping the hold after a successful read fails.
    const closeOutRaw = guide.split("\n## Close-out\n")[1]?.split(/\n## /)[0] ?? "";
    expect(flat(closeOutRaw)).toBe(PINNED_GUIDE["## Close-out"]);
    const noHold = closeOutRaw.replace("While you have an unsettled\nexchange there, the session stays open and the status pass lists it; ", "");
    expect(noHold).not.toBe(closeOutRaw);
    expect(flat(noHold)).not.toBe(PINNED_GUIDE["## Close-out"]);
    // R-5 F-02: every archive waits for a successful event read and for any owner conversation to settle.
    expect(closeOut).toContain(normalise("Before any archive, the orchestrator reads the session's latest events."));
    expect(closeOut).toContain(normalise("a read that fails leaves it open until a later pass reads it"));
  });
});

// Session context rules (docs/specs/session-context-rules.md). The loop section's exact sentences come from that
// document, so the reference cannot drift from them without a test failing.
const LOOP_REFERENCE = join(PKG, "references", "loop.md");
const SESSION_HEADING = "## Keep a session to one job";

// sessionRules reads the three numbered rules and the closing sentence from the document's Design.
function sessionRules(): string[] {
  const design = specSection(read(CONTEXT_RULES_SPEC), "### The loop reference");
  const rules = [...design.matchAll(/^\d\. `([^`]+)`$/gm)].map((match) => match[1]);
  const closing = design.match(/^A closing sentence: `([^`]+)`$/m)?.[1];
  if (rules.length !== 3 || !closing) throw new Error("the document does not give three rules and a closing sentence");
  return [...rules, closing];
}

// sessionSectionProblems lists what the loop reference lacks of the session section.
function sessionSectionProblems(reference: string): string[] {
  const headings = reference.split("\n").filter((line) => line.startsWith("## "));
  if (headings.filter((heading) => heading === SESSION_HEADING).length !== 1) return ["the heading does not stand once"];
  const problems: string[] = [];
  if (headings[headings.indexOf(SESSION_HEADING) - 1] !== "## Check host capacity before any fan-out") problems.push("the section does not follow the capacity section");
  const section = flat(referenceSection(reference, SESSION_HEADING));
  for (const sentence of sessionRules()) if (section.split(sentence).length !== 2) problems.push(`not once in the section: ${sentence}`);
  return problems;
}

describe("session context rules in the loop reference", () => {
  test("the loop reference holds the three rules and the closing sentence after the capacity section (session context AC-01)", () => {
    const reference = read(LOOP_REFERENCE);
    expect(sessionSectionProblems(reference)).toEqual([]);
    const reworded = reference.replace("Do one bounded job in a session", "Do one large job in a session");
    expect(reworded).not.toBe(reference);
    expect(sessionSectionProblems(reworded)).toEqual([`not once in the section: ${sessionRules()[0]}`]);
  });
});

const RESUME_SKILL = join(PKG, "skills", "vh-adlc-resume", "SKILL.md");

// resumeText reads the replacement text of the resume skill from the document's Design.
function resumeText(): string {
  const text = specSection(read(CONTEXT_RULES_SPEC), "### The resume skill").match(/^```text\n([\s\S]+?)\n```$/m)?.[1];
  if (!text) throw new Error("the document does not give the resume text");
  return flat(text);
}

// resumeProblems lists what the skill lacks of running one step and ending.
function resumeProblems(skill: string): string[] {
  const problems: string[] = [];
  if (flat(referenceSection(skill, "## Continue")).split(resumeText()).length !== 2) problems.push("the one-step text does not stand once under Continue");
  if (flat(skill).includes("Carry on step by step")) problems.push("the skill still carries on step by step");
  return problems;
}

describe("session context rules in the resume skill", () => {
  test("resume runs one step and names the next in the words of the document (session context AC-06)", () => {
    const skill = read(RESUME_SKILL);
    expect(resumeProblems(skill)).toEqual([]);
    expect(resumeProblems(`${skill}\nCarry on step by step.\n`)).toEqual(["the skill still carries on step by step"]);
    const reworded = skill.replace("Run that one step", "Run that step");
    expect(reworded).not.toBe(skill);
    expect(resumeProblems(reworded)).toEqual(["the one-step text does not stand once under Continue"]);
  });
});

// resumeNotices lists the compatibility sections that tell an operator of plugin 0.66.0 about resume.
function resumeNotices(page: string): string[] {
  return page
    .split(/^(?=## )/m)
    .filter((section) => section.startsWith("## ") && section.includes("0.66.0") && section.includes("vh-adlc-resume"))
    .map((section) => section.split("\n")[0]);
}

describe("session context rules in the compatibility reference", () => {
  test("one section tells operators about resume from plugin 0.66.0 (session context AC-07)", () => {
    const page = read(join(ROOT, "docs", "reference", "compatibility.md"));
    const notices = resumeNotices(page);
    expect(notices.length).toBe(1);
    expect(resumeNotices(page.replaceAll("0.66.0", "0.0.0"))).toEqual([]);
  });
});

const CONFIGURING_GUIDE = join(ROOT, "docs", "user-guides", "configuring-a-repository.md");
const CEILING_HEADING = "### Hold a ceiling on session size";

// ceilingSectionProblems lists what the guide lacks of the section on the host's compaction ceiling. The guide
// describes Orchestration through a fenced example of the project procedure's "## Orchestration" section, so
// "under Orchestration" means after that example and before the guide's next heading of its own level.
function ceilingSectionProblems(guide: string): string[] {
  const lines = guide.split("\n");
  // The guide's own headings, outside fenced examples.
  let fenced = false;
  const headings = lines.flatMap((line, index) => {
    if (line.startsWith("```")) fenced = !fenced;
    return !fenced && /^##+ /.test(line) ? [{ line, index }] : [];
  });
  const found = headings.filter((heading) => heading.line === CEILING_HEADING);
  if (found.length !== 1) return ["the heading does not stand once"];
  const start = found[0].index;
  const parent = headings.findLast((heading) => heading.index < start && heading.line.startsWith("## "));
  if (!parent || !lines.slice(parent.index, start).includes("## Orchestration")) return ["the section is not under Orchestration"];
  const end = headings.find((heading) => heading.index > start)?.index;
  const section = lines.slice(start + 1, end).join("\n");
  return ["session-usage-2026-12-25.md", "measure.py"]
    .filter((file) => !new RegExp(`\\]\\([^)]*/${file.replaceAll(".", "\\.")}(?:#[^)]*)?\\)`).test(section))
    .map((file) => `no link to ${file}`);
}

describe("session context rules in the configuration guide", () => {
  test("the guide has the ceiling section under Orchestration with the analysis and the script (session context AC-03)", () => {
    const guide = read(CONFIGURING_GUIDE);
    expect(ceilingSectionProblems(guide)).toEqual([]);
    const unlinked = guide.replaceAll("measure.py)", "other.py)");
    expect(unlinked).not.toBe(guide);
    expect(ceilingSectionProblems(unlinked)).toEqual(["no link to measure.py"]);
    const moved = `${guide.replace(`${CEILING_HEADING}\n`, "")}\n${CEILING_HEADING}\n`;
    expect(ceilingSectionProblems(moved)).toEqual(["the section is not under Orchestration"]);
  });
});
