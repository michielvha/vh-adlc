/**
 * Import this first in a test file whose code reads settings through the offline reader, which needs the
 * locked vh-adlc binary in the user cache. Workers of a run that start without it wait for one installer, so a
 * successful installation downloads it once. After a failed one the next worker tries again.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

const plugin = resolve(import.meta.dir, "../../plugins/vh-adlc");
const { version } = JSON.parse(readFileSync(join(plugin, "vh-adlc.lock.json"), "utf8")) as { version: string };
const home = process.env.HOME ?? homedir();
const base = process.platform === "darwin" ? join(home, "Library/Caches") : process.env.XDG_CACHE_HOME || join(home, ".cache");
const platform = process.platform + "_" + (process.arch === "x64" ? "amd64" : process.arch);
const cached = join(base, "vh-adlc/bin", version, platform, "vh-adlc");

// Presence is enough: the installer and the reader verify the binary's digest before every use.
if (!existsSync(cached)) {
  mkdirSync(dirname(cached), { recursive: true });
  // Perl's flock works on Linux and macOS, and the kernel releases it when the holder exits or dies.
  // The installer inherits the lock, so a waiting worker finds the finished binary and downloads nothing.
  const lock = `$^F = 255; open(my $lock, ">>", shift) or die $!; flock($lock, LOCK_EX) or die $!; exec @ARGV or die $!`;
  const run = Bun.spawnSync(["perl", "-MFcntl=:flock", "-e", lock, join(dirname(cached), ".test-setup.lock"),
    "bash", join(plugin, "scripts/ensure-vh-adlc.sh")], { stdout: "pipe", stderr: "pipe" });
  if (run.exitCode !== 0) throw Error("These tests need the locked vh-adlc binary: " + run.stderr.toString());
}
