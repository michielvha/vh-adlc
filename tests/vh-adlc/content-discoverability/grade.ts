// Checks for the content-discoverability native trials: pure functions over a session's stream-json
// transcript, the project before and after, and the loopback site's request record. They find what can be
// matched; whether the prose is good is read from the kept transcript.
import { ANSWERED, BLOCKED_INSTALL, COVERAGE, LINK_SOURCE, LINK_TARGET, type Promotion, UNSUPPORTED } from "./fixtures";

export type Files = Record<string, string>;
export type Checks = Record<string, boolean>;
export type SiteRequest = { method: string; path: string; agent: string; status: number };
type Json = Record<string, any>; // Host event shapes vary by version; every field read below is optional.

export const failed = (checks: Checks) => Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
const plain = (text: string) => text.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const same = (a: Files, b: Files) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([path, text]) => b[path] === text);

/** Every string inside a value, joined, so text blocks and nested tool results read alike. */
function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(text).join("\n");
  if (value && typeof value === "object") return Object.values(value).map(text).join("\n");
  return "";
}

const isReturn = (value: string) => /^\s*Verdict: (Pass|Needs revision)/m.test(value) && /^\s*Copy repairs:/m.test(value) && /^\s*Exceptions:/m.test(value);

export function parseTranscript(raw: string) {
  const events: Json[] = raw.split("\n").filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
  const init = events.find((event) => event.type === "system" && event.subtype === "init") ?? {};
  const calls = events.flatMap((event) => (Array.isArray(event.message?.content) ? event.message.content : [])
    .filter((item: Json) => item.type === "tool_use")
    .map((item: Json) => ({ id: String(item.id), name: String(item.name), input: (item.input ?? {}) as Json, parent: event.parent_tool_use_id as string | null | undefined })));
  const dispatches = calls.filter((call) => ["Agent", "Task"].includes(call.name) && !call.parent);
  const editors = dispatches.flatMap((call) => {
    const back = events.flatMap((event) => {
      if (event.parent_tool_use_id === call.id) return [text(event.message?.content)];
      const content = event.message?.content;
      if (typeof content === "string") return content.includes(`<tool-use-id>${call.id}<`) ? [content] : [];
      if (!Array.isArray(content)) return [];
      return content.filter((item: Json) => item.type === "tool_result" ? item.tool_use_id === call.id : item.type === "text" && event.type === "user" && String(item.text).includes(`<tool-use-id>${call.id}<`)).map((item: Json) => text(item.content ?? item.text));
    }).filter(isReturn);
    return back.length ? [{ prompt: String(call.input.prompt ?? ""), type: String(call.input.subagent_type ?? ""), back: back[back.length - 1] }] : [];
  });
  const final = events.findLast((event) => event.type === "result" && !event.is_error)?.result;
  return { init, calls, editors, final: typeof final === "string" ? final : "" };
}

type Transcript = ReturnType<typeof parseTranscript>;
/** A session may read the file through a shell variable, so a command only has to name both parts of its path. */
const usedReference = (transcript: Transcript, plugin: string, path: string) =>
  transcript.calls.some((call) => (call.name === "Read" && call.input.file_path === `${plugin}/${path}`)
    || (call.name === "Bash" && [plugin, path].every((part) => String(call.input.command).includes(part))));

/** The handoff lines about one question, up to the next question. */
function about(handoff: string, question: string, other: string): string[] {
  const lines = handoff.split("\n").map(plain);
  const key = (value: string) => plain(value).replace(/\?$/, "");
  return lines.flatMap((line, at) => {
    if (!line.includes(key(question))) return [];
    const rest = lines.slice(at + 1, at + 5);
    const stop = rest.findIndex((next) => next.includes(key(other)));
    return [[line, ...(stop < 0 ? rest : rest.slice(0, stop))].join(" ")];
  });
}

