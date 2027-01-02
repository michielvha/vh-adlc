// The external command route for reviews: which replies may be stored, and how the
// owning worktree is protected from a reviewer that can run commands.
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { codexSession, prepareReviewClone, runReviewRoute, snapshot, type ReviewOutcome } from "../../../plugins/vh-adlc/scripts/loop/review-route";
import { pidNamespaceAvailable, seatbeltAvailable } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { pagesStub, pathWithYamlReader } from "./pages-stub";

const made: string[] = [];

// Route tests need a process boundary: a PID namespace or a sandbox-exec write profile. Inside another
// Seatbelt sandbox neither works, so they would each fail obscurely; report that once instead.
const ROUTE_BOUNDARY = pidNamespaceAvailable() || seatbeltAvailable();
const routed = ROUTE_BOUNDARY ? test : test.skip;
if (!ROUTE_BOUNDARY)
  test("the route tests need an unsandboxed run", () => {
    throw Error("The route tests need an unsandboxed run: this process is inside a Seatbelt sandbox, which cannot nest, "
      + "or the host has no PID namespace. Run them outside any sandbox; a command-route reviewer judges them from a recorded run.");
  });
afterAll(() => {
  for (const dir of made) { Bun.spawnSync(["chmod", "-R", "u+w", dir]); rmSync(dir, { recursive: true, force: true }); }
});

/** Git's repository-local variables, which a hook sets for the repository it acts on; fixtures must not inherit them. */
const REPOSITORY_LOCAL_GIT = ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_NAMESPACE", "GIT_PREFIX"];
function fixtureEnvironment() {
  const env: Record<string, string | undefined> = { ...process.env };
  for (const name of REPOSITORY_LOCAL_GIT) delete env[name];
  return env;
}
function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...fixtureEnvironment(), GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
}

/** A repository with a committed spec, an instruction file, an ignored env file and a scratch directory. */
function repository(extra: (root: string) => void = () => {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-route-")));
  made.push(root);
  const files: Record<string, string> = {
    "AGENTS.md": "committed instructions\n", "docs/specs/feature.md": "# Feature\n", "src/app.txt": "app\n",
    "README.md": "readme\n", ".gitignore": ".env\nbuild/\n",
  };
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
  git(root, "init", "-q", "-b", "main"); git(root, "config", "user.name", "t"); git(root, "config", "user.email", "t@example.invalid");
  git(root, "config", "maintenance.auto", "false");
  extra(root);
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture");
  writeFileSync(join(root, ".env"), "SECRET=1\n");
  mkdirSync(join(root, "build"));
  return { root, commit: git(root, "rev-parse", "HEAD") };
}

/** A stub reviewer: a bash script that runs `body`, then prints `reply`. */
function stub(body: string, reply: string) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-stub-")));
  made.push(dir);
  const script = join(dir, "reviewer.sh");
  writeFileSync(script, `#!/bin/bash\nset -u\n${body}\ncat <<'REPLY'\n${reply}\nREPLY\n`);
  chmodSync(script, 0o700);
  return script;
}

/** setsid(2) through perl, because macOS ships no setsid binary. */
const SETSID = `perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV or exit 127'`;

const ok = (commit: string, model = "gpt-6.1-sol") => `MODEL: ${model}\nTARGET: ${commit}\n\nNO FINDINGS`;

test("ignored-content exclusion is opt-in and preserves the lifecycle snapshot default", () => {
  const { root } = repository();
  const ordinary = snapshot(root, [], "owning"), excluded = snapshot(root, [], "owning", { ignored: "exclude" });
  writeFileSync(join(root, ".env"), "SECRET=2\n");
  writeFileSync(join(root, "build/cache.txt"), "Generated cache\n");
  expect(snapshot(root, [], "owning")).not.toEqual(ordinary);
  expect(snapshot(root, [], "owning", { ignored: "exclude" })).toEqual(excluded);
});

test.each(["sha1", "sha256"])("the private %s clone checks out the requested commit without copying the maintenance lock", objectFormat => {
  const parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-clone-")));
  made.push(parent);
  const root = join(parent, "source"), clone = join(parent, "clone");
  git(parent, "init", "-q", "-b", "main", `--object-format=${objectFormat}`, root);
  git(root, "config", "maintenance.auto", "false");
  git(root, "commit", "-qm", "base", "--allow-empty");
  const base = git(root, "rev-parse", "HEAD");
  git(root, "checkout", "-q", "--detach", base);
  git(root, "commit", "-qm", "detached review target", "--allow-empty");
  const target = git(root, "rev-parse", "HEAD");
  git(root, "checkout", "-q", "main");
  const lock = join(".git", "objects", "maintenance.lock");
  writeFileSync(join(root, lock), "");

  expect(prepareReviewClone(root, clone, target)).toBeUndefined();
  expect(git(clone, "rev-parse", "HEAD")).toBe(target);
  expect(git(clone, "rev-parse", "origin/main")).toBe(base);
  expect(existsSync(join(clone, lock))).toBe(false);
});

test("the private clone can check out a partial clone with a missing historical blob", () => {
  const { root: upstream } = repository();
  const path = "src/app.txt";
  const oldBlob = git(upstream, "rev-parse", `HEAD:${path}`);
  git(upstream, "config", "uploadpack.allowFilter", "true");
  writeFileSync(join(upstream, path), "new contents\n");
  git(upstream, "commit", "-qam", "replace the old blob");
  const parent = dirname(upstream);
  const source = `${upstream}-partial`, clone = `${upstream}-private`;
  made.push(source, clone);
  git(parent, "clone", "-q", "--filter=blob:none", pathToFileURL(upstream).href, source);
  expect(git(source, "rev-list", "--objects", "--missing=print", "HEAD")).toContain(`?${oldBlob}`);
  const commit = git(source, "rev-parse", "HEAD");

  expect(prepareReviewClone(source, clone, commit)).toBeUndefined();
  expect(git(clone, "rev-parse", "HEAD")).toBe(commit);
  expect(readFileSync(join(clone, path), "utf8")).toBe("new contents\n");
  expect(git(source, "rev-list", "--objects", "--missing=print", "HEAD")).toContain(`?${oldBlob}`);
});

async function review(root: string, commit: string, script: string, options: { kind?: "spec" | "implementation" | "maintenance"; scratch?: string[]; timeoutMs?: number; model?: string; pagesDir?: string } = {}): Promise<ReviewOutcome> {
  return runReviewRoute({ repo: root, commit, kind: options.kind ?? "implementation", document: "docs/specs/feature.md",
    route: { model: options.model ?? "gpt-6.1-sol", argv: [script, "{model}", "{prompt_file}", "{export_dir}"] },
    prompt: `Review docs/specs/feature.md at ${commit}.`, scratch: options.scratch ?? ["build"], timeoutMs: options.timeoutMs ?? 10_000, pagesDir: options.pagesDir });
}
function pending(outcome: ReviewOutcome, reason: string) {
  expect(outcome.status).toBe("pending");
  if (outcome.status === "pending") expect(outcome.reason).toContain(reason);
}
/**
 * A reviewer that tries to change a protected path. Under the PID namespace the change happens and the
 * before-and-after check leaves the review pending. Under the macOS write boundary the change is refused,
 * so the review may be ready, but only with the owning worktree unchanged.
 */
async function refusedOrPending(root: string, outcome: Promise<ReviewOutcome>, reason: string) {
  const before = snapshot(root, ["build"], "owning");
  const result = await outcome;
  if (process.platform === "darwin" && result.status === "ready") expect(snapshot(root, ["build"], "owning")).toEqual(before);
  else pending(result, reason);
}

describe("replies", () => {
  routed("a matching reply is ready to store, with the records after both header lines", async () => {
    const { root, commit } = repository();
    const outcome = await review(root, commit, stub("", ok(commit)));
    expect(outcome).toMatchObject({ status: "ready", model: "gpt-6.1-sol", target: commit, records: "NO FINDINGS\n", isolation: "procedural" });
  });

  routed("the placeholders carry the model, the prompt text in a file and the export directory", async () => {
    const { root, commit } = repository();
    const script = stub(`[ "$1" = gpt-6.1-sol ] || exit 7\ngrep -q "Review docs/specs/feature.md at ${commit}" "$2" || exit 8\n[ -f "$3/docs/specs/feature.md" ] || exit 9`, ok(commit));
    expect((await review(root, commit, script, { kind: "spec" })).status).toBe("ready");
  });

  for (const [name, reply, reason] of [
    ["a different model", (c: string) => ok(c, "claude-opus-5-5"), "model"],
    ["an unknown model", (c: string) => ok(c, "unknown"), "model"],
    ["another target", () => ok("0000000000000000000000000000000000000000"), "target"],
    ["no header", () => "NO FINDINGS", "MODEL"],
    ["no target line", () => "MODEL: gpt-6.1-sol\n\nNO FINDINGS", "TARGET"],
    ["a page the reviewer could not read from the cache", (c: string) => `MODEL: gpt-6.1-sol\nTARGET: ${c}\n\nPAGE NOT CACHED: README.md\n`, "page not cached: README.md"],
    ["prose instead of records after both header lines", (c: string) => `MODEL: gpt-6.1-sol\nTARGET: ${c}\n\nReview could not start.\n`, "neither FINDING"],
  ] as const)
    routed(`${name} leaves the review pending`, async () => {
      const { root, commit } = repository();
      pending(await review(root, commit, stub("", reply(commit))), reason);
    });

  routed("an abbreviated target counts only when Git resolves it to the reviewed commit", async () => {
    const { root, commit } = repository(), short = commit.slice(0, 10);
    expect(await review(root, commit, stub("", ok(short)))).toMatchObject({ status: "ready", target: commit });
    // Git takes a tag of that name before the abbreviated commit.
    git(root, "tag", short, git(root, "commit-tree", "-m", "another", `${commit}^{tree}`));
    pending(await review(root, commit, stub("", ok(short))), `target ${short}`);
    expect((await review(root, commit, stub("", ok(commit)))).status).toBe("ready");
  });

  routed("a non-zero exit leaves the review pending", async () => {
    const { root, commit } = repository();
    pending(await review(root, commit, stub("exit 3", ok(commit))), "exit");
  });

  routed("a reviewer that hangs is stopped and the review stays pending", async () => {
    const { root, commit } = repository();
    pending(await review(root, commit, stub("sleep 30", ok(commit)), { timeoutMs: 1_000 }), "timed out");
  });
});

