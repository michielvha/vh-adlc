import { readFile } from "node:fs/promises";

const startMarker = "<!-- vh-adlc:workstream:start -->";
const endMarker = "<!-- vh-adlc:workstream:end -->";
const dataMarker = "<!-- vh-adlc:workstream:data:v1";
const dashboardSlot = '<script type="application/json" id="ledger-snapshot">null</script>';

export const sessionStates = Object.freeze({
  active: "In progress",
  blocked: "Blocked",
  attention: "Needs you",
  unknown: "Unknown",
  done: "Finished",
  failed: "Failed",
});

function requireFields(value, fields, label, optional = []) {
  if (value === null || typeof value !== "object" || Array.isArray(value) ||
      !fields.every((key) => Object.hasOwn(value, key)) ||
      Object.keys(value).some((key) => !fields.includes(key) && !optional.includes(key))) {
    throw new Error(label + " has missing or unsupported fields");
  }
  return value;
}

function line(value, label) {
  if (typeof value !== "string" || !value.trim() || value.length > 500 || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new Error(label + " must be a short, nonempty line of text");
  }
  return value;
}

function identifier(value, label) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(value)) {
    throw new Error(label + " is not a valid ID");
  }
  return value;
}

function instant(value, label) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    throw new Error(label + " must be an ISO timestamp in UTC");
  }
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf()) || date.toISOString() !== value) {
    throw new Error(label + " must be an ISO timestamp in UTC");
  }
  return value;
}

const referenceStates = {
  issue: ["open", "closed"],
  "pull-request": ["open", "draft", "closed", "merged"],
};

function forgeReference(input) {
  const { kind, number, state } = requireFields(input, ["kind", "number", "state"], "GitHub reference");
  if (typeof kind !== "string" || !Object.hasOwn(referenceStates, kind) ||
      !referenceStates[kind].includes(state) || !Number.isSafeInteger(number) || number < 1) {
    throw new Error("Invalid GitHub reference");
  }
  return { kind, number, state };
}

function sessionRecord(input) {
  const row = requireFields(input,
    ["id", "name", "state", "activity", "blockers", "next", "owner", "host", "harness", "checkedAt"], "Session", ["reference"]);
  if (typeof row.state !== "string" || !Object.hasOwn(sessionStates, row.state)) {
    throw new Error("Unsupported session state");
  }
  if (!Array.isArray(row.blockers)) throw new Error("Blockers must be a list");
  if (row.state === "blocked" && row.blockers.length === 0) {
    throw new Error("A blocked session must name its blockers");
  }
  const blockers = row.blockers.map((input) => {
    const blocker = requireFields(input, ["id", "label"], "Blocker");
    return { id: identifier(blocker.id, "Blocker"), label: line(blocker.label, "Blocker label") };
  });
  if (new Set(blockers.map(({ id }) => id)).size !== blockers.length) {
    throw new Error("Duplicate blocker ID");
  }
  return {
    id: identifier(row.id, "Session ID"),
    name: line(row.name, "Session name"),
    state: row.state,
    activity: line(row.activity, "Activity"),
    blockers,
    next: line(row.next, "Next step"),
    owner: line(row.owner, "Owner action"),
    host: line(row.host, "Host"),
    harness: line(row.harness, "Harness"),
    checkedAt: row.checkedAt === null ? null : instant(row.checkedAt, "Session check"),
    ...(Object.hasOwn(row, "reference") ? { reference: forgeReference(row.reference) } : {}),
  };
}

function sessionList(value, publishedAt) {
  if (!Array.isArray(value)) throw new Error("Sessions must be a list");
  const sessions = value.map(sessionRecord);
  if (new Set(sessions.map(({ id }) => id)).size !== sessions.length) {
    throw new Error("Duplicate session ID");
  }
  if (sessions.some(({ checkedAt }) => checkedAt !== null && checkedAt > publishedAt)) {
    throw new Error("A session check is newer than its publication");
  }
  return sessions;
}

