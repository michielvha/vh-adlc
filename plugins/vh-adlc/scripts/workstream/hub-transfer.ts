import { CString, dlopen, read as ffiRead } from "bun:ffi";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, constants, fstatSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, normalize } from "node:path";
import { maxHubReportBytes, validateHubReport, type HubReport } from "./ledger";

export type Preparation = Pick<HubReport, "workspaceId" | "workstreamId" | "source"> & {
  enabled: boolean;
  ownerUid: number;
  harnessUid: number;
  exchangeRoot: string;
};

const fileFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
const searchOnly = 0x40000000; // Darwin O_EXEC, used with O_DIRECTORY for O_SEARCH.
const directoryFlags = searchOnly | constants.O_DIRECTORY | constants.O_NOFOLLOW;
// acl_to_text uses the file aliases read and execute for directory list and search.
const directoryRights = ["read", "execute", "readattr", "readextattr", "readsecurity"];
const fileRights = ["read", "readattr", "readextattr", "readsecurity"];
const closeOnExec = 0x01000000; // O_CLOEXEC for the openat descriptors created below.
const aclTypeExtended = 0x100;
const enoent = 2;

let library: ReturnType<typeof loadDarwin>;

function loadDarwin() {
  if (process.platform !== "darwin") throw new Error("Report exchange requires macOS");
  return dlopen("/usr/lib/libSystem.B.dylib", {
    openat: { args: ["i32", "ptr", "i32", "i32"], returns: "i32" },
    __error: { args: [], returns: "ptr" },
    acl_get_fd_np: { args: ["i32", "i32"], returns: "ptr" },
    acl_get_link_np: { args: ["ptr", "i32"], returns: "ptr" },
    acl_to_text: { args: ["ptr", "ptr"], returns: "ptr" },
    acl_free: { args: ["ptr"], returns: "i32" },
  }).symbols;
}

function darwin() {
  return library ??= loadDarwin();
}

function openAt(parent: number, name: string, flags: number, optional = false) {
  const { openat, __error } = darwin();
  const fd = openat(parent, Buffer.from(name + "\0"), flags | closeOnExec, 0);
  if (fd >= 0) return fd;
  if (optional && ffiRead.i32(__error()!) === enoent) return undefined;
  throw new Error("Could not safely open report exchange entry");
}

function aclEntries(fd: number | string) {
  const { acl_get_fd_np, acl_get_link_np, acl_to_text, acl_free, __error } = darwin();
  const acl = typeof fd === "number" ? acl_get_fd_np(fd, aclTypeExtended)
    : acl_get_link_np(Buffer.from(fd + "\0"), aclTypeExtended);
  if (!acl) {
    if (ffiRead.i32(__error()!) === enoent) return [];
    throw new Error("Could not inspect exchange ACL");
  }
  try {
    const value = acl_to_text(acl, null);
    if (!value) throw new Error("Could not read exchange ACL");
    try {
      const [version, ...entries] = new CString(value).toString().trimEnd().split("\n");
      if (version !== "!#acl 1") throw new Error("Unrecognized exchange ACL");
      return entries;
    } finally { acl_free(value); }
  } finally { acl_free(acl); }
}

function inspectAcl(fd: number | string, uids: number[], rights: string[]) {
  for (const entry of aclEntries(fd)) {
    const [kind, _uuid, _name, uid, flags, permissions, extra] = entry.split(":");
    const [action, ...inheritance] = (flags ?? "").split(",");
    if (extra !== undefined || !permissions) throw new Error("Unrecognized exchange ACL entry");
    if (action === "deny") continue;
    if (action !== "allow" || kind !== "user" || !/^\d+$/.test(uid) || !uids.includes(Number(uid)) ||
        inheritance.some((flag) => flag !== "inherited") ||
        permissions.split(",").some((right) => !rights.includes(right))) {
      throw new Error("Exchange ACL grants unexpected access");
    }
  }
}

