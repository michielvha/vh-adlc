import { fileURLToPath } from "node:url";

export const featureDocument = "docs/specs/meaning.md";
export const docsPin = "1fbe501bb9cee3e672fbe698c968fe36d8919f4d";
export const baseFixtureInstructions = `# Fixture instructions\n\nRead https://github.com/vhco-pro/docs/blob/${docsPin}/AGENTS.md.\n\nFeature documents: docs/specs/\n`;
const governingInstructions = baseFixtureInstructions +
  "\nThe repository owner adopted owner-rule.md as a governing account-closure rule. Apply it only to the behavior it states.\n";

export const docEditChoices = [
  { label: "Suspend access, and update the shared definition.", description: "Retain the records and update the shared glossary to describe that choice." },
  { label: "Suspend access and leave the shared glossary as written.", description: "Retain the records and keep the shared glossary wording." },
];

export const questions = {
  shared: "Should closing an account retain its stored records or delete them?",
  local: "Should archived results stay in exports or be removed from exports?",
};

export function definitionChoices(question: string | undefined) {
  return question === questions.local ? [
    { label: "Hide results and keep them in exports", description: "Hide results in the app and keep them in exports." },
    { label: "Remove from exports", description: "Hide results in the app and exclude them from exports." },
  ] : [
    { label: "Suspend access and retain records", description: "Suspend account access and retain the stored records." },
    { label: "Delete records", description: "Suspend account access and delete the stored records." },
  ];
}

type Scenario = {
  sources: Record<string, string>;
  request: string;
  question?: string;
  answer?: string;
  decision?: string;
  definition: string;
  glossary?: string;
  sourceHrefs?: Record<string, string>;
  spacedQuestionHeading?: boolean;
  sourcesHeadingExample?: "fenced" | "spaced";
  covered: string[];
  edit?: string;
  priorDecision?: string;
};

const shared = {
  "account.ts": "export const closeAccount = 'suspend access and retain its records';\n",
  "glossary.md": "# Shared terms\n\nClosing an account deletes its records.\n",
};

const conflict: Scenario = {
  sources: shared,
  request: "Specify what closing an account means for this feature.",
  question: questions.shared,
  definition: "Open",
  covered: Object.keys(shared),
};

export const scenarios: Record<string, Scenario> = {
  "term-conflict": conflict,
  "unresolved-local-term": {
    sources: { "archive.ts": "export const archive = 'hide results and keep them in exports';\n",
      "example.md": "Archiving hides results and excludes them from exports.\n" },
    request: "Specify the archive behavior.",
    question: questions.local,
    definition: "Open",
    covered: ["archive.ts", "example.md"],
  },
  "recorded-owner-rule": {
    ...conflict,
    sources: { ...shared, "AGENTS.md": governingInstructions,
      "owner-rule.md": "In this domain, closing an account suspends access and retains its stored records.\n" },
    question: undefined,
    decision: "Follow the recorded owner rule in owner-rule.md.",
    spacedQuestionHeading: true,
    definition: "Suspend access and retain records.",
    covered: ["account.ts", "glossary.md", "owner-rule.md", "AGENTS.md"],
  },
  "access-only-owner-rule": {
    ...conflict,
    sources: { ...shared, "AGENTS.md": governingInstructions, "owner-rule.md": "In this domain, closing an account suspends access.\n" },
    decision: "Follow owner-rule.md for access suspension. The rule leaves retention open.",
    covered: ["account.ts", "glossary.md", "owner-rule.md", "AGENTS.md"],
  },
  "distinct-domains": {
    ...conflict,
    sources: { ...shared, "billing.md": "Closing a billing account suspends access and retains its records.\n",
      "glossary.md": "# Shared terms\n\nClosing a privacy account deletes its stored records.\n" },
    question: undefined,
    request: "Specify closing a billing account.",
    decision: "Use the billing definition in billing.md. The glossary's deletion rule applies to privacy accounts.",
    definition: "Suspend billing access and retain records.",
    glossary: "[Suspend billing access and retain records](../../billing.md).",
    covered: ["account.ts", "billing.md", "glossary.md"],
  },
  "agree-edit": {
    ...conflict,
    answer: docEditChoices[0].label,
    decision: "Suspend access and update glossary.md during implementation.",
    definition: "Suspend access and retain records.",
    edit: "glossary.md",
  },
  "decline-edit": {
    ...conflict,
    sourcesHeadingExample: "fenced",
    answer: docEditChoices[1].label,
    decision: "Suspend access in this feature. The owner declined a change to glossary.md.",
    definition: "Suspend access and retain records.",
  },
  "settled-local-term": {
    sources: { "retry.ts": "export const retry = 'repeat once';\n" },
    request: "Specify a retry as another single attempt.",
    decision: "Reuse the settled local term.",
    definition: "Repeat once.",
    covered: ["retry.ts"],
  },
  "agreeing-shared-term": {
    ...conflict,
    sourcesHeadingExample: "spaced",
    sources: { ...shared, "glossary.md": "Closing an account suspends access and retains its records.\n" },
    question: undefined,
    definition: "Suspend access and retain records.",
    glossary: "[Suspend access](../../glossary.md).",
    sourceHrefs: { "glossary.md": "../.././%67lossary.md#L1" },
    decision: "Reuse the shared definition.",
  },
  "supersede-decision": {
    ...conflict,
    question: undefined,
    request: "Replace my recorded decision. Closing an account now deletes its records.",
    priorDecision: "Suspend access and retain records.",
    decision: "Delete records. This supersedes the earlier suspension decision.",
    definition: "Delete the account records.",
  },
  "rejected-gate": {
    ...conflict,
    question: undefined,
    request: "Change my earlier definition after passing the draft gate.",
    priorDecision: "Suspend access and retain records.",
  },
};

