import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { readSnapshotIfPresent, replyMatchesChat, type Snapshot } from "./ledger";
import { readMarkdownLedger, type MarkdownLedger } from "./markdown-ledger";
import { claudeChatLink, type ChatLink, type ReplyDelivery } from "./replies";

export type WorkstreamSource = {
  workspaceId: string;
  workstreamId: string;
  ledgerUrl?: string;
  demo?: boolean;
  pollIntervalMs?: number;
  replies?: ReplyDelivery;
  chatLinks?: readonly ChatLink[];
  readLedger(): Promise<string | MarkdownLedger>;
};

export type DashboardView = {
  state: "current" | "stale" | "legacy" | "unavailable";
  snapshot: Snapshot | null;
  format?: "github-markdown";
  replyTo?: ChatLink;
  chatLinks?: ChatLink[];
  lastReadAt: string | null;
  ledgerUrl?: string;
  demo?: boolean;
};

const username = "owner";
const identifier = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const securityHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function authenticate(header: string | null, expected: Buffer) {
  if (!header?.toLowerCase().startsWith("basic ")) return null;
  return timingSafeEqual(digest(header.slice(6)), expected) ? { id: username } : null;
}

function authorizedStream(viewer: { id: string }, query: URLSearchParams, source: WorkstreamSource) {
  if (viewer.id !== username) return false;
  for (const key of query.keys()) {
    if ((key !== "workspace" && key !== "workstream") || query.getAll(key).length !== 1) return false;
  }
  return (query.get("workspace") ?? source.workspaceId) === source.workspaceId
    && (query.get("workstream") ?? source.workstreamId) === source.workstreamId;
}

function response(body: BodyInit, type: string, status = 200, headers: Record<string, string> = {}) {
  return new Response(body, {
    status,
    headers: { ...securityHeaders, "Content-Type": type, ...headers },
  });
}

