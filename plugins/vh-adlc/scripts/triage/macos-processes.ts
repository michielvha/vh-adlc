// Which running processes may be left over from an owned client on macOS, for its cleanup (owned-process.ts).
// Suspects are for reporting. Shutdown uses the direct child handle separately.
//
// The kernel hides the environment of Apple's own binaries, such as /bin/sh and /bin/sleep, so a missing
// owner marker proves nothing there. Two other facts survive a detach, an exec and a cleared environment:
// a process keeps the coalition of the process that forked it, and a process's unique id is higher than
// that of every process created before it. Only launchd puts a process in another coalition.
import { dlopen, FFIType, ptr } from "bun:ffi";

// From <sys/proc_info.h> and <sys/sysctl.h>.
const PROC_PIDT_SHORTBSDINFO = 13, PROC_PIDUNIQIDENTIFIERINFO = 17, PROC_PIDCOALITIONINFO = 20;
const INCLUDE_ZOMBIES = 1, SZOMB = 5, CTL_KERN = 1, KERN_PROCARGS2 = 49, ARGUMENTS_LIMIT = 1024 * 1024, PID_LIMIT = 100_000;

export type ProcessFacts = { pid: number; ppid: number; unique: bigint; coalition: bigint; /** Set by withMarker. */ marked?: boolean };
/** A process that is running but whose facts the kernel did not give. */
export type UnreadableProcess = { pid: number; unreadable: true };
type Reading = ProcessFacts | UnreadableProcess | "zombie" | undefined;
export type ProcessScan = (ProcessFacts | UnreadableProcess)[];
/** `program` is the executable's path, never its arguments, which can hold secrets. */
export type Suspect = { pid: number; program: string; why: "shows the marker" | "detached during the run" | "not described by the system" };