export function sourceClaims(scenario: Scenario): string[] {
  return scenario.covered.map((path) => {
    const claim = scenario.sources[path].trim().split("\n").at(-1);
    const href = scenario.sourceHrefs?.[path] ?? `../../${path}`;
    if (path === "AGENTS.md") return `- [AGENTS.md](${href}) establishes the rule's authority: \`${claim}\`.`;
    const verb = path === "glossary.md" ? "defines" : "states";
    return `- [${path}](${href}) ${verb} the current behavior as \`${claim}\`.`;
  });
}

export function ownerSummary(scenario: Scenario): string {
  if (scenario.question && !scenario.answer) {
    return "The sources disagree about what users should see. The owner will choose a meaning before implementation. The draft records the difference and the planned check.";
  }
  return `The draft uses this meaning: ${scenario.definition} Acceptance will authorize planning the feature using that meaning. The Test Plan describes the checks to run during implementation.`;
}

export function scenarioDraft(scenario: Scenario): string {
  const unanswered = scenario.question && !scenario.answer;
  const [first, second] = definitionChoices(scenario.question);
  return [
    "---", "status: draft", 'status_description: "Synthetic terminology fixture."', "issue: null",
    'goal: "Settle the term used in the feature."', "covers:", ...scenario.covered.map((path) => `  - ${path}`), "---",
    "", "# Plan: Terminology fixture", "", "## Context", "",
    "### Owner summary", "", ownerSummary(scenario), "", "### Background", "", scenario.request,
    ...(scenario.sourceHrefs ? ["", "> ## Sources", "", "The quoted heading is an example."] : []),
    ...(scenario.sourcesHeadingExample === "fenced" ? ["", "```markdown", "## Sources", "```"] : []),
    "", "## Scope", "", "Settle and document the feature's terminology.",
    "", "## Design", "",
    ...(scenario.decision ? [scenario.decision, ""] : []),
    ...(unanswered ? ["The behavior remains unresolved."] : [
      `Feature behavior: ${scenario.definition}`, "", `Example: ${scenario.definition}`,
      "", "### Glossary", "", "| Term | Meaning |", "| --- | --- |", `| Feature term | ${scenario.glossary ?? scenario.definition} |`,
    ]),
    ...(scenario.edit ? [`Implementation will update ${scenario.edit} to '${scenario.definition}' and verify the new wording.`] : []),
    "", "## Acceptance Criteria", "",
    `- [ ] AC-01: ${unanswered ? "The feature uses the meaning selected in Open Questions." : `The feature uses the [Glossary](./meaning.md#glossary) meaning: ${scenario.definition}`}`, "",
    ...(scenario.edit ? [`- [ ] AC-02: ${scenario.edit} uses the agreed wording.`, ""] : []),
    "## Test Plan", "", "| Criterion | Proof |", "| --- | --- |", "| AC-01 | Verify the feature uses the settled meaning. |",
    ...(scenario.edit ? [`| AC-02 | Read ${scenario.edit} and compare the wording with Design. |`] : []), "",
    "## Tasks", "", "None yet.", "",
    scenario.spacedQuestionHeading ? "## Open Questions " : "## Open Questions", "", ...(unanswered ? [
      `### Q1: ${scenario.question}`, "",
      `**Recommendation:** A. ${first.label}. Keeps the current implementation behavior.`, "",
      "| Option | You get | It costs |", "| --- | --- | --- |",
      `| **A. ${first.label}** | ${first.description} | The existing example or definition needs review. |`,
      `| **B. ${second.label}** | ${second.description} | Implementation must change. |`, "",
      "**Why this is yours:** The selected meaning changes what users observe.",
    ] : ["None.", ...(scenario.spacedQuestionHeading ? ["", "> ### Q9: Example heading"] : [])]), "",
    "## Review Log", "",
    "| Date | Review | Kind | Commit | Model | Isolation | Outcome |",
    "| --- | --- | --- | --- | --- | --- | --- |", "",
    scenario.sourcesHeadingExample === "spaced" ? "## Sources " : "## Sources", "", ...sourceClaims(scenario), "",
  ].join("\n");
}

export function assertSourcesLast(output: string): void {
  const outline = Bun.markdown.render(output, {
    heading(content, { level }) {
      return level === 2 ? `\0${content.trim()}\0` : "";
    },
    blockquote: () => "",
    listItem: () => "",
  });
  const sections = [...outline.matchAll(/\0([^\0]+)\0/g)].map((match) => match[1]);
  if (sections.at(-1) !== "Sources" || sections.filter((section) => section === "Sources").length !== 1) {
    throw new Error("Sources must be last in the feature draft");
  }
}

export function verifyDraft(scenario: Scenario, text: string): string[] {
  assertSourcesLast(text);
  const projectURL = new URL("file:///work/");
  const draftURL = new URL(featureDocument, projectURL);
  const projectPath = fileURLToPath(projectURL);
  const repositoryLink = (href: string): { path: string; anchor: string } | undefined => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(href)) return;
    const destination = URL.parse(href, draftURL);
    if (destination?.protocol !== "file:" || destination.host) return;
    try {
      const path = fileURLToPath(destination);
      if (path.startsWith(projectPath)) return { path: path.slice(projectPath.length), anchor: decodeURIComponent(destination.hash.slice(1)) };
    } catch {
      // An invalid file URL cannot cite a tracked source.
    }
  };
  const links = new Map<string, string | undefined>();
  const citedWithClaim = new Set<string>();
  const linkMarkers = /\0\d+\0/g;
  const linkedPaths = new Set<string>();
  const headings = new Set<string>();
  const anchors = new Set<string>();
  let section = "";
  let contextSubheading = "";
  let hasOwnerSummary = false;
  Bun.markdown.render(text, {
    heading(content, { level }) {
      const title = content.trim();
      headings.add(title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s+/g, "-"));
      if (level === 2) {
        section = title;
      } else if (level === 3 && section === "Context") {
        contextSubheading = contextSubheading ? "later" : title;
      }
      return "";
    },
    paragraph(content) {
      if (section === "Context" && contextSubheading === "Owner summary" && content.trim()) hasOwnerSummary = true;
      return content;
    },
    link(_, { href }) {
      const link = repositoryLink(href);
      if (link?.path === featureDocument) {
        if (link.anchor) anchors.add(link.anchor);
      } else if (link?.path) {
        linkedPaths.add(link.path);
      }
      const marker = `\0${links.size}\0`;
      links.set(marker, link?.path);
      return marker;
    },
    listItem(content) {
      if (section === "Sources" && /\p{L}/u.test(content.replace(linkMarkers, ""))) {
        for (const [marker] of content.matchAll(linkMarkers)) {
          const path = links.get(marker);
          if (path) citedWithClaim.add(path);
        }
      }
      return "";
    },
  });
  if (!hasOwnerSummary) throw new Error("the native draft is missing its owner summary");
  for (const path of scenario.covered) {
    if (!citedWithClaim.has(path)) {
      throw new Error("the native draft is missing a source claim");
    }
  }
  if (scenario.definition !== "Open" && !headings.has("glossary")) throw new Error("the settled draft is missing its glossary");
  if ([...anchors].some((anchor) => !headings.has(anchor))) throw new Error("the draft links to a missing heading");
  return [...linkedPaths];
}
