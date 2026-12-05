// One `adopt` in a process of its own, for the cases where two run at once: it waits at a gate until every
// process has reached it, then goes on. Arguments: report folder, gate folder, this process's name, how
// many processes, where the gate is (`start` or `link`), and what fails (`none`, `sync` or `link`).
import { linkSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adopt } from "../../../plugins/vh-adlc/scripts/retro/adopt";

const [dir, gate, name, count, at, fails] = process.argv.slice(2);

function wait(): void {
  writeFileSync(join(gate, name), "");
  const until = Date.now() + 30_000;
  while (readdirSync(gate).length < Number(count)) {
    if (Date.now() > until) throw Error("the other process never reached the gate");
    Bun.sleepSync(1);
  }
}

const input = await Bun.stdin.text();
if (at === "start") wait();
let waited = false;
const result = adopt(() => dir, input, {
  link: (from, to) => {
    if (at === "link" && !waited) { waited = true; wait(); }
    if (fails === "link") throw Object.assign(new Error("synthetic EIO"), { code: "EIO" });
    linkSync(from, to);
  },
  ...(fails === "sync" ? { sync: () => { throw Error("synthetic sync failure"); } } : {}),
});
console.log(JSON.stringify({ result, waited }));
