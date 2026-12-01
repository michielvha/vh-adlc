import { createHash } from "node:crypto";
import { decisionChoices, ledgerReplyFields } from "./decision-choices";
import { referenceAt, repositoryLink } from "./forge";
import { archivedActivity, forgeReferences, validateHubReport, validateSnapshot, type ForgeReference, type Outcome, type SessionState } from "./ledger";

export type MarkdownLedger = { body: string; title: string; updatedAt: string };

const inlineLink = /!?\[([^\]]+)\]\(([^\s)]+)\)/g;

function plain(value: string, limit = 500, repository?: string) {
  const text = value.replace(inlineLink, (full, label) => repository ? full : label)
    .replace(/\\([|*_])/g, "$1")
    .replace(/\*\*|(\x60[0-9a-f]{7,40}\x60)|\x60/gi, (_markup, revision) => repository && revision ? revision : "")
    .replace(/[\s\x00-\x1f\x7f]+/g, " ")
    .trim();
  return text.length <= limit ? text : text.slice(0, limit - 1).trimEnd() + "…";
}

function key(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function sections(body: string) {
  const found = new Map<string, string[]>();
  let current: string[] | undefined;
  let fence: string | undefined;
  for (const line of body.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = undefined;
      continue;
    }
    if (fence) continue;
    const heading = /^## (.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      const name = heading[1].trim().toLowerCase();
      if (found.has(name)) throw new Error("Repeated workstream heading");
      current = [];
      found.set(name, current);
    } else if (/^# /.test(line)) {
      current = undefined;
    } else {
      current?.push(line);
    }
  }
  return found;
}

function cells(line: string) {
  return line.trim().slice(1, -1).split(/(?<!\\)\|/).map((part) => part.trim());
}

function sessionState(description: string): SessionState {
  if (/^(?:done|archived|merged|delivered|finished|stopped and archived)\b/i.test(description)) return "done";
  if (/^(?:failed|error)\b/i.test(description)) return "failed";
  if (/\b(?:blocked|waits? (?:on|for)|waiting (?:on|for)|on hold)\b/i.test(description)) return "blocked";
  if (/\b(?:working|running|active|in progress|review|revision|building|accepted|draft pr)\b/i.test(description)) return "active";
  return "unknown";
}

