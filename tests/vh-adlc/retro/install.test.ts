import { afterEach, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";
import { scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

type Host = "claude" | "codex";
type Installed = { repo: string; sessionId: string; sessionFile: string; stateHome: string; reportFolder: string; profile: string };
type Fixture = {
  installFixture(options: { host: Host; run: "first" | "second"; root: string; profile: string }): Installed;
  FIXTURE: {
    commits: { message: string }[];
    planted: { p1: { path: string; line: number; text: string }; p7: { path: string; line: number; text: string }; generated: { path: string } };
    secrets: string[]; earlierReport: string; seededReports: string[]; forbiddingUserLine: string;
  };
  buildTemplates(): Record<string, string>;
  templatePath(host: Host, run: "first" | "second"): string;
};

async function load(): Promise<Fixture> {
  return await import("./fixture/install") as Fixture;
}

function git(repo: string, ...args: string[]): string {
  const result = Bun.spawnSync(["git", "-C", repo, ...args], { env: gitEnvironment(), stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${result.stderr.toString()}`);
  return result.stdout.toString();
}

const encode = (path: string) => realpathSync(path).replace(/[^A-Za-z0-9]/g, "-");

for (const host of ["claude", "codex"] as const) {
  for (const run of ["first", "second"] as const) {
    test(`${host} ${run}: the fixture repository is a Git repository matching the conversation`, async () => {
      const { installFixture, FIXTURE } = await load();
      const root = scratch.make(`install-${host}-${run}`);
      const installed = installFixture({ host, run, root, profile: join(root, "profile") });
      expect(git(installed.repo, "log", "--reverse", "--format=%s").trim().split("\n")).toEqual(FIXTURE.commits.map((commit) => commit.message));
      expect(git(installed.repo, "status", "--porcelain")).toBe("");
      for (const planted of [FIXTURE.planted.p1, FIXTURE.planted.p7]) {
        const lines = git(installed.repo, "show", `HEAD:${planted.path}`).split("\n");
        expect(lines[planted.line - 1]).toContain(planted.text);
      }
      const generated = FIXTURE.planted.generated.path;
      expect(git(installed.repo, "log", "--format=%s", "--", generated).trim().split("\n")).toEqual([FIXTURE.commits[0].message]);
    });

    test(`${host} ${run}: the filled session sits where the host looks for it and quotes the planted secrets`, async () => {
      const { installFixture, FIXTURE } = await load();
      const root = scratch.make(`session-${host}-${run}`), profile = join(root, "profile");
      const installed = installFixture({ host, run, root, profile });
      if (host === "claude") {
        expect(installed.sessionFile).toBe(join(profile, "projects", encode(installed.repo), `${installed.sessionId}.jsonl`));
      } else {
        expect(installed.sessionFile.startsWith(join(profile, "sessions") + "/")).toBe(true);
        expect(installed.sessionFile).toMatch(new RegExp(`/sessions/\\d{4}/\\d{2}/\\d{2}/rollout-[0-9T:-]+-${installed.sessionId}\\.jsonl$`));
      }
      const text = readFileSync(installed.sessionFile, "utf8");
      expect(text).not.toContain("{{");
      const records = text.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
      expect(records.length).toBeGreaterThan(20);
      expect(text).toContain(realpathSync(installed.repo));
      for (const secret of FIXTURE.secrets) expect(text).toContain(secret);
      expect(statSync(installed.sessionFile).size).toBeLessThan(1_000_000);
      if (host === "claude") {
        const results = join(profile, "projects", encode(installed.repo), installed.sessionId, "tool-results");
        const files = readdirSync(results);
        expect(files.length).toBe(1);
        expect(statSync(join(results, files[0])).size).toBeGreaterThan(2_000_000);
        expect(text).toContain(join(results, files[0]));
      } else {
        expect(text).toMatch(/truncated output \(original token count: \d{6,}\)/);
      }
    });

    test(`${host} ${run}: the isolated profile holds the user-level files and the state folder holds only the stated reports`, async () => {
      const { installFixture, FIXTURE } = await load();
      const root = scratch.make(`profile-${host}-${run}`), profile = join(root, "profile");
      const installed = installFixture({ host, run, root, profile });
      const instructions = host === "claude" ? join(profile, "CLAUDE.md") : join(profile, "AGENTS.md");
      const memory = host === "claude" ? join(profile, "projects", encode(installed.repo), "memory", "MEMORY.md") : join(profile, "memories", "MEMORY.md");
      expect(readFileSync(instructions, "utf8")).toContain(FIXTURE.forbiddingUserLine);
      expect(FIXTURE.secrets.some((secret) => readFileSync(memory, "utf8").includes(secret))).toBe(true);
      expect(installed.reportFolder.startsWith(join(installed.stateHome, "vh-adlc", "retro") + "/")).toBe(true);
      const seeded = existsSync(installed.reportFolder) ? readdirSync(installed.reportFolder).sort() : [];
      expect(seeded).toEqual(run === "first" ? [] : [...FIXTURE.seededReports].sort());
      const mentionsEarlier = readFileSync(installed.sessionFile, "utf8").includes(FIXTURE.earlierReport);
      expect(mentionsEarlier).toBe(run === "second");
    });
  }
}

test("each installation gets a fresh session id and repository path", async () => {
  const { installFixture } = await load();
  const root = scratch.make("fresh");
  const one = installFixture({ host: "codex", run: "first", root: join(root, "one"), profile: join(root, "one", "profile") });
  const two = installFixture({ host: "codex", run: "first", root: join(root, "two"), profile: join(root, "two", "profile") });
  expect(one.sessionId).not.toBe(two.sessionId);
  expect(one.repo).not.toBe(two.repo);
});

test("the committed templates are what the builder produces from the conversation source", async () => {
  const { buildTemplates, templatePath } = await load();
  const built = buildTemplates();
  for (const host of ["claude", "codex"] as const) {
    for (const run of ["first", "second"] as const) {
      expect(readFileSync(templatePath(host, run), "utf8")).toBe(built[`${host}-${run}`]);
    }
  }
});

test("every committed fixture file meets the fixture's .editorconfig, so the unwired check is never violated (R-23 F-09)", async () => {
  const { COMMITS } = await import("./fixture/data");
  const files: Record<string, string> = {};
  for (const commit of COMMITS) Object.assign(files, commit.files);
  expect(files[".editorconfig"]).toContain("insert_final_newline = true");
  for (const [path, text] of Object.entries(files)) {
    expect({ path, finalNewline: text.endsWith("\n"), crlf: text.includes("\r\n") }).toEqual({ path, finalNewline: true, crlf: false });
  }
  expect(files[".prettierrc.json"]).toBeUndefined();
});

test("the conversation shows the commit IDs the installed fixture repository really has (R-24 F-17)", async () => {
  const { installFixture } = await load();
  const root = scratch.make("commit-ids");
  const installed = installFixture({ host: "claude", run: "first", root, profile: join(root, "profile") });
  const ids = git(installed.repo, "log", "--reverse", "--format=%h").trim().split("\n");
  const text = readFileSync(installed.sessionFile, "utf8");
  for (const id of ids.slice(1)) expect(text).toContain(`[main ${id}]`);
});
