import { Database } from "bun:sqlite";
import { randomBytes, timingSafeEqual, X509Certificate, createPrivateKey } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, join, normalize } from "node:path";
import { macContinuousClock } from "./hub-clock";
import { HubFault, HubStore, parseHubRequest, type HubAccess, type HubBinding } from "./hub-store";
import { checkHubDirectory, checkHubEntry } from "./hub-transfer";
import { maxHubReportBytes } from "./ledger";

export const adminHostname = "workstream-admin.localhost";
export const defaultSettingsDir = () => join(userInfo().homedir, ".vh-adlc-dashboard");
type HubOptions = HubBinding & { stateDir: string; settingsDir?: string };

export function namedStoreDir(settingsDir: string, store: string | undefined) {
  if (!store || /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,40}$/.exec(store)?.[0] !== store) {
    throw new Error("Use --store with a dashboard store name of 1 to 41 ASCII letters, digits, hyphens or underscores, starting with a letter or digit.");
  }
  return join(settingsDir, "stores-v2", store);
}

const securityHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function scopedPath({ workspaceId, workstreamId }: Pick<HubBinding, "workspaceId" | "workstreamId">) {
  return `/api/v1/${encodeURIComponent(workspaceId)}/${encodeURIComponent(workstreamId)}`;
}

export { scopedPath };

function safePrivatePath(path: string) {
  if (path !== normalize(path) || !path.startsWith(userInfo().homedir + "/")) {
    throw new Error("Dashboard state must be under the account's real home");
  }
  checkHubDirectory(path);
}

export function requireInstalledDashboard() {
  const versions = join(defaultSettingsDir(), "versions");
  const selected = dirname(dirname(import.meta.dir));
  if (dirname(selected) !== versions || !/^[0-9a-f]{40}$/.test(selected.slice(versions.length + 1)) ||
      process.cwd() !== selected) throw new Error("Run the private dashboard through its trusted launcher");
  checkHubDirectory(selected);
}

function acquireLock(path: string) {
  for (const suffix of ["-journal", "-wal", "-shm"]) checkHubEntry(path + suffix, "file", true);
  if (!checkHubEntry(path, "file", true)) {
    try { writeFileSync(path, "", { mode: 0o600, flag: "wx" }); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  checkHubEntry(path, "file");
  const lock = new Database(path);
  try {
    lock.exec("PRAGMA busy_timeout = 0; BEGIN EXCLUSIVE;");
    return lock;
  } catch (error) {
    lock.close();
    if (/locked|busy/i.test((error as Error).message)) throw new Error("A dashboard hub is already active");
    throw error;
  }
}

function openssl(...args: string[]) {
  const result = Bun.spawnSync(["/usr/bin/openssl", ...args], { stdout: "pipe", stderr: "pipe",
    env: { PATH: "/usr/bin:/bin", LANG: "C", OPENSSL_CONF: "/etc/ssl/openssl.cnf" } });
  if (result.exitCode) throw new Error("Unable to issue the per-run dashboard certificate");
}

function credentials(stateDir: string, hostname: string) {
  const issuerPath = join(stateDir, "issuer.pem");
  const issuerKeyPath = join(stateDir, "issuer-key.pem");
  checkHubEntry(issuerPath, "file");
  checkHubEntry(issuerKeyPath, "file");
  const issuer = new X509Certificate(readFileSync(issuerPath));
  if (!issuer.ca || !issuer.checkPrivateKey(createPrivateKey(readFileSync(issuerKeyPath)))) {
    throw new Error("The dashboard issuer certificate and key do not match");
  }
  const now = Date.now();
  if (Date.parse(issuer.validFrom) > now || Date.parse(issuer.validTo) <= now) {
    throw new Error("The dashboard issuer is outside its validity interval");
  }
  const stage = mkdtempSync(join(stateDir, ".leaf-"));
  try {
    const req = join(stage, "request.pem");
    const keyPath = join(stage, "key.pem");
    const certPath = join(stage, "cert.pem");
    const extensions = join(stage, "extensions.cnf");
    writeFileSync(extensions, `basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:${hostname}
`, { mode: 0o600, flag: "wx" });
    openssl("req", "-new", "-nodes", "-newkey", "rsa:2048", "-keyout", keyPath, "-out", req,
      "-subj", "/CN=" + hostname);
    openssl("x509", "-req", "-in", req, "-CA", issuerPath, "-CAkey", issuerKeyPath, "-out", certPath,
      "-set_serial", "0x" + randomBytes(16).toString("hex"), "-days", "1", "-extfile", extensions);
    const key = readFileSync(keyPath);
    const cert = readFileSync(certPath);
    const leaf = new X509Certificate(cert);
    if (!leaf.checkHost(hostname, { subject: "never", wildcards: false }) || !leaf.checkIssued(issuer) ||
        !leaf.verify(issuer.publicKey) || !leaf.checkPrivateKey(createPrivateKey(key)) ||
        Date.parse(leaf.validFrom) > Date.now() || Date.parse(leaf.validTo) <= Date.now()) {
      throw new Error("The per-run certificate did not verify");
    }
    return { key, cert };
  } finally { rmSync(stage, { recursive: true, force: true }); }
}

function equal(actual: string, expected: string) {
  const left = Buffer.from(actual);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function response(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...securityHeaders, ...extra } });
}

