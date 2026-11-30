import { claudeChatLink } from "./replies";

export const nativeChatProviders = ["claude", "codex"] as const;
export const pairingProtocol = 2;
export type NativeChatProvider = (typeof nativeChatProviders)[number];

export function isNativeChatProvider(value: unknown): value is NativeChatProvider {
  return value === "claude" || value === "codex";
}

export function nativeChatUrl(provider: NativeChatProvider, value: unknown): string {
  if (typeof value !== "string" || value.length > 1024) throw new Error("Invalid native chat link");
  if (provider === "claude") return claudeChatLink(value, "Claude Code").url;

  const id = /^codex:\/\/threads\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$(?![\s\S])/.exec(value)?.[1];
  if (!id) throw new Error("Use a local Codex chat deep link");
  return "codex://threads/" + id.toLowerCase();
}
