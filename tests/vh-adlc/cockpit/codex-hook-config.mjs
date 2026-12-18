import assert from "node:assert/strict";
import { isAbsolute } from "node:path";

const [launcher, eventsDir] = process.argv.slice(2);
assert.ok(launcher && eventsDir && isAbsolute(launcher) && isAbsolute(eventsDir),
  "Supply the absolute launcher path and private events directory.");

const quote = (arg) => "'" + arg.replaceAll("'", "'\\''") + "'";
const command = [launcher, "-events-dir", eventsDir, "record-hook"].map(quote).join(" ");
const events = [
  "SessionStart", "UserPromptSubmit", "PreModelRequest", "PermissionRequest",
  "SubagentStart", "SubagentStop", "Stop", "Interrupt",
];
const hooks = Object.fromEntries(events.map((event) => [event, [{
  hooks: [{ type: "command", command, timeout: 2 }],
}]]));
console.log(JSON.stringify({ hooks }, null, 2));
