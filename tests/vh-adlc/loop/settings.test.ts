// Loop settings: the route each loop role runs on, read from `.vh-adlc/loop.yaml`.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadLoopSettings, routeFor } from "../../../plugins/vh-adlc/scripts/loop/settings";

const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

function checkout(files: Record<string, string> = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-settings-")));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
function refusal(run: () => unknown): string {
  try { run(); } catch (error) { return String(error); }
  throw Error("the settings were accepted");
}

const reviewer = `    route: command
    model: gpt-6.1-sol
    argv: [/usr/bin/copilot, --model, "{model}", -p, "{prompt}"]
`;
const full = `schema_version: 1
roles:
  author:
    route: host
    model: opus
  implementer:
    route: host
    model: opus
  spec_reviewer:
${reviewer}  implementation_reviewer:
${reviewer}`;

describe("a repository without loop settings", () => {
  test("keeps today's behavior: every role inherits the host default", () => {
    const settings = loadLoopSettings(checkout(), { overridePath: null });
    expect(settings.configured).toBe(false);
    for (const role of ["author", "implementer", "spec_reviewer", "implementation_reviewer"] as const)
      expect(settings.roles[role]).toEqual({ route: "host" });
    expect(routeFor(settings, "spec review")).toEqual({ role: "spec_reviewer", route: "host" });
  });
});

describe("declared routes", () => {
  test("each role gets its declared route and model", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: null });
    expect(settings.configured).toBe(true);
    expect(settings.roles.author).toEqual({ route: "host", model: "opus" });
    expect(settings.roles.spec_reviewer).toEqual({ route: "command", model: "gpt-6.1-sol", argv: ["/usr/bin/copilot", "--model", "{model}", "-p", "{prompt}"] });
  });

  test("every SDD operation maps to its role", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: null });
    const expected: Record<string, string> = { spec: "author", tasks: "author", investigate: "author", implement: "implementer",
      ship: "implementer", "spec review": "spec_reviewer", review: "implementation_reviewer" };
    for (const [operation, role] of Object.entries(expected)) expect(routeFor(settings, operation as never).role).toBe(role);
  });

  test("resume takes the route of the operation it continues", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: null });
    expect(routeFor(settings, "resume", { continues: "review" })).toEqual({ role: "implementation_reviewer", ...settings.roles.implementation_reviewer });
    expect(routeFor(settings, "resume", { continues: "implement" })).toEqual({ role: "implementer", route: "host", model: "opus" });
    expect(refusal(() => routeFor(settings, "resume"))).toContain("resume needs the operation it continues");
  });
});

// docs/specs/feature-guides.md AC-01.
describe("the feature guide setting", () => {
  const read = (yaml?: string) => loadLoopSettings(checkout(yaml === undefined ? {} : { ".vh-adlc/loop.yaml": yaml }), { overridePath: null }).feature_guide;
  test("is none without the file or the field, and otherwise the declared value", () => {
    expect(read()).toBe("none");
    expect(read("schema_version: 1\n")).toBe("none");
    expect(read("schema_version: 1\nfeature_guide: none\n")).toBe("none");
    expect(read("schema_version: 1\nfeature_guide: required\n")).toBe("required");
  });

  test("its reference names the values, the first plugin version, the update order and the readable draft", () => {
    const reference = readFileSync(join(import.meta.dir, "../../../plugins/vh-adlc/references/loop-settings.md"), "utf8").replace(/\s+/g, " ");
    const version = JSON.parse(readFileSync(join(import.meta.dir, "../../../plugins/vh-adlc/plugin.json"), "utf8")).version;
    expect(reference).toContain("| `feature_guide` | `none` (default) or `required`.");
    const first = reference.match(/\| `feature_guide` \|[^|]*Needs plugin (\d+\.\d+\.\d+) or later/)?.[1] ?? "no version";
    // A documented version above the manifests is a leftover of a placeholder number.
    expect(first).toMatch(/^\d/);
    expect(Bun.semver.order(first, version)).toBeLessThanOrEqual(0);
    expect(reference).toContain("Update the plugin on every host before you set `feature_guide`");
    expect(reference).toContain("In a public repository, anyone can read a guide's draft PR before the release.");
  });
});

