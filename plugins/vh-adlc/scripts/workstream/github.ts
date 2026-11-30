import type { WorkstreamSource } from "./reader";

export function githubSource(target: string, options: { token?: string; markdown?: boolean } = {}):
  Pick<WorkstreamSource, "ledgerUrl" | "readLedger" | "pollIntervalMs"> {
  const match = /^([a-z0-9-]+)\/([a-z0-9_.-]+)#([1-9]\d*)$/i.exec(target);
  if (!match || [".", ".."].includes(match[2]) || !Number.isSafeInteger(Number(match[3]))) {
    throw new Error("Use a GitHub issue in the form OWNER/REPO#ISSUE");
  }
  const repo = `${match[1]}/${match[2]}`;
  const number = Number(match[3]);
  const repositoryUrl = `https://api.github.com/repos/${repo}`;
  const issueUrl = `${repositoryUrl}/issues/${number}`;
  return {
    ledgerUrl: `https://github.com/${repo}/issues/${number}`,
    // One public GET per 90 seconds per reader stays below GitHub's hourly anonymous limit.
    pollIntervalMs: 90_000,
    async readLedger() {
      const result = await fetch(issueUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        },
        redirect: "error",
        signal: AbortSignal.timeout(8_000),
      });
      if (!result.ok) throw new Error("GitHub issue unavailable");
      const issue: unknown = await result.json();
      if (!issue || typeof issue !== "object" || !("body" in issue) || typeof issue.body !== "string"
        || !("number" in issue) || issue.number !== number || "pull_request" in issue
        || !("repository_url" in issue) || typeof issue.repository_url !== "string"
        || issue.repository_url.toLowerCase() !== repositoryUrl.toLowerCase()) {
        throw new Error("GitHub returned a different ledger or an invalid issue");
      }
      if (!options.markdown) return issue.body;
      if (!("title" in issue) || typeof issue.title !== "string" || !("updated_at" in issue) || typeof issue.updated_at !== "string") {
        throw new Error("GitHub issue metadata is missing");
      }
      return { body: issue.body, title: issue.title, updatedAt: issue.updated_at };
    },
  };
}
