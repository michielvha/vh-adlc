/**
 * Counts the processes one docs-drift command starts itself. Copy plugins/, tests/, scripts/, docs/ and .vh-adlc/ of a commit to a
 * scratch directory, add `import "<this file>";` as the second line of the copy's scripts/docs-drift/cli.ts, set TRACE_DIRECTORY
 * below, and run `bun test tests/vh-adlc/docs-drift/normal-preparation.test.ts -t matching --timeout 900000` in the copy. The journey
 * starts every command with its own explicit environment, so the directory is a constant here. One file is written per command.
 */
import { appendFileSync } from "node:fs";

const TRACE_DIRECTORY = "/path/to/trace";
const rows: string[] = [], start = performance.now();
for (const name of ["spawnSync", "spawn"] as const) {
  const real = Bun[name] as (...input: unknown[]) => unknown;
  Object.assign(Bun, { [name]: (...input: unknown[]) => {
    const argv = (Array.isArray(input[0]) ? input[0] : (input[0] as { cmd: unknown[] }).cmd).map(String), began = performance.now();
    const options = (Array.isArray(input[0]) ? input[1] : input[0]) as { cwd?: string; stdin?: unknown } | undefined;
    const result = real.apply(Bun, input);
    rows.push(JSON.stringify({ argv, cwd: options?.cwd, stdin: options?.stdin instanceof Uint8Array ? Bun.hash(options.stdin).toString() : undefined,
      ms: performance.now() - began }));
    return result;
  } });
}
process.on("exit", () => appendFileSync(`${TRACE_DIRECTORY}/${process.argv[2]}-${process.pid}.jsonl`,
  [...rows, JSON.stringify({ total: performance.now() - start })].join("\n") + "\n"));
