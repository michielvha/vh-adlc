import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { writerIdentity } from "../../../plugins/vh-adlc/scripts/ownership/identity";
import { adopt, enter, fixture, SPEC } from "./fixture";

const loop = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const SESSION_UUID = "3fa40761-5c42-4a86-809e-59d2589bc21f";
const AMBIGUOUS = "use an ordinary Codex, Claude Code or Antigravity session with an unambiguous session identity";

function digest(kind: string, id: string): string {
  return createHash("sha256").update(`${kind}:\0${id}`).digest("hex");
}

describe("writerIdentity", () => {
  test("accepts an Antigravity session with and without an explicit client", () => {
    const env = { ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID };
    const expected = { fingerprint: digest("antigravity", SESSION_UUID), host: "fixture-host" };
    expect(writerIdentity(env, undefined, "fixture-host")).toEqual(expected);
    expect(writerIdentity(env, "antigravity", "fixture-host")).toEqual(expected);
    expect(writerIdentity({ ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID }, "antigravity", "fixture-host")).toEqual(expected);
  });

  test("preserves Codex and Claude Code identities and namespaces fingerprints by client kind", () => {
    const codex = writerIdentity({ CODEX_THREAD_ID: SESSION_UUID }, "codex", "fixture-host");
    const claude = writerIdentity({ CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: SESSION_UUID }, "claude", "fixture-host");
    const antigravity = writerIdentity({ ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID }, "antigravity", "fixture-host");
    expect(codex.fingerprint).toBe(digest("codex", SESSION_UUID));
    expect(claude.fingerprint).toBe(digest("claude", SESSION_UUID));
    expect(antigravity.fingerprint).toBe(digest("antigravity", SESSION_UUID));
    expect(new Set([codex.fingerprint, claude.fingerprint, antigravity.fingerprint]).size).toBe(3);
  });

  test("rejects Antigravity mixed with Codex or Claude Code environment markers", () => {
    const base = { ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID };
    for (const mixed of [
      { ...base, CODEX_THREAD_ID: "codex-thread" },
      { ...base, CODEX_SESSION_ID: "codex-session" },
      { ...base, CLAUDECODE: "1" },
      { ...base, CLAUDE_CODE_SESSION_ID: "claude-session" },
      { ...base, CODEX_THREAD_ID: "codex-thread", CLAUDE_CODE_SESSION_ID: "claude-session" },
    ]) {
      expect(() => writerIdentity(mixed, undefined, "fixture-host")).toThrow(AMBIGUOUS);
      expect(() => writerIdentity(mixed, "antigravity", "fixture-host")).toThrow(AMBIGUOUS);
    }
  });

  test("rejects ANTIGRAVITY_AGENT without ANTIGRAVITY_CONVERSATION_ID or with an invalid ID", () => {
    expect(() => writerIdentity({ ANTIGRAVITY_AGENT: "1" }, undefined, "fixture-host")).toThrow(AMBIGUOUS);
    expect(() => writerIdentity({ ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: "" }, "antigravity", "fixture-host")).toThrow(AMBIGUOUS);
    expect(() => writerIdentity({ ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: "bad id/with spaces" }, "antigravity", "fixture-host")).toThrow(AMBIGUOUS);
  });

  test("rejects mismatched --client values", () => {
    const antigravity = { ANTIGRAVITY_AGENT: "1", ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID };
    expect(() => writerIdentity(antigravity, "codex", "fixture-host")).toThrow(AMBIGUOUS);
    expect(() => writerIdentity(antigravity, "claude", "fixture-host")).toThrow(AMBIGUOUS);
    expect(() => writerIdentity({ CODEX_THREAD_ID: SESSION_UUID }, "antigravity", "fixture-host")).toThrow(AMBIGUOUS);
    expect(() => writerIdentity({ CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: SESSION_UUID }, "antigravity", "fixture-host")).toThrow(AMBIGUOUS);
  });
});

test("Antigravity session reserves and claims an adopted feature with --client antigravity", async () => {
  const f = fixture();
  try {
    await adopt(f);
    const owner = f.clone("antigravity-owner");
    const env = {
      ...f.env,
      CODEX_THREAD_ID: undefined,
      ANTIGRAVITY_AGENT: "1",
      ANTIGRAVITY_CONVERSATION_ID: SESSION_UUID,
    };
    const entered = await enter(owner, env, "--issue", "42");
    expect(entered.status).toBe("entered");
    expect(entered.writer?.fingerprint).toBe(digest("antigravity", SESSION_UUID));

    const claimArgs = [
      "claim", "--repo", owner, "--document", SPEC, "--feature-branch", "feat/antigravity",
      "--default-branch", "main", "--status-description", "In progress", "--message", "fixture: claim",
    ];
    const mismatch = Bun.spawnSync([process.execPath, loop, ...claimArgs, "--client", "codex"], { env, stdout: "pipe", stderr: "pipe" });
    expect(mismatch.exitCode).toBe(3);
    expect(JSON.parse(mismatch.stdout.toString())).toMatchObject({ status: "refused", reason: AMBIGUOUS });

    const claimed = Bun.spawnSync([process.execPath, loop, ...claimArgs, "--client", "antigravity"], { env, stdout: "pipe", stderr: "pipe" });
    expect(claimed.exitCode).toBe(0);
    expect(JSON.parse(claimed.stdout.toString())).toMatchObject({ status: "claimed", branch: "feat/antigravity" });
  } finally {
    f.cleanup();
  }
});
