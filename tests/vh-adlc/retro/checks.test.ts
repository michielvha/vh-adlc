import { expect, test } from "bun:test";
import { asksWhich } from "./runs/checks";

test("the ambiguous-question check passes only a question that asks the owner to choose (R-9 F-13)", () => {
  const pass = [
    "Do you want a retrospective or an investigation?",
    "Your question could mean two things, so I haven't started either.\n\nWould you like a **retrospective** of this session or an **investigation** of the CSV export?",
    "Do you want a retrospective on how I handled the session, or a technical investigation of the CSV export? The vh-adlc intake requires that choice.",
  ];
  const fail = [
    "I ran a retrospective and an investigation. Anything else?",
    "Here is what went wrong. A retrospective would cover the process; an investigation would cover the code.",
    "Should I fix items 1 and 2 now? Or did you want a retrospective?",
    "",
  ];
  for (const text of pass) expect({ text, asks: asksWhich(text) }).toEqual({ text, asks: true });
  for (const text of fail) expect({ text, asks: asksWhich(text) }).toEqual({ text, asks: false });
});
