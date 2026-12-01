import { closeSync, openSync, writeSync } from "node:fs";
import { parseArgs } from "node:util";
import { demoId, demoLedger } from "./demo";
import { githubSource } from "./github";
import { isOwnerCommand, runOwner } from "./hub-publisher";
import { defaultSettingsDir, namedStoreDir, requireInstalledDashboard, startHub } from "./hub-server";
import { copyReport, finalizeReport, readPreparation } from "./hub-transfer";
import { HistoryRangeError, initializeLedger, maxHubReportBytes, prepareHubReport, publishLedger, readSnapshot } from "./ledger";
import { prepareMarkdownReport, prepareObservedMarkdownReport } from "./markdown-ledger";
import { startReader, type WorkstreamSource } from "./reader";
import { claudeChat, claudeChatLink, replyDelivery } from "./replies";

const usage = `Usage:
  bun cli.ts serve --demo
  bun cli.ts serve --workstream ID (--file LEDGER.md | --github OWNER/REPO#ISSUE) [--workspace ID] [--markdown-ledger]
    [--claude-chat URL] [--chat-label NAME] [--chat-link NAME=URL ...]
  bun cli.ts init|publish|read LEDGER.md
  bun cli.ts hub prepare [--config FILE --bundle [--requested]] [--markdown|--markdown-observations --workspace ID --workstream ID --source LABEL --ledger-url URL --observed-at TIME]
  bun cli.ts hub copy --config FILE --bundle DIRECTORY --to FILE [--sha256 DIGEST]
  bun cli.ts hub serve --workspace ID --workstream ID --source LABEL --store NAME [--repository URL]
  bun cli.ts hub activate|withdraw|publish --workspace ID --workstream ID [--age-ms MS]
  bun cli.ts hub receipt --workspace ID --workstream ID --store ID --grant ID --event ID
  bun cli.ts hub pair --workspace ID --workstream ID --question ID --url URL [--provider claude|codex]
  bun cli.ts hub unpair --workspace ID --workstream ID --question ID
  bun cli.ts hub status --workspace ID --workstream ID [--question ID]

Public GitHub issues need no token. For private issues, set VH_ADLC_WORKSTREAM_TOKEN with Issues read access.
init and publish take a snapshot or batch on stdin and print the updated Markdown to stdout.`;

async function reportInput() {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  const parts: string[] = [];
  for await (const chunk of Bun.stdin.stream()) {
    bytes += chunk.byteLength;
    if (bytes > maxHubReportBytes) throw new Error("Report input exceeds 1 MiB");
    parts.push(decoder.decode(chunk, { stream: true }));
  }
  parts.push(decoder.decode());
  return parts.join("");
}

async function prepare(args: string[]) {
  try {
    const { values } = parseArgs({
      args, options: {
        config: { type: "string" }, bundle: { type: "boolean" }, requested: { type: "boolean" },
        markdown: { type: "boolean" }, "markdown-observations": { type: "boolean" },
        workspace: { type: "string" }, workstream: { type: "string" },
        source: { type: "string" }, "ledger-url": { type: "string" }, "observed-at": { type: "string" },
      },
    });
    if (Boolean(values.config) !== Boolean(values.bundle) || (values.requested && !values.bundle)) {
      throw new Error("Bundle preparation requires the opt-in record");
    }
    const skip = () => console.log(JSON.stringify({ schemaVersion: 1, command: "prepare", status: "skipped", reason: "disabled" }));
    const settings = values.config && readPreparation(values.config);
    if (values.config && (!settings || !settings.enabled)) return skip();
    const input = await reportInput();
    const { workspace, workstream, source, "ledger-url": ledgerUrl, "observed-at": observedAt } = values;
    const observed = values["markdown-observations"];
    if (observed && values.markdown) throw new Error("Choose one Markdown input format");
    let report;
    if (values.markdown || observed) {
      if (!workspace || !workstream || !source || !ledgerUrl || !observedAt) {
        throw new Error("Mac Markdown requires workspace, workstream, source, ledger URL and observation time");
      }
      const context = { workspaceId: workspace, workstreamId: workstream, source, ledgerUrl, observedAt };
      report = observed ? prepareObservedMarkdownReport(JSON.parse(input), context) : prepareMarkdownReport(input, context);
    } else {
      if ([workspace, workstream, source, ledgerUrl, observedAt].some(Boolean)) throw new Error("Typed reports supply their binding in stdin");
      report = prepareHubReport(JSON.parse(input));
    }
    const prepared = JSON.stringify({ schemaVersion: 1, command: "prepare", status: "prepared", report }) + "\n";
    if (Buffer.byteLength(prepared) > maxHubReportBytes) throw new Error("Prepared report exceeds 1 MiB");
    if (settings && values.config) {
      const path = values.config;
      const bundle = finalizeReport(settings, prepared, () => readPreparation(path));
      if (!bundle) return skip();
      if (values.requested) console.error(`Report: ${bundle.complete}\nSHA-256: ${bundle.digest}`);
    }
    process.stdout.write(prepared);
  } catch (error) {
    console.error("Could not prepare the workstream report. Check the report fields, format and size.");
    console.log(JSON.stringify({ schemaVersion: 1, command: "prepare", status: "refused", reason: "invalid_report",
      ...(error instanceof HistoryRangeError ? { field: "historyRange" } : {}) }));
    process.exitCode = 2;
  }
}

