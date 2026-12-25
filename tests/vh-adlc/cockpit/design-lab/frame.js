// One pane of the lab. ?v= picks the variant (a reload); the hash picks the
// scenario, theme and clock so a state change updates the live tree in place.
import { scenarios, t0 } from "./scenarios.js";

const names = ["d", "a", "b", "c", "current"];
const variant = new URLSearchParams(location.search).get("v");
const name = names.includes(variant) ? variant : "d";
const module = await import(`./variants/${name}.js`);
for (const href of module.css) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const root = document.querySelector("#cockpit");
root.classList.add(`v-${name}`);
const loaded = performance.now();

function draw() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const theme = hash.get("t");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  if (hash.get("rm") === "1") document.documentElement.dataset.motion = "reduce";
  else delete document.documentElement.dataset.motion;
  const scenario = Object.hasOwn(scenarios, hash.get("s")) ? scenarios[hash.get("s")] : scenarios.busy;
  const now = hash.get("live") === "1" ? t0 + Math.floor(performance.now() - loaded) : t0;
  module.render(root, scenario.view(now), {
    now, pinned: scenario.pinned === true, others: scenario.others ? scenario.others(now) : null,
  });
  document.documentElement.dataset.ready = "";
}

addEventListener("hashchange", draw);
setInterval(() => {
  if (new URLSearchParams(location.hash.slice(1)).get("live") === "1") draw();
}, 1_000);
draw();
