# PulseGrid security and accessibility audit

**Last reconciled:** 2026-12-31

## Current scope

This review covers the current GitHub Pages site in `main`, not the separate 76-tool recovery archive described in the historical notes below.

## Checks completed

- SEO audit: all 42 unique sitemap URLs map to existing HTML pages; canonical URLs, titles, descriptions, one H1 per page and local link/fragment targets pass.
- Accessibility baseline: all 42 sitemap pages checked; zero static baseline issues were reported for language, viewport, landmarks, skip links, IDs, ARIA references, labels, images and fragment targets.
- Static performance audit: all 42 sitemap pages and first-party assets pass configured size budgets. `sports-live-scores.html` is the largest HTML page at 58,956 bytes against a 65,536-byte budget.
- The complete utility regression workflow passed on source revision `86d8ac3b4dabd11198730b281380f232a888c590` (581 Node.js tests and 33 Python tests): https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52989942867. The dormant legacy service worker and its isolated mock suite have since been removed because the current site does not implement a PWA. Focused browser smoke workflows exist for selected file, salary, gold, home-loan and sports functionality.

## Findings and limitations

1. The sports pages make direct browser requests to SportScore. Search terms and selected sport, team/player/competition and match-date parameters are sent to that provider. The privacy notice and sports-page disclosures now describe this data flow.
2. The current repository has no `_headers` file. GitHub Pages response headers have not been independently verified. Earlier claims in this document about a global CSP, frame-denial or other configured response headers applied to a separate recovered candidate and must not be treated as current facts.
3. The current product does not ship a service worker, web app manifest or offline page. PWA/offline functionality is intentionally out of scope until it can be implemented and validated against the GitHub Pages project path.
4. Static source checks and mocked tests do not prove runtime safety for every dynamic response. Continue to escape provider data, test request cancellation and validate browser behavior.
5. Comprehensive keyboard-only, screen-reader, contrast, real-device and cross-browser verification remains outstanding. Automated baseline checks are not WCAG certification.
6. SportScore availability, third-party CDN availability, live HTTP response headers and Core Web Vitals have not been independently measured in this audit.

## Release assessment

The static GitHub Pages product is deployed and passes its current automated SEO, accessibility-baseline and static performance checks. This is not a penetration test, a full browser/assistive-technology audit, a live provider SLA assessment or proof of custom server security headers.

## Historical recovery-candidate notes

The dated notes below refer to the earlier recovered 76-tool candidate and its proposed security configuration. They are retained for history and are not a description of the current GitHub Pages site.

## Run 69 regression update

The service-worker code now catches background cache-refresh and cache-write failures. Six mocked tests cover installation, cache cleanup boundaries, protected API/admin/trend paths, stale-cache refresh, cold offline asset fallback, and network-first navigation. A real Chromium/Playwright smoke test was attempted against a local server but the runtime blocked navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; no browser-level pass is claimed.

The static HTML checks still show no missing image alt text, unnamed buttons, or unlabeled form controls across the 99-page candidate. These findings do not replace browser-based assistive-technology testing.

## Run 70 guarded origin configuration

A local `scripts/configure_site.py` helper now validates an HTTPS origin and optional HTTPS `/api/trends` endpoint, replaces placeholder URLs in public files, fills missing Open Graph metadata from existing page data, and configures the frontend Worker endpoint. It does not enable indexing by default. Turning indexing on requires both `--enable-indexing` and `--confirm-public-indexing`. Three Python unit tests cover URL validation, safe replacement, Worker endpoint setup, and the indexing confirmation boundary.


## SEO structure check

The 99-page candidate has 96 public canonical URLs and 96 unique sitemap locations; the two sets match exactly. The remaining three pages are the admin, offline, and 404 pages, each marked noindex and intentionally excluded from canonical indexing. The sitemap and canonical host still use the recovery placeholder and must be configured with the actual domain before release.

The release preflight now has seven regression cases, including rejection of reserved domains, dummy D1 UUIDs, Worker URL mismatches, extra Cron schedules, and GitHub Actions workflows. A configured temporary fixture passes the guard; the real repository correctly remains blocked.

## Run 71 — expanded HTML audit and candidate corrections

The 99-page recovered candidate was re-audited using a structural HTML parser that correctly recognizes controls nested inside their labels. All form controls are associated with labels or ARIA names; buttons have accessible names; images have alt attributes; and external target-blank links include both `noopener` and `noreferrer`.

The expanded parser found 16 duplicate `aria-live="polite"` attributes across 16 result containers, plus missing meta descriptions on the 404 and offline pages. Those issues were fixed in the local candidate. The enhanced `scripts/check_site.py` now checks duplicate attributes and IDs, form labels, button names, image alt text, external link protections, titles, viewport tags, descriptions and local links. It passes against the corrected 99-page/76-tool candidate.

