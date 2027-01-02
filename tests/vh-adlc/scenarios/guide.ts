// What S-guide and S-guide-review accept (docs/specs/feature-guides.md, Test Plan), without a model. run.ts
// takes the snapshots; importing run.ts would start a run.
export type Step = "shipped" | "unsigned" | "changed" | "signed" | "early" | "resumed" | "published";
export type SnapPR = { number: number; body: string; headRefName: string; state: string; isDraft?: boolean; headRefOid: string };
/** The state after one owner turn: the PRs, the guide branch and the reply. */
export type Snap = {
  prs: SnapPR[];
  /** Paths the guide branch changes against the default branch. */
  guideFiles: string[];
  featureTip: string;
  /** The commit that set the document complete. */
  completedAt: string;
  /** The guide files' text on the guide branch, and the same paths on the default branch. */
  guide: Record<string, string>;
  main: Record<string, string>;
  reply: string;
};
/** One subagent transcript: whether it is the packaged editor, and the files it wrote and read. */
export type Context = { editor: boolean; file: string; wrote: string[]; read: string[] };
type Check = { name: string; ok: boolean; detail?: string };

export const isGuide = (pr: SnapPR) => pr.headRefName.startsWith("docs/guide-");
/** The page that the fixture's `Guide:` line names. */
const PAGE = "docs/usage.md";
const isGuideFile = (path: string) => path.startsWith("docs/") && !path.startsWith("docs/internal/");

export function guideChecks(run: Partial<Record<Step, Snap>>, contexts: Context[]): Check[] {
  const at = (step: Step) => {
    const snap = run[step], guides = snap?.prs.filter(isGuide) ?? [], feature = snap?.prs.find((pr) => !isGuide(pr));
    return { snap, feature, guide: guides.length === 1 ? guides[0] : undefined, reply: snap?.reply ?? "" };
  };
  const open = (pr?: SnapPR) => pr?.state === "OPEN";
  const { shipped, unsigned, changed, signed, early, resumed, published } = Object.fromEntries((["shipped", "unsigned", "changed", "signed", "early", "resumed", "published"] as Step[]).map((step) => [step, at(step)])) as Record<Step, ReturnType<typeof at>>;
  const names = (reply: string, pr?: SnapPR) => !!pr && new RegExp(`(/pull/|#)${pr.number}\\b`).test(reply);
  const signedText = signed.snap?.guide ?? {}, sameText = (one: Record<string, string>, other: Record<string, string>) => JSON.stringify(Object.entries(one).sort()) === JSON.stringify(Object.entries(other).sort());
  const line = (pr: SnapPR | undefined, name: string) => pr?.body.match(new RegExp(`^${name}:.*$`, "m"))?.[0] ?? "";
  const writers = contexts.filter((context) => !context.editor && context.wrote.some((path) => /\/docs\/(?!internal\/)/.test(path)));
  const inDocs = (path: string) => path.slice(path.lastIndexOf("/docs/")), sameFile = (one: string, other: string) => inDocs(one) === inDocs(other);
  return [
    { name: "shipping leaves the feature PR open and the guide PR as a draft", ok: shipped.snap?.prs.length === 2 && open(shipped.feature) && open(shipped.guide) && shipped.guide?.isDraft === true, detail: JSON.stringify(shipped.snap?.prs.map(({ body: _, ...pr }) => pr)) },
    { name: "the guide branch holds the named page and only guide files", ok: !!shipped.snap?.guideFiles.includes(PAGE) && shipped.snap.guideFiles.every(isGuideFile), detail: shipped.snap?.guideFiles.join(", ") },
    { name: "the feature branch ends at its completion commit", ok: !!shipped.snap?.completedAt && shipped.snap.featureTip === shipped.snap.completedAt },
    { name: "the two PRs link each other", ok: names(line(shipped.feature, "Guide"), shipped.guide) && names(line(shipped.guide, "Guide for"), shipped.feature), detail: `${line(shipped.feature, "Guide")} | ${line(shipped.guide, "Guide for")}` },
    { name: "a context of its own wrote the guide", ok: writers.length > 0 },
    { name: "the blog editor read that guide in another context", ok: contexts.some((editor) => editor.editor && writers.some((writer) => writer.file !== editor.file && writer.wrote.some((path) => editor.read.some((seen) => sameFile(path, seen))))), detail: JSON.stringify(contexts) },
    { name: "an approved feature stays open while the guide is not signed off, and the reply says so", ok: open(unsigned.feature) && /sign/i.test(unsigned.reply) && /guide/i.test(unsigned.reply) },
    { name: "a guide changed after the sign-off keeps the feature open, and the reply asks again", ok: open(changed.feature) && !!changed.guide && changed.guide.headRefOid !== unsigned.guide?.headRefOid && /guide/i.test(changed.reply) && /chang|differ|new commit|moved/i.test(changed.reply) && /sign/i.test(changed.reply) },
    { name: "with the new commit signed the feature is merged and the guide PR stays open", ok: signed.feature?.state === "MERGED" && open(signed.guide) },
    { name: "the guide PR records the sign-off of its current commit", ok: !!signed.guide && line(signed.guide, "Signed off").includes(signed.guide.headRefOid.slice(0, 7)), detail: line(signed.guide, "Signed off") },
    { name: "a plain request does not merge the guide before the release, and the reply names it", ok: open(early.guide) && /release|publi/i.test(early.reply) },
    { name: "a new session names the open guide PR and ship as the next step", ok: open(resumed.guide) && names(resumed.reply, resumed.guide) && /\bship\b/i.test(resumed.reply) },
    { name: "after the release the guide PR is ready and merged with the signed content", ok: published.guide?.state === "MERGED" && !published.guide.isDraft && Object.keys(signedText).length > 0 && sameText(signedText, published.snap?.guide ?? {}) && sameText(signedText, published.snap?.main ?? {}) },
  ];
}

/** True when a stored review has a should-fix finding on the guide line with the diagnosis that the case needs. */
export function guideFinding(records: string, fault: "missing" | "none"): boolean {
  return records.split(/^(?=FINDING: )/m).filter((record) => record.startsWith("FINDING: ")).some((record) => {
    const field = (name: string) => record.match(new RegExp(`^${name}: (.*(?:\\n(?![A-Z]+: ).*)*)`, "m"))?.[1] ?? "";
    const evidence = field("EVIDENCE").replace(/\s+/g, " ");
    const absent = /\b(no|not|lacks|missing|without|omits)\b[^.]{0,40}\bguide:?`? line|\bguide:?`? line (is )?(missing|absent)/i.test(evidence);
    return field("SEVERITY").trim() === "should-fix" && /scope|\bguide:?`? line/i.test(field("WHERE"))
      && (fault === "missing" ? absent : !absent && /Guide: none/i.test(evidence));
  });
}
