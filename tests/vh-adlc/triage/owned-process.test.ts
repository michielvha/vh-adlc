import{test,expect,spyOn}from"bun:test";
import{existsSync,mkdtempSync,readFileSync,rmSync}from"node:fs";
import{join}from"node:path";
import{runOwnedClient}from"../../../plugins/vh-adlc/scripts/triage/owned-process";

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
    expect(result).toMatchObject({ exit_code: 0, reaped: true, survivors: [], group_absent: state !== "unknown", confirmed: state !== "unknown" });
  } finally {
    kill.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});

// macOS hides the environment of its own binaries, so the marker alone cannot show that nothing survived (#186).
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

darwin("macOS cleanup finds and stops a detached helper whose marker is readable", async () => {
  await withDetachedHelper(idle, undefined, (pid, result) => {
    expect(alive(pid)).toBe(false);
    expect(result).toMatchObject({ survivors: [], confirmed: true });
  });
});

darwin("macOS cleanup stays unconfirmed while a detached helper that cleared its marker survives", async () => {
  await withDetachedHelper(idle, {}, (pid, result) => {
    expect(alive(pid)).toBe(true);
    expect(result.confirmed).toBe(false);
    expect(result.unattributed).toContain(pid);
  });
});

darwin("macOS cleanup confirms a detached system binary only when it is gone", async () => {
  await withDetachedHelper(["/bin/sleep", "20"], undefined, (pid, result) => {
    // Most Macs hide this process's environment, so it survives; GitHub's runner shows it, so it is stopped.
    const survived = alive(pid);
    expect(result.confirmed).toBe(!survived);
    expect(result.unattributed ?? []).toEqual(survived ? expect.arrayContaining([pid]) : []);
  });
});