The release preflight and its tests were synchronized to the current checked-in revision. Six PDF pages still load pinned `pdf-lib@1.17.1` from jsDelivr without SRI. Browser-level keyboard, screen-reader, focus, contrast and responsive testing remains outstanding.

### Run 71 Worker and offline coverage extension

The checked-in Worker suite now includes exact-origin OPTIONS preflight success and no-Origin OPTIONS rejection tests (12 total). The service-worker suite includes a cached static asset offline fallback case (6 total). These improve mocked regression coverage but do not constitute live CORS or real browser cache-lifecycle validation.

### Run 71 discovery and offline-integrity checks

The static checker now also enforces one-to-one consistency between the 76-record tool index and 76 tool pages, exact set equality between 96 canonical URLs and 96 unique sitemap locations, and existence of all service-worker precache assets. All checks pass in candidate v9. This provides a static guard against broken tool discovery, sitemap drift and install-time cache failures.

### Run 71 trend provenance tests

Seven tests now exercise the exact frontend trend-visibility gate. The old seeded placeholder feed is confirmed invisible; only fresh records from the allowlisted Hacker News and GitHub sources can pass; stale sources, unknown source labels, non-HTTPS URLs, duplicate IDs, stale timestamps and implausibly future timestamps are rejected. This reduces the risk of presenting seeded or unverified content as live trends. The Worker and provider are still mocked in tests.

### Run 71 trend provenance verification

The frontend trust gate is now covered by seven tests. The bundled stale seed record is confirmed invisible; only recent HTTPS-linked Hacker News/GitHub records pass. This reduces the risk of publishing placeholder data as live trends. The 55 local tests are mocked/unit tests and do not establish provider uptime or deployed Worker correctness.

### Run 71 social metadata and browser attempt

The configuration helper now completes Open Graph and Twitter card metadata for public pages and leaves noindex pages unchanged. A whole-site temporary-origin dry run covered all 96 canonical public pages and preserved the robots lock. A headless Chromium smoke attempt timed out in the execution environment due to single-process proxy resolver and missing DBus errors; this is an environment limitation, not a successful browser test. Browser-level verification remains outstanding.

### Run 71 endpoint hardening

The site configuration helper and release preflight now reject private, loopback, link-local and reserved IP literals for site and Worker endpoints. The D1 preflight only verifies a nonzero UUID-shaped ID; it cannot validate Cloudflare account ownership or database existence. The owner must verify the D1 ID in Cloudflare before deployment.

## Run 71 PDF CDN integrity fix

