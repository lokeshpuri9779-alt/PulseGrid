# PulseGrid production-readiness gates

This checklist is intentionally documentation-only. It does not deploy resources, create a database, enable GitHub Actions, change DNS, or incur charges.

## Non-negotiable operating constraints

- Keep GitHub Actions CI and scheduled workflows disabled.
- Prefer Cloudflare free-tier Pages, Workers, and D1. Do not upgrade plans or enable paid services without explicit approval.
- Keep the live-trend design at a one-minute Worker Cron Trigger cadence, while honoring per-source rate limits, retry backoff, and provider terms.
- Do not claim live trends are operational until the deployed Worker, D1 binding, cron trigger, and browser response have all been verified.
- Keep search indexing disabled until the production HTTPS origin is deployed and audited.
- Never commit API tokens, account IDs that are treated as secrets, database credentials, or local environment files.

## Deployment gates

### 1. Source completeness

- Confirm the repository contains the full static site, all referenced assets, the Worker source, D1 schema/migrations, and deployment instructions.
- Check that every referenced script, stylesheet, icon, manifest, and offline-cache entry exists.
- Confirm the documented build/deploy commands match files that actually exist.
- Run the project's local tests and static checks manually; do not add or enable CI as a shortcut.

### 2. Cloudflare configuration

- Confirm the Pages project points to the intended production branch and correct output directory.
- Configure the Worker route/API URL and exact allowed website origin.
- Bind the intended D1 database and apply migrations deliberately.
- Configure the one-minute Cron Trigger only after the Worker and D1 binding are ready.
- Keep provider credentials in Worker secrets, never in source files or client-side JavaScript.
- Verify free-tier usage limits and add bounded upstream response sizes, timeouts, and per-source backoff.
- For the current D1 Free limits, design within 500 MB per database, 5 GB total account storage, 10 databases per account, 5 million rows read/day, 100,000 rows written/day, and 1,000 D1 queries per Worker invocation. Free-tier reads/writes are enforced and queries fail after daily limits are exceeded until reset at 00:00 UTC.
- Prefer indexed lookups and `db.batch()` for related writes: a batch counts as one D1 query invocation even when it contains multiple statements. Keep trend retention bounded and avoid full-table scans.
- Workers Free currently allows 100,000 requests/day, 10 ms CPU per invocation, 50 subrequests per invocation, and five Cron Triggers per account. A Cron invocation is limited to 15 minutes wall time. Design for these ceilings rather than assuming paid-tier headroom.
- Cloudflare Cron Triggers run on UTC. The every-minute expression is `* * * * *`; allow for trigger configuration propagation (documented as up to 15 minutes) before judging a missing first invocation. A one-minute trigger is a polling opportunity, not a guarantee that every upstream source publishes new data each minute.

### 3. Live-trend acceptance

- Verify a successful Worker response from the deployed origin, including correct CORS headers.
- Verify a browser request receives valid JSON and a trustworthy freshness timestamp.
- Verify a D1 outage, upstream 429, malformed payload, and oversized response fail safely.
- Verify retry/backoff behavior does not turn a failed refresh into a fresh-data claim.
- Verify the browser refreshes approximately every 60 seconds while visible, pauses or reduces work in background tabs, and recovers after temporary failures.

### 4. Security, accessibility, and performance

- Check CSP and cross-origin policy against the actual deployed origin.
- Confirm external links are safe, user content is rendered as text, and no secrets enter browser bundles.
- Test keyboard-only navigation, visible focus, dialog focus handling, reduced motion, labels, and error announcements.
- Measure mobile Core Web Vitals on the deployed site; do not substitute static estimates for field measurements.
- Verify third-party dependencies, license terms, pinned versions, and integrity strategy before production use.

### 5. SEO, analytics, and monetization

- Enable indexing only after the canonical HTTPS domain, redirects, sitemap, robots rules, metadata, and structured data are verified.
- Use consent-based, data-minimizing analytics. Do not collect raw calculator inputs or sensitive search terms.
- Do not add ad scripts or paid analytics until their privacy, performance, and cost implications are reviewed.
- Evaluate monetization only with measured traffic, engagement, page performance, and policy compliance. Do not infer revenue from impressions or test results.

