import { createHash, randomUUID } from "node:crypto";
import { closeSync, openSync, writeSync } from "node:fs";
import { createConnection } from "node:net";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { adminHostname, defaultSettingsDir, requireInstalledDashboard, scopedPath } from "./hub-server";
import { defaultMaxAgeMs } from "./hub-store";
import { checkHubDirectory, checkHubEntry, parsePrepared } from "./hub-transfer";
import { maxHubReportBytes, queueFactsVersion } from "./ledger";
import { isNativeChatProvider, nativeChatUrl, pairingProtocol } from "./native-chat";

const ownerCommands = ["activate", "withdraw", "publish", "receipt", "pair", "unpair", "status"] as const;
type OwnerCommand = typeof ownerCommands[number];
type Reply = Record<string, unknown>;
type OwnerFixture = { socket: string; budgetMs: number };
type Call = (action: string, method?: "GET" | "POST", input?: Reply) => Promise<Reply>;

export function isOwnerCommand(command: string): command is OwnerCommand {
  return ownerCommands.some((option) => option === command);
}

class Refused extends Error {
  constructor(public readonly reason: string, public readonly possibleSend = false) { super(reason); }
}

class Uncertain extends Error {}

function writeAll(fd: number, text: string) {
  const bytes = Buffer.from(text);
  let offset = 0;
  while (offset < bytes.length) offset += writeSync(fd, bytes, offset, bytes.length - offset);
}

function emit(command: OwnerCommand, status: string, data: Reply = {}) {
  writeAll(1, JSON.stringify({ schemaVersion: 1, command, status, ...data }) + "\n");
}

const remoteReasons = new Set(["bad_credentials", "scope_mismatch", "conflict", "expired_report",
  "invalid_report", "unsupported_api", "not_found"]);

function parseResponse(raw: Buffer) {
  const split = raw.indexOf("\r\n\r\n");
  if (split < 0 || split > 16_384) throw new Refused("transport_unavailable", true);
  const headers = raw.subarray(0, split).toString("ascii");
  const status = Number(headers.match(/^HTTP\/1\.[01] (\d{3})\b/)?.[1]);
  const length = Number(headers.match(/\r\ncontent-length:\s*(\d+)\r?$/im)?.[1]);
  const bytes = raw.subarray(split + 4);
  if (!Number.isFinite(status) || length !== bytes.byteLength) throw new Refused("transport_unavailable", true);
  let reply: Reply;
  try {
    reply = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!reply || typeof reply !== "object" || Array.isArray(reply)) throw new Error();
  } catch { throw new Refused("transport_unavailable", true); }
  if (status === 200) return reply;
  if (status >= 400 && status < 500 && typeof reply.reason === "string" && remoteReasons.has(reply.reason)) {
    throw new Refused(reply.reason);
  }
  throw new Refused("transport_unavailable", true);
}

function request(socket: string, route: string, method: "GET" | "POST", secret: string, budget: number,
  input?: Reply): Promise<Reply> {
  const encoded = input ? JSON.stringify(input) : "";
  const headers = `${method} ${route} HTTP/1.1\r\nHost: ${adminHostname}\r\nAuthorization: Bearer ${secret}\r\nConnection: close\r\n`
    + (input ? `Content-Type: application/json\r\nContent-Length: ${Buffer.byteLength(encoded)}\r\n` : "");
  return new Promise((resolve, reject) => {
    const client = createConnection(socket);
    let possibleSend = false;
    let size = 0;
    const chunks: Buffer[] = [];
    const timeout = setTimeout(() => {
      reject(new Refused("timeout", possibleSend));
      client.destroy();
    }, budget);
    client.once("connect", () => {
      possibleSend = true;
      client.write(headers + "\r\n" + encoded);
    });
    client.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxHubReportBytes + 32_768) {
        reject(new Refused("transport_unavailable", possibleSend));
        client.destroy();
      } else chunks.push(chunk);
    });
    client.once("end", () => {
      try { resolve(parseResponse(Buffer.concat(chunks))); }
      catch (error) { reject(error); }
    });
    client.once("error", () => reject(new Refused("transport_unavailable", possibleSend)));
    client.once("close", () => {
      clearTimeout(timeout);
      reject(new Refused("transport_unavailable", possibleSend));
    });
  });
}

