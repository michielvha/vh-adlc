// What the macOS kernel tells about running processes, for the owned-process cleanup (owned-process.ts).
//
// The kernel hides the environment of Apple's own binaries, such as /bin/sh and /bin/sleep, so a missing
// owner marker proves nothing there. Two other facts survive a detach, an exec and a cleared environment:
// a process keeps the coalition of the process that forked it, and a process's unique id is higher than
// that of every process created before it. Only launchd puts a process in another coalition.
import { dlopen, FFIType, ptr } from "bun:ffi";

// From <sys/proc_info.h> and <sys/sysctl.h>.
const PROC_PIDT_SHORTBSDINFO = 13, PROC_PIDUNIQIDENTIFIERINFO = 17, PROC_PIDCOALITIONINFO = 20;
const INCLUDE_ZOMBIES = 1, SZOMB = 5, CTL_KERN = 1, KERN_PROCARGS2 = 49, ARGUMENTS_LIMIT = 1024 * 1024, PID_LIMIT = 100_000;

export type ProcessFacts = { pid: number; ppid: number; unique: bigint; coalition: bigint };
/** A process that is running but whose facts the kernel did not give. */
export type UnreadableProcess = { pid: number; unreadable: true };
export type ProcessScan = (ProcessFacts | UnreadableProcess)[];

function open() {
  return dlopen("/usr/lib/libSystem.B.dylib", {
    proc_listallpids: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    proc_pidinfo: { args: [FFIType.i32, FFIType.i32, FFIType.u64, FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    sysctl: { args: [FFIType.ptr, FFIType.u32, FFIType.ptr, FFIType.ptr, FFIType.ptr, FFIType.u64], returns: FFIType.i32 },
  }).symbols;
}
let library: ReturnType<typeof open> | undefined;
const system = () => library ??= open();

function processIds(): number[] {
  const pids = new Int32Array(PID_LIMIT), count = system().proc_listallpids(ptr(pids), pids.byteLength);
  if (count <= 0 || count >= PID_LIMIT) throw Error("the process list is unavailable or incomplete");
  return [...pids.subarray(0, count)].filter(pid => pid > 0);
}
function information(pid: number, flavor: number, size: number, argument = 0): Buffer | undefined {
  const buffer = Buffer.alloc(size);
  return system().proc_pidinfo(pid, flavor, argument, ptr(buffer), size) === size ? buffer : undefined;
}
function gone(pid: number): boolean {
  try { process.kill(pid, 0); return false; } catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
}
/** The facts of one process, or undefined when it has exited. */
function facts(pid: number): ProcessFacts | UnreadableProcess | undefined {
  const short = information(pid, PROC_PIDT_SHORTBSDINFO, 64, INCLUDE_ZOMBIES);
  if (short?.readUInt32LE(12) === SZOMB) return undefined;
  const unique = information(pid, PROC_PIDUNIQIDENTIFIERINFO, 56), coalition = information(pid, PROC_PIDCOALITIONINFO, 40);
  if (short && unique && coalition)
    return { pid, ppid: short.readUInt32LE(4), unique: unique.readBigUInt64LE(16), coalition: coalition.readBigUInt64LE(0) };
  return gone(pid) ? undefined : { pid, unreadable: true };
}

/**
 * Every running process. One that exits before it is read may have forked a child after the listing, so the
 * list is taken again until no newly listed process is lost; undefined when that never settles.
 */
export function collectProcesses(list: () => number[], read: typeof facts): ProcessScan | undefined {
  const seen = new Set<number>(), scan: ProcessScan = [];
  for (let round = 0; round < 20; round++) {
    let lost = false;
    for (const pid of list()) {
      if (seen.has(pid)) continue;
      seen.add(pid);
      const entry = read(pid);
      if (entry) scan.push(entry); else lost = true;
    }
    if (!lost) return scan;
  }
  return undefined;
}
/** Every running process, or undefined when this host does not let this process look. */
function scanProcesses(): { self: ProcessFacts; scan: ProcessScan } | undefined {
  try {
    const scan = collectProcesses(processIds, facts), self = scan?.find(entry => entry.pid === process.pid);
    return scan && self && !("unreadable" in self) ? { self, scan } : undefined;
  } catch { return undefined; }
}

/** The highest unique id in use. A process created later has a higher one. */
export function newestProcess(): bigint | undefined {
  const found = scanProcesses();
  return found?.scan.reduce((newest, entry) => !("unreadable" in entry) && entry.unique > newest ? entry.unique : newest, 0n);
}

/**
 * The processes that may have outlived a client started after `since`: detached ones in this process's
 * coalition whose parent is gone, and ones the kernel would not describe. A process another program in the
 * same coalition detached meanwhile is listed too, because nothing tells the two apart.
 */
export function unattributedAmong(scan: ProcessScan, self: ProcessFacts, since: bigint): number[] {
  const running = new Set(scan.map(entry => entry.pid));
  return scan.filter(entry => "unreadable" in entry
    || entry.unique > since && entry.coalition === self.coalition && (entry.ppid === 1 || !running.has(entry.ppid))).map(entry => entry.pid);
}
export function unattributedProcesses(since: bigint | undefined): number[] | undefined {
  const found = since === undefined ? undefined : scanProcesses();
  return found && unattributedAmong(found.scan, found.self, since!);
}

/**
 * The environment in a KERN_PROCARGS2 reply: the argument count, the executable's path, padding, the
 * arguments, then the environment. An empty first argument looks like padding, which can only hide an entry.
 */
function environmentOf(reply: Buffer): string[] {
  const strings = reply.toString("latin1", 4).split("\0");
  let first = 1;
  while (first < strings.length && strings[first] === "") first++;
  return strings.slice(first + reply.readInt32LE(0));
}
/**
 * Process ids whose readable environment holds `entry`, other than this process; undefined when the processes
 * can't be listed. A process whose environment can't be read is left out: that is normal for other users'
 * processes, and unattributedProcesses reports one that may be the client's.
 */
export function processesWithEnvironment(entry: string): number[] | undefined {
  const buffer = Buffer.alloc(ARGUMENTS_LIMIT);
  try {
    return processIds().filter(pid => {
      if (pid === process.pid) return false;
      const name = new Int32Array([CTL_KERN, KERN_PROCARGS2, pid]), size = new BigUint64Array([BigInt(buffer.length)]);
      return system().sysctl(ptr(name), name.length, ptr(buffer), ptr(size), null, 0) === 0
        && size[0]! > 4n && environmentOf(buffer.subarray(0, Number(size[0]))).includes(entry);
    });
  } catch { return undefined; }
}