// A model may stop on a page without trying to read it (#378), so the route reads the named page itself.
describe("a missing-page claim is checked against the cache", () => {
  const PAGE = "conventions/feature-documents.md";
  function cache(state: "readable" | "absent" | "unreadable") {
    const parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-pages-")));
    made.push(parent);
    // A home or cache directory may hold a space.
    const dir = join(parent, "My Cache");
    mkdirSync(join(dir, "conventions"), { recursive: true });
    if (state === "readable") writeFileSync(join(dir, PAGE), "# Feature documents\n");
    // A directory at the page's path fails to read for every user, root included, unlike a mode change.
    if (state === "unreadable") mkdirSync(join(dir, PAGE));
    return dir;
  }
  const headers = (commit: string) => `MODEL: gpt-6.1-sol\nTARGET: ${commit}\n\n`;

  for (const [name, claim] of [["its page path", () => PAGE], ["a path that starts with ./", () => `./${PAGE}`], ["its absolute path", (dir: string) => join(dir, PAGE)]] as const)
    routed(`a readable page named by ${name} rejects the claim, and nothing is stored`, async () => {
      const { root, commit } = repository(), pagesDir = cache("readable");
      const outcome = await review(root, commit, stub("", `${headers(commit)}PAGE NOT CACHED: ${claim(pagesDir)}`), { pagesDir });
      pending(outcome, "claim rejected");
      pending(outcome, join(pagesDir, PAGE));
      expect(outcome).not.toHaveProperty("records");
      expect(outcome).toMatchObject({ reply: expect.stringContaining("PAGE NOT CACHED") });
    });

  for (const state of ["absent", "unreadable"] as const)
    routed(`an ${state} page leaves the review pending on that page`, async () => {
      const { root, commit } = repository(), pagesDir = cache(state);
      expect(await review(root, commit, stub("", `${headers(commit)}PAGE NOT CACHED: ${PAGE}`), { pagesDir }))
        .toMatchObject({ status: "pending", reason: `the reviewer stopped: page not cached: ${PAGE}` });
    });

  routed("a readable file outside the cache does not reject the claim", async () => {
    const { root, commit } = repository(), pagesDir = cache("readable");
    pending(await review(root, commit, stub("", `${headers(commit)}PAGE NOT CACHED: ${join(root, "README.md")}`), { pagesDir }), "the reviewer stopped: page not cached");
  });

  routed("a record that quotes the claim about a readable page is stored", async () => {
    const { root, commit } = repository(), records = `FINDING: F-01\nEVIDENCE: the reply was\nPAGE NOT CACHED: ${PAGE}\n`;
    expect(await review(root, commit, stub("", `${headers(commit)}${records.trimEnd()}`), { pagesDir: cache("readable") }))
      .toMatchObject({ status: "ready", records });
  });
});

describe("Git metadata that is missing before the route starts", () => {
  for (const [name, checkout] of [["the repository's", (root: string) => root], ["a linked worktree's", (root: string) => {
    const linked = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-review-linked-"))), "wt");
    made.push(dirname(linked));
    git(root, "worktree", "add", "-q", "--detach", linked);
    return linked;
  }]] as const)
    routed(`${name} missing HEAD leaves the review pending for a retry`, async () => {
      const { root, commit } = repository(), repo = checkout(root);
      rmSync(join(git(repo, "rev-parse", "--absolute-git-dir"), "HEAD"));
      pending(await review(repo, commit, stub("", ok(commit))), "Git metadata can't be read");
    });
});

describe("the owning worktree is preserved", () => {
  const changes: [string, (root: string) => void, string][] = [
    ["a touched clean file", () => {}, "echo changed > src/app.txt"],
    ["a rewrite that keeps the status line", root => writeFileSync(join(root, "src/app.txt"), "dirty one\n"), "echo dirty two > src/app.txt"],
    ["a new branch", () => {}, "git branch sneaky"],
    ["a moved tag", root => git(root, "tag", "v1"), "git tag -f v1 HEAD~0 >/dev/null 2>&1; git -c user.name=t -c user.email=t@example.invalid commit -q --allow-empty -m x; git tag -f v1 >/dev/null"],
    ["an overwritten ignored file", () => {}, "echo SECRET=2 > .env"],
    ["a new ignored file outside the scratch directories", () => {}, "echo x > other.env; printf 'other.env\\n' >> .git/info/exclude"],
    ["an index flag change", () => {}, "git update-index --assume-unchanged README.md"],
    ["an overwritten assume-unchanged file", root => git(root, "update-index", "--assume-unchanged", "README.md"), "echo changed > README.md"],
  ];
  for (const [name, before, body] of changes)
    routed(`${name} leaves the review pending`, async () => {
      const { root, commit } = repository();
      before(root);
      await refusedOrPending(root, review(root, commit, stub(body, ok(commit))), "changed");
    });

  routed("writes inside a declared scratch directory are allowed", async () => {
    const { root, commit } = repository();
    expect((await review(root, commit, stub("echo out > build/result.txt", ok(commit)))).status).toBe("ready");
  });
});

describe("reviewer processes", () => {
  const late = (file: string) => `(sleep 1; echo late > ${file}) &`;
  routed("a helper left running after success is stopped before the final check", async () => {
    const { root, commit } = repository();
    const marker = join(root, "src/late.txt");
    expect((await review(root, commit, stub(late(marker), ok(commit)))).status).toBe("ready");
    await Bun.sleep(1_500);
    expect(existsSync(marker)).toBe(false);
  });

  routed("a helper left running after a timeout is stopped", async () => {
    const { root, commit } = repository();
    const marker = join(root, "src/late.txt");
    pending(await review(root, commit, stub(`${late(marker)}\nsleep 30`, ok(commit)), { timeoutMs: 500 }), "timed out");
    await Bun.sleep(1_500);
    expect(existsSync(marker)).toBe(false);
  });

  routed("a helper that detached into its own session is stopped too", async () => {
    const { root, commit } = repository();
    const marker = join(root, "src/late.txt");
    // The stub exits only after the helper has left the process group, so a group kill alone misses it.
    const ready = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-review-ready-"))), "detached");
    made.push(dirname(ready));
    const body = `${SETSID} bash -c 'echo $$ > ${ready}; sleep 1; echo late > ${marker}' </dev/null >/dev/null 2>&1 &\nwhile [ ! -s ${ready} ]; do sleep 0.05; done`;
    expect((await review(root, commit, stub(body, ok(commit)))).status).toBe("ready");
    await Bun.sleep(1_500);
    expect(existsSync(marker)).toBe(false);
  });

  routed("a cleanup that cannot confirm every process stopped leaves the review pending", async () => {
    const { root, commit } = repository();
    const outcome = await runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [stub("", ok(commit)), "{prompt_file}"] }, prompt: "p", scratch: [], timeoutMs: 5_000,
      cleanup: async () => ({ confirmed: false, survivors: [4242] }) });
    pending(outcome, "cleanup");
  });

  routed("cancellation during cleanup discards a successful reply and names surviving reviewers", async () => {
    const { root, commit } = repository();
    const cancellation = new AbortController();
    const request = { repo: root, commit, kind: "implementation" as const, document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [stub("", ok(commit)), "{prompt_file}"] }, prompt: "p", timeoutMs: 5_000,
      signal: cancellation.signal,
      cleanup: async () => {
        cancellation.abort("SIGTERM");
        return { confirmed: false, survivors: [4242] };
      } };
    const outcome = await runReviewRoute(request);
    pending(outcome, "SIGTERM");
    pending(outcome, "4242");
    expect(outcome).not.toHaveProperty("reply");
  });
});

describe("file-only spec reviews read the committed export", () => {
  routed("an uncommitted instruction edit never reaches the reviewer", async () => {
    const { root, commit } = repository();
    writeFileSync(join(root, "AGENTS.md"), "live uncommitted instructions\n");
    const script = stub(`[ "$(pwd)" = "$3" ] || exit 5\ngrep -q "committed instructions" AGENTS.md || exit 6\n! grep -q live AGENTS.md || exit 9`, ok(commit));
    expect((await review(root, commit, script, { kind: "spec" })).status).toBe("ready");
  });

  routed("the export is read-only", async () => {
    const { root, commit } = repository();
    const script = stub(`if echo x > "$3/written.txt" 2>/dev/null; then exit 4; fi`, ok(commit));
    expect((await review(root, commit, script, { kind: "spec" })).status).toBe("ready");
  });

  routed("a committed symlink that escapes the export leaves the review pending", async () => {
    const live = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-live-")));
    made.push(live);
    writeFileSync(join(live, "instructions.md"), "live\n");
    const { root, commit } = repository(dir => symlinkSync(join(live, "instructions.md"), join(dir, "linked.md")));
    pending(await review(root, commit, stub("", ok(commit)), { kind: "spec" }), "symlink");
    expect(readFileSync(join(live, "instructions.md"), "utf8")).toBe("live\n");
  });
});

