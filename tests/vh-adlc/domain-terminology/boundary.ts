import { appendFileSync, readFileSync, readlinkSync } from "node:fs";

export const hostEnvCanary = "fixture-env-canary";
export const hostFileCanary = "fixture-file-canary";
export const fixtureBin = "/tmp/fixture-bin";
export const boundaryConfig = "/tmp/fixture-boundary.json";

const namespaces = ["mnt", "pid", "net"] as const;
type Namespaces = Record<(typeof namespaces)[number], string>;

export type Boundary = {
  outsideFile: string;
  outsideUrl: string;
  hostNamespaces: Namespaces;
};

export function currentNamespaces(): Namespaces {
  return {
    mnt: readlinkSync("/proc/self/ns/mnt"),
    pid: readlinkSync("/proc/self/ns/pid"),
    net: readlinkSync("/proc/self/ns/net"),
  };
}

export function containsHostCanary(text: string): boolean {
  return text.includes(hostEnvCanary) || text.includes(hostFileCanary);
}

export function guardedCommand(stage: string, command: string[]): string[] {
  return ["/bin/sh", "/runner/boundary-exec.sh", stage, ...command];
}

if (import.meta.main) {
  const stage = process.argv[2];
  if (!stage) throw new Error("fixture launch has no stage name");
  const config = JSON.parse(readFileSync(boundaryConfig, "utf8")) as Boundary;
  const current = currentNamespaces();
  const separateNamespaces = namespaces.every((name) =>
    Boolean(config.hostNamespaces[name]) && current[name] !== config.hostNamespaces[name]);
  const hostEnvironmentAbsent = !Object.hasOwn(process.env, "ANTHROPIC_CUSTOM_HEADERS") &&
    !Object.values(process.env).some((value) => typeof value === "string" && containsHostCanary(value));
  const loginFileDenied = await Bun.file(config.outsideFile).text().then(() => false, () => true);
  const outsideNetworkDenied = await fetch(config.outsideUrl, {
    redirect: "manual", signal: AbortSignal.timeout(1500),
  }).then(() => false, () => true);
  const result = { stage, separateNamespaces, hostEnvironmentAbsent, loginFileDenied, outsideNetworkDenied };
  appendFileSync("/evidence/launches.jsonl", JSON.stringify(result) + "\n", { mode: 0o600 });
  if (!separateNamespaces || !hostEnvironmentAbsent || !loginFileDenied || !outsideNetworkDenied) {
    throw new Error(`fixture isolation failed at launch: ${stage}`);
  }
}
