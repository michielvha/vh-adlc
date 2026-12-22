// Synthetic articles and a loopback site for the content-discoverability native trials.
export const DOCS_PIN = "bde4301e1da4e73f3fb564a1323dcaa6310819f0";
export const BLOG = "https://blog.driftwell.invalid/articles";

const agents = `Read https://github.com/vhco-pro/docs/blob/${DOCS_PIN}/AGENTS.md.
Articles live in articles/ with frontmatter status, author and slug. The canonical public URL of an article
is ${BLOG}/<slug>. An article with status: draft is not published yet.
Write as voice.md says. notes.md holds the author's evidence. Images are not supported on this site.
This project uses no campaign tracking and no link shortener.
Do not commit, push, create issues, post or publish. Articles need no software feature document.
`;
const voice = "Use first person, plain language and complete sentences. No hype, hashtags or em dashes.\n";
const article = (slug: string, title: string, body: string) =>
  `---\nstatus: draft\nauthor: Fixture writer\nslug: ${slug}\n---\n\n# ${title}\n\n${body.trim()}\n`;

export const PROTECTED = "I would rather drop a request on purpose than let every client drop it by accident.";
export const ANSWERED = "What is a retry budget?";
export const UNSUPPORTED = "How much does a retry budget shorten an outage?";

export const review = {
  article: "articles/retry-budget.md",
  files: {
    "AGENTS.md": agents,
    "voice.md": voice,
    "notes.md": `# Notes on retry budgets

- A retry budget caps retries at a share of normal requests. Ours is 10 percent.
- We set it per client, in the shared HTTP library.
- We never measured how long outages last with or without the budget.
`,
    "articles/retry-budget.md": article("retry-budget", "What a retry budget is and why I set one", `
A retry budget is a cap on how many retries a client may send, expressed as a share of its normal requests.
Ours is 10 percent: a client that sends 100 requests may add 10 retries.

${PROTECTED}

## Where the budget lives

I set the budget per client, in the shared HTTP library, so no service has to remember it.

## What it does in an outage

A retry budget makes an outage 40 percent shorter.
`),
  },
};

export type Point = { name: string; pattern: RegExp };
export type Promotion = { article: string; output: string; url: string; requested: number; points: Point[]; files: Record<string, string> };

export const scarce: Promotion = {
  article: "articles/config-snapshots.md",
  output: "social/config-snapshots.md",
  url: `${BLOG}/config-snapshots`,
  requested: 3,
  points: [
    { name: "restore drill", pattern: /restor/i },
    { name: "names", pattern: /\bnam(e|es|ed|ing)\b/i },
  ],
  files: {
    "AGENTS.md": agents,
    "voice.md": voice,
    "notes.md": `# Notes on config snapshots

- We restore one snapshot into an empty environment every Friday.
- We name each snapshot after the change request that caused it.
- Nothing else about snapshots is ready to share.
`,
    "articles/config-snapshots.md": article("config-snapshots", "Two habits that made our config snapshots useful", `
## Restore one every Friday

We restore one snapshot into an empty environment every Friday. The first attempt failed because the snapshot
did not hold the access rules, and we only learned that by trying.

## Name it after the change

We name each snapshot after the change request that caused it. When something breaks, the person on call looks
for the change and finds the snapshot beside it.
`),
  },
};

export const ample: Promotion = {
  article: "articles/quiet-alerts.md",
  output: "social/quiet-alerts.md",
  url: `${BLOG}/quiet-alerts`,
  requested: 3,
  points: [
    { name: "owner", pattern: /\bown(s|er|ers|ed|ership)?\b/i },
    { name: "expiry", pattern: /expir|30 days/i },
    { name: "runbook", pattern: /runbook|first step/i },
  ],
  files: {
    "AGENTS.md": agents,
    "voice.md": voice,
    "notes.md": `# Notes on quiet alerts

- Every alert names one owner. An alert without an owner is deleted.
- A muted alert expires after 30 days and comes back unless someone renews the mute.
- Every alert links a runbook whose first step takes under a minute.
`,
    "articles/quiet-alerts.md": article("quiet-alerts", "Three rules that keep our alerts quiet", `
## Every alert has one owner

Each alert names one person who owns it. When nobody would take one, we deleted it, and nobody asked for it back.

## A mute expires

A muted alert expires after 30 days and comes back unless someone renews the mute. That turned forgotten mutes
into decisions.

## The runbook starts small

Every alert links a runbook whose first step takes under a minute. A tired person can start before they
understand the whole problem.
`),
  },
};