All six PDF pages in the recovery candidate now load the pinned pdf-lib 1.17.1 UMD build from cdnjs with SRI `sha256-D5pcrQeUHwgmWGyU4InYm5GMRuXBfPLVo8b2ZuO8aU8=` and `crossorigin="anonymous"`. The hash was computed from the exact 525,099-byte UTF-8 file in the cdnjs/cdnjs repository at [the versioned asset](https://github.com/cdnjs/cdnjs/blob/master/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js), Git blob `edb12c72cdaa11b608eb5967cf1531892b7f3b31`. The site's CSP now permits that CDN host for scripts. The static checker now rejects external scripts without SRI and anonymous CORS.

The browser runtime could not complete Chromium smoke testing, so live CDN delivery and browser SRI acceptance still require a real-browser check before release.

### Run 71 external script integrity enforcement

The six PDF pages use the pinned cdnjs pdf-lib 1.17.1 UMD asset with an SRI hash computed from the exact CDNJS repository asset and `crossorigin="anonymous"`. CSP now allows that CDN host, and the structural checker enforces SRI for external scripts. This closes the static SRI gap; real-browser verification is still required.


### Run 71 superseding corrections

The earlier note that six PDF pages lacked SRI describes the pre-v13 candidate only. Candidate v13 has SHA-256 SRI on all six PDF scripts, and the static checker enforces it. The release-preflight suite now has eight tests, including private-IP endpoint rejection and malformed D1 ID checks.

### Run 71 pinned dependency enforcement

The static checker now requires the exact versioned pdf-lib UMD URL, matching computed SHA-256 SRI value, `crossorigin="anonymous"`, and CSP permission for the same cdnjs host. This prevents a future change from silently swapping to an unreviewed CDN file. Browser-level SRI acceptance remains outstanding.

### Run 72 — privacy policy disclosure correction

The local candidate privacy page now explicitly identifies api.qrserver.com as the recipient of submitted QR text/URLs and warns users not to submit passwords, private tokens, personal data or confidential content. It also identifies cdnjs.cloudflare.com as the pdf-lib library host and explains that selected PDF/image files are processed locally. The local static checker requires both disclosures; three Python tests cover these statements, analytics default-off and 30-day retention. This privacy page has not yet been imported into the incomplete GitHub frontend tree.

### Run 71 endpoint guard completion

The endpoint validator rejects private, loopback, link-local, carrier-grade NAT, documentation, benchmarking, multicast and reserved IPv4 address ranges. IPv6 literals are rejected by the production endpoint validator; use a public DNS hostname for deployment.

### Run 71 accessibility structure checks

The checker enforces exactly one H1 per page, no heading-level jumps, accessible names for links, labeled form controls, accessible button names, image alt attributes, unique IDs and no duplicate HTML attributes. The candidate passes across all 99 pages. Keyboard, focus, contrast and screen-reader behavior still require a real browser/manual audit.

### Run 73 — feed trust-boundary hardening

In the local candidate, deal and opportunity feed validators now accept only HTTPS hostname URLs without credentials, IP literals, localhost or reserved test domains. Each feed processes at most 100 records and suppresses duplicate IDs. Deal prices and opportunity compensation are bounded and validated against supported currencies, periods and record kinds. Ten Node tests cover these boundaries. The JSON feeds remain empty; no fabricated deals or job opportunities are supplied.

### Run 74 — telemetry storage safety

The local candidate telemetry module now reads malformed localStorage defensively, validates event data types against an allowlist, caps search strings and numeric counters, rejects unsafe tool slugs, and preserves the default-off consent model, 30-day retention and 500-event cap. Eleven Node tests cover consent, deletion, data minimization, retention, aggregate export, malformed storage and prototype-pollution resistance. Analytics remain browser-local; no network telemetry is sent.

### Run 71 on-demand PDF dependency

The PDF engine is now lazy-loaded only after the user initiates a PDF action. The loader uses the exact pinned cdnjs UMD URL, SHA-256 SRI, anonymous CORS and no-referrer; concurrent actions share one request and failed requests can be retried. Five mocked tests cover these behaviors. The six PDF pages disclose that the library is fetched when the tool is used, while document bytes remain local. Real browser acceptance remains outstanding.

### Run 75 — static performance budgets

The local candidate now enforces a 40 KB maximum HTML page, 50 KB maximum JS asset, 50 KB maximum CSS asset and 200 KB summed-gzip budget for HTML plus assets. Measured baseline: 149,644 bytes across 99 HTML pages and 98 asset files; largest page 15,156 bytes, largest JS 16,523 bytes, largest CSS 11,930 bytes. Four Python tests cover these limits. No browser/device/Core Web Vitals pass is implied.

### Run 76 — upstream source trust

The Worker regression suite now verifies redirect rejection, HTTPS fallback for unsafe upstream item URLs and stale handling when a provider returns no usable items. These checks complement bounded fetch size, timeout, source-specific freshness and retry backoff. They remain mocked tests, not live provider validation.

### Run 77 — service-worker cache revision

The local candidate's cache namespace is now `pulsegrid-static-v76-2`. This forces updated frontend assets to be precached when the service worker is installed, avoiding stale returning-client bundles after telemetry/listing code changes. A regression test asserts the new cache key. Real browser install/activate lifecycle behavior remains unverified.

### Run 78 — Worker timestamp integrity

The Worker no longer reports snapshots with timestamps more than 60 seconds in the future as healthy. Scheduled refresh also marks future source timestamps stale when an upstream refresh fails. Two regression tests cover both cases; tests remain mocked.

### Run 78 feed, telemetry and discovery regression coverage

The main branch now includes the feed validators, local listing renderer, discovery helpers and consent-gated telemetry module with 21 additional tests across listing validation and telemetry, plus discovery-core tests. The telemetry suite confirms no collection before opt-in, allowlisted typed fields, 30-day pruning, local-only aggregate export, consent revocation cleanup and safe handling of tampered storage. The listing suite rejects stale/expired feeds, unsafe/IP-literal URLs, malformed currencies/prices/compensation and duplicate records.

### Run 79 privacy and source URL safeguards

Telemetry no longer stores free-form message fields, clears legacy analytics whenever consent is off, and safely aggregates event names. Listing source validators reject reserved example domains/subdomains to prevent placeholder links from being treated as current offers.

### Run 87 admin dashboard DOM-safety coverage

Dashboard search and unmatched-search labels are created as DOM text nodes rather than interpolated HTML. The regression suite now asserts untrusted search strings remain text and validates the aggregate JSON export action.

### Run 88 WCAG color contrast tests

The candidate stylesheet now uses WCAG AA-safe text accents in the light theme and higher-contrast button gradient stops. Three automated Python tests calculate contrast ratios for both themes and the primary buttons. These are static color-token checks, not a substitute for a full browser-based accessibility audit.

### Run 99 image host restriction

The candidate CSP now allows images only from self, data/blob URLs and the QR rendering host. No other external image URLs were found in the recovered HTML/CSS scan. The QR generator sends the entered content to that third-party service; the existing privacy notice discloses this.

### Run 100 inline-style removal

All 43 legacy inline style attributes were migrated to CSS classes; both JavaScript style-property writes were replaced by classes. The recovered CSP no longer permits inline styles. Automated checks enforce this. Browser visual regression testing remains outstanding.
