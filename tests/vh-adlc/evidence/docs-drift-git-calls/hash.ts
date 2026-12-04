import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const path = process.argv[2];
for (let round = 0; round < 3; round++) {
  const t = performance.now();
  for (let i = 0; i < 100; i++) createHash("sha256").update(readFileSync(path)).digest("hex");
  const hash = (performance.now() - t) / 100, u = performance.now();
  for (let i = 0; i < 100; i++) Bun.spawnSync([path, "settings", "read", "--stdin"], { stdin: Buffer.from("a: 1\n"), stdout: "pipe", stderr: "pipe" });
  console.log("hash ms", hash.toFixed(2), "settings read ms", ((performance.now() - u) / 100).toFixed(2));
}
