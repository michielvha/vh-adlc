// Tests for plugins/vh-adlc/scripts/host/capacity.sh, the check every operation runs before it
// creates a worktree, starts a session or sub-agent, or launches parallel local work.

import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { capacity } from "../../plugins/vh-adlc/scripts/items/host";

const ROOT = resolve(import.meta.dir, "..", "..");
const SCRIPT = join(ROOT, "plugins", "vh-adlc", "scripts", "host", "capacity.sh");

function run(args: string[], env: Record<string, string> = {}) {
  const result = Bun.spawnSync(["bash", SCRIPT, ...args], {
    env: { ...process.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
  });
  const lines = result.stdout.toString().trim().split("\n");
  return { code: result.exitCode, lines, last: lines[lines.length - 1] };
}

// Limits no real host can miss, so a case controls the verdict through one threshold.
const lenient = {
  VH_ADLC_MIN_FREE_GIB: "0",
  VH_ADLC_MAX_USED_PCT: "101",
  VH_ADLC_MAX_BTRFS_METADATA_PCT: "101",
  VH_ADLC_MAX_LOAD_PER_CPU: "100000",
};

describe("host capacity check", () => {
  test("passes and says ok when every limit holds", () => {
    const out = run([tmpdir()], lenient);
    expect(out.code).toBe(0);
    expect(out.last).toBe("capacity: ok");
    expect(out.lines.some((line) => line.startsWith("ok ") && line.includes("GiB free"))).toBe(true);
    expect(out.lines.some((line) => line.startsWith("ok load:"))).toBe(true);
  });

  test("blocks when a filesystem has less free space than required", () => {
    const out = run([tmpdir()], { ...lenient, VH_ADLC_MIN_FREE_GIB: "100000000" });
    expect(out.code).toBe(1);
    expect(out.last).toBe("capacity: blocked");
    expect(out.lines.some((line) => line.startsWith("blocked ") && line.includes("GiB free"))).toBe(true);
  });

  test("blocks when the load average is above the limit", () => {
    const out = run([tmpdir()], { ...lenient, VH_ADLC_MAX_LOAD_PER_CPU: "-1" });
    expect(out.code).toBe(1);
    expect(out.lines.some((line) => line.startsWith("blocked load:"))).toBe(true);
  });

  test("blocks a path that does not exist instead of skipping it", () => {
    const out = run([join(tmpdir(), "vh-adlc-capacity-missing-path")], lenient);
    expect(out.code).toBe(1);
    expect(out.lines[0]).toContain("path does not exist");
  });

  test("checks the working and temp directories when given no path", () => {
    const out = run([], lenient);
    expect(out.code).toBe(0);
    expect(out.lines.filter((line) => line.includes("GiB free")).length).toBeGreaterThanOrEqual(1);
  });
});

const KIB = 1024 * 1024, scratch = mkdtempSync(join(tmpdir(), "vh-capacity-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
let made = 0;

/** A host of a chosen size: its own home and stand-ins for the tools that the script asks. `size` and `free` are KiB. */
function host(o: { size?: number; free?: number; used?: number; cpus?: number; memory?: number; file?: string; load?: string } = {}) {
  const dir = join(scratch, `host-${made++}`), bin = join(dir, "bin"), size = o.size ?? 900 * KIB, free = o.free ?? size;
  mkdirSync(bin, { recursive: true });
  const tool = (name: string, body: string) => { writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`); chmodSync(join(bin, name), 0o755); };
  tool("df", `echo "Filesystem 1024-blocks Used Available Capacity Mounted on"\necho "/dev/x ${size} ${size - free} ${free} ${o.used ?? 50}% /data"`);
  tool("getconf", `echo ${o.cpus ?? 8}`);
  // macOS reads the memory here; Linux from the file below.
  tool("sysctl", `case "$*" in "-n hw.memsize") ${o.memory === undefined ? "exit 1" : `echo ${o.memory * 1024}`};; "-n vm.loadavg") echo "{ 0.10 0.10 0.10 }";; *) exit 1;; esac`);
  if (o.memory !== undefined) writeFileSync(join(dir, "meminfo"), `MemTotal:       ${o.memory} kB\nMemFree:        1 kB\n`);
  if (o.file !== undefined) { mkdirSync(join(dir, ".config/vh-adlc"), { recursive: true }); writeFileSync(join(dir, ".config/vh-adlc/max-running"), o.file); }
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("VH_ADLC_"))) as Record<string, string>;
  return { ...env, PATH: `${bin}:${process.env.PATH}`, HOME: dir, VH_ADLC_MEMINFO: join(dir, "meminfo"), VH_ADLC_MAX_LOAD_PER_CPU: o.load ?? "100000" };
}
function on(env: Record<string, string>, args: string[] = [scratch]) {
  const r = Bun.spawnSync(["bash", SCRIPT, ...args], { env, stdout: "pipe", stderr: "pipe" }), lines = r.stdout.toString().trim().split("\n");
  return { code: r.exitCode, err: r.stderr.toString(), lines, last: lines.at(-1), disk: lines.find(line => line.includes("/data:")), sessions: lines.find(line => line.includes("sessions:")) };
}

describe("the room a filesystem must have", () => {
  for (const [size, minimum, shown] of [[900, 20, "20"], [200, 20, "20"], [80, 20, "20"], [40, 10, "10"], [18, 4.5, "4.5"], [16, 4, "4"]] as const)
    test(`${size} GiB needs ${minimum} GiB free at any share used`, () => {
      const at = on(host({ size: size * KIB, free: minimum * KIB, used: 98 })), below = on(host({ size: size * KIB, free: minimum * KIB - 1, used: 98 }));
      expect(at).toMatchObject({ code: 0, last: "capacity: ok", err: "" });
      expect(below).toMatchObject({ code: 1, last: "capacity: blocked", err: "" });
      for (const line of [at.disk, below.disk]) expect(line).toEndWith(`(limit: ${shown} GiB free)`);
      expect(below.disk).toStartWith("blocked /data:");
    });

  test("a minimum that is set counts as it is, and a percentage only when it is set", () => {
    const small = host({ size: 16 * KIB, free: 12 * KIB }), full = host({ size: 900 * KIB, free: 81 * KIB, used: 91 });
    expect(on({ ...small, VH_ADLC_MIN_FREE_GIB: "20" })).toMatchObject({ code: 1, disk: expect.stringContaining("limit: 20 GiB free") });
    expect(on({ ...small, VH_ADLC_MIN_FREE_GIB: "12" }).code).toBe(0);
    expect(on(full).code).toBe(0);
    expect(on({ ...full, VH_ADLC_MAX_USED_PCT: "90" })).toMatchObject({ code: 1, disk: expect.stringContaining("below 90%") });
    expect(on({ ...full, VH_ADLC_MAX_USED_PCT: "92" }).code).toBe(0);
  });

  test("--no-load leaves out the load and nothing else", () => {
    const busy = host({ load: "-1" }), full = host({ load: "-1", free: 19 * KIB });
    expect(on(busy)).toMatchObject({ code: 1, last: "capacity: blocked" });
    expect(on(busy, ["--no-load", scratch])).toMatchObject({ code: 0, last: "capacity: ok" });
    expect(on(busy, ["--no-load", scratch]).lines.join("\n")).not.toContain("load:");
    expect(on(busy, ["--no-load"]).code).toBe(0);
    expect(on(full, ["--no-load", scratch])).toMatchObject({ code: 1, disk: expect.stringMatching(/^blocked/) });
  });
});

describe("how many items a host runs", () => {
  for (const [cpus, memory, count, size] of [[4, 8, 3, "4 CPUs, 8 GiB memory"], [8, 32, 8, "8 CPUs, 32 GiB memory"], [18, 48, 12, "18 CPUs, 48 GiB memory"], [40, 128, 32, "40 CPUs, 128 GiB memory"], [4, 32, 4, "4 CPUs, 32 GiB memory"], [8, 31.1, 8, "8 CPUs, 31 GiB memory"], [2, 16, 3, "2 CPUs, 16 GiB memory"]] as const)
    test(`${cpus} CPUs and ${memory} GiB give ${count}`, () => {
      expect(on(host({ cpus, memory: Math.round(memory * KIB) }))).toMatchObject({ code: 0, err: "", sessions: `sessions: ${count} by default (${size})`, last: "capacity: ok" });
    });

  test("memory that cannot be read gives 3", () => {
    expect(on(host({ cpus: 40 }))).toMatchObject({ code: 0, err: "", sessions: "sessions: 3 by default (40 CPUs, unknown memory)" });
  });

  test("the host's own file replaces the default, up and down", () => {
    for (const [file, count] of [["5\n", 5], ["1", 1], [" 40 \n", 40]] as const)
      expect(on(host({ cpus: 8, memory: 32 * KIB, file }))).toMatchObject({ code: 0, err: "", sessions: `sessions: ${count} from ~/.config/vh-adlc/max-running` });
  });

  test("a file without a whole number from 1 blocks and says why", () => {
    for (const file of ["", "0\n", "many\n", "-1\n", "2.5\n", "3\n4\n"])
      expect(on(host({ file }))).toMatchObject({ code: 1, err: "", last: "capacity: blocked", sessions: "blocked sessions: ~/.config/vh-adlc/max-running must hold one whole number from 1" });
  });
});

// The reader that `start` uses, on what the script itself prints, so that the two cannot drift apart.
test("the number and where it comes from survive from the script to start", () => {
  const read = (env: Record<string, string>) => capacity(argv => {
    const r = Bun.spawnSync(argv, { env, stdout: "pipe", stderr: "pipe" });
    return { code: r.exitCode, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
  }, scratch);
  expect(read(host({ cpus: 18, memory: 48 * KIB }))).toEqual({ ok: true, detail: "", sessions: { count: 12, origin: "by default (18 CPUs, 48 GiB memory)", own: false } });
  expect(read(host({ cpus: 40 })).sessions).toEqual({ count: 3, origin: "by default (40 CPUs, unknown memory)", own: false });
  expect(read(host({ file: "5\n" })).sessions).toEqual({ count: 5, origin: "from ~/.config/vh-adlc/max-running", own: true });
  expect(read(host({ file: "x\n" }))).toMatchObject({ ok: false, detail: "blocked sessions: ~/.config/vh-adlc/max-running must hold one whole number from 1" });
  // A script without that line is not a host without a limit.
  expect(capacity(() => ({ code: 0, stdout: "capacity: ok\n", stderr: "" }), scratch)).toMatchObject({ ok: false, detail: expect.stringContaining("sessions") });
});