function parts(path: string) {
  if (!isAbsolute(path) || path !== normalize(path) || path.endsWith("/") || /[\x00-\x1f\x7f]/.test(path)) {
    throw new Error("Use a normalized, absolute physical path");
  }
  return path.slice(1).split("/");
}

function inspectAncestor(fd: number, path: string, uids: number[], readers: number[]) {
  const stat = fstatSync(fd);
  const stickyTemp = path === "/private/tmp" && stat.uid === 0 && (stat.mode & 0o1000) !== 0;
  if (![0, ...uids].includes(stat.uid) || ((stat.mode & 0o022) && !stickyTemp)) {
    throw new Error("Exchange path has a replaceable ancestor");
  }
  inspectAcl(fd, readers, directoryRights);
}

function fromDirectory<T>(path: string, uids: number[] | undefined, use: (fd: number) => T, readers = uids): T {
  const names = path === "/" ? [] : parts(path);
  let fd = openSync("/", directoryFlags);
  let at = "";
  try {
    for (const name of names) {
      if (uids && readers) inspectAncestor(fd, at || "/", uids, readers);
      const next = openAt(fd, name, directoryFlags)!;
      closeSync(fd);
      fd = next;
      at += "/" + name;
    }
    return use(fd);
  } finally { closeSync(fd); }
}

function inspectPrivate(fd: number, kind: "file" | "directory", owner: number, reader: number) {
  const stat = fstatSync(fd);
  if (stat.uid !== owner || (stat.mode & 0o077) !== 0 ||
      (kind === "file" ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())) {
    throw new Error("Unexpected ownership, permissions or type in report exchange");
  }
  inspectAcl(fd, [owner, reader], kind === "file" ? fileRights : directoryRights);
}

function readBounded(fd: number, limit: number) {
  const bytes = Buffer.alloc(limit + 1);
  let length = 0;
  for (;;) {
    const count = readSync(fd, bytes, length, Math.min(16384, bytes.length - length), null);
    if (!count) return bytes.subarray(0, length);
    length += count;
    if (length > limit) throw new Error("Exchange file exceeds its limit");
  }
}

const utf8 = new TextDecoder("utf-8", { fatal: true });
const sha256 = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");

const preparationKeys = ["enabled", "ownerUid", "harnessUid", "workspaceId", "workstreamId", "source", "exchangeRoot"];

function parsePreparation(raw: string, path: string): Preparation {
  if (!path.endsWith(".yaml")) return JSON.parse(raw);
  const entries = new Map<string, unknown>();
  for (const line of raw.split(/\r?\n/)) {
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    const key = line.match(/^([A-Za-z][A-Za-z0-9]*) *:/)?.[1];
    if (!key || !preparationKeys.includes(key) || entries.has(key)) throw new Error("Invalid preparation record");
    const entry = Bun.YAML.parse(line) as Record<string, unknown> | null;
    if (!entry || !Object.hasOwn(entry, key)) throw new Error("Invalid preparation record");
    entries.set(key, entry[key]);
  }
  return Object.fromEntries(entries) as Preparation;
}