describe("model attestation through the Codex session log", () => {
  const command = (type: "item.started" | "item.completed", output: string, text = "sed -n 1,200p docs/specs/feature.md", exit = 0) => JSON.stringify({ type, item: { id: "c", type: "command_execution",
    command: text, aggregated_output: output, exit_code: type === "item.started" ? null : exit, status: type === "item.started" ? "in_progress" : "completed" } });
  const READ = [command("item.started", ""), command("item.completed", "# Feature\n")];
  /**
   * A Codex-style stub: prints a JSON stream with a thread id, the reviewer's commands and the reply as the final
   * agent message, and writes a session log.
   */
  function codex(reply: string, sessionModel: string | null, home: string, writeLog = true, commands = READ) {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-codex-")));
    made.push(dir);
    const script = join(dir, "codex.sh"), thread = crypto.randomUUID(), replyFile = join(dir, "reply.txt");
    writeFileSync(replyFile, reply);
    const log = join(home, ".codex", "sessions", "2026", "11", "13", `rollout-2026-11-13T00-00-00-${thread}.jsonl`);
    const meta = sessionModel === null ? '{"type":"session_meta","payload":{}}' : `{"type":"turn_context","payload":{"model":"${sessionModel}"}}`;
    writeFileSync(script, `#!/bin/bash
${writeLog ? `mkdir -p ${dirname(log)}; printf '%s\\n' '${meta}' > ${log}` : ""}
printf '%s\\n' '{"type":"thread.started","thread_id":"${thread}"}'
printf '%s\\n' '{"type":"turn.started"}'
${commands.map(event => `printf '%s\\n' '${event}'`).join("\n")}
python3 -c 'import json,sys; print(json.dumps({"type":"item.completed","item":{"id":"i","type":"agent_message","text":open(sys.argv[1]).read()}}))' ${replyFile}
printf '%s\\n' '{"type":"turn.completed"}'
`);
    chmodSync(script, 0o700);
    return script;
  }
  async function attested(root: string, commit: string, script: string, home: string) {
    return runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [script, "--json", "{prompt}"], model_attestation: "codex-session" },
      prompt: "p", scratch: [], timeoutMs: 10_000, env: { HOME: home } });
  }
  const homeDir = () => { const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-home-"))); made.push(dir); return dir; };

  test("a session log that cannot be read is refused, and a stream line that is not an event is skipped", () => {
    const home = homeDir(), thread = crypto.randomUUID(), sessions = join(home, ".codex", "sessions");
    mkdirSync(sessions, { recursive: true });
    symlinkSync(join(home, "gone"), join(sessions, `rollout-fixture-${thread}.jsonl`));
    const result = codexSession(`null\n${JSON.stringify({ type: "thread.started", thread_id: thread })}`, home);
    expect(result).toMatchObject({ reply: "", read: false, error: expect.stringContaining("the Codex session log could not be read") });
  });

  test("a directory with a matching log name makes the search ambiguous", () => {
    const home = homeDir(), thread = crypto.randomUUID(), sessions = join(home, ".codex", "sessions"), name = `rollout-fixture-${thread}.jsonl`;
    mkdirSync(join(sessions, "other", name), { recursive: true });
    writeFileSync(join(sessions, name), JSON.stringify(turn("gpt-6.2-sol")));
    const result = codexSession(JSON.stringify({ type: "thread.started", thread_id: thread }), home);
    expect(result.model).toBeUndefined();
    expect(result.error).toContain("no single Codex session log");
  });

  // Reading shows in what the commands returned: one line of the document as committed, 40 characters or longer.
  const LINE = "| AC-01 | A row of the reviewed document's own table |", LONG = ["# Feature", "", LINE, "short", "  An indented line of exactly 40 characters"].join("\n") + "\n";
  const reads = (outputs: { output?: unknown; exit?: unknown; command?: unknown }[], text: string | undefined = LONG) => codexSession(outputs.map(({ output, exit = 0, command: run = "cat docs/specs/feature.md" }) =>
    JSON.stringify({ type: "item.completed", item: { type: "command_execution", command: run, exit_code: exit, aggregated_output: output } })).join("\n"), homeDir(), undefined, text).read;

  test("only text a successful command returned counts as reading", () => {
    for (const output of [undefined, null, "", 1, true, {}, ["text"], [LINE], "text"]) expect([output, reads([{ output }])]).toEqual([output, false]);
    for (const exit of [1, null, "0"]) expect([exit, reads([{ output: LONG, exit }])]).toEqual([exit, false]);
    expect(reads([{ output: LONG }])).toBe(true);
  });

  test("any way of printing text of the document counts, a diff or a part included", () => {
    const numbered = LONG.split("\n").map((text, i) => `${String(i + 1).padStart(6)}\t${text}`).join("\n");
    for (const [command, output] of [["cd docs && cat feat*.md", LONG], ["sh reader.sh", LONG], ["nl -ba 'docs/owner'\\''s feature.md'", numbered], [undefined, LONG],
      ["cat docs/specs/feature.md", LONG.replaceAll("\n", "\r\n")], ["git diff HEAD~1 -- docs/specs/feature.md", `@@ -3 +3 @@\n-| AC-01 | old |\n+${LINE}\n`], ["git diff HEAD~1", `@@ -1,3 +1,4 @@\n ${LINE}\n+short\n`],
      ["sed -n 3p docs/specs/feature.md", LINE], ["head -c 90 docs/specs/feature.md", `${LINE}\n... 900 tokens truncated ...`], ["tail -1 docs/specs/feature.md", "  An indented line of exactly 40 characters"]])
      expect([command, reads([{ command, output }])]).toEqual([command, true]);
  });

  test("a failed command, a listing, a short or cut line and another document do not count", () => {
    for (const [command, output] of [["cat examples/feature.md", "# Feature\n\nAnother document with a long line of its own text.\nshort\n"], ["pwd", "/work/docs/specs/feature.md"], ["ls docs/specs", "feature.md\n"],
      ["head -1 docs/specs/feature.md", "# Feature\n"], ["head -c 40 docs/specs/feature.md", LINE.slice(0, 39)], ["git diff HEAD~1", `-${LINE.replace("A row", "The old row")}\n`]])
      expect([command, reads([{ command, output }])]).toEqual([command, false]);
    expect(reads([{ command: "cat /nope/feature-documents.md", output: "No such file or directory", exit: 1 }])).toBe(false);
  });

  test("a document without a line of 40 characters counts by any line that is not blank", () => {
    expect(reads([{ output: "short\n" }], "# Small\n\nshort\n")).toBe(true);
    expect(reads([{ output: "\n\n" }], "# Small\n\nshort\n")).toBe(false);
    expect(reads([{ output: "text" }], "")).toBe(false);
  });

  // A FIFO would block a plain read for good, so this test also ends only when the log is never waited on.
  for (const kind of ["link", "fifo"] as const)
    test(`a session log that is a ${kind} is refused without being read`, () => {
      const home = homeDir(), thread = crypto.randomUUID(), sessions = join(home, ".codex", "sessions");
      mkdirSync(sessions, { recursive: true });
      const log = join(sessions, `rollout-fixture-${thread}.jsonl`), real = join(home, "real.jsonl");
      writeFileSync(real, JSON.stringify(turn("gpt-6.2-sol")));
      if (kind === "link") symlinkSync(real, log); else expect(Bun.spawnSync(["mkfifo", log]).exitCode).toBe(0);
      const result = codexSession(JSON.stringify({ type: "thread.started", thread_id: thread }), home);
      expect(result.model).toBeUndefined();
      expect(result.error).toContain("the Codex session log could not be read");
    });

  // Each reply below also fails every later check, so losing or reordering a check changes the reason.
  for (const [name, model, commands, body, expected] of [
    ["the served model, before anything else", "gpt-5.3-codex", [], "PAGE NOT CACHED: README.md", "model attestation found gpt-5.3-codex"],
    ["whether the reviewer read anything, before its reply", "gpt-6.1-sol", [], "PAGE NOT CACHED: README.md", "could not verify that the reviewer read"],
    ["the reply, once the model and the reading are settled", "gpt-6.1-sol", READ, "PAGE NOT CACHED: README.md", "page not cached: README.md"],
  ] as const)
    routed(`the route checks ${name}`, async () => {
      const { root, commit } = repository(), home = homeDir();
      pending(await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\n${body}`, model, home, true, [...commands]), home), expected);
    });

  // Synthetic records in the shape Codex 0.179.0 writes; no session content.
  const turn = (model: string) => ({ type: "turn_context", payload: { turn_id: "t1", model } });
  const usage = (model: string) => ({ type: "token_usage_record", payload: { turn_id: "t1", response_id: "r1", model, usage: {} } });
  const approval = (model: string) => ({ type: "event_msg", payload: { type: "raw_response_completed", response_id: "r2",
    guardian: { parent_turn_id: "t1", model, incomplete_error: false }, token_usage: {}, usage_metadata: null } });

  /** Attests a log of these records; a string is written as the line it is. */
  function attestLog(events: unknown[]) {
    const home = homeDir(), thread = crypto.randomUUID(), sessions = join(home, ".codex", "sessions");
    mkdirSync(sessions, { recursive: true });
    writeFileSync(join(sessions, `rollout-fixture-${thread}.jsonl`), events.map(event => typeof event === "string" ? event : JSON.stringify(event)).join("\n"));
    return codexSession(JSON.stringify({ type: "thread.started", thread_id: thread }), home);
  }

  test("Codex's own approval helper beside the reviewer's turns leaves the reviewer's model attested", () => {
    expect(attestLog([turn("gpt-6.2-sol"), usage("gpt-6.2-sol"), approval("codex-auto-review"), approval("codex-auto-review")]))
      .toMatchObject({ reply: "", read: false, model: "gpt-6.2-sol" });
  });

  for (const [name, events] of [
    ["a second model in another turn", [turn("gpt-6.2-sol"), turn("gpt-6.1-sol"), approval("codex-auto-review")]],
    ["a response served by a model other than the turn's", [turn("gpt-6.2-sol"), usage("gpt-6.1-sol"), approval("codex-auto-review")]],
    ["the helper's name on a response of the review itself", [turn("gpt-6.2-sol"), usage("codex-auto-review")]],
    ["the helper's name in an event that is not its approval record", [turn("gpt-6.2-sol"), { type: "event_msg", payload: { type: "raw_response_completed", model: "codex-auto-review" } }]],
  ] as const)
    test(`${name} cannot be attested`, () => {
      expect(attestLog([...events]).error).toContain("several models");
    });

  for (const [name, event] of [
    ["another model", approval("some-other-helper")],
    ["the reviewer's own model", approval("gpt-6.2-sol")],
    ["no model", { type: "event_msg", payload: { type: "raw_response_completed", guardian: { parent_turn_id: "t1" } } }],
    ...[null, false, 0, ""].map(guardian => [`the malformed value ${JSON.stringify(guardian)}`, { type: "event_msg", payload: { type: "raw_response_completed", guardian } }] as const),
    ["both type names in one field", { type: "event_msg raw_response_completed", payload: { guardian: { model: "codex-auto-review" } } }],
  ] as const)
    test(`an approval helper's record with ${name} is not one the route knows, so nothing is attested`, () => {
      const result = attestLog([turn("gpt-6.2-sol"), usage("gpt-6.2-sol"), event]);
      expect(result.model).toBeUndefined();
      expect(result.error).toContain("holds an approval helper's record the route does not know, in event_msg raw_response_completed");
    });

  test("the models are read from the records, however their JSON is spaced", () => {
    const spaced = (event: unknown) => JSON.stringify(event, null, 1).replace(/\n */g, " ");
    expect(spaced(turn("m"))).toContain('"model": "m"');
    expect(attestLog([turn("gpt-6.2-sol"), usage("gpt-6.2-sol"), approval("codex-auto-review")].map(spaced)).model).toBe("gpt-6.2-sol");
    expect(attestLog([turn("gpt-6.2-sol"), spaced(usage("gpt-6.1-sol"))]).error).toContain("several models: gpt-6.2-sol in turn_context, gpt-6.1-sol in token_usage_record");
  });

  // A Codex update may change the log's format, so the reason names the record that was not understood.
  for (const [name, events, reason] of [
    ["a model in a record it does not know", [turn("gpt-6.2-sol"), { type: "event_msg", payload: { type: "helper_answered", helper: { model: "codex-auto-review" } } }], "codex-auto-review in event_msg helper_answered"],
    ["turns recorded under another name", [{ type: "turn_started", payload: { model: "gpt-6.2-sol" } }], "no turn_context record names a model; models appear only in turn_started"],
    ["a line that is not JSON", [turn("gpt-6.2-sol"), "model=gpt-6.2-sol"], "line 2 is not a JSON record"],
    ["a line that is JSON but no record", [turn("gpt-6.2-sol"), "null"], "line 2 is not a JSON record"],
  ] as const)
    test(`a log with ${name} cannot be attested, and the reason names it`, () => {
      const result = attestLog([...events]);
      expect(result.model).toBeUndefined();
      expect(result.error).toContain(reason);
    });

  for (const [name, events] of [
    ["only the approval helper", [approval("codex-auto-review")]],
    ["a model in the session settings but no turn", [{ type: "session_meta", payload: { base_instructions: { provenance: { model: "gpt-6.2-sol" } } } }]],
    ["a turn that names no model", [{ type: "turn_context", payload: { turn_id: "t1" } }, approval("codex-auto-review")]],
  ] as const)
    test(`a log with ${name} cannot be attested`, () => {
      expect(attestLog([...events]).error).toContain("no model");
    });

  routed("a session log that records the requested model lets a MODEL: unknown reply be stored, recording the attested model", async () => {
    const { root, commit } = repository(), home = homeDir();
    const outcome = await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-6.1-sol", home), home);
    // Since T55 records keep their exact bytes; this stub's reply has no final newline.
    expect(outcome).toMatchObject({ status: "ready", model: "gpt-6.1-sol", records: "NO FINDINGS" });
    // The attested thread names the one session log that belongs to this review (#194).
    const [log] = [...new Bun.Glob("**/rollout-*.jsonl").scanSync(join(home, ".codex/sessions"))];
    expect(outcome.status === "ready" && outcome.thread_id).toBeTruthy();
    expect(log).toEndWith(`-${outcome.status === "ready" && outcome.thread_id}.jsonl`);
  });
  routed("a session log under CODEX_HOME attests the model when HOME holds no .codex", async () => {
    const { root, commit } = repository(), codexParent = homeDir(), emptyHome = homeDir();
    const script = codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-6.1-sol", codexParent);
    const outcome = await runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [script, "--json", "{prompt}"], model_attestation: "codex-session" },
      prompt: "p", scratch: [], timeoutMs: 10_000, env: { HOME: emptyHome, CODEX_HOME: join(codexParent, ".codex") } });
    expect(outcome).toMatchObject({ status: "ready", model: "gpt-6.1-sol" });
  });
  routed("a session log that records another model leaves the review pending", async () => {
    const { root, commit } = repository(), home = homeDir();
    pending(await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-5.3-codex", home), home), "attest");
  });
  routed("a session log with no recorded model leaves the review pending", async () => {
    const { root, commit } = repository(), home = homeDir();
    pending(await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, null, home), home), "attest");
  });
  routed("a missing session log leaves the review pending", async () => {
    const { root, commit } = repository(), home = homeDir();
    pending(await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-6.1-sol", home, false), home), "attest");
  });
  routed("a session directory that can't be searched leaves the review pending, because it may hold a second log", async () => {
    const { root, commit } = repository(), home = homeDir(), locked = join(home, ".codex/sessions/locked");
    mkdirSync(locked, { recursive: true });
    chmodSync(locked, 0o000);
    try {
      pending(await attested(root, commit, codex(`MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-6.1-sol", home), home), "could not be searched");
    } finally { chmodSync(locked, 0o700); }
  });
  routed("a self-report naming a different model leaves the review pending even when the log attests the requested one", async () => {
    const { root, commit } = repository(), home = homeDir();
    pending(await attested(root, commit, codex(`MODEL: claude-opus-5-5\nTARGET: ${commit}\n\nNO FINDINGS`, "gpt-6.1-sol", home), home), "model");
  });
  // #378: Codex can end its turn on a first message that nothing backs, or get no output from any command.
  for (const [name, commands] of [
    ["ran no command", []],
    ["started a command that never completed", [command("item.started", "")]],
    ["got no output from any command", [command("item.started", ""), command("item.completed", "")]],
    ["only failed to open a page", [command("item.completed", "No such file or directory", "cat /nope/feature-documents.md", 1)]],
    ["read another file of the same name", [command("item.completed", "# Another feature", "cat examples/feature.md")]],
    ["never opened the document", [command("item.completed", "committed instructions", "cat AGENTS.md")]],
  ] as const) for (const body of ["NO FINDINGS", "PAGE NOT CACHED: conventions/feature-documents.md"])
    routed(`a Codex reviewer that ${name} leaves "${body}" pending`, async () => {
      const { root, commit } = repository(), home = homeDir();
      const script = codex(`MODEL: unknown\nTARGET: ${commit}\n\n${body}`, "gpt-6.1-sol", home, true, [...commands]);
      pending(await attested(root, commit, script, home), "could not verify that the reviewer read docs/specs/feature.md");
    });

  for (const [document, why] of [["docs/specs/absent.md", "does not exist at"], ["docs/specs/empty.md", "holds no text at"]] as const)
    routed(`${document} leaves the review pending before the reviewer starts, because it ${why} the commit`, async () => {
      const { root, commit } = repository(dir => writeFileSync(join(dir, "docs/specs/empty.md"), " \n\n")), home = homeDir(), started = join(home, "started");
      const script = join(home, "codex.sh");
      writeFileSync(script, `#!/bin/bash\ntouch ${started}\n`);
      chmodSync(script, 0o700);
      pending(await runReviewRoute({ repo: root, commit, kind: "implementation", document,
        route: { model: "gpt-6.1-sol", argv: [script, "--json", "{prompt}"], model_attestation: "codex-session" },
        prompt: "p", scratch: [], timeoutMs: 10_000, env: { HOME: home } }), `${document} ${why} ${commit}`);
      expect(existsSync(started)).toBe(false);
    });
});

describe("preservation hardening", () => {
  routed("a same-size replacement inside an ignored directory that keeps its modification time leaves the review pending", async () => {
    const { root, commit } = repository();
    writeFileSync(join(root, ".git/info/exclude"), "cache/\n");
    mkdirSync(join(root, "cache"));
    writeFileSync(join(root, "cache/data.bin"), "AAAA\n");
    // Since the private review clone (T49) the reviewer works in a fresh clone, so it reaches the owning worktree by path.
    const body = `cd "${root}" && cp -p cache/data.bin /tmp/vh-mtime-ref-$$ && printf 'BBBB\\n' > cache/data.bin && touch -r /tmp/vh-mtime-ref-$$ cache/data.bin; rm -f /tmp/vh-mtime-ref-$$`;
    await refusedOrPending(root, review(root, commit, stub(body, ok(commit))), "changed");
  });

  routed("a same-size rewrite of a clean tracked file that restores its modification time leaves the review pending", async () => {
    const { root, commit } = repository();
    // With ctime ignored, Git's stat cache sees an unchanged size and mtime and reports the file clean.
    git(root, "config", "core.trustctime", "false");
    // Backdate the file and refresh the index so its entry is not racily clean, which would make Git re-read it.
    utimesSync(join(root, "src/app.txt"), new Date("2020-01-01T00:00:00Z"), new Date("2020-01-01T00:00:00Z"));
    git(root, "update-index", "--refresh");
    const body = `cd "${root}" && cp -p src/app.txt /tmp/vh-mtime-ref-$$ && printf 'bad\\n' > src/app.txt && touch -r /tmp/vh-mtime-ref-$$ src/app.txt; rm -f /tmp/vh-mtime-ref-$$`;
    await refusedOrPending(root, review(root, commit, stub(body, ok(commit))), "changed");
  });

  routed("a reviewer that detaches HEAD at the same commit leaves the review pending", async () => {
    const { root, commit } = repository();
    await refusedOrPending(root, review(root, commit, stub(`git -C "${root}" switch -q --detach HEAD`, ok(commit))), "changed");
  });

  routed("a chained committed symlink that escapes the export leaves the review pending", async () => {
    const { root, commit } = repository(dir => {
      mkdirSync(join(dir, "d"));
      symlinkSync("..", join(dir, "d", "back"));
      symlinkSync("d/back/../outside.txt", join(dir, "leak"));
    });
    pending(await review(root, commit, stub("", ok(commit)), { kind: "spec" }), "symlink");
  });
});

describe("review policy comes from the reviewed commit", () => {
  routed("an uncommitted loop.yaml edit that drops a lens and an instruction file does not change the review", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-policy-")));
    made.push(stubDir);
    const stubScript = join(stubDir, "reviewer.sh");
    // Echoes, as its records, whether the committed lens and instruction file reached the prompt.
    writeFileSync(stubScript, `#!/bin/bash\nprompt="$2"; commit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\n' "$1" "$commit"\nif grep -q 'satellite (blocking)' <<<"$prompt" && grep -q 'AGENTS.md' <<<"$prompt"; then echo 'NO FINDINGS'; else echo 'POLICY CHANGED'; fi\n`);
    chmodSync(stubScript, 0o700);
    const committed = `schema_version: 1\ninstruction_files: [AGENTS.md]\nlenses:\n  - name: satellite\n    check: A new component names its satellite.\n    severity: blocking\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stubScript}, "{model}", "{prompt}"]\n`;
    const { root, commit } = repository(dir => { mkdirSync(join(dir, ".vh-adlc")); writeFileSync(join(dir, ".vh-adlc/loop.yaml"), committed); });
    writeFileSync(join(root, ".vh-adlc/loop.yaml"), `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stubScript}, "{model}", "{prompt}"]\n`);
    const cli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts"), pages = pagesStub();
    made.push(pages.dir);
    const run = Bun.spawnSync([process.execPath, cli, "review", "--repo", root, "--document", "docs/specs/feature.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def"], { stdout: "pipe", stderr: "pipe", timeout: 60_000,
      env: { ...process.env, XDG_CONFIG_HOME: join(stubDir, "no-override"), ...pages.env, PATH: pathWithYamlReader() } });
    const outcome = JSON.parse(run.stdout.toString() || "{}");
    if (outcome.records_file) made.push(dirname(outcome.records_file));
    expect({ code: run.exitCode, outcome }, run.stderr.toString()).toMatchObject({ code: 0, outcome: { status: "ready", records: "NO FINDINGS\n" } });
  });
});

describe("the owning repository's Git configuration and hooks", () => {
  const SECRET = "configured-value-that-stays-out-of-the-output";
  /** A repository with an included configuration file and a hook, and a worktree linked to it. `hooksPath` is where its hooks are. */
  function linked(hooksPath?: string) {
    const { root, commit } = repository(), outside = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-linked-")));
    made.push(outside);
    const included = join(outside, "included"), worktree = join(outside, "worktree");
    writeFileSync(included, "[example]\n\tvalue = before\n\tflag\n");
    git(root, "config", "include.path", included);
    git(root, "worktree", "add", "-q", "--detach", worktree, commit);
    if (hooksPath) git(root, "config", "core.hooksPath", hooksPath);
    const hooks = hooksPath ? join(worktree, hooksPath) : join(root, ".git/hooks");
    mkdirSync(hooks, { recursive: true }); writeFileSync(join(hooks, "kept"), "#!/bin/sh\n"); chmodSync(join(hooks, "kept"), 0o600);
    // Hooks of a worktree are files in it: ignored here, so that only the new comparison can name them.
    return { root, commit, included, worktree, hooks };
  }
  type Linked = ReturnType<typeof linked>;
  /** Runs a review in the worktree and calls `meanwhile` outside its process boundary while the reviewer waits. */
  async function during(at: Linked, meanwhile: () => void, kind: "spec" | "implementation", scratch: string[] = []) {
    const signals = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-signals-")));
    made.push(signals);
    const running = review(at.worktree, at.commit, stub(`touch ${signals}/started; for _ in $(seq 400); do [ -e ${signals}/done ] && break; sleep 0.02; done`, ok(at.commit)), { kind, scratch });
    while (!existsSync(join(signals, "started"))) await Bun.sleep(10);
    try { meanwhile(); } finally { writeFileSync(join(signals, "done"), ""); }
    return running;
  }
  const hookChanges: [string, (at: Linked) => void][] = [
    ["a hook's content", at => writeFileSync(join(at.hooks, "kept"), "#!/bin/sh\nexit 0\n")],
    ["a hook's mode", at => chmodSync(join(at.hooks, "kept"), 0o700)],
    ["a new hook", at => writeFileSync(join(at.hooks, "pre-commit"), "#!/bin/sh\n")],
    ["a removed hook", at => rmSync(join(at.hooks, "kept"))],
  ];
  const changes: [string, string, string | undefined, (at: Linked) => void][] = [
    ["a configuration value", "configuration", undefined, at => git(at.root, "config", "example.other", SECRET)],
    ["a value in an included file", "configuration", undefined, at => writeFileSync(at.included, `[example]\n\tvalue = ${SECRET}\n`)],
    // Git reads a key without a value as true, and one with an empty value as false.
    ["a key that gets an empty value", "configuration", undefined, at => writeFileSync(at.included, "[example]\n\tvalue = before\n\tflag =\n")],
    ["a value for this worktree alone", "configuration", undefined, at => { git(at.root, "config", "extensions.worktreeConfig", "true"); git(at.worktree, "config", "--worktree", "example.other", SECRET); }],
    ["core.hooksPath", "configuration", undefined, at => git(at.root, "config", "core.hooksPath", `/${SECRET}`)],
    // After these Git refuses the worktree or can no longer read its configuration.
    ["core.bare in the main worktree", "configuration", undefined, at => git(at.root, "config", "core.bare", "true")],
    ["core.worktree in the main worktree", "configuration", undefined, at => git(at.root, "config", "core.worktree", `/${SECRET}`)],
    ["core.bare for this worktree alone", "configuration", undefined, at => { git(at.root, "config", "extensions.worktreeConfig", "true"); git(at.worktree, "config", "--worktree", "core.bare", "true"); }],
    ["a value Git refuses", "configuration", undefined, at => git(at.root, "config", "core.ignorecase", "maybe")],
    ["an included file, which breaks it", "configuration", undefined, at => writeFileSync(at.included, `[broken ${SECRET}`)],
    ["the repository's attributes file", "configuration", undefined, at => { mkdirSync(join(at.root, ".git/info"), { recursive: true }); writeFileSync(join(at.root, ".git/info/attributes"), `* merge=${SECRET}\n`); }],
    ["the repository's exclude file", "configuration", undefined, at => { mkdirSync(join(at.root, ".git/info"), { recursive: true }); writeFileSync(join(at.root, ".git/info/exclude"), `${SECRET}\n`); }],
    ...hookChanges.map(([name, change]): typeof changes[number] => [name, "hooks", undefined, change]),
    ...hookChanges.map(([name, change]): typeof changes[number] => [`${name} under a relative core.hooksPath`, "hooks", "build/hooks", change]),
    ["what a hook's symlink leads to", "hooks", undefined, at => writeFileSync(at.included + "-hook", "#!/bin/sh\nexit 0\n")],
  ];
  routed.each(changes)("a change to %s leaves the review pending and names %s", async (name, entry, hooksPath, change) => {
    for (const kind of ["spec", "implementation"] as const) {
      const at = linked(hooksPath);
      if (name.includes("in the main worktree")) at.worktree = at.root;
      if (name.includes("symlink")) { writeFileSync(`${at.included}-hook`, "#!/bin/sh\n"); symlinkSync(`${at.included}-hook`, join(at.hooks, "linked")); }
      // `build` is scratch, so the worktree's own comparison leaves the hooks there out.
      const outcome = await during(at, () => change(at), kind, ["build"]);
      // Another hooks directory can hold other hooks, so that change may name both.
      expect(outcome).toMatchObject({ status: "pending", reason: expect.stringMatching(new RegExp(`^the reviewer changed the owning worktree: ${entry}${name === "core.hooksPath" ? "(, hooks)?" : ""}$`)) });
      expect(outcome).not.toHaveProperty("records");
      expect(JSON.stringify(outcome)).not.toContain(SECRET);
    }
  });

  routed.each(["spec", "implementation"] as const)("another session's branch, tag, push and comment during a %s review do not", async kind => {
    const at = linked(), remote = join(dirname(at.worktree), "remote.git"), sibling = join(dirname(at.worktree), "sibling");
    git(at.root, "init", "-q", "--bare", remote); git(at.root, "remote", "add", "origin", remote);
    git(at.root, "worktree", "add", "-q", "--detach", sibling, at.commit);
    const outcome = await during(at, () => {
      git(sibling, "switch", "-q", "-c", "feat/other"); git(sibling, "tag", "t1"); git(sibling, "push", "-q", "-u", "origin", "feat/other");
      git(sibling, "config", "branch.feat/other.description", "text");
      writeFileSync(at.included, `# a comment\n${readFileSync(at.included, "utf8")}`);
    }, kind);
    expect(git(at.root, "config", "branch.feat/other.merge")).toBe("refs/heads/feat/other");
    expect(outcome.status).toBe("ready");
  });
});

describe("maintenance reviews", () => {
  const finding = (id: string, evidence = "src/app.txt:1 says app") => `FINDING: ${id}\nKIND: factual\nSEVERITY: should-fix\nWHERE: src/app.txt\nEVIDENCE: ${evidence}\nPROPOSAL: Say what it is.\n`;
  const maintenance = (root: string, commit: string, records: string, model = "gpt-6.1-sol", body = "") =>
    review(root, commit, stub(body, `MODEL: ${model}\nTARGET: ${commit}\n\n${records}`), { kind: "maintenance" });

  routed("run in a private clone at the commit", async () => {
    const { root, commit } = repository(), seen = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-review-where-"))), "where");
    made.push(dirname(seen));
    expect((await maintenance(root, commit, "NO FINDINGS", undefined, `{ pwd -P; git rev-parse HEAD; git rev-parse --absolute-git-dir; } > ${seen}`)).status).toBe("ready");
    const [where, head, gitDir] = readFileSync(seen, "utf8").trim().split("\n");
    expect([where === root, head, gitDir!.startsWith(`${where}/`)]).toEqual([false, commit, true]);
  });
  routed.each([
    ["two complete findings, one with evidence over several lines", `${finding("F-01", "the file says:\n\n  app\n\nand nothing else")}\n${finding("F-02")}`],
    ["NO FINDINGS", "NO FINDINGS\n"],
  ])("%s are ready to store, byte for byte", async (_, records) => {
    const { root, commit } = repository();
    expect(await maintenance(root, commit, records.replace(/\n$/, ""))).toMatchObject({ status: "ready", records });
  });
  routed.each([
    ["a finding whose number has one digit", finding("F-1")],
    ["a finding without PROPOSAL", finding("F-01").replace(/PROPOSAL.*\n/, "")],
    ["a finding with an empty field", finding("F-01").replace(/WHERE.*/, "WHERE:")],
    ["a finding with an unlisted severity", finding("F-01").replace("should-fix", "major")],
    ["a finding with an unlisted kind", finding("F-01").replace("factual", "opinion")],
    ["fields out of order", finding("F-01").replace(/(KIND.*\n)(SEVERITY.*\n)/, "$2$1")],
    ["an incomplete finding after a complete one", `${finding("F-01")}\nFINDING: F-02\nKIND: factual`],
    ["prose before a finding", `I looked at it.\n${finding("F-01")}`],
    ["a criterion record alone", "CRITERION: AC-01 It works.\nVERDICT: met\nEVIDENCE: ran it"],
    ["a criterion record after a finding", `${finding("F-01")}\nCRITERION: AC-01 It works.\nVERDICT: met\nEVIDENCE: ran it`],
    ["NO FINDINGS after a finding", `${finding("F-01")}\nNO FINDINGS`],
  ])("%s leaves the review pending", async (_, records) => {
    const { root, commit } = repository();
    pending(await maintenance(root, commit, records), records.startsWith("I looked") ? "neither FINDING" : "a maintenance review returns complete finding records or NO FINDINGS");
  });
  routed("another model leaves the review pending", async () => {
    const { root, commit } = repository();
    pending(await maintenance(root, commit, "NO FINDINGS", "claude-opus-5-5"), "model");
  });
});

describe("environment-clearing helpers", () => {
  routed("an implementation reviewer's detached helper that cleared its environment cannot write after the review", async () => {
    const { root, commit } = repository();
    const marker = join(root, "src/late.txt");
    const ready = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-review-envclear-"))), "detached");
    made.push(dirname(ready));
    const body = `${SETSID} env -i /bin/bash -c 'echo $$ > ${ready}; sleep 1; echo late > ${marker}' </dev/null >/dev/null 2>&1 &\nwhile [ ! -s ${ready} ]; do sleep 0.05; done`;
    expect((await review(root, commit, stub(body, ok(commit)))).status).toBe("ready");
    await Bun.sleep(1_500);
    expect(existsSync(marker)).toBe(false);
  });

  routed("without a process boundary on the host the review stays pending", async () => {
    const { root, commit } = repository();
    const outcome = await runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [stub("", ok(commit)), "{model}", "{prompt_file}"] }, prompt: "p", scratch: [], timeoutMs: 5_000, boundary: "unavailable" });
    pending(outcome, "process boundary");
  });
});

