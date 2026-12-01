import { Database } from "bun:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { advanceEffectiveClock, type ClockSample, type HubClock } from "./hub-clock";
import { parsePrepared } from "./hub-transfer";
import { HistoryRangeError, maxHubReportBytes, queueFactsVersion, reportInstant, type HubReport } from "./ledger";
import { isNativeChatProvider, nativeChatProviders, nativeChatUrl, pairingProtocol } from "./native-chat";

export type HubBinding = Pick<HubReport, "workspaceId" | "workstreamId" | "source"> & { repository?: string };
export type HubAccess = Pick<HubBinding, "workspaceId" | "workstreamId"> & { role: "admin" | "browser" };
type Input = Record<string, unknown>;
type Grant = { id: string; maxAgeMs: number; clock: ClockSample };
type Publication = { grantId: string; report: HubReport };
type State = { storeId: string; revision: number; grantGeneration: string; grant: Grant | null; publication: Publication | null };
type Pairing = { id: string; url: string };
type PublicationReceipt = {
  storeId: string; grantId: string; eventId: string; revision: number; committedAt: string;
};
type PairingReceipt = {
  storeId: string; grantId: string; requestId: string; revision: number; questionId: string; pairingId: string | null;
};

export const defaultMaxAgeMs = 2 * 60 * 60_000;
const maxAgeLimit = 365 * 24 * 60 * 60_000;
const diskVersion = 2;

export class HubFault extends Error {
  constructor(public readonly status: number, public readonly reason: string, public readonly field?: string) {
    super(reason);
  }
}

