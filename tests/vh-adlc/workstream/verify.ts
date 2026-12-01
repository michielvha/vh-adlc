import { chmodSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { userInfo } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const [playwright, captures] = Bun.argv.slice(2);
const { WORKSTREAM_VERIFY_TSC: tsc, WORKSTREAM_VERIFY_TYPES: typeRoots, WORKSTREAM_VERIFY_BUN_DECLARATION: bunTypes } = process.env;
if (![playwright, captures, tsc, typeRoots, bunTypes].every((value) => value && isAbsolute(value))) {
  throw new Error("Pass absolute Playwright and capture paths and set the three WORKSTREAM_VERIFY TypeScript paths");
}
if (process.platform !== "darwin" || process.env.WORKSTREAM_SKIP_FIREFOX === "1") {
  throw new Error("The aggregate verification requires macOS and both browser engines");
}
const runtime = process.execPath;
const temp = mkdtempSync(join(userInfo().homedir, ".vh-hub-verify-"));
const source = join(temp, "marketplace");
const packagePaths = [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json", "plugins/vh-adlc"];
const workstream = "plugins/vh-adlc/scripts/workstream";
const tests = "tests/vh-adlc/workstream";
const readerFixtures = ["initial.json", "clear-startup-probe.json", "ledger.md"]
  .map((file) => "docs/internal/prototypes/workstream-page/fixtures/" + file);

function run(argv: string[], options: { cwd?: string; capture?: boolean; input?: Uint8Array; extraEnv?: Record<string, string> } = {}) {
  const result = Bun.spawnSync(argv, { cwd: options.cwd ?? repo, stdin: options.input ? new Blob([Buffer.from(options.input)]) : "ignore",
    stdout: options.capture ? "pipe" : "inherit", stderr: "inherit", env: { ...process.env, ...options.extraEnv } });
  if (!result.success) {
    const reason = result.signalCode ?? (result.exitCode === null ? "start failure" : "exit " + result.exitCode);
    throw new Error(`Verification command failed (${reason}): ${argv.slice(0, 3).join(" ")}`);
  }
  return options.capture && result.stdout ? Buffer.from(result.stdout) : Buffer.alloc(0);
}

try {
  const git = (...args: string[]) => run(["/usr/bin/git", ...args], { capture: true });
  const sha = git("rev-parse", "--verify", "HEAD").toString().trim();
  if (git("status", "--porcelain", "--", ...packagePaths, tests, ...readerFixtures).length) {
    throw new Error("Commit the selected package and verification files before verifying the installed snapshot");
  }
  mkdirSync(source, { mode: 0o700 });
  run(["/usr/bin/tar", "-xf", "-"], { cwd: source, input: git("archive", "--format=tar", sha, ...packagePaths) });
  const sourceGit = (...args: string[]) => run(["/usr/bin/git", ...args], { cwd: source, capture: true });
  sourceGit("init");
  sourceGit("add", "--", ...packagePaths);
  sourceGit("-c", "user.name=Workstream verification", "-c", "user.email=fixture@example.invalid",
    "commit", "-m", "Exact package fixture from " + sha);
  const fixtureSha = sourceGit("rev-parse", "HEAD").toString().trim();
  let selected = "";

  for (const host of ["claude", "codex"]) {
    const installed = join(temp, host);
    const launch = (...args: string[]) => run(["/bin/bash", "-p", join(source, workstream, "launch.sh"),
      "--fixture", installed, ...args]);
    launch("install", host, source, fixtureSha, runtime);
    launch("exec", "--help");
    selected = join(installed, "versions", fixtureSha, "scripts/workstream");
  }
  const sources = [...new Bun.Glob(workstream + "/*.ts").scanSync(repo), ...new Bun.Glob(tests + "/*.ts").scanSync(repo)];
  run(["/usr/bin/env", "node", tsc!, "--noEmit", "--strict", "--skipLibCheck", "--target", "ESNext",
    "--module", "ESNext", "--moduleResolution", "bundler", "--typeRoots", typeRoots!, "--types", "node", bunTypes!, ...sources]);
  run(["/bin/bash", "-n", join(selected, "launch.sh")]);
  run([runtime, "build", join(selected, "cli.ts"), "--target=bun", "--outfile", join(temp, "cli-bundle.js")]);
  run([runtime, "build", join(selected, "dashboard.ts"), "--target=browser", "--outfile", join(temp, "dashboard-bundle.js")]);
  run([runtime, "test", tests]);
  run([runtime, join(repo, tests, "browser-smoke.mjs"), playwright, captures, "--hub"],
    { extraEnv: { WORKSTREAM_INSTALLED_SCRIPTS: selected } });
  console.log("Verified private Mac dashboard package from " + sha);
} finally {
  chmodSync(temp, 0o700);
  Bun.spawnSync(["/bin/chmod", "-R", "u+rwX", temp], { stdout: "ignore", stderr: "ignore" });
  rmSync(temp, { recursive: true, force: true });
}