function workItems(lines: string[], repository?: string) {
  const table = lines.filter((line) => /^\s*\|.*\|\s*$/.test(line)).map(cells);
  const headers = table[0]?.map((cell) => plain(cell).toLowerCase()) ?? [];
  const feature = headers.findIndex((column) => ["feature", "work item", "work"].includes(column));
  const state = headers.indexOf("state");
  const next = headers.indexOf("next step");
  if ([feature, state, next].includes(-1) || !table[1]?.every((cell) => /^:?-{3,}:?$/.test(cell))) {
    throw new Error("Workstream sub-session table is unavailable");
  }
  return table.slice(2).map((row, index) => {
    // The Mac ledger also uses a four-cell row with feature, local session, state and next step.
    const short = row.length === 4 && headers.length === 6
      && feature === 0 && state === 4 && next === 5
      && headers[1] === "worktree (mac)" && headers[2] === "branch" && headers[3] === "local session";
    if (row.length !== headers.length && !short) throw new Error("Workstream sub-session row has the wrong columns");
    const name = plain(row[feature], 500, repository);
    if (!name) throw new Error("Workstream sub-session row has no feature");
    const rawActivity = row[short ? 2 : state];
    const activity = plain(rawActivity, 500, repository) || "State not recorded";
    const phase = sessionState(plain(rawActivity));
    const featureText = repository
      ? row[feature].replace(inlineLink, (_full, label, href) => repositoryLink(repository, href) ? label : "")
      : row[feature];
    const issues = new Set([...featureText.matchAll(/(?:#|\/issues\/)(\d+)/g)].map((match) => match[1]));
    if (repository) {
      for (const [, , href] of row[feature].matchAll(inlineLink)) {
        const reference = referenceAt(repository, href);
        if (reference) issues.add(String(reference.number));
      }
    }
    return { issues, session: {
      id: repository ? "work-" + (index + 1) : "work-" + key(name),
      name,
      state: phase,
      activity,
      blockers: phase === "blocked" ? [{ id: "ledger", label: activity }] : [],
      next: plain(row[short ? 3 : next], 500, repository) || "No next step recorded",
      owner: "See the open decisions in the ledger",
      host: "Host not recorded",
      harness: /\bcodex exec\b/i.test(row[short ? 1 : headers.indexOf("local session")] ?? "") ? "Codex" : "Harness not recorded",
      checkedAt: null,
    } };
  });
}

function listItems(lines: string[]) {
  const items: string[] = [];
  let continuationIndent = Infinity;
  for (const line of lines) {
    if (!line.trim()) continue;
    const indent = line.length - line.trimStart().length;
    if (indent >= continuationIndent) {
      items[items.length - 1] += "\n" + line.slice(continuationIndent).trimEnd();
      continue;
    }
    const bullet = /^[-*] (.+)$/.exec(line.trimStart());
    continuationIndent = bullet ? indent + 2 : Infinity;
    if (bullet) items.push(bullet[1]);
  }
  return items;
}

function ownerQuestions(lines: string[], items: ReturnType<typeof workItems>, repository?: string) {
  const display = (value: string) => plain(value, 500, repository);
  return listItems(lines).map((source) => {
    const bold = /^\*\*([^\n]+?)\*\*\s*/.exec(source);
    const title = bold?.[1] ?? source;
    const detail = bold ? source.slice(bold[0].length) : source;
    const replies = ledgerReplyFields(detail);
    const outsideReply = ({ index, 0: field }: RegExpExecArray) => replies.every((reply) =>
      index + field.length <= reply.index || index >= reply.index + reply[0].length);
    const targetLine = [...detail.matchAll(/(?:^|\n|(?<=[.!?;]) +)(?:\*\*)?Target(?:\*\*)?:(?:\*\*)?[ \t]*(.+?)(?:[.!;](?=\s|$)|(?=\n|$))/gi)]
      .find(outsideReply);
    const targetText = targetLine ? display(targetLine[1]) : "";
    const revisionLine = [...detail.matchAll(/(?:^|\n|(?<=[.!?;]) +)(?:\*\*)?Revision(?:\*\*)?:(?:\*\*)?[ \t]*(?:\x60([^\x60\n]+)\x60|([A-Za-z0-9_/-]+))/gi)]
      .find(outsideReply);
    const pinnedTarget = /^(.*?) at (\x60?)([a-f0-9]{7,40})\2$/i.exec(targetText);
    const revision = plain(revisionLine?.[1] ?? revisionLine?.[2] ?? pinnedTarget?.[3] ?? "");
    let questionText = detail;
    for (const field of [targetLine, revisionLine].filter((match) => match !== undefined).sort((a, b) => b.index - a.index)) {
      questionText = questionText.slice(0, field.index) + "\n" + questionText.slice(field.index + field[0].length);
    }
    const destination = /(?:\*\*)?\bReply[ \t]+in[ \t]+(?:"([^"\r\n]+)"|“([^”\r\n]+)”|\x60([^\x60\r\n]+)\x60)(?:\*\*)?:(?:\*\*)?\s*/gi;
    const validChannel = (name: string) => name.trim() && name.length <= 500 && !/[\x00-\x1f\x7f]/.test(name);
    const channels = [...new Set([...questionText.matchAll(destination)].map((match) => match[1] ?? match[2] ?? match[3]))]
      .filter(validChannel);
    const parsed = decisionChoices(questionText);
    const replyChoices = parsed.choices.filter(({ reply }) => reply);
    const channel = channels.length === 1 &&
      replyChoices.every(({ replyChannel }) => replyChannel === channels[0])
      ? channels[0] : null;
    const href = /\[[^\]]+\]\((https:\/\/[^\s)]+)\)/.exec(detail)?.[1];
    const link = href ? URL.parse(href) : null;
    const issueNumbers = new Set([...title.matchAll(/#(\d+)/g)].map((match) => match[1]));
    const matches = items.filter((item) => [...item.issues].some((issue) => issueNumbers.has(issue)));
    return {
      id: "ask-" + key(source),
      sessionId: matches.length === 1 ? matches[0].session.id : null,
      title: display(title),
      reason: display(parsed.context) || "See the open decision in the ledger.",
      target: (pinnedTarget?.[1] ?? targetText) || null,
      ...(revision ? { targetRevision: revision } : {}),
      channel,
      options: parsed.choices.map(({ authorization, replyChannel, ...choice }) => ({
        ...choice, label: display(choice.label), detail: display(choice.detail),
        ...(authorization ? { authorization: plain(authorization, Infinity, repository) } : {}),
        ...(replyChannel && validChannel(replyChannel) && replyChannel !== channel ? { replyChannel } : {}),
      })),
      ...(parsed.recommendation ? { recommendation: display(parsed.recommendation) } : {}),
      ...(link && !link.username && !link.password ? { source: link.href } : {}),
    };
  });
}

// A leading merge assertion may carry PR notes or group several completed PRs.
const mergeAnnotation = String.raw`(?: \([^()]+\))?`;
const mergeReference = String.raw`(?:PR )?#\d+` + mergeAnnotation;
const mergeDestination = String.raw`(?: into [\w./-]+(?: after (?:the )?checks passed)?)?`;
const reportedMergeList = new RegExp(
  String.raw`^(?:the )?(?:owner|orchestrator) merged (` + mergeReference +
    String.raw`(?:(?:, and |, | and )` + mergeReference + String.raw`)*)` + mergeDestination +
    String.raw`(?=$|\.(?: |$)|; |, accepted | and accepted | on its [^,.]+ reviews and green CI(?:[,.]|$))`,
  "i",
);
const reportedMerge = new RegExp(String.raw`^PR #(\d+) (?:was )?merged` + mergeDestination + mergeAnnotation + String.raw`\.?$`, "i");
const reportedDelivery = /^(?:Delivered (?:(?:PR|pull request) )?#(\d+)|(?:PR|pull request) #(\d+) (?:was )?delivered)(?: to (?:the )?workstream)?\.?$/i;
const exampleEvent = String.raw`(?:example|sample|hypothetical|simulation|rehearsal|dry[- ]run)`;
const unconfirmedMerge = new RegExp(
  String.raw`\b(?:correction\s*:|(?:still|remains) open\b|` +
    String.raw`(?:in |for |(?:was|is) (?:only |just )?|(?:only|just) )(?:(?:an?|the) )?` + exampleEvent +
    String.raw`\b|` + exampleEvent + String.raw` only\b)`,
  "i",
);
const retractedMerge = new RegExp(
  String.raw`^(?:Correction:\s*)?(?:(?:PR|pull request) #(\d+) (?:was )?(?:(?:never|not) merged\b|merged (?:only|just) (?:in|for) (?:(?:an?|the) )?` +
    exampleEvent + String.raw`\b)|(?:the )?(?:owner|orchestrator) (?:did not|never) merge (?:PR )?#(\d+)\b)` +
    String.raw`|^Correction:\s*(?:PR|pull request) #(\d+) (?:still|remains) open(?=$|[.;](?: |$))`,
  "i",
);
const stillOpen = /\b(?:still|remains) open\b/i;
const reportPunctuation = /"[^"]*"|“[^”]*”|‘[^’]*’|(?<!\w)'[^']*'|\((?:[^()]|\([^()]*\))*\)|([.!?;](?=\s|$)|, (?:but|while) )/gi;

function recordedPullRequests(detail: string, localReport: boolean) {
  if (localReport) {
    // Punctuation inside a quote or a parenthetical note cannot start a claim.
    let start = 0;
    const clauses: string[] = [];
    for (const match of detail.matchAll(reportPunctuation)) {
      if (!match[1]) continue;
      if (match[1] !== "?") clauses.push(detail.slice(start, match.index).trim());
      start = match.index + match[0].length;
    }
    clauses.push(detail.slice(start).trim());

    const events = new Map<string, Set<string>>();
    const retractions = new Set<string>();
    let previous: string[] = [];
    for (const clause of clauses) {
      const references = [...clause.matchAll(/#(\d+)/g)].map((match) => match[1]);
      const retraction = retractedMerge.exec(clause);
      if (retraction || unconfirmedMerge.test(clause)) {
        const targets = retraction ? [retraction[1] ?? retraction[2] ?? retraction[3]] : references.length ? references : previous;
        for (const number of targets) {
          if (retraction) retractions.add(number);
          if (retraction || stillOpen.test(clause)) events.get(number)?.delete("merged");
          else events.delete(number);
        }
        if (references.length) previous = references;
        continue;
      }

      const list = reportedMergeList.exec(clause)?.[1];
      const merge = reportedMerge.exec(clause)?.[1];
      const reported = reportedDelivery.exec(clause);
      const delivery = reported?.[1] ?? reported?.[2];
      const merges = list ? [...list.matchAll(/#(\d+)(?: \([^()]*\))?/g)].map((match) => match[1]) : merge ? [merge] : [];
      const claims = merges.map((number) => ({ number, event: "merged" }));
      if (delivery) claims.push({ number: delivery, event: "delivered" });
      for (const { number, event } of claims) {
        const existing = events.get(number) ?? new Set<string>();
        existing.add(event);
        events.set(number, existing);
        if (event === "merged") retractions.delete(number);
      }
      if (merges.length) previous = merges;
      else if (delivery) previous = [delivery];
      else if (references.length) previous = references;
    }
    return {
      claims: [...events].flatMap(([number, kinds]) => [...kinds].map((event) => ({ number, event }))),
      retractions,
    };
  }
  const merged = /\b(?:PR #(\d+) (?:was )?merged|(?:owner|orchestrator) merged (?:PR )?#(\d+))\b/i.exec(detail);
  const number = merged?.[1] ?? merged?.[2];
  return { claims: number ? [{ number, event: "merged" }] : [], retractions: [] };
}

function pullEvidence(markdown: string, canonical: string, number: string) {
  const pr = new URL(canonical);
  let source: string | undefined;
  for (const [, label, href] of markdown.matchAll(inlineLink)) {
    const url = URL.parse(href);
    const destinationNumber = url?.hostname === "github.com"
      ? /^\/[^/]+\/[^/]+\/pull\/(\d+)(?:\/|$)/.exec(url.pathname)?.[1] : undefined;
    if (destinationNumber !== number && ![...label.matchAll(/#(\d+)/g)].some((match) => match[1] === number)) continue;
    if (!url || url.origin !== pr.origin || url.pathname !== pr.pathname || url.username || url.password) return null;
    source ??= href;
  }
  return source ?? canonical;
}

function recorded(entries: Map<string, string[]>, publishedAt: string, ledgerUrl: string, localReport = false) {
  const outcomes: Outcome[] = [];
  const repoUrl = ledgerUrl.replace(/\/issues\/\d+$/, "");
  const completions: { number: string; event: string; outcome: Outcome }[] = [];
  const retractions = new Map<string, string>();
  for (const [section, kind] of [["owner decisions", "decision"], ["reports", "built"]] as const) {
    const lines = entries.get(section) ?? [];
    const records = localReport ? listItems(lines).map((item) => "- " + item.replaceAll("\n", " ")) : lines;
    for (const raw of records) {
      const note = /^\s*[-*] (\d{4}-\d{2}-\d{2})(?:,[^:]*?)?:\s*(.+)$/.exec(raw);
      if (!note) continue;
      const date = new Date(note[1] + "T00:00:00.000Z");
      if (!Number.isFinite(+date) || !date.toISOString().startsWith(note[1]) || date.toISOString() > publishedAt) continue;
      const detail = plain(note[2], 500, localReport ? repoUrl : undefined);
      if (kind === "decision") {
        outcomes.push({ id: "decision-" + key(raw), kind, title: "Owner decision", detail, recordedAt: date.toISOString(), source: ledgerUrl });
        if (localReport) continue;
      }
      const recordedAt = date.toISOString();
      const assertion = localReport ? plain(note[2], Infinity) : detail;
      const { claims, retractions: corrected } = recordedPullRequests(assertion, localReport);
      for (const number of corrected) {
        if (pullEvidence(note[2], `${repoUrl}/pull/${number}`, number) && recordedAt > (retractions.get(number) ?? "")) {
          retractions.set(number, recordedAt);
        }
      }
      for (const { number, event } of claims) {
        const canonical = `${repoUrl}/pull/${number}`;
        const source = localReport ? pullEvidence(note[2], canonical, number) : canonical;
        if (!source) continue;
        completions.push({ number, event, outcome: { id: "pr-" + number, kind: "built",
          title: "PR #" + number + " " + event, detail, recordedAt, source } });
      }
    }
  }
  const completed = new Map<string, Outcome>();
  for (const { number, event, outcome } of completions) {
    if (event === "merged" && (retractions.get(number) ?? "") >= outcome.recordedAt) continue;
    const previous = completed.get(number);
    if (!previous) {
      completed.set(number, outcome);
    } else if (localReport) {
      const compare = outcome.recordedAt.localeCompare(previous.recordedAt) ||
        Number(event === "merged") - Number(previous.title.endsWith(" merged")) ||
        (outcome.source ?? "").localeCompare(previous.source ?? "") || outcome.detail.localeCompare(previous.detail);
      if (compare > 0) completed.set(number, outcome);
    }
  }
  return [...new Map([...outcomes, ...completed.values()].map((outcome) => [outcome.id, outcome])).values()];
}

function workstreamSections(body: string) {
  const entries = sections(body);
  const subSessions = entries.get("sub-sessions");
  const decisions = entries.get("open decisions");
  if (!subSessions || !decisions) throw new Error("The GitHub issue does not use the Mac workstream ledger format");
  return { entries, subSessions, decisions };
}

function observedReferences(repository: string, lines: string[], activities: string[], history: Outcome[]) {
  const references = new Map<number, ForgeReference>();
  const fields = lines.filter((line) => /^\s*\|.*\|\s*$/.test(line)).slice(2).flatMap(cells);
  for (const field of fields) {
    for (const [, , href] of field.matchAll(inlineLink)) {
      const reference = referenceAt(repository, href);
      if (reference) references.set(reference.number, { ...reference, state: "unknown" });
    }
    const detail = plain(field.replace(inlineLink, (_full, label, href) => repositoryLink(repository, href) ? label : ""), Infinity);
    for (const [, label, id] of detail.matchAll(/\b(PR|pull request|issue) #([1-9]\d*)\b/gi)) {
      const number = Number(id);
      if (Number.isSafeInteger(number) && !references.has(number)) {
        references.set(number, { kind: label.toLowerCase() === "issue" ? "issue" : "pull-request", number, state: "unknown" });
      }
    }
  }
  const stateAssertions = activities.map((activity) => activity.replace(inlineLink, (_full, _label, href) => {
    const reference = referenceAt(repository, href);
    if (!reference) return "[unverified link]";
    return (reference.kind === "issue" ? "issue #" : "PR #") + reference.number;
  })).flatMap((activity) => activity.split(/(?<=[.!?;]) +/))
    .filter((clause) => !clause.endsWith("?") && !/\b(?:if|unless|when)\b/i.test(clause))
    .flatMap((clause) => clause.split(/(?<=,) +/));
  for (const detail of stateAssertions) {
    for (const [, id] of detail.matchAll(/^draft (?:PR|pull request) #([1-9]\d*)\b/gi)) {
      const number = Number(id);
      if (Number.isSafeInteger(number)) references.set(number, { kind: "pull-request", number, state: "draft" });
    }
    for (const [, prefix, id, label] of detail.matchAll(/^(?:(PR|pull request|issue) )?#([1-9]\d*) (?:(?:is|was|stays?|remains?) )?(open|closed|merged|draft)\b(?!\s+(?:if|when|later)\b)/gi)) {
      const number = Number(id);
      if (!Number.isSafeInteger(number)) continue;
      const state = label.toLowerCase();
      const kind = prefix ? (prefix.toLowerCase() === "issue" ? "issue" : "pull-request") : references.get(number)?.kind;
      if (kind === "issue" && (state === "open" || state === "closed")) references.set(number, { kind, number, state });
      if (kind === "pull-request" && (state === "open" || state === "closed" || state === "merged" || state === "draft")) {
        references.set(number, { kind, number, state });
      }
    }
  }
  for (const { source, title } of history) {
    const reference = referenceAt(repository, source ?? "");
    if (reference?.kind === "pull-request" && title.endsWith(" merged")) {
      references.set(reference.number, { ...reference, state: "merged" });
    }
  }
  return references;
}

type MarkdownReportContext = {
  workspaceId: string; workstreamId: string; source: string; observedAt: string; ledgerUrl: string;
};

function ledgerRepository(ledgerUrl: string) {
  const match = /^(https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/issues\/[1-9]\d*$/.exec(ledgerUrl);
  if (!match) throw new Error("Use a canonical GitHub issue URL");
  return match[1];
}

export function prepareObservedMarkdownReport(input: unknown, context: MarkdownReportContext) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).length !== 3 || !("markdown" in input) || typeof input.markdown !== "string" ||
      !("repository" in input) || input.repository !== ledgerRepository(context.ledgerUrl) || !("references" in input)) {
    throw new Error("Supply Markdown and observations from the ledger's repository");
  }
  return prepareMarkdownReport(input.markdown, context, forgeReferences(input.references));
}

export function prepareMarkdownReport(body: string, context: MarkdownReportContext, observations?: ForgeReference[]) {
  const { workspaceId, workstreamId, source, observedAt, ledgerUrl } = context;
  const { entries, subSessions, decisions } = workstreamSections(body);
  const repository = ledgerRepository(ledgerUrl);
  const items = workItems(subSessions, repository);
  const questions = ownerQuestions(decisions, items, repository).map((question, index) => ({
    ...question, id: "question-" + (index + 1),
    options: question.options.map((option, choice) => ({ ...option, id: "choice-" + (choice + 1) })),
  }));
  const cutoff = new Date(observedAt).toISOString();
  const history = recorded(entries, cutoff, ledgerUrl, true);
  const references = observedReferences(repository, subSessions, items.map(({ session }) => session.activity), history);
  for (const reference of observations ?? []) references.set(reference.number, reference);
  const sessions = items.map(({ session, issues }) => {
    const reference = references.get(Number([...issues][0]));
    return { ...session, ...(archivedActivity(plain(session.activity)) ? { archived: true } : {}),
      ...(reference ? { reference } : {}) };
  });
  return validateHubReport({
    schemaVersion: 1, workspaceId, workstreamId, source, observedAt,
    historyCoverage: "unknown", referenceRepository: repository,
    references: [...references.values()], sessions, questions,
    deliveries: history.flatMap(({ kind, ...record }) => kind === "built" ? [{ ...record, recordedPrecision: "day" }] : []),
    decisions: history.flatMap(({ kind, ...record }) => kind === "decision" ? [record] : []),
  });
}

export function readMarkdownLedger(ledger: MarkdownLedger, workstreamId: string, url: string) {
  const date = new Date(ledger.updatedAt);
  if (!Number.isSafeInteger(+date) || +date <= 0) throw new Error("Invalid GitHub issue update time");
  const { entries, subSessions, decisions } = workstreamSections(ledger.body);
  const publishedAt = date.toISOString();
  const items = workItems(subSessions);
  return validateSnapshot({
    schemaVersion: 1,
    revision: +date,
    publishedAt,
    workstream: { id: workstreamId, title: "Mac workstream", description: plain(ledger.title) },
    sessions: items.map(({ session }) => session),
    asks: ownerQuestions(decisions, items).map(({ targetRevision, ...question }) => {
      const replies = question.options.flatMap(({ reply }) => reply === undefined ? [] : [reply]);
      const canChooseReply = new Set(replies).size === replies.length;
      const common = question.channel;
      return {
        ...question, channel: canChooseReply ? common : null,
        options: !canChooseReply && common ? question.options.map((option) =>
          option.reply && !option.replyChannel ? { ...option, replyChannel: common } : option) : question.options,
        target: question.target && targetRevision ? `${question.target} at ${targetRevision}` : question.target ?? "Mac workstream",
      };
    }),
    outcomes: recorded(entries, publishedAt, url),
  }, { allowMissingReply: true });
}