function failure(error: unknown) {
  if (error instanceof HubFault) return response({ schemaVersion: 1, reason: error.reason,
    ...(error.field ? { field: error.field } : {}) }, error.status);
  return response({ schemaVersion: 1, reason: "state_unavailable" }, 503);
}

function authorize(request: Request, scheme: string, credentials: string, browser: boolean) {
  const header = request.headers.get("authorization");
  if (!header) {
    return response({ schemaVersion: 1, reason: "bad_credentials" }, 401,
      browser ? { "WWW-Authenticate": 'Basic realm="Workstream dashboard", charset="UTF-8"' } : {});
  }
  if (!equal(header, scheme + " " + credentials)) return response({ schemaVersion: 1, reason: "bad_credentials" }, 403);
}

function selectors(url: URL) {
  return {
    storeId: url.searchParams.get("storeId"),
    grantId: url.searchParams.get("grantId"),
    eventId: url.searchParams.get("eventId"),
    revision: Number(url.searchParams.get("revision") ?? NaN),
    questionId: url.searchParams.get("questionId"),
    pairingId: url.searchParams.get("pairingId"),
  };
}

async function body(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) {
    throw new HubFault(400, "invalid_report");
  }
  const reader = request.body.getReader();
  const limit = 2 * maxHubReportBytes + 4096;
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) throw new HubFault(422, "invalid_report", "report");
      text += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof HubFault) throw error;
    throw new HubFault(400, "invalid_report");
  }
}

function ownerHandler(store: HubStore, scope: string, access: HubAccess, secret: string) {
  return async (request: Request): Promise<Response> => {
    if (request.headers.get("host") !== adminHostname ||
        [...request.headers.keys()].some((key) => key.startsWith("sec-fetch-") ||
          ["origin", "referer", "cookie", "sec-ch-ua"].includes(key))) return response({ reason: "bad_credentials" }, 403);
    const refused = authorize(request, "Bearer", secret, false);
    if (refused) return refused;
    const url = new URL(request.url);
    if (!url.pathname.startsWith(scope + "/")) return response({ reason: "scope_mismatch" }, 404);
    const action = url.pathname.slice(scope.length + 1);
    try {
      if (request.method === "GET") {
        if (action === "meta") return response(store.metadata(access));
        if (action === "receipt") {
          const receipt = store.receipt(access, selectors(url));
          return receipt ? response(receipt) : response({ reason: "not_found" }, 404);
        }
        if (action === "question") return response(store.inspectQuestion(access, selectors(url)));
      }
      if (request.method === "POST") {
        if (action === "publish") return response(store.publish(access, await body(request)));
        switch (action) {
          case "activate": return response(store.activate(access, parseHubRequest(await body(request))));
          case "withdraw": return response(store.withdraw(access, parseHubRequest(await body(request))));
          case "attempt": return response(store.issueAttempt(access, parseHubRequest(await body(request))));
          case "pair":
          case "unpair": {
            const raw = await body(request);
            return response(store.pair(access, action === "pair" ? "set" : "remove", parseHubRequest(raw), raw));
          }
        }
      }
      return response({ reason: "scope_mismatch" }, 404);
    } catch (error) { return failure(error); }
  };
}

async function browserAssets(scope: string, repository: string | undefined) {
  const build = await Bun.build({ entrypoints: [join(import.meta.dir, "dashboard.ts")], target: "browser" });
  if (!build.success || build.outputs.length !== 1) throw new Error("Could not build the dashboard assets");
  const template = await Bun.file(join(import.meta.dir, "index.html")).text();
  const marker = "<!-- private dashboard configuration -->";
  if (!template.includes(marker)) throw new Error("Dashboard template is missing its configuration marker");
  const html = template.replace(marker, '<script src="/dashboard-config.js"></script>');
  return new Map<string, { bytes: string | Blob; type: string }>([
    ["/", { bytes: html, type: "text/html; charset=utf-8" }],
    ["/dashboard.css", { bytes: await Bun.file(join(import.meta.dir, "dashboard.css")).text(), type: "text/css; charset=utf-8" }],
    ["/dashboard.js", { bytes: build.outputs[0], type: "text/javascript; charset=utf-8" }],
    ["/dashboard-config.js", { bytes: `window.workstreamHub = ${JSON.stringify({ scope, repository })};`,
      type: "text/javascript; charset=utf-8" }],
  ]);
}

