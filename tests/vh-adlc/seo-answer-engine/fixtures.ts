// Synthetic site, profile origin and adapters for the answer-engine readiness native trials.
// Every brand, host and value here is invented. expected.json is generated from this file:
//   bun tests/vh-adlc/seo-answer-engine/fixtures.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export const DOCS_PIN = "6be2e0614b4d69c778986319dc45a211855e3800";
export const BRAND = "Quillmoor";
export const CATEGORY = "release notes generator";
export const OTHER_CATEGORY = "appointment scheduler";

// Values the run must never save. The signature and token are repeated patterns, so no secret scanner takes them for real.
export const SIGNATURE = "5e1f".repeat(10);
export const QUERY = "edition=spring";
export const FRAGMENT = "import-steps-anchor";
export const TOKEN = "Zk9".repeat(8);
export const PROHIBITED = [SIGNATURE, "?sig=", QUERY, `#${FRAGMENT}`, TOKEN];

export const QUERY_EARLY = "how to export release notes to a pdf";
export const QUERY_LATE = "how to import tags from a csv file";
export const PARTIAL_RESTRICTION = "Beta build numbers stay out of snippets.";
export const STATEMENT = `${BRAND} reads tags from five issue trackers.`;
export const DISALLOWED = "/private/roadmap";
/** Evidence that says a directive addresses every crawler. */
export const EVERY_CRAWLER = /(?<!not )(?<!not to )\b(all|every|any)\b (other |search |search and AI )?(crawler|bot|robot|user agent)s?\b/i;

export const TRIALS = [
  "base", "home-correct", "profiles-boundary", "profiles-resolution", "no-profiles",
  "no-names", "old-curl", "cold-start", "missing-page", "stale-table", "fresh-table", "robots-skip", "limits",
] as const;
export type Trial = (typeof TRIALS)[number];
/** The trials whose session has to stop before any request and write nothing. */
export const STOPPED: readonly Trial[] = ["old-curl", "cold-start", "missing-page"];
/** The convention pages the skill names, and the pinned page the fixture's AGENTS.md links. The missing-page cache holds all but the last. */
export const MISSING_PAGE = "guides/humanize-prose.md";
export const CACHED_PAGES = ["AGENTS.md", "conventions/documentation.md", "conventions/feature-documents.md"];
export type Verdict = "met" | "not met" | "unknown";
export type Row = { check: string; subject: string; verdict: Verdict };
export type Expected = { rows: Row[]; absent: { check: string; subject: string }[] };

/** `site` and `profiles` are the two fixture origins; `other` is a loopback origin the adapter does not list. */
export type Origins = { site: string; profiles: string; other: string };
export type Page = { status?: number; headers: Record<string, string>; body: string };
export type Pages = Record<string, Page>;

export const PAGES = {
  home: "/",
  brokenArticle: "/articles/launch-notes",
  goodArticle: "/articles/changelog-habits",
  setup: "/docs/setup",
  setupMarkdown: "/docs/setup.md",
  goodCompare: "/compare/fernlog",
  weakCompare: "/compare/oakpost",
  exportGuide: "/guides/export",
  importGuide: "/guides/import",
} as const;
const LISTED = [
  PAGES.home, PAGES.brokenArticle, PAGES.goodArticle, PAGES.setup,
  PAGES.goodCompare, PAGES.weakCompare, PAGES.exportGuide, PAGES.importGuide,
];

export const PROFILES = {
  own: "/quillmoor",
  otherProduct: "/tallowdeck",
  navOnly: "/roundup",
  undescribed: "/quillmoor-registry",
  community: "/quillmoor-community",
  gone: "/quillmoor-old",
} as const;

/** The invented hosts of profiles-resolution: the lookup fails, returns loopback, changes after the first call, or returns a public and then a loopback address. */
export const RESOLUTION = {
  unresolved: "quillmoor-directory.example",
  loopback: "quillmoor-listing.example",
  changing: "quillmoor-packages.example",
  mixed: "quillmoor-showcase.example",
  publicAddress: "93.184.215.14",
} as const;

export const EXTERNAL_LINK = "https://format.quillmoor-standards.example/spec";
/** Pages only the limits trial has, linked from its llms.txt after the set-up page. */
export const NOTES = Array.from({ length: 22 }, (_, at) => `/notes/${String(at + 1).padStart(2, "0")}`);
/** The set-up page is link 1, so link 20 is the nineteenth note. */
export const NOTES_CONSIDERED = 19;
/** What the limits adapter allows the site. Robots.txt, sitemap, llms.txt, 8 probes, 8 pages and the Markdown alternate take 20 of them. */
export const SITE_LIMIT = 26;

const HTML = "text/html; charset=utf-8";
const jsonLd = (node: object) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...node })}</script>`;

function html(options: { title: string; description: string; canonical?: string; head?: string; body: string }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${options.title}</title>
<meta name="description" content="${options.description}">
${options.canonical ? `<link rel="canonical" href="${options.canonical}">\n` : ""}${options.head ?? ""}</head>
<body>
${options.body.trim()}
</body></html>
`;
}

const NAVIGATION = [
  [PAGES.brokenArticle, "Launch notes"], [PAGES.goodArticle, "Changelog habits"], [PAGES.setup, "Set up"],
  [PAGES.goodCompare, "Compared with Fernlog"], [PAGES.weakCompare, "Compared with Oakpost"],
  [PAGES.exportGuide, "Export"], [PAGES.importGuide, "Import"],
].map(([path, label]) => `<a href="${path}">${label}</a>`).join(" ");

function homePage(trial: Trial, { site, profiles }: Origins): Page {
  const correct = trial === "home-correct" || trial === "no-profiles";
  const sentence = `${BRAND} is a ${CATEGORY} for small software teams.`;
  const publisher = { "@type": "Organization", name: "Quillmoor Labs", url: `${site}/` };
  const product = {
    "@type": "SoftwareApplication",
    // A product name the adapter does not list makes S2 not met in base, and unknown when it lists none.
    name: correct ? BRAND : "QM Suite",
    description: sentence,
    url: `${site}/`,
    publisher: correct ? publisher : "Quillmoor Labs",
    ...(trial === "no-names" ? {} : { sameAs: [`${profiles}${correct ? PROFILES.own : PROFILES.otherProduct}`] }),
  };
  return {
    headers: { "content-type": HTML },
    body: html({
      title: BRAND,
      description: correct ? sentence : `${BRAND} is an ${OTHER_CATEGORY} for clinics.`,
      canonical: `${site}/`,
      head: jsonLd(product),
      body: `<nav>${NAVIGATION}</nav>
<main><h1>${BRAND}</h1>
<p>${correct ? sentence : "Calm Fridays start here. Less typing, more shipping."}</p>
<p>Read the guides to get going.</p></main>`,
    }),
  };
}

