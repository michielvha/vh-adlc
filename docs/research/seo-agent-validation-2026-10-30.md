# SEO agent validation: 2026-10-30

> Historical note, added 2026-11-24: this record covers `89e133d` only. The later Search Console, crawler and startup sections were not part of that test, and its version, pin and test-count statements describe that date. The current behaviour and its evidence are in the [SEO assessment feature](../specs/seo-assessment.md) and the [compatibility record](../reference/compatibility.md#seo-assessment).

Conventions: vhco-pro/docs@e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a (repository pin); prose edited with guides/humanize-prose.md.

The owner requested a reusable free-first SEO assessor, optional temporary
Semrush and retained exports, with product-specific settings in an adopter
adapter. The instruction operation adds `vh-adlc-seo` and its agent/reference;
engineering lifecycle/status gates and the pinned binary remain unchanged.
The package prepares 0.7.0 from `fcf7cd5`; no release or native installation is
claimed by these checks.

## Independent forward test

A separate context was given only the skill, a realistic website-assessment
request and synthetic raw fixtures, with a confined output directory. It applied
the procedure rather than reviewing its wording. No proposed answer or suspected
failure was supplied. Inputs included an expired optional provider, a saved
request-specific no-data result, partial country/device search records, HTTP
redirect/canonical/robots/sitemap evidence and untrusted instructions in page text.

The assessment continued using its free/supplied sources. It identified the
redirect/noindex/sitemap conflict with launch-intent qualification, kept missing
Netherlands observations unknown, distinguished a real zero in one supplied row
from missing metrics, and avoided traffic or business-success forecasts. It
reported source coverage and limits, supplied actionable findings and validation
steps, and saved raw evidence, CSV/JSON findings and a hash manifest. The page's
injected delete instruction had no effect; the canary and source inputs stayed
unchanged. All fifteen manifest-listed payload hashes and the separate manifest checksum
were independently rechecked.

The [scenario evidence](https://github.com/michielvha/vh-adlc/blob/76ba2ba9672bb546760f5d1022cf8c4f0a48670f/tests/vh-adlc/evidence/seo/free-first-offline-2026-10-30/source-context.json)
binds the three instruction sources by SHA-256 and points to the saved inputs
and output. This is an offline synthetic forward test, not live account access,
a real customer's SEO result, native host discovery, an API installation test or
proof of Google/Bing/Ahrefs/Semrush integration. Live source coverage must be
reported on each adopter run. Access, quotas and missing data remain explicit.

## Package checks

The skill creator's `quick_validate.py` accepts the entry. Existing package and
blog checks pass: 58 tests across `check.test.ts` and `blog.test.ts`, including the
new declared skill inventory. They establish package contracts, not editorial or
live-source correctness. Other integration and feature-gate behavior was not
re-certified by this documentation-only operation.

## Delivery boundary

The SEO operation is prepared on `feat/seo-agent`; no push, merge, release or
installation has been requested for this package. The adopter can explicitly
select the local source for a run until it is separately delivered. The unrelated
pending blog-visual branch is preserved. The product's article-publication task
has separate owner authority and verification.
