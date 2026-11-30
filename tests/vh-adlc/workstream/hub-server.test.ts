import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import { namedStoreDir, startHub } from "../../../plugins/vh-adlc/scripts/workstream/hub-server";

const binding = { workspaceId: "local", workstreamId: "mac", source: "Mac" };
const scope = "/api/v1/local/mac";

function fixture() {
  const stateDir = mkdtempSync(join(userInfo().homedir, ".vh-hub-test-"));
  const cert = join(stateDir, "issuer.pem");
  const key = join(stateDir, "issuer-key.pem");
  const config = join(stateDir, "issuer.cnf");
  writeFileSync(config, `[req]
distinguished_name=subject
x509_extensions=ca
[subject]
[ca]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
`, { mode: 0o600 });
  const make = Bun.spawnSync(["/usr/bin/openssl", "req", "-x509", "-nodes", "-newkey", "rsa:2048",
    "-subj", "/CN=Dashboard disposable fixture issuer", "-days", "1",
    "-config", config, "-keyout", key, "-out", cert], { stdout: "pipe", stderr: "pipe" });
  if (make.exitCode) throw new Error(make.stderr.toString());
  chmodSync(cert, 0o600);
  chmodSync(key, 0o600);
  const remove = () => rmSync(stateDir, { recursive: true, force: true });
  const start = () => startHub({ ...binding, stateDir });
  return { start, stateDir, cert, key, remove };
}

async function request(url: URL, cert: string, route: string, headers: HeadersInit = {}) {
  const args = [...new Headers(headers).entries()].flatMap(([key, value]) => ["-H", key + ": " + value]);
  const command = Bun.spawn(["/usr/bin/curl", "--silent", "--show-error", "--max-time", "3",
    "--noproxy", "*", "--resolve", `${url.hostname}:${url.port}:127.0.0.1`, "--cacert", cert,
    "--include", ...args, new URL(route, url).href], { stdout: "pipe", stderr: "pipe" });
  const [output, error, exit] = await Promise.all([
    new Response(command.stdout).text(), new Response(command.stderr).text(), command.exited,
  ]);
  if (exit) throw new Error(error);
  const status = Number(output.match(/^HTTP\/\S+ (\d+)/)?.[1]);
  return { status, output };
}

const macTest = process.platform === "darwin" ? test : test.skip;