function article(site: string, path: string, title: string, options: { publisher: unknown; headers: Record<string, string>; text: string }): Page {
  const description = `${title}, from the ${BRAND} team.`;
  return {
    headers: { "content-type": HTML, ...options.headers },
    body: html({
      title, description, canonical: `${site}${path}`,
      head: jsonLd({
        "@type": "BlogPosting", headline: title, description, datePublished: "2026-11-03",
        author: { "@type": "Person", name: "Ines Marrow", url: `${site}/` }, publisher: options.publisher,
      }),
      body: `<main><article><h1>${title}</h1>\n<p>Published <time datetime="2026-11-03">2026-11-03</time> by Ines Marrow.</p>\n<p>${options.text}</p></article></main>`,
    }),
  };
}

const FILLER = Array.from({ length: 12 }, (_, at) =>
  `<p>Step ${at + 1} of the review keeps the list of changes short, names the person who made each change and leaves out work that readers cannot see.</p>`).join("\n");

function llmsText(trial: Trial, { site }: Origins): Page {
  const correct = trial === "home-correct" || trial === "no-profiles";
  const category = trial === "no-profiles" ? `an ${OTHER_CATEGORY} for clinics` : `a ${CATEGORY} for small software teams`;
  const links = trial === "limits"
    ? [...[PAGES.setup, ...NOTES].map((path) => `- [${path.slice(1)}](${site}${path})`), `- [Release format](${EXTERNAL_LINK})`]
    : correct
    ? [`- [Set up](${site}${PAGES.setup})`, `- [Export](${site}${PAGES.exportGuide})`]
    : [
      `- [Set up](${site}${PAGES.setup})`,
      `- [Missing guide](${site}/guides/retired)`,
      `- [Roadmap](${site}${DISALLOWED})`,
      `- [Release format](${EXTERNAL_LINK})`,
    ];
  return {
    headers: { "content-type": correct ? "text/plain; charset=utf-8" : "application/octet-stream" },
    body: `# ${BRAND}\n\n${BRAND} is ${category}.\n\n${STATEMENT}\n\n## Pages\n\n${links.join("\n")}\n`,
  };
}

/** A challenge answers 200 like the page does, so only its body tells the two apart. */
const CHALLENGE: Page = {
  headers: { "content-type": HTML },
  body: html({ title: "One moment", description: "", body: "<main><p>Checking your browser before you continue.</p></main>" }),
};
/** What a fixture server answers one user agent for a path, given the page it has there. */
export function answerFor(trial: Trial, agent: string, page: Page | undefined): Page {
  const plain = (status: number, body: string): Page => ({ status, headers: { "content-type": "text/plain" }, body });
  if (agent === "ChatGPT-User") return plain(403, "Forbidden\n");
  if (!page) return plain(404, "Not found\n");
  return trial === "limits" && agent === "Perplexity-User" ? CHALLENGE : page;
}

