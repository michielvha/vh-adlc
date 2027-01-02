// Finds addresses, account identifiers and tokens that a recorded agent session can carry into committed evidence.

// Reserved names (RFC 2606 and 6761), GitHub's noreply addresses and the user of a GitHub SSH remote.
const ALLOWED = [/[@.]example\.(?:com|net|org)$/, /\.(?:invalid|test|example)$/, /@users\.noreply\.github\.com$/, /^git@github\.com$/];

// The @ can also be URL-encoded or a JSON escape.
const ADDRESS = /[A-Za-z0-9._%+-]+(?:@|%40|\\+u0040)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

// A JSON field that names the account, organization or user of a session, escaped or not. The name finds the value,
// so no real identifier stands here.
const ACCOUNT_ID = /(?:account|organi[sz]ation|org|user)_?(?:uu)?id\\*"\s*:\s*\\*"([^"\\]+)/gi;
// What replaces an account and an organization identifier in committed evidence.
export const SYNTHETIC_ACCOUNT = "00000000-0000-4000-8000-000000000001";
export const SYNTHETIC_ORGANIZATION = "00000000-0000-4000-8000-000000000002";
// collect.py has the same list. The last two stand for the account and the user in the Codex transcripts.
export const SYNTHETIC_IDS = [SYNTHETIC_ACCOUNT, SYNTHETIC_ORGANIZATION, "00000000-0000-4000-8000-000000000003", "user-synthetic"];

// A JSON escape in the field name or the value would otherwise hide the identifier.
const unescape = (line: string) => line.replace(/\\+u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

const TOKENS =
  /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|(?:AKIA|ASIA)[A-Z0-9]{16}\b|AIza[A-Za-z0-9_-]{35}|ya29\.[A-Za-z0-9_-]{20,}|xox[abeoprs]-[A-Za-z0-9-]{10,}|npm_[A-Za-z0-9]{36}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

const isPrivate = (address: string) => !ALLOWED.some((allowed) => allowed.test(address.replace(/%40|\\+u0040/g, "@").toLowerCase()));

export const addresses = (text: string): string[] => text.match(ADDRESS) ?? [];

// personalData names the line and kind of each finding, never the value: CI logs are public too.
// `published` holds exact values the repository shows on purpose.
export function personalData(file: string, text: string, published: string[] = []): string[] {
  return text.split("\n").flatMap((original, i) => {
    // An escaped line break in JSON would otherwise lend its letter to the address after it.
    const line = published.reduce((rest, value) => rest.replaceAll(value, "[published]"), original).replace(/\\+[nrt]/g, " ");
    return [
      ...(addresses(line).some(isPrivate) ? [`${file}:${i + 1}: address outside the allowlist`] : []),
      ...([...unescape(line).matchAll(ACCOUNT_ID)].some(([, id]) => !SYNTHETIC_IDS.includes(id!)) ? [`${file}:${i + 1}: account or organization identifier`] : []),
      ...(TOKENS.test(line) ? [`${file}:${i + 1}: token or key`] : []),
    ];
  });
}

// redactAddresses is for plain text. In JSON it could take the letter of an escape such as \n with the address.
export function redactAddresses(text: string): string {
  return text.replace(ADDRESS, (address) => (isPrivate(address) ? "owner@example.invalid" : address));
}
