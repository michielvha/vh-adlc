import { createHash } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

type Delivery = "queued" | "rejected" | "unknown";
export type ChatLink = { label: string; url: string };
export type Chat = ChatLink & { send(reply: string): Promise<Delivery> };
export type ReplyDelivery = {
  label: string;
  url: string;
  queue(askId: string, reply: string): Promise<Delivery | "duplicate">;
};

function claudeDestination(target: string, label: string): ChatLink & { id: string } {
  const url = URL.parse(target);
  const id = url?.pathname.match(/^\/code\/((?:session|cse)_[A-Za-z0-9]+)\/?$/)?.[1];
  if (url?.origin !== "https://claude.ai" || url.username || url.password || !id) {
    throw new Error("Use the exact https://claude.ai/code/… link for the chat");
  }
  if (!label.trim() || label.length > 120 || /[\x00-\x1f\x7f]/.test(label)) {
    throw new Error("Invalid chat label");
  }
  return { label, id, url: `https://claude.ai/code/${id}` };
}

export function claudeChatLink(target: string, label: string): ChatLink {
  const destination = claudeDestination(target, label);
  return { label: destination.label, url: destination.url };
}

export function claudeChat(target: string, label = "Claude Code chat"): Chat {
  // Never take a destination or command arguments from a browser request.
  const { id, url } = claudeDestination(target, label);
  const executable = Bun.which("claude", { PATH: process.env.PATH });
  if (!executable) throw new Error("Claude Code is required for sending replies");
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    ["HOME", "PATH", "USER", "LOGNAME", "LANG", "TMPDIR", "CLAUDE_CONFIG_DIR"].includes(key) || key.startsWith("LC_")));
  return {
    label,
    url,
    async send(reply) {
      try {
        const child = Bun.spawn(
          [executable, "-p", "--cloud", id, "--output-format", "json"],
          { env, stdin: new Blob([reply]), stdout: "pipe", stderr: "ignore", timeout: 15_000 },
        );
        const [exit, output] = await Promise.all([child.exited, new Response(child.stdout).text()]);
        const result: unknown = JSON.parse(output);
        if (!result || typeof result !== "object" || !("ok" in result)
            || !("session_id" in result) || result.session_id !== id) return "unknown";
        if (exit === 0 && result.ok === true) return "queued";
        return result.ok === false ? "rejected" : "unknown";
      } catch {
        return "unknown";
      }
    },
  };
}

export function replyDelivery(chat: Chat, scope: string,
    directory = join(homedir(), "Library", "Application Support", "vh-adlc", "workstream-replies")): ReplyDelivery {
  return {
    label: chat.label,
    url: chat.url,
    async queue(askId, reply) {
      const key = createHash("sha256").update(JSON.stringify([scope, chat.url, askId])).digest("hex");
      const receipt = join(directory, key);
      // An exclusive, persistent reservation also covers concurrent readers and crash-after-send.
      // A timeout can mean acceptance, so only a confirmed rejection releases the reservation.
      try {
        await mkdir(directory, { recursive: true, mode: 0o700 });
        const handle = await open(receipt, "wx", 0o600);
        await handle.close();
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "EEXIST") return "duplicate";
        return "unknown";
      }
      try {
        const result = await chat.send(reply);
        if (result === "rejected") await unlink(receipt);
        return result;
      } catch {
        return "unknown";
      }
    },
  };
}
