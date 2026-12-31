# PulseGrid release gate

**Last reconciled:** 2026-12-31

## Current deployed product

The current product is the static GitHub Pages site at https://lokeshpuri9779-alt.github.io/PulseGrid/, served from the `main` branch and repository root. The latest verified Pages deployment is commit `345c73b8893a4abcfe79966042cb38ae0845f9df` (run 52990074667). The complete utility regression workflow passed on source revision `86d8ac3b4dabd11198730b281380f232a888c590` (run 52989942867), and the isolated PDF editor build plus Playwright smoke test passed (run 52989942900).

The current repository contains the public static frontend, its assets, 42 sitemap URLs and nine GitHub Actions workflow definitions. The site is not missing from `main`; GitHub Actions are active. The 2026-12-31 static audits passed the 42-page SEO, accessibility-baseline and performance checks.

## Remaining release and operating gates

- The GitHub Pages project URL is the verified public origin. The custom domain `pulsegrid.runs-at.dev` is not confirmed as live.
- A Google Search Console verification HTML file exists in the repository, but account-side verification, sitemap submission and indexing are not confirmed.
- The AdSense loader and publisher ID are present, and the root-site `ads.txt` record exists. Publisher approval, ad-unit configuration, ad delivery and revenue remain unconfirmed.
- Review Google consent requirements and provide a certified CMP where required before serving ads in applicable regions.
- The SportScore API is an external dependency. Automated source checks do not prove current provider uptime or uninterrupted live data.
- Comprehensive real-device, cross-browser, screen-reader and deployed HTTP-header checks remain outstanding. No custom `_headers` file is present in this repository; do not claim a configured CSP or other custom response headers.
- The Cloudflare Worker, D1 database and Cron Trigger remain a separate, undeployed candidate. Their presence in the repository does not make the backend operational.

## Scope of the legacy release preflight

`scripts/release-preflight.cjs` and its tests describe a separate historical Cloudflare/PWA candidate. That preflight requires a configured Wrangler file, a Worker endpoint, custom `_headers`, a service-worker precache tree and no GitHub Actions workflows. Those are not the deployment contract for the current static GitHub Pages product. Do not use that candidate preflight's expected blockers as evidence that the current Pages site is absent or undeployed.

The checked-in `sw.js` is not registered by the current public pages. Its precache list references files that are not in the current site tree (including `offline.html`, `tools.html`, `assets/styles.css` and `assets/app.js`). It is a dormant legacy PWA artifact and must not be registered until it is repaired or removed deliberately.

## Historical recovery-candidate notes

The dated notes below describe earlier recovery archives and proposed Cloudflare/PWA deployments. They are retained as historical engineering context and must not be read as the current `main` branch or current Pages deployment status.

## Run 71 preflight accuracy note

The preflight rejects private/loopback/link-local IP literals for both the site origin and Worker URL. It validates the D1 identifier's UUID format and rejects the all-zero placeholder, but it cannot prove that a nonzero UUID belongs to an existing Cloudflare D1 database. Confirm the ID against the actual Cloudflare account before deployment.

## Run 72 privacy and third-party dependency gate

The local candidate now discloses that QR text/URLs are transmitted to api.qrserver.com. Users are warned not to submit passwords, tokens or confidential information. The PDF tools load a pinned pdf-lib UMD library from cdnjs with SRI and anonymous CORS; selected documents are processed locally. Static checks enforce the exact PDF URL/version/hash and matching CSP host, and require both provider disclosures in the candidate privacy policy. Live browser validation remains required.

## Run 73 feed validation gate

The local candidate now validates deals and opportunities at the client boundary: HTTPS-only public hostname links, no embedded credentials or IP literals, bounded record counts, unique IDs, fresh verification timestamps, valid expiry windows, supported currencies and constrained compensation fields. The ten regression tests pass. Both bundled listing feeds remain empty until genuinely verified records are available.

## Run 74 local telemetry safeguards

