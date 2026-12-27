import{test,expect,spyOn}from"bun:test";
import{existsSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync}from"node:fs";
import * as filesystem from "node:fs";
import{join}from"node:path";
import{OWNER_MARKER_VARIABLE,runOwnedClient}from"../../../plugins/vh-adlc/scripts/triage/owned-process";

test("a client ignoring termination is killed within the controller cap",async()=>{
 const root=mkdtempSync("/tmp/triage-owned-timeout-");
 try{
  const result=await runOwnedClient([process.execPath,"-e",'process.on("SIGTERM",()=>{});setInterval(()=>{},1000);'],{cwd:root,env:{PATH:process.env.PATH??"/usr/bin"},stdout:join(root,"out"),stderr:join(root,"error")},{timeout_ms:150,grace_ms:50,reap_ms:1000});
  expect(result.timed_out).toBe(true);expect(result.reaped).toBe(true);expect(result.signals).toContainEqual({signal:"SIGKILL",accepted:true});expect(result.exit_code).not.toBe(0);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test("normal client exit also kills stubborn descendants in its owned group",async()=>{
 const root=mkdtempSync("/tmp/triage-owned-descendant-"),ready=join(root,"ready"),pid=join(root,"pid");
 const grandchild=`import{writeFileSync}from"node:fs";process.on("SIGTERM",()=>{});writeFileSync(${JSON.stringify(ready)},"ready");setInterval(()=>{},1000);`;
 const parent=`import{spawn}from"node:child_process";import{writeFileSync,existsSync}from"node:fs";const child=spawn(process.execPath,["-e",${JSON.stringify(grandchild)}],{stdio:"ignore"});child.unref();writeFileSync(${JSON.stringify(pid)},String(child.pid));const timer=setInterval(()=>{if(existsSync(${JSON.stringify(ready)})){clearInterval(timer);process.exit(0);}},5);`;
 try{
  const result=await runOwnedClient([process.execPath,"-e",parent],{cwd:root,env:{PATH:process.env.PATH??"/usr/bin"},stdout:join(root,"out"),stderr:join(root,"error")},{timeout_ms:2000,grace_ms:50,reap_ms:1000});
  expect(result.timed_out).toBe(false);expect(result.exit_code).toBe(0);expect(result.signals).toContainEqual({signal:"SIGKILL",accepted:true});
  const child=Number(readFileSync(pid,"utf8"));let running=false;
  for(let attempt=0;attempt<30;attempt++){try{running=readFileSync(`/proc/${child}/stat`,"utf8").split(") ")[1][0]!=="Z";}catch{running=false;}if(!running)break;await Bun.sleep(10);}
  expect(running).toBe(false);
 }finally{rmSync(root,{recursive:true,force:true});}
});


test("shared client memory capture is bounded and never writes raw output files", async () => {
  const root = mkdtempSync("/tmp/triage-owned-memory-");
  try {
    const stdout = join(root, "stdout"), stderr = join(root, "stderr");
    const result = await runOwnedClient([process.execPath, "-e", 'process.stdout.write("body-canary"); process.stderr.write("header-canary");'],
      { cwd: root, env: { PATH: process.env.PATH ?? "/usr/bin" }, stdout, stderr, capture: "memory", maxOutputBytes: 1024 },
      { timeout_ms: 2000, grace_ms: 50, reap_ms: 1000 });
    expect(existsSync(stdout)).toBe(false);
    expect(existsSync(stderr)).toBe(false);
    expect(Buffer.from(result.captured!.stdout).toString()).toBe("body-canary");
    expect(Buffer.from(result.captured!.stderr).toString()).toBe("header-canary");
    expect(result).toMatchObject({ exit_code: 0, confirmed: true, output_limit: false, cancelled: null });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("shared client startup cancellation returns a confirmed cancelled result", async () => {
  const root = mkdtempSync("/tmp/triage-owned-startup-cancel-"), began = Date.now();
  try {
    const result = await runOwnedClient(["/bin/sleep", "10"],
      { cwd: root, env: { PATH: "/usr/bin:/bin" }, stdout: join(root, "stdout"), stderr: join(root, "stderr"), started: () => false },
      { timeout_ms: 4000, grace_ms: 50, reap_ms: 1000 });
    expect(result).toMatchObject({ cancelled: "startup-capture", timed_out: false, confirmed: true });
    expect(Date.now() - began).toBeLessThan(2000);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("shared memory capture bounds the combined streams", async () => {
  const root = mkdtempSync("/tmp/triage-owned-overflow-");
  try {
    const stdout = join(root, "stdout"), stderr = join(root, "stderr");
    const result = await runOwnedClient([process.execPath, "-e", 'process.stdout.write("a".repeat(768)); process.stderr.write("b".repeat(768));'],
      { cwd: root, env: { PATH: "/usr/bin:/bin" }, stdout, stderr, capture: "memory", maxOutputBytes: 1024 },
      { timeout_ms: 2000, grace_ms: 50, reap_ms: 1000 });
    expect(result).toMatchObject({ output_limit: true, reaped: true, confirmed: true });
    expect((result.captured?.stdout.byteLength ?? 0) + (result.captured?.stderr.byteLength ?? 0)).toBeLessThanOrEqual(1024);
    expect(existsSync(stdout) || existsSync(stderr)).toBe(false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("shared output monitoring stops an overflowing watched file before timeout", async () => {
  const root = mkdtempSync("/tmp/triage-owned-watched-");
  try {
    const result = await runOwnedClient([process.execPath, "-e", 'require("node:fs").writeFileSync("watched", "x".repeat(4096)); setInterval(() => {}, 1000);'],
      { cwd: root, env: { PATH: "/usr/bin:/bin" }, stdout: join(root, "stdout"), stderr: join(root, "stderr"),
        watchedOutputs: [join(root, "watched")], maxOutputBytes: 1024 },
      { timeout_ms: 4000, grace_ms: 50, reap_ms: 1000 });
    expect(result).toMatchObject({ output_limit: true, timed_out: false, reaped: true, confirmed: true });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("shared cancellation stops the owned process and its future output", async () => {
  const root = mkdtempSync("/tmp/triage-owned-aborted-"), cancellation = new AbortController();
  try {
    const result = await runOwnedClient([process.execPath, "-e", 'setTimeout(() => require("node:fs").writeFileSync("late", "late"), 500); setInterval(() => {}, 1000);'],
      { cwd: root, env: { PATH: "/usr/bin:/bin" }, stdout: join(root, "stdout"), stderr: join(root, "stderr"),
        signal: cancellation.signal, started: () => cancellation.abort("SIGTERM") },
      { timeout_ms: 4000, grace_ms: 50, reap_ms: 1000 });
    expect(result).toMatchObject({ cancelled: "SIGTERM", timed_out: false, confirmed: true });
    await Bun.sleep(600);
    expect(existsSync(join(root, "late"))).toBe(false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("completion requires the expected exit and complete cleanup observations", async () => {
  const { ownedClientCompleted } = await import("../../../plugins/vh-adlc/scripts/triage/owned-process");
  const complete = { exit_code: 0, reaped: true, timed_out: false, cancelled: null, output_limit: false,
    confirmed: true, group_absent: true, survivors: [], boundary: "marker" };
  expect(ownedClientCompleted(complete)).toBe(true);
  expect(ownedClientCompleted({ ...complete, exit_code: 1 }, 1)).toBe(true);
  for (const invalid of [null, [], {}]) expect(ownedClientCompleted(invalid)).toBe(false);
  for (const changed of [{ exit_code: 1 }, { reaped: false }, { timed_out: true }, { cancelled: "SIGINT" },
    { output_limit: true }, { confirmed: false }, { group_absent: false }, { survivors: [123] }, { boundary: "unknown" }]) {
    expect(ownedClientCompleted({ ...complete, ...changed })).toBe(false);
  }
});


test.each(["gone", "briefly unknown", "unknown"] as const)("cleanup uses the final group observation after a denied signal: %s", async state => {
  const root = mkdtempSync("/tmp/triage-owned-denied-exit-");
  const originalKill = process.kill;
  let ownedPid = 0, probes = 0;
  const kill = spyOn(process, "kill").mockImplementation((pid, signal) => {
    if (pid === -ownedPid && (signal === "SIGTERM" || signal === 0 && (state === "unknown" || state === "briefly unknown" && probes++ < 2)))
      throw Object.assign(Error("Synthetic denied owned-group signal"), { code: "EPERM" });
    return originalKill.call(process, pid, signal);
  });
  try {
    const result = await runOwnedClient([process.execPath, "-e", "process.exit(0)"],
      { cwd: root, env: { PATH: process.env.PATH ?? "/usr/bin" }, stdout: join(root, "stdout"), stderr: join(root, "stderr"),
        started: pid => { ownedPid = pid; } },
      { timeout_ms: 2000, grace_ms: 50, reap_ms: 1000 });
    expect(result.signals).toContainEqual({ signal: "SIGTERM", accepted: false, error: "EPERM" });
    // Only macOS asks again after a refusal. Linux stops at the first one, so it stays unconfirmed even when a later probe would answer.
    const absent = state === "gone" || state === "briefly unknown" && process.platform === "darwin";
    expect(result).toMatchObject({ exit_code: 0, reaped: true, survivors: [], group_absent: absent, confirmed: absent });
    if (process.platform !== "darwin" && state === "briefly unknown") expect(probes).toBe(1);
  } finally {
    kill.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

test.skipIf(process.platform !== "linux")("Linux stops a detached helper whose marker is missing from the first scan", async () => {
  const root = mkdtempSync("/tmp/triage-owned-rescan-"), marker = `rescan-${crypto.randomUUID()}`;
  const helper = Bun.spawn([process.execPath, "-e", 'console.log("ready"); await Bun.sleep(20_000);'],
    { detached: true, env: { [OWNER_MARKER_VARIABLE]: marker }, stdout: "pipe", stderr: "ignore" });
  const environ = `/proc/${helper.pid}/environ`, read = filesystem.readFileSync;
  let firstRead = true;
  const reading = spyOn(filesystem, "readFileSync").mockImplementation(((...args: Parameters<typeof read>) => {
    // Model an empty environment during exec without racing the kernel.
    if (args[0] === environ && firstRead) { firstRead = false; return ""; }
    return read(...args);
  }) as typeof read);
  const kill = spyOn(process, "kill");
  try {
    const reader = helper.stdout.getReader();
    try { expect(Buffer.from((await reader.read()).value ?? []).toString()).toBe("ready\n"); }
    finally { reader.releaseLock(); }
    expect(read(environ, "latin1").split("\0")).toContain(`${OWNER_MARKER_VARIABLE}=${marker}`);
    const result = await runOwnedClient(["/usr/bin/true"],
      { cwd: root, env: {}, marker, stdout: join(root, "stdout"), stderr: join(root, "stderr") },
      { timeout_ms: 2000, grace_ms: 50, reap_ms: 1000 });
    expect(firstRead).toBe(false);
    expect(result).toMatchObject({ exit_code: 0, group_absent: true, survivors: [], confirmed: true });
    expect(kill).toHaveBeenCalledWith(helper.pid, "SIGTERM");
    await helper.exited;
    expect(helper.signalCode).not.toBeNull();
  } finally {
    reading.mockRestore();
    kill.mockRestore();
    helper.kill("SIGKILL");
    await helper.exited;
    rmSync(root, { recursive: true, force: true });
  }
});

// A Linux host without /proc, on any test host: a fresh process hides it, reports linux and gets a ps of its own.
test("without /proc, Linux finds a marked process through ps, stops it and confirms", async () => {
  const root = mkdtempSync("/tmp/triage-owned-no-proc-"), marker = `no-proc-${crypto.randomUUID()}`;
  const helper = Bun.spawn(["/bin/sleep", "20"], { stdout: "ignore", stderr: "ignore" });
  try {
    writeFileSync(join(root, "ps"), `#!/bin/sh\nkill -0 ${helper.pid} 2>/dev/null && echo "  ${helper.pid} sleep 20 VH_ADLC_OWNED_PROCESS=${marker}"\nexit 0\n`, { mode: 0o700 });
    const script = `const fs = require("node:fs"), exists = fs.existsSync;
      fs.existsSync = path => path !== "/proc/self/environ" && exists(path);
      Object.defineProperty(process, "platform", { value: "linux" });
      const { runOwnedClient } = await import(${JSON.stringify(join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/owned-process.ts"))});
      const result = await runOwnedClient(["/bin/sh", "-c", "exit 0"], { cwd: ${JSON.stringify(root)}, env: {}, marker: ${JSON.stringify(marker)},
        stdout: ${JSON.stringify(join(root, "o"))}, stderr: ${JSON.stringify(join(root, "e"))} }, { timeout_ms: 4000, grace_ms: 200, reap_ms: 1000 });
      console.log(JSON.stringify(result));`;
    const run = Bun.spawn([process.execPath, "-e", script], { env: { ...process.env, PATH: `${root}:/usr/bin:/bin` }, stdout: "pipe", stderr: "inherit" });
    const result = JSON.parse(await new Response(run.stdout).text());
    expect(result).toMatchObject({ exit_code: 0, group_absent: true, survivors: [], confirmed: true });
    expect(result.unattributed).toBeUndefined();
    await Promise.race([helper.exited, Bun.sleep(1000)]);
    expect(helper.signalCode).toBe("SIGTERM");
  } finally { helper.kill("SIGKILL"); rmSync(root, { recursive: true, force: true }); }
});

// On macOS cleanup signals only the client's process group. Whatever else may be the client's is named instead (#186).
const darwin = process.platform === "darwin" ? test : test.skip;
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/** Runs a client that starts `helper` in a session of its own, records its pid and exits. */
async function withDetachedHelper(helper: string[], env: Record<string, string> | undefined,
  check: (pid: number, result: Awaited<ReturnType<typeof runOwnedClient>>) => void) {
  const root = mkdtempSync("/tmp/triage-owned-detached-"), record = join(root, "pid");
  const client = `const child = require("node:child_process").spawn(${JSON.stringify(helper[0])}, ${JSON.stringify(helper.slice(1))},
    { detached: true, stdio: "ignore"${env ? `, env: ${JSON.stringify(env)}` : ""} });
    child.unref(); require("node:fs").writeFileSync(${JSON.stringify(record)}, String(child.pid)); process.exit(0);`;
  let pid = 0;
  try {
    const result = await runOwnedClient([process.execPath, "-e", client], { cwd: root, env: { PATH: "/usr/bin:/bin" },
      stdout: join(root, "stdout"), stderr: join(root, "stderr") }, { timeout_ms: 4000, grace_ms: 50, reap_ms: 500 });
    pid = Number(readFileSync(record, "utf8"));
    expect(result).toMatchObject({ exit_code: 0, reaped: true, group_absent: true });
    check(pid, result);
  } finally {
    if (pid > 0 && alive(pid)) process.kill(pid, "SIGKILL");
    rmSync(root, { recursive: true, force: true });
  }
}
const idle = [process.execPath, "-e", "setTimeout(() => {}, 20_000)"];

for (const [name, helper, env] of [["shows the marker", idle, undefined], ["cleared its marker", idle, {}],
  ["is a system binary", ["/bin/sleep", "20"], undefined]] as const)
  darwin(`macOS cleanup names a surviving detached helper that ${name}, and never stops it`, async () => {
    await withDetachedHelper([...helper], env, (pid, result) => {
      expect(alive(pid)).toBe(true);
      expect(result).toMatchObject({ survivors: [], confirmed: false });
      const [why, program] = name === "shows the marker" ? [name, realpathSync(process.execPath)]
        : name === "cleared its marker" ? ["detached during the run", realpathSync(process.execPath)] : [expect.any(String), "/bin/sleep"];
      expect(result.unattributed).toContainEqual({ pid, program, why });
    });
  });

darwin("macOS cleanup stays unconfirmed when the host refuses the process scan", () => {
  const root = mkdtempSync("/tmp/triage-owned-refused-");
  try {
    const module = join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/owned-process.ts");
    const script = `const { runOwnedClient } = await import(${JSON.stringify(module)});
      const result = await runOwnedClient(["/usr/bin/true"], { cwd: ${JSON.stringify(root)}, env: {}, stdout: ${JSON.stringify(join(root, "o"))},
        stderr: ${JSON.stringify(join(root, "e"))} }, { timeout_ms: 2000, grace_ms: 50, reap_ms: 200 });
      console.log(JSON.stringify(result));`;
    // Only the listing is denied: without its own process information, Bun itself crashes at startup.
    const run = Bun.spawnSync(["/usr/bin/sandbox-exec", "-p", "(version 1)(allow default)(deny process-info-listpids)", process.execPath, "-e", script],
      { env: { ...process.env, BUN_ENABLE_CRASH_REPORTING: "0" } });
    expect(JSON.parse(run.stdout.toString())).toMatchObject({ exit_code: 0, group_absent: true, unattributed: "unavailable", confirmed: false });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

/** Overwrites the argument before the last with zeros, as programs do to hide a secret, then reports and waits. */
const scrub = `const { dlopen, read, toBuffer } = require("bun:ffi");
  const c = dlopen("/usr/lib/libSystem.B.dylib", { _NSGetArgc: { returns: "ptr" }, _NSGetArgv: { returns: "ptr" } }).symbols;
  const at = read.ptr(read.ptr(c._NSGetArgv()) + 8 * (read.i32(c._NSGetArgc()) - 2));
  toBuffer(at, 0, process.argv.at(-2).length).fill(0);
  require("node:fs").writeFileSync(process.env.READY, "ready"); setTimeout(() => {}, 20_000);`;
for (const [name, secret] of [["has the marker in its environment", undefined], ["names the marker in its arguments", ""],
  ["cleared an argument before one that names the marker", "secret"], ["cleared a one-character argument before one that names the marker", "x"]] as const)
  darwin(`a process that ran before the client and ${name} survives, and cleanup names it`, async () => {
    const root = mkdtempSync("/tmp/triage-owned-earlier-"), ready = join(root, "ready"), marker = `earlier-${crypto.randomUUID()}`;
    const entry = `VH_ADLC_OWNED_PROCESS=${marker}`, env = { PATH: "/usr/bin:/bin", READY: ready };
    const bystander = secret === undefined ? Bun.spawn(idle, { env: { ...env, VH_ADLC_OWNED_PROCESS: marker } })
      : Bun.spawn(secret ? [process.execPath, "-e", scrub, secret, entry] : [...idle, entry], { env });
    try {
      for (let i = 0; secret && i < 200 && !existsSync(ready); i++) await Bun.sleep(20);
      expect(existsSync(ready)).toBe(Boolean(secret));
      const result = await runOwnedClient(["/usr/bin/true"], { cwd: root, env: {}, stdout: join(root, "stdout"), stderr: join(root, "stderr"), marker },
        { timeout_ms: 4000, grace_ms: 50, reap_ms: 500 });
      expect(result).toMatchObject({ exit_code: 0, survivors: [], confirmed: false });
      expect(result.unattributed).toContainEqual({ pid: bystander.pid, program: realpathSync(process.execPath), why: "shows the marker" });
      // A signalled child is reaped by now, so its exit would show here.
      await Bun.sleep(100);
      expect([bystander.exitCode, bystander.signalCode]).toEqual([null, null]);
    } finally { bystander.kill("SIGKILL"); rmSync(root, { recursive: true, force: true }); }
  });

darwin("cancellation at startup reaps a direct macOS child whose environment is hidden", async () => {
  const root = mkdtempSync("/tmp/triage-owned-cancel-"), cancellation = new AbortController();
  const spawn = spyOn(Bun, "spawn");
  try {
    // macOS hides the environment of system binaries, including /bin/sleep.
    const result = await runOwnedClient(["/bin/sleep", "5"], {
      cwd: root, env: {}, stdout: join(root, "stdout"), stderr: join(root, "stderr"),
      signal: cancellation.signal, markerOnlyOnShutdown: true,
      started: () => { cancellation.abort("SIGTERM"); },
    }, { timeout_ms: 2000, grace_ms: 200, reap_ms: 500 });
    expect(result).toMatchObject({ cancelled: "SIGTERM", reaped: true, survivors: [] });
  } finally {
    const spawned = spawn.mock.results[0];
    spawn.mockRestore();
    if (spawned?.type === "return") {
      const child = spawned.value;
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      await child.exited;
    }
    rmSync(root, { recursive: true, force: true });
  }
});

test("a process missing from one of two listings is still listed, once", async () => {
  const { listedTwice } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const listings = [[1, 2], [2, 3]];
  expect(listedTwice(() => listings.shift()!)).toEqual([1, 2, 3]);
});

test("a scan counts only when it read every process it listed", async () => {
  const { collectProcesses } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const process = (pid: number) => ({ pid, ppid: 1, unique: BigInt(pid), coalition: 7n });
  // 20 is listed, forks 21 and exits before it is read.
  const listings = [[10, 20], [10, 21]];
  expect(collectProcesses(() => listings.shift()!, pid => pid === 20 ? undefined : process(pid))).toEqual([process(10), process(21)]);
  // 20 is lost once, and the next listing holds a new process with that id.
  let reads = 0;
  expect(collectProcesses(() => [20], pid => reads++ === 0 ? undefined : process(pid))).toEqual([process(20)]);
  // A zombie may have forked just before it exited, so it needs one more round and then no longer counts.
  let rounds = 0;
  expect(collectProcesses(() => { rounds++; return [10, 30]; }, pid => pid === 30 ? "zombie" : process(pid))).toEqual([process(10)]);
  expect(rounds).toBe(2);
  expect(collectProcesses(() => [20], () => undefined)).toBeUndefined();
});

test("a process that exits between its two reads makes the round incomplete, and one that hides its marker does not", async () => {
  const { collectProcesses, withMarker } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const facts = (pid: number) => ({ pid, ppid: 1, unique: BigInt(pid), coalition: 7n });
  // 20 forks 21 and exits as soon as either of its reads is done; no read of 20 can succeed after that.
  const gone = new Set<number>();
  const once = <T>(pid: number, value: T) => { if (gone.has(pid)) return undefined; if (pid === 20) gone.add(pid); return value; };
  const read = withMarker(pid => once(pid, false) ?? false, pid => once(pid, facts(pid)));
  expect(collectProcesses(() => gone.has(20) ? [10, 21] : [10, 20], read)).toEqual([{ ...facts(10), marked: false }, { ...facts(21), marked: false }]);
  // The marker can't be read, but the process is still there: hidden, or another user's.
  let rounds = 0;
  expect(collectProcesses(() => { rounds++; return [10]; }, withMarker(() => false, facts))).toEqual([{ ...facts(10), marked: false }]);
  expect(rounds).toBe(1);
});

test("a process is a suspect when it shows the marker, is new and detached in this coalition, or can't be read", async () => {
  const { suspectsAmong } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const self = { pid: 10, ppid: 5, unique: 100n, coalition: 7n }, stray = { pid: 20, ppid: 1, unique: 201n, coalition: 7n };
  const scan = (other: Parameters<typeof suspectsAmong>[0][number]) => suspectsAmong([{ ...self, marked: true }, other], self, 200n);
  const detached = [{ pid: 20, why: "detached during the run" as const }];
  expect(scan(stray)).toEqual(detached);
  expect(scan({ ...stray, unique: 200n })).toEqual([]);
  expect(scan({ ...stray, coalition: 8n })).toEqual([]);
  expect(scan({ ...stray, ppid: 10 })).toEqual([]);
  // Its parent exited while the scan ran.
  expect(scan({ ...stray, ppid: 19 })).toEqual(detached);
  expect(scan({ pid: 20, unreadable: true })).toEqual([{ pid: 20, why: "not described by the system" }]);
  // The marker counts whatever the age, coalition and parent.
  expect(scan({ pid: 20, ppid: 10, unique: 1n, coalition: 8n, marked: true })).toEqual([{ pid: 20, why: "shows the marker" }]);
});

test("only a complete last scan that names nothing clears cleanup, and a failed scan is final", async () => {
  const { settledSuspects } = await import("../../../plugins/vh-adlc/scripts/triage/owned-process");
  const five = { pid: 5, program: "/bin/x", why: "shows the marker" as const };
  const settle = (scans: ((typeof five)[] | "unavailable")[], wait = 5000) => settledSuspects(() => scans.shift()!, Date.now() + wait);
  expect(await settle([[five], []])).toEqual([]);
  expect(await settle([[five], "unavailable", []])).toBe("unavailable");
  expect(await settle([[five], []], -1)).toEqual([five]);
  // The window passes while it waits for the next scan.
  expect(await settle([[five], []], 5)).toEqual([five]);
});
