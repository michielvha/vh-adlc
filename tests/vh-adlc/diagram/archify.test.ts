import { expect, test } from "bun:test";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const vendor = resolve(import.meta.dir, "../../../plugins/vh-adlc/vendor/archify");

test("the vendored Archify package delivers a checked standalone diagram", () => {
  const cwd = mkdtempSync(join(tmpdir(), "vh-archify-test-"));
  const run = (...args: string[]) =>
    Bun.spawnSync([process.execPath, join(vendor, "bin", "archify.mjs"), ...args], {
      cwd,
      env: { PATH: process.env.PATH, ARCHIFY_UPDATE_NOTICE_DISABLED: "1" },
    });

  try {
    copyFileSync(join(vendor, "examples", "web-app.architecture.json"), join(cwd, "candidate.json"));
    const output = "web-app-rendered.html";
    const delivery = run("deliver", "architecture", "candidate.json", output, "--quality", "showcase", "--json");
    expect(delivery.exitCode, delivery.stderr.toString() || delivery.stdout.toString()).toBe(0);
    expect(JSON.parse(delivery.stdout.toString()).ok).toBe(true);

    const check = run("check", output, "--require-provenance", "--json");
    expect(check.exitCode, check.stderr.toString() || check.stdout.toString()).toBe(0);
    expect(JSON.parse(check.stdout.toString()).ok).toBe(true);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