function open() {
  return dlopen("/usr/lib/libSystem.B.dylib", {
    proc_listallpids: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    proc_pidinfo: { args: [FFIType.i32, FFIType.i32, FFIType.u64, FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    proc_pidpath: { args: [FFIType.i32, FFIType.ptr, FFIType.u32], returns: FFIType.i32 },
    sysctl: { args: [FFIType.ptr, FFIType.u32, FFIType.ptr, FFIType.ptr, FFIType.ptr, FFIType.u64], returns: FFIType.i32 },
  }).symbols;
}
let library: ReturnType<typeof open> | undefined;
const system = () => library ??= open();

function listProcessIds(): number[] {
  const pids = new Int32Array(PID_LIMIT), count = system().proc_listallpids(ptr(pids), pids.byteLength);
  if (count <= 0 || count >= PID_LIMIT) throw Error("the process list is unavailable or incomplete");
  return [...pids.subarray(0, count)].filter(pid => pid > 0);
}
/** Two listings in one. The kernel can cut a listing short, without an error, when many processes start while it is taken. */
export function listedTwice(list: () => number[]): number[] { return [...new Set([...list(), ...list()])]; }
const processIds = () => listedTwice(listProcessIds);
function information(pid: number, flavor: number, size: number, argument = 0): Buffer | undefined {
  const buffer = Buffer.alloc(size);
  return system().proc_pidinfo(pid, flavor, argument, ptr(buffer), size) === size ? buffer : undefined;
}
function gone(pid: number): boolean {
  try { process.kill(pid, 0); return false; } catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
}
/** The facts of one process, "zombie" when it has exited but still has an id, or undefined when it is gone. */
function facts(pid: number): Reading {
  const short = information(pid, PROC_PIDT_SHORTBSDINFO, 64, INCLUDE_ZOMBIES);
  if (short?.readUInt32LE(12) === SZOMB) return "zombie";
  const unique = information(pid, PROC_PIDUNIQIDENTIFIERINFO, 56), coalition = information(pid, PROC_PIDCOALITIONINFO, 40);
  if (short && unique && coalition)
    return { pid, ppid: short.readUInt32LE(4), unique: unique.readBigUInt64LE(16), coalition: coalition.readBigUInt64LE(0) };
  return gone(pid) ? undefined : { pid, unreadable: true };
}

/**
 * Reads a process's marker, then its facts. The kernel gives the same answer for the marker of a process that has
 * exited and of one that hides it, such as Apple's own binaries and other users' processes. The facts tell them
 * apart: they can still be read when the marker was only hidden, and a process that is gone by then is lost to
 * the round.
 */
export function withMarker(showsMarker: (pid: number) => boolean, read: (pid: number) => Reading): (pid: number) => Reading {
  return pid => {
    const marked = showsMarker(pid), reading = read(pid);
    return typeof reading === "object" && !("unreadable" in reading) ? { ...reading, marked } : reading;
  };
}

/**
 * Every running process, from one round that read all it listed. A process that exits before it is read may have
 * forked a child after the listing, so such a round is thrown away and taken again; undefined when none succeeds.
 * A zombie forks nothing, so one that was a zombie in the round before is no loss.
 */
export function collectProcesses(list: () => number[], read: (pid: number) => Reading): ProcessScan | undefined {
  let before = new Set<number>();
  for (let round = 0; round < 20; round++) {
    const scan: ProcessScan = [], zombies = new Set<number>();
    let lost = false;
    for (const pid of list()) {
      const entry = read(pid);
      if (entry === "zombie") zombies.add(pid);
      else if (entry) scan.push(entry);
      if (!entry || entry === "zombie" && !before.has(pid)) lost = true;
    }
    if (!lost) return scan;
    before = zombies;
  }
  return undefined;
}
/** Every running process, or undefined when this host does not let this process look. */
function scanProcesses(read = facts): { self: ProcessFacts; scan: ProcessScan } | undefined {
  try {
    const scan = collectProcesses(processIds, read), self = scan?.find(entry => entry.pid === process.pid);
    return scan && self && !("unreadable" in self) ? { self, scan } : undefined;
  } catch { return undefined; }
}

/** The highest unique id seen in use. A process created later has a higher one. */
export function newestProcess(): bigint | undefined {
  const found = scanProcesses();
  return found?.scan.reduce((newest, entry) => !("unreadable" in entry) && entry.unique > newest ? entry.unique : newest, 0n);
}

/**
 * The processes that may be left over from a client started after `since`: any that shows its marker, whatever its
 * age, parent or coalition; any in this process's coalition that started since and lost its parent; and any the
 * kernel would not describe. Others can match too, such as a process another program in the same coalition
 * detached meanwhile.
 */
export function suspectsAmong(scan: ProcessScan, self: ProcessFacts, since: bigint): Omit<Suspect, "program">[] {
  const running = new Set(scan.map(entry => entry.pid));
  const suspects: Omit<Suspect, "program">[] = [];
  for (const entry of scan) {
    const { pid } = entry;
    if (pid === self.pid) continue;
    if ("unreadable" in entry) suspects.push({ pid, why: "not described by the system" });
    else if (entry.marked) suspects.push({ pid, why: "shows the marker" });
    else if (entry.unique > since && entry.coalition === self.coalition && (entry.ppid === 1 || !running.has(entry.ppid)))
      suspects.push({ pid, why: "detached during the run" });
  }
  return suspects;
}
function programOf(pid: number): string {
  const path = Buffer.alloc(4096), length = system().proc_pidpath(pid, ptr(path), path.length);
  return length > 0 ? path.toString("utf8", 0, length) : "unknown program";
}
function processArguments() {
  const buffer = Buffer.alloc(ARGUMENTS_LIMIT), size = new BigUint64Array(1);
  return (pid: number) => {
    const name = new Int32Array([CTL_KERN, KERN_PROCARGS2, pid]);
    size[0] = BigInt(buffer.length);
    if (system().sysctl(ptr(name), name.length, ptr(buffer), ptr(size), null, 0) === 0)
      return buffer.subarray(0, Number(size[0]));
  };
}

/** The same for this host; undefined when its processes can't be listed. */
export function suspectProcesses(marker: string, since: bigint): Suspect[] | undefined {
  const read = processArguments();
  // A marker anywhere in the reply is enough to report a suspect.
  const found = scanProcesses(withMarker(pid => read(pid)?.includes(marker) ?? false, facts));
  return found && suspectsAmong(found.scan, found.self, since).map(({ pid, why }) => ({ pid, program: programOf(pid), why }));
}