describe("refused settings", () => {
  const cases: [string, string, string][] = [
    ["a command route for the author", "schema_version: 1\nroles:\n  author:\n" + reviewer, "roles.author: a command route is only for reviewer roles"],
    ["a command route for the implementer", "schema_version: 1\nroles:\n  implementer:\n" + reviewer, "roles.implementer: a command route is only for reviewer roles"],
    ["a command route without a prompt placeholder", "schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: m\n    argv: [cli, -p, text]\n", "roles.spec_reviewer.argv needs {prompt} or {prompt_file}"],
    ["a command route without a model", "schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    argv: [cli, -p, \"{prompt}\"]\n", "roles.spec_reviewer.model"],
    ["argv on a host route", "schema_version: 1\nroles:\n  author:\n    route: host\n    argv: [cli]\n", "roles.author contains unsupported fields"],
    ["an unknown role", "schema_version: 1\nroles:\n  deployer:\n    route: host\n", "roles contains unsupported fields"],
    ["an unknown top-level key", "schema_version: 1\nreviewer_model: x\n", "settings contains unsupported fields"],
    ["a missing schema version", "roles:\n  author:\n    route: host\n", "schema_version must be 1"],
    ["an unknown feature guide value", "schema_version: 1\nfeature_guide: optional\n", "feature_guide must be none or required"],
    ["a boolean feature guide value", "schema_version: 1\nfeature_guide: true\n", "feature_guide must be none or required"],
    ["an unknown route", "schema_version: 1\nroles:\n  author:\n    route: remote\n", "roles.author.route must be host or command"],
  ];
  for (const [name, yaml, reason] of cases)
    test(name, () => { expect(refusal(() => loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": yaml }), { overridePath: null }))).toContain(reason); });
});

describe("the per-user override", () => {
  test("may replace a command route's executable and nothing else", () => {
    const root = checkout({ ".vh-adlc/loop.yaml": full });
    const override = join(checkout(), "loop.local.yaml");
    writeFileSync(override, "schema_version: 1\nroles:\n  spec_reviewer:\n    executable: /home/someone/bin/copilot\n");
    const settings = loadLoopSettings(root, { overridePath: override });
    expect(settings.roles.spec_reviewer.argv?.[0]).toBe("/home/someone/bin/copilot");
    expect(settings.roles.spec_reviewer.argv?.slice(1)).toEqual(["--model", "{model}", "-p", "{prompt}"]);
    expect(settings.roles.spec_reviewer.model).toBe("gpt-6.1-sol");
    expect(settings.roles.implementation_reviewer.argv?.[0]).toBe("/usr/bin/copilot");
  });

  for (const [name, body, reason] of [
    ["a model", "    model: other\n", "override roles.spec_reviewer contains unsupported fields"],
    ["arguments", "    argv: [x]\n", "override roles.spec_reviewer contains unsupported fields"],
  ] as const)
    test(`refuses ${name}`, () => {
      const override = join(checkout(), "loop.local.yaml");
      writeFileSync(override, `schema_version: 1\nroles:\n  spec_reviewer:\n${body}`);
      expect(refusal(() => loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: override }))).toContain(reason);
    });

  // Changed after R-23 F-01: the override file is per user and shared by every repository, so an entry
  // for a role this repository routes to the host is ignored rather than refused.
  test("ignores an executable for a host route, which belongs to another repository", () => {
    const override = join(checkout(), "loop.local.yaml");
    writeFileSync(override, "schema_version: 1\nroles:\n  author:\n    executable: /bin/true\n");
    const root = checkout({ ".vh-adlc/loop.yaml": full });
    expect(loadLoopSettings(root, { overridePath: override }).roles).toEqual(loadLoopSettings(root, { overridePath: null }).roles);
  });

  test("a missing override file changes nothing", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: join(checkout(), "absent.yaml") });
    expect(settings.roles.spec_reviewer.argv?.[0]).toBe("/usr/bin/copilot");
    expect(settings.fallback_to_host_without_boundary).toBe(false);
  });

  test("fallback_to_host_without_boundary routes command reviewers to host only when no boundary exists", () => {
    const override = join(checkout(), "loop.local.yaml");
    writeFileSync(override, "schema_version: 1\nfallback_to_host_without_boundary: true\n");
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: override });
    expect(settings.fallback_to_host_without_boundary).toBe(true);
    expect(routeFor(settings, "spec review", { boundaryAvailable: false })).toEqual({
      role: "spec_reviewer", route: "host", model: settings.roles.spec_reviewer.model, fallback: "no-process-boundary",
    });
    expect(routeFor(settings, "review", { boundaryAvailable: false })).toEqual({
      role: "implementation_reviewer", route: "host", model: settings.roles.implementation_reviewer.model, fallback: "no-process-boundary",
    });
    expect(routeFor(settings, "resume", { continues: "review", boundaryAvailable: false })).toEqual({
      role: "implementation_reviewer", route: "host", model: settings.roles.implementation_reviewer.model, fallback: "no-process-boundary",
    });
    // When a boundary IS available, the committed command route stays unchanged.
    expect(routeFor(settings, "spec review", { boundaryAvailable: true })).toEqual({
      role: "spec_reviewer", ...settings.roles.spec_reviewer,
    });
    // Non-command roles stay unchanged.
    expect(routeFor(settings, "implement", { boundaryAvailable: false })).toEqual({
      role: "implementer", route: "host", model: "opus",
    });
  });

  test("without the opt-in, routeFor keeps the command route even when no boundary exists", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: null });
    expect(routeFor(settings, "spec review", { boundaryAvailable: false })).toEqual({
      role: "spec_reviewer", ...settings.roles.spec_reviewer,
    });
  });

  test("refuses a non-boolean fallback_to_host_without_boundary override", () => {
    const override = join(checkout(), "loop.local.yaml");
    writeFileSync(override, "schema_version: 1\nfallback_to_host_without_boundary: \"yes\"\n");
    expect(refusal(() => loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": full }), { overridePath: override })))
      .toContain("override fallback_to_host_without_boundary must be a boolean");
  });
});

