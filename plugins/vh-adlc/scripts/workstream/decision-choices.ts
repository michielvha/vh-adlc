type Choice = { label: string; detail: string; recommended?: boolean; reply?: string };

const choiceMark = /(?:^|\n|(?<=[.!?;]) +)(?:(?:[-*]|\d+[.)]) \*\*([^*\n]+)\*\*[ \t]*:?[ \t]*|([A-Z]|Narrow|Keep going|Replace|Park|Others):\s*)/g;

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

export function decisionChoices(detail: string) {
  const reply = /(?:\*\*)?\bReply(?:\*\*)?:(?:\*\*)?\s*(?:"([^"\r\n]+)"|“([^”\r\n]+)”|\x60([^\x60\r\n]+)\x60)/i.exec(detail);
  const exact = reply?.[1] ?? reply?.[2] ?? reply?.[3];
  const beforeReply = reply ? detail.slice(0, reply.index).trimEnd() : detail;
  const recommendation = /(?:\*\*)?\bRecommendation(?:\*\*)?:(?:\*\*)?\s*(.+)$/is.exec(beforeReply);
  const recommended = recommendation?.[1].trim().replace(/\.$/, "");
  const body = recommendation ? beforeReply.slice(0, recommendation.index).trimEnd() : beforeReply;
  const marks = [...body.matchAll(choiceMark)];
  const choices: Choice[] = [];

  for (const [index, mark] of marks.entries()) {
    const value = body.slice(mark.index + mark[0].length, marks[index + 1]?.index).trim();
    const label = mark[1]?.trim().replace(/[:.]$/, "") ?? mark[2];
    if (mark[1] || label !== "Others") {
      if (label && value) choices.push({ label, detail: value });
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
  if (exact && exact.length <= 500) {
    if (selected) selected.reply = exact;
    else choices.push({ label: "Reply recorded in the ledger", detail: "", reply: exact });
  }

  return {
    context: (marks.length ? body.slice(0, marks[0].index) : body).trim(),
    choices,
    ...(recommended && !selected ? { recommendation: recommended } : {}),
  };
}