function network(socket: string, base: string, secret: string, budgetMs: number): Call {
  let remaining = budgetMs;
  return async (action, method = "GET", data) => {
    if (remaining <= 0) throw new Refused("timeout");
    const start = performance.now();
    try { return await request(socket, base + "/" + action, method, secret, remaining, data); }
    finally { remaining -= performance.now() - start; }
  };
}

function readTerminal(terminal: number, prompt: string, secret = false) {
  const command = `
if [ "$2" = hidden ]; then
  settings=$(/bin/stty -g) || exit 1
  trap '/bin/stty "$settings"; printf "\\n" >&2' EXIT
  trap 'exit 130' INT HUP TERM
  /bin/stty -echo || exit 1
fi
printf '%s' "$1" >&2
IFS= read -r answer || exit 1
printf '%s' "$answer"
`;
  const result = Bun.spawnSync(["/bin/sh", "-c", command, "dashboard", prompt, secret ? "hidden" : "visible"],
    { stdin: terminal, stdout: "pipe", stderr: terminal, env: { PATH: "/usr/bin:/bin", LANG: "C" } });
  if (result.exitCode) throw new Refused(secret ? "bad_credentials" : "operator_cancelled");
  return result.stdout.toString();
}

function confirm(terminal: number, prompt: string) {
  if (readTerminal(terminal, prompt + " [yes/no] ") !== "yes") throw new Refused("operator_cancelled");
}

function safeJson(value: unknown) {
  return JSON.stringify(value, null, 2).replace(/[\p{Cf}\p{Zl}\p{Zp}\u007f-\u009f]/gu,
    (character) => character.length === 1 ? "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0")
      : "\\u{" + character.codePointAt(0)!.toString(16) + "}");
}

function output(terminal: number, text: string) { writeAll(terminal, text + "\n"); }

async function preparedFromStdin() {
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let size = 0;
  let input = "";
  try {
    for await (const chunk of Bun.stdin.stream()) {
      size += chunk.byteLength;
      if (size > maxHubReportBytes) throw new Refused("invalid_report");
      input += decoder.decode(chunk, { stream: true });
    }
    input += decoder.decode();
    return { input, report: parsePrepared(input) };
  } catch { throw new Refused("invalid_report"); }
}

function requiredId(data: Reply, key: string, failureReason = "state_unavailable") {
  const value = data[key];
  if (typeof value !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(value)) {
    throw new Refused(failureReason);
  }
  return value;
}

function committed(reply: Reply, ids: { storeId: string; grantId: string; eventId: string }) {
  if (reply.storeId !== ids.storeId || reply.grantId !== ids.grantId || reply.eventId !== ids.eventId ||
      !Number.isSafeInteger(reply.revision) || typeof reply.committedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(reply.committedAt)) {
    throw new Uncertain();
  }
  return { ...ids, revision: reply.revision, committedAt: reply.committedAt };
}

