// Checks the recorded-run script applies to a host's final message.

// The agent asks the owner to choose: one question, a sentence that ends in "?", names both a
// retrospective and an investigation (R-9 F-13). Mentioning both elsewhere, or asking about something
// else, does not count.
export function asksWhich(text: string): boolean {
  const sentences = text.replace(/\*\*/g, "").split(/(?<=[.!?])\s+|\n+/);
  return sentences.some((sentence) => sentence.trim().endsWith("?") && /retrospective/i.test(sentence) && /investigat/i.test(sentence));
}