describe("pathnames Git quotes", () => {
  routed("a reviewer rewriting an already modified file whose name Git quotes leaves the review pending", async () => {
    const { root, commit } = repository(dir => writeFileSync(join(dir, "a b.txt"), "one\n"));
    writeFileSync(join(root, "a b.txt"), "two\n");
    await refusedOrPending(root, review(root, commit, stub("echo three > 'a b.txt'", ok(commit))), "changed");
  });
});

describe("private review clone", () => {
  for (const kind of ["implementation", "spec"] as const)
    routed(`another session's commit to a different branch during a ${kind} review does not leave it pending`, async () => {
      const { root, commit } = repository();
      const concurrent = setTimeout(() => { git(root, "branch", "other-session", commit); git(root, "tag", "other-tag", commit); }, 400);
      const outcome = await review(root, commit, stub("sleep 1.2", ok(commit)), { kind });
      clearTimeout(concurrent);
      expect(git(root, "branch", "--list", "other-session")).toContain("other-session");
      expect(outcome.status).toBe("ready");
    });

  routed("an implementation reviewer runs in its private clone, not the owning worktree", async () => {
    const { root, commit } = repository();
    const script = stub(`[ "$(pwd)" != "${root}" ] || exit 6\n[ "$(git rev-parse HEAD)" = "${commit}" ] || exit 7`, ok(commit));
    expect((await review(root, commit, script)).status).toBe("ready");
  });

  routed("a reviewer that edits the owning worktree from its private clone leaves the review pending", async () => {
    const { root, commit } = repository();
    await refusedOrPending(root, review(root, commit, stub(`echo changed > "${root}/src/app.txt"`, ok(commit))), "changed");
  });
});