## Release evidence to record

For each release, record the commit SHA, test command and result, manual browser/device checks, deployed URL, Worker URL, D1 migration status, Cron Trigger status, and any known limitations. Mark an item **unverified** when no direct evidence exists.

## Current known status

As inspected on 2026-12-27, the recursive `main` tree is not truncated and contains 52 entries (43 files and 9 directories), including one HTML entrypoint (`admin.html`). The repository now includes a candidate trend Worker at `cloudflare/src/worker.js`, D1 schema, Wrangler template, Worker README, a mocked Worker regression suite, and restored `admin.html` and `sw.js`, in addition to the two calculator scripts and project documentation. The restored `admin.html` and `sw.js` are entrypoint scaffolding whose referenced frontend assets are still absent from `main`. The complete static site is still not present in `main`; the 76-tool frontend's production pages, CSS bundle, sitemap, manifest, data files, and full page-script set have not been imported. The deployment status file therefore remains correct that the complete static site has not been uploaded, and the repository must not be deployed as the website.

Historical recovery check: commit `0223911a299e5a3ddcb9047e6d77fef16c6d3ca0` added only `release/part00.b64` (9,942 bytes), described by its commit message as chunk 1/4. Commit `bb68284e88234e89de2db9d721077d18977bb510` removed that chunk. The inspected 19-commit history contains no chunks 2/4, 3/4, or 4/4. A Library search also found `PULSEFALL_REASSEMBLE.bat`, which expects four binary parts (`part00` through `part03`) to reconstruct `PULSEFALL_BLACKSITE_WINDOWS_64BIT.zip`; those four payload files have not been located. This is separate from the recovered PulseGrid ZIPs.

A broader Library archive inventory located two PulseGrid source candidates: `PulseGrid-Cloudflare-Deploy.zip` (76-tool static frontend) and `pulsegrid-mvp-zero-cost-v10-evolving.zip` (74-tool older build with Worker, D1 migration, admin page, and service worker). Both ZIPs passed integrity checks. The 76-tool archive's preliminary checks found a missing `/admin.html` target in `privacy.html` and registration of a missing `/sw.js`; candidate entrypoint implementations have now been added to `main` as `admin.html` and `sw.js`, but their referenced assets are not yet present in the repository. The archive still retains `example.com` canonical URLs and a blank Worker runtime endpoint. The restored dashboard is a local-device privacy control, not an authenticated admin console. The v10 Worker is not drop-in compatible with the newer frontend freshness gate and had wildcard CORS plus missing upstream timeout, response-size, and retry/backoff controls. Detailed hashes and findings are in `docs/ARCHIVE-RECOVERY-AUDIT.md`.

A new Worker candidate matching the newer frontend contract was added in commits `3c66d3b` through `ebd7fa1`. It uses exact-origin CORS, GET/OPTIONS-only routes, scheduled-only refresh, per-source success timestamps, stale-source rejection, bounded upstream response size and timeout, and exponential retry backoff. Its 10-case mocked regression suite passed locally; an additional local integration check using the exact recovered `trend-visibility.mjs` returned both expected source items. These checks do not validate Cloudflare deployment, real D1, live provider behavior, or a browser session. The v10 Worker was not copied unchanged.

Treat PulseGrid source recovery as **partially unblocked**: candidate static source and a contract-aligned Worker candidate are available, and the missing dashboard/offline entry points have been restored in `main`. The full static site remains unimported; production-domain configuration, frontend integration, browser/device checks, and complete end-to-end validation remain outstanding. GitHub reports only the `main` branch, no Releases, and zero Actions artifacts in the latest recovery check. This does not rule out other copies outside the checked Library and repository sources. No deployment or CI activation has occurred.


## Validation evidence

