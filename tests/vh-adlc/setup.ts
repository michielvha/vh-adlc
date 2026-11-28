/**
 * Runs before each test file of a run started at the repository root (bunfig.toml). Most of this suite
 * reads settings through the offline reader, which needs the locked vh-adlc binary in the user cache. One
 * worker downloads it while the others wait, so a run downloads it at most once and any file runs alone.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

const plugin = resolve(import.meta.dir, "../../plugins/vh-adlc");
// The other packages' tests share the repository root but not this binary.
if (Bun.main.startsWith(import.meta.dir + sep)) await prepareBinary();

async function prepareBinary(): Promise<void> {
  const { version } = JSON.parse(readFileSync(join(plugin, "vh-adlc.lock.json"), "utf8")) as { version: string };
  const home = process.env.HOME ?? homedir();
  const base = process.platform === "darwin" ? join(home, "Library/Caches") : process.env.XDG_CACHE_HOME || join(home, ".cache");
  const platform = process.platform + "_" + (process.arch === "x64" ? "amd64" : process.arch);
  const cached = join(base, "vh-adlc/bin", version, platform, "vh-adlc"), guard = join(dirname(cached), ".test-setup.pid");
  mkdirSync(dirname(cached), { recursive: true });
  const deadline = Date.now() + 120_000;
  // Presence is enough: the installer and the reader verify the binary's digest before every use.
  while (!existsSync(cached)) {
    if (acquire(guard)) {
      try { if (!existsSync(cached)) install(); } finally { rmSync(guard, { force: true }); }
      return;
    }
    if (Date.now() > deadline) throw Error("The process in " + guard + " is still preparing the vh-adlc binary after two minutes");
    await Bun.sleep(100);
  }
}

function install(): void {
  const run = Bun.spawnSync(["bash", join(plugin, "scripts/ensure-vh-adlc.sh")], { stdout: "pipe", stderr: "pipe" });
  if (run.exitCode !== 0) throw Error("These tests need the locked vh-adlc binary: " + run.stderr.toString());
}

/** A holder that died is replaced. Two workers replacing it at once only download twice: the installer renames into place. */
function acquire(guard: string): boolean {
  try { writeFileSync(guard, String(process.pid), { flag: "wx" }); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  let holder: number;
  try { holder = Number(readFileSync(guard, "utf8")); } catch { return false; }
  // Empty while the holder is between creating and writing the file.
  if (!Number.isSafeInteger(holder) || holder <= 0) return false;
  try { process.kill(holder, 0); } catch (error) { if ((error as NodeJS.ErrnoException).code === "ESRCH") rmSync(guard, { force: true }); }
  return false;
}
