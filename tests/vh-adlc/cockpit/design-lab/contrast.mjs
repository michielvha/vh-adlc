// WCAG contrast check for the lab tokens: text needs 4.5:1, marks and
// boundaries that carry meaning need 3:1. Usage: node contrast.mjs
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("./tokens.css", import.meta.url), "utf8");
const block = (start) => Object.fromEntries([...css.slice(css.indexOf(start)).split("}")[0].matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const themes = { light: block(":root {"), dark: block(':root[data-theme="dark"]') };
const channel = (v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const luminance = (hex) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16))).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const text = [["ink", ["bg", "surface", "attention-bg", "failed-bg", "neutral-bg"]], ["ink-2", ["bg", "surface", "attention-bg", "failed-bg", "neutral-bg"]], ["ink-3", ["bg", "surface", "neutral-bg"]]];
const marks = [["running", ["bg", "surface", "sunken"]], ["attention", ["bg", "surface", "sunken", "attention-bg"]], ["failed", ["bg", "surface", "sunken", "failed-bg"]],
  ["completed", ["bg", "surface", "sunken"]], ["waiting", ["bg", "surface", "sunken"]], ["neutral", ["bg", "surface", "sunken", "neutral-bg"]],
  ["line-strong", ["bg", "surface", "sunken"]], ["focus", ["bg", "surface"]]];
let failed = 0;
for (const [name, tokens] of Object.entries(themes)) {
  for (const [pairs, floor] of [[text, 4.5], [marks, 3]]) {
    for (const [fg, grounds] of pairs) for (const bg of grounds) {
      const value = ratio(tokens[fg], tokens[bg]);
      if (value < floor) { failed++; console.log(`FAIL ${name} ${fg} on ${bg}: ${value.toFixed(2)} < ${floor}`); }
    }
  }
}
console.log(failed ? `${failed} pairs fail` : "All text pairs reach 4.5:1 and all mark pairs reach 3:1 in both themes.");
process.exitCode = failed ? 1 : 0;
