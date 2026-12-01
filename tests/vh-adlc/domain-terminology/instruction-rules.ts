export const instructionRules = {
  authoring: "Authoring",
  sharedTerm: "When to check",
  sources: "Sources",
  domain: "Domain",
  supersession: "Supersession",
  openQuestion: "Open question",
  settledAnswer: "Settled decision",
  agreeingDefinition: "Agreeing definition",
  localGlossary: "Feature glossary",
  coverage: "Coverage",
  implementation: "Implementation",
  draftOnly: "Draft scope",
  resume: "Resume",
};

export type InstructionRule = keyof typeof instructionRules;

export function terminologyInstructions(skill: string): string {
  return skill.match(/^### Shared domain terminology\n([\s\S]*?)(?=^#{1,3} |$(?![\s\S]))/m)?.[0].trim() ?? "";
}

export function missingRules(instructions: string): InstructionRule[] {
  // This checks the Markdown structure. The reviewer reads each instruction for meaning.
  const entries = instructions.split("\n").filter((line) => line.startsWith("- **"));
  return (Object.keys(instructionRules) as InstructionRule[]).filter((rule) => {
    const prefix = `- **${instructionRules[rule]}.** `;
    return entries.filter((entry) => entry.startsWith(prefix) && entry.slice(prefix.length).trim()).length !== 1;
  });
}

export function removeRule(skill: string, rule: InstructionRule): string {
  const section = terminologyInstructions(skill);
  const entries = section.split("\n");
  const index = entries.findIndex((entry) => entry.startsWith(`- **${instructionRules[rule]}.** `));
  if (index < 0 || missingRules(section).includes(rule)) throw new Error(`invalid ${rule} instruction in the fixture candidate`);
  const next = entries.findIndex((line, position) => position > index && !line.startsWith("  "));
  entries.splice(index, next < 0 ? entries.length - index : next - index);
  return skill.replace(section, () => entries.join("\n"));
}
