// run in the clone root: time one fake gh call in several forms
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const c = process.argv[2];
const { installOwnedNativeService } = await import(join(c, "tests/vh-adlc/docs-drift/original-publication-fixture.ts"));
const root = mkdtempSync(join(tmpdir(), "tvp2-stub-")), repo = join(root, "r");
const g = (...a: string[]) => { const r = Bun.spawnSync(["git", ...a]); if (r.exitCode) throw Error(r.stderr.toString()); return r.stdout.toString().trim(); };
g("init", "-q", "-b", "main", repo);
g("-C", repo, "-c", "user.name=a", "-c", "user.email=a@b", "commit", "-q", "--allow-empty", "-m", "x");
const head = g("-C", repo, "rev-parse", "HEAD"), origin = join(root, "o.git");
g("clone", "-q", "--bare", repo, origin);
installOwnedNativeService({ root, origin, source: head, head } as any);
const gh = join(root, "native-bin/gh"), empty = join(root, "e.js"); writeFileSync(empty, "");
const sock = join(root, "s.sock"), server = Bun.serve({ unix: sock, fetch: () => new Response("x") });
const shsh = join(root, "noop.sh"); writeFileSync(shsh, "#!/bin/sh\nexit 0\n", { mode: 0o755 });
const env = { ...process.env, BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0" };
async function t(label: string, argv: string[], n = 100) {
  const s = performance.now();
  for (let i = 0; i < n; i++) await Bun.spawn(argv, { env, stdout: "pipe", stderr: "pipe" }).exited;
  console.log(label, ((performance.now() - s) / n).toFixed(1), "ms/call");
}
const api = ["api", "--hostname", "github.com", "--method", "GET", "repos/fixture/docs"];
const svc = join(root, "native-service/gh");
const { readFileSync } = await import("node:fs");
const min = join(root, "min"); mkdirSync(min);
const built = new (Bun as any).Transpiler({ loader: "js", target: "bun", minifyWhitespace: true }).transformSync(readFileSync(svc, "utf8"));
writeFileSync(join(min, "gh"), built, { mode: 0o755 }); writeFileSync(join(min, "gh.js"), built);
const src = readFileSync(svc, "utf8");
const ws = src.replace("import { readFileSync, writeFileSync, appendFileSync }", "import { readFileSync, writeFileSync, appendFileSync, writeSync }").replaceAll("process.stdout.write(", "writeSync(1, ");
mkdirSync(join(root, "ws")); writeFileSync(join(root, "ws/gh"), ws, { mode: 0o755 });
const noexit = ws.replace("process.exit(status === 200 ? 0 : 1);", "process.exitCode = status === 200 ? 0 : 1;");
mkdirSync(join(root, "nx")); writeFileSync(join(root, "nx/gh"), noexit, { mode: 0o755 });
const noenv = ws.replace("{ ...process.env, GIT_CONFIG", "{ PATH: process.env.PATH, GIT_CONFIG");
mkdirSync(join(root, "ne")); writeFileSync(join(root, "ne/gh"), noenv, { mode: 0o755 });
const fsOnly = join(root, "fs.js"); writeFileSync(fsOnly, "import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'; readFileSync('/dev/null');");
const spawnOnly = join(root, "sp.js"); writeFileSync(spawnOnly, "import { readFileSync } from 'node:fs'; Bun.spawnSync(['git','-C'," + JSON.stringify(origin) + ",'for-each-ref'],{stdout:'pipe',stderr:'pipe'});");
for (let round = 0; round < 2; round++) {
  await t("fake gh now", [gh, ...api]);
  await t("service direct", [process.execPath, svc, ...api]);
  await t("service writeSync", [process.execPath, join(root, "ws/gh"), ...api]);
  await t("service writeSync, exitCode", [process.execPath, join(root, "nx/gh"), ...api]);
  await t("service writeSync, small env", [process.execPath, join(root, "ne/gh"), ...api]);
  await t("service minified", [process.execPath, join(min, "gh"), ...api]);
  await t("bun fs import", [process.execPath, fsOnly]);
  await t("bun fs + spawnSync git", [process.execPath, spawnOnly]);
  await t("flock true", ["flock", "-x", join(root, "l"), "true"]);
  await t("bun, empty program", [process.execPath, empty]);
  await t("git for-each-ref", ["git", "-C", origin, "for-each-ref"]);
  await t("sh no-op", [shsh]);
  await t("curl unix socket", ["curl", "-s", "--unix-socket", sock, "http://x/"]);
}
server.stop(true);
