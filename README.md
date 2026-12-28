# PulseGrid

PulseGrid is intended to be a zero-cost-first utility and discovery website with browser-side tools, SEO guides, local personalization, and a Cloudflare Worker/D1 one-minute trend architecture.

## Repository status (2026-12-28)

**This repository is not currently deployable.** The checked-in tree contains two calculator scripts, the trend-visibility gate and hidden seed feed, the on-demand PDF engine loader and its regression tests, a candidate trend Worker with D1 schema/configuration template, an admin-page scaffold, a service worker, and project/readiness documentation. The complete static website is still absent from `main`. Recovered archives are local handoff artifacts, not a synchronized production source tree. See [docs/ARCHIVE-RECOVERY-AUDIT.md](docs/ARCHIVE-RECOVERY-AUDIT.md), [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md), and [docs/RELEASE-GATE.md](docs/RELEASE-GATE.md).

The checked-in test suites are local mocked/unit regression tests only: 20 calculator, 41 Worker, 5 PDF loader, 7 trend-visibility, 65 service-worker, 51 release-preflight, 10 listings-validation, 5 listings-UI, 12 telemetry/privacy, 9 discovery, and 7 admin-dashboard cases, plus 5 site-configuration, 6 inline-style/security-policy, and 6 D1 migration Python cases (249 total: 232 Node.js + 17 Python). They do not prove live Cloudflare, D1, Cron, provider, or browser lifecycle operation.

## Operating requirements

- No automatic GitHub Actions CI or scheduled GitHub Actions refreshes.
- Zero-cost-first Cloudflare Pages and Worker/D1 architecture; no paid upgrades without approval.
- Worker Cron Trigger is designed for one-minute checks; source-specific rate limits and backoff still apply.
- Production origin, Worker URL, D1 database and cron execution are not yet verified.
- Keep search indexing disabled until a public HTTPS deployment and production audit are complete.

## Local validation

Run the regression suites without CI or third-party dependencies:

```sh
sh scripts/test-all.sh
```

The runner executes all eleven checked-in Node.js suites and all three Python suites (site configuration, inline-style/security policy, and D1 migration constraints). Run the release gate separately when checking a candidate; it is expected to fail on the current incomplete repository:

```sh
node scripts/release-preflight.cjs
```

After the real domain and deployed Worker URL are confirmed, configure local source with `python scripts/configure_site.py --origin https://your-domain.tld --worker-url https://your-worker.workers.dev/api/trends`. This leaves indexing blocked. Enabling indexing requires both `--enable-indexing` and `--confirm-public-indexing`, and should wait until the public audit is complete. The release gate keeps indexing blocked by default; after the explicit audit/confirmation, set `PULSEGRID_ENABLE_INDEXING=1` only when `robots.txt` contains `User-agent: *`, `Allow: /`, and the exact production sitemap URL. The release preflight is expected to fail on the current incomplete repository. Test success does not authorize deployment.

## Run 71 recovery validation