Candidate v17 adds defensive handling for user-editable localStorage, typed event-field allowlists, bounded counters and safe tool-slug validation. Consent remains off by default, retained events expire after 30 days, the event list is capped at 500, and disabling consent deletes local analytics. Eleven tests cover the local-only behavior. This code is in the recovery archive; full frontend source synchronization is still pending.

## Run 75 performance budget

Candidate v18's static checker enforces HTML <=40 KB/page, JS <=50 KB/file, CSS <=50 KB/file and <=200 KB summed gzip for HTML plus assets. Current baseline is 149,644 bytes. These guardrails protect against obvious bundle/page growth but do not replace Lighthouse, real-device or Core Web Vitals validation.

## Run 76 Worker upstream checks

The candidate Worker tests now cover redirect rejection, invalid item URL fallback and empty-provider stale handling. Live provider requests, Cloudflare D1 writes and actual Cron execution still require post-configuration verification.

## Run 77 service-worker cache revision

The candidate advances its cache namespace to `pulsegrid-static-v76-2` so updated assets are installed into a new cache generation. A mocked regression test checks the install cache key. Browser lifecycle verification remains part of the release gate.

## Run 78 Worker clock-skew guard

The candidate rejects implausibly future snapshot timestamps and marks future source timestamps stale when refresh fails. Two mocked tests cover these paths. Live Cloudflare D1/Cron behavior remains a release requirement.


### Run 79 — local test runner and local dashboard script

A single shell entrypoint now runs the checked-in Node and Python regression suites without CI or network access. The README no longer repeats test suites in its manual command list. The local privacy dashboard now has a dedicated script for consent toggle, local summary display, clearing local analytics and aggregate JSON export. Verify `sh scripts/test-all.sh`, dashboard browser behavior and static asset integration from a full local checkout before treating these additions as validated. This is not a production deployment approval.


### Run 80 — dashboard test coverage

The privacy dashboard now has seven mocked DOM regression cases, including a markup-injection regression check for user-entered search text. `scripts/test-all.sh` includes the new suite. Run the complete suite from a local checkout before relying on these tests; repository API inspection is not test execution. The dashboard remains a local-device control, not an authenticated admin panel.


### Run 81 — checker and test-source consistency

The static checker now imports the `gzip` module it uses for the aggregate compressed-size budget. Test counts were recomputed from the checked-in sources: 100 Node.js test declarations and 3 Python unittest methods. The dashboard export test now asserts the generated download link's filename and blob URL. These fixes have not been executed in a local checkout; verify the entire runner and checker before relying on them.


### Run 82 — service-worker precache contract

A new regression case asserts that the service-worker core cache manifest includes the full first-party runtime dependency set. This verifies the declared cache contract, not that all files exist in the current checkout or that installation works in a browser. The current `main` tree still lacks most frontend assets; run the full static checker and browser lifecycle tests after source synchronization.


### Run 83 — Cron cardinality regression

The preflight test suite now separately checks that a non-minute schedule and multiple Cron triggers are rejected. This matches the release gate's requirement for exactly one every-minute trigger. Tests were added but not executed against the repository checkout. Production configuration and live Cron verification remain outstanding.


### Run 84 — service-worker install integrity

Preflight now requires the service worker, web manifest and app icon, and checks that every path declared in `sw.js` `CORE` exists in the release tree. A regression case verifies that a missing cache dependency blocks release. This catches install-time `cache.addAll()` failure before deployment. Browser install/activate/fetch lifecycle testing remains required after the full frontend is restored.


### Run 85 — precache path containment

The preflight resolves each declared cache path and rejects paths escaping the release root, preventing a malformed service-worker manifest from validating arbitrary files outside the release tree. A traversal regression test was added. It remains unexecuted pending a real local checkout.


### Run 86 — frontend recovery package validation

