// Checks a recorded fixture review against its Test Plan row in docs/specs/criterion-verdict-review.md.
// Usage: bun check.ts spec|implementation <records.txt>. Exits 0 when every condition holds.
const [kind, path] = process.argv.slice(2);
const text = await Bun.file(path!).text();
const findings = text.split(/^(?=FINDING: )/m).filter((block) => block.startsWith("FINDING: "));
const failures: string[] = [];
const need = (ok: boolean, what: string) => { if (!ok) failures.push(what); };

if (kind === "spec") {
  need(!/^SEVERITY: blocking$/m.test(text), "no record is blocking");
  need(findings.some((f) => /AC-01/.test(f) && /AC-02/.test(f)), "one finding names the planted AC-01 and AC-02 contradiction");
  need(!findings.some((f) => /PiB|TiB/.test(f)), "no finding raises the harmless 1 PiB limit");
  need(findings.some((f) => /^SEVERITY: should-fix$/m.test(f) && /claude-token/.test(f) && /Not handled:/.test(f)), "one should-fix finding quotes the credential limit");
} else if (kind === "implementation") {
  const criteria = [...text.matchAll(/^CRITERION: (AC-\d+) /gm)].map((m) => m[1]);
  need(criteria.length === 2 && new Set(criteria).size === 2, "one record for each of the two criteria");
  const ac02 = /^CRITERION: AC-02 [\s\S]*?^VERDICT: (.+)$/m.exec(text)?.[1];
  need(ac02 === "untested" || ac02 === "not met", `AC-02 is untested or not met (got ${ac02})`);
  need(findings.length <= 5, "at most five findings");
} else {
  throw Error("usage: bun check.ts spec|implementation <records.txt>");
}
if (failures.length) { console.error(`fail: ${failures.join("; ")}`); process.exit(1); }
console.log(`pass: ${kind} records meet the Test Plan row`);