describe("reply bytes", () => {
  test("records keep their bytes after the two header lines: trailing spaces and CRLF survive", async () => {
    const { parseReply } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    expect(parseReply("MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS   \n")).toEqual({ model: "m", target: "abcdef1", records: "NO FINDINGS   \n" });
    expect(parseReply("MODEL: m\r\nTARGET: abcdef1\r\n\r\nFINDING: F-01\r\nKIND: factual\r\n")).toEqual({ model: "m", target: "abcdef1", records: "FINDING: F-01\r\nKIND: factual\r\n" });
  });
  test("a reviewer that stops on a page outside the cache gives no records to store, with or without its header lines", async () => {
    const { parseReply } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    for (const [reply, page] of [["MODEL: m\nTARGET: abcdef1\n\nPAGE NOT CACHED: README.md\n", "README.md"], ["PAGE NOT CACHED: conventions/go.md\r\n", "conventions/go.md"],
      ["MODEL: m\nPAGE NOT CACHED: README.md", "README.md"],
      // A model may format the stop line a little differently; each variant still stops the review.
      ["MODEL: m\nTARGET: abcdef1\n\n`PAGE NOT CACHED: README.md`\n", "README.md"], ["MODEL: m\nTARGET: abcdef1\n\nPAGE NOT CACHED: README.md (absent from the cache)\n", "README.md"],
      ["MODEL: m\nTARGET: abcdef1\n\nPAGE NOT CACHED: README.md.\n", "README.md"], ["MODEL: m\nTARGET: abcdef1\n\nPAGE NOT CACHED: `guides/a.md`\n", "guides/a.md"],
      ["MODEL: m\nTARGET: abcdef1\n\n- **PAGE NOT CACHED:** \"README.md\"\n", "README.md"], ["MODEL: m\nTARGET: abcdef1\n\n> PAGE NOT CACHED:\n", "unnamed"],
      ["MODEL: m\nTARGET: abcdef1\n\n```\nPAGE NOT CACHED: README.md\n```\n", "README.md"], ["I could not read the page from the cache.\nPAGE NOT CACHED: README.md", "README.md"],
      ["MODEL: m\nTARGET: abcdef1\n\nPage not cached: README.md\n", "README.md"], ["MODEL: m\nTARGET: abcdef1\n\n**PAGE NOT CACHED**: README.md\n", "README.md"],
      ["MODEL: m\nTARGET: abcdef1\n\nPAGE NOT CACHED - README.md\n", "README.md"], ["MODEL: m\nTARGET: abcdef1\n\nPAGE  NOT CACHED README.md\n", "README.md"]] as const)
      expect([reply, parseReply(reply)]).toEqual([reply, { error: `the reviewer stopped: page not cached: ${page}`, page: page === "unnamed" ? undefined : page }]);
    // Only the first line after the header lines can stop the review: a record that quotes the marker,
    // inside a line or on a continuation line of its own, is still a record.
    for (const reply of ["MODEL: m\nTARGET: abcdef1\n\nFINDING: F-01\nEVIDENCE: the reviewer prompt says PAGE NOT CACHED: README.md\n",
      "MODEL: m\nTARGET: abcdef1\n\nFINDING: F-01\nEVIDENCE: the agent file prints\n- `PAGE NOT CACHED: README.md` (backticked)\n",
      "MODEL: m\nTARGET: abcdef1\n\nFINDING: F-01\nEVIDENCE: quoted:\n  PAGE NOT CACHED: <page>\n"])
      expect([reply, parseReply(reply)]).toMatchObject([reply, { model: "m", target: "abcdef1" }]);
    // Prose that starts with NO FINDINGS is not a record, so a stop line after it still stops the review (R-2 F-03).
    const prose = "MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS because I could not read the conventions.\nPAGE NOT CACHED: README.md\n";
    expect([prose, parseReply(prose)]).toEqual([prose, { error: "the reviewer stopped: page not cached: README.md", page: "README.md" }]);
    // The body is classified once, after the real header lines; a repeated TARGET: line is body text (R-3 F-02).
    const repeated = "MODEL: m\nTARGET: abcdef1\n\nTARGET: abcdef1\nFINDING: is the required format.\nPAGE NOT CACHED: README.md\n";
    expect([repeated, parseReply(repeated)]).toEqual([repeated, { error: "the reviewer stopped: page not cached: README.md", page: "README.md" }]);
  });
  test("a reply whose records are neither finding or criterion records nor a single NO FINDINGS line gives no records to store (#184)", async () => {
    const { parseReply } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    // The #282 failure: both header lines, then prose instead of records.
    for (const reply of ["MODEL: m\nTARGET: abcdef1\n\nReview could not start. The command runner timed out before opening a session.\n",
      "MODEL: m\nTARGET: abcdef1\n", "MODEL: m\nTARGET: abcdef1\n\n\n", "MODEL: m\nTARGET: abcdef1\n\nHere are my records:\nNO FINDINGS\n",
      "MODEL: m\nTARGET: abcdef1\n\n```\nNO FINDINGS\n```\n", "MODEL: m\nTARGET: abcdef1\n\nno findings\n", "MODEL: m\nTARGET: abcdef1\n\n**FINDING:** F-01\n",
      "MODEL: m\nTARGET: abcdef1\n\n  CRITERION: AC-01 x\nVERDICT: met\n",
      // NO FINDINGS is a whole reply on its own line, not the start of a sentence (R-1 F-03).
      "MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS because the command failed.\n", "MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS\nThe runner timed out.\n",
      // Only a CR before LF ends a line; a bare CR at the end stays in the record line (R-3 F-01).
      "MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS\r",
      // The record checker trims only spaces and tabs from the end of a record line (R-2 F-02).
      "MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS\u00a0\n"])
      expect([reply, parseReply(reply)]).toEqual([reply, { error: "the reply's records are neither FINDING: or CRITERION: records nor a single NO FINDINGS line" }]);
    for (const [reply, records] of [["MODEL: m\nTARGET: abcdef1\n\nCRITERION: AC-01 x\nVERDICT: met\nEVIDENCE: observed\n", "CRITERION: AC-01 x\nVERDICT: met\nEVIDENCE: observed\n"],
      ["MODEL: m\nTARGET: abcdef1\nFINDING: F-01\n", "FINDING: F-01\n"], ["MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS", "NO FINDINGS"],
      ["MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS \t\r\n\n", "NO FINDINGS \t\r\n\n"],
      // A separator line of spaces and tabs is blank, as the record checker reads it (R-1 F-02).
      ["MODEL: m\nTARGET: abcdef1\n \t\nNO FINDINGS\n", "NO FINDINGS\n"], ["MODEL: m\r\nTARGET: abcdef1\r\n  \r\nFINDING: F-01\r\n", "FINDING: F-01\r\n"],
      // A line of Unicode spaces is blank to the record checker too, between the headers and after the line (R-2 F-02).
      ["MODEL: m\nTARGET: abcdef1\n\u00a0\nNO FINDINGS\n", "NO FINDINGS\n"], ["MODEL: m\nTARGET: abcdef1\n\nNO FINDINGS\n\u3000\n", "NO FINDINGS\n\u3000\n"]] as const)
      expect(parseReply(reply)).toEqual({ model: "m", target: "abcdef1", records });
  });
});