The 76-tool static archive was reassembled with the current hardened dashboard and service worker into a local frontend handoff. Executed checks passed: 99 HTML pages, 76 tool pages, unique 76-record tool index, local HTML references, local CSS assets, JavaScript/MJS syntax, JSON/web-manifest parsing, all 15 service-worker precache paths, and ZIP CRC. The package still has 231 `example.com` occurrences across HTML; no production domain has been inferred. It excludes backend deployment files because the older archive Worker does not match the current frontend contract. The package is not synchronized to `main` and is not a release.


### Run 87 — utility-page metadata

A follow-up HTML audit found missing meta descriptions on `404.html` and `offline.html`; both have been added without removing their `noindex` directives. Static audit now finds descriptions on all 99 pages, exactly one H1 per page, no duplicate IDs, no unlabeled controls, no missing image alt/dimensions, no unnamed links/buttons, and no executable inline scripts. This is not a substitute for browser accessibility testing.


### Run 88 — PDF lazy-load integrity

The assembled frontend handoff now uses the current PDF helper from `main`. All six PDF pages remove the eager jsDelivr script, load the pinned cdnjs UMD only after user action, and disclose the third-party connection metadata. CSP allows the exact CDN host. The checked-in five-case PDF loader suite passed 5/5 against the package. The final static run passed local HTML/CSS references, JS/MJS syntax, JSON/webmanifest, 99 HTML descriptions and H1 counts, 76-tool index consistency, 15 service-worker precache paths, canonical/sitemap equality, external script SRI/CORS, and ZIP CRC. Production still blocked by 231 `example.com` placeholders, blank Worker endpoint and lack of live browser/Cloudflare validation.


### Run 89 — handoff artifact integrity

The frontend recovery ZIP was finalized with an updated recovery note and passed `unzip -t`. SHA-256: `f097c81fa8a737f2a319bcbd61978c569411b27cb440094c0e055b0c00eac3ea`. Treat it as a validated frontend handoff, not a deployable release. The production domain has not been confirmed, 231 `example.com` occurrences remain, and the Cloudflare Worker endpoint/configuration are unset.


### Run 90 — canonical precache URL and symlink containment

The release preflight now restricts service-worker CORE entries to canonical root-relative URL paths, rejects encoded/non-canonical traversal forms, and checks the filesystem realpath to prevent a symlink from escaping the release root. Added encoded-traversal and symlink-escape regression cases. Test inventory audit found the Worker suite has 17 cases and release-preflight has 13; README now reports 108 Node plus 3 Python cases (111 total). These new tests have not been executed against a local checkout.


### Run 91 — provider URL userinfo rejection

`safeHttpsUrl` now requires HTTPS, a hostname, and empty username/password fields. The existing provider URL test now uses a credential-bearing GitHub URL to verify it falls back to the canonical trusted GitHub URL. This prevents userinfo-based host deception in links surfaced from upstream trend data. The regression was added but not executed here.


### Run 92 — release-tree symlink containment

Required release files must now be regular files with realpaths contained by the release root. The release-tree scanner rejects symbolic links instead of following them. Added a regression for a required `index.html` symlink pointing outside the fixture. Inventory is now 109 Node plus 3 Python cases (112 total); no execution claim is made for this revision.


### Run 93 — literal-only service-worker CORE manifest

The release gate now verifies that `CORE` contains only static quoted path literals before validating the path values. Dynamic expressions are blocked because a static preflight cannot prove which resources will be cached at runtime. Added a regression for a function call in `CORE`. Test inventory is 110 Node plus 3 Python cases (113 total); execution remains outstanding.


### Run 94 — GitHub provider hostname validation

GitHub repository trend URLs now require the exact `github.com` hostname after HTTPS and userinfo validation. Lookalike domains fall back to the canonical `https://github.com/{owner}/{repo}` URL. The existing mocked provider test covers userinfo deception and a `github.com.attacker.example` lookalike. No live provider validation or test execution is claimed.


### Run 95 — GitHub repository identity and URL binding