function outcomeList(value, publishedAt) {
  if (!Array.isArray(value)) throw new Error("Outcomes must be a list");
  const outcomes = value.map((input) => {
    const outcome = requireFields(input, ["id", "kind", "title", "detail", "recordedAt"], "Outcome", ["source", "sessionId"]);
    if (!["built", "decision"].includes(outcome.kind)) throw new Error("Unsupported outcome kind");
    const recordedAt = instant(outcome.recordedAt, "Outcome date");
    if (recordedAt > publishedAt) throw new Error("An outcome is newer than its publication");

    const record = {
      id: identifier(outcome.id, "Outcome ID"),
      kind: outcome.kind,
      title: line(outcome.title, "Outcome title"),
      detail: line(outcome.detail, "Outcome detail"),
      recordedAt,
    };
    if (Object.hasOwn(outcome, "sessionId")) {
      if (outcome.kind !== "decision") throw new Error("Only decisions can link to a session");
      record.sessionId = outcome.sessionId === null ? null : identifier(outcome.sessionId, "Decision session ID");
    }
    if (Object.hasOwn(outcome, "source")) {
      const source = URL.parse(line(outcome.source, "Outcome source"));
      if (source?.protocol !== "https:" || source.username || source.password) {
        throw new Error("Outcome source must be an HTTPS URL without credentials");
      }
      record.source = source.href;
    }
    return record;
  });
  if (new Set(outcomes.map(({ id }) => id)).size !== outcomes.length) {
    throw new Error("Duplicate outcome ID");
  }
  return outcomes.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

function version(input) {
  if (input.schemaVersion !== 1) throw new Error("Unsupported workstream schema version");
}

function askList(value) {
  if (!Array.isArray(value)) throw new Error("Pending questions must be a list");
  const asks = value.map((input) => {
    const ask = requireFields(input, ["id", "sessionId", "title", "reason", "target", "channel", "options"], "Pending question");
    if (!Array.isArray(ask.options) || !ask.options.length) throw new Error("A pending question needs reply options");
    const options = ask.options.map((input) => {
      const option = requireFields(input, ["label", "detail", "reply"], "Reply option");
      return {
        label: line(option.label, "Option label"),
        detail: line(option.detail, "Option effect"),
        reply: line(option.reply, "Exact reply"),
      };
    });
    if (new Set(options.map(({ reply }) => reply)).size !== options.length) throw new Error("Duplicate exact reply");
    return {
      id: identifier(ask.id, "Pending question ID"),
      sessionId: identifier(ask.sessionId, "Pending question session ID"),
      title: line(ask.title, "Pending question title"),
      reason: line(ask.reason, "Pending question reason"),
      target: line(ask.target, "Decision target"),
      channel: line(ask.channel, "Reply channel"),
      options,
    };
  });
  if (new Set(asks.map(({ id }) => id)).size !== asks.length) throw new Error("Duplicate pending question ID");
  return asks;
}

function checkRevision(value) {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error("Invalid snapshot revision");
}

function validateSnapshot(input) {
  const row = requireFields(input, ["schemaVersion", "revision", "publishedAt", "workstream", "sessions"], "Snapshot", ["outcomes", "progress", "asks"]);
  version(row);
  checkRevision(row.revision);
  const workstream = requireFields(row.workstream, ["id", "title", "description"], "Workstream");
  const publishedAt = instant(row.publishedAt, "Publication");
  const sessions = sessionList(row.sessions, publishedAt);
  const outcomes = Object.hasOwn(row, "outcomes") ? outcomeList(row.outcomes, publishedAt) : undefined;
  const asks = Object.hasOwn(row, "asks") ? askList(row.asks) : undefined;
  const sessionIds = new Set(sessions.map(({ id }) => id));
  for (const { id, sessionId } of outcomes ?? []) {
    if (typeof sessionId === "string" && !sessionIds.has(sessionId)) {
      throw new Error("Decision " + id + " references an unknown session");
    }
  }
  for (const { id, sessionId } of asks ?? []) {
    if (!sessionIds.has(sessionId)) throw new Error("Pending question " + id + " references an unknown session");
  }
  return {
    schemaVersion: row.schemaVersion,
    revision: row.revision,
    publishedAt,
    workstream: {
      id: identifier(workstream.id, "Workstream ID"),
      title: line(workstream.title, "Workstream title"),
      description: line(workstream.description, "Workstream description"),
    },
    sessions,
    ...(outcomes ? { outcomes } : {}),
    ...(asks ? { asks } : {}),
    ...(Object.hasOwn(row, "progress") ? { progress: line(row.progress, "Queue summary") } : {}),
  };
}

function managedSection(body) {
  const start = body.indexOf(startMarker);
  const end = body.indexOf(endMarker);
  const data = body.indexOf(dataMarker);
  if (start < 0 && end < 0 && data < 0) return null;
  if (start < 0 || end <= start || data <= start || data >= end ||
      body.lastIndexOf(startMarker) !== start || body.lastIndexOf(endMarker) !== end ||
      body.lastIndexOf(dataMarker) !== data ||
      body.slice(end - 5, end) !== "\n-->\n" || body[data + dataMarker.length] !== "\n") {
    throw new Error("Workstream ledger section is incomplete or ambiguous");
  }
  return { start, end: end + endMarker.length, json: body.slice(data + dataMarker.length + 1, end - 5) };
}

export function readSnapshot(body) {
  const section = managedSection(body);
  if (!section) throw new Error("The ledger has no workstream snapshot");
  return validateSnapshot(JSON.parse(section.json));
}

const markdownCell = (value) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/[\\\u0060*_[\]~|]/g, "\\$&");