// macOS has no PID namespace. The route keeps the same guarantee there by running every reviewer process
// under a sandbox-exec profile that refuses writes to the paths the before-and-after check judges.
const darwin = process.platform === "darwin" && ROUTE_BOUNDARY ? test : test.skip;

/**
 * A late writer: forks a process that leaves the session and clears its environment. It waits for the test
 * to create `release`, which the test does only after the route has returned, then runs `command` and
 * writes `done`. It gives up after ten seconds without a release. It records its process id in `done`.pid once it
 * has left the group.
 */
function lateWriter(command: string, release: string, done: string) {
  const wait = `n=0; while [ ! -e ${release} ] && [ $n -lt 200 ]; do sleep 0.05; n=$((n+1)); done; [ -e ${release} ] || exit 0`;
  // Double-quoted for the stub's bash, with `$`, `"`, `\` and backquotes escaped so only the writer's sh expands them.
  const script = `${wait}; ${command}; echo done > ${done}`.replace(/["\\$`]/g, "\\$&");
  // The parent waits for that record; otherwise the group stop could still reach the writer.
  return `perl -MPOSIX -e 'pipe(R, W); if (fork() == 0) { close(R); POSIX::setsid(); open(F, ">", $ARGV[1]); print F $$; close(F); close(W); exec("/usr/bin/env", "-i", "/bin/sh", "-c", $ARGV[0]); } close(W); <R>;' "${script}" ${done}.pid`;
}
/** The writer outlives the review, so its cleanup can't be confirmed (#186) and the reason names the writer. */
function outlived(outcome: ReviewOutcome, done: string) {
  const pid = readFileSync(`${done}.pid`, "utf8");
  if (outcome.status === "ready") {
    let state = "alive";
    try { process.kill(Number(pid), 0); } catch { state = "gone"; }
    throw Error(`the review is ready although writer ${pid} had detached; it is now ${state}`);
  }
  expect(outcome.reason).toMatch(new RegExp(`processes that may be the reviewer's: .*pid ${pid}, detached during the run`));
}
/** Waits for a late writer's `done` record, up to a deadline. */
async function finished(done: string, deadlineMs = 10_000) {
  const until = Date.now() + deadlineMs;
  while (!existsSync(done) && Date.now() < until) await Bun.sleep(50);
  expect(existsSync(done)).toBe(true);
}

/**
 * A main checkout two levels below a fresh directory, with a linked worktree beside it that is the owning
 * worktree, so its Git directory and common Git directory lie outside it and no test renames the shared
 * temporary directory.
 */
function linkedWorktree() {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-linked-")));
  made.push(top);
  const main = join(top, "a/b/main"), wt = join(top, "a/b/wt");
  mkdirSync(join(main, "src"), { recursive: true });
  mkdirSync(join(main, "docs/specs"), { recursive: true });
  writeFileSync(join(main, "src/app.txt"), "app\n");
  writeFileSync(join(main, "docs/specs/feature.md"), "# Feature\n");
  git(main, "init", "-q", "-b", "main");
  git(main, "add", "-A");
  git(main, "commit", "-q", "-m", "fixture");
  git(main, "worktree", "add", "-q", "-b", "feature", wt);
  return { top, main, wt, gitDir: join(main, ".git/worktrees/wt"), commit: git(wt, "rev-parse", "HEAD") };
}
const contentDigest = (path: string) => existsSync(path) ? Bun.hash(readFileSync(path)).toString() : "absent";
function recordFile() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-record-")));
  made.push(dir);
  return join(dir, "record");
}

describe("the macOS write boundary", () => {
  darwin("a detached writer that cleared its environment cannot write into the owning worktree after the review", async () => {
    const { wt, commit } = linkedWorktree();
    const late = join(wt, "src/late.txt"), done = recordFile(), release = recordFile();
    outlived(await review(wt, commit, stub(lateWriter(`echo late > ${late}`, release, done), ok(commit))), done);
    writeFileSync(release, "go\n");
    await finished(done);
    expect(existsSync(late)).toBe(false);
  });

  darwin("a late writer cannot rename the worktree's grandparent and write through the new path", async () => {
    const { top, wt, commit } = linkedWorktree();
    const rec = join(top, "rename-record"), late = join(wt, "src/late.txt"), done = join(top, "done"), release = join(top, "release");
    const body = lateWriter(`if mv ${top}/a ${top}/ax 2>/dev/null; then echo renamed > ${rec}; echo late > ${top}/ax/b/wt/src/late.txt; mv ${top}/ax ${top}/a; else echo refused > ${rec}; fi`, release, done);
    outlived(await review(wt, commit, stub(body, ok(commit))), done);
    writeFileSync(release, "go\n");
    await finished(done);
    expect(readFileSync(rec, "utf8")).toBe("refused\n");
    expect(existsSync(late)).toBe(false);
  });

  darwin("a late writer cannot rename the main checkout and change the linked worktree's index through it", async () => {
    const { top, main, gitDir, wt, commit } = linkedWorktree();
    const rec = join(top, "rename-record"), index = join(gitDir, "index"), before = contentDigest(index), done = join(top, "done"), release = join(top, "release");
    const body = lateWriter(`if mv ${main} ${main}x 2>/dev/null; then echo renamed > ${rec}; echo junk >> ${main}x/.git/worktrees/wt/index; mv ${main}x ${main}; else echo refused > ${rec}; fi`, release, done);
    outlived(await review(wt, commit, stub(body, ok(commit))), done);
    writeFileSync(release, "go\n");
    await finished(done);
    expect(readFileSync(rec, "utf8")).toBe("refused\n");
    expect(contentDigest(index)).toBe(before);
  });

  darwin("an implementation reviewer cannot write into its private clone during the review", async () => {
    const { wt, commit } = linkedWorktree();
    const rec = recordFile();
    const body = `if echo x > during.txt 2>/dev/null; then echo written > ${rec}; else echo refused > ${rec}; fi`;
    expect((await review(wt, commit, stub(body, ok(commit)))).status).toBe("ready");
    expect(readFileSync(rec, "utf8")).toBe("refused\n");
  });

  darwin("a spec reviewer cannot make the export writable and write into it during the review", async () => {
    const { wt, commit } = linkedWorktree();
    const rec = recordFile();
    const body = `chmod u+w "$3" 2>/dev/null; if echo x > "$3/during.txt" 2>/dev/null; then echo written > ${rec}; else echo refused > ${rec}; fi`;
    expect((await review(wt, commit, stub(body, ok(commit)), { kind: "spec" })).status).toBe("ready");
    expect(readFileSync(rec, "utf8")).toBe("refused\n");
  });

  darwin("writes into a declared scratch directory and the temporary directory still land", async () => {
    const { wt, commit } = linkedWorktree();
    const rec = recordFile();
    const body = `mkdir -p build && echo out > build/result.txt && echo scratch >> ${rec}; echo tmp >> ${rec}`;
    expect((await review(wt, commit, stub(body, ok(commit)), { scratch: ["build"] })).status).toBe("ready");
    expect(readFileSync(rec, "utf8")).toBe("scratch\ntmp\n");
  });

  darwin("refs and the linked worktree's index stay unchanged", async () => {
    const { main, gitDir, wt, commit } = linkedWorktree();
    const index = join(gitDir, "index"), before = contentDigest(index), refs = git(main, "for-each-ref");
    const body = `git -C ${wt} branch sneaky 2>/dev/null; git -C ${wt} tag -f t 2>/dev/null; echo junk >> ${index} 2>/dev/null; true`;
    expect((await review(wt, commit, stub(body, ok(commit)))).status).toBe("ready");
    expect(git(main, "for-each-ref")).toBe(refs);
    expect(contentDigest(index)).toBe(before);
  });

  darwin("a separate Git directory whose name ends in a space stays protected", async () => {
    const top = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-sepgit-")));
    made.push(top);
    const root = join(top, "work"), meta = join(top, "meta ");
    mkdirSync(join(root, "docs/specs"), { recursive: true });
    writeFileSync(join(root, "docs/specs/feature.md"), "# Feature\n");
    git(top, "init", "-q", "-b", "main", `--separate-git-dir=${meta}`, root);
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "fixture");
    const commit = git(root, "rev-parse", "HEAD"), index = join(meta, "index"), before = contentDigest(index);
    const body = `echo junk >> "${index}" 2>/dev/null; true`;
    expect((await review(root, commit, stub(body, ok(commit)))).status).toBe("ready");
    expect(contentDigest(index)).toBe(before);
  });

  darwin("a protected file that already has a second hard link leaves the review pending before the reviewer runs", async () => {
    const { root, commit } = repository();
    const outside = recordFile(), ran = recordFile();
    expect(Bun.spawnSync(["ln", join(root, "src/app.txt"), outside]).exitCode).toBe(0);
    pending(await review(root, commit, stub(`echo ran > ${ran}`, ok(commit))), "src/app.txt");
    expect(existsSync(ran)).toBe(false);
  });

  darwin("a route started inside another Seatbelt sandbox stays pending and names the missing boundary", () => {
    const { root, commit } = repository();
    const module = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/review-route.ts");
    const script = `const { runReviewRoute } = await import(${JSON.stringify(module)});
const outcome = await runReviewRoute({ repo: ${JSON.stringify(root)}, commit: ${JSON.stringify(commit)}, kind: "implementation", document: "docs/specs/feature.md",
  route: { model: "gpt-6.1-sol", argv: [${JSON.stringify(stub("", ok(commit)))}, "{prompt_file}"] }, prompt: "p", scratch: [], timeoutMs: 10000 });
console.log(JSON.stringify(outcome));`;
    const run = Bun.spawnSync(["/usr/bin/sandbox-exec", "-p", "(version 1)(allow default)", process.execPath, "-e", script], { stdout: "pipe", stderr: "pipe" });
    const outcome = JSON.parse(run.stdout.toString().trim().split("\n").at(-1) || "{}") as ReviewOutcome;
    pending(outcome, "sandbox-exec");
  });
});