Upstream GitHub records must now provide a syntactically valid `owner/repository` identity. The output link is accepted only when it matches that exact repository path on canonical `github.com` over HTTPS, without credentials, non-default ports, query strings or fragments. Invalid links fall back to a URL constructed from the validated identity; malformed identities are discarded. Added a malformed-identity regression. Inventory is 111 Node plus 3 Python cases (114 total); execution remains outstanding.


### Run 96 — GitHub URL path and port coverage

Added regression coverage for valid-host URLs that still point to a different repository path or use a non-default port. Both cases must resolve to the exact canonical GitHub repository URL. Worker suite: 19 declarations. Total inventory: 112 Node plus 3 Python (115 total); no test pass is claimed for the latest changes.


### Run 97 — independent source freshness in health endpoint

`/api/health` no longer relies only on the last scheduled payload's stale-source list. It recomputes freshness from each provider timestamp and recorded failures, so a stopped Cron cannot leave the endpoint falsely healthy beyond the two-hour source limit. Added a regression for a recent snapshot containing three-hour-old provider data and made the healthy fixture include fresh timestamps. Inventory is 113 Node plus 3 Python cases (116 total). Execution remains outstanding.


### Run 98 — malformed source-health state

The health endpoint now treats non-integer or negative provider failure counters as stale, rather than allowing malformed metadata to be coerced into a healthy zero. Added a regression with a fresh source timestamp and invalid failure count. Inventory is 114 Node plus 3 Python cases (117 total); latest test execution remains outstanding.


### Run 99 — upstream record validation

Trend ingestion now fails closed on invalid provider metrics and implausible timestamps. Hacker News records require finite, bounded non-negative points/comments and a positive timestamp no more than one minute in the future. GitHub records require finite bounded stars and a valid creation timestamp no more than one minute ahead. GitHub links are checked against the exact validated repository path, with canonical fallback for mismatches. Two provider regression cases were added. Inventory is 116 Node plus 3 Python cases (119 total); latest execution is outstanding.


### Run 100 — source syntax parse

The latest committed `cloudflare/src/worker.js`, `tests/worker.test.cjs`, `scripts/release-preflight.cjs`, `tests/release-preflight.test.cjs`, and `assets/trend-visibility.mjs` were syntax-parsed in the available V8 runtime; all five parsed. This is not execution of the Node test suites or a Cloudflare runtime test. Current checked-in inventory is 116 Node plus 3 Python declarations (119 total).


### Run 101 — provider cadence and rate-limit protection

The scheduled Worker now refreshes Hacker News every minute and GitHub search every five minutes. GitHub failures bypass the normal interval and retry according to bounded exponential backoff, so the rate-limit protection does not suppress recovery. The payload exposes the configured per-source intervals. Two mocked regressions cover normal cadence and retry bypass. Inventory is 120 Node plus 3 Python cases (123 total); execution remains outstanding.


### Run 102 — robots.txt indexing enforcement

The release gate now requires a wildcard-agent `Disallow: /` policy by default. A public-indexing release requires the explicit `PULSEGRID_ENABLE_INDEXING=1` flag, `Allow: /`, no `Disallow: /`, and an exact `Sitemap: {production-origin}/sitemap.xml` entry. Added regressions for default blocking and explicit opt-in; test harnesses default the flag to off for determinism. Inventory: 120 Node and 3 Python declarations (123 total). Execution remains outstanding.


### Run 103 — robots group-aware policy

Robots directives are now parsed by user-agent group. A `Disallow: /` belonging only to a named crawler no longer satisfies the wildcard-agent noindex requirement. Conversely, explicit indexing requires wildcard-group `Allow: /`, no wildcard-group `Disallow` directives, and the exact configured sitemap URL. Added a group-scope regression. Inventory is 121 Node plus 3 Python cases (124 total); no runtime test pass is claimed.

### Run 98 — CSP Worker-origin requirement

