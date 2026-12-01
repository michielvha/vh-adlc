type Choice = { label: string; detail: string; recommended?: boolean; authorization?: string; reply?: string; replyChannel?: string };

const choiceMark = /(?:^|\n|(?<=[.!?;]) +)(?:(?:[-*]|\d+[.)]) \*\*([^*\n]+)\*\*[ \t]*:?|([A-Z]|Narrow|Keep going|Replace|Park|Others):)/g;
const replyField = /(?:\*\*)?\bReply(?:[ \t]+in[ \t]+(?:"([^"\r\n]+)"|“([^”\r\n]+)”|\x60([^\x60\r\n]+)\x60))?(?:\*\*)?:(?:\*\*)?\s*(?:"([^"\r\n]+)"|“([^”\r\n]+)”|\x60([^\x60\r\n]+)\x60)(?:\*\*)?\.?(?=[\s,;!?]|$)/gi;
const authorizationField = /(?:^|\n[ \t]*|(?<=[.!?;]) +)(?:\*\*)?Authorization(?:\*\*)?:(?:\*\*)?[ \t]*(.+?)\.?[ \t]*$/i;
const recommendationMark = /(?:\*\*)?\bRecommendation(?:\*\*)?:(?:\*\*)?/gi;

function alternatives(text: string) {
  const items: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "(") depth++;
    if (char === ")") depth = Math.max(depth - 1, 0);
    if (char === "," && depth === 0) {
      items.push(text.slice(start, index));
      start = index + 1;
    }
  }
  items.push(text.slice(start));
  return items.map((item) => item.trim().replace(/^and\s+/i, "")).filter(Boolean);
}

function sentence(value: string) {
  const text = value.trim().replace(/\.$/, "");
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

export function ledgerReplyFields(detail: string) {
  return [...detail.matchAll(replyField)];
}

export function decisionChoices(detail: string) {
  const replies = ledgerReplyFields(detail).map((match) => ({
    start: match.index, exact: match[4] ?? match[5] ?? match[6], channel: match[1] ?? match[2] ?? match[3],
  }));
  const replyDetails = ({ exact, channel }: (typeof replies)[number]) =>
    ({ reply: exact, ...(channel ? { replyChannel: channel } : {}) });
  const body = detail.replace(replyField, (reply) => " ".repeat(reply.length));
  const marks = [
    ...[...detail.matchAll(choiceMark)].map((match) => ({ match, recommendation: false })),
    ...[...detail.matchAll(recommendationMark)].map((match) => ({ match, recommendation: true })),
  ].filter(({ match }) => body.slice(match.index, match.index + match[0].length).trim())
    .sort((a, b) => a.match.index - b.match.index);
  const choices: Choice[] = [];
  const assigned = new Set<number>();
  let nextReply = 0;
  let recommended: string | undefined;

  for (const [index, { match: mark, recommendation }] of marks.entries()) {
    const start = mark.index + mark[0].length;
    const end = marks[index + 1]?.match.index ?? body.length;
    const value = body.slice(start, end).trim();
    if (recommendation) {
      recommended = value.replace(/\.$/, "") || undefined;
      continue;
    }
    const label = mark[1]?.trim().replace(/[:.]$/, "") ?? mark[2];
    if (mark[1] || label !== "Others") {
      let reply: (typeof replies)[number] | undefined;
      const onOwnLine = mark.index === 0 || detail[mark.index] === "\n";
      const nextChoice = marks[index + 1]?.recommendation === false;
      while (nextReply < replies.length && replies[nextReply].start < end) {
        const item = replies[nextReply++];
        if (reply || item.start < start || item.exact.length > 500) continue;
        const lineStart = detail.lastIndexOf("\n", item.start) + 1;
        const indented = lineStart > start && /^[ \t]/.test(detail.slice(lineStart, item.start));
        if (indented || (lineStart <= start && (mark[1] || onOwnLine || nextChoice || replies.length > 1))) {
          reply = item;
        }
      }
      if (reply) assigned.add(reply.start);
      const authorization = authorizationField.exec(value);
      if (label && (value || reply)) choices.push({
        label, detail: authorization ? value.slice(0, authorization.index).trim() : value,
        ...(authorization ? { authorization: authorization[1].trim() } : {}),
        ...(reply ? replyDetails(reply) : {}),
      });
      continue;
    }
    for (const other of alternatives(value)) {
      const match = /^([^()]+?)(?:\s*\((.+)\))?\s*\.?$/.exec(other);
      const label = sentence(match?.[1] ?? other);
      if (label) choices.push({ label, detail: match?.[2] ? sentence(match[2]) + "." : "" });
    }
  }

  let selected = choices.find(({ label }) =>
    recommended?.toLowerCase() === label.toLowerCase()
    || (label.length === 1 && recommended?.toLowerCase() === "option " + label.toLowerCase()));
  if (!choices.length && recommended && /^(?:yes|no)$/i.test(recommended)) {
    selected = { label: sentence(recommended), detail: "" };
    choices.push(selected);
  }
  if (selected) selected.recommended = true;
  const separate = replies.find((reply) => !assigned.has(reply.start) && reply.exact.length <= 500);
  if (separate && !choices.some(({ reply }) => reply === separate.exact)) {
    if (selected && !selected.reply) Object.assign(selected, replyDetails(separate));
    else choices.push({ label: "Reply recorded in the ledger", detail: "", ...replyDetails(separate) });
  }

  return {
    context: body.slice(0, marks[0]?.match.index).trim(),
    choices,
    ...(recommended && !selected ? { recommendation: recommended } : {}),
  };
}
