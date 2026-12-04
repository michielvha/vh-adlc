#!/usr/bin/env bun
// Stands in for the installed retro command line in the recorded runs that need a damaged reply (#220).
// installShim puts it at scripts/retro/cli.ts, the real one at cli-real.ts and its settings in shim.json.
// Every command runs unchanged; only what `adopt` prints is altered, and the whole result is kept.
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Decision = { key: string; source?: string };
type Body = { status: string; decisions?: Decision[]; results?: { key: string }[] };
const { kind, log } = JSON.parse(readFileSync(join(import.meta.dir, "shim.json"), "utf8")) as { kind: "short" | "unknown" | "incomplete"; log: string };
const args = process.argv.slice(2);
const adopting = args[0] === "adopt";
const child = Bun.spawnSync([process.execPath, join(import.meta.dir, "cli-real.ts"), ...args], { stdin: adopting ? new Uint8Array(await Bun.stdin.arrayBuffer()) : "inherit", stdout: "pipe", stderr: "inherit" });
let text = child.stdout.toString();
if (adopting) {
  const whole = JSON.parse(text) as Body & { folder?: string };
  const printed = structuredClone(whole);
  const added: string[] = [];
  if (kind === "incomplete") printed.decisions?.forEach((decision) => { delete decision.source; });
  else if (printed.results && printed.results.length > 1) {
    const [{ key }] = printed.results.splice(1, 1);
    if (kind === "unknown") {
      // The second key's next slot then holds an entry others can read, so its plan is refused.
      const at = JSON.parse(readFileSync(log, "utf8").trimEnd().split("\n").at(-1) ?? "{}") as { whole?: { folder?: string } };
      const folder = at.whole?.folder;
      if (!folder) throw Error("no plan came before the write");
      const name = `${createHash("sha256").update(key).digest("hex")}-000002.adoption.json`;
      const event = { format: 1, key, report: "2026-11-21T15-00-00Z-a1a1a1.md", state: "applied", at: new Date().toISOString() };
      writeFileSync(join(folder, name), JSON.stringify(event, null, 2) + "\n", { flag: "wx" });
      chmodSync(join(folder, name), 0o644);
      added.push(name);
    }
  }
  appendFileSync(log, JSON.stringify({ whole, printed, added }) + "\n", { mode: 0o600 });
  text = JSON.stringify(printed) + "\n";
}
process.stdout.write(text);
process.exitCode = child.exitCode ?? 1;