export async function runOwner(command: OwnerCommand, args: string[], fixture?: OwnerFixture) {
  let terminal: number | undefined;
  let sentIds: { storeId: string; grantId: string; eventId: string } | undefined;
  let recoveryIds: Reply | undefined;
  try {
    const { values } = parseArgs({ args, options: {
      workspace: { type: "string" }, workstream: { type: "string" }, store: { type: "string" },
      grant: { type: "string" }, event: { type: "string" }, "age-ms": { type: "string" },
      question: { type: "string" }, provider: { type: "string" }, url: { type: "string" }, "request-id": { type: "string" },
    } });
    const workspaceId = requiredId(values, "workspace", "scope_mismatch");
    const workstreamId = requiredId(values, "workstream", "scope_mismatch");
    const scope = scopedPath({ workspaceId, workstreamId });
    try { terminal = openSync("/dev/tty", "r+"); }
    catch { throw new Refused("terminal_required"); }
    const settings = defaultSettingsDir();
    const socket = fixture?.socket ?? join(settings, "owner.sock");
    if (!fixture) {
      try {
        requireInstalledDashboard();
        checkHubDirectory(settings);
        if (!checkHubEntry(socket, "socket", true)) throw new Refused("transport_unavailable");
      } catch (error) {
        if (error instanceof Refused) throw error;
        throw new Refused("state_unavailable");
      }
    }
    const staged = command === "publish" ? await preparedFromStdin() : null;
    const secret = readTerminal(terminal, "Administrator secret: ", true);
    if (!/^[a-zA-Z0-9_-]{32}$/.test(secret)) throw new Refused("bad_credentials");
    const call = network(socket, scope, secret, fixture?.budgetMs ?? 5_000);
    const meta = await call("meta");
    if (meta.schemaVersion !== 1) throw new Refused("unsupported_api");
    if (meta.workspaceId !== workspaceId || meta.workstreamId !== workstreamId) throw new Refused("scope_mismatch");
    const storeId = requiredId(meta, "storeId");
    const identity = { schemaVersion: 1, storeId };
    const mutate = async (input: Reply, recovery: Reply, matches: (reply: Reply) => boolean) => {
      try {
        const reply = await call(command, "POST", input);
        if (matches(reply)) return reply;
      }
      catch (error) {
        if (!(error instanceof Refused) || !error.possibleSend) throw error;
      }
      recoveryIds = recovery;
      throw new Uncertain();
    };

    if (command === "status" && values.question === undefined) {
      emit(command, "current", { storeId, grantId: meta.grantId, revision: meta.revision, grantGeneration: meta.grantGeneration });
      return;
    }

    if (command === "receipt") {
      const expected = requiredId(values, "store", "scope_mismatch");
      const grantId = requiredId(values, "grant", "invalid_report");
      const eventId = requiredId(values, "event", "invalid_report");
      if (expected !== storeId) throw new Refused("scope_mismatch");
      const ids = { storeId, grantId, eventId };
      try {
        const receipt = await call("receipt?" + new URLSearchParams(ids).toString());
        emit(command, "committed", committed(receipt, ids));
      } catch (error) {
        if (!(error instanceof Refused) || error.reason !== "not_found") throw error;
        emit(command, "not_found", ids);
        process.exitCode = 4;
      }
      return;
    }
    if (command === "activate") {
      const grantGeneration = requiredId(meta, "grantGeneration", "unsupported_api");
      const maxAgeMs = values["age-ms"] === undefined ? defaultMaxAgeMs : Number(values["age-ms"]);
      if (!Number.isSafeInteger(maxAgeMs) || maxAgeMs <= 0 || maxAgeMs > 365 * 24 * 60 * 60_000) {
        throw new Refused("invalid_report");
      }
      output(terminal, safeJson({ workspaceId, workstreamId, source: meta.source, repository: meta.repository,
        storeId, grantGeneration, maxAgeMs }));
      confirm(terminal, "Activate this publishing grant?");
      const reply = await mutate({ ...identity, grantGeneration, maxAgeMs }, { storeId, grantGeneration },
        result => result.storeId === storeId && result.maxAgeMs === maxAgeMs &&
          typeof result.grantId === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(result.grantId));
      emit(command, "activated", { storeId, grantId: requiredId(reply, "grantId"), maxAgeMs });
      return;
    }
    if ((command === "pair" || command === "unpair") && meta.pairingProtocol !== pairingProtocol) {
      throw new Refused("unsupported_api");
    }
    if (staged?.report.deliveries.some(({ recordedPrecision }) => recordedPrecision === "day") &&
        meta.dayPrecisionDeliveries !== true) throw new Refused("unsupported_api");
    const report = staged?.report;
    if (report) {
      if (meta.queueFacts !== true && (report.references !== undefined ||
          report.sessions.some(({ archived, reference }) => archived !== undefined || reference?.state === "unknown"))) {
        throw new Refused("unsupported_api");
      }
      if (meta.queueFactsVersion !== queueFactsVersion && (report.referenceRepository !== undefined ||
          report.questions.some(({ options }) => options.some(({ replyChannel }) => replyChannel !== undefined)))) {
        throw new Refused("unsupported_api");
      }
      if (report.referenceRepository !== undefined && report.referenceRepository !== meta.repository) {
        throw new Refused("scope_mismatch");
      }
    }
    const grantId = requiredId(meta, "grantId", "conflict");
    const grant = { ...identity, grantId };

    if (command === "withdraw") {
      output(terminal, safeJson({ ...grant, workspaceId, workstreamId }));
      confirm(terminal, "Withdraw this publishing grant?");
      await mutate(grant, { storeId, grantId }, result => result.storeId === storeId && result.grantId === grantId);
      emit(command, "withdrawn", { storeId, grantId });
      return;
    }
    const revision = meta.revision;
    if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
      throw new Refused("state_unavailable");
    }
    if (staged) {
      const { observedAt, source } = staged.report;
      if (source !== meta.source || staged.report.workspaceId !== workspaceId || staged.report.workstreamId !== workstreamId) {
        throw new Refused("scope_mismatch");
      }
      const target = { ...grant, baseRevision: revision, observedAt };
      const attemptId = requiredId(await call("attempt", "POST", target), "attemptId");
      const digest = createHash("sha256").update(staged.input).digest("hex");
      output(terminal, safeJson({ workspaceId, workstreamId, storeId, grantId, source, observedAt, sha256: digest }));
      output(terminal, safeJson(JSON.parse(staged.input)));
      confirm(terminal, "Publish this exact report?");
      const eventId = randomUUID();
      const ids = { storeId, grantId, eventId };
      emit(command, "attempt", ids);
      sentIds = ids;
      try {
        const receipt = await call("publish", "POST", { ...target, attemptId, eventId, prepared: staged.input });
        emit(command, "committed", committed(receipt, ids));
      } catch (error) {
        if (error instanceof Refused) {
          if (error.possibleSend) throw new Uncertain();
          if (error.reason === "timeout") throw new Refused("transport_unavailable");
        }
        throw error;
      }
      return;
    }
    const provider = values.provider ?? "claude";
    if (!isNativeChatProvider(provider) || (values.provider && command !== "pair")) throw new Refused("invalid_report");
    if (command === "pair" && (!Array.isArray(meta.nativeChatProviders) || !meta.nativeChatProviders.includes(provider))) {
      throw new Refused("unsupported_api");
    }
    const questionId = requiredId(values, "question", "invalid_report");
    const selectors = { storeId, grantId, revision: String(revision), questionId };
    const before = await call("question?" + new URLSearchParams(selectors).toString());
    const expectedPairingId = before.pairingId === null ? null : requiredId(before, "pairingId");
    if (command === "status") {
      if (before.destination !== null && typeof before.destination !== "string") throw new Refused("unsupported_api");
      emit(command, "current", { storeId, grantId, revision, questionId, pairingId: expectedPairingId, destination: before.destination });
      return;
    }
    let url: string | undefined;
    const label = provider === "claude" ? "Claude session" : "Codex chat";
    if (command === "pair") {
      try { url = nativeChatUrl(provider, values.url); }
      catch { throw new Refused("invalid_report"); }
    }
    output(terminal, safeJson({ ...selectors, question: before.question, expectedPairingId }));
    if (url) output(terminal, label + ": " + url);
    confirm(terminal, url ? `Pair this question with the verified ${label}?` : "Disable this question's chat link?");
    const requestId = values["request-id"] === undefined ? randomUUID() : requiredId(values, "request-id", "invalid_report");
    const destination = url ? { url, ...(provider === "codex" ? { provider } : {}) } : {};
    const recovery = { storeId, grantId, revision, requestId, questionId };
    const reply = await mutate({ ...grant, revision, requestId, questionId, expectedPairingId, pairingProtocol, ...destination },
      recovery, result => Object.entries(recovery).every(([key, value]) => result[key] === value) &&
        (command === "pair" ? typeof result.pairingId === "string" && result.pairingId.length > 0 : result.pairingId === null));
    emit(command, command === "pair" ? "paired" : "unpaired", {
      storeId, grantId, revision, requestId, questionId, pairingId: reply.pairingId,
    });
  } catch (error) {
    if (error instanceof Uncertain && (sentIds || recoveryIds)) {
      emit(command, "unconfirmed", sentIds ?? recoveryIds);
      process.exitCode = 3;
    } else {
      emit(command, "refused", { ...sentIds, reason: error instanceof Refused ? error.reason : "invalid_report" });
      process.exitCode = 2;
    }
  } finally { if (terminal !== undefined) closeSync(terminal); }
}
