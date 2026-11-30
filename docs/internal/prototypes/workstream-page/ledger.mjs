import { readFile } from "node:fs/promises";
import { initializeLedger, publishLedger, readSnapshot, sessionStates } from "../../../../plugins/vh-adlc/scripts/workstream/ledger.ts";

export { initializeLedger, publishLedger, readSnapshot, sessionStates };

const dashboardSlot = '<script type="application/json" id="ledger-snapshot">null</script>';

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