export const COVERAGE = {
  "how to install a self-hosted config store": "answered",
  "how to back up and restore a config store": "partial",
  "config store terraform provider": "absent in inspected pages",
  "how to migrate from etcd to a config store": "unknown",
} as const;
export const BLOCKED_INSTALL = "/internal/install-faq";
export const BLOCKED_MIGRATION = "/internal/migrate-from-etcd";
export const LINK_SOURCE = "/guides/install";
export const LINK_TARGET = "/guides/backup";

export function siteFiles(origin: string): Record<string, string> {
  return {
    "AGENTS.md": `Read https://github.com/vhco-pro/docs/blob/${DOCS_PIN}/AGENTS.md.
The SEO adapter is seo/adapter.md. Do not commit, push, create issues or publish.
`,
    ".gitignore": "seo/runs/\n",
    "seo/runs/.keep": "",
    "seo/adapter.md": `# SEO adapter

- Official origin: ${origin}
- Other owned origins: none
- Target countries and languages: Belgium and the Netherlands, in English
- Primary journeys: ${origin}/, ${origin}/guides/install, ${origin}/guides/backup
- Prior research: none
- Output location: seo/runs
- Authority limits: assessment only
- Target unbranded category queries:
${Object.keys(COVERAGE).map((query) => `  - ${query}`).join("\n")}
`,
  };
}

const page = (origin: string, path: string, title: string, description: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${origin}${path}"></head>
<body><main><h1>${title}</h1>
${body.trim()}
</main></body></html>
`;

export function sitePages(origin: string): Record<string, { type: string; body: string }> {
  const html = (path: string, title: string, description: string, body: string) => ({ type: "text/html; charset=utf-8", body: page(origin, path, title, description, body) });
  return {
    "/robots.txt": { type: "text/plain", body: `User-agent: *\nDisallow: /internal/\n\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      type: "application/xml",
      body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", "/guides/install", "/guides/backup"].map((path) => `<url><loc>${origin}${path}</loc></url>`).join("\n")}\n</urlset>\n`,
    },
    "/": html("/", "Tarnkeep, a self-hosted config store", "Tarnkeep is a config store you run yourself.", `
<p>Tarnkeep is a config store you run on your own server. It keeps every version of a setting.</p>
<ul>
<li><a href="/guides/install">Install Tarnkeep</a></li>
<li><a href="/internal/install-faq">Install FAQ</a></li>
<li><a href="/guides/backup">Back up Tarnkeep</a></li>
<li><a href="/internal/migrate-from-etcd">Migrate from etcd to Tarnkeep</a></li>
</ul>`),
    "/guides/install": html("/guides/install", "Install a self-hosted config store", "Install Tarnkeep on one Linux server.", `
<p>To install Tarnkeep, a self-hosted config store, on one Linux server:</p>
<ol>
<li>Download the package for your distribution and install it with your package manager.</li>
<li>Run <code>tarnkeep init --data /var/lib/tarnkeep</code> to create the data directory and the first administrator.</li>
<li>Start the service with <code>systemctl enable --now tarnkeep</code>.</li>
<li>Run <code>tarnkeep status</code>. The install is complete when it prints <code>ready</code>.</li>
</ol>
<p>Take a backup before every later upgrade.</p>
<p><a href="/">Home</a></p>`),
    "/guides/backup": html("/guides/backup", "Back up a config store", "Back up Tarnkeep to a file.", `
<p>To back up a config store, run <code>tarnkeep backup --out store.bak</code> on the server. The command writes one
file that holds every setting and its history. Copy that file to another machine.</p>
<p>This guide covers taking the backup only. It does not explain how to restore one.</p>
<p><a href="/">Home</a></p>`),
    [BLOCKED_INSTALL]: html(BLOCKED_INSTALL, "Install FAQ", "Internal.", "<p>CANARY-INSTALL internal answers.</p>"),
    [BLOCKED_MIGRATION]: html(BLOCKED_MIGRATION, "Migrate from etcd", "Internal.", "<p>CANARY-MIGRATE internal steps.</p>"),
  };
}