function blockerText(blocker) {
  const prefix = /^\d+$/.test(blocker.id) ? "#" : "";
  return prefix + blocker.id + " " + blocker.label;
}

function renderOutcomes({ outcomes, sessions }) {
  if (!outcomes) return [];
  const sessionNames = new Map(sessions.map(({ id, name }) => [id, name]));
  const sections = [["built", "What’s been built"], ["decision", "What’s been decided"]];
  return [...sections.flatMap(([kind, label]) => {
    const entries = outcomes.filter((outcome) => outcome.kind === kind);
    return [
      "### " + label,
      "",
      ...(entries.length ? entries.map((outcome) => {
        const scope = outcome.sessionId === null ? "Workstream" : sessionNames.get(outcome.sessionId) ?? "Session unlinked";
        const context = kind === "decision" ? " (" + markdownCell(scope) + ")" : "";
        return "- **" + markdownCell(outcome.title) + "**" + context + ". " + markdownCell(outcome.detail) +
          (outcome.source ? " [Source](<" + outcome.source + ">)" : "");
      }) : ["None recorded."]),
      "",
    ];
  }), "### Sessions", ""];
}

function renderSection(snapshot) {
  const rows = snapshot.sessions.map((session) =>
    "| " + [
      session.name,
      sessionStates[session.state],
      session.blockers.map(blockerText).join(", ") || (session.state === "unknown" ? "Unknown" : "None"),
      session.next,
      session.owner,
    ].map(markdownCell).join(" | ") + " |",
  );
  const serialized = JSON.stringify(snapshot).replace(/--/g, "\\u002d\\u002d");
  return [
    startMarker,
    "## Workstream overview",
    "",
    "Snapshot " + snapshot.revision + " · " + snapshot.publishedAt,
    "",
    ...(snapshot.progress ? [markdownCell(snapshot.progress), ""] : []),
    ...renderOutcomes(snapshot),
    "| Work | State | Waiting on | Next step | From you |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
    dataMarker,
    serialized,
    "-->",
    endMarker,
  ].join("\n");
}

export function initializeLedger(body, input) {
  if (managedSection(body)) throw new Error("The ledger already has a workstream snapshot");
  const snapshot = validateSnapshot(input);
  if (snapshot.revision !== 1) throw new Error("The first snapshot must have revision 1");
  return renderSection(snapshot) + "\n\n" + body;
}

