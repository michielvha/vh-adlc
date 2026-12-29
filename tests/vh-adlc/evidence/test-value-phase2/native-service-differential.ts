// differential check of the old and new fake service: same state, argv and input => same exit code, stdout, stderr, state and call log
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [oldModule, newModule] = process.argv.slice(2);
const O = (await import(oldModule)).nativeServiceProgram, N = (await import(newModule)).nativeServiceProgram;
const root = mkdtempSync(join(tmpdir(), "diff-"));
const g = (...a: string[]) => { const r = Bun.spawnSync(["git", ...a]); if (r.exitCode) throw Error(r.stderr.toString()); return r.stdout.toString().trim(); };
const repo = join(root, "r"); g("init", "-q", "-b", "main", repo); g("-C", repo, "config", "maintenance.auto", "false"); writeFileSync(join(repo, "big.txt"), "é\0\n".repeat(Number(process.env.BIG ?? 200000))); g("-C", repo, "add", "."); g("-C", repo, "-c", "user.name=a", "-c", "user.email=a@b", "commit", "-q", "-m", "x ü");
const bigBytes = readFileSync(join(repo, "big.txt"));
const head = g("-C", repo, "rev-parse", "HEAD"), tree = g("-C", repo, "rev-parse", "HEAD^{tree}"), blob = g("-C", repo, "rev-parse", "HEAD:big.txt"), origin = join(root, "o.git");
g("clone", "-q", "--bare", "--no-local", repo, origin);
const z = "f".repeat(40);
const pr = { number: 5, id: 7, title: "t", body: "ü\n", draft: true, state: "open", labels: [], base: { ref: "main" }, head: { ref: "b", sha: head } };
const base = { commit: head, tree, publication_commit: head, repository_id: 10, git_source: origin, git_executable: Bun.which("git"), repository_identity: { id: 10, full_name: "fixture/docs" },
  refs: {}, prs: [pr], issues: [{ number: 1, title: "x".repeat(300000) }], comments: { 5: [{ id: 1, body: "c" }] }, label_race: "none", labels: { documentation: { id: 101, name: "documentation" } },
  metadata_commit: { sha: z }, metadata_tree: { sha: z }, metadata_blob: { sha: z }, blob: { sha: z } };
const states: Record<string, any> = { base, plain: { ...base, git_source: undefined, refs: { "refs/heads/main": head, "refs/heads/b": head } }, reject: { ...base, reject_http: 422 }, rejectLabels: { ...base, reject_labels: true }, rejectReady: { ...base, reject_ready: true }, rejectGit: { ...base, reject_git: true },
  limit: { ...base, rest_request_limit: 0 }, graphqlErrors: { ...base, graphql_errors: true }, app: { ...base, app_token: true }, forbidden: { ...base, forbidden: true }, refStatus: { ...base, ref_status: 503 }, account: { ...base, account_status: 404 }, canary: { ...base, response_canary: true },
  partial: { ...base, partial_pr_error: true }, labelsGone: { ...base, labels_unavailable: true }, labelStatus: { ...base, label_lookup_status: 500 }, race: { ...base, label_race: "replace" }, drop: { ...base, drop_labels: true }, gitRace: { ...base, race: true, git_source: undefined }, missingLabels: { ...base, response_labels_missing: true } };
const input = join(root, "in.json"); writeFileSync(input, JSON.stringify({ title: "new", body: "bø ", draft: false, base: "main", head: "main", labels: ["documentation", "x"] }));
const get = (e: string) => ["api", "--hostname", "github.com", "--method", "GET", e], R = "repos/fixture/docs";
const send = (m: string, e: string, ...x: string[]) => ["api", "--method", m, e, "--input", input, ...x];
const gh: string[][] = [get("user"), get("user/20"), get(R), get(R + "/git/commits/" + head), get(R + "/git/commits/" + z), get(R + "/git/commits/bad"), get(R + "/git/trees/" + tree), get(R + "/git/trees/bad"), get(R + "/git/blobs/" + blob), get(R + "/git/blobs/" + z), get(R + "/git/blobs/bad"),
  get(R + "/git/ref/heads/main"), get(R + "/git/ref/heads/none"), get(R + "/labels?per_page=100"), get(R + "/labels/documentation"), get(R + "/labels/none"), get(R + "/pulls?base=main"), get(R + "/pulls/5"), get(R + "/pulls/99"), get(R + "/issues/5/comments?x"), get(R + "/issues?x"), get(R + "/actions/runs/3"), get(R + "/nope"), ["api", "graphql"],
  ["pr", "ready", "5"], ["pr", "ready", "5", "--undo"], ["pr", "ready", "99"], send("POST", R + "/pulls"), send("POST", R + "/issues"), send("POST", R + "/issues/5/comments"), send("PATCH", R + "/pulls/5"), send("PATCH", R + "/pulls/99"), send("PUT", R + "/issues/5/labels"), send("DELETE", R + "/x"), send("POST", R + "/pulls", "--jq", "x"), ["api", "--method", "POST", R + "/pulls", "--input", "/nonexistent"]];