export function parseHubRequest(raw: string): Input {
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { throw new HubFault(400, "invalid_report"); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HubFault(422, "invalid_report", "body");
  return value as Input;
}

function version(input: Input) {
  if (input.schemaVersion !== 1) throw new HubFault(422, "unsupported_api", "schemaVersion");
}

function id(input: Input, field: string) {
  const value = input[field];
  if (typeof value !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(value)) {
    throw new HubFault(422, "invalid_report", field);
  }
  return value;
}

function utc(input: Input, field: string) {
  try { return Date.parse(reportInstant(input[field], field)); }
  catch { throw new HubFault(422, "invalid_report", field); }
}

function conflict(field: string): never { throw new HubFault(409, "conflict", field); }
function hash(text: string) { return createHash("sha256").update(text).digest("hex"); }

export class HubStore {
  readonly #db: Database;
  readonly #binding: HubBinding;
  readonly #clock: HubClock;

  constructor(path: string, binding: HubBinding, clock: HubClock) {
    this.#binding = binding;
    this.#clock = clock;
    this.#db = new Database(path, { strict: true });
    try {
      this.#db.transaction(() => {
        const { user_version } = this.#db.query<{ user_version: number }, []>("PRAGMA user_version").get()!;
        if (user_version === 0 && !this.#db.query("SELECT 1 FROM sqlite_schema LIMIT 1").get()) {
          this.#initialize();
        } else if (user_version === 1) {
          throw new Error("This dashboard store belongs to the preceding version. Use --store with a fresh name and keep the original store.");
        } else if (user_version !== diskVersion) {
          throw new Error("Unsupported dashboard store schema");
        }
        const saved = this.#db.query<Omit<HubBinding, "repository"> & { repository: string | null }, []>(
          "SELECT workspaceId, workstreamId, source, repository FROM identity",
        ).get();
        if (!saved || saved.workspaceId !== binding.workspaceId || saved.workstreamId !== binding.workstreamId ||
            saved.source !== binding.source || saved.repository !== (binding.repository ?? null)) {
          throw new Error("Dashboard store binding does not match");
        }
        const state = this.#state();
        state.grant = null;
        state.grantGeneration = randomUUID();
        this.#save(state);
        this.#db.run("DELETE FROM attempts");
      }).immediate();
    } catch (error) {
      this.#db.close();
      throw error;
    }
  }

  #initialize() {
    this.#db.exec(`
      CREATE TABLE identity (workspaceId TEXT NOT NULL, workstreamId TEXT NOT NULL, source TEXT NOT NULL, repository TEXT);
      CREATE TABLE state (singleton INTEGER PRIMARY KEY CHECK (singleton = 1), value TEXT NOT NULL);
      CREATE TABLE attempts (id TEXT PRIMARY KEY, grant_id TEXT NOT NULL, revision INTEGER NOT NULL,
        observed INTEGER NOT NULL, deadline INTEGER NOT NULL);
      CREATE TABLE publication_receipts (grant_id TEXT NOT NULL, event_id TEXT NOT NULL,
        digest TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (grant_id, event_id));
      CREATE TABLE pairings (question_id TEXT PRIMARY KEY, id TEXT NOT NULL, url TEXT NOT NULL);
      CREATE TABLE pairing_receipts (grant_id TEXT NOT NULL, request_id TEXT NOT NULL,
        digest TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (grant_id, request_id));
      PRAGMA user_version = ${diskVersion};
    `);
    const { workspaceId, workstreamId, source, repository } = this.#binding;
    this.#db.run("INSERT INTO identity VALUES (?, ?, ?, ?)", [workspaceId, workstreamId, source, repository ?? null]);
    const initial: State = { storeId: randomUUID(), revision: 0, grantGeneration: randomUUID(), grant: null, publication: null };
    this.#db.run("INSERT INTO state VALUES (1, ?)", [JSON.stringify(initial)]);
  }

  close() { this.#db.close(); }

  #state(): State {
    const row = this.#db.query<{ value: string }, []>("SELECT value FROM state WHERE singleton = 1").get();
    if (!row) throw new Error("Dashboard store state is missing");
    return JSON.parse(row.value);
  }

  #save(state: State) {
    this.#db.run("UPDATE state SET value = ? WHERE singleton = 1", [JSON.stringify(state)]);
  }

  #authorize(access: HubAccess, role: HubAccess["role"]) {
    if (access.role !== role) throw new HubFault(403, "bad_credentials");
    if (access.workspaceId !== this.#binding.workspaceId || access.workstreamId !== this.#binding.workstreamId) {
      throw new HubFault(404, "scope_mismatch");
    }
  }

  #run<T>(access: HubAccess, role: HubAccess["role"], action: (state: State) => T): T {
    this.#authorize(access, role);
    const result = this.#db.transaction(() => {
      const state = this.#state();
      try {
        return { value: action(state) };
      } catch (error) {
        // Recorded elapsed time must survive ordinary refusals. Unexpected failures
        // still roll back the entire transaction, including any data or receipt.
        if (error instanceof HubFault) return { error };
        throw error;
      }
    }).immediate();
    if ("error" in result) throw result.error;
    return result.value;
  }

  #mutate<T>(access: HubAccess, input: Input, action: (state: State) => T): T {
    this.#authorize(access, "admin");
    version(input);
    return this.#run(access, "admin", action);
  }

  #advanceClock(state: State, now = this.#clock()) {
    if (state.grant) {
      state.grant.clock = advanceEffectiveClock(state.grant.clock, now);
      this.#save(state);
    }
    return now;
  }

  #store(state: State, input: Input) {
    if (id(input, "storeId") !== state.storeId) throw new HubFault(409, "scope_mismatch", "storeId");
  }

  #active(state: State, input: Input) {
    this.#store(state, input);
    if (!state.grant || id(input, "grantId") !== state.grant.id) conflict("grantId");
    return state.grant;
  }

  #remaining(grant: Grant, observed: number) {
    return Math.max(0, observed + grant.maxAgeMs - grant.clock.wallMs);
  }

  #usable(state: State, grant: Grant, observed: number, now: ClockSample) {
    if (observed > now.wallMs) throw new HubFault(422, "invalid_report", "observedAt");
    const remaining = this.#remaining(grant, observed);
    if (!remaining) throw new HubFault(422, "expired_report", "observedAt");
    const publication = state.publication;
    if (publication?.grantId === grant.id && observed < Date.parse(publication.report.observedAt)) conflict("observedAt");
    return remaining;
  }

  metadata(access: HubAccess) {
    return this.#run(access, "admin", (state) => {
      this.#advanceClock(state);
      return {
        schemaVersion: 1 as const, ...this.#binding, storeId: state.storeId,
        pairingProtocol, nativeChatProviders, dayPrecisionDeliveries: true, queueFacts: true, queueFactsVersion,
        grantGeneration: state.grantGeneration,
        grantId: state.grant?.id ?? null, maxAgeMs: state.grant?.maxAgeMs ?? null, revision: state.revision,
      };
    });
  }

  activate(access: HubAccess, input: Input) {
    return this.#mutate(access, input, (state) => {
      if (input.storeId !== undefined) this.#store(state, input);
      const generation = id(input, "grantGeneration");
      if (generation !== state.grantGeneration) conflict("grantGeneration");
      const maxAgeMs = input.maxAgeMs === undefined ? defaultMaxAgeMs : input.maxAgeMs;
      if (typeof maxAgeMs !== "number" || !Number.isSafeInteger(maxAgeMs) || maxAgeMs <= 0 || maxAgeMs > maxAgeLimit) {
        throw new HubFault(422, "invalid_report", "maxAgeMs");
      }
      const grantId = randomUUID();
      state.grant = { id: grantId, maxAgeMs, clock: this.#clock() };
      state.grantGeneration = randomUUID();
      this.#save(state);
      this.#db.run("DELETE FROM attempts");
      this.#db.run("DELETE FROM pairings");
      return { storeId: state.storeId, grantId, maxAgeMs };
    });
  }

  withdraw(access: HubAccess, input: Input) {
    return this.#mutate(access, input, (state) => {
      const grant = this.#active(state, input);
      state.grant = null;
      state.grantGeneration = randomUUID();
      this.#save(state);
      this.#db.run("DELETE FROM attempts");
      this.#db.run("DELETE FROM pairings");
      return { storeId: state.storeId, grantId: grant.id };
    });
  }

  issueAttempt(access: HubAccess, input: Input) {
    return this.#mutate(access, input, (state) => {
      const grant = this.#active(state, input);
      const now = this.#advanceClock(state);
      if (input.baseRevision !== state.revision) conflict("baseRevision");
      const observed = utc(input, "observedAt");
      const remaining = this.#usable(state, grant, observed, now);
      const attemptId = randomUUID();
      this.#db.run("DELETE FROM attempts WHERE deadline <= ?", [now.continuousMs]);
      this.#db.run("INSERT INTO attempts VALUES (?, ?, ?, ?, ?)",
        [attemptId, grant.id, state.revision, observed, now.continuousMs + remaining]);
      return { attemptId };
    });
  }

  publish(access: HubAccess, raw: string) {
    this.#authorize(access, "admin");
    const input = parseHubRequest(raw);
    return this.#mutate(access, input, (state): PublicationReceipt => {
      const grant = this.#active(state, input);
      const entered = this.#clock();
      const eventId = id(input, "eventId");
      const digest = hash(raw);
      const previous = this.#db.query<{ digest: string; value: string }, [string, string]>(
        "SELECT digest, value FROM publication_receipts WHERE grant_id = ? AND event_id = ?",
      ).get(grant.id, eventId);
      if (previous) {
        if (previous.digest !== digest) conflict("eventId");
        this.#advanceClock(state, entered);
        return JSON.parse(previous.value);
      }
      if (input.baseRevision !== state.revision) conflict("baseRevision");
      const attemptId = id(input, "attemptId");
      const attempt = this.#db.query<{ grant_id: string; revision: number; observed: number; deadline: number }, [string]>(
        "SELECT grant_id, revision, observed, deadline FROM attempts WHERE id = ?",
      ).get(attemptId);
      if (!attempt || attempt.grant_id !== grant.id || attempt.revision !== state.revision) conflict("attemptId");
      if (typeof input.prepared !== "string" || Buffer.byteLength(input.prepared) > maxHubReportBytes) {
        throw new HubFault(422, "invalid_report", "report");
      }
      let report: HubReport;
      try { report = parsePrepared(input.prepared); }
      catch (error) {
        const field = error instanceof HistoryRangeError ? "historyRange" : "report";
        throw new HubFault(422, "invalid_report", field);
      }
      if (report.workspaceId !== this.#binding.workspaceId) throw new HubFault(422, "scope_mismatch", "workspaceId");
      if (report.workstreamId !== this.#binding.workstreamId) throw new HubFault(422, "scope_mismatch", "workstreamId");
      if (report.source !== this.#binding.source) throw new HubFault(422, "scope_mismatch", "source");
      if (report.referenceRepository !== undefined && report.referenceRepository !== this.#binding.repository) {
        throw new HubFault(422, "scope_mismatch", "referenceRepository");
      }
      this.#db.run("DELETE FROM attempts WHERE id = ?", [attemptId]);
      // Retain a forward wall-clock step even if it was corrected during validation.
      this.#advanceClock(state, entered);
      const observed = Date.parse(report.observedAt);
      if (observed !== attempt.observed || utc(input, "observedAt") !== observed) conflict("observedAt");
      const now = this.#advanceClock(state);
      this.#usable(state, grant, observed, now);
      if (now.continuousMs >= attempt.deadline) throw new HubFault(422, "expired_report", "observedAt");
      state.publication = { grantId: grant.id, report };
      state.revision += 1;
      this.#save(state);
      this.#db.run("DELETE FROM pairings");
      const receipt = { storeId: state.storeId, grantId: grant.id, eventId, revision: state.revision,
        committedAt: new Date(now.wallMs).toISOString() };
      this.#db.run("INSERT INTO publication_receipts VALUES (?, ?, ?, ?)", [grant.id, eventId, digest, JSON.stringify(receipt)]);
      return receipt;
    });
  }

  receipt(access: HubAccess, input: Input) {
    return this.#run(access, "admin", (state): PublicationReceipt | null => {
      this.#store(state, input);
      this.#advanceClock(state);
      const row = this.#db.query<{ value: string }, [string, string]>(
        "SELECT value FROM publication_receipts WHERE grant_id = ? AND event_id = ?",
      ).get(id(input, "grantId"), id(input, "eventId"));
      return row ? JSON.parse(row.value) : null;
    });
  }

  #remainingView(state: State) {
    return state.grant && state.publication?.grantId === state.grant.id
      ? this.#remaining(state.grant, Date.parse(state.publication.report.observedAt)) : 0;
  }

  #pairing(questionId: string) {
    return this.#db.query<Pairing, [string]>("SELECT id, url FROM pairings WHERE question_id = ?").get(questionId);
  }

  pair(access: HubAccess, operation: "set" | "remove", input: Input, raw = JSON.stringify(input)) {
    this.#authorize(access, "admin");
    version(input);
    if (input.pairingProtocol !== pairingProtocol) throw new HubFault(422, "unsupported_api", "pairingProtocol");
    return this.#run(access, "admin", (state): PairingReceipt => {
      const grant = this.#active(state, input);
      this.#advanceClock(state);
      const requestId = id(input, "requestId");
      const digest = hash(operation + "\n" + raw);
      const prior = this.#db.query<{ digest: string; value: string }, [string, string]>(
        "SELECT digest, value FROM pairing_receipts WHERE grant_id = ? AND request_id = ?",
      ).get(grant.id, requestId);
      if (prior) {
        if (prior.digest !== digest) conflict("requestId");
        return JSON.parse(prior.value);
      }
      if (input.revision !== state.revision || state.publication?.grantId !== grant.id) conflict("revision");
      if (!this.#remainingView(state)) throw new HubFault(422, "expired_report", "observedAt");
      const questionId = id(input, "questionId");
      if (!state.publication.report.questions.some(({ id }) => id === questionId)) {
        throw new HubFault(404, "scope_mismatch", "questionId");
      }
      const existing = this.#pairing(questionId);
      if (input.expectedPairingId !== (existing?.id ?? null)) conflict("expectedPairingId");
      const provider = input.provider === undefined ? "claude" : input.provider;
      if (!isNativeChatProvider(provider) || (operation === "remove" && input.provider !== undefined)) {
        throw new HubFault(422, "invalid_report", "provider");
      }
      let url = "";
      if (operation === "set") {
        try { url = nativeChatUrl(provider, input.url); }
        catch { throw new HubFault(422, "invalid_report", "url"); }
      }
      // Preserve the comparison token after removal. Keep inactive destinations
      // out of browser views and retain null in existing unpair receipts.
      const currentVersion = randomUUID();
      this.#db.run("INSERT OR REPLACE INTO pairings VALUES (?, ?, ?)", [questionId, currentVersion, url]);
      const pairingId = url ? currentVersion : null;
      const receipt = { storeId: state.storeId, grantId: grant.id, requestId, revision: state.revision,
        questionId, pairingId };
      this.#db.run("INSERT INTO pairing_receipts VALUES (?, ?, ?, ?)", [grant.id, requestId, digest, JSON.stringify(receipt)]);
      return receipt;
    });
  }

  inspectQuestion(access: HubAccess, input: Input) {
    return this.#run(access, "admin", (state) => {
      const grant = this.#active(state, input);
      this.#advanceClock(state);
      if (input.revision !== state.revision || state.publication?.grantId !== grant.id) conflict("revision");
      if (!this.#remainingView(state)) throw new HubFault(422, "expired_report", "observedAt");
      const questionId = id(input, "questionId");
      const question = state.publication.report.questions.find(({ id }) => id === questionId);
      if (!question) throw new HubFault(404, "scope_mismatch", "questionId");
      const pair = this.#pairing(questionId);
      return { question, pairingId: pair?.id ?? null, destination: pair?.url || null };
    });
  }

  view(access: HubAccess) {
    return this.#run(access, "browser", (state) => {
      this.#advanceClock(state);
      const report = state.publication?.report ?? null;
      const remainingMs = this.#remainingView(state);
      const pairings = remainingMs ? this.#db.query<{ questionId: string; pairingId: string }, []>(
        "SELECT question_id AS questionId, id AS pairingId FROM pairings WHERE url <> '' ORDER BY question_id",
      ).all() : [];
      return {
        schemaVersion: 1 as const, storeId: state.storeId, grantId: state.publication?.grantId ?? null,
        revision: state.revision, report, remainingMs, pairings,
        state: remainingMs ? "fresh" as const : report ? "stale" as const : "empty" as const,
      };
    });
  }

  redirect(access: HubAccess, input: Input) {
    return this.#run(access, "browser", (state) => {
      if (input.storeId !== state.storeId || !state.grant || input.grantId !== state.grant.id) return null;
      this.#advanceClock(state);
      if (input.revision !== state.revision || !this.#remainingView(state) ||
          typeof input.questionId !== "string" || !state.publication?.report.questions.some(({ id }) => id === input.questionId)) {
        return null;
      }
      const pairing = this.#pairing(input.questionId);
      return pairing?.url && pairing.id === input.pairingId ? pairing.url : null;
    });
  }
}
