// "Other chats that need you": lab only. The shipped observeSession is strictly
// per chat and the spec scopes cross-chat inventory out, so nothing in the
// plugin produces this list yet. The lab feeds it from fixtures in the shape an
// adapter could report (see NOTE.md for what is real and what is not).
import { duration, h, hostName, icon } from "./shared.js";

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const maxAge = 60_000;
const shown = 5;

// Why a chat waits, most urgent first. The label is always shown in words.
export const waitReasons = {
  permission: { label: "Waiting for permission", icon: "waiting-permission", tone: "attention" },
  question: { label: "Asked you a question", icon: "question", tone: "attention" },
  failed: { label: "Failed", icon: "failed", tone: "failed" },
  finished: { label: "Finished, not read yet", icon: "completed", tone: "neutral" },
};
const order = Object.keys(waitReasons);

// Keeps only well-formed entries for other chats, as plain text, most urgent
// first and then longest waiting. A source that has gone quiet stays listed
// and says how old its report is.
export function observeOthers(report, currentSessionId, now) {
  if (!report || !isText(report.source) || !Array.isArray(report.chats)) {
    return { available: false, reason: isText(report?.reason) ? report.reason : "This host does not report other chats.", chats: [] };
  }
  const chats = report.chats
    .filter((chat) => isText(chat?.id) && chat.id !== currentSessionId && isText(chat.title) &&
      Object.hasOwn(waitReasons, chat.reason) && Number.isSafeInteger(chat.since) && chat.since <= now &&
      Number.isSafeInteger(chat.observedAt) && chat.observedAt <= now)
    .map((chat) => ({
      id: chat.id, host: chat.host, title: chat.title.trim(), reason: chat.reason,
      detail: isText(chat.detail) ? chat.detail.trim() : null, waitingMs: now - chat.since,
      staleMs: now - chat.observedAt >= maxAge ? now - chat.observedAt : null,
      href: isText(chat.href) ? chat.href : null,
    }))
    .sort((a, b) => order.indexOf(a.reason) - order.indexOf(b.reason) || b.waitingMs - a.waitingMs);
  return { available: true, source: report.source, chats };
}

// The host is named only when it differs from this pane's own, so the common
// case stays at two lines per chat.
function meta(chat, currentHost) {
  const parts = [chat.host === currentHost ? null : hostName(chat.host),
    chat.staleMs === null ? null : `last reported ${duration(chat.staleMs)} ago`,
    chat.href ? null : "open it from the chat list"].filter(Boolean);
  return parts.length ? h("small", { class: "o-meta" }, parts.join(" · ")) : null;
}

export function othersView(others, currentHost) {
  const count = others.chats.length;
  const node = h("section", { class: "o-others", "aria-labelledby": "o-others" },
    h("h2", { id: "o-others" }, count ? `Other chats that need you · ${count}` : "Other chats that need you"));
  if (!others.available) {
    node.append(h("p", { class: "o-quiet" }, icon("unknown"), others.reason));
    return node;
  }
  if (!count) {
    node.append(h("p", { class: "o-quiet", "data-clear": "" }, icon("completed"), "No other chat needs you."));
    return node;
  }
  const list = h("ul", { class: "o-list" });
  for (const chat of others.chats.slice(0, shown)) {
    const reason = waitReasons[chat.reason];
    const title = chat.href ? h("a", { href: chat.href }, chat.title) : chat.title;
    list.append(h("li", { class: "o-chat", "data-tone": reason.tone, "data-key": chat.id },
      icon(reason.icon),
      h("div", { class: "o-body" },
        h("p", { class: "o-title" }, title),
        h("small", {}, [reason.label, chat.detail].filter(Boolean).join(" · ")),
        meta(chat, currentHost)),
      h("span", { class: "o-wait num" }, h("span", { class: "sr-only" }, "for "), duration(chat.waitingMs))));
  }
  node.append(list);
  if (count > shown) node.append(h("p", { class: "o-more" }, `and ${count - shown} more, longest waiting first`));
  return node;
}