darwin("macOS cleanup stays unconfirmed when the host refuses the process scan", () => {
  const root = mkdtempSync("/tmp/triage-owned-refused-");
  try {
    const module = join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/owned-process.ts");
    const script = `const { runOwnedClient } = await import(${JSON.stringify(module)});
      const result = await runOwnedClient(["/usr/bin/true"], { cwd: ${JSON.stringify(root)}, env: {}, stdout: ${JSON.stringify(join(root, "o"))},
        stderr: ${JSON.stringify(join(root, "e"))} }, { timeout_ms: 2000, grace_ms: 50, reap_ms: 200 });
      const { processesWithEnvironment } = await import(${JSON.stringify(join(import.meta.dir, "../../../plugins/vh-adlc/scripts/triage/macos-processes.ts"))});
      console.log(JSON.stringify({ ...result, marker_scan: processesWithEnvironment("X=1") ?? "unavailable" }));`;
    // Only the listing is denied: without its own process information, Bun itself crashes at startup.
    const run = Bun.spawnSync(["/usr/bin/sandbox-exec", "-p", "(version 1)(allow default)(deny process-info-listpids)", process.execPath, "-e", script],
      { env: { ...process.env, BUN_ENABLE_CRASH_REPORTING: "0" } });
    expect(JSON.parse(run.stdout.toString())).toMatchObject({ exit_code: 0, group_absent: true, unattributed: "unavailable", confirmed: false, marker_scan: "unavailable" });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

darwin("a process that only names the marker in its arguments is not the client's", async () => {
  const { OWNER_MARKER_VARIABLE, markedProcesses } = await import("../../../plugins/vh-adlc/scripts/triage/owned-process");
  const marker = `arguments-${crypto.randomUUID()}`, entry = `${OWNER_MARKER_VARIABLE}=${marker}`;
  const env = { PATH: "/usr/bin:/bin" }, children = [Bun.spawn([...idle, entry], { env }), Bun.spawn(idle, { env: { ...env, [OWNER_MARKER_VARIABLE]: marker } })];
  try { expect(markedProcesses(marker)).toEqual([children[1]!.pid]); } finally { for (const child of children) child.kill("SIGKILL"); }
});

darwin("an unrelated process that names the run's marker in its arguments survives the cleanup", async () => {
  const root = mkdtempSync("/tmp/triage-owned-bystander-"), marker = `bystander-${crypto.randomUUID()}`;
  const bystander = Bun.spawn([...idle, `VH_ADLC_OWNED_PROCESS=${marker}`], { env: { PATH: "/usr/bin:/bin" } });
  try {
    const result = await runOwnedClient(["/usr/bin/true"], { cwd: root, env: {}, stdout: join(root, "stdout"), stderr: join(root, "stderr"), marker },
      { timeout_ms: 4000, grace_ms: 50, reap_ms: 500 });
    expect(result).toMatchObject({ exit_code: 0, survivors: [], confirmed: true });
    // A signalled child is reaped by now, so its exit would show here.
    await Bun.sleep(100);
    expect([bystander.exitCode, bystander.signalCode]).toEqual([null, null]);
  } finally { bystander.kill("SIGKILL"); rmSync(root, { recursive: true, force: true }); }
});

/** Overwrites the argument before the last with zeros, as programs do to hide a secret, then reports and waits. */
const scrub = `const { dlopen, read, toBuffer } = require("bun:ffi");
  const c = dlopen("/usr/lib/libSystem.B.dylib", { _NSGetArgc: { returns: "ptr" }, _NSGetArgv: { returns: "ptr" } }).symbols;
  const at = read.ptr(read.ptr(c._NSGetArgv()) + 8 * (read.i32(c._NSGetArgc()) - 2));
  toBuffer(at, 0, process.argv.at(-2).length).fill(0);
  require("node:fs").writeFileSync(process.env.READY, "ready"); setTimeout(() => {}, 20_000);`;
for (const [name, secret] of [["has the marker in its environment", undefined],
  ["cleared an argument before one that names the marker", "secret"], ["cleared a one-character argument before one that names the marker", "x"]] as const)
darwin(`a process that ran before the client and ${name} is never signalled`, async () => {
  const root = mkdtempSync("/tmp/triage-owned-earlier-"), ready = join(root, "ready"), marker = `earlier-${crypto.randomUUID()}`;
  const entry = `VH_ADLC_OWNED_PROCESS=${marker}`, env = { PATH: "/usr/bin:/bin", READY: ready };
  const bystander = secret === undefined ? Bun.spawn(idle, { env: { ...env, VH_ADLC_OWNED_PROCESS: marker } })
    : Bun.spawn([process.execPath, "-e", scrub, secret, entry], { env });
  try {
    for (let i = 0; secret !== undefined && i < 200 && !existsSync(ready); i++) await Bun.sleep(20);
    expect(existsSync(ready)).toBe(secret !== undefined);
    const result = await runOwnedClient(["/usr/bin/true"], { cwd: root, env: {}, stdout: join(root, "stdout"), stderr: join(root, "stderr"), marker },
      { timeout_ms: 4000, grace_ms: 50, reap_ms: 500 });
    expect(result).toMatchObject({ exit_code: 0, survivors: [], confirmed: true });
    await Bun.sleep(100);
    expect([bystander.exitCode, bystander.signalCode]).toEqual([null, null]);
  } finally { bystander.kill("SIGKILL"); rmSync(root, { recursive: true, force: true }); }
});

test("arguments are never read as environment when a process cleared one or the count is negative", async () => {
  const { environmentOf } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const reply = (count: number, text: string) => { const head = Buffer.alloc(4); head.writeInt32LE(count); return Buffer.concat([head, Buffer.from(text)]); };
  expect(environmentOf(reply(2, "/bin/x\0\0\0x\0MARK=1\0A=1\0B=2\0"))).toEqual(["A=1", "B=2"]);
  // An empty argument is an ordinary one.
  expect(environmentOf(reply(3, "/bin/x\0\0x\0\0MARK=1\0A=1\0"))).toEqual(["A=1"]);
  // A process that overwrites "secret" with zeros leaves seven empty strings where one argument was.
  expect(environmentOf(reply(3, `/bin/x\0\0x\0${"\0".repeat(7)}MARK=1\0A=1\0`))).toEqual([]);
  expect(environmentOf(reply(-1, "/bin/x\0\0x\0MARK=1\0A=1\0"))).toEqual([]);
});

test("a process that exits during the scan leads to another listing, so its child is seen", async () => {
  const { collectProcesses } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const known = new Map([[10, { pid: 10, ppid: 5, unique: 100n, coalition: 7n }], [21, { pid: 21, ppid: 1, unique: 202n, coalition: 7n }]]);
  // 20 is listed, forks 21 and exits before it is read.
  const listings = [[10, 20], [10, 21]];
  expect(collectProcesses(() => listings.shift()!, pid => known.get(pid))).toEqual([...known.values()]);
  let next = 100;
  expect(collectProcesses(() => [next++], () => undefined)).toBeUndefined();
});

test("a process counts as unattributed only when it is new, detached and from this coalition, or unreadable", async () => {
  const { clientProcessesAmong } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const self = { pid: 10, ppid: 5, unique: 100n, coalition: 7n };
  const scan = (...others: Parameters<typeof clientProcessesAmong>[0]) => clientProcessesAmong([self, ...others], self, 200n, () => false).unattributed;
  const stray = { pid: 20, ppid: 1, unique: 201n, coalition: 7n };
  expect(scan(stray)).toEqual([20]);
  expect(scan({ ...stray, unique: 200n })).toEqual([]);
  expect(scan({ ...stray, coalition: 8n })).toEqual([]);
  expect(scan({ ...stray, ppid: 10 })).toEqual([]);
  // Its parent exited while the scan ran.
  expect(scan({ ...stray, ppid: 19 })).toEqual([20]);
  expect(scan({ pid: 21, unreadable: true })).toEqual([21]);
});

test("cleanup may stop a marked process only when it is new and in this coalition, and reports one elsewhere", async () => {
  const { clientProcessesAmong } = await import("../../../plugins/vh-adlc/scripts/triage/macos-processes");
  const self = { pid: 10, ppid: 5, unique: 100n, coalition: 7n }, child = { pid: 20, ppid: 10, unique: 201n, coalition: 7n };
  const scan = (other: Parameters<typeof clientProcessesAmong>[0][number]) => clientProcessesAmong([self, other], self, 200n, () => true);
  expect(scan(child)).toEqual({ marked: [20], unattributed: [] });
  expect(scan({ ...child, unique: 200n })).toEqual({ marked: [], unattributed: [] });
  expect(scan({ ...child, coalition: 8n })).toEqual({ marked: [], unattributed: [20] });
  expect(scan({ pid: 20, unreadable: true })).toEqual({ marked: [], unattributed: [20] });
});