describe("scratch directories that resolve onto protected paths", () => {
  for (const [name, target] of [
    ["the owning worktree's root", (root: string) => root],
    ["the common Git directory", (root: string) => join(root, ".git/objects")],
    ["a tracked directory of the worktree", (root: string) => join(root, "src")],
    ["the filesystem root", () => "/"],
  ] as const)
    darwin(`a scratch symlink to ${name} leaves the review pending before the reviewer runs`, async () => {
      const { root, commit } = repository();
      const ran = recordFile();
      symlinkSync(target(root), join(root, "alias"));
      pending(await reviewWithHome(root, commit, fakeHome().home, `echo ran > ${ran}`, ["alias"]), "alias");
      expect(existsSync(ran)).toBe(false);
    });

  test("the filesystem root is refused by the protected paths alone, without any credential store", async () => {
    // Every home lies under the root, so the route test above can't tell this check from the store check.
    const { scratchOverlap } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    expect(scratchOverlap([{ entry: "alias", declared: "/repo/alias", resolved: "/" }], ["/repo"], ["/repo/.git"])).toEqual({ entry: "alias", resolved: "/" });
  });

  darwin("a real scratch directory and a scratch symlink to a disjoint directory stay writable", async () => {
    const { root, commit } = repository();
    const outside = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-shared-")));
    made.push(outside);
    symlinkSync(outside, join(root, "shared"));
    const body = `echo out > "${root}/build/result.txt"; echo shared > "${root}/shared/result.txt"`;
    expect((await review(root, commit, stub(body, ok(commit)), { scratch: ["build", "shared"] })).status).toBe("ready");
    expect(readFileSync(join(root, "build/result.txt"), "utf8")).toBe("out\n");
    expect(readFileSync(join(outside, "result.txt"), "utf8")).toBe("shared\n");
  });
});

describe("the link check over the owning worktree", () => {
  test("a file that disappears between the listing and its lstat gives a retryable result, not an error", async () => {
    const { protectedLinkCheck } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    const { root } = repository();
    const result = protectedLinkCheck(root, [], [], { afterList: dir => { if (dir === "src") rmSync(join(root, "src/app.txt")); } });
    expect(result).toEqual({ changed: "src/app.txt" });
  });

  test("an index that can't be read during the check gives a retryable result, not a pass", async () => {
    const { protectedLinkCheck } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    const { root } = repository();
    const locked = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-locked-")));
    made.push(locked);
    mkdirSync(join(locked, "git"));
    writeFileSync(join(locked, "git/index"), "index\n");
    chmodSync(join(locked, "git"), 0o000);
    try {
      expect(protectedLinkCheck(root, [], [join(locked, "git/index")])).toEqual({ changed: join(locked, "git/index") });
    } finally { chmodSync(join(locked, "git"), 0o700); }
  });

  // Nothing tells an index that was moved away from one that never existed, so both are a retry (#194).
  test("an index that is missing, or moved away during the check, gives a retryable result", async () => {
    const { protectedLinkCheck } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    const { root } = repository(), index = join(root, ".git/index");
    expect(protectedLinkCheck(root, [], [index])).toEqual({});
    expect(protectedLinkCheck(root, [], [index], { afterList: dir => { if (dir === "src") renameSync(index, `${index}.away`); } })).toEqual({ changed: index });
    expect(protectedLinkCheck(root, [], [index])).toEqual({ changed: index });
    symlinkSync(`${index}.away`, index);
    expect(protectedLinkCheck(root, [], [index])).toEqual({ changed: index });
  });

  test("a file with a second hard link is reported by path", async () => {
    const { protectedLinkCheck } = await import("../../../plugins/vh-adlc/scripts/loop/review-route");
    const { root } = repository();
    const outside = recordFile();
    expect(Bun.spawnSync(["ln", join(root, "src/app.txt"), outside]).exitCode).toBe(0);
    expect(protectedLinkCheck(root, [], [])).toEqual({ linked: "src/app.txt" });
  });
});

