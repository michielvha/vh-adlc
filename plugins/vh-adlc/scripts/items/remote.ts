// Runs this same script on the owner's other hosts over ssh, so every host uses one version and needs only bun, git and gh.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
import type { Entry } from "./adopt";
import type { Dropped } from "./finish";
import type { Known } from "./forge";
import type { Settings } from "./item";

/** What the script cannot read on another host, put in front of it: this host's settings and
 * capacity check, what GitHub said, and the entries of a list that are for that host. */
export interface Carried { settings?: Settings; capacity: string; known?: Known; list?: Entry[]; dropped?: Dropped[]; away?: string[] }
export const carried = (): Carried | undefined => (globalThis as { vhAdlcItems?: Carried }).vhAdlcItems;
export interface Answer { host: string; value?: unknown; failed?: string }

/** The ssh names, one on each line; an empty line or one that starts with # says nothing. */
export function hosts(env: Record<string, string | undefined> = process.env): string[] {
  const file = join(env.XDG_CONFIG_HOME || join(homedir(), ".config"), "vh-adlc/hosts");
  if (!existsSync(file)) return [];
  const names = readFileSync(file, "utf8").split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("#"));
  return [...new Set(names)];
}
/** A path under this home as `~/...`, because homes differ between hosts. */
export function fromHome(path: string): string {
  const under = relative(homedir(), path);
  return under.startsWith("..") ? path : `~/${under}`;
}
const quote = (word: string) => `'${word.replaceAll("'", `'\\''`)}'`;

/** Asks all hosts at once. One that does not connect within 10 seconds is reported and holds up nothing. */
export async function ask(names: string[], args: string[], carry: Omit<Carried, "capacity">, limit = 300_000): Promise<Answer[]> {
  if (!names.length) return [];
  for (const name of names) if (!/^[A-Za-z0-9][A-Za-z0-9._@-]*$/.test(name)) throw new Error(`"${name}" is not an ssh name`);
  const built = await Bun.build({ entrypoints: [join(import.meta.dir, "cli.ts")], target: "bun" });
  if (!built.success) throw new Error("cannot bundle the script for other hosts");
  const load: Carried = { ...carry, capacity: readFileSync(join(import.meta.dir, "../host/capacity.sh"), "utf8") };
  const script = `globalThis.vhAdlcItems = ${JSON.stringify(load)};\n${(await built.outputs[0]!.text()).replace(/^#!.*\n/, "").replace(/^\/\/ @bun.*\n/, "")}`;
  return Promise.all(names.map(async (host): Promise<Answer> => {
    const child = Bun.spawn(["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", host, ["bun", "run", "-", ...args, "--json"].map(quote).join(" ")], { stdin: new Blob([script]), stdout: "pipe", stderr: "pipe", timeout: limit });
    const [out, err] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    try { return { host, value: JSON.parse(out) }; } catch {
      return { host, failed: child.signalCode ? "gave no answer in time" : err.trim().split("\n").at(-1) || `ssh ended with ${child.exitCode}` };
    }
  }));
}
