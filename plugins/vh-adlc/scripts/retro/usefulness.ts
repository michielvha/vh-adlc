// The bounded usefulness result (#220): counts of every proposal, the newest open ones and the latest
// decisions, small enough that hosts returned it whole when measured. It only reads.
import { type Folder, type Key, MAX_OUTPUT, readFolder, type State } from "./adoption";

const PROPOSALS = 20, UNREADABLE = 5, DECISIONS = 10, SKIPPED = 5, NAMES = 3;

type Decision = { key: string; state: State; at: string; report: string; latest_unreadable: boolean; retros_since?: number; recurred?: number; recurred_in?: string[] };
export type Usefulness = {
  status: "ok";
  totals: { keys: number; proposed: number; applied: number; declined: number; latest_unreadable: number; valid_reports: number; skipped_reports: number; skipped_events: number };
  counts: { category: string; home_class: string; proposed: number; applied: number; declined: number }[];
  eligible: number;
  proposals: { number: number; key: string; source: string }[];
  proposals_left_out: number;
  unreadable: { key: string; last: State | null }[];
  unreadable_left_out: number;
  decisions: Decision[];
  decisions_left_out: number;
  skipped: string[];
  skipped_left_out: number;
};

const descending = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
const ascending = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function counts(keys: readonly Key[]): Usefulness["counts"] {
  const cells = new Map<string, Usefulness["counts"][number]>();
  for (const { key, state } of keys) {
    const [category, home_class] = key.split(":");
    const id = `${category}:${home_class}`;
    const cell = cells.get(id) ?? { category, home_class, proposed: 0, applied: 0, declined: 0 };
    cell[state]++;
    cells.set(id, cell);
  }
  return [...cells.entries()].sort(([a], [b]) => ascending(a, b)).map(([, cell]) => cell);
}

function decision(folder: Folder, key: Key): Decision | undefined {
  const event = key.latest?.event;
  if (!event) return undefined;
  const base = { key: key.key, state: event.state, at: event.at, report: event.report, latest_unreadable: key.latestUnreadable };
  if (event.state !== "applied") return base;
  const since = folder.valid.filter((name) => name > event.report);
  const recurred = key.listings.filter(({ report, status }) => since.includes(report) && (status === "recurring" || status === "fix-not-held")).map(({ report }) => report).sort(descending);
  return { ...base, retros_since: since.length, recurred: recurred.length, recurred_in: recurred.slice(0, NAMES) };
}

// The result for a folder already read; a later part stops at its first entry that would pass the limit.
export function bound(folder: Folder, exclude: readonly string[], limit: number): Usefulness {
  const keys = [...folder.keys.values()];
  const eligible = keys.flatMap((key) => {
    const source = key.listings.map(({ report }) => report).filter((name) => !exclude.includes(name)).sort(descending)[0];
    return key.state === "proposed" && !key.latestUnreadable && source !== undefined ? [{ key: key.key, source }] : [];
  }).sort((a, b) => descending(a.source, b.source) || ascending(a.key, b.key));
  const unreadable = keys.filter((key) => key.latestUnreadable).map((key) => ({ key: key.key, last: key.latest ? key.state : null }));
  const decisions = keys.flatMap((key) => decision(folder, key) ?? []).sort((a, b) => descending(a.at, b.at) || ascending(a.key, b.key));
  const skipped = [...folder.skippedReports, ...folder.skippedEvents].sort(ascending);
  const of = (state: State) => keys.filter((key) => key.state === state).length;
  const result: Usefulness = {
    status: "ok",
    totals: { keys: keys.length, proposed: of("proposed"), applied: of("applied"), declined: of("declined"), latest_unreadable: unreadable.length, valid_reports: folder.valid.length, skipped_reports: folder.skippedReports.length, skipped_events: folder.skippedEvents.length },
    counts: counts(keys),
    eligible: eligible.length,
    proposals: eligible.slice(0, PROPOSALS).map((item, index) => ({ number: index + 1, ...item })),
    proposals_left_out: Math.max(0, eligible.length - PROPOSALS),
    unreadable: [], unreadable_left_out: unreadable.length,
    decisions: [], decisions_left_out: decisions.length,
    skipped: [], skipped_left_out: skipped.length,
  };
  const fits = () => Buffer.byteLength(JSON.stringify(result)) + 1 <= limit;
  const fill = <T>(entries: readonly T[], most: number, set: (kept: T[], left: number) => void) => {
    const kept: T[] = [];
    for (const entry of entries.slice(0, most)) {
      set([...kept, entry], entries.length - kept.length - 1);
      if (!fits()) { set(kept, entries.length - kept.length); return; }
      kept.push(entry);
    }
  };
  fill(unreadable, UNREADABLE, (kept, left) => { result.unreadable = kept; result.unreadable_left_out = left; });
  fill(decisions, DECISIONS, (kept, left) => { result.decisions = kept; result.decisions_left_out = left; });
  fill(skipped, SKIPPED, (kept, left) => { result.skipped = kept; result.skipped_left_out = left; });
  return result;
}

export function usefulness(folder: string, exclude: readonly string[] = [], limit = MAX_OUTPUT): Usefulness {
  return bound(readFolder(folder), exclude, limit);
}