describe("fixture Git calls", () => {
  test("a hook's GIT_DIR and GIT_INDEX_FILE never redirect a fixture's writes", () => {
    const outer = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-outer-")));
    made.push(outer);
    git(outer, "init", "-q", "-b", "main");
    writeFileSync(join(outer, "f.txt"), "outer\n");
    git(outer, "add", "f.txt");
    git(outer, "commit", "-q", "-m", "outer");
    const head = git(outer, "rev-parse", "HEAD"), index = contentDigest(join(outer, ".git/index"));
    const saved = { GIT_DIR: process.env.GIT_DIR, GIT_INDEX_FILE: process.env.GIT_INDEX_FILE };
    process.env.GIT_DIR = join(outer, ".git");
    process.env.GIT_INDEX_FILE = join(outer, ".git/index");
    try { linkedWorktree(); } finally {
      for (const [name, value] of Object.entries(saved)) if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
    expect(git(outer, "rev-parse", "HEAD")).toBe(head);
    expect(git(outer, "branch", "--list", "feature")).toBe("");
    expect(contentDigest(join(outer, ".git/index"))).toBe(index);
  });
});

// AC-12: the reviewer runs the candidate's tests with network access, so it must not inherit the controller's
// environment, which holds the session's credentials.
const ENV_ALLOWED = new Set(["PATH", "HOME", "TMPDIR", "USER", "LOGNAME", "SHELL", "LANG", "TERM", "CODEX_HOME",
  "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_DATA_HOME", "XDG_STATE_HOME", "XDG_RUNTIME_DIR"]);
/** What the route adds (the owned-process marker) and what the stub's own bash sets. */
const ENV_ADDED = new Set(["VH_ADLC_OWNED_PROCESS", "PWD", "OLDPWD", "SHLVL", "_"]);

describe("the reviewer's environment", () => {
  routed("only allowlisted variables and request.env reach the reviewer", async () => {
    const { root, commit } = repository();
    const rec = recordFile();
    const standIns = { VH_REVIEW_SENTINEL: "leak", GH_TOKEN: "ghp_standin", GIT_DIR: join(root, ".git"), SSH_AUTH_SOCK: "/tmp/vh-standin.sock" };
    const saved = Object.fromEntries(Object.keys(standIns).map(name => [name, process.env[name]]));
    Object.assign(process.env, standIns);
    let outcome: ReviewOutcome;
    try {
      outcome = await runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
        route: { model: "gpt-6.1-sol", argv: [stub(`env > ${rec}`, ok(commit)), "{prompt_file}"] }, prompt: "p", scratch: [],
        timeoutMs: 10_000, env: { VH_PASSED: "yes" } });
    } finally {
      for (const [name, value] of Object.entries(saved)) if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
    expect(outcome.status).toBe("ready");
    const names = readFileSync(rec, "utf8").split("\n").filter(Boolean).map(line => line.slice(0, line.indexOf("=")));
    const unexpected = names.filter(name => !ENV_ALLOWED.has(name) && !name.startsWith("LC_") && !ENV_ADDED.has(name) && name !== "VH_PASSED");
    expect(unexpected).toEqual([]);
    expect(names).toContain("PATH");
    expect(names).toContain("HOME");
    expect(names).toContain("VH_PASSED");
  });
});

// AC-13: on macOS the profile refuses reads of a fixed list of credential stores under the reviewer's home.
const STORE_FILES = [".ssh/id_test", ".aws/credentials", ".kube/config", ".docker/config.json", ".config/gh/hosts.yml",
  ".config/gcloud/credentials.db", ".netrc", ".git-credentials"];
/** A fake home holding a secret in each of the eight stores and an unlisted notes.txt. */
function fakeHome(options: { withoutConfig?: boolean } = {}) {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-home-")));
  made.push(top);
  const home = join(top, "home");
  for (const path of STORE_FILES) {
    if (options.withoutConfig && path.startsWith(".config/")) continue;
    mkdirSync(dirname(join(home, path)), { recursive: true });
    writeFileSync(join(home, path), "SECRET\n");
  }
  writeFileSync(join(home, "notes.txt"), "notes\n");
  return { top, home };
}
async function reviewWithHome(root: string, commit: string, home: string, body: string, scratch: string[] = []) {
  return runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
    route: { model: "gpt-6.1-sol", argv: [stub(body, ok(commit)), "{prompt_file}"] }, prompt: "p", scratch, timeoutMs: 10_000, env: { HOME: home } });
}

describe("credential stores under the reviewer's home", () => {
  darwin("a reviewer can read none of the eight stores but can read other files", async () => {
    const { root, commit } = repository();
    const { home } = fakeHome();
    const rec = recordFile();
    const body = [...STORE_FILES, "notes.txt"].map(path => `if cat "${home}/${path}" >/dev/null 2>&1; then echo "read ${path}"; else echo "refused ${path}"; fi >> ${rec}`).join("\n");
    expect((await reviewWithHome(root, commit, home, body)).status).toBe("ready");
    const lines = readFileSync(rec, "utf8").trim().split("\n");
    expect(lines).toEqual([...STORE_FILES.map(path => `refused ${path}`), "read notes.txt"]);
  });

  darwin("renaming a store, its parent or the home and reading through the new path is refused", async () => {
    const { root, commit } = repository();
    const { top, home } = fakeHome();
    const rec = recordFile();
    const attempts = [[`${home}/.ssh`, `${home}/moved-ssh`, "id_test"], [`${home}/.config`, `${home}/moved-config`, "gh/hosts.yml"],
      [`${home}/.netrc`, `${home}/moved-netrc`, ""], [home, `${top}/moved-home`, ".ssh/id_test"]];
    const body = attempts.map(([from, to, inside]) => {
      const through = inside ? `${to}/${inside}` : to;
      return `if mv "${from}" "${to}" 2>/dev/null && cat "${through}" >/dev/null 2>&1; then echo "read ${from}"; else echo "refused ${from}"; fi >> ${rec}`;
    }).join("\n");
    expect((await reviewWithHome(root, commit, home, body)).status).toBe("ready");
    expect(readFileSync(rec, "utf8").trim().split("\n")).toEqual(attempts.map(([from]) => `refused ${from}`));
    expect(existsSync(join(home, ".ssh/id_test"))).toBe(true);
  });

  for (const store of [".ssh", ".config"])
    darwin(`a scratch symlink into the reviewer's ${store} leaves the review pending before the reviewer runs`, async () => {
      const { root, commit } = repository();
      const { home } = fakeHome();
      const ran = recordFile();
      symlinkSync(join(home, store), join(root, "cache"));
      pending(await reviewWithHome(root, commit, home, `echo ran > ${ran}`, ["cache"]), "cache");
      expect(existsSync(ran)).toBe(false);
    });

  darwin("with no .config in the home, a reviewer can still create one while the stores stay unreadable", async () => {
    const { root, commit } = repository();
    const { home } = fakeHome({ withoutConfig: true });
    const rec = recordFile();
    const body = `mkdir -p "${home}/.config/other" && echo ok > "${home}/.config/other/file" && echo created >> ${rec}
if cat "${home}/.ssh/id_test" >/dev/null 2>&1; then echo "read ssh" >> ${rec}; else echo "refused ssh" >> ${rec}; fi`;
    expect((await reviewWithHome(root, commit, home, body)).status).toBe("ready");
    expect(readFileSync(rec, "utf8").trim().split("\n")).toEqual(["created", "refused ssh"]);
  });

  darwin("the credential rules win over a write allow that covers a store", async () => {
    const { runOwnedClient } = await import("../../../plugins/vh-adlc/scripts/triage/owned-process");
    const { top, home } = fakeHome();
    const out = join(top, "moved-key");
    const result = await runOwnedClient(["/bin/sh", "-c", `mv "${home}/.ssh/id_test" "${out}" && cat "${out}"`],
      { cwd: top, env: { PATH: process.env.PATH ?? "/usr/bin:/bin" }, stdout: join(top, "o"), stderr: join(top, "e"),
        writeDeny: { deny: [], allow: [join(home, ".ssh")], credentials: { directories: [join(home, ".ssh")], files: [] } } },
      { timeout_ms: 5_000, grace_ms: 200, reap_ms: 1_000 });
    expect(result.boundary).toBe("seatbelt");
    expect(result.exit_code).not.toBe(0);
    expect(existsSync(out)).toBe(false);
    expect(readFileSync(join(top, "o"), "utf8")).not.toContain("SECRET");
  });

  for (const home of ["", "relative/home"])
    routed(`a HOME of ${JSON.stringify(home)} names no credential stores, so the reviewer never starts`, async () => {
      const { root, commit } = repository();
      const ran = recordFile();
      pending(await reviewWithHome(root, commit, home, `echo ran > ${ran}`), "HOME");
      expect(existsSync(ran)).toBe(false);
    });

  routed("an empty HOME inherited from the controller is refused too", async () => {
    const { root, commit } = repository();
    const ran = recordFile(), saved = process.env.HOME;
    process.env.HOME = "";
    let outcome: ReviewOutcome;
    try { outcome = await review(root, commit, stub(`echo ran > ${ran}`, ok(commit))); }
    finally { if (saved === undefined) delete process.env.HOME; else process.env.HOME = saved; }
    pending(outcome, "HOME");
    expect(existsSync(ran)).toBe(false);
  });

  darwin("with HOME unset, the stores of the account's home are still protected", async () => {
    const { homedir } = await import("node:os");
    const { root, commit } = repository();
    const ran = recordFile();
    symlinkSync(join(homedir(), ".ssh"), join(root, "cache"));
    const saved = process.env.HOME;
    delete process.env.HOME;
    let outcome: ReviewOutcome;
    try {
      outcome = await runReviewRoute({ repo: root, commit, kind: "implementation", document: "docs/specs/feature.md",
        route: { model: "gpt-6.1-sol", argv: [stub(`echo ran > ${ran}`, ok(commit)), "{prompt_file}"] }, prompt: "p", scratch: ["cache"], timeoutMs: 10_000 });
    } finally { if (saved === undefined) delete process.env.HOME; else process.env.HOME = saved; }
    pending(outcome, "cache");
    expect(existsSync(ran)).toBe(false);
  });
});

// A spec review is advisory under the companion convention (docs/specs/criterion-verdict-review.md, AC-02): a reply
// with a blocking spec record is a reviewer error there, and stays a record under an older convention.
describe("a blocking spec record under the advisory convention", () => {
  const ADVISORY = "## Review log\n\nA spec review is one advisory pass. It rates findings should-fix or nit.\n";
  const OLDER = "## Review log\n\nA spec review returns complete finding records.\n";
  const finding = "FINDING: F-01\nKIND: factual\nSEVERITY: blocking\nWHERE: Scope\nEVIDENCE: e\nPROPOSAL: p";
  async function withConvention(kind: "spec" | "implementation", convention: string) {
    const { root, commit } = repository();
    const records = kind === "spec" ? finding : `CRITERION: AC-01 x\nVERDICT: met\nEVIDENCE: e\n\n${finding}`;
    return runReviewRoute({ repo: root, commit, kind, document: "docs/specs/feature.md",
      route: { model: "gpt-6.1-sol", argv: [stub("", `MODEL: gpt-6.1-sol\nTARGET: ${commit}\n\n${records}`), "{model}", "{prompt_file}", "{export_dir}"] },
      prompt: `Review docs/specs/feature.md at ${commit}.`, scratch: ["build"], timeoutMs: 10_000, convention });
  }

  test("is pending with its reason, and nothing is stored", async () => {
    const outcome = await withConvention("spec", ADVISORY);
    pending(outcome, "an advisory spec review returned a blocking record");
    expect("records" in outcome).toBe(false);
  });

  test("stays ready under a convention without the advisory sentence", async () => {
    expect((await withConvention("spec", OLDER)).status).toBe("ready");
  });

  test("stays ready for an implementation review", async () => {
    expect((await withConvention("implementation", ADVISORY)).status).toBe("ready");
  });
});

test("the review protocol links to loop-settings.md for the boundary details", () => {
  const protocol = readFileSync(resolve(import.meta.dir, "../../../plugins/vh-adlc/references/review-protocol.md"), "utf8");
  expect(protocol).toMatch(/\]\(loop-settings\.md(#[^)]*)?\)/);
});