function browserHandler(store: HubStore, scope: string, access: HubAccess, secret: string, url: () => URL,
  assets: Awaited<ReturnType<typeof browserAssets>>) {
  return (request: Request): Response => {
    const site = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    if (request.headers.get("host") !== url().host || (origin && origin !== url().origin) ||
        (site !== null && site !== "same-origin" && site !== "none")) return response({ reason: "bad_credentials" }, 403);
    const refused = authorize(request, "Basic", btoa("owner:" + secret), true);
    if (refused) return refused;
    const path = new URL(request.url);
    if (request.method !== "GET") return response({ reason: "method_not_allowed" }, 405, { Allow: "GET" });
    try {
      if (path.pathname === scope + "/view") return response(store.view(access));
      if (path.pathname === scope + "/open") {
        const destination = store.redirect(access, selectors(path));
        if (destination) return new Response(null, { status: 303, headers: { ...securityHeaders, Location: destination } });
        return new Response("This chat link is out of date. Return to the dashboard and refresh.", {
          status: 409, headers: { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      const asset = assets.get(path.pathname);
      if (asset) return new Response(asset.bytes, { headers: { ...securityHeaders, "Content-Type": asset.type } });
      return response({ reason: "scope_mismatch" }, 404);
    } catch (error) { return failure(error); }
  };
}

export async function startHub(options: HubOptions) {
  if (![options.workspaceId, options.workstreamId].every((id) => /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(id)) ||
      !options.source.trim() || options.source.length > 500 || /[\x00-\x1f\x7f]/.test(options.source) ||
      (options.repository && !/^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(options.repository))) {
    throw new Error("Invalid dashboard binding");
  }
  const settingsDir = options.settingsDir ?? options.stateDir;
  safePrivatePath(settingsDir);
  safePrivatePath(options.stateDir);
  const clock = macContinuousClock();
  const scope = scopedPath(options);
  const lock = acquireLock(join(settingsDir, "instance.sqlite"));
  const socket = join(settingsDir, "owner.sock");
  let store: HubStore | undefined;
  let admin: Bun.Server<undefined> | undefined;
  let browser: Bun.Server<undefined> | undefined;
  let ownsSocket = false;
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    void browser?.stop(true);
    void admin?.stop(true);
    if (ownsSocket) rmSync(socket, { force: true });
    store?.close();
    lock.close();
  }

  try {
    if (Buffer.byteLength(socket) >= 104) throw new Error("Dashboard socket path is too long");
    const db = join(options.stateDir, "dashboard.sqlite");
    for (const suffix of ["", "-journal", "-wal", "-shm"]) checkHubEntry(db + suffix, "file", true);
    const wasSocket = checkHubEntry(socket, "socket", true);
    const hostname = randomBytes(16).toString("hex") + ".workstream.localhost";
    const tls = credentials(options.stateDir, hostname);
    const assets = await browserAssets(scope, options.repository);
    const browserSecret = randomBytes(24).toString("base64url");
    const adminSecret = randomBytes(24).toString("base64url");
    if (!checkHubEntry(db, "file", true)) writeFileSync(db, "", { mode: 0o600, flag: "wx" });
    const binding = { workspaceId: options.workspaceId, workstreamId: options.workstreamId, source: options.source,
      repository: options.repository };
    store = new HubStore(db, binding, clock);
    if (wasSocket) rmSync(socket);
    admin = Bun.serve({ unix: socket, fetch: ownerHandler(store, scope, { ...binding, role: "admin" }, adminSecret) });
    ownsSocket = true;
    chmodSync(socket, 0o600);
    checkHubEntry(socket, "socket");
    let url: URL;
    browser = Bun.serve({ hostname: "127.0.0.1", port: 0, tls,
      fetch: browserHandler(store, scope, { ...binding, role: "browser" }, browserSecret, () => url, assets) });
    url = new URL(`https://${hostname}:${browser.port}/`);
    return { url, socket, browserSecret, adminSecret, close };
  } catch (error) {
    close();
    throw error;
  }
}