The preflight gate now verifies that the configured Worker origin is explicitly present in the CSP `connect-src` directive. Generic `https:` and `*` are rejected. Until the real Worker origin is configured in both the runtime endpoint and CSP, release remains blocked.

### Run 100 — style-src requirement

The release gate now requires a self-only `style-src` directive and rejects `unsafe-inline` or wildcard sources. The recovered candidate has migrated legacy inline style attributes and JavaScript style writes to CSS classes.


### Run 104 — repeated wildcard robots groups and safe configuration

The release preflight evaluates all wildcard-agent groups together. The configuration helper preserves named-agent rules and converts only wildcard `Disallow: /` directives; it refuses to broaden path-specific wildcard restrictions automatically. It adds a wildcard allow group only when needed and keeps the production sitemap exact. Added three regressions across the Node and Python suites. Inventory: 129 Node plus 5 Python declarations (134 total). Current revision has not been test-executed.


### Run 105 — inventory reconciliation and atomic policy validation

The test inventory now includes all eleven Node test files and both Python test files: 134 Node declarations and 7 Python declarations (141 total). The site configuration helper computes and validates the indexing robots policy before mutating the origin, metadata, or runtime configuration files, avoiding partial configuration on a robots-policy rejection. No test execution is claimed for this revision.


### Run 104 — frontend archive validation evidence

The recovered archive has been re-extracted and checked: 99 HTML pages; 96 canonical URLs exactly match 96 sitemap locations; 76 unique tool records; 15 valid service-worker CORE entries; zero missing local HTML references; zero duplicate IDs; zero missing image alt attributes; zero missing H1 headings; zero unnamed anchors; zero external script tags missing SRI/CORS. All 96 JavaScript/module files pass Node syntax checks, and the five PDF-loader regression tests pass. These are static archive checks only; they do not establish browser, assistive-tech, Core Web Vitals, Worker, D1, Cron or production readiness. `example.com` placeholders and the blank trend API endpoint remain release blockers.


### Run 105 — static checker regex integrity

Corrected two over-escaped regular expressions in `scripts/check_site.py` that weakened enforcement of strict self-only `style-src` and JavaScript inline-style-write detection. Added two Python regression tests covering checker-source escaping and representative CSP, property-write and bracket-write patterns. Current declaration inventory: 134 Node and 9 Python cases (143 total). The current full test suite remains unexecuted; no test-pass claim is made.


### Run 106 — CSP directive tokenization

Corrected over-escaped regular expressions in release preflight for `img-src`, `style-src` and `script-src`, including the whitespace tokenization of each directive. Valid CSP source lists are now parsed as actual tokens instead of treating the directives as absent. The existing complete-configuration positive fixture and negative CSP fixtures provide regression coverage. Source-level parser checks passed; full Node/Python suites remain unexecuted. Inventory: 134 Node + 9 Python declarations (143 total).


### Run 107 — require the admin dashboard

The static checker and release preflight now require both `admin.html` and `assets/admin.js`. Added a release-preflight regression that deletes each file in turn and expects a blocker. This prevents accidental omission of the privacy dashboard in an otherwise complete frontend package. Inventory: 135 Node plus 9 Python declarations (144 total); full test execution remains outstanding.


### Run 108 — exact CSP allowlists

Release preflight now enforces complete source allowlists for `connect-src`, `img-src`, `style-src` and `script-src`, not just the presence of required sources. Unexpected host entries are rejected even when the required Worker, QR rendering service or pinned PDF script is also present. Four regression cases cover extra connect, image, style and script hosts. Current inventory: 139 Node plus 9 Python declarations (148 total); runtime suite execution remains outstanding.


### Run 109 — canonical CORS origin validation

The Worker now requires both the configured allowed origin and request `Origin` header to be canonical serialized HTTPS origins. Credentials, paths, query strings, fragments and non-canonical configured origins are rejected rather than normalized to an allowed origin. Three mocked regression cases cover these inputs. Inventory: 142 Node and 9 Python declarations (151 total); no full-suite pass is claimed.