- 2026-12-27: A local run of the then-current calculator suite reported 17 tests passed, 0 failed, including a daylight-saving transition case under `TZ=America/New_York`. Three additional regression cases (pre-1900 date rejection, non-finite BMI inputs, and exact one-calendar-year age) were subsequently committed. The current 20-case suite has not yet been re-run; treat those three additions as unverified until a fresh local run. No dependencies were installed and no CI workflow was enabled.
- Calculator validation remains limited to the two checked-in scripts and their 20-case VM harness; the three newest calculator cases have not been freshly re-run. The new Worker has 10 locally passing mocked tests, but this does not validate real Cloudflare, D1, cron, live providers, or browser integration. The assembled local static candidate passed its checker (99 HTML pages, 76 tools, local links valid), JavaScript syntax checks, JSON/manifest parsing, unique tool-index validation, and CSS local-asset checks. It has not been expanded into `main`; browser/device, SEO, accessibility, and production security checks remain outstanding. See `docs/ARCHIVE-RECOVERY-AUDIT.md` Run 67.

### Run 68 validation update

The recovered candidate ZIP was independently reopened and checked. The static checker reports 99 HTML pages, 76 tools, and valid local links. All packaged JavaScript/MJS files, the service worker, and Worker module pass syntax checks; the web manifest parses; and the archive passes CRC validation. The original assembled package had older age/BMI scripts than the current `main` branch. Those two scripts were replaced with the checked-in versions in candidate ZIP v2.

The current checked-in 20-case calculator harness was reproduced against the exact checked-in age/BMI script contents and passed 20/20 under `TZ=America/New_York`. An additional eight-case local Worker harness passed 8/8 against the packaged Worker. A mocked end-to-end check passed the Worker payload through the recovered frontend's actual `selectVisibleTrends` gate and returned both trusted sources. The repository's separate committed 10-case Worker test harness was previously recorded as passing; this run did not re-execute that exact checked-in harness.

Candidate ZIP v2 contains the corrected scripts and test harnesses, but the complete 76-tool frontend is still not imported into GitHub `main`. These checks do not establish real browser behavior, live provider reliability, Cloudflare D1 operation, deployment, SEO, accessibility, or production security.


### Run 68 static security and accessibility review

A static scan of the recovered candidate found no missing image alt attributes, unlabelled form controls, unnamed buttons, unsafe target-blank links, executable inline script blocks, or uses of `eval()`, `new Function()`, or `document.write()` in local JS/MJS assets. These are static observations only, not proof of runtime safety.

Six PDF pages load pinned `pdf-lib@1.17.1` from jsDelivr without SRI. Do not attach an integrity hash for a different build; either compute it from the exact UMD file or vendor and review the library. CSP currently permits inline styles. Full findings and remaining browser-test requirements are in `docs/SECURITY-ACCESSIBILITY-AUDIT.md`. Release remains blocked.

### Run 68 v3 package update

The latest handoff package is `PulseGrid-recovered-candidate-v3.zip` (217 files; SHA-256 `c774808a81d058ab92d65c35dc0083adffc96851c5187e7747ff5f5f6230c70f`). It includes the release preflight gate and security/accessibility audit notes. The candidate package now passes 20/20 calculator tests and 10/10 mocked Worker tests. The preflight gate correctly reports four blockers: placeholder domain, robots disallow-all, blank Worker endpoint, and missing configured Wrangler file. This is not a production release.

### Run 68 v4 package update

The latest candidate is `PulseGrid-recovered-candidate-v4.zip` (219 files; SHA-256 `7e98157a5710efd740daf2f2dc1bcb012aa3157d4c8387c60a890fd43a162ed2`). It now includes service-worker regression coverage. All 35 local mocked tests pass: 20 calculator, 10 Worker and 5 service-worker cases. The static checker and archive integrity pass. Release preflight still reports four blockers; no production deployment is authorized by these local results.

### Run 69 service-worker and release-gate update

The checked-in service worker now catches background cache-refresh failures, tolerates cache-write failures, serves a valid stale cache when available, and returns a controlled 503 for cold offline asset requests. Six mocked service-worker regression tests were added, covering installation, activation cache cleanup boundaries, exclusions for API/admin/trend routes, cache refresh, offline fallback, and navigation fallback.

A deterministic `scripts/release-preflight.cjs` and `docs/RELEASE-GATE.md` now make deployment blockers explicit. The preflight is expected to fail until the complete static source, Cloudflare config, real HTTPS origin/Worker URL, and production URL cleanup are present. It also guards the no-GitHub-Actions requirement. A local Chromium/Playwright attempt was blocked by the runtime with `ERR_BLOCKED_BY_ADMINISTRATOR`; no browser-level pass is claimed.

