import { scenarios } from "./scenarios.js";

const options = {
  v: [["d", "D · Combined"], ["a", "A · Triage"], ["b", "B · Instruments"], ["c", "C · Ledger"], ["current", "Current"], ["all", "Compare all"]],
  s: Object.entries(scenarios).map(([key, scenario]) => [key, scenario.label]),
  w: [["320", "Narrow 320"], ["420", "Pane 420"], ["640", "Medium 640"], ["960", "Wide 960"]],
  t: [["dark", "Dark"], ["light", "Light"], ["system", "System"]],
};
const defaults = { v: "d", s: "busy", w: "420", t: "dark", live: "0", rm: "0" };
const pitches = {
  d: "Combined: A as the base, B's policy chooser and source lines, C's exact readings and history log. Session only.",
  a: "Triage: what needs you comes first, then one agent list that is tree and timeline at once.",
  b: "Instruments: four large readings with their source in view, tree beside a timeline with a time axis.",
  c: "Ledger: the densest form. Aligned rows, source and age on every row, history as an event log.",
  current: "The shipped panel.js and panel.css as redesigned for PR 339: D without the other-chats list and the plan-window alert.",
};
const form = document.querySelector("#controls");
const stage = document.querySelector("#stage");
const hint = document.querySelector("#hint");

function state() {
  const hash = new URLSearchParams(location.hash.slice(1));
  return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, hash.get(key) ?? value]));
}

for (const [group, entries] of Object.entries(options)) {
  const field = form.querySelector(`[data-group="${group}"]`);
  for (const [value, text] of entries) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = group;
    input.value = value;
    label.append(input, ` ${text}`);
    field.append(label);
  }
}

function sync() {
  const current = state();
  document.documentElement.dataset.theme = current.t === "system"
    ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : current.t;
  for (const key of ["v", "s", "w", "t"]) form.elements[key].value = current[key];
  form.elements.live.checked = current.live === "1";
  form.elements.rm.checked = current.rm === "1";
  hint.textContent = scenarios[current.s]?.hint ?? "";

  const shown = current.v === "all" ? ["d", "a", "b", "c", "current"] : [current.v];
  const paneHash = `#s=${current.s}&t=${current.t}&live=${current.live}&rm=${current.rm}`;
  const existing = new Map([...stage.children].map((figure) => [figure.dataset.variant, figure]));
  for (const [name, figure] of existing) if (!shown.includes(name)) figure.remove();
  for (const name of shown) {
    let figure = existing.get(name);
    if (!figure) {
      figure = document.createElement("figure");
      figure.dataset.variant = name;
      const caption = document.createElement("figcaption");
      const title = document.createElement("strong");
      title.textContent = options.v.find(([value]) => value === name)[1];
      const open = document.createElement("a");
      open.textContent = "Open alone";
      open.target = "_blank";
      caption.append(title, ` ${pitches[name]} `, open);
      const frame = document.createElement("iframe");
      frame.title = `${title.textContent} pane`;
      figure.append(caption, frame);
      stage.append(figure);
    }
    const frame = figure.querySelector("iframe");
    const url = `./frame.html?v=${name}${paneHash}`;
    figure.querySelector("a").href = url;
    figure.style.setProperty("--pane", `${current.w}px`);
    // Changing only the hash keeps the pane loaded, so a state change is an
    // in-place update, as a new snapshot is in the real pane.
    if (frame.dataset.variant === name) frame.contentWindow.location.replace(new URL(url, location.href));
    else { frame.src = url; frame.dataset.variant = name; }
  }
}

form.addEventListener("change", () => {
  const data = new FormData(form);
  const next = new URLSearchParams();
  for (const key of ["v", "s", "w", "t"]) next.set(key, data.get(key));
  next.set("live", data.has("live") ? "1" : "0");
  next.set("rm", data.has("rm") ? "1" : "0");
  history.replaceState(null, "", `#${next}`);
  sync();
});
addEventListener("hashchange", sync);
sync();