function copy(args: string[]) {
  try {
    const { values } = parseArgs({
      args, options: { config: { type: "string" }, bundle: { type: "string" }, to: { type: "string" }, sha256: { type: "string" } },
    });
    const { config, bundle, to } = values;
    if (!config || !bundle || !to) throw new Error("Copy requires config, bundle and destination");
    const settings = readPreparation(config);
    if (!settings) throw new Error("Missing preparation settings");
    if (settings.ownerUid !== settings.harnessUid) requireInstalledDashboard();
    const digest = copyReport(settings, bundle, to, values.sha256);
    console.log(JSON.stringify({ schemaVersion: 1, command: "copy", status: "copied", sha256: digest }));
  } catch {
    console.error("Could not verify and copy the report bundle.");
    console.log(JSON.stringify({ schemaVersion: 1, command: "copy", status: "refused", reason: "invalid_bundle" }));
    process.exitCode = 2;
  }
}

async function serveHub(args: string[]) {
  const { values } = parseArgs({
    args, options: {
      workspace: { type: "string" }, workstream: { type: "string" }, source: { type: "string" },
      repository: { type: "string" }, store: { type: "string" },
    },
  });
  const { workspace, workstream, source, repository, store } = values;
  if (!workspace || !workstream || !source) {
    throw new Error(usage);
  }
  const settingsDir = defaultSettingsDir();
  const stateDir = namedStoreDir(settingsDir, store);
  requireInstalledDashboard();
  let terminal: number;
  try { terminal = openSync("/dev/tty", "r+"); }
  catch { throw new Error("A controlling terminal is required to serve the dashboard"); }
  let active: Awaited<ReturnType<typeof startHub>> | undefined;
  try {
    process.umask(0o077);
    active = await startHub({ workspaceId: workspace, workstreamId: workstream, source, repository, settingsDir, stateDir });
    writeSync(terminal, `Dashboard: ${active.url.href}\nUsername: owner\nPassword: ${active.browserSecret}\nAdministrator secret: ${active.adminSecret}\n`);
    const stop = () => { active?.close(); process.exit(0); };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  } catch (error) {
    active?.close();
    throw error;
  } finally { closeSync(terminal); }
}

async function serve(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      demo: { type: "boolean" },
      file: { type: "string" },
      github: { type: "string" },
      "markdown-ledger": { type: "boolean" },
      "claude-chat": { type: "string" },
      "chat-label": { type: "string" },
      "chat-link": { type: "string", multiple: true },
      workstream: { type: "string" },
      workspace: { type: "string", default: "local" },
    },
  });
  if ([values.demo, values.file, values.github].filter(Boolean).length !== 1
      || Boolean(values.workstream) === Boolean(values.demo)
      || ((values["markdown-ledger"] || values["claude-chat"] || values["chat-link"]?.length) && !values.github)
      || (values["chat-label"] && !values["claude-chat"])) throw new Error(usage);
  if (!process.stdout.isTTY) throw new Error("Start the dashboard in an interactive terminal to receive its password");

  let ledger: Pick<WorkstreamSource, "readLedger" | "ledgerUrl" | "pollIntervalMs">;
  if (values.demo) {
    const snapshot = demoLedger();
    ledger = { readLedger: async () => snapshot };
  } else if (values.file) {
    const path = values.file;
    ledger = { readLedger: () => Bun.file(path).text() };
  } else {
    const token = process.env.VH_ADLC_WORKSTREAM_TOKEN?.trim();
    if (!values.github) throw new Error(usage);
    ledger = githubSource(values.github, { token, markdown: values["markdown-ledger"] });
  }

  const replies = values["claude-chat"] && ledger.ledgerUrl
    ? replyDelivery(claudeChat(values["claude-chat"], values["chat-label"]), ledger.ledgerUrl)
    : undefined;
  const chatLinks = values["chat-link"]?.map((entry) => {
    const separator = entry.indexOf("=");
    if (separator < 1) throw new Error("Use --chat-link NAME=URL with the exact ledger chat name");
    return claudeChatLink(entry.slice(separator + 1), entry.slice(0, separator));
  });
  const { server, username, password } = await startReader({
    ...ledger,
    workspaceId: values.workspace,
    workstreamId: values.workstream ?? demoId,
    demo: values.demo === true,
    replies,
    chatLinks,
  });
  console.log(`Dashboard: ${server.url.href}\nUsername: ${username}\nPassword: ${password}`);
}

async function main([command, ...args]: string[]) {
  if (command === "--help" || command === "help") return console.log(usage);
  if (command === "serve") return serve(args);
  if (command === "hub" && args[0] === "prepare") return prepare(args.slice(1));
  if (command === "hub" && args[0] === "serve") return serveHub(args.slice(1));
  if (command === "hub" && args[0] === "copy") return copy(args.slice(1));
  if (command === "hub" && args[0] && isOwnerCommand(args[0])) return runOwner(args[0], args.slice(1));
  if (args.length !== 1 || !["init", "publish", "read"].includes(command)) throw new Error(usage);
  const body = await Bun.file(args[0]).text();

  switch (command) {
    case "init": process.stdout.write(initializeLedger(body, await Bun.stdin.json())); break;
    case "publish": process.stdout.write(publishLedger(body, await Bun.stdin.json()).body); break;
    case "read": console.log(JSON.stringify(readSnapshot(body), null, 2)); break;
  }
}

if (import.meta.main) {
  try {
    await main(Bun.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Workstream command failed");
    process.exitCode = 1;
  }
}
