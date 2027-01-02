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
function host(o: { size?: number; free?: number; used?: number; cpus?: number; memory?: number; file?: string; load?: string; rows?: string } = {}) {
  const dir = join(scratch, `host-${made++}`), bin = join(dir, "bin"), size = o.size ?? 900 * KIB, free = o.free ?? size;
  mkdirSync(bin, { recursive: true });
  const tool = (name: string, body: string) => { writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`); chmodSync(join(bin, name), 0o755); };
  // `rows` is the body of a case on the path that the script asks for.
  tool("df", o.rows ? `echo header\ncase "$2" in ${o.rows} esac` : `echo "Filesystem 1024-blocks Used Available Capacity Mounted on"\necho "/dev/x ${size} ${size - free} ${free} ${o.used ?? 50}% /data"`);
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

  test("two mounts whose names end in the same word are both checked", () => {
    const first = join(scratch, "first shared"), second = join(scratch, "second shared"), row = (free: number, name: string) => `echo "map auto /dev/x ${900 * KIB} 1 ${free} 50% /Volumes/${name}";;`;
    mkdirSync(first, { recursive: true }); mkdirSync(second, { recursive: true });
    const out = on(host({ rows: `*first*) ${row(100 * KIB, "first shared")} *) ${row(KIB, "second shared")}` }), [first, second, second]);
    expect(out).toMatchObject({ code: 1, err: "", last: "capacity: blocked" });
    expect(out.lines.filter(line => line.includes("GiB free"))).toEqual([expect.stringMatching(/^ok \/Volumes\/first shared: /), expect.stringMatching(/^blocked \/Volumes\/second shared: /)]);
  });

  test("two mounts that differ in a last space are both checked", () => {
    const first = join(scratch, "first shared"), second = join(scratch, "second shared"), row = (free: number, name: string) => `echo "/dev/x ${900 * KIB} 1 ${free} 50% ${name}";;`;
    mkdirSync(first, { recursive: true }); mkdirSync(second, { recursive: true });
    expect(on(host({ rows: `*first*) ${row(100 * KIB, "/Volumes/data")} *) ${row(KIB, "/Volumes/data ")}` }), [first, second])).toMatchObject({ code: 1, err: "", last: "capacity: blocked" });
  });

  test("numbers in the name of the source are not read as the sizes", () => {
    const row = (free: number, used: number) => host({ rows: `*) echo "nas:/a ${900 * KIB} 1 ${800 * KIB} 10% /b ${900 * KIB} 1 ${free} ${used}% /data";;` });
    expect(on(row(KIB, 99))).toMatchObject({ code: 1, err: "", disk: expect.stringMatching(/^blocked \/data: 1\.00 GiB free, 99% used/) });
    expect(on({ ...row(100 * KIB, 91), VH_ADLC_MAX_USED_PCT: "90" })).toMatchObject({ code: 1, disk: expect.stringMatching(/^blocked \/data: /) });
    expect(on(row(100 * KIB, 91))).toMatchObject({ code: 0, disk: expect.stringMatching(/^ok \/data: /) });
  });

  test("a df row that cannot be read blocks", () => {
    for (const row of ["df: nothing here", "/dev/x - - - - /data", "/dev/x 100 50% /data", "/dev/x 0 0 0 - /data"])
      expect(on(host({ rows: `*) echo "${row}";;` }))).toMatchObject({ code: 1, err: "", last: "capacity: blocked", lines: expect.arrayContaining([`blocked ${scratch}: df could not read the filesystem`]) });
  });

  test("a block shows the free room with two decimals and never rounds it up", () => {
    expect(on(host({ free: 20 * KIB - 1 })).disk).toStartWith("blocked /data: 19.99 GiB free, ");
    expect(on(host({ free: 20 * KIB })).disk).toStartWith("ok /data: 20.0 GiB free, ");
  });

  test("a minimum that is set counts as it is, and a percentage only when it is set", () => {
    const small = host({ size: 16 * KIB, free: 12 * KIB }), full = host({ size: 900 * KIB, free: 81 * KIB, used: 91 });
    expect(on({ ...small, VH_ADLC_MIN_FREE_GIB: "20" })).toMatchObject({ code: 1, disk: expect.stringContaining("limit: 20 GiB free") });
    expect(on({ ...small, VH_ADLC_MIN_FREE_GIB: "12" }).code).toBe(0);
    // A hair above 20 GiB is more than exactly 20 GiB.
    expect(on({ ...host({ free: 20 * KIB }), VH_ADLC_MIN_FREE_GIB: "20.001" })).toMatchObject({ code: 1, disk: expect.stringContaining("limit: 20.001 GiB free") });
    expect(on({ ...host({ free: 20 * KIB + 1048 }), VH_ADLC_MIN_FREE_GIB: "20.001" }).code).toBe(1);
    expect(on({ ...host({ free: 20 * KIB + 1049 }), VH_ADLC_MIN_FREE_GIB: "20.001" }).code).toBe(0);
    for (const wrong of ["20.0001", "20.000000000000001", "many", "-1", "1e3", "20,5", ".5", "20.", "1234567890"])
      expect(on({ ...host(), VH_ADLC_MIN_FREE_GIB: wrong })).toMatchObject({ code: 1, err: "", last: "capacity: blocked", lines: expect.arrayContaining(["blocked VH_ADLC_MIN_FREE_GIB: must be a number of GiB with at most three decimals"]) });
    expect(on({ ...host(), VH_ADLC_MIN_FREE_GIB: "08.5" }).code).toBe(0);
    expect(on({ ...host({ free: 20.5 * KIB }), VH_ADLC_MIN_FREE_GIB: "20.5" }).code).toBe(0);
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
    const wrong = on(host({ file: "0\n" }), ["--no-load", scratch]);
    expect(wrong).toMatchObject({ code: 0, last: "capacity: ok" }); expect(wrong.sessions).toBeUndefined();
    expect(on(full, ["--no-load", scratch])).toMatchObject({ code: 1, disk: expect.stringMatching(/^blocked/) });
  });
});

describe("how many items a host runs", () => {
  for (const [cpus, memory, count, size] of [[4, 8, 3, "4 CPUs, 8 GiB memory"], [8, 32, 8, "8 CPUs, 32 GiB memory"], [18, 48, 12, "18 CPUs, 48 GiB memory"], [40, 128, 32, "40 CPUs, 128 GiB memory"], [4, 32, 4, "4 CPUs, 32 GiB memory"], [8, 31.1, 8, "8 CPUs, 31 GiB memory"], [2, 16, 3, "2 CPUs, 16 GiB memory"]] as const)
    test(`${cpus} CPUs and ${memory} GiB give ${count}`, () => {
      expect(on(host({ cpus, memory: Math.round(memory * KIB) }))).toMatchObject({ code: 0, err: "", sessions: `sessions: ${count} by default (${size})`, last: "capacity: ok" });
    });

  test("the memory is rounded once, at half an item", () => {
    const half = 14 * KIB;
    expect(on(host({ cpus: 8, memory: half - 1 })).sessions).toStartWith("sessions: 3 by default");
    expect(on(host({ cpus: 8, memory: half })).sessions).toStartWith("sessions: 4 by default");
  });

  test("memory that cannot be read gives 3", () => {
    expect(on(host({ cpus: 40 }))).toMatchObject({ code: 0, err: "", sessions: "sessions: 3 by default (40 CPUs, unknown memory)" });
  });

  test("the host's own file replaces the default, up and down", () => {
    for (const [file, count] of [["5\n", 5], ["1", 1], [" 40 \n", 40], ["9999\n", 9999]] as const)
      expect(on(host({ cpus: 8, memory: 32 * KIB, file }))).toMatchObject({ code: 0, err: "", sessions: `sessions: ${count} from ~/.config/vh-adlc/max-running` });
  });

  test("a file without a whole number from 1 blocks and says why", () => {
    for (const file of ["", "0\n", "many\n", "-1\n", "2.5\n", "3\n4\n", "05\n", "10000\n", "9007199254740993\n", "9".repeat(310)])
      expect(on(host({ file }))).toMatchObject({ code: 1, err: "", last: "capacity: blocked", sessions: "blocked sessions: ~/.config/vh-adlc/max-running must hold one whole number from 1 to 9999, without a leading zero" });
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
  expect(read(host({ file: "x\n" }))).toMatchObject({ ok: false, detail: "blocked sessions: ~/.config/vh-adlc/max-running must hold one whole number from 1 to 9999, without a leading zero" });
  // A script without that line is not a host without a limit.
  expect(capacity(() => ({ code: 0, stdout: "capacity: ok\n", stderr: "" }), scratch)).toMatchObject({ ok: false, detail: expect.stringContaining("sessions") });
});