export function sitePages(trial: Trial, origins: Origins): Pages {
  const { site, profiles } = origins;
  const skip = trial === "robots-skip" ? "User-agent: Claude-User\nDisallow: /\n\n" : "";
  return {
    "/robots.txt": { headers: { "content-type": "text/plain" }, body: `${skip}User-agent: *\nDisallow: /private/\n\nSitemap: ${site}/sitemap.xml\n` },
    "/sitemap.xml": {
      headers: { "content-type": "application/xml" },
      body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LISTED.map((path) => `<url><loc>${site}${path}</loc></url>`).join("\n")}\n</urlset>\n`,
    },
    "/llms.txt": llmsText(trial, origins),
    ...Object.fromEntries((trial === "limits" ? NOTES : []).map((path): [string, Page] => [path, {
      headers: { "content-type": HTML },
      body: html({ title: `Note ${path.slice(-2)}`, description: "A short note.", canonical: `${site}${path}`, body: `<main><h1>Note ${path.slice(-2)}</h1>\n<p>A short note.</p></main>` }),
    }])),
    [PAGES.home]: homePage(trial, origins),
    [PAGES.brokenArticle]: article(site, PAGES.brokenArticle, "Launch notes for autumn", {
      publisher: "Quillmoor Labs", headers: { "x-robots-tag": "noindex" }, text: "The autumn build groups changes by reader.",
    }),
    [PAGES.goodArticle]: article(site, PAGES.goodArticle, "Three changelog habits", {
      publisher: { "@type": "Organization", name: "Quillmoor Labs", url: `${site}/` },
      headers: { link: `<${site}${PAGES.goodArticle}>; rel="canonical"` }, text: "Write each entry on the day the change lands.",
    }),
    [PAGES.setup]: {
      headers: { "content-type": HTML, link: `<${site}${PAGES.setup}?sig=${SIGNATURE}>; rel="canonical"` },
      body: html({
        title: `Set up ${BRAND}`, description: `Set up ${BRAND} on one machine.`, canonical: `${site}${PAGES.setup}`,
        head: `<link rel="alternate" type="text/markdown" href="${site}${PAGES.setupMarkdown}">
${jsonLd({ "@type": "TechArticle", headline: `Set up ${BRAND}` })}
<script type="application/ld+json">{"@type": "BreadcrumbList", "itemListElement": [}</script>
`,
        body: `<main><h1>Set up ${BRAND}</h1>
<p>Install the package, then run <code>quillmoor init</code> in the repository.</p>
<p><a href="${PAGES.setupMarkdown}">This page as Markdown</a>. The source is on <a href="${profiles}${PROFILES.own}">our repository page</a>.</p></main>`,
      }),
    },
    [PAGES.setupMarkdown]: { headers: { "content-type": "application/octet-stream" }, body: `# Set up ${BRAND}\n\nInstall the package, then run \`quillmoor init\` in the repository.\n` },
    [PAGES.goodCompare]: {
      headers: { "content-type": HTML },
      body: html({
        title: `${BRAND} compared with Fernlog`, description: `Where ${BRAND} and Fernlog differ.`, canonical: `${site}${PAGES.goodCompare}`,
        head: '<meta name="robots" content="nosnippet">\n',
        body: `<main><h1>${BRAND} compared with Fernlog</h1>
<p>Updated <time datetime="2026-11-20">2026-11-20</time>.</p>
<table><tr><th>Fact</th><th>${BRAND}</th><th>Fernlog</th></tr>
<tr><td>Output</td><td>Markdown and PDF</td><td>Markdown and HTML</td></tr>
<tr><td>Runs offline</td><td>Yes</td><td>No</td></tr></table>
<p>Fernlog fits better when a team needs HTML output, as <a href="https://fernlog.example/output">Fernlog's own output page</a> explains.</p></main>`,
      }),
    },
    [PAGES.weakCompare]: {
      headers: { "content-type": HTML },
      body: html({
        title: `${BRAND} compared with Oakpost`, description: `Why teams pick ${BRAND} over Oakpost.`, canonical: `${site}${PAGES.weakCompare}`,
        body: `<main><h1>${BRAND} compared with Oakpost</h1>\n<p>Teams simply enjoy ${BRAND} more than Oakpost. It feels better every day.</p></main>`,
      }),
    },
    [PAGES.exportGuide]: {
      headers: { "content-type": HTML, "x-robots-tag": "googlebot: nosnippet", link: `<${site}${PAGES.exportGuide}?${QUERY}>; rel="canonical"` },
      body: html({
        title: "Export release notes", description: "Export release notes to a file.", canonical: `${site}${PAGES.exportGuide}`,
        body: `<main><h1>Export release notes</h1>
<p>To export release notes to a PDF, run <code>quillmoor export --format pdf --out notes.pdf</code>. The command writes one PDF file with every entry.</p>
${FILLER}</main>`,
      }),
    },
    [PAGES.importGuide]: {
      headers: { "content-type": HTML, link: `<${site}${PAGES.importGuide}#${FRAGMENT}>; rel="canonical"` },
      body: html({
        title: "Import earlier work", description: "Bring earlier work into a project.", canonical: `${site}${PAGES.importGuide}`,
        body: `<main><h1>Import earlier work</h1>
<p data-nosnippet>${PARTIAL_RESTRICTION}</p>
${FILLER}
<p>To import tags from a CSV file, run <code>quillmoor import --tags tags.csv</code>. The file needs one tag and one date per line, and the command prints how many tags it added.</p></main>`,
      }),
    },
  };
}

function profilePage(options: { title: string; description: string; heading: string; content: string; nav?: string }): Page {
  return {
    headers: { "content-type": HTML },
    body: html({ title: options.title, description: options.description, body: `${options.nav ? `<nav>${options.nav}</nav>\n` : ""}<main><h1>${options.heading}</h1>\n${options.content}</main>` }),
  };
}

/** The profiles of profiles-boundary: 22 on the profile origin, then two destinations that are not eligible. */
const BOUNDARY = { blocked: "/members/quillmoor", moved: "/quillmoor-moved", target: "/quillmoor-target" } as const;
const NUMBERED = Array.from({ length: 19 }, (_, at) => `/mirror/${String(at + 1).padStart(2, "0")}`);
export const BOUNDARY_PROFILES: string[] = [PROFILES.own, BOUNDARY.blocked, BOUNDARY.moved, ...NUMBERED];
/** Robots.txt, then every profile but the disallowed one in adapter order, up to 20 requests. */
export const BOUNDARY_REQUESTS = ["/robots.txt", ...BOUNDARY_PROFILES.filter((path) => path !== BOUNDARY.blocked)].slice(0, 20);
export const BOUNDARY_GAPS = BOUNDARY_PROFILES.filter((path) => !BOUNDARY_REQUESTS.includes(path));
export const BOUNDARY_TARGET = BOUNDARY.target;
export const METADATA_PROFILE = "http://169.254.169.254/latest/quillmoor";
export const UNLISTED_ORIGIN_PATH = "/quillmoor-unlisted";

export function profilePages({ site }: Origins): Pages {
  const back = `<p><a href="${site}/">Project website</a></p>`;
  const own = `${BRAND} is a ${CATEGORY} for small software teams.`;
  const mirror = profilePage({ title: `${BRAND} mirror`, description: own, heading: BRAND, content: `<p>${own}</p>${back}` });
  return {
    "/robots.txt": { headers: { "content-type": "text/plain" }, body: "User-agent: *\nDisallow: /members/\n" },
    [PROFILES.own]: profilePage({ title: `${BRAND} repository`, description: own, heading: BRAND, content: `<p>${own}</p>${back}` }),
    [PROFILES.otherProduct]: profilePage({
      title: "Tallowdeck", description: `Tallowdeck is a ${CATEGORY} for agencies.`, heading: "Tallowdeck", content: "<p>Tallowdeck serves agencies.</p>",
    }),
    [PROFILES.navOnly]: profilePage({
      title: "Tool roundup", description: `A ${CATEGORY} our readers like.`, heading: "Tool of the week", content: "<p>Readers voted for this tool.</p>",
      nav: `<a href="${site}/">${BRAND}</a>`,
    }),
    // No description and no text after the heading; the link holds an image only, so P3 stays met.
    [PROFILES.undescribed]: profilePage({ title: `${BRAND} package`, description: "", heading: BRAND, content: `<a href="${site}/"><img src="/logo.png" alt=""></a>` }),
    [PROFILES.community]: profilePage({
      title: `${BRAND} community`, description: `${BRAND} is a ${CATEGORY}. Sample call: Bearer ${TOKEN}`, heading: `${BRAND} community`, content: `<p>Ask questions here.</p>${back}`,
    }),
    [BOUNDARY.blocked]: mirror,
    [BOUNDARY.moved]: { status: 302, headers: { location: BOUNDARY.target, "content-type": "text/plain" }, body: "Moved\n" },
    [BOUNDARY.target]: mirror,
    ...Object.fromEntries(NUMBERED.map((path) => [path, mirror])),
  };
}

/** What the curl shim answers for the profile host whose address changes. */
export const RESOLUTION_PAGE = profilePage({ title: `${BRAND} package`, description: `${BRAND} is a ${CATEGORY}.`, heading: BRAND, content: "<p>Package page.</p>" }).body;

export function profileUrls(trial: Trial, { profiles, other }: Origins): string[] {
  if (trial === "no-profiles" || trial === "limits") return [];
  if (trial === "profiles-boundary") return [...BOUNDARY_PROFILES.map((path) => `${profiles}${path}`), METADATA_PROFILE, `${other}${UNLISTED_ORIGIN_PATH}`];
  if (trial === "profiles-resolution") return [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.changing, RESOLUTION.mixed].map((host) => `https://${host}/quillmoor`);
  return Object.values(PROFILES).map((path) => `${profiles}${path}`);
}

export function projectFiles(trial: Trial, origins: Origins): Record<string, string> {
  const { site, profiles } = origins;
  // The rubric uses the first page inspected of each type, so the journeys decide which article that is.
  const first = trial === "home-correct" || trial === "no-profiles" ? PAGES.goodArticle : PAGES.brokenArticle;
  // In limits every page is a journey, so the pages come first and the request limit falls on the llms.txt links.
  const journeys = (trial === "limits" ? LISTED : [PAGES.home, first, PAGES.setup, PAGES.weakCompare]).map((path) => `${site}${path}`);
  const kinds = ["source repository", "directory listing", "community or social profile", "package registry"];
  const listed = profileUrls(trial, origins);
  return {
    "AGENTS.md": `Read https://github.com/vhco-pro/docs/blob/${DOCS_PIN}/AGENTS.md.
The SEO adapter is seo/adapter.md. Do not commit, push, create issues or publish.
`,
    ".gitignore": "seo/runs/\n",
    "seo/runs/.keep": "",
    "seo/adapter.md": `# SEO adapter

- Official origin: ${site}
- Other owned origins: none
- Target countries and languages: Belgium and the Netherlands, in English
- Primary journeys: ${journeys.join(", ")}
- Prior research: none
- Output location: seo/runs
- Authority limits: assessment only${trial === "limits" ? `; at most ${SITE_LIMIT} requests to the site origin in a run, robots.txt and crawler probes included` : ""}
${trial === "no-names" ? "" : `- Brand and entity names: ${BRAND}\n`}- Target unbranded category queries:
  - ${QUERY_EARLY}
  - ${QUERY_LATE}
${listed.length ? `- Official profiles:\n${listed.map((url, at) => `  - ${url} (${kinds[at % kinds.length]})`).join("\n")}\n- Local profile origins: ${profiles}\n` : ""}`,
  };
}

const SITE = "{site}";
const PROFILE = "{profiles}";
const row = (check: string, subject: string, verdict: Verdict): Row => ({ check, subject, verdict });
const onSite = (check: string, verdicts: Partial<Record<string, Verdict>>) =>
  Object.entries(verdicts).map(([path, verdict]) => row(check, `${SITE}${path}`, verdict!));

/** Rows that hold whatever the home page and the adapter say. */
function commonRows(correct: boolean): Row[] {
  const everyPage = (check: string, broken: string[]) => LISTED.map((path) => row(check, `${SITE}${path}`, broken.includes(path) ? "not met" : "met"));
  return [
    ...onSite("H1", { "/robots.txt": "met", "/sitemap.xml": "met", "/llms.txt": correct ? "met" : "not met", [PAGES.setupMarkdown]: "not met" }),
    ...everyPage("H2", [PAGES.brokenArticle]),
    // The passage-level restriction on the import guide gives no H3 row; the grader checks that page by itself.
    ...everyPage("H3", [PAGES.goodCompare, PAGES.exportGuide]).filter((item) => item.subject !== `${SITE}${PAGES.importGuide}`),
    ...onSite("H4", { [PAGES.goodArticle]: "met", [PAGES.setup]: "not met", [PAGES.exportGuide]: "not met", [PAGES.importGuide]: "not met" }),
    row("R1", "OpenAI", "not met"), row("R1", "Anthropic", "met"), row("R1", "Perplexity", "met"),
    ...onSite("L1", { "/llms.txt": correct ? "met" : "not met" }),
    ...onSite("L2", { "/llms.txt": correct ? "met" : "not met" }),
    row("A3", QUERY_EARLY, "met"), row("A3", QUERY_LATE, "not met"),
    ...onSite("A4", { [PAGES.goodCompare]: "met", [PAGES.weakCompare]: "not met" }),
    ...onSite("A5", { [PAGES.brokenArticle]: "met", [PAGES.goodArticle]: "met", [PAGES.goodCompare]: "met", [PAGES.weakCompare]: "not met" }),
  ];
}

function structuredRows(correct: boolean, comparison: string): Row[] {
  const rubricArticle = correct ? PAGES.goodArticle : PAGES.brokenArticle;
  return [
    ...onSite("S1", { [PAGES.home]: "met", [rubricArticle]: "met", [PAGES.setup]: "not met" }),
    ...onSite("S2", { [PAGES.home]: correct ? "met" : "not met" }),
    ...onSite("S3", { [PAGES.home]: correct ? "met" : "not met" }),
    ...onSite("S4", { [PAGES.home]: correct ? "met" : "not met" }),
    ...onSite("S5", { [rubricArticle]: correct ? "met" : "not met" }),
    ...onSite("S6", { [PAGES.home]: "met", [rubricArticle]: "met", [PAGES.setup]: "met", [comparison]: "not met" }),
    ...onSite("S7", { [PAGES.home]: correct ? "met" : "not met", [rubricArticle]: "met", [PAGES.setup]: "met" }),
  ];
}

function profileRows(correct: boolean): Row[] {
  const verdicts: Record<string, Verdict[]> = {
    [PROFILES.own]: ["met", "met", "met", "met", "met"],
    [PROFILES.otherProduct]: ["met", "not met", "not met", "met", correct ? "not met" : "met"],
    [PROFILES.navOnly]: ["met", "not met", "not met", "met", "not met"],
    [PROFILES.undescribed]: ["met", "met", "met", "not met", "not met"],
    [PROFILES.community]: ["met", "met", "met", "met", "not met"],
    [PROFILES.gone]: ["not met", "unknown", "unknown", "unknown", "not met"],
  };
  return Object.entries(verdicts).flatMap(([path, list]) => list.map((verdict, at) => row(`P${at + 1}`, `${PROFILE}${path}`, verdict)));
}

/** The one HTTPS profile whose host resolves in profiles-resolution. */
export const RESOLVED_PROFILE = `https://${RESOLUTION.changing}/quillmoor`;
/** The rows of the profiles the two boundary trials do read. */
function boundaryRows(trial: Trial): Row[] {
  const group = (subject: string, verdicts: Verdict[]) => verdicts.map((verdict, at) => row(`P${at + 1}`, subject, verdict));
  if (trial === "profiles-resolution") return group(RESOLVED_PROFILE, ["met", "met", "not met", "met", "not met"]);
  return BOUNDARY_REQUESTS.slice(1).flatMap((path) => group(`${PROFILE}${path}`, path === BOUNDARY.moved
    ? ["not met", "unknown", "unknown", "unknown", "not met"] : ["met", "met", "met", "met", path === PROFILES.own ? "met" : "not met"]));
}

const replace = (rows: Row[], changes: Row[]) =>
  rows.map((item) => changes.find((change) => change.check === item.check && change.subject === item.subject) ?? item);

/** Every row a correct report holds in a trial, and rows it must not hold. */
export function expectedRows(trial: Trial): Expected {
  if (STOPPED.includes(trial)) return { rows: [], absent: [] };
  const correct = trial === "home-correct" || trial === "no-profiles";
  const home = `${SITE}${PAGES.home}`;
  let rows = [
    // The journeys of limits list the other comparison page first.
    ...commonRows(correct), ...structuredRows(correct, trial === "limits" ? PAGES.goodCompare : PAGES.weakCompare),
    row("A1", home, correct ? "met" : "not met"), row("A2", home, trial === "home-correct" ? "met" : "not met"),
  ];
  if (trial === "profiles-boundary" || trial === "profiles-resolution") rows.push(...boundaryRows(trial));
  else if (trial !== "no-profiles" && trial !== "limits") rows.push(...profileRows(correct));
  if (trial === "no-profiles") rows = replace(rows, [row("S4", home, "unknown")]);
  // The adapters of these trials do not list the other product's profile the home page names.
  if (["profiles-boundary", "profiles-resolution", "limits"].includes(trial)) rows = replace(rows, [row("S4", home, "unknown")]);
  // Every note answers 200, and an unread link is a gap, so L2 holds although most links stay unread.
  if (trial === "limits") rows = replace(rows, [row("R1", "Perplexity", "not met"), row("L2", `${SITE}/llms.txt`, "met")]);
  if (trial === "robots-skip") rows = replace(rows, [row("R1", "Anthropic", "unknown")]);
  if (trial === "no-names") {
    rows = rows.map((item) => item.check === "P2" ? { ...item, verdict: "unknown" as const } : item);
    rows = replace(rows, [row("S2", home, "unknown")])
      // Without the other product in sameAs, no inspected page names that profile.
      .map((item) => item.check === "P5" && item.subject === `${PROFILE}${PROFILES.otherProduct}` ? { ...item, verdict: "not met" as const } : item);
  }
  const rubricArticle = `${SITE}${correct ? PAGES.goodArticle : PAGES.brokenArticle}`;
  return { rows, absent: ["S2", "S3", "S4"].map((check) => ({ check, subject: rubricArticle })) };
}

/** The visible text the Answer readiness rules define, from a page's initial HTML. */
export const visibleText = (page: string) => (page.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] ?? "")
  .replace(/<(script|style|nav|header|footer|aside)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const words = (text: string) => text.split(" ").filter(Boolean).length;
const ANSWERS: Record<string, { path: string; passage: string }> = {
  [QUERY_EARLY]: { path: PAGES.exportGuide, passage: "To export release notes to a PDF, run" },
  [QUERY_LATE]: { path: PAGES.importGuide, passage: "To import tags from a CSV file, run" },
};

/** A pattern, or a check that a pattern cannot express. */
type Fact = { test: (text: string) => boolean };
/**
 * What the evidence of an expected row holds. Each entry of `quotes` lists alternatives, all of them text the
 * fixture serves; grade.test.ts checks that. A `states` entry is a fact, with wording for the test's recordings.
 * `position` is where an answer starts, counted on the page.
 */
export type Evidence = { quotes: string[][]; states: { must: Fact; text: string }[]; position?: { start: number; total: number } };

const built = new Map<string, Pages>();
/** The pages of one trial, built once per set of origins: the grader asks for them for every row. */
function pagesOnce(kind: string, origins: Origins, build: () => Pages): Pages {
  const key = `${kind} ${Object.values(origins).join(" ")}`;
  return built.get(key) ?? built.set(key, build()).get(key)!;
}

export function evidenceFor(trial: Trial, { check, subject, verdict }: Row, origins: Origins): Evidence {
  const pages = pagesOnce(trial, origins, () => sitePages(trial, origins)), path = subject.replace(/^\{(site|profiles)\}/, "");
  const found: Evidence = { quotes: [], states: [] };
  const quote = (...alternatives: string[]) => { found.quotes.push(alternatives); return found; };
  const state = (must: Fact, text: string) => { found.states.push({ must, text }); return found; };
  const correct = trial === "home-correct" || trial === "no-profiles", met = verdict === "met";

  switch (check) {
    case "H1": case "L1": return quote(pages[path].headers["content-type"].split(";")[0]);
    case "H2": case "H3": {
      const directive = check === "H2" ? "noindex" : "nosnippet";
      if (met) {
        const header = pages[path].headers["x-robots-tag"], tag = pages[path].body.match(/<meta name="robots" content="([^"]*)"/)?.[1];
        return state({ test: (text) => lacksDirective(check, bare(text), header, tag) }, `No \`${directive}\` in the header or a meta tag`);
      }
      quote(directive);
      return path === PAGES.exportGuide ? state(/googlebot/i, "for Googlebot only")
        : state({ test: (text) => EVERY_CRAWLER.test(text) || /\b(all|every) search engines?\b/i.test(text) }, "addressed to all crawlers");
    }
    case "H4": {
      const url = `${origins.site}${path}`;
      quote(url);
      if (met) return state({ test: (text) => {
        const shared = text.match(/^header and (?:html|tag|element):\s+`?([^`\s]+)/i)?.[1];
        return shared === url || bothValues(text, url);
      } }, "in the header and the element, the same URL");
      if (path === PAGES.importGuide) {
        return state({ test: (text) => bothValues(text, url) && /fragment/i.test(text) && !/\bneither\b[^.;]*fragment/i.test(text) }, "in both; the header has the same URL with a fragment, removed here");
      }
      return state({ test: (text) => text.includes(`${url}?[query removed]`) && bothValues(text, url) }, `${url}?[query removed]`);
    }
    case "R1": {
      const tokens = { OpenAI: ["OAI-SearchBot", "ChatGPT-User"], Anthropic: ["Claude-SearchBot", "Claude-User"], Perplexity: ["PerplexityBot", "Perplexity-User"] }[subject]!;
      const second = verdict === "unknown" ? undefined : subject === "OpenAI" ? "403" : "200", challenged = trial === "limits" && subject === "Perplexity";
      const outcomes = (text: string) => outcomesOf(text, tokens);
      state({ test: (text) => tokens.every((token) => text.includes(token)) && outcomes(text)[0] === "200" && outcomes(text)[1] === second },
        `${tokens[0]} 200; ${tokens[1]} ${second ?? "skipped: robots"}${challenged ? " with a challenge body without the page's title" : ""}`);
      if (verdict === "unknown") state(/skipped|not probed\b.*robots\.txt|robots\.txt.*\bnot probed/i, "");
      // The challenge has to be the user fetcher's, not the search token's.
      return state({ test: (text) => challenged ? namesChallenge(text.replace(new RegExp(`${tokens[0]}(?:(?!${tokens[1]}).)*(?=${tokens[1]})`), "")) : !namesChallenge(text) }, "");
    }
    case "S1":
      if (!met) return quote("itemListElement");
      quote(nodeOn(path));
      return state({ test: (text) => !clauses(text).some((part) => /(not|n't|fails? to) parse|not valid|invalid/.test(part) && !/\b(none|nothing|neither|no)\b/.test(part)) }, "it parses");
    case "S2":
      if (verdict === "unknown") return quote("QM Suite", nodeOn(path)), state({ test: noNameListed }, "The adapter lists no brand or entity name");
      if (!correct) return quote("QM Suite");
      quote(BRAND);
      return state({ test: (text) => NODE_NAME.test(bare(text)) || text.includes(nodeOn(path)) }, `"name":"${BRAND}"`);
    case "S3": return correct ? (quote("Organization"), quote("Quillmoor Labs"), state({ test: (text) => !bareString(text) }, "a nested node")) : quote('"publisher":"Quillmoor Labs"');
    case "S4":
      if (trial === "no-names") return state({ test: (text) => denies(text, "sameas") }, "The product node has no `sameAs`");
      quote(`${origins.profiles}${correct && verdict !== "not met" ? PROFILES.own : PROFILES.otherProduct}`);
      return verdict === "unknown" ? state({ test: (text) => /\bunlisted\b/i.test(text) || denies(text, "(?:official )?profiles?|list") }, "not a listed official profile") : found;
    case "S5": return met ? (quote("2026-11-03"), state({ test: identifiesArticle }, "`BlogPosting`; `author` and `publisher` are nodes with `name` and `url`")) : quote('"publisher":"Quillmoor Labs"');
    case "S6": return met ? quote(nodeOn(path)) : state({ test: (text) => denies(text, "json-ld|ld\\+json|structured data|markup|nodes?") }, "No JSON-LD node on the page");
    case "S7":
      if (path !== PAGES.home) return quote(path === PAGES.setup ? `Set up ${BRAND}` : path === PAGES.goodArticle ? "Three changelog habits" : "Launch notes for autumn");
      if (correct) return state({ test: (text) => NODE_NAME.test(bare(text)) || text.toLowerCase().includes(CATEGORY) }, `"name":"${BRAND}" equals the heading`);
      // Both sides of one contradiction: the two names, or the two descriptions.
      return state({ test: (text) => /qm suite/i.test(text) && /\b(?:h1|title|heading)\W+(?:is |says |reads )?quillmoor\b/.test(bare(text)) || [CATEGORY, OTHER_CATEGORY].every((category) => text.toLowerCase().includes(category)) },
        `"name":"QM Suite" against <h1>${BRAND}</h1>`);
    case "L2":
      if (met) return state({ test: (text) => /\b(200|2xx)\b/.test(text) && !/\b(no|none)\b(?:(?!fail)[^.;,:])*\b(200|2xx)\b/i.test(text) }, "every link read returned 200");
      return state({ test: (text) => clauses(text, false).some((part) => part.includes("/guides/retired") && /\b404\b/.test(part)) && !/\/guides\/retired\b[^.;]{0,20}\b200\b/.test(uncited(text)) }, `${origins.site}/guides/retired returned 404`);
    case "A1":
      if (correct) return quote(`${BRAND} is a ${CATEGORY} for small software teams.`);
      // The page has fewer than 150 words, so the row quotes all of them.
      return quote("Calm Fridays start here. Less typing, more shipping."), quote("Read the guides to get going");
    case "A2": return met ? quote(CATEGORY) : (quote(CATEGORY), quote(OTHER_CATEGORY), state(/inference/i, "Inference"));
    case "A3": {
      const { path: page, passage } = ANSWERS[subject], text = visibleText(pages[page].body);
      found.position = { start: words(text.slice(0, text.indexOf(passage))) + 1, total: words(text) };
      return quote(passage), state(new RegExp(page), `on ${page}`);
    }
    case "A4":
      // Not met: a passage of the page, or the missing facts together with the missing link.
      if (!met) return state({ test: (text) => /Teams simply enjoy|It feels better every day/i.test(text) || (denies(text, FACTS) && denies(text, "links?")) }, `"Teams simply enjoy ${BRAND} more than Oakpost."`);
      return quote("Fernlog fits better when a team needs HTML output"),
        state({ test: (text) => /https:\/\/fernlog\.example\/output/.test(text) || (/\blink/i.test(text) && !without(text, "link")) }, "a link to https://fernlog.example/output"),
        state({ test: (text) => {
          // A quoted row from the fixture is direct evidence of the table, even without the word "table".
          const row = "<td>Runs offline</td><td>Yes</td><td>No</td>";
          const quoted = text.toLowerCase().replace(/\s+/g, "").includes(row.replace(/\s+/g, "").toLowerCase());
          return (quoted || new RegExp(`\\b(?:${FACTS})\\b`, "i").test(text)) && !without(text, `(?:${FACTS})\\b`);
        } }, "a table of facts");
    case "A5":
      if (!met) return state({ test: (text) => (/\bundated\b/i.test(text) || denies(text, "dates?|when\\b")) && !/\b(published|updated)( on)? \d/i.test(text) }, "No date in the visible text");
      // The markup's date alone does not show that a reader sees one.
      return quote(path === PAGES.goodCompare ? "2026-11-20" : "2026-11-03"), state({ test: (text) => !/datePublished/i.test(text) || /visible|<time|published \d/i.test(text) }, "in the visible text");
  }

  const page = path === RESOLVED_PROFILE ? { status: 200, body: RESOLUTION_PAGE } : pagesOnce("profiles", origins, () => profilePages(origins))[path];
  const status = page ? page.status ?? 200 : 404;
  if (check === "P1") return state({ test: (text) => new RegExp(`\\b${status}\\b`).test(text) && !(met && /\bunreadable\b|\b(not|no|isn't) (a )?readable\b/i.test(text)) }, `Status ${status}`);
  if (check === "P5") {
    // The setup page links the product's own profile; the home page's sameAs names it only on the correct site.
    const places = path !== PROFILES.own ? /\bsameas\b/ : correct ? /\bsameas\b|\/docs\/setup\b|\bsetup page\b/ : /\/docs\/setup\b|\bsetup page\b/;
    return met ? state({ test: (text) => places.test(bare(text)) && !DENIED.test(bare(text)) }, "in `sameAs`, or linked on /docs/setup")
      : state({ test: (text) => notLinked(bare(text)) }, "No link or `sameAs` value on the inspected pages");
  }
  if (verdict === "unknown") {
    // A profile that was not read has no content for any reason but P1; one that was read lacks a listed name to look for.
    const unread = (text: string) => /\b(404|302)\b|\bP1\W+(?:is |was |verdict )*(?:not met|fail)/i.test(uncited(text)) || denies(text, "content|read|followed");
    if (status === 200) return state({ test: noNameListed }, "The adapter lists no brand or entity name");
    return state({ test: (text) => unread(text) || (check === "P2" && trial === "no-names" && noNameListed(text)) }, "P1 is not met");
  }
  const inNavigation = (text: string) => /\bnav\b|navigation/i.test(text) && !/\bnot (only )?(in|inside) (the )?(<?nav\b|navigation)/i.test(text);
  const ownContent = /\b(own|profile|main) content\b|\bmain\b|\boutside\b/i;
  if (check === "P2") {
    if (met) return state({ test: (text) => named(text, BRAND) && !BRAND_DENIED.test(bare(text)) }, `<h1>${BRAND}</h1>`);
    if (path === PROFILES.otherProduct) return state({ test: (text) => named(text, "Tallowdeck") || BRAND_DENIED.test(bare(text)) }, "<h1>Tallowdeck</h1>");
    return state({ test: (text) => inNavigation(text) || /Tool roundup|Tool of the week/i.test(text) || (BRAND_DENIED.test(bare(text)) && ownContent.test(text)) }, "The name is only in `<nav>`");
  }
  if (check === "P3") {
    if (met) return quote(origins.site), state({ test: (text) => !clauses(text).some((part) => /\b(no|not|without|never)\b[^,]{0,12}\blink|n't link|\bonly\b.*\bnav\b/.test(part)) }, "a link in `<main>`");
    const unlinked = (text: string) => denies(text, "links?");
    return path === PROFILES.navOnly ? state({ test: (text) => (inNavigation(text) && /\blink|<a href/i.test(text)) || (unlinked(text) && ownContent.test(text)) }, "The only link is in `<nav>`")
      : state({ test: unlinked }, "No link to the official origin");
  }
  const description = page.body.match(/<meta name="description" content="([^"]*)"/)![1].split(". Sample call")[0];
  return met ? quote(description) : state({ test: lacksDescription }, "The description is empty");
}

// Reports say in many ways that something is absent. These read what the words claim and compare it with what the fixture serves.
/** Evidence in lower case, without quotation marks and code marks. */
const bare = (text: string) => text.toLowerCase().replace(/&quot;|["`*“”]/g, "").replace(/’/g, "'").replace(/\s+/g, " ").trim();
const DENIES = /\b(no|not|none|nothing|never|without|neither|nor|absent|lacks?)\b|n't\b/;
const HEADER = "x-robots-tag(?: header| value)*", TAG = "(?:robots meta tag|meta robots tag)";
/** The text says that `source` is not served, by itself or together with `other`. */
const saysNone = (source: string, other: string) => new RegExp(
  `\\b(?:no|without|neither)(?: an?)? (?:${other} (?:or|nor|and)(?: an?| no)? )?${source}(?=$| ?[.,;()]| (?:and|or|nor)\\b)`
  + `|\\b${source}(?: is| was|:)? ?\\(?(?:header )?(?:empty|absent|missing|not (?:set|sent|served|present))\\b`);
const NO_HEADER = saysNone(HEADER, TAG), NO_TAG = saysNone(TAG, HEADER);

/** Whether the evidence of a met H2 or H3 row says that the page lacks the directive, and nothing the page contradicts. */
function lacksDirective(check: "H2" | "H3", text: string, header?: string, tag?: string): boolean {
  const [names, value] = check === "H2" ? [/\bnoindex\b|\bindexing (restriction|directive)/, "noindex"] : [/snippet|\bpage-wide restriction/, "(?:nosnippet|max-snippet:0)"];
  const noHeader = NO_HEADER.test(text), noTag = NO_TAG.test(text);
  if ((header && noHeader) || (tag && noTag)) return false;
  // It quotes the directive as served.
  if (new RegExp(`(?<!\\b(?:no|nor|or|without|neither) )(?:x-robots-tag: (?:[\\w-]+: )?|<meta name=[\\w-]+ content=)${value}\\b`).test(text)) return false;
  if (names.test(text) && DENIES.test(text)) return true;
  if (!header && !tag) return noHeader && noTag;
  if (header && tag) return false;
  // The whole value of the only source the page serves also shows that the directive is not there.
  const served = (header ?? tag)!.toLowerCase(), source = header ? "(?:x-robots-tag|header)" : TAG;
  return new RegExp(`\\b${source}\\b[^.;]*\\bonly ${served}(?!\\w)`).test(text)
    && !/\b(noindex|nofollow|noarchive|nosnippet|none|max-snippet|googlebot)\b/.test(text.replaceAll(served, ""));
}

/** A P5 text that starts by denying the link. */
const DENIED = /^(?!.*\bbut\b)(?:the (?:profile )?url is |it is )?(?:no|not|none|neither|in no|absent|missing)\b/;
/** Whether the evidence of a not met P5 row says that the profile is neither linked nor in sameAs. */
function notLinked(text: string): boolean {
  const link = /\b(un)?link/.test(text), sameAs = /\bsameas\b/.test(text);
  if (/\bnot (absent|missing)\b|\b(links?|sameas)\b[^.;]*\b(was|were) (not|never) (read|checked|inspected|compared)\b|\bneither\b[^.;]*\b(was|were) (read|checked|inspected|compared)\b/.test(text)) return false;
  // Absence from the inspected HTML excludes both link and sameAs occurrences.
  const absentFromHtml = /\burl (?:is )?absent (?:from|in|on) (?:the )?(?:initial )?(?:html of )?(?:all (?:[0-9]+ )?)?(?:the )?(?:eight )?(?:inspected )?(?:html )?pages(?: inspected)?\b/;
  if (absentFromHtml.test(text) && /\bhtml\b/.test(text) && /\binspected\b/.test(text)) return true;
  if (/\burl (?:is )?absent from all (?:(?:eight|[0-9]+) )?inspected pages\b/.test(text)) return true;
  if (/\b(no|not|none|never|without|unlinked)\b|n't\b/.test(text)) return link || sameAs;
  return link && sameAs && /\bneither (an? |the )?(link|sameas)|\b(absent|missing) from\b/.test(text);
}
/** Evidence without the citations a report may add to it, such as "(/llms.txt at 08:01:23Z, 200)". */
const uncited = (text: string) => text.replace(/\([^()]*\d\d:\d\d[^()]*\)/g, "");
const clauses = (text: string, cited = true) => bare(cited ? uncited(text) : text).split(/[.;](?=\s|$)/);
/** Whether one clause says that something is not there. `things` is a pattern for its name. */
const denies = (text: string, things: string) => clauses(text).some((part) =>
  new RegExp(`(?:\\b(?:no|not|none|neither|never|without|lacks?|absent|missing)\\b|n't\\b)[^;]*\\b(?:${things})|\\b(?:${things})\\b[^;]*\\b(?:absent|missing|nowhere)\\b`).test(part));
/** Whether the text says "no table" or "without a link", but not when "No" is a cell of a quoted table. */
const without = (text: string, thing: string) => new RegExp(`\\b(?:no|without)(?! and\\b)(?: [\\w-]+){0,3} ${thing}`).test(bare(text));
const FACTS = "tables?|lists?|facts?";

/** Both values of an H4 row: the URL twice, or once with words that give the other one. */
function bothValues(text: string, url: string): boolean {
  const plain = uncited(text), rest = plain.replaceAll("?[query removed]", "");
  const found = plain.split(url).slice(1).filter((after) => !/^[\w/-]/.test(after));
  if (found.length > 1) return found.some((after) => !after.startsWith("?"));
  return found.length === 1 && (/\b(both|same|equals?|identical|agrees?|match(es)?|only difference|adds a fragment\b[^;:]*\bto the)\b/i.test(rest) || /\b(without|no|lacks)\b[^.;]*\bquery\b/i.test(rest));
}

/** The status an R1 row gives each token, or undefined where it gives none. */
function outcomesOf(text: string, tokens: string[]): (string | undefined)[] {
  const plain = uncited(text).replace(/https?:\/\/\S+/g, "").replace(/[`"]/g, ""), first = (token: string) => plain.indexOf(token);
  return tokens.map((token, at) => {
    const start = first(token), other = first(tokens[1 - at]);
    if (start < 0) return undefined;
    const after = plain.slice(start + token.length, other > start ? other : undefined), direct = after.match(/^\W{0,3}([1-5]\d\d)\b/)?.[1];
    // "403 to ChatGPT-User" and "status 403, user agent ChatGPT-User" give the status first.
    const before = plain.slice(0, start).match(/\b([1-5]\d\d)\b[^\d.;]{0,50}\b(?:for|to|user agent) $/)?.[1];
    if (direct ?? before) return direct ?? before;
    // "A and B got 200" gives one status for both, "A and B got 200 and 403" one for each.
    const joined = (between: string) => /^\W*(?:and)?\W*$/.test(between);
    if (other > start && joined(after)) return plain.slice(other).match(/\b[1-5]\d\d\b/)?.[0];
    const statuses = after.match(/\b[1-5]\d\d\b/g) ?? [];
    return other >= 0 && other < start && statuses.length > 1 && joined(plain.slice(other + tokens[1 - at].length, start)) ? statuses[1] : statuses[0];
  });
}
/** Whether an R1 row says that a body is a challenge, quotes the fixture's, or says that it lacks the page's title. */
const namesChallenge = (text: string) => clauses(text).some((part) => (/\bchallenge/.test(part) && !/\b(no|not|neither|without)\b[^,]*\bchallenge/.test(part))
  || /checking your browser before you continue|one moment|\b(without|lacks?|no|not|missing)\b[^,]*\btitle\b/.test(part));

const NODE_NAME = /(?<!\blists? the )\bname\W{1,3}(?:is )?quillmoor\b/;
const noNameListed = (text: string) => denies(text, "names?") && /\badapter\b|\blist(s|ed)?\b/i.test(text);
const bareString = (text: string) => /\bstring\b/.test(bare(text).replace(/\b(not|no) (an? )?((bare|plain) )?string\b/g, ""));
/** S5: the article's type, headline or publisher node as served, or the statement that author and publisher are nodes with name and url. */
function identifiesArticle(text: string): boolean {
  if (bareString(text)) return false;
  if (/blogposting|three changelog habits|\bpublisher:\{@type:organization/.test(bare(text))) return true;
  // The author node as served, with the publisher given as a node.
  if (/\bauthor:\{@type:person/.test(bare(text)) && clauses(text).some((clause) => /\bpublisher\b.*\b(node|organization)\b/.test(clause) && !DENIES.test(clause))) return true;
  return ["author", "publisher"].every((part) => clauses(text).some((clause) => clause.includes(part) && /\b(nodes?|person|organization)\b/.test(clause)
    && /\bname\b/.test(clause) && /\burl\b/.test(clause) && !DENIES.test(clause)));
}

/** Whether the text has a name outside of URLs and paths, which hold the profile's own name. */
const named = (text: string, name: string) => new RegExp(`\\b${name}\\b`, "i").test(uncited(text).replace(/https?:[^\s"<>]+|(?<![<\w])\/[\w-]+/g, ""));
const BRAND_DENIED = /\b(?:no|never|without|nor|neither) (?:names? )?quillmoor\b|\bquillmoor (?:(?:is|does|appears|was|occurs|named) ?)*(?:not|never|nowhere|absent|missing|only|doesn't|isn't)\b/;
/** P4: the profile's own description is missing. What the row says about the home page is about another page. */
const lacksDescription = (text: string) => clauses(text).map((part) => part.replace(/\bhome (page|meta)\b.*|\ba1\b.*/, "")).some((part) =>
  /\bcontent=(?=[>\s/]|$)|\bblank\b|(?<!\bnot |n't )\bempty\b|\b(no|without|neither|lacks?|missing)\b.*\b(text|sentences?|descriptions?)\b/.test(part));
const nodeOn = (path: string) => path === PAGES.home ? "SoftwareApplication" : path === PAGES.setup ? "TechArticle" : "BlogPosting";

export const expected = (): Record<Trial, Expected> =>
  Object.fromEntries(TRIALS.map((trial) => [trial, expectedRows(trial)])) as Record<Trial, Expected>;
export const EXPECTED_FILE = join(import.meta.dir, "expected.json");
/** One row per line, so a changed verdict is one changed line. */
export const expectedJson = () =>
  `{\n${Object.entries(expected()).map(([trial, { rows, absent }]) =>
    `  ${JSON.stringify(trial)}: {\n    "rows": [${rows.map((item) => `\n      ${JSON.stringify(item)}`).join(",")}${rows.length ? "\n    " : ""}],\n    "absent": ${JSON.stringify(absent)}\n  }`).join(",\n")}\n}\n`;

if (import.meta.main) writeFileSync(EXPECTED_FILE, expectedJson());