## Run 71 superseding security update

The Run 68 note about six PDF pages lacking SRI is historical and superseded by candidate v13. All six candidate pages now use the pinned cdnjs pdf-lib 1.17.1 UMD asset with SHA-256 SRI and anonymous CORS; CSP and the static checker enforce the external-script policy. Browser-level acceptance remains unverified.


## Run 71 candidate v14 security status

The earlier Run 68 SRI warning is resolved in the recovery candidate: six PDF pages use pinned pdf-lib 1.17.1 from cdnjs with a SHA-256 integrity attribute and anonymous CORS. CSP allows that CDN host, and the static checker pins the exact URL/hash and checks CSP alignment. Candidate v14 passes 56/56 local tests. Browser-level SRI acceptance is still unverified; production release remains blocked for the separate full-source, domain and Cloudflare reasons.

### Run 84 dashboard and release-contract validation

The local admin dashboard now degrades safely if its telemetry module is unavailable. Regression coverage verifies consent controls, search-string escaping, event rendering, local clearing and aggregate export. Service-worker precache requirements and single every-minute Cron cardinality have dedicated tests. Candidate v25 passes 102 Node and 12 Python tests. Live browser and Cloudflare behavior remain unverified.

### Run 85 — clock-skew handling

The Worker no longer treats future-dated snapshots as fresh. A snapshot more than 60 seconds ahead is reported unavailable with both sources stale; future source timestamps also remain stale during retry backoff. Two mocked tests cover both cases. Candidate v26 passes 104 Node and 12 Python checks; real Cloudflare clock behavior remains unverified.

### Run 86 — dashboard privacy boundary

The local usage dashboard is explicitly not a password-protected administrator login. It remains noindex/nofollow and uses a no-store response policy. The static checker and Python privacy suite enforce these constraints. Candidate v27 passes 104 Node and 13 Python tests; no live browser security validation has been completed.

### Run 91 — GitHub trend identity boundary

GitHub trend records now require a conservative owner/repository identity and canonical repository URL. Lookalike hosts, userinfo, mismatched paths, non-default ports and malformed repository names are rejected or replaced with canonical fallbacks. Candidate v32 passes 112 Node and 20 Python tests; provider behavior remains mocked, not live.

### Run 92 — trend source data quality

The Worker validates points/comments/stars and provider creation timestamps before scoring trend items. Malformed, excessive, missing or future-dated records are dropped; empty valid source results are marked stale. Candidate v33 passes 114 Node and 20 Python tests. Provider integration remains mocked and needs live validation.

### Run 93 — source health and rate-aware refresh

The health endpoint now recomputes freshness from per-source timestamps and failure counters; stale snapshots cannot mask a source that stopped updating. Cron remains one-minute, Hacker News refreshes each minute and GitHub search every five minutes; retries bypass the success interval after backoff. Candidate v34 passes 118 Node and 20 Python checks. Live provider rate limits and Cloudflare execution still require production validation.

### Run 94 — strict health counters

Per-source health now requires an explicit bounded integer failure counter. Missing, null, malformed, negative or excessive counters make the source stale. The documented refresh policy is one-minute Cron, one-minute Hacker News, five-minute GitHub, with retries taking priority after backoff. Candidate v35 passes 118 Node and 20 Python checks; live API quota behavior remains unverified.

### Run 95 — source freshness UI

The homepage now shows per-source last-success age and refresh cadence: Hacker News every minute, GitHub every five minutes. Healthy, degraded, unconfigured and unreachable states have UI regression tests. Candidate v36 passes 122 Node and 20 Python tests; real-browser layout and live Worker display still require validation.

### Run 96 — source-age fallback presentation

Missing or future-skewed source timestamps are now presented as unknown age, with safe per-source cadence fallbacks. Candidate v37 passes 123 Node and 20 Python tests. This remains mocked UI coverage, not real-browser verification.

### Run 97 — health payload sanitization

The health endpoint returns only known source names in its stale-source list and independently validates timestamps and failure counters. Candidate v38 passes 124 Node and 20 Python checks. Real provider and Cloudflare validation remains pending.


