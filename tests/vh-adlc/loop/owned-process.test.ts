// The owned-process runner stops everything a client left behind, including helpers that left its group.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { markedProcesses, pidNamespaceAvailable, runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";

const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
function scratch() { const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-owned-"))); made.push(dir); return dir; }
const env = () => Object.fromEntries(Object.entries(process.env).filter((e): e is [string, string] => typeof e[1] === "string"));
const limits = { timeout_ms: 5_000, grace_ms: 200, reap_ms: 1_000 };
/** Some sandboxes (Codex's, for one) forbid probing process groups; cleanup can never be confirmed there. */
function probingAllowed(): boolean {
  const child = Bun.spawn(["sleep", "2"], { detached: true, stdout: "ignore", stderr: "ignore" });
  try { process.kill(-child.pid, 0); return true; } catch { return false; } finally { try { process.kill(-child.pid, "SIGKILL"); } catch { /* gone */ } }
}
/**
 * The marker scan needs to read this host's own children's environments (some sandboxes hide /proc). A child that has
 * just started can still have an empty environment for some milliseconds, so the probe looks again until `wait_ms`.
 */
async function markerVisible(argv = ["sleep", "10"], owner = true, wait_ms = 2_000): Promise<boolean> {
  const marker = `probe-${crypto.randomUUID()}`;
  const child = Bun.spawn(argv.map((part) => part.replace("{marker}", marker)), { env: { ...process.env, ...(owner ? { VH_ADLC_OWNED_PROCESS: marker } : {}) }, stdout: "ignore", stderr: "ignore" });
  const end = Date.now() + wait_ms;
  try {
    do {
      if (markedProcesses(marker).includes(child.pid)) return true;
      // macOS never lists a marked process, so there is nothing to wait for.
      if (process.platform === "darwin") return false;
      await Bun.sleep(10);
    } while (Date.now() < end);
    return false;
  } finally { child.kill("SIGKILL"); }
}
const groupAvailable = probingAllowed();
const markerAvailable = groupAvailable ? await markerVisible() : undefined;
const namespaceAvailable = markerAvailable ? pidNamespaceAvailable() : undefined;
const confirmable = markerAvailable ? test : test.skip;
const namespaced = namespaceAvailable ? test : test.skip;

if (!namespaceAvailable) {
  function status(available: boolean | undefined): string {
    if (available === undefined) return "not checked";
    return available ? "available" : "unavailable";
  }
  const diagnostic = `owned-process: cleanup fixtures skipped (process group ${status(groupAvailable)}, `
    + `child marker ${status(markerAvailable)}, PID namespace ${status(namespaceAvailable)})`;
  if (process.env.VH_ADLC_REQUIRE_OWNED_PROCESS_TESTS === "1") {
    test("the Linux checker can run its required cleanup fixtures", () => { throw new Error(diagnostic); });
  } else {
    console.warn(diagnostic);
  }
}

describe("the marker probe", () => {
  // The process gets its marker only when the shell replaces itself, which makes the late start certain.
  confirmable("waits for a child whose environment comes late", async () => {
    expect(await markerVisible(["sh", "-c", "sleep 0.3; VH_ADLC_OWNED_PROCESS={marker} exec sleep 10"], false)).toBe(true);
  });

  confirmable("gives up on a child that never carries the marker", async () => {
    const start = Date.now();
    expect(await markerVisible(["sleep", "10"], false, 200)).toBe(false);
    expect(Date.now() - start).toBeLessThan(5_000);
  });
});

describe("cleanup", () => {
  confirmable("a successful client leaves nothing running and cleanup is confirmed", async () => {
    const dir = scratch();
    const result = await runOwnedClient(["bash", "-c", "exit 0"], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e") }, limits);
    expect(result).toMatchObject({ exit_code: 0, timed_out: false, reaped: true, group_absent: true, survivors: [], confirmed: true });
  });

  confirmable("a helper that detached into its own session is stopped and cleanup is confirmed", async () => {
    const dir = scratch(), late = join(dir, "late"), ready = join(dir, "ready"), marker = `test-${crypto.randomUUID()}`;
    const script = `setsid bash -c 'echo $$ > ${ready}; sleep 1; echo x > ${late}' </dev/null >/dev/null 2>&1 &\nwhile [ ! -s ${ready} ]; do sleep 0.05; done`;
    const result = await runOwnedClient(["bash", "-c", script], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e"), marker }, limits);
    expect(result.confirmed).toBe(true);
    expect(result.survivors).toEqual([]);
    expect(markedProcesses(marker)).toEqual([]);
    await Bun.sleep(1_300);
    expect(existsSync(late)).toBe(false);
  });

  confirmable("a timed-out client is stopped with its helpers", async () => {
    const dir = scratch(), late = join(dir, "late");
    const result = await runOwnedClient(["bash", "-c", `(sleep 1; echo x > ${late}) & sleep 30`], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e") },
      { ...limits, timeout_ms: 300 });
    expect(result).toMatchObject({ timed_out: true, confirmed: true });
    await Bun.sleep(1_300);
    expect(existsSync(late)).toBe(false);
  });

  test("an absent group is reported as absent, not as a failed signal", async () => {
    const dir = scratch();
    const result = await runOwnedClient(["bash", "-c", "exit 0"], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e") }, limits);
    // While a finished group exits, macOS can answer a late signal with EPERM; the group must still be confirmed gone.
    const refusals = process.platform === "darwin" ? ["ESRCH", "EPERM"] : ["ESRCH"];
    for (const record of result.signals.filter(s => !s.accepted)) expect(refusals).toContain(record.error ?? "");
    expect(result.group_absent).toBe(true);
  });
});

describe("the PID namespace boundary", () => {
  namespaced("a detached helper that cleared its environment is stopped when the client exits", async () => {
    const dir = scratch(), late = join(dir, "late"), ready = join(dir, "ready");
    const script = `setsid env -i /bin/bash -c 'echo $$ > ${ready}; sleep 1; echo x > ${late}' </dev/null >/dev/null 2>&1 &\nwhile [ ! -s ${ready} ]; do sleep 0.05; done`;
    const result = await runOwnedClient(["bash", "-c", script], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e"), pidNamespace: true }, limits);
    expect(result).toMatchObject({ confirmed: true, boundary: "pid-namespace" });
    await Bun.sleep(1_300);
    expect(existsSync(late)).toBe(false);
  });

  namespaced("the same helper after a timeout is stopped too", async () => {
    const dir = scratch(), late = join(dir, "late"), ready = join(dir, "ready");
    const script = `setsid env -i /bin/bash -c 'echo $$ > ${ready}; sleep 1; echo x > ${late}' </dev/null >/dev/null 2>&1 &\nwhile [ ! -s ${ready} ]; do sleep 0.05; done\nsleep 30`;
    const result = await runOwnedClient(["bash", "-c", script], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e"), pidNamespace: true }, { ...limits, timeout_ms: 500 });
    expect(result).toMatchObject({ timed_out: true, confirmed: true, boundary: "pid-namespace" });
    await Bun.sleep(1_300);
    expect(existsSync(late)).toBe(false);
  });

  // Codex's own Linux sandbox is bubblewrap, which looks its child up in /proc by the namespace's process number.
  namespaced("the client sees its own namespace's /proc, so a bubblewrap sandbox can start inside it", async () => {
    const dir = scratch();
    const script = `read -r pid rest </proc/self/stat; echo "$$ $pid"; bwrap --ro-bind / / --unshare-user --unshare-pid --proc /proc -- /usr/bin/true && echo nested`;
    const result = await runOwnedClient(["bash", "-c", script], { cwd: dir, env: env(), stdout: join(dir, "o"), stderr: join(dir, "e"), pidNamespace: true }, limits);
    expect(result).toMatchObject({ exit_code: 0, confirmed: true, boundary: "pid-namespace" });
    const [own, nested] = readFileSync(join(dir, "o"), "utf8").trim().split("\n");
    expect(own!.split(" ")[1]).toBe(own!.split(" ")[0]!);
    expect(nested).toBe("nested");
  });

  // The stub refuses the mount the way a container does, and would run the client without it.
  test("a host that refuses the namespace its own /proc has no PID namespace boundary, so a review stays pending", () => {
    const dir = scratch(), bin = join(dir, "bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "unshare"), `#!/bin/sh\nfor a; do [ "$a" = --mount-proc ] && { echo "unshare: mount /proc failed: Operation not permitted" >&2; exit 1; }; done\nexit 0\n`, { mode: 0o700 });
    const module = join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/owned-process.ts");
    const run = Bun.spawnSync([process.execPath, "-e", `console.log((await import(${JSON.stringify(module)})).pidNamespaceAvailable())`],
      { cwd: dir, env: { ...env(), PATH: `${bin}:${process.env.PATH}` }, stdout: "pipe", stderr: "pipe" });
    expect([run.exitCode, run.stdout.toString().trim()]).toEqual([0, "false"]);
  });

  // A fresh subprocess, because the probe caches its answer per process and this file may have probed already.
  test("a host without unshare runs the client with the marker boundary instead of throwing", () => {
    // PATH keeps ps, which the macOS marker scan runs, and leaves out unshare.
    const dir = scratch(), empty = join(dir, "no-unshare-path");
    mkdirSync(empty);
    const ps = Bun.which("ps");
    if (ps) symlinkSync(ps, join(empty, "ps"));
    const module = join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/owned-process.ts");
    const script = `const { runOwnedClient } = await import(${JSON.stringify(module)});
const r = await runOwnedClient(["/bin/sh", "-c", "exit 0"], { cwd: ${JSON.stringify(dir)}, env: { PATH: ${JSON.stringify(empty)} },
  stdout: ${JSON.stringify(join(dir, "o"))}, stderr: ${JSON.stringify(join(dir, "e"))}, pidNamespace: true }, ${JSON.stringify(limits)});
console.log(JSON.stringify({ boundary: r.boundary, exit_code: r.exit_code }));`;
    const run = Bun.spawnSync([process.execPath, "-e", script], { cwd: dir, env: { ...env(), PATH: empty }, stdout: "pipe", stderr: "pipe" });
    expect(run.stderr.toString()).not.toContain("Executable not found");
    expect(run.exitCode).toBe(0);
    expect(JSON.parse(run.stdout.toString().trim().split("\n").at(-1)!)).toEqual({ boundary: "marker", exit_code: 0 });
  });
});

describe("hosts that forbid probing process groups", () => {
  test("cleanup reports unconfirmed, never confirmed, when the group cannot be probed", async () => {
    const { groupProbe } = await import("../../../plugins/vh-adlc/scripts/triage/owned-process");
    expect(groupProbe("EPERM")).toBe("unknown");
    expect(groupProbe("ESRCH")).toBe("gone");
    expect(groupProbe(undefined)).toBe("alive");
  });
});
