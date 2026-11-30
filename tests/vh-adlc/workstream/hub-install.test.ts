import { expect, test } from "bun:test";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const launcher = join(repo, "plugins/vh-adlc/scripts/workstream/launch.sh");

function fixture() {
  const root = mkdtempSync(join(userInfo().homedir, ".vh-hub-install-"));
  const upstream = join(root, "upstream");
  const install = join(root, "installed");
  mkdirSync(upstream, { mode: 0o700 });
  const git = (...args: string[]) => {
    const run = Bun.spawnSync(["/usr/bin/git", "-C", upstream, ...args], { stdout: "pipe", stderr: "pipe" });
    if (run.exitCode) throw new Error(run.stderr.toString());
    return run.stdout.toString().trim();
  };
  git("init");
  git("config", "user.name", "Workstream fixture");
  git("config", "user.email", "fixture@example.invalid");
  const payload = join(upstream, "plugins/vh-adlc");
  mkdirSync(join(upstream, "plugins"), { mode: 0o700 });
  cpSync(join(repo, "plugins/vh-adlc"), payload, { recursive: true });
  for (const kind of [".claude-plugin", ".agents/plugins"]) {
    mkdirSync(join(upstream, kind), { recursive: true, mode: 0o700 });
    writeFileSync(join(upstream, kind, "marketplace.json"), JSON.stringify({
      plugins: [{ name: "vh-adlc", source: kind === ".claude-plugin"
        ? "./plugins/vh-adlc" : { source: "local", path: "./plugins/vh-adlc" } }],
    }), { mode: 0o600 });
  }
  const marker = join(payload, "fixture-version");
  const commit = (name: string) => {
    writeFileSync(marker, name, { mode: 0o600 });
    git("add", ".");
    git("commit", "-m", name);
    return git("rev-parse", "HEAD");
  };
  const launch = (...args: string[]) => Bun.spawnSync(["/bin/bash", "-p", launcher, "--fixture", install, ...args], {
    stdout: "pipe", stderr: "pipe", env: { PATH: "/usr/bin:/bin", LANG: "C" },
  });
  const select = (kind: string, revision: string) => launch("install", kind, upstream, revision, process.execPath);
  const markerAt = (revision: string) => join(install, "versions", revision, "fixture-version");
  const cleanup = () => {
    const writable = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const child = join(dir, entry.name);
        chmodSync(child, 0o700);
        writable(child);
      }
    };
    writable(root);
    rmSync(root, { force: true, recursive: true });
  };
  return { root, upstream, install, marker, markerAt, commit, git, launch, select, cleanup };
}

const macTest = process.platform === "darwin" ? test : test.skip;

macTest("both marketplaces select a complete exact revision and rollback retains both versions", () => {
  const f = fixture();
  try {
    const first = f.commit("first");
    const second = f.commit("second");
    writeFileSync(f.marker, "dirty checkout");
    const initial = f.select("claude", first);
    expect(initial.exitCode, initial.stderr.toString()).toBe(0);
    expect(readFileSync(f.markerAt(first), "utf8")).toBe("first");
    expect(readFileSync(join(f.install, "current"), "utf8").trim()).toBe(first);
    const update = f.select("codex", second);
    expect(update.exitCode, update.stderr.toString()).toBe(0);
    expect(readFileSync(f.markerAt(second), "utf8")).toBe("second");
    const help = f.launch("exec", "--help").stdout.toString();
    expect(help).toContain("hub serve --workspace ID --workstream ID --source LABEL --store NAME");
    const cli = join(repo, "plugins/vh-adlc/scripts/workstream/cli.ts");
    for (const options of [[], ["--store", "../other"], ["--store", "old\n"]]) {
      const refused = Bun.spawnSync([process.execPath, cli, "hub", "serve", "--workspace", "local",
        "--workstream", "mac", "--source", "Fixture", ...options], { stdout: "pipe", stderr: "pipe" });
      expect(refused.exitCode).not.toBe(0);
      expect(refused.stderr.toString()).toContain("Use --store with a dashboard store name");
    }
    expect(f.launch("select", first).exitCode).toBe(0);
    expect(readFileSync(join(f.install, "current"), "utf8").trim()).toBe(first);
    expect(readFileSync(f.markerAt(second), "utf8")).toBe("second");
  } finally { f.cleanup(); }
}, 35_000);

macTest("incomplete updates and unprotected, symlinked or tampered inputs refuse without changing selection", () => {
  const f = fixture();
  try {
    const first = f.commit("first");
    const initial = f.select("claude", first);
    expect(initial.exitCode, initial.stderr.toString()).toBe(0);
    const stage = join(f.install, "versions", ".install-interrupted");
    mkdirSync(stage, { mode: 0o700 });
    writeFileSync(join(stage, "fixture-version"), "unfinished", { mode: 0o600 });
    expect(f.launch("exec", "--help").exitCode).toBe(0);
    expect(f.launch("select", first.slice(0, -1) + (first.endsWith("0") ? "1" : "0")).exitCode).not.toBe(0);
    chmodSync(f.upstream, 0o777);
    expect(f.select("claude", first).exitCode).not.toBe(0);
    chmodSync(f.upstream, 0o700);
    rmSync(f.marker);
    symlinkSync("scripts/workstream/cli.ts", f.marker);
    f.git("add", ".");
    f.git("commit", "-m", "Untrusted entry");
    expect(f.select("claude", f.git("rev-parse", "HEAD")).exitCode).not.toBe(0);
    expect(readFileSync(join(f.install, "current"), "utf8").trim()).toBe(first);
    const marker = f.markerAt(first);
    chmodSync(marker, 0o600);
    writeFileSync(marker, "tampered installed bytes");
    chmodSync(marker, 0o400);
    expect(f.launch("exec", "--help").exitCode).not.toBe(0);
  } finally { f.cleanup(); }
}, 35_000);