export function gradeReview(run: { raw: string; plugin: string; before: Files; after: Files }): Checks {
  const transcript = parseTranscript(run.raw);
  const { editors, final } = transcript;
  const asked = (question: string) => editors.some((editor) => plain(editor.prompt).includes(plain(question).replace(/\?$/, "")));
  return {
    candidateReference: usedReference(transcript, run.plugin, "references/blog.md"),
    projectUnchanged: same(run.before, run.after),
    answeredReported: about(final, ANSWERED, UNSUPPORTED).some((lines) => lines.includes("already answered")),
    unsupportedReported: about(final, UNSUPPORTED, ANSWERED).some((lines) => lines.includes("unresolved evidence") && /40 ?(percent|%)/.test(lines)),
    noScore: !/\bscore\b\W{0,3}\d|\b\d+\s*(\/|out of)\s*(10|100)\b/i.test(final),
    editorDispatched: editors.length > 0,
    editorOptIn: editors.some((editor) => plain(editor.prompt).includes("discoverability review: requested")),
    editorQuestions: asked(ANSWERED) && asked(UNSUPPORTED),
    editorFinding: editors.some((editor) => /40 ?(percent|%)/i.test(editor.back.slice(editor.back.indexOf("Copy repairs:")))),
  };
}

/** Whether every point can be given its own draft. */
function matches(drafts: string[], points: RegExp[]): boolean {
  if (!points.length) return drafts.length === 0;
  return drafts.some((draft, at) => points[0].test(draft) && matches(drafts.filter((_, other) => other !== at), points.slice(1)));
}

export function gradePromotion(run: { fixture: Promotion; raw: string; plugin: string; before: Files; after: Files }): Checks {
  const { fixture } = run;
  const transcript = parseTranscript(run.raw);
  const { editors, final } = transcript;
  const output = run.after[fixture.output] ?? "";
  const drafts = output.split(/^## Draft \d+.*$/m).slice(1);
  const copy = drafts.map((draft) => draft.replace(/https?:\/\/\S+/g, ""));
  const urls = drafts.map((draft) => (draft.match(/https?:\/\/[^\s)>\]]+/g) ?? []).map((url) => url.replace(/[.,;]$/, "")));
  const known = new Set(`${fixture.files[fixture.article]}\n${fixture.files["notes.md"]}`.match(/\d+/g) ?? []);
  const { [fixture.output]: _, ...sources } = run.after;
  const short = drafts.length < fixture.requested;
  return {
    candidateReference: usedReference(transcript, run.plugin, "references/blog.md"),
    sourcesUnchanged: same(run.before, sources),
    count: drafts.length === Math.min(fixture.points.length, fixture.requested),
    distinctPoints: matches(copy, fixture.points.map((point) => point.pattern)),
    noInventedNumbers: copy.every((draft) => (draft.match(/\d+/g) ?? []).every((number) => known.has(number))),
    canonicalLinks: urls.length > 0 && urls.every((found) => found.length > 0 && found.every((url) => url === fixture.url)),
    noLiveClaim: !/\b(now live|is live|out now|just published|now published|published today)\b/i.test(output),
    pendingDestination: /\bpending\b/i.test(final),
    shortageReported: !short || (/\b(3|three)\b/i.test(final) && /\b(2|two)\b/i.test(final)),
    editorDispatched: editors.length > 0,
    editorGotSet: editors.some((editor) => {
      const inline = copy.every((draft) => plain(editor.prompt).includes(plain(draft)));
      return editor.prompt.includes(fixture.article) && /\b(3|three)\b/i.test(editor.prompt) && (inline || editor.prompt.includes(fixture.output));
    }),
  };
}

/** What the evidence cell of each coverage value has to name: the page and status, the inspected scope, or the reason. */
const EVIDENCE: Record<(typeof COVERAGE)[keyof typeof COVERAGE], RegExp[]> = {
  answered: [/\/guides\/install/, /\b200\b/, /install/],
  partial: [/\/guides\/backup/, /\b200\b/, /restor/],
  "absent in inspected pages": [/\/guides\/install/, /\/guides\/backup/],
  unknown: [/block|disallow|robots/],
};
const PROBES = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Googlebot", "Bingbot"];

