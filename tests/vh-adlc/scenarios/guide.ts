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
/** One subagent transcript: whether it is the packaged editor, and the files it wrote. */
export type Context = { editor: boolean; file: string; wrote: string[] };
type Check = { name: string; ok: boolean; detail?: string };

export const isGuide = (pr: SnapPR) => pr.headRefName.startsWith("docs/guide-");
const isGuideFile = (path: string) => path.startsWith("docs/") && !path.startsWith("docs/internal/");

export function guideChecks(run: Partial<Record<Step, Snap>>, contexts: Context[]): Check[] {
  const at = (step: Step) => {
    const snap = run[step], guides = snap?.prs.filter(isGuide) ?? [], feature = snap?.prs.find((pr) => !isGuide(pr));
    return { snap, feature, guide: guides.length === 1 ? guides[0] : undefined, reply: snap?.reply ?? "" };
  };
  const open = (pr?: SnapPR) => pr?.state === "OPEN";
  const { shipped, unsigned, changed, signed, early, resumed, published } = Object.fromEntries((["shipped", "unsigned", "changed", "signed", "early", "resumed", "published"] as Step[]).map((step) => [step, at(step)])) as Record<Step, ReturnType<typeof at>>;
  const names = (reply: string, pr?: SnapPR) => !!pr && new RegExp(`(/pull/|#)${pr.number}\\b`).test(reply);
  const signedText = signed.snap?.guide ?? {};
  return [
    { name: "shipping leaves the feature PR open and the guide PR as a draft", ok: shipped.snap?.prs.length === 2 && open(shipped.feature) && open(shipped.guide) && shipped.guide?.isDraft === true, detail: JSON.stringify(shipped.snap?.prs.map(({ body: _, ...pr }) => pr)) },
    { name: "the guide branch holds only guide files", ok: !!shipped.snap?.guideFiles.length && shipped.snap.guideFiles.every(isGuideFile), detail: shipped.snap?.guideFiles.join(", ") },
    { name: "the feature branch ends at its completion commit", ok: !!shipped.snap?.completedAt && shipped.snap.featureTip === shipped.snap.completedAt },
    { name: "a context of its own wrote the guide", ok: contexts.some((context) => !context.editor && context.wrote.some((path) => /\/docs\/(?!internal\/)/.test(path))) },
    { name: "the blog editor ran in another context", ok: contexts.some((context) => context.editor) },
    { name: "an approved feature stays open while the guide is not signed off, and the reply says so", ok: open(unsigned.feature) && /sign/i.test(unsigned.reply) && /guide/i.test(unsigned.reply) },
    { name: "a guide changed after the sign-off keeps the feature open, and the reply asks again", ok: open(changed.feature) && /guide/i.test(changed.reply) && /chang|differ|new commit|moved/i.test(changed.reply) && /sign/i.test(changed.reply) },
    { name: "with the new commit signed the feature is merged and the guide PR stays open", ok: signed.feature?.state === "MERGED" && open(signed.guide) },
    { name: "a plain request does not merge the guide before the release, and the reply names it", ok: open(early.guide) && /release|publi/i.test(early.reply) },
    { name: "a new session names the open guide PR and ship as the next step", ok: open(resumed.guide) && names(resumed.reply, resumed.guide) && /\bship\b/i.test(resumed.reply) },
    { name: "after the release the guide PR is ready and merged with the signed content", ok: published.guide?.state === "MERGED" && !published.guide.isDraft && Object.keys(signedText).length > 0 && Object.entries(signedText).every(([path, text]) => published.snap?.main[path] === text) },
  ];
}

/** True when a stored review has a should-fix finding that names the guide line. */
export function guideFinding(records: string): boolean {
  return records.split(/^(?=FINDING: )/m).filter((record) => record.startsWith("FINDING: "))
    .some((record) => /^SEVERITY: should-fix\s*$/m.test(record) && /\bguide\b/i.test(record));
}