describe("review_scratch entries", () => {
  // A scratch entry is excluded from the preservation check, never read, so it is checked by its path
  // alone: a worktree whose node_modules is a symlink into another checkout must still load.
  test("an entry that is a symlink pointing outside the checkout is accepted", () => {
    const outside = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-outside-")));
    const root = checkout({ ".vh-adlc/loop.yaml": "schema_version: 1\nreview_scratch: [frontend/node_modules]\n" });
    mkdirSync(join(root, "frontend"), { recursive: true });
    symlinkSync(outside, join(root, "frontend/node_modules"));
    expect(loadLoopSettings(root, { overridePath: null }).review_scratch).toEqual(["frontend/node_modules"]);
    rmSync(outside, { recursive: true, force: true });
  });
  for (const bad of ["../outside", "/abs/path", ".git/hooks", "a\\b", "tracked/.", "a/./b", "./build"])
    test(`a lexically unsafe entry (${bad}) is still refused`, () => {
      const root = checkout({ ".vh-adlc/loop.yaml": `schema_version: 1\nreview_scratch: [${JSON.stringify(bad)}]\n` });
      expect(refusal(() => loadLoopSettings(root, { overridePath: null }))).toContain("review_scratch[0]");
    });
});

describe("the inputs of a verification rung", () => {
  const rung = (rest: string) => checkout({ ".vh-adlc/loop.yaml": `schema_version: 1\nverification_rungs:\n  - name: unit\n    when: always\n${rest}` });
  const inputs = (block: string) => rung(`    command: "true"\n    inputs: ${block}\n`);

  test("paths, except and commands are read, and except may be left out", () => {
    expect(loadLoopSettings(inputs(`{ paths: ["**"], except: ["docs/**"], commands: ["go version"] }`), { overridePath: null }).verification_rungs[0]!.inputs)
      .toEqual({ paths: ["**"], except: ["docs/**"], commands: ["go version"] });
    expect(loadLoopSettings(inputs(`{ paths: ["**"], commands: ["go version"] }`), { overridePath: null }).verification_rungs[0]!.inputs)
      .toEqual({ paths: ["**"], except: [], commands: ["go version"] });
  });

  test("a rung without inputs has none", () => {
    expect(loadLoopSettings(rung(`    command: "true"\n`), { overridePath: null }).verification_rungs[0]).not.toHaveProperty("inputs");
  });

  for (const [what, block, field] of [
    ["a block that is no mapping", `["**"]`, "inputs"],
    ["missing paths", `{ commands: ["go version"] }`, "inputs.paths"],
    ["empty paths", `{ paths: [], commands: ["go version"] }`, "inputs.paths"],
    ["a path that is no text", `{ paths: [3], commands: ["go version"] }`, "inputs.paths[0]"],
    ["missing commands", `{ paths: ["**"] }`, "inputs.commands"],
    ["empty commands", `{ paths: ["**"], commands: [] }`, "inputs.commands"],
    ["an empty command", `{ paths: ["**"], commands: [" "] }`, "inputs.commands[0]"],
    ["an except that is no list", `{ paths: ["**"], except: docs, commands: ["go version"] }`, "inputs.except"],
    ["an unknown key", `{ paths: ["**"], commands: ["go version"], env: [CI] }`, "inputs contains unsupported fields"],
  ] as const) test(`${what} is refused with the field's name`, () => {
    const message = refusal(() => loadLoopSettings(inputs(block), { overridePath: null }));
    expect(message).toContain(`invalid loop settings: verification_rungs[0].${field}`);
  });

  test("a written procedure cannot declare inputs", () => {
    expect(refusal(() => loadLoopSettings(rung(`    procedure: docs/check.md\n    inputs: { paths: ["**"], commands: ["go version"] }\n`), { overridePath: null })))
      .toContain("invalid loop settings: verification_rungs[0].inputs needs a command");
  });
});
