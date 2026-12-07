// One review run for the #270 evaluation, through the repository's own command route.
// bun eval.ts --label L --commit C --document D --kind spec|implementation|maintenance --model current|candidate [--task-base B]
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const REPO = "/Users/michielvh/code/vh-adlc/.claude/worktrees/review-model-eval";
const L = `${REPO}/plugins/vh-adlc/scripts/loop`;
const { reviewPrompt } = await import(`${L}/cli.ts`);
const { runReviewRoute } = await import(`${L}/review-route.ts`);
const { loadLoopSettingsAt, routeFor } = await import(`${L}/settings.ts`);
const { loopContext } = await import(`${L}/procedure.ts`);
const { cacheReviewPages } = await import(`${L}/pages.ts`);
const { reviewScope } = await import(`${L}/review-scope.ts`);

const HERE = import.meta.dir;
const REV = "1fbe501bb9cee3e672fbe698c968fe36d8919f4d";
const BIN = "/Users/michielvh/Library/Caches/vh-adlc/bin/0.49.0/darwin_arm64/vh-adlc";

const a: Record<string, string> = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) a[argv[i]!.replace(/^--/, "")] = argv[i + 1]!;
const { label, commit, document, kind, model } = a as Record<string, string>;
const out = join(HERE, "..", "runs", label!);
mkdirSync(out, { recursive: true });

const policy = loadLoopSettingsAt(REPO, commit);
const route = routeFor(policy, kind === "spec" ? "spec review" : "review");
const pages = cacheReviewPages({ repo: REPO, commit, revision: REV, binary: BIN, pluginPin: REV });
if (pages.missing.length) throw Error(`pages missing: ${pages.missing.join(", ")}`);

const routeKind = kind === "spec" ? "spec" : "implementation";
const repository = kind === "spec" ? "the current directory, a read-only export of the commit" : "the current directory, a private clone of the reviewed commit";
const docText = execFileSync("git", ["-C", REPO, "show", `${commit}:${document}`]).toString();

function limits(text: string): string {
  const section = (name: string) => (new RegExp(`\\n## ${name}\\n([\\s\\S]*?)(?=\\n## )`).exec(text) ?? [, ""])[1]!;
  // Paragraphs and list items of Scope that state a limit, whole.
  const blocks = section("Scope").split(/\n(?=\s*\n)|\n(?=\s*[-*] )/).map(b => b.trim()).filter(Boolean);
  const notHandled = blocks.filter(b => /Not handled:/.test(b)).map(b => b.replace(/\s*\n\s*/g, " "));
  const m = [, section("Deferred")];
  return `Accepted limits (Scope lines):\n\n${notHandled.join("\n") || "(none)"}\n\nDeferred entries:\n\n${m ? m[1]!.trim() : "(none)"}\n`;
}

let prompt: string;
if (kind === "maintenance") {
  const body = model === "current"
    ? readFileSync(`${REPO}/plugins/vh-adlc/references/maintenance-review.md`, "utf8")
    : readFileSync(join(HERE, "candidate-maint.md"), "utf8");
  prompt = `${body.trim()}

## Dispatch

- Repository directory: ${repository}
- Commit: ${commit}
- Maintenance record: ${document}
- Task base: ${a["task-base"]}
- Authorized outcome: the record's Definition (Outcome), bounded maintenance delivered through a PR the owner merges.
- Framework maintenance procedure: the vh-adlc plugin's references/lifecycle.md, section Bounded maintenance, in this checkout under plugins/vh-adlc/references/
- vhco-pro/docs revision: ${REV}
- vh-adlc binary: ${BIN}
- Plugin pin: ${REV}

This dispatch asks for a TARGET line: after the MODEL line, give \`TARGET: ${commit}\` with the exact commit you
reviewed, then the records.
`;
} else {
  const base = reviewPrompt({ repository, document, commit, kind: routeKind, docsRevision: REV, binary: BIN, pluginPin: REV,
    ...(routeKind === "spec" && model === "current" ? { scope: reviewScope(REPO, document, commit) } : {}),
    ...(routeKind === "spec" && model === "candidate" ? { scope: { full: true, reason: "the single advisory review", previous: "", diff: "" } } : {}) },
    loopContext(policy));
  if (model === "current") prompt = base;
  else {
    const brief = readFileSync(join(HERE, routeKind === "spec" ? "candidate-spec.md" : "candidate-impl.md"), "utf8");
    const dispatch = base.slice(base.indexOf("\n## Dispatch"));
    prompt = `${brief.trim()}\n${dispatch}${routeKind === "spec" ? `\n## Accepted limits for this document\n\n${limits(docText)}` : ""}`;
  }
}
const runId = crypto.randomUUID().slice(0, 8);
prompt += `\n<!-- run ${runId} -->\n`;
writeFileSync(join(out, "prompt.md"), prompt);
if (a.dry) { console.log(`dry ${label} ${prompt.length} chars`); process.exit(0); }

const started = Date.now();
const outcome = await runReviewRoute({ repo: REPO, commit, kind: routeKind, document,
  route: { model: route.model, argv: route.argv, ...(route.model_attestation ? { model_attestation: route.model_attestation } : {}) },
  prompt, scratch: policy.review_scratch, timeoutMs: 45 * 60_000 });
const ended = Date.now();

// Find this run's Codex session log: created during the run, holding this prompt's commit and brief title.
const marker = `<!-- run ${runId} -->`;
let session: string | undefined, tokens: unknown;
const day = (t: number) => new Date(t).toISOString().slice(0, 10).split("-");
for (const t of new Set([started, ended].map(x => day(x).join("/")))) {
  const dir = join(process.env.HOME!, ".codex", "sessions", t);
  let names: string[] = [];
  try { names = readdirSync(dir); } catch { continue; }
  for (const n of names) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.birthtimeMs < started - 5000 || st.birthtimeMs > ended) continue;
    const text = readFileSync(p, "utf8");
    if (!text.includes(`Commit: ${commit}`) || !text.includes(JSON.stringify(marker).slice(1, -1))) continue;
    session = p;
    const counts = [...text.matchAll(/"total_token_usage":(\{[^}]*\})/g)];
    tokens = counts.length ? JSON.parse(counts[counts.length - 1]![1]!) : null;
  }
}
const result = { label, commit, document, kind, model, started: new Date(started).toISOString(), wall_s: Math.round((ended - started) / 1000), session, tokens, outcome };
writeFileSync(join(out, "result.json"), JSON.stringify(result, null, 2));
if (outcome.status === "ready") writeFileSync(join(out, "records.txt"), outcome.records);
console.log(JSON.stringify({ label, status: outcome.status, reason: (outcome as { reason?: string }).reason, wall_s: result.wall_s, tokens, session }));