macTest("the private browser and Unix-socket roles reject invalid requests before scope access", async () => {
  const f = fixture();
  try {
    const hub = await f.start();
    try {
      expect(hub.url.hostname).toMatch(/^[a-f0-9]{32}\.workstream\.localhost$/);
      expect(hub.url.protocol).toBe("https:");
      const browser = "Basic " + btoa("owner:" + hub.browserSecret);
      const admin = "Bearer " + hub.adminSecret;
      expect((await request(hub.url, f.cert, scope + "/view")).status).toBe(401);
      const page = await request(hub.url, f.cert, scope + "/view", { Authorization: browser });
      expect(page.status).toBe(200);
      expect(page.output).toContain('"state":"empty"');
      expect(page.output.toLowerCase()).toContain("cache-control: no-store");
      expect(page.output.toLowerCase()).toContain("frame-ancestors 'none'");
      for (const [key, value] of [["Host", "other.localhost"], ["Origin", "https://other.invalid"],
        ["Sec-Fetch-Site", "cross-site"]]) {
        expect((await request(hub.url, f.cert, scope + "/view", { [key]: value, Authorization: browser })).status).toBe(403);
      }
      expect((await request(hub.url, f.cert, scope + "/view", { Authorization: admin })).status).toBe(403);
      expect((await request(hub.url, f.cert, "/api/v1/local/other/view", { Authorization: browser })).status).toBe(404);
      const machine = (route: string, headers: HeadersInit, body?: unknown) => fetch("http://workstream-admin.localhost" + route, {
        unix: hub.socket,
        headers: { ...headers, ...(body ? { "content-type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body), method: "POST" } : {}),
      });
      expect((await machine(scope + "/meta", {})).status).toBe(401);
      expect((await machine(scope + "/meta", { Authorization: "Bearer " + hub.browserSecret })).status).toBe(403);
      expect((await machine(scope + "/meta", { Authorization: admin, "Sec-Fetch-Site": "same-origin" })).status).toBe(403);
      expect((await machine("/api/v1/other/mac/meta", { Authorization: admin })).status).toBe(404);
      const initial = await (await machine(scope + "/meta", { Authorization: admin })).json();
      const missing = await machine(scope + "/activate", { Authorization: admin }, { schemaVersion: 1 });
      expect(missing.status).toBe(422);
      expect(await missing.json()).toMatchObject({ field: "grantGeneration" });
      expect(await (await machine(scope + "/meta", { Authorization: admin })).json()).toEqual(initial);
      for (const schemaVersion of [undefined, 7, 1]) {
        const response = await machine(scope + "/activate", { Authorization: admin }, {
          schemaVersion, storeId: initial.storeId, grantGeneration: initial.grantGeneration,
        });
        expect(response.status).toBe(schemaVersion === 1 ? 200 : 422);
        if (schemaVersion !== 1) expect(await response.json()).toMatchObject({ reason: "unsupported_api", field: "schemaVersion" });
      }
      const result = await machine(scope + "/meta", { Authorization: admin });
      expect(await result.json()).toMatchObject({ schemaVersion: 1, grantId: expect.any(String) });
      expect((await request(hub.url, f.cert, scope + "/meta", { Authorization: browser })).status).toBe(404);
      await expect(f.start()).rejects.toThrow("A dashboard hub is already active");
    } finally { hub.close(); }
  } finally { f.remove(); }
});

macTest("unsafe paths and unrelated TLS fail, and a new process identity retires the old host and credentials", async () => {
  const f = fixture();
  try {
    const unsafe = join(f.stateDir, "dashboard.sqlite");
    symlinkSync(f.cert, unsafe);
    await expect(f.start()).rejects.toThrow();
    rmSync(unsafe);
    chmodSync(f.stateDir, 0o755);
    await expect(f.start()).rejects.toThrow();
    chmodSync(f.stateDir, 0o700);
    const wrongCert = join(f.stateDir, "wrong.pem");
    writeFileSync(wrongCert, readFileSync("/etc/ssl/cert.pem"), { mode: 0o600 });
    const first = await f.start();
    try {
      await expect(request(first.url, wrongCert, "/")).rejects.toThrow();
    } finally { first.close(); }
    const second = await f.start();
    try {
      expect(second.url.hostname).not.toBe(first.url.hostname);
      expect(second.browserSecret).not.toBe(first.browserSecret);
      expect(second.adminSecret).not.toBe(first.adminSecret);
      expect((await request(second.url, f.cert, scope + "/view", {
        Authorization: "Basic " + btoa("owner:" + first.browserSecret),
      })).status).toBe(403);
      const databasePath = join(f.stateDir, "dashboard.sqlite");
      const original = readFileSync(databasePath);
      const forbidden = await fetch("http://workstream-admin.localhost" + scope + "/pair", {
        unix: second.socket, method: "POST",
        headers: { authorization: "Bearer " + first.adminSecret, "content-type": "application/json" },
        body: JSON.stringify({ schemaVersion: 1, pairingProtocol: 2 }),
      });
      expect(forbidden.status).toBe(403);
      expect(await forbidden.json()).toMatchObject({ reason: "bad_credentials" });
      expect(readFileSync(databasePath)).toEqual(original);
    } finally { second.close(); }
  } finally { f.remove(); }
});

macTest("an unsupported store is left byte-identical and no administrator socket is started", async () => {
  const f = fixture();
  try {
    const path = join(f.stateDir, "dashboard.sqlite");
    const db = new Database(path);
    db.exec("PRAGMA user_version=9; CREATE TABLE fixture (value TEXT); INSERT INTO fixture VALUES ('preserve')");
    db.close();
    chmodSync(path, 0o600);
    const original = readFileSync(path);
    await expect(f.start()).rejects.toThrow("Unsupported dashboard store schema");
    expect(readFileSync(path)).toEqual(original);
    expect(await Bun.file(join(f.stateDir, "owner.sock")).exists()).toBe(false);
  } finally { f.remove(); }
});

macTest("a named current hub uses its own issuer and leaves the preceding unnamed store alone", async () => {
  const preceding = fixture();
  const currentIssuer = fixture();
  try {
    const previousDb = join(preceding.stateDir, "dashboard.sqlite");
    const previousStage = join(preceding.stateDir, ".leaf-interrupted");
    const db = new Database(previousDb);
    db.exec("PRAGMA user_version=1; CREATE TABLE preserved (value TEXT); INSERT INTO preserved VALUES ('previous report')");
    db.close();
    chmodSync(previousDb, 0o600);
    mkdirSync(previousStage, { mode: 0o700 });
    const marker = join(previousStage, "marker");
    writeFileSync(marker, "keep this stage", { mode: 0o600 });
    const protectedPaths = [previousDb, preceding.cert, preceding.key, marker];
    const original = protectedPaths.map(path => readFileSync(path));

    for (const invalid of [undefined, "", "..", "../old", "same\n", "_first", "x".repeat(42)]) {
      expect(() => namedStoreDir(preceding.stateDir, invalid)).toThrow("Use --store");
      expect(protectedPaths.map(path => readFileSync(path))).toEqual(original);
    }
    const selected = namedStoreDir(preceding.stateDir, "same");
    expect(selected).toBe(join(preceding.stateDir, "stores-v2", "same"));
    mkdirSync(join(preceding.stateDir, "stores-v2"), { mode: 0o700 });
    mkdirSync(selected, { mode: 0o700 });
    copyFileSync(currentIssuer.cert, join(selected, "issuer.pem"));
    copyFileSync(currentIssuer.key, join(selected, "issuer-key.pem"));
    const hub = await startHub({ ...binding, stateDir: selected, settingsDir: preceding.stateDir });
    try {
      expect((await request(hub.url, currentIssuer.cert, "/")).status).toBe(401);
      await expect(request(hub.url, preceding.cert, "/")).rejects.toThrow();
      expect(protectedPaths.map(path => readFileSync(path))).toEqual(original);
    } finally { hub.close(); }
  } finally { currentIssuer.remove(); preceding.remove(); }
});

macTest("authorized HTTPS navigation emits the exact Codex handoff and retired links have no destination", async () => {
  const f = fixture();
  try {
    const hub = await f.start();
    try {
      const ownerPost = async (action: string, body: Record<string, unknown>) => {
        const response = await fetch("http://workstream-admin.localhost" + scope + "/" + action, {
          unix: hub.socket, method: "POST",
          headers: { authorization: "Bearer " + hub.adminSecret, "content-type": "application/json" },
          body: JSON.stringify({ schemaVersion: 1, ...body }),
        });
        expect(response.status).toBe(200);
        return response.json();
      };
      const initial = await (await fetch("http://workstream-admin.localhost" + scope + "/meta", {
        unix: hub.socket, headers: { authorization: "Bearer " + hub.adminSecret },
      })).json();
      const { storeId, grantId } = await ownerPost("activate", { storeId: initial.storeId, grantGeneration: initial.grantGeneration });
      const observedAt = new Date().toISOString();
      const { attemptId } = await ownerPost("attempt", { storeId, grantId, baseRevision: 0, observedAt });
      const { revision } = await ownerPost("publish", {
        storeId, grantId, baseRevision: 0, observedAt, attemptId, eventId: "codex-event",
        prepared: JSON.stringify({ schemaVersion: 1, command: "prepare", status: "prepared", report: {
          schemaVersion: 1, ...binding, observedAt, historyCoverage: "unknown", decisions: [], deliveries: [],
          sessions: [], questions: [{ id: "codex-question", sessionId: null, title: "Open the local chat",
            reason: "Confirm the intended chat", options: [] }],
        } }),
      });
      const target = { storeId, grantId, revision, questionId: "codex-question" };
      const url = "codex://threads/01a22e78-1af9-7470-91a2-cb02677717d7";
      const { pairingId } = await ownerPost("pair", { ...target, requestId: "pair-codex", expectedPairingId: null, pairingProtocol: 2,
        provider: "codex", url });
      const route = scope + "/open?" + new URLSearchParams({ ...target, revision: String(revision), pairingId });
      const browser = { Authorization: "Basic " + btoa("owner:" + hub.browserSecret) };
      const paired = await request(hub.url, f.cert, route, browser);
      expect(paired.status).toBe(303);
      expect(paired.output.toLowerCase()).toContain("location: " + url);
      expect(paired.output.toLowerCase()).toContain("referrer-policy: no-referrer");
      await ownerPost("unpair", { ...target, requestId: "retire-codex", expectedPairingId: pairingId, pairingProtocol: 2 });
      const retired = await request(hub.url, f.cert, route, browser);
      expect(retired.status).toBe(409);
      expect(retired.output.toLowerCase()).not.toContain("location:");
    } finally { hub.close(); }
  } finally { f.remove(); }
});