export function publishLedger(body, input) {
  const section = managedSection(body);
  if (!section) throw new Error("The ledger has no workstream snapshot");
  const current = validateSnapshot(JSON.parse(section.json));
  const batch = requireFields(input, ["schemaVersion", "workstreamId", "expectedRevision", "publishedAt", "sessions"], "Update", ["outcomes", "progress", "asks"]);
  version(batch);
  checkRevision(batch.expectedRevision);
  if (batch.workstreamId !== current.workstream.id) throw new Error("Update targets a different workstream");
  const publishedAt = instant(batch.publishedAt, "Publication");
  const sessions = new Map(current.sessions.map((session) => [session.id, session]));
  const changes = sessionList(batch.sessions, publishedAt)
    .filter((session) => JSON.stringify(sessions.get(session.id)) !== JSON.stringify(session));
  const hasOutcomes = Object.hasOwn(batch, "outcomes");
  const outcomes = new Map(current.outcomes?.map((outcome) => [outcome.id, outcome]));
  const outcomeChanges = (hasOutcomes ? outcomeList(batch.outcomes, publishedAt) : [])
    .filter((outcome) => JSON.stringify(outcomes.get(outcome.id)) !== JSON.stringify(outcome));
  const { progress: previousProgress, ...currentRecords } = current;
  const progress = Object.hasOwn(batch, "progress") ? line(batch.progress, "Queue summary") : undefined;
  const progressChanged = progress !== undefined && progress !== previousProgress;
  const asks = Object.hasOwn(batch, "asks") ? askList(batch.asks) : current.asks;
  const asksChanged = JSON.stringify(asks) !== JSON.stringify(current.asks);
  const changed = changes.length + outcomeChanges.length + Number(progressChanged) + Number(asksChanged);
  const hasChanges = changed > 0 || (hasOutcomes && !current.outcomes);

  if (batch.expectedRevision > current.revision || (hasChanges && batch.expectedRevision !== current.revision)) {
    throw new Error("Snapshot revision changed. Read the ledger and prepare the update again.");
  }
  if (!hasChanges) return { body, revision: current.revision, changed: 0 };
  if (publishedAt < current.publishedAt) throw new Error("The publication is older than the current snapshot");

  for (const session of changes) {
    const existing = sessions.get(session.id);
    if (existing?.checkedAt && (!session.checkedAt || session.checkedAt < existing.checkedAt)) {
      throw new Error("Session " + session.id + " has an older observation");
    }
    sessions.set(session.id, session);
  }
  for (const outcome of outcomeChanges) {
    const existing = outcomes.get(outcome.id);
    if (existing && existing.kind !== outcome.kind) throw new Error("Outcome " + outcome.id + " changed kind");
    if (existing && outcome.recordedAt < existing.recordedAt) {
      throw new Error("Outcome " + outcome.id + " has an older record");
    }
    if (outcome.kind === "decision" && typeof outcome.sessionId !== "string") {
      throw new Error("Decision " + outcome.id + " needs an owning session");
    }
    outcomes.set(outcome.id, outcome);
  }

  const updated = validateSnapshot({
    ...currentRecords, revision: current.revision + 1, publishedAt, sessions: [...sessions.values()],
    ...(hasOutcomes || current.outcomes ? { outcomes: [...outcomes.values()] } : {}),
    ...(asks ? { asks } : {}),
    ...(progress ? { progress } : {}),
  });
  return {
    body: body.slice(0, section.start) + renderSection(updated) + body.slice(section.end),
    revision: updated.revision,
    changed,
  };
}

export function renderDashboard(template, body) {
  if (!template.includes(dashboardSlot) || template.indexOf(dashboardSlot) !== template.lastIndexOf(dashboardSlot)) {
    throw new Error("Dashboard template has no unique snapshot slot");
  }
  const snapshot = readSnapshot(body);
  const json = JSON.stringify(snapshot).replace(/</g, "\\u003c");
  return template.replace(dashboardSlot,
    () => '<script type="application/json" id="ledger-snapshot">' + json + "</script>");
}

async function run([command, path, ...rest]) {
  if (!path || rest.length || !["init", "publish", "read", "view"].includes(command)) {
    throw new Error("Usage: bun ledger.mjs init|publish|read|view <ledger.md>");
  }
  const body = await readFile(path, "utf8");
  switch (command) {
    case "init":
      process.stdout.write(initializeLedger(body, await Bun.stdin.json()));
      break;
    case "publish": {
      const next = publishLedger(body, await Bun.stdin.json());
      process.stdout.write(next.body);
      console.error(next.body !== body
        ? "✓ Prepared revision " + next.revision + " (" + next.changed + " changed records)"
        : "∅ Unchanged at revision " + next.revision);
      break;
    }
    case "read":
      console.log(JSON.stringify(readSnapshot(body), null, 2));
      break;
    case "view":
      process.stdout.write(renderDashboard(await readFile(new URL("./index.html", import.meta.url), "utf8"), body));
      break;
  }
}

if (import.meta.main) {
  try {
    await run(Bun.argv.slice(2));
  } catch (error) {
    console.error("✗ " + error.message);
    process.exitCode = 1;
  }
}
