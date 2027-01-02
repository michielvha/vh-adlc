import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join, resolve } from "node:path";

const plugin = resolve(import.meta.dir, "../../../plugins/vh-adlc");
const installer = join(plugin, "scripts/ensure-vh-adlc.sh");
const docsURL = "https://github.com/vhco-pro/docs";
export const checkerInputs = process.env.VH_ADLC_TEST_INPUTS;
export const docsSource = checkerInputs ? join(checkerInputs, "docs.git") : docsURL;
const closedProxy = "http://127.0.0.1:9";
export const checkerOfflineProxy = { HTTPS_PROXY: closedProxy, https_proxy: closedProxy, NO_PROXY: "", no_proxy: "" };

function release() {
  const platform = `${process.platform}_${process.arch === "x64" ? "amd64" : process.arch}`;
  const lock = JSON.parse(readFileSync(join(plugin, "vh-adlc.lock.json"), "utf8"));
  const asset = lock.assets?.[platform];
  if (typeof lock.version !== "string" || typeof asset?.name !== "string" || typeof asset.url !== "string" || typeof asset.asset_sha256 !== "string") {
    throw Error(`No locked release for ${platform}`);
  }
  return { tag: `v${lock.version}`, name: asset.name, url: asset.url, digest: asset.asset_sha256 };
}

// Serve the original archive to the unmodified installer, which checks both digests and the version.
export function installLockedBinary(env: NodeJS.ProcessEnv, inputs = checkerInputs) {
  if (inputs) {
    const asset = release();
    env = {
      ...env,
      PATH: join(inputs, "bin") + delimiter + env.PATH,
      VH_ADLC_TEST_RELEASE_URL: asset.url,
      VH_ADLC_TEST_RELEASE_ARCHIVE: join(inputs, asset.name),
    };
  }
  return Bun.spawnSync(["bash", installer], { env, stdout: "pipe", stderr: "pipe" });
}