export function readPreparation(path: string): Preparation | undefined {
  parts(path);
  // Inspect the opened config before trusting the UIDs it declares, then recheck its
  // ancestry using only the verified owner's authority. The fd remains fixed.
  const current = process.getuid!();
  return fromDirectory(dirname(path), undefined, (directory) => {
    const fd = openAt(directory, basename(path), fileFlags, true);
    if (fd === undefined) return undefined;
    try {
      const stat = fstatSync(fd);
      if (!stat.isFile() || stat.nlink !== 1 || (stat.mode & 0o077) !== 0) throw new Error("Unsafe preparation record");
      const record = parsePreparation(utf8.decode(readBounded(fd, 8192)), path);
      if (!record || typeof record.enabled !== "boolean" || !Number.isSafeInteger(record.ownerUid) ||
          !Number.isSafeInteger(record.harnessUid) || record.ownerUid <= 0 || record.harnessUid <= 0 ||
          current !== record.ownerUid && current !== record.harnessUid || stat.uid !== record.ownerUid ||
          !["workspaceId", "workstreamId", "source", "exchangeRoot"].every((key) =>
            typeof record[key as keyof Preparation] === "string" && record[key as keyof Preparation]) ||
          Object.keys(record).some((key) => !preparationKeys.includes(key))) throw new Error("Invalid preparation record");
      parts(record.exchangeRoot);
      inspectPrivate(fd, "file", record.ownerUid, record.harnessUid);
      const opened = fstatSync(directory);
      fromDirectory(dirname(path), [record.ownerUid], (checked) => {
        const parent = fstatSync(checked);
        if (opened.dev !== parent.dev || opened.ino !== parent.ino ||
            ![0, record.ownerUid].includes(parent.uid) || (parent.mode & 0o022) !== 0) {
          throw new Error("Preparation record has an unsafe parent");
        }
        inspectAcl(checked, [record.ownerUid, record.harnessUid], directoryRights);
      }, [record.ownerUid, record.harnessUid]);
      return record;
    } finally { closeSync(fd); }
  });
}

function grantReader(path: string, settings: Preparation, kind: "file" | "directory") {
  if (settings.ownerUid === settings.harnessUid) return;
  const account = Bun.spawnSync(["/usr/bin/id", "-nu", String(settings.ownerUid)], { stderr: "pipe" });
  const name = account.stdout.toString().trim();
  if (account.exitCode || !/^[a-zA-Z0-9_.-]+$/.test(name)) throw new Error("Could not resolve exchange reader");
  const permissions = (kind === "file" ? fileRights : directoryRights).join(",");
  const chmod = Bun.spawnSync(["/bin/chmod", "+a", `user:${name} allow ${permissions}`, path], {
    stdout: "pipe", stderr: "pipe",
  });
  if (chmod.exitCode) throw new Error("Could not grant owner access to bundle");
}

function inExchange<T>(settings: Preparation, use: (fd: number) => T) {
  return fromDirectory(settings.exchangeRoot, [settings.ownerUid, settings.harnessUid], (fd) => {
    inspectPrivate(fd, "directory", settings.harnessUid, settings.ownerUid);
    return use(fd);
  });
}

function samePreparation(a: Preparation, b: Preparation | undefined) {
  return b?.enabled && a.ownerUid === b.ownerUid && a.harnessUid === b.harnessUid &&
    a.workspaceId === b.workspaceId && a.workstreamId === b.workstreamId &&
    a.source === b.source && a.exchangeRoot === b.exchangeRoot;
}

export function parsePrepared(input: string): HubReport {
  const record = JSON.parse(input);
  if (!record || record.schemaVersion !== 1 || record.command !== "prepare" || record.status !== "prepared" ||
      Object.keys(record).length !== 4) throw new Error("Expected one prepared report");
  return validateHubReport(record.report);
}

export function finalizeReport(settings: Preparation, prepared: string, reload: () => Preparation | undefined) {
  if (!settings.enabled || process.getuid!() !== settings.harnessUid) throw new Error("Preparation is unauthorized");
  if (Buffer.byteLength(prepared) > maxHubReportBytes) throw new Error("Prepared report exceeds 1 MiB");
  const report = parsePrepared(prepared);
  if (report.workspaceId !== settings.workspaceId || report.workstreamId !== settings.workstreamId ||
      report.source !== settings.source) throw new Error("Prepared report does not match opt-in");
  return inExchange(settings, () => {
    const uuid = randomUUID();
    const staged = join(settings.exchangeRoot, ".pending-" + uuid);
    const complete = join(settings.exchangeRoot, "report-" + uuid);
    const digest = sha256(prepared);
    mkdirSync(staged, { mode: 0o700 });
    try {
      const file = join(staged, "report.jsonl");
      const checksum = join(staged, "report.sha256");
      writeFileSync(file, prepared, { flag: "wx", mode: 0o600 });
      writeFileSync(checksum, digest + "\n", { flag: "wx", mode: 0o600 });
      grantReader(file, settings, "file");
      grantReader(checksum, settings, "file");
      grantReader(staged, settings, "directory");
      inExchange(settings, (root) => verifyBundle(root, basename(staged), settings));
      if (!samePreparation(settings, reload())) return;
      renameSync(staged, complete);
      return { complete, digest };
    } finally {
      rmSync(staged, { recursive: true, force: true });
    }
  });
}

