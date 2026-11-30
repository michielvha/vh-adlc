import { parseArgs } from "node:util";
import { demoId, demoLedger } from "./demo";
import { githubSource } from "./github";
import { initializeLedger, publishLedger, readSnapshot } from "./ledger";
import { startReader, type WorkstreamSource } from "./reader";
import { claudeChat, claudeChatLink, replyDelivery } from "./replies";

const usage = `Usage:
  bun cli.ts serve --demo
  bun cli.ts serve --workstream ID (--file LEDGER.md | --github OWNER/REPO#ISSUE) [--workspace ID] [--markdown-ledger]
    [--claude-chat URL] [--chat-label NAME] [--chat-link NAME=URL ...]
  bun cli.ts init|publish|read LEDGER.md

Public GitHub issues need no token. For private issues, set VH_ADLC_WORKSTREAM_TOKEN with Issues read access.
init and publish take a snapshot or batch on stdin and print the updated Markdown to stdout.`;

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
