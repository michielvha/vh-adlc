// Loopback-only server for the workstream dashboard design lab.
//
//   bun tests/vh-adlc/workstream/design-lab/serve.ts
//
// It serves the shipped dashboard unchanged at /current, three design variants
// at /a, /b and /c, and the combined design at /d. All of them read /api/snapshot, which returns the
// same DashboardView shape as the reader, built by the shipped ledger code.
// The security headers match reader.ts, so a variant that needs an inline
// style or script fails here the way it would in the product.
import { fileURLToPath } from "node:url";
import { scenarios, scenarioView, type Scenario } from "./scenarios";

const plugin = new URL("../../../../plugins/vh-adlc/scripts/workstream/", import.meta.url);
const here = new URL("./", import.meta.url);
const variants = { d: "Desk", a: "Brief", b: "Board", c: "Map" } as const;
const headers = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

async function bundle(entry: URL) {
  const build = await Bun.build({ entrypoints: [fileURLToPath(entry)], target: "browser" });
  if (!build.success || !build.outputs[0]) throw new Error("Could not build " + entry.pathname + "\n" + build.logs.join("\n"));
  return build.outputs[0].text();
}
const file = (url: URL) => Bun.file(url).text();
const reply = (body: string, type: string, status = 200) =>
  new Response(body, { status, headers: { ...headers, "Content-Type": type + "; charset=utf-8" } });

const shell = await file(new URL("shell.html", here));
const assets = new Map<string, { body: string; type: string }>([
  ["/dashboard.css", { body: await file(new URL("dashboard.css", plugin)), type: "text/css" }],
  ["/dashboard.js", { body: await bundle(new URL("dashboard.ts", plugin)), type: "text/javascript" }],
  ["/lab/tokens.css", { body: await file(new URL("tokens.css", here)), type: "text/css" }],
]);
// The Map and the Desk reuse parts of the other designs, so their style sheets are concatenated.
const styles = { a: ["a"], b: ["b"], c: ["graph", "a", "c"], d: ["graph", "a", "b", "d"] };
for (const key of Object.keys(variants) as (keyof typeof variants)[]) {
  const sheets = await Promise.all(styles[key].map((name) => file(new URL(name === "graph" ? "graph.css" : `variants/${name}.css`, here))));
  assets.set(`/lab/${key}.css`, { body: sheets.join("\n"), type: "text/css" });
  assets.set(`/lab/${key}.js`, { body: await bundle(new URL(`variants/${key}.ts`, here)), type: "text/javascript" });
}
const current = await file(new URL("index.html", plugin));

function isScenario(value: string | null): value is Scenario {
  return value !== null && Object.hasOwn(scenarios, value);
}

function index() {
  const pages = [...Object.keys(variants), "current"];
  const rows = Object.entries(scenarios).map(([key, label]) => `<tr><th scope="row">${label}</th>${
    pages.map((page) => `<td><a href="/${page}?scenario=${key}">${page === "current" ? "Shipped" : page.toUpperCase()}</a></td>`).join("")}</tr>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><title>Workstream dashboard design lab</title><link rel="stylesheet" href="/lab/tokens.css"></head>
<body class="lab-index"><main>
<h1>Workstream dashboard design lab</h1>
<p>Four designs for the owner's workstream page, each on the shipped ledger and reader data. Every link opens a real page that reads
<code>/api/snapshot</code>. Pages follow your system theme. The bar on top of each page switches design, scenario and theme.</p>
<ul class="pitch">
<li><a href="/d?scenario=busy"><strong>D. Desk</strong></a> The combined design and the one to look at first: the best parts of A, B and C on one page.</li>
<li><a href="/a?scenario=busy"><strong>A. Brief</strong></a> A reading page in the order you ask the questions: decide, blocked, running, finished.</li>
<li><a href="/b?scenario=busy"><strong>B. Board</strong></a> Four lanes by what the work needs, with a detail panel beside them.</li>
<li><a href="/c?scenario=busy"><strong>C. Map</strong></a> A dependency canvas: arrows run from what must happen first to what it unblocks.</li>
<li><a href="/current?scenario=busy"><strong>Shipped</strong></a> Today's dashboard, unchanged, on the same data.</li>
</ul>
<table><caption>Every scenario in every design</caption><thead><tr><th scope="col">Scenario</th>${
    pages.map((page) => `<th scope="col">${page === "current" ? "Shipped" : page.toUpperCase()}</th>`).join("")}</tr></thead>
<tbody>${rows}</tbody></table>
</main></body></html>`;
}

function page(key: keyof typeof variants) {
  const options = Object.entries(scenarios).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  return shell.replaceAll("{{key}}", key).replaceAll("{{name}}", variants[key]).replace("{{scenarios}}", options);
}

const started = Date.now();
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.WORKSTREAM_LAB_PORT ?? 8982),
  development: false,
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return reply("Method not allowed", "text/plain", 405);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (path === "/") return url.searchParams.has("all") ? reply(index(), "text/html") : Response.redirect("/d?scenario=busy", 302);
    if (path === "/lab") return reply(index(), "text/html");
    if (path === "/current") return reply(current, "text/html");
    if (Object.hasOwn(variants, path.slice(1))) return reply(page(path.slice(1) as keyof typeof variants), "text/html");
    if (path === "/favicon.ico") return new Response(null, { status: 204, headers });
    const asset = assets.get(path);
    if (asset) return reply(asset.body, asset.type);
    if (path === "/api/snapshot") {
      // The shipped page asks for /api/snapshot with no scenario, so fall back to the one named by the page that asked.
      const referer = URL.parse(request.headers.get("referer") ?? "");
      const named = url.searchParams.get("scenario") ?? referer?.searchParams.get("scenario") ?? "busy";
      const name = isScenario(named) ? named : "busy";
      if (name === "loading" && url.searchParams.get("first") !== "0") await Bun.sleep(6000);
      // Times in the generated scenarios stay recent while the lab is left running.
      const anchor = started + Math.floor((Date.now() - started) / 1_200_000) * 1_200_000;
      const view = await scenarioView(name, anchor);
      return view ? reply(JSON.stringify(view), "application/json") : reply("Unavailable", "text/plain", 503);
    }
    return reply("Not found", "text/plain", 404);
  },
});
console.log(`Workstream design lab on ${server.url.href}`);
