# vh-adlc website

The landing page at `/` follows the VH & Co product landing template (its tokens, type scale,
notebook reveal, lit-dot backgrounds and section order). The user documentation under `/docs` is
built from the repository's [docs/](../docs) folder with [vhcopress](https://github.com/vhco-pro/vhcopress)
and served from Cloudflare Workers Static Assets.

## What gets published

[scripts/docs-content.mjs](scripts/docs-content.mjs) decides. The site publishes
`docs/README.md` and the `get-started`, `concepts`, `user-guides`, `reference`, `security`, `comparisons`
and `assets` folders. Maintainer material (`internal`, `specs`, `history`, `research`) stays in
the repository. A link to anything that is not published, such as a feature document or a file
under `plugins/`, is rewritten to the file on GitHub at `main`.

To publish a new top-level folder, add it to `publishedFolders` and to the test beside it.

## Commands

Run these from `site/` with Bun 1.4.5.

| Command | What it does |
| --- | --- |
| `bun install --frozen-lockfile` | Installs the locked dependencies, including Wrangler. |
| `bun run dev` | Builds the docs collection and starts the Vite dev server. |
| `bun run build` | Builds the docs collection, type-checks and writes the site to `dist/`. |
| `bun run preview` | Serves `dist/` at `http://127.0.0.1:4173`. Ready when that URL answers. |
| `bun test scripts` | Tests the content filter and link rewriting. |
| `bun run verify` | Builds, then runs the Playwright checks against the preview server. |

The browser checks start their own preview server on port 4173; set `SITE_PORT` when that port is
taken.

`bun run verify` is the verification path. It needs the Playwright browsers once per machine:
`bunx playwright install chromium firefox`. The checks run in Chromium and Firefox at a desktop
size and a phone size. They cover the landing page, the notebook reveal (initial, midpoint, open,
release and reverse, with every session line on the screen), the status illustration's switch,
the section navigation and the phone menu, reduced motion, phone legibility, the docs index, a deep link after reload,
rewritten links, unpublished pages and the docs theme switch. The site has no account or backend,
so the repository's `docs/` folder is its fixture.

To capture review screenshots at twice the pixel density:

```sh
SCREENSHOT_DIR=/tmp/vh-adlc-site-shots bunx playwright test e2e/screenshots.spec.ts
```

After a deployment, `./scripts/smoke.sh <site-url>` checks the landing page, a deep docs link,
the generated index and the security headers. `SITE_URL=<site-url> bunx playwright test` runs the
browser checks against the deployed origin.

## Deployment

[.github/workflows/docs-site.yml](../.github/workflows/docs-site.yml) runs the checks on pull
requests and on pushes to `main` that touch `docs/`, `site/` or the workflow. After the checks
pass on `main`, it deploys with the official Wrangler action and runs the smoke check. Pull
requests get no preview deployment.

The deployment needs this, set up once by a repository administrator:

- A GitHub environment named `cloudflare-static-production`, with deployments limited to `main`.
- In that environment, the secret `CLOUDFLARE_API_TOKEN`: a Cloudflare API token that can deploy
  Workers and manage Workers custom domains on the account and zone.
- In that environment, the variables `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_SITE_URL` (for
  example `https://vh-adlc.vhco.pro`).
- The hostname in [wrangler.toml](wrangler.toml), `vh-adlc.vhco.pro`, on a zone in that account.
  Change `routes` there if the site should live elsewhere.

`wrangler.toml` serves `dist/` with single-page fallback, so deep links such as
`/docs/get-started/installation` load the application. [public/_headers](public/_headers) sets
the content security policy and other response headers.