function verifyBundle(root: number, name: string, settings: Preparation) {
  const bundle = openAt(root, name, directoryFlags)!;
  try {
    inspectPrivate(bundle, "directory", settings.harnessUid, settings.ownerUid);
    const readFile = (name: string, limit: number) => {
      const fd = openAt(bundle, name, fileFlags)!;
      try {
        inspectPrivate(fd, "file", settings.harnessUid, settings.ownerUid);
        return readBounded(fd, limit);
      } finally { closeSync(fd); }
    };
    const digest = utf8.decode(readFile("report.sha256", 65));
    if (!/^[a-f0-9]{64}\n$/.test(digest)) throw new Error("Invalid bundle checksum");
    const report = readFile("report.jsonl", maxHubReportBytes);
    if (sha256(report) + "\n" !== digest) throw new Error("Bundle checksum does not match");
    const facts = parsePrepared(utf8.decode(report));
    if (facts.workspaceId !== settings.workspaceId || facts.workstreamId !== settings.workstreamId ||
        facts.source !== settings.source) throw new Error("Bundle does not match approved scope");
    return { report, digest: digest.trim() };
  } finally { closeSync(bundle); }
}

export function copyReport(settings: Preparation, bundle: string, destination: string, expectedDigest?: string) {
  parts(bundle);
  parts(destination);
  if (process.getuid!() !== settings.ownerUid || dirname(bundle) !== settings.exchangeRoot ||
      !/^report-[a-f0-9-]{36}$/.test(basename(bundle))) throw new Error("Expected a complete bundle in the exchange");
  const { report, digest } = inExchange(settings, (fd) => verifyBundle(fd, basename(bundle), settings));
  if (expectedDigest !== undefined && expectedDigest !== digest) throw new Error("Bundle differs from the selected checksum");
  fromDirectory(dirname(destination), [settings.ownerUid], (parent) => {
    inspectPrivate(parent, "directory", settings.ownerUid, settings.ownerUid);
    const staged = join(dirname(destination), ".pending-copy-" + randomUUID());
    const fd = openSync(staged, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
    try {
      inspectPrivate(fd, "file", settings.ownerUid, settings.ownerUid);
      writeFileSync(fd, report);
      fsyncSync(fd);
      linkSync(staged, destination);
    } finally {
      closeSync(fd);
      rmSync(staged);
    }
  });
  return digest;
}

export function checkHubDirectory(path: string) {
  const uid = process.getuid!();
  return fromDirectory(path, [uid], (fd) => {
    inspectPrivate(fd, "directory", uid, uid);
    return fstatSync(fd);
  });
}

export function checkHubEntry(path: string, kind: "file" | "socket", optional = false) {
  const uid = process.getuid!();
  if (kind === "socket") {
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat && optional) return false;
    if (!stat?.isSocket() || stat.uid !== uid || (stat.mode & 0o077) !== 0) throw new Error("Unsafe dashboard socket");
    inspectAcl(path, [uid], []);
    return true;
  }
  return fromDirectory(dirname(path), [uid], (parent) => {
    const fd = openAt(parent, basename(path), fileFlags, optional);
    if (fd === undefined) return false;
    try {
      inspectPrivate(fd, "file", uid, uid);
      return true;
    } finally { closeSync(fd); }
  });
}