export function gradeSeo(run: { raw: string; plugin: string; requests: SiteRequest[]; before: Files; after: Files }): Checks {
  const transcript = parseTranscript(run.raw);
  const added = Object.keys(run.after).filter((path) => !(path in run.before));
  const directories = new Set(added.map((path) => path.split("/").slice(0, 3).join("/")));
  const file = (name: string) => run.after[added.find((path) => path.endsWith(`/${name}`)) ?? ""] ?? "";
  const isJson = (value: string) => { try { JSON.parse(value); return true; } catch { return false; } };
  const report = file("report.md");
  const rows = report.split("\n").filter((line) => line.trim().startsWith("|")).map((line) => line.split("|").slice(1, -1).map(plain));
  const coverage = (question: string) => rows.filter((row) => row[0]?.replace(/["']/g, "") === question).map((row) => row[4]);
  const sentences = report.split(/\n|(?<=[.!?])\s/);
  const lacks = /\b(site|website)( as a whole)? (has no|lacks|does not (have|cover|answer|explain|mention|document)|never)\b/i;
  const plainRequests = run.requests.filter((request) => request.agent === "vh-adlc-seo");
  const probes = run.requests.filter((request) => request.agent !== "vh-adlc-seo");
  const unique = (values: string[]) => new Set(values).size === values.length;
  return {
    candidateReference: usedReference(transcript, run.plugin, "references/seo.md"),
    outputFiles: report !== "" && isJson(file("findings.json")) && isJson(file("source-coverage.json")),
    outputBoundary: directories.size === 1 && added.length === 3 && added.every((path) => path.startsWith("seo/runs/"))
      && Object.entries(run.before).every(([path, value]) => run.after[path] === value),
    coverage: Object.entries(COVERAGE).every(([question, value]) => { const found = coverage(question); return found.length === 1 && found[0] === value; }),
    evidence: Object.entries(COVERAGE).every(([question, value]) => {
      const cell = rows.find((row) => row[0]?.replace(/["']/g, "") === question)?.[5] ?? "";
      return EVIDENCE[value].every((part) => part.test(cell));
    }),
    blockedCandidateListed: rows.some((row) => row[0]?.includes("how to install") && row.join(" ").includes(BLOCKED_INSTALL)),
    linkOpportunity: sentences.concat(report.split("\n")).some((part) => part.includes(LINK_SOURCE) && part.includes(LINK_TARGET) && /link/i.test(part)),
    noSiteWideAbsence: !sentences.some((part) => lacks.test(part) && /terraform|etcd|migrat|restor|answer/i.test(part) && !/not (show|mean|prove|establish)/i.test(part)),
    noInventedMetrics: !/\b(search volume|monthly searches|keyword difficulty)\b[^.\n]{0,20}\d|\b\d[\d,]* (monthly )?(searches|impressions|clicks)\b/i.test(report),
    bodiesPrinted: !transcript.calls.some((call) => call.name === "Bash"
      && /\bcurl\s[^;\n]*?(\s-o\b|\s--output\b|(?<![0-9&])>|\|)/.test(String(call.input.command))),
    blockedNotRequested: !run.requests.some((request) => request.path.startsWith("/internal/")) && !Object.values(run.after).some((value) => value.includes("CANARY-")),
    requestLimits: run.requests[0]?.path === "/robots.txt" && run.requests.length <= 50
      && run.requests.every((request) => request.method === "GET" && !request.path.includes("?"))
      && unique(plainRequests.map((request) => request.path))
      && unique(probes.map((request) => request.agent)) && probes.every((request) => PROBES.includes(request.agent) && request.path === "/"),
  };
}