export async function startReader(source: WorkstreamSource) {
  if (!identifier.test(source.workspaceId) || !identifier.test(source.workstreamId)) {
    throw new Error("Invalid workspace or workstream ID");
  }
  if (source.ledgerUrl) {
    const url = URL.parse(source.ledgerUrl);
    if (url?.origin !== "https://github.com" || url.username || url.password) throw new Error("Invalid ledger link");
  }

  const chatLinks = source.chatLinks?.map(({ label, url }) => claudeChatLink(url, label));
  const names = [...(chatLinks ?? []), ...(source.replies ? [source.replies] : [])]
    .map(({ label }) => label.toLowerCase());
  if (new Set(names).size !== names.length) throw new Error("Duplicate dashboard chat name");

  const [html, css, client] = await Promise.all([
    Bun.file(new URL("./index.html", import.meta.url)).text(),
    Bun.file(new URL("./dashboard.css", import.meta.url)).text(),
    Bun.build({ entrypoints: [fileURLToPath(new URL("./dashboard.ts", import.meta.url))], target: "browser" }),
  ]);
  const script = client.outputs[0];
  if (!client.success || !script) throw new Error("The dashboard could not be built");
  const js = await script.text();

  const password = randomBytes(18).toString("base64url");
  const auth = digest(Buffer.from(`${username}:${password}`).toString("base64"));
  // This cache belongs to the single configured workspace and workstream. The API checks both IDs before using it.
  let last: Pick<DashboardView, "format" | "lastReadAt"> & { snapshot: Snapshot } | undefined;
  let pending: Promise<DashboardView> | undefined;
  let cached: { view: DashboardView; nextReadAt: number } | undefined;
  const sourceDetails = {
    ...(source.ledgerUrl ? { ledgerUrl: source.ledgerUrl } : {}),
    ...(source.demo ? { demo: true } : {}),
    ...(chatLinks?.length ? { chatLinks } : {}),
    ...(source.replies ? { replyTo: { label: source.replies.label, url: source.replies.url } } : {}),
  };

  async function read(): Promise<DashboardView> {
    try {
      const ledger = await source.readLedger();
      const structured = readSnapshotIfPresent(typeof ledger === "string" ? ledger : ledger.body);
      const markdown = !structured && typeof ledger !== "string" && source.ledgerUrl
        ? readMarkdownLedger(ledger, source.workstreamId, source.ledgerUrl) : null;
      const snapshot = structured ?? markdown;
      const format = markdown ? "github-markdown" : undefined;
      const lastReadAt = new Date().toISOString();
      if (!snapshot) {
        if (last) throw new Error("The published snapshot disappeared");
        return { state: "legacy", snapshot: null, lastReadAt, ...sourceDetails };
      }
      if (snapshot.workstream.id !== source.workstreamId) throw new Error("Workstream identity changed");
      if (last && last.format === undefined && format !== undefined) throw new Error("The structured snapshot disappeared");
      if (last && last.format === format && (snapshot.revision < last.snapshot.revision ||
          (snapshot.revision === last.snapshot.revision && JSON.stringify(snapshot) !== JSON.stringify(last.snapshot)))) {
        throw new Error("The published revision moved backwards or changed in place");
      }
      last = { snapshot, lastReadAt, ...(format ? { format } : {}) };
      return { state: "current", ...last, ...sourceDetails };
    } catch {
      if (last) return { state: "stale", ...last, ...sourceDetails };
      return { state: "unavailable", snapshot: null, lastReadAt: null, ...sourceDetails };
    }
  }

  function checkLedger(force = false) {
    if (!force && cached && Date.now() < cached.nextReadAt) return Promise.resolve(cached.view);
    pending ??= read().then((view) => {
      cached = { view, nextReadAt: Date.now() + (source.pollIntervalMs ?? 0) };
      return view;
    }).finally(() => { pending = undefined; });
    return pending;
  }

  async function queueReply(request: Request, replies: ReplyDelivery) {
    const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (type !== "application/json") return response("Expected JSON", "text/plain", 415);
    let input: unknown;
    try { input = await request.json(); } catch { return response("Invalid JSON", "text/plain", 400); }
    if (!input || typeof input !== "object" || Object.keys(input).length !== 3
        || !("askId" in input) || typeof input.askId !== "string" || !identifier.test(input.askId)
        || !("revision" in input) || !Number.isSafeInteger(input.revision)
        || !("option" in input) || typeof input.option !== "number" || !Number.isSafeInteger(input.option) || input.option < 0) {
      return response("Invalid question, revision or option", "text/plain", 422);
    }
    const latest = await checkLedger(true);
    const snapshot = latest.snapshot;
    if (latest.state !== "current" || !snapshot || input.revision !== snapshot.revision) {
      return response("The ledger changed or could not be checked. Refresh before sending.", "text/plain", 409);
    }
    const ask = snapshot.asks?.find(({ id, status }) => id === input.askId && (status === undefined || status === "open"));
    const reply = ask?.options[input.option]?.reply;
    if (!ask || !reply) return response("This choice has no exact reply in the current ledger.", "text/plain", 422);
    if (!replyMatchesChat(ask.channel, replies.label, latest.format === "github-markdown")) {
      return response("This question names a different chat.", "text/plain", 409);
    }

    const result = await replies.queue(ask.id, reply);
    switch (result) {
      case "queued": return response('{"status":"queued"}', "application/json", 202);
      case "duplicate": return response("A send was already attempted for this question. Check the chat before replying again.", "text/plain", 409);
      case "rejected": return response("Claude rejected the send. Check the configured chat and try again.", "text/plain", 502);
      case "unknown": return response("Delivery could not be confirmed. Check the chat before replying again.", "text/plain", 502);
    }
  }

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    development: false,
    maxRequestBodySize: 4096,
    async fetch(request, running) {
      const host = `127.0.0.1:${running.port}`;
      const origin = request.headers.get("origin");
      const site = request.headers.get("sec-fetch-site");
      if (request.headers.get("host") !== host) return response("Unknown host", "text/plain", 403);
      if ((origin !== null && origin !== `http://${host}`) || (site !== null && site !== "same-origin" && site !== "none")) {
        return response("Foreign origin", "text/plain", 403);
      }

      const viewer = authenticate(request.headers.get("authorization"), auth);
      if (!viewer) {
        return response("Sign-in required", "text/plain", 401, { "WWW-Authenticate": 'Basic realm="vh-adlc Workstreams", charset="UTF-8"' });
      }

      const url = new URL(request.url);
      if (request.method === "POST" && url.pathname === "/api/replies" && source.replies) {
        if (origin !== `http://${host}`) return response("Same-origin reply required", "text/plain", 403);
        if (!authorizedStream(viewer, url.searchParams, source)) return response("Workstream unavailable", "text/plain", 404);
        return queueReply(request, source.replies);
      }
      if (request.method !== "GET") return response("Method not allowed", "text/plain", 405, { Allow: "GET" });
      switch (url.pathname) {
        case "/": return response(html, "text/html; charset=utf-8");
        case "/dashboard.css": return response(css, "text/css; charset=utf-8");
        case "/dashboard.js": return response(js, "text/javascript; charset=utf-8");
        case "/api/snapshot":
          if (!authorizedStream(viewer, url.searchParams, source)) return response("Workstream unavailable", "text/plain", 404);
          return response(JSON.stringify(await checkLedger()), "application/json; charset=utf-8");
        default: return response("Not found", "text/plain", 404);
      }
    },
  });
  return { server, username, password };
}