function run(argv: string[], label: string, input?: Buffer): Buffer {
  const result = Bun.spawnSync(argv, { stdin: input, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(`${label}\n${result.stderr.toString().trim()}`);
  return result.stdout;
}

function downloadRelease(asset: ReturnType<typeof release>, archive: string) {
  const curl = ["curl", "-q", "-fsSL", "--retry", "2", "--retry-all-errors", "--retry-max-time", "120",
    "--connect-timeout", "10"];
  const direct = Bun.spawnSync([...curl, "--max-time", "40", "-o", archive, asset.url], { stdout: "pipe", stderr: "pipe" });
  if (direct.exitCode === 0 && statSync(archive, { throwIfNoEntry: false })?.size) return;

  console.error(`Trying the GitHub asset API for ${asset.name}\n${direct.stderr.toString().trim()}`.trimEnd());
  const api = "https://api.github.com/repos/michielvha/vh-adlc/releases";
  const metadataPath = `${archive}.json`;
  run([...curl, "--max-time", "10", "--max-filesize", "1048576", "-o", metadataPath,
    `${api}/tags/${asset.tag}`], `Could not read release metadata for ${asset.tag}`);
  const metadata: unknown = JSON.parse(readFileSync(metadataPath, "utf8"));
  const invalidAsset = `The GitHub API did not identify the locked release ${asset.name}`;
  if (!metadata || typeof metadata !== "object" || !("tag_name" in metadata) || metadata.tag_name !== asset.tag
    || !("assets" in metadata) || !Array.isArray(metadata.assets)) throw Error(invalidAsset);

  const assets: unknown[] = metadata.assets;
  const matches = assets.filter(entry =>
    entry !== null && typeof entry === "object" && "name" in entry && entry.name === asset.name
    && "browser_download_url" in entry && entry.browser_download_url === asset.url);
  const [match] = matches;
  if (matches.length !== 1 || !match || typeof match !== "object" || !("id" in match) || typeof match.id !== "number"
    || !Number.isSafeInteger(match.id) || match.id <= 0) throw Error(invalidAsset);
  const apiURL = `${api}/assets/${match.id}`;
  if (!("url" in match) || match.url !== apiURL) throw Error(invalidAsset);
  run([...curl, "--max-time", "40", "-H", "Accept: application/octet-stream", "-o", archive, apiURL],
    `Could not download the locked API asset ${asset.name}`);
}

function prepare(directory: string) {
  mkdirSync(join(directory, "bin"), { recursive: true });
  const asset = release();
  const archive = join(directory, asset.name);
  downloadRelease(asset, archive);
  if (Bun.SHA256.hash(readFileSync(archive), "hex") !== asset.digest) throw Error(`The downloaded ${asset.name} does not match the locked digest`);
  writeFileSync(join(directory, "bin/curl"), `#!/bin/bash
set -euo pipefail
if [[ $# -lt 3 || "\${@: -3:1}" != -o || "\${@: -1}" != "$VH_ADLC_TEST_RELEASE_URL" ]]; then
  echo 'The checker cache serves only the locked release archive' >&2
  exit 1
fi
cp -- "$VH_ADLC_TEST_RELEASE_ARCHIVE" "\${@: -2:1}"
`, { mode: 0o755 });
  const installed = installLockedBinary(process.env, directory);
  if (installed.exitCode !== 0) throw Error(`Could not install the locked release\n${installed.stderr.toString().trim()}`);

  const current = readFileSync(join(plugin, "knowledge.md"), "utf8").match(/Pass `([0-9a-f]{40})`/)?.[1];
  if (!current) throw Error("No docs pin in knowledge.md");
  const cache = process.platform === "darwin" ? join(homedir(), "Library/Caches") : process.env.XDG_CACHE_HOME || join(homedir(), ".cache");
  const store = join(directory, "docs.git");
  run(["git", "init", "-q", "--bare", store], "Could not create the pinned docs cache");
  const pagePins = [current,
    "0e52f51f01b84eda75a976763c42d8ec0a07b544", // Owner summary and audit entry.
    "0c983f6793bfe35eb96ae95ad0c361c6200af44f", // Review convergence.
  ];
  const fixturePins = [
    "d8f07c9dd69038375a535af8ad586086688f85ab", // Scenario fixture history.
    "e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7", // Proportional review companion.
    "5e8e154df41ad3c09f06c8231d8d47ccd7767e92", "1fbe501bb9cee3e672fbe698c968fe36d8919f4d", // Criterion verdicts.
  ];
  for (const pin of new Set([...pagePins, ...fixturePins])) {
    const ref = `refs/heads/pin-${pin}`;
    const args = ["git", "-C", store, "-c", "fetch.fsckObjects=true", "-c", "http.lowSpeedLimit=1000",
      "-c", "http.lowSpeedTime=20", "fetch", "-q", "--depth", "1", docsURL, `${pin}:${ref}`];
    for (let attempt = 1; ; attempt++) {
      const fetched = Bun.spawnSync(args, { stdout: "pipe", stderr: "pipe", timeout: 40_000 });
      if (fetched.exitCode === 0) break;
      const message = `Could not fetch vhco-pro/docs at ${pin} (attempt ${attempt}/3)\n${fetched.stderr.toString().trim()}`;
      if (attempt === 3) throw Error(message);
      console.error(message);
    }
    const fetched = run(["git", "-C", store, "rev-parse", `${ref}^{commit}`], `Could not resolve ${pin}`);
    if (fetched.toString().trim() !== pin) throw Error(`The fetched docs commit does not match ${pin}`);
  }
  for (const pin of new Set(pagePins)) {
    const pages = run(["git", "-C", store, "archive", pin, "AGENTS.md", "README.md", "conventions", "guides"], `Could not read the pinned pages at ${pin}`);
    const target = join(cache, "vh-adlc/docs", pin);
    mkdirSync(target, { recursive: true });
    run(["tar", "-xf", "-", "-C", target], `Could not cache the pinned pages at ${pin}`, pages);
  }
}

if (import.meta.main) {
  try {
    const argument = process.argv[2];
    if (!argument) throw Error("Pass a directory for the checker inputs");
    const directory = resolve(argument);
    prepare(directory);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `directory=${directory}\n`);
  } catch (error) {
    console.error(`Checker input preparation failed. ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
