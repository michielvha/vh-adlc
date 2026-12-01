export const instructionRules = {
  authoring: /apply this step in author mode.*entry and writer checks/i,
  sharedTerm: /shared user-facing term.*competing meanings/i,
  sources: /read (?:the )?relevant code, examples.*domain documentation/i,
  domain: /(?:identify|choose|select|determine) the (?:intended|relevant|applicable|correct) domain/i,
  supersession: /later owner instruction.*explicitly supersedes/i,
  openQuestion: /material choice.*Open Questions/i,
  settledAnswer: /record the answer in Design.*remove the resolved question/i,
  agreeingDefinition: /link.*agreeing definition/i,
  localGlossary: /if no applicable definition agrees.*feature glossary/i,
  coverage: /disagreeing tracked source.*declines/i,
  implementation: /target path and wording.*ordinary feature verification/i,
  draftOnly: /during authoring.*only the feature draft/i,
  resume: /keep.*settled decision.*on resume/i,
};

export type InstructionRule = keyof typeof instructionRules;

export function terminologyInstructions(skill: string): string {
  return skill.match(/^### Shared domain terminology\n([\s\S]*?)(?=^#{1,3} |$(?![\s\S]))/m)?.[0].trim() ?? "";
}

export function missingRules(instructions: string): InstructionRule[] {
  const prose = instructions.replace(/[ \t]*\n(?!\n)/g, " ");
  return (Object.keys(instructionRules) as InstructionRule[]).filter((rule) => !instructionRules[rule].test(prose));
}

export function removeRule(skill: string, rule: InstructionRule): string {
  const section = terminologyInstructions(skill);
  const mutant = section.replace(instructionRules[rule], "");
  if (!section || section === mutant || !missingRules(mutant).includes(rule)) {
    throw new Error(`unable to remove the ${rule} instruction in the fixture candidate`);
  }
  return skill.replace(section, mutant);
}