const url = "https://github.com/fixture/docs.git";
const push = (...u: string[]) => ["-C", repo, "push", "--porcelain", ...u.map(x => "--force-with-lease=" + x.split(":")[1] + ":" + (x.split(":")[2] ?? "")), "--", url, ...u.map(x => x.split(":").slice(0, 2).join(":"))];
const git: string[][] = [["-C", repo, "ls-remote", url], ["-C", repo, "ls-remote", "https://evil.example/x"], ["-C", repo, "fetch", url, "refs/heads/main"], push(head + ":refs/heads/new"), push(head + ":refs/heads/main:" + z), push(":refs/heads/main:" + head), ["-C", repo, "push", "--", url, head + ":refs/heads/unleased"]];
let n = 0, bad = 0, truncated = 0, biggest = 0;
const codes: Record<string, number> = {};
function run(program: (s: string, c: string) => string, name: string, argv: string[], state: any) {
  const d = join(root, "w"); rmSync(d, { recursive: true, force: true }); mkdirSync(d); rmSync(origin, { recursive: true, force: true }); g("clone", "-q", "--bare", "--no-local", repo, origin);
  const s = join(d, "s.json"), c = join(d, "c"), p = join(d, name); writeFileSync(s, JSON.stringify(state)); writeFileSync(p, program(s, c), { mode: 0o755 });
  const r = Bun.spawnSync([process.execPath, p, ...argv], { stdout: "pipe", stderr: "pipe", env: { ...process.env, NO_COLOR: "1" } });
  const clean = (x: string) => x.replace(/x-ratelimit-reset: \d+/, "x-ratelimit-reset: T");
  return { code: r.exitCode, out: clean(r.stdout.toString("latin1")), err: r.stderr.toString().split("\n").map(l => /^\s*\^|^\s+at /.test(l) ? "" : l.replace(/^\s*\d+ \| ?/, "N ")).filter(l => l && !l.startsWith("N ")).join("\n"), state: readFileSync(s, "utf8"), log: readFileSync(c, "utf8"), refs: g("-C", origin, "for-each-ref") };
}
for (const [label, state] of Object.entries(states)) for (const [name, list] of [["gh", gh], ["git", git]] as const) for (const argv of list) {
  const a = run(O, name, argv, state), b = run(N, name, argv, state); n++;
  codes[name + " " + a.code] = (codes[name + " " + a.code] ?? 0) + 1; biggest = Math.max(biggest, a.out.length);
  if (JSON.stringify(a) === JSON.stringify(b)) continue;
  // The only allowed difference: the old fake cut its output short, and the new one returned exactly what the state holds.
  const body = b.out.slice(b.out.indexOf("\r\n\r\n") + 4);
  const parsed = () => JSON.parse(Buffer.from(body, "latin1").toString("utf8"));
  const complete = (() => {
    try {
      if (argv.at(-1) === R + "/git/blobs/" + blob) return Buffer.from(parsed().content, "base64").equals(bigBytes);
      if (argv.at(-1) === R + "/issues?x") return JSON.stringify(parsed()) === JSON.stringify(state.issues);
      return false;
    } catch { return false; }
  })();
  if (complete && a.out.length < b.out.length && b.out.startsWith(a.out) && JSON.stringify({ ...a, out: "" }) === JSON.stringify({ ...b, out: "" })) truncated++;
  else { bad++; console.log("DIFF", label, name, argv.join(" ").slice(0, 120), a.code, b.code, a.out.length, b.out.length, a.err.slice(0, 80), b.err.slice(0, 80)); }
}
console.log(n, "comparisons,", bad, "unexpected differences,", truncated, "old truncations where the new fake returned exactly the state; largest stdout", biggest, JSON.stringify(codes));
rmSync(root, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