## Latest verification — Runs 104–107 (2026-12-27)

The separate recovered frontend archive was revalidated: 99 HTML pages, 76 unique tool records, 96 canonical URLs matching 96 sitemap locations, 15 valid service-worker CORE entries, no missing local HTML references, all 96 JS/MJS files syntax-checked, and PDF loader tests passed 5/5. It remains a local ZIP and is not synchronized into `main`; `example.com` canonical placeholders and a blank Worker endpoint remain blockers.

The checked-in static checker and release gate were hardened after finding over-escaped CSP/style regexes. `check_site.py` now correctly checks strict self-only `style-src` and JavaScript inline-style writes. Release preflight now correctly tokenizes `img-src`, `style-src`, and `script-src`, and both static checker and release preflight require `admin.html` plus `assets/admin.js`. Regression inventory is 135 Node and 9 Python declarations (144 total). These declarations are not a test-pass claim; the full current-main suite remains unexecuted. The latest tree has 52 entries (43 files, 9 directories), one HTML entrypoint, and no GitHub Actions workflows. No production domain, Cloudflare credentials, D1 database or Cron configuration has been invented or activated.


## Run 108 — exact CSP policy enforcement (2026-12-27)

Release preflight now validates exact allowed source sets for all four CSP directives. Extra `connect-src`, `img-src`, `style-src` or `script-src` hosts are blocked even if the required legitimate source remains present. Four regressions cover these bypass cases. Inventory is 139 Node + 9 Python declarations (148 total), with 30 release-preflight cases. The complete current-main suite has not been executed; this is committed source-level hardening only.


## Run 109 — Worker CORS canonical-origin check (2026-12-27)

Worker CORS now rejects URL values that normalize to the configured origin but are not serialized HTTPS origins themselves. The configured value must be exactly an HTTPS origin; incoming Origin values cannot contain credentials, paths, query strings or fragments. Three mocked tests cover credentialed, path-bearing and non-canonical configured origins. Inventory is 142 Node + 9 Python declarations (151 total), including 29 Worker tests. Full test execution and live Cloudflare CORS verification remain outstanding.


## Run 110 — recovered archive style/CSP correction (2026-12-27)

The Run 104 package's earlier static summary was too optimistic: direct inspection found 43 inline style attributes across 17 HTML pages, two JS inline style writes and broad CSP sources. The corrected Run 110 ZIP migrates all of them to first-party CSS classes and exact CSP source sets, and bumps the service-worker cache namespace to `pulsegrid-static-v76-3`. Static validation now confirms 99 HTML pages, 96 JS/MJS syntax checks, 76 unique tools, 96 canonical/sitemap matches, 15 valid CORE entries, no missing local HTML references, no inline style attributes/writes, no duplicate IDs, no missing H1s or image alt attributes, PDF tests 5/5 and ZIP CRC. This remains a separate local frontend artifact. Production canonical placeholders, blank Worker endpoint, and live Cloudflare/D1/Cron configuration still block release.


## Run 108 — latest local archive revalidated (2026-12-28)

The Run 104 handoff ZIP was stale relative to the Run 100 inline-style security record. It contained 43 HTML inline style attributes, two JavaScript `.style` writes, and a CSP allowing `style-src 'unsafe-inline'`. A refreshed local Run 108 archive corrects the discrepancy: all 43 HTML styles were migrated to CSS classes, both JS style writes use classes, `unsafe-inline` is removed, and external resource sources are restricted to the exact pdf-lib CDN asset and QR service. The new local archive suite passes 8/8 tests; 96/96 JS/MJS syntax checks pass. Static audit: 99 HTML pages, zero missing local references, 76 unique tool records, 15 valid service-worker precache paths, 96 canonical URLs matching 96 sitemap locations, zero duplicate IDs, zero missing H1s/alt attributes, zero inline style attributes and zero JS inline-style writes. Archive SHA-256: `dd21373436cdd0a9baac7290c03113c19d68ce2798d9697cb9b16175fa795311`. This ZIP is not imported into `main`; all 96 canonical URLs still use `example.com`, robots remains disallow-all, and Worker endpoint remains blank. No browser, live Cloudflare or deployment validation is implied.
