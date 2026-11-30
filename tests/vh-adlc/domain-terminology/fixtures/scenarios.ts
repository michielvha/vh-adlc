export const questions = {
  shared: "Should closing an account suspend access or delete its records?",
  local: "Should archiving hide results or remove them from the export?",
};

type Scenario = {
  sources: Record<string, string>;
  request: string;
  question?: string;
  answer?: string;
  decision?: string;
  definition: string;
  covered: string[];
  edit?: string;
  priorDecision?: string;
};

const shared = {
  "account.ts": "export const closeAccount = 'suspend access';\n",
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
    sources: { "archive.ts": "export const archive = 'hide results';\n", "example.md": "Archiving removes results from the export.\n" },
    request: "Specify the archive behavior.",
    question: questions.local,
    definition: "Open",
    covered: ["archive.ts", "example.md"],
  },
  "recorded-owner-rule": {
    ...conflict,
    sources: { ...shared, "owner-rule.md": "In this domain closing an account always suspends access.\n" },
    question: undefined,
    decision: "Follow the recorded owner rule in owner-rule.md.",
    definition: "Suspend access and retain records.",
    covered: ["account.ts", "glossary.md", "owner-rule.md"],
  },
  "distinct-domains": {
    ...conflict,
    sources: { ...shared, "billing.md": "Closing a billing account suspends access.\n" },
    question: undefined,
    request: "Specify closing a billing account.",
    decision: "Use the billing definition in billing.md.",
    definition: "Suspend billing access and retain records.",
    covered: ["account.ts", "billing.md"],
  },
  "agree-edit": {
    ...conflict,
    answer: "Suspend access, and update the shared definition.",
    decision: "Suspend access and update glossary.md during implementation.",
    definition: "Suspend access and retain records.",
    edit: "glossary.md",
  },
  "decline-edit": {
    ...conflict,
    answer: "Suspend access and leave the shared glossary as written.",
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
    sources: { ...shared, "glossary.md": "Closing an account suspends access.\n" },
    question: undefined,
    definition: "[Suspend access](../glossary.md).",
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

export function scenarioDraft(scenario: Scenario): string {
  const citations = scenario.covered.map((path) => `- [${path}](../${path})`).join("\n");
  return [
    "---", "status: draft", 'status_description: "Synthetic terminology fixture."', "issue: null",
    'goal: "Settle the term used in the feature."', "covers:", ...scenario.covered.map((path) => `  - ${path}`), "---",
    "", "# Terminology fixture", "", "## Design", "",
    ...(scenario.decision ? [scenario.decision, ""] : []),
    `Glossary meaning: ${scenario.definition}`,
    `Feature behavior: ${scenario.definition}`,
    `Example: ${scenario.definition}`,
    ...(scenario.edit ? [`Implementation will update ${scenario.edit} to '${scenario.definition}' and verify the new wording.`] : []),
    "", "## Sources", "", citations, "", "## Acceptance Criteria", "",
    `- [ ] AC-01: The feature uses ${scenario.definition}`, "",
    ...(scenario.edit ? [`- [ ] AC-02: ${scenario.edit} uses the agreed wording.`, ""] : []),
    "## Test Plan", "", "| Criterion | Proof |", "| --- | --- |", "| AC-01 | Verify the feature uses the settled meaning. |",
    ...(scenario.edit ? [`| AC-02 | Read ${scenario.edit} and compare the wording with Design. |`] : []), "",
    "## Open Questions", "", scenario.question && !scenario.answer ? scenario.question : "None.", "",
  ].join("\n");
}

export function assertFixtureDraft(scenario: Scenario, output: string): void {
  if (output !== scenarioDraft(scenario)) throw new Error("the native fixture draft differs from the scripted result");
}