The latest local candidate v7 includes the current Worker CPU guard, site configuration helper, release preflight and their test suites. The candidate passed 46 mocked/unit cases (20 calculator, 10 Worker, 6 service worker, 7 release preflight and 3 Python configuration tests), plus the 99-page/76-tool static checker. The release gate correctly remains blocked until actual production values and full Cloudflare configuration are supplied. See [issue #1](https://github.com/lokeshpuri9779-alt/PulseGrid/issues/1) for the complete frontend synchronization checklist.

### Current regression count

The checked-in regression suites now cover calculators, Worker routes and CORS, PDF loading, trend visibility, service-worker caching, release preflight, feed validation, local telemetry privacy, discovery ranking, and Python site configuration. Historical candidate v8 results below refer to that earlier test set and are not a validation claim for the current repository head.

### Historical recovery candidates

Candidate v9 and later ZIP validation results describe local handoff artifacts at the time they were built. They are not test results for the current `main` revision, and the complete frontend remains a local handoff package rather than a synchronized production source tree.

### Trend trust gate

Added seven tests for the frontend trend-visibility gate: stale seed data, trusted-source allowlisting, source freshness, stale-source suppression, HTTPS-only URLs, duplicate IDs and future timestamps. This protects users from seeing placeholder or unverified trends as live content.

The current trend feed is guarded by a trusted-source/freshness gate. The bundled October seed placeholder is intentionally hidden; only recent, HTTPS-linked records with source timestamps from the allowlisted providers can render.

### Candidate v10 — trend provenance

Candidate v10 supersedes v9 and passes 55/55 local cases: 20 calculator, 12 Worker, 7 trend-visibility, 6 service-worker, 7 release-preflight and 3 Python configuration tests. The static checker passes all 99 pages and 76 tools, including tool-index/page mapping, canonical/sitemap equality and service-worker precache dependencies.

SHA-256: `e3c775f94fbb12bf05043dab577a76ad6851722fde7b6f4e5ba39bc3480652e8`. The old seed trend record is confirmed hidden by the frontend gate.

### Candidate v11 — guarded social metadata

Candidate v11 supersedes v10. The site-configuration helper now completes missing Open Graph and Twitter card metadata from existing page content while preserving all noindex pages and keeping robots disallow-all by default. A temporary-origin integration check completed metadata for all 96 public pages without writing the preview domain into the handoff package.

Candidate v11 passes 55/55 local tests and the full static checker. SHA-256: `9561b64db77248e02a5f06684735db7f1bafd0e3568909f88fa0b8daad63a683`. Headless Chromium could not complete in this runtime; no browser pass is claimed.

### Candidate v12 — safer endpoint validation

Candidate v12 supersedes v11. It passes 56/56 local tests (53 Node and 3 Python), plus the expanded static checker. The site configurator and release gate now reject private/loopback/link-local IP addresses. The preflight validates D1 UUID shape but explicitly does not claim the database exists; that must be verified in Cloudflare.

SHA-256: `b1f09768e37d7bbce13915ff9c17f514fa9e49ba8ab860edab584e943c8c9306`.

The recovered candidate's six PDF tool pages now use a version-pinned pdf-lib UMD asset with SRI and anonymous CORS; the static checker enforces SRI on all external scripts.

### Candidate v13 — PDF supply-chain integrity

Candidate v13 supersedes v12. It passes 56/56 local tests and the expanded static checker. The six PDF pages now use the exact pinned cdnjs pdf-lib UMD asset with SHA-256 SRI; CSP permits only the required CDN host, and the checker enforces SRI for all external scripts.

SHA-256: `5382dc6628425413b93f09cd6b4deac564ae529b52772216da349b53a06f6362`. Browser-level SRI acceptance remains to be verified in a real browser.

### Candidate v14 — pinned CDN/SRI release check

Candidate v14 supersedes v13. It passes 56/56 local tests and the expanded static checker. The checker now pins the exact pdf-lib 1.17.1 CDN URL and SHA-256 integrity value, and verifies that CSP allows the same CDN host. This prevents silent dependency/version drift.

SHA-256: `b26edc8f471f20bc23872ffaecf9cdc0d3d1cfe4e734f93aa79fa5b7b0a5559a`.

### Candidate v15 — privacy transparency and SRI policy

The local recovery candidate v15 supersedes v14. It adds explicit privacy-policy disclosure that QR text/URLs are sent to api.qrserver.com, warns against submitting credentials or confidential content, and explains the PDF CDN connection while selected files remain browser-local. Three additional Python tests cover QR transmission, PDF CDN disclosure, analytics default-off and 30-day retention.

Candidate v15 passes 53 Node tests and 6 Python tests (59 total), the 99-page/76-tool static checker, JS/MJS syntax checks, JSON/webmanifest parsing, six external-script SRI checks and ZIP integrity. SHA-256: `1d6482ea075abe2a5016fff478a7a60b61ca86e25b8c62c31592c543c1f83c45`. The complete frontend is still a local handoff archive, not synchronized into `main`; browser and live Cloudflare checks remain outstanding.

### Candidate v16 — non-public IP rejection

Candidate v16 supersedes v14. The endpoint configurator and release gate now reject private, loopback, link-local, carrier-grade NAT, documentation, benchmarking, multicast and reserved IPv4 ranges. It passes 56/56 local tests, the full static checker and ZIP integrity.

SHA-256: `6f4c7ef2311c811dc551ab764d20b44847dc8ebb3992f530718b13ed1db39daf`.

### Candidate v17 — stronger accessibility checks

Candidate v17 supersedes v16. The static checker now enforces exactly one H1 per page, sequential heading levels, accessible names for links, form controls and buttons, image alt attributes, duplicate-ID/attribute detection, and external-script SRI/CSP policy. The 99-page/76-tool candidate passes with no findings. All 56 tests pass.

SHA-256: `bd495118143a80041010b4d9afe6614b7d0b66cb0f26b2933a267228df66b2a5`.

### Candidate v16 — verified deal and opportunity feed hardening

Candidate v16 supersedes v15. The local feed validators now reject HTTP, credentialed, localhost, reserved-domain and IP-literal links; cap processing at 100 records; remove duplicate IDs; and bound prices and compensation. Ten new Node tests cover valid/invalid records, source freshness, expiry, URL safety, duplicate suppression, record bounds, currencies, price ranges, job kinds and compensation fields.

Candidate v16 passes 63 Node tests plus 6 Python tests (69 total), the 99-page/76-tool static checker, JS/MJS syntax checks, JSON/webmanifest parsing, exact PDF SRI/CSP checks and ZIP integrity. SHA-256: `c8e70411bf87be2fa4ee3c086f1f2aa154d91840c60c707c3cbbaefcf5f611bc`. The deal/opportunity feed files remain empty, so no unverified listings are displayed. Full frontend synchronization, browser validation and live Cloudflare checks remain outstanding.

### Candidate v17 — local analytics integrity

Candidate v17 supersedes v16. Browser-only telemetry now handles malformed localStorage safely, enforces typed event-field allowlists, bounds counters, rejects unsafe path-derived tool slugs, and preserves opt-in, 30-day retention and the 500-event cap. Eleven new tests cover consent, deletion, data minimization, retention, aggregate export, malformed storage and prototype-pollution resistance.

Candidate v17 passes 74 Node tests and 6 Python tests (80 total), plus the 99-page/76-tool static checker, syntax, JSON/webmanifest, SRI/CSP and ZIP-integrity checks. SHA-256: `e52b19433f6b1d95c02b015ddd11d2a3e3ca3e0da0f08af3fef6246180e38efa`. All telemetry remains browser-local; no analytics events are sent to a server. The full frontend is still a local handoff archive and has not been imported into `main`.

## PDF performance and privacy

The six PDF tools now load pdf-lib only when a user starts a PDF operation. The loader pins the exact CDN asset with SRI, uses anonymous CORS, shares concurrent downloads, and allows retry after failure. Selected files are still processed locally in the browser.

### Candidate v18 — performance budgets

Candidate v18 supersedes v17. The static checker now enforces per-page and per-asset limits: HTML <=40 KB, JavaScript <=50 KB, CSS <=50 KB, and all HTML plus assets <=200 KB summed gzip. Current baseline: 149,644 bytes summed gzip across 99 HTML pages and 98 asset files; largest page 15,156 bytes, largest JS 16,523 bytes and largest CSS 11,930 bytes. Four Python tests enforce these budgets.

Candidate v18 passes 74 Node and 10 Python tests (84 total), the expanded static checker, syntax/JSON/webmanifest/SRI/CSP checks and ZIP integrity. SHA-256: `a469b746e5ea84ab8677214275fe34cc5e519dabaea192806f356482c8377d2f`. These are static transfer-size guards, not Core Web Vitals or real-device measurements.

### Candidate v19 — upstream source trust checks

Candidate v19 supersedes v18. Three additional Worker tests verify that redirect responses are rejected, unsafe provider URLs are replaced with HTTPS fallbacks, and empty provider results remain stale rather than being reported fresh.

Candidate v19 passes 77 Node and 10 Python tests (87 total), the 99-page/76-tool static checker, syntax/JSON/webmanifest/SRI/CSP/performance checks and ZIP integrity. SHA-256: `5a83bfdd39d6f0646f68f1d8d4fdbe7420b7c40821a7ee228f9b08f334029ecc`. Provider tests are mocked; live provider availability and deployed Cron remain unverified.

### Candidate v20 — service-worker cache update

Candidate v20 increments the static cache namespace to `pulsegrid-static-v76-2` so the updated telemetry and listing assets are re-precached on the next service-worker installation instead of leaving returning visitors with the prior cached bundle. A regression test asserts the new cache namespace.

Candidate v20 passes 78 Node plus 10 Python tests (88 total), static site checks, syntax/JSON/SRI/CSP/performance checks and ZIP integrity. SHA-256: `0ee43c6eec7a8dcfb1a098476347e64ee101079f1e9d8da06629338838f69d8b`. Real browser service-worker lifecycle testing remains outstanding.

### Candidate v21 — Worker timestamp integrity

Candidate v21 supersedes v20. Worker health now rejects snapshot timestamps more than 60 seconds in the future, and scheduled refresh marks future source timestamps stale if refresh fails. Two new tests cover clock-skew and corrupted-snapshot behavior.

Candidate v21 passes 80 Node and 10 Python tests (90 total), static site/performance checks, syntax/JSON/webmanifest/SRI/CSP checks and ZIP integrity. SHA-256: `0d5969b47ad3c5e0a13c7ba4240f7c80e4aff07fdb7f9daf7fba23fb90cc67e1`. Live Cloudflare clock, D1 and Cron behavior remains unverified.

## Checked-in test inventory

The current `main` branch has 142 Node regression cases and 9 Python policy/configuration cases (151 total), across eleven Node test files. Run the complete checked-in suites with:

```sh
TZ=America/New_York node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py'
```

The recovered v20 archive has an additional seven Python performance/privacy checks against its complete static frontend; those are not run from `main` while the HTML source is still absent.

### Candidate v22 — discovery suite and lazy PDF load

Candidate v22 supersedes v20. It passes 92/92 Node regression tests and 10/10 Python checks. The package includes 99 HTML pages, 76 tools, validated listing feeds, consent-gated local telemetry, discovery ranking tests, the versioned service-worker cache and an on-demand PDF loader with SRI. The PDF library is fetched only when the user starts a PDF operation.

SHA-256: `96833867dcdbd8436916c8fe2bacdd72f98f66ad13cbd45129e3235b0f6b4328`.

### Candidate v23 — telemetry and source-domain hardening

Candidate v23 supersedes v22. It passes 93/93 Node regression tests and 10/10 Python checks. Telemetry now purges legacy data whenever consent is off, excludes free-form message fields, and uses safe aggregate counters. Listing validators reject reserved example domains as well as insecure, local and IP-literal sources.

SHA-256: `d46e70df0d82bc35e14852b349a97bbdf4f61dc05b2ed5c5f7272f77fb6f7d6b`.

### Candidate v24 — structured-data release checks

Candidate v24 supersedes v23. It passes 93/93 Node tests and 12/12 Python checks. The static checker now parses JSON-LD and verifies schema.org types; the new Python tests confirm each WebApplication URL matches its canonical page URL and includes required metadata.

SHA-256: `62f3d4a8838a8c189d3dc2b6f809f45e6579156a3cf07be2fb0987da546a4c11`.

### Candidate v25 — admin dashboard regression coverage

Candidate v25 supersedes v24. It passes 102/102 Node regression tests and 12/12 Python checks. It adds seven dashboard tests, a missing-telemetry fallback, and verifies safe text rendering, consent controls, local clearing and aggregate export. The service-worker precache contract and multiple-Cron rejection are also covered.

SHA-256: `15d0ea2f64d03a539709105e3c35d87d08f93732d74decbd9a6e47c9c80ea26b`.

### Candidate v26 — Worker clock-skew integrity

Candidate v26 supersedes v25. It passes 104/104 Node regression tests and 12/12 Python checks. Worker health now rejects snapshots more than 60 seconds in the future, and scheduled refresh marks future source timestamps stale even when a retry is deferred.

SHA-256: `612e088662252126c55f5395c06b202068502b702bda1a1ecbbdcf69813f06d8`.

### Candidate v27 — local dashboard privacy boundary

Candidate v27 supersedes v26. It passes 104/104 Node regression tests and 13/13 Python checks. The privacy suite now verifies that the local dashboard clearly states it is not password-protected, remains noindex/nofollow, and uses Cache-Control: no-store. The static checker enforces the no-store header too.

SHA-256: `737c631a678f7068243cec5bf16a7d73480bf083944c10bf8daaf97e18c564a6`.

### Candidate v28 — admin UI test alignment

Candidate v28 supersedes v27. It passes 104/104 Node tests and 13/13 Python checks. The dashboard test harness now matches the current text-node-based admin UI, verifies search strings are rendered as text, and validates aggregate export without assuming a single DOM element is created.

SHA-256: `6ecb774306310c9312eb2a6639bcfacbd0a4777052bd8000bf6fb766d240ecd5`.

### Candidate v29 — WCAG contrast checks

Candidate v29 supersedes v28. It passes 104/104 Node tests and 16/16 Python checks. The light theme now uses darker accent/live-status text, a darker hero emphasis color and a higher-contrast primary-button gradient. Three automated tests calculate contrast ratios and verify the tested text/background pairs meet WCAG AA 4.5:1.

SHA-256: `80bffdf8f0c4095c158ba804852743a1e181da1c0f9349539b2aac1849e853f6`.

### Candidate v30 — keyboard navigation coverage

Candidate v30 supersedes v29. It passes 104/104 Node tests and 20/20 Python checks. All 99 pages now have exactly one keyboard-visible skip link and one `main#main-content` landmark. The static checker enforces both; four tests also verify focus visibility, 44px interactive targets and reduced-motion support.

SHA-256: `9f71e2bc7bba9d95690b2c80938087a83af3f3b233949ea0b71ae3982a85d880`.

### Candidate v32 — strict GitHub repository identity

Candidate v32 supersedes v31. It passes 112/112 Node regression tests and 20/20 Python checks. The Worker validates GitHub `owner/repository` identity syntax and requires returned links to match the exact GitHub host and repository path, with no credentials, non-default port, query or fragment. Invalid identities are discarded and invalid links fall back to canonical URLs.

SHA-256: `e810011803432697b4f4130e95fe7b775e29944e293802769feb67f0af4cf6ff`.

### Candidate v33 — provider metric integrity

Candidate v33 supersedes v32. It passes 114/114 Node tests and 20/20 Python checks. Hacker News and GitHub trend records with invalid, negative, excessive or future-dated metrics are now discarded; a source with no valid records remains stale instead of publishing malformed scores.

SHA-256: `57f88b49be896f09eecfbcd2bb020a4ca70cc4e000e13308b067584c1aa19104`.

### Candidate v34 — per-source health integrity

Candidate v34 supersedes v33. It passes 118/118 Node tests and 20/20 Python checks. The Worker health endpoint now independently recomputes source freshness from each source timestamp and failure counter, so a fresh snapshot cannot mask a stopped Cron or malformed source-health state. GitHub refreshes are throttled to five minutes while Hacker News remains one-minute; failed sources still retry immediately when backoff expires.

SHA-256: `c4af0eadd46b0e1f2e6d9fa9e6241b4d445e140ecf78ade1fa27e0b73c691c4e`.

### Candidate v35 — strict source-health counters

Candidate v35 supersedes v34. It passes 118/118 Node tests and 20/20 Python checks. Health now requires an explicit integer failure counter within the Worker’s bounded range for each source; missing, null, nonnumeric, negative or excessive counters mark the source stale. The Worker README documents the one-minute Cron, one-minute Hacker News cadence and five-minute GitHub cadence.

SHA-256: `44dd1a8b13e3610028035e8d28b777d67c2d82bfbf45ca244768e56b2d88e4f4`.

### Candidate v36 — source freshness transparency

Candidate v36 supersedes v35. It passes 122/122 Node tests and 20/20 Python checks. The health endpoint exposes source-specific refresh intervals, and the homepage now displays each source's last-success age and expected cadence alongside healthy/degraded status. Four UI tests cover healthy, degraded, unconfigured and unreachable states.

SHA-256: `160b9af8f8955302dff0299b91a249dd887d97ddf237b1ae112b00ded7d11389`.

### Candidate v37 — unknown source-age handling

Candidate v37 supersedes v36. It passes 123/123 Node tests and 20/20 Python checks. The homepage now labels missing or excessively future-dated source timestamps as `age unknown`, avoiding misleading zero-age or malformed text, while retaining fallback cadence labels.

SHA-256: `3f5c44c7304d07033621937f44ce0080914b5785d0971cfe08712c031770da0a`.

### Candidate v38 — health label allowlist

Candidate v38 supersedes v37. It passes 124/124 Node tests and 20/20 Python checks. The Worker now filters persisted stale-source labels to the two known providers before returning health data, preventing malformed strings or objects from leaking into the homepage status line.

SHA-256: `3254edb72db93e400cb54c407b7e035557a6585c1802354e9fc0892dd2dc3397`.

### Candidate v39 — restrictive Worker CSP

Candidate v39 supersedes v38. It passes 126/126 Node tests and 20/20 Python checks. The release gate now requires the configured Worker origin to be explicitly allowlisted in CSP `connect-src` and rejects wildcard HTTPS or `*` sources. The current candidate header still has broad HTTPS access, so production preflight correctly remains blocked until the real Worker origin is configured.

SHA-256: `8e21881e0e252ff4cd017812a2d8eb5f6ae3d908f760470bc63192421bb61295`.

### Candidate v40 — narrow image CSP

Candidate v40 supersedes v39. It passes 128/128 Node tests and 21/21 Python checks. The image CSP is now limited to same-origin, data/blob URLs and the one external image host required by the QR generator, `api.qrserver.com`. Arbitrary HTTPS images are no longer allowed. The release gate tests this allowlist.

SHA-256: `69727f2f1b3c6cb17a8cf3e972aa8722516d0f9f3053529a51c98c0ab1526c6f`.

### Candidate v42 — strict style CSP

Candidate v42 supersedes v40. It passes 129/129 Node tests and 24/24 Python checks. All 43 legacy inline style attributes and both JavaScript style-property writes have been migrated to first-party CSS classes. CSP `style-src` is now self-only, with no `unsafe-inline`. Static checker, Python tests and release preflight enforce the policy.

SHA-256: `949cd2dc2892c8e12473fcfd90467ba7f17bb5c4e24f95902262409e6cd10321`.

### Candidate v43 — exact script CSP

Candidate v43 supersedes v42. It passes 130/130 Node tests and 24/24 Python checks. CSP `script-src` now permits only self and the exact version-pinned pdf-lib UMD asset, rather than the whole cdnjs host. Release preflight rejects broad HTTPS hosts, wildcards and inline scripts.

SHA-256: `85f784c4ad2a1e721ac58d2eb7c04d8868af8a6f93c5893fd135e52cd20fb0a5`.


### Latest recovered frontend archive audit (Run 104)

The separate recovery package has 99 HTML pages, 76 unique tool records, 96 canonical URLs matching 96 sitemap locations, 15 resolvable service-worker CORE entries, no missing local HTML references, and no missing alt text or duplicate IDs. All 96 JS/MJS files pass syntax checks; the five PDF loader tests pass. It remains a separate handoff ZIP, not synchronized into this repository. Its `example.com` canonical placeholders and blank trend API endpoint are unresolved production blockers.


### Recovered frontend archive — Run 110

The refreshed local recovery ZIP now removes all 43 inline style attributes and both JavaScript `.style` writes, applies a strict CSP allowlist, and advances the service-worker cache namespace to `pulsegrid-static-v76-3`. It validates 99 HTML pages, 76 unique tool records, 96 canonical URLs matching 96 sitemap locations, 15 valid precache entries, zero missing local HTML references, all 96 JS/MJS syntax checks, and PDF loader tests 5/5. The ZIP remains separate from `main`; `example.com` canonical placeholders, a blank Worker endpoint and missing live Cloudflare configuration remain blockers.


### Run 108 recovery package security correction

The refreshed local recovery ZIP removes 43 HTML inline style attributes and two JavaScript inline-style writes, removes `unsafe-inline` from `style-src`, and restricts external resource origins to the pinned PDF library asset and QR service. Its local package suite passes 8/8 tests and all 96 JS/MJS files pass syntax checks. This refreshed ZIP is separate from `main`; the full frontend remains unsynchronized and production domain/Worker configuration remain unset. See `docs/ARCHIVE-RECOVERY-AUDIT.md` Run 108.
