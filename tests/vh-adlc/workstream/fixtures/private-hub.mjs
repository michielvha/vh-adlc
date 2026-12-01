import { chmod, copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createHash, X509Certificate } from "node:crypto";
import { dirname, join } from "node:path";
import { userInfo } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Database } from "bun:sqlite";

export const binding = { workspaceId: "local", workstreamId: "mac", source: "Mac workstream" };
export const repository = "https://github.com/example/dashboard-fixture";
export const scope = "/api/v1/local/mac";

function openssl(...args) {
  const result = Bun.spawnSync(["/usr/bin/openssl", ...args], { stdout: "pipe", stderr: "pipe" });
  if (result.exitCode) throw new Error("Could not create fixture certificate");
}

async function makeIssuer(directory) {
  const config = join(directory, "issuer.cnf");
  await writeFile(config, `[req]
distinguished_name=subject
x509_extensions=ca
[subject]
[ca]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
nameConstraints=critical,permitted;DNS:.workstream.localhost,permitted;IP:127.0.0.1/255.255.255.255
`, { mode: 0o600 });
  openssl("req", "-x509", "-nodes", "-newkey", "rsa:2048", "-subj", "/CN=Disposable workstream browser fixture",
    "-days", "1", "-config", config, "-keyout", join(directory, "issuer-key.pem"), "-out", join(directory, "issuer.pem"));
  await rm(config);
}

