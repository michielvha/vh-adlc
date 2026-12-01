import type { ForgeReference } from "./ledger";

export function repositoryLink(repository: string | undefined, href: string) {
  if (!repository) return null;
  const base = URL.parse(repository);
  const url = URL.parse(href);
  if (!base || !url || url.origin !== base.origin || url.username || url.password ||
      !url.pathname.startsWith(base.pathname + "/")) return null;
  return url;
}

export function referenceAt(repository: string | undefined, href: string) {
  const url = repositoryLink(repository, href);
  const match = url && /^\/[^/]+\/[^/]+\/(issues|pull)\/([1-9]\d*)\/?$/.exec(url.pathname);
  const number = Number(match?.[2]);
  if (!match || !Number.isSafeInteger(number)) return undefined;
  return match[1] === "pull" ? { kind: "pull-request" as const, number } : { kind: "issue" as const, number };
}

export function referenceUrl(repository: string, kind: ForgeReference["kind"], number: number) {
  return `${repository}/${kind === "pull-request" ? "pull" : "issues"}/${number}`;
}
