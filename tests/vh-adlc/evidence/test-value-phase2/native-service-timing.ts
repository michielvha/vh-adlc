// Time one fake `gh` call through the installed wrapper of two checkouts, alternating, checking each call's exit.
// Usage: bun native-service-timing.ts <checkout before> <checkout after>
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const checkouts = process.argv.slice(2);
if (checkouts.length !== 2) throw Error("usage: native-service-timing.ts <checkout before> <checkout after>");
const git = (...args: string[]) => {
  const run = Bun.spawnSync(["git", ...args]);
  if (run.exitCode) throw Error(run.stderr.toString());
  return run.stdout.toString().trim();
};
const work = mkdtempSync(join(tmpdir(), "native-service-timing-")), repo = join(work, "repo"), origin = join(work, "origin.git");
git("init", "-q", "-b", "main", repo);
git("-C", repo, "config", "maintenance.auto", "false");
git("-C", repo, "-c", "user.name=a", "-c", "user.email=a@example.invalid", "commit", "-q", "--allow-empty", "-m", "x");
git("clone", "-q", "--bare", "--no-local", repo, origin);
const head = git("-C", repo, "rev-parse", "HEAD");
const services = await Promise.all(checkouts.map(async (checkout, index) => {
  const { installOwnedNativeService } = await import(join(checkout, "tests/vh-adlc/docs-drift/original-publication-fixture.ts"));
  const root = join(work, "service-" + index);
  mkdirSync(root);
  installOwnedNativeService({ root, origin, source: head, head });
  return { checkout, commit: git("-C", checkout, "rev-parse", "HEAD"), gh: join(root, "native-bin/gh") };
}));
const argv = ["api", "--hostname", "github.com", "--method", "GET", "repos/fixture/docs"];
const env = { ...process.env, BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0" };
console.log("bun " + Bun.version + ", " + process.platform + ", load " + (await Bun.file("/proc/loadavg").exists() ? (await Bun.file("/proc/loadavg").text()).split(" ")[0] : "unknown"));
for (let round = 1; round <= 3; round++) for (const { commit, gh } of services) {
  const start = performance.now();
  for (let call = 0; call < 100; call++) {
    const child = Bun.spawn([gh, ...argv], { env, stdout: "pipe", stderr: "pipe" });
    const [out, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    if (code !== 0 || !out.startsWith("HTTP/2.0 200")) throw Error(commit + " exit " + code + " " + out.slice(0, 60));
  }
  console.log("round " + round + " " + commit.slice(0, 8) + ": " + ((performance.now() - start) / 100).toFixed(1) + " ms per call");
}
rmSync(work, { recursive: true, force: true });
