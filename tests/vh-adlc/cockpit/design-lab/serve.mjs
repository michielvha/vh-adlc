// Loopback-only static server for the design lab. It serves the lab directory
// and the few plugin and fixture files the lab imports, and nothing else.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const root = new URL("../../../../", import.meta.url);
const lab = "/tests/vh-adlc/cockpit/design-lab/";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".md": "text/plain", ".png": "image/png" };
const extra = new Map([
  ["/tests/vh-adlc/cockpit/observe-fixture.js", "tests/vh-adlc/cockpit/observe-fixture.js"],
  ["/plugins/vh-adlc-cockpit/observe.js", "plugins/vh-adlc-cockpit/claude/hooks/observe.js"],
  ["/plugins/vh-adlc-cockpit/panel.js", "plugins/vh-adlc-cockpit/panel.js"],
  ["/plugins/vh-adlc-cockpit/panel.css", "plugins/vh-adlc-cockpit/panel.css"],
]);
const labFile = /^(?:[a-z0-9-]+\/)?[a-z0-9-]+\.(?:html|js|css|md|png)$/i;

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://lab.invalid");
  if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405).end();
  if (pathname === "/") return response.writeHead(302, { Location: lab }).end();
  let file = extra.get(pathname);
  if (!file && pathname.startsWith(lab)) {
    const rest = pathname.slice(lab.length) || "index.html";
    if (labFile.test(rest)) file = lab.slice(1) + rest;
  }
  if (!file) return response.writeHead(pathname === "/favicon.ico" ? 204 : 404).end();
  try {
    const body = await readFile(new URL(file, root));
    response.writeHead(200, {
      "Content-Type": `${types[extname(file)]}; charset=utf-8`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    }).end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
});

const port = Number(process.env.COCKPIT_LAB_PORT ?? 8979);
server.listen(port, "127.0.0.1", () => console.log(`Design lab on http://127.0.0.1:${port}${lab}`));