export async function makeFixture() {
  const directory = await mkdtemp(join(userInfo().homedir, ".vh-hub-browser-"));
  const clerk = process.env.WORKSTREAM_INSTALLED_SCRIPTS;
  const modules = clerk ? pathToFileURL(clerk + "/") : new URL("../../../../plugins/vh-adlc/scripts/workstream/", import.meta.url);
  try {
    const { startHub } = await import(new URL("hub-server.ts", modules).href);
    const chosenCA = process.env.WORKSTREAM_FIXTURE_CA_DIR;
    for (const name of ["issuer.pem", "issuer-key.pem"]) {
      if (chosenCA) await copyFile(join(chosenCA, name), join(directory, name));
    }
    if (!chosenCA) await makeIssuer(directory);
    const cert = join(directory, "issuer.pem");
    await chmod(cert, 0o600);
    await chmod(join(directory, "issuer-key.pem"), 0o600);
    return { directory, cert, externalTrust: Boolean(chosenCA),
      start: () => startHub({ ...binding, stateDir: directory, repository }),
      close: () => rm(directory, { recursive: true, force: true }) };
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
}

export async function browserProfile(engine, fixture, executable) {
  const profile = join(fixture.directory, engine);
  await mkdir(profile, { mode: 0o700 });
  if (fixture.externalTrust) return profile;
  if (engine === "chromium") {
    // Fixture-only Chrome profile trust database. Chromium still validates the
    // issuer, name and certificate. The account trust store is untouched.
    // https://chromium.googlesource.com/chromium/src/+/main/components/server_certificate_database/
    const raw = new X509Certificate(await Bun.file(fixture.cert).text()).raw;
    const directory = join(profile, "Default");
    await mkdir(directory, { mode: 0o700 });
    const db = new Database(join(directory, "ServerCertificate"));
    try {
      db.exec(`CREATE TABLE meta (key LONGVARCHAR NOT NULL UNIQUE PRIMARY KEY, value LONGVARCHAR);
        INSERT INTO meta VALUES ('version', '1'), ('last_compatible_version', '1');
        CREATE TABLE certificates (sha256hash_hex TEXT PRIMARY KEY, der_cert BLOB NOT NULL, trust_settings BLOB NOT NULL);`);
      // CertificateMetadata.trust.trust_type = TRUSTED, version 1 encoding.
      db.run("INSERT INTO certificates VALUES (?, ?, ?)", [createHash("sha256").update(raw).digest("hex"), raw,
        Buffer.from([0x0a, 0x02, 0x08, 0x03])]);
    } finally { db.close(); }
  } else {
    const libraryPath = dirname(executable);
    const script = fileURLToPath(new URL("./firefox-trust.mjs", import.meta.url));
    const result = Bun.spawnSync([process.execPath, script, join(libraryPath, "libnss3.dylib"), profile, fixture.cert],
      { env: { ...process.env, DYLD_LIBRARY_PATH: libraryPath }, stdout: "pipe", stderr: "pipe" });
    if (result.exitCode) throw new Error(result.stderr.toString());
  }
  return profile;
}

export async function wrongCertificates(fixture, retired) {
  const temp = await mkdtemp(join(fixture.directory, ".retired-"));
  const request = join(temp, "request.pem");
  const key = join(temp, "key.pem");
  const cert = join(temp, "cert.pem");
  const config = join(temp, "extensions.cnf");
  try {
    await writeFile(config, `[req]
distinguished_name=subject
x509_extensions=leaf
[subject]
[leaf]
basicConstraints=critical,CA:FALSE
subjectAltName=DNS:${retired.hostname}
`, { mode: 0o600 });
    openssl("req", "-x509", "-nodes", "-newkey", "rsa:2048", "-subj", "/CN=" + retired.hostname,
      "-days", "1", "-config", config, "-keyout", key, "-out", cert);
    const unrelated = { key: await Bun.file(key).text(), cert: await Bun.file(cert).text() };
    await writeFile(config, "subjectAltName=IP:127.0.0.1\nextendedKeyUsage=serverAuth\n", { mode: 0o600 });
    openssl("req", "-new", "-nodes", "-newkey", "rsa:2048", "-subj", "/CN=127.0.0.1",
      "-keyout", key, "-out", request);
    openssl("x509", "-req", "-in", request, "-CA", fixture.cert, "-CAkey", join(fixture.directory, "issuer-key.pem"),
      "-out", cert, "-days", "1", "-set_serial", "0x7592", "-extfile", config);
    return [unrelated, { key: await Bun.file(key).text(), cert: await Bun.file(cert).text() }];
  } finally { await rm(temp, { recursive: true, force: true }); }
}

export function owner(hub) {
  return async (action, input) => {
    const response = await fetch("http://workstream-admin.localhost" + scope + "/" + action, {
      unix: hub.socket, headers: { authorization: "Bearer " + hub.adminSecret, "content-type": "application/json" },
      ...(input ? { method: "POST", body: JSON.stringify({ schemaVersion: 1, ...input }) } : {}),
    });
    if (!response.ok) throw new Error(`Fixture ${action}: ${response.status} ${await response.text()}`);
    return response.json();
  };
}

export async function publish(call, age = 120_000, overrides = {}) {
  const metadata = await call("meta");
  const { storeId, grantId } = await call("activate", { storeId: metadata.storeId, grantGeneration: metadata.grantGeneration, maxAgeMs: age });
  const { revision: baseRevision } = await call("meta");
  const observedAt = new Date().toISOString();
  const selectors = { storeId, grantId, baseRevision, observedAt };
  const { attemptId } = await call("attempt", selectors);
  const session = { id: "worker", name: "Mac dashboard worker", state: "blocked", activity: "Waiting for a choice",
    checkedAt: observedAt, blockers: [{ id: "163", label: "Cookie wait" }], next: "Compare the build at \x60cafebabe\x60. Leave deadline and deadbeef as text.",
    owner: "Choose an option", host: "Mac", harness: "Claude Code" };
  const report = { schemaVersion: 1, ...binding, observedAt, historyCoverage: "partial",
    historyRange: { start: "2026-11-25T01:00:00.000Z", end: "2026-11-27T23:10:00.000Z" },
    sessions: [session, { ...session, id: "attention", name: "No question recorded", state: "attention", blockers: [] },
      { ...session, id: "archived", name: "Archived worker #40", state: "done", archived: true, blockers: [] },
      { ...session, id: "legacy-archive", name: "Older archived worker", state: "done", activity: "Stopped and archived", blockers: [] },
      { ...session, id: "finished", name: "Finished worker", state: "done", archived: false, activity: "Archived on another machine", blockers: [] }],
    referenceRepository: repository,
    references: [{ kind: "pull-request", number: 163, state: "draft" }, { kind: "issue", number: 40, state: "closed" }],
    questions: [
      { id: "cookie", sessionId: "worker", title: "Cookie wait", reason: "Choose how to proceed",
        target: "PR #163", targetRevision: "9d51f135", channel: "Orchestrator chat",
        recommendation: "Narrow keeps the longer wait documented while leaving the test in place.",
        options: [{ id: "narrow", label: "Narrow", detail: "Document 35 seconds", authorization: "Update docs", recommended: true, reply: "cookie: narrow" },
          { id: "park", label: "Park", detail: "Keep the issue open", reply: "cookie:  park" }] },
      { id: "unknown", sessionId: null, title: "Unassigned question", reason: '<img src="https://example.invalid/bad">', options: [] },
    ],
    deliveries: [{ id: "d", title: "First delivered patch", recordedAt: "2026-11-26T00:00:00.000Z",
      detail: "Includes PR #163 and commit 9d51f135, alongside #40. See issue #163 and #999999. [Explicit issue](" + repository + "/issues/163). https://example.invalid/#99",
      recordedPrecision: "day", source: repository + "/pull/1" }],
    decisions: [{ id: "s", title: "Schedule decision", detail: '"Merge PR #164 at deadbeef. Merge 165 at abcdefa"',
      recordedAt: "2026-11-27T21:00:00.000Z", source: "https://example.invalid/ignore" }],
    ...overrides,
  };
  const prepared = JSON.stringify({ schemaVersion: 1, command: "prepare", status: "prepared", report }) + "\n";
  const { revision } = await call("publish", { ...selectors, attemptId, prepared, eventId: crypto.randomUUID() });
  const { pairingId } = await call("pair", { storeId, grantId, revision, requestId: crypto.randomUUID(),
    questionId: "cookie", expectedPairingId: null, pairingProtocol: metadata.pairingProtocol,
    url: "https://claude.ai/code/session_dashboardfixture" });
  return { storeId, grantId, revision, pairingId, questionId: "cookie" };
}
