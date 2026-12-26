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

As inspected on 2026-12-27, the tracked `assets/page-scripts` directory contains only `tools-age-1.js` and `tools-bmi-1.js`. The repository root contains status/readme/release documentation, the readiness checklist, and the calculator test file, but the inspected tree does not contain the complete static site, `cloudflare/src/worker.js`, D1 schema/migrations, or deployment scripts. The deployment status file also says the complete static site has not been uploaded. Therefore source completeness remains **blocked** and the repository must not be deployed as the website. Historical recovery check: commit `0223911a299e5a3ddcb9047e6d77fef16c6d3ca0` added only `release/part00.b64` (9,942 bytes), described by its commit message as chunk 1/4. Commit `bb68284e88234e89de2db9d721077d18977bb510` removed that chunk. The inspected 19-commit history contains no chunks 2/4, 3/4, or 4/4, so the archived payload cannot be reassembled from this repository history. A Library search also found `PULSEFALL_REASSEMBLE.bat`, which expects four binary parts (`part00` through `part03`) to reconstruct `PULSEFALL_BLACKSITE_WINDOWS_64BIT.zip`; the four payload files themselves were not located. This helper is evidence of a four-part archive workflow, not proof that the archive is complete or that it matches the current repository. Earlier semantic Library searches did not locate the four PULSEFALL payload parts. A broader archive inventory subsequently located two separate PulseGrid source candidates: `PulseGrid-Cloudflare-Deploy.zip` (76-tool static frontend) and `pulsegrid-mvp-zero-cost-v10-evolving.zip` (74-tool older build with Worker, D1 migration, admin page, and service worker). Their ZIP integrity and preliminary source checks passed, but they are not a drop-in matched release: the 76-tool archive lacks `admin.html`, `sw.js`, Worker source, D1 migration, and deployment configuration; its privacy page links to the missing admin page, it registers the missing service worker, and canonical URLs still use `example.com`. The v10 Worker response contract is incompatible with the newer frontend freshness gate, and its preliminary audit found wildcard CORS and missing upstream timeout/response-size/backoff controls. See `docs/ARCHIVE-RECOVERY-AUDIT.md` for hashes and detailed checks. Treat source recovery as **partially unblocked**: candidate static source and an older backend reference are now available, but a coherent, security-reviewed production source set still needs to be assembled and validated. Repository recovery metadata checked on 2026-12-27: GitHub reports only the `main` branch and an empty Releases list; the recursive `main` tree is not truncated and contains 11 tree entries (8 files and 3 directories), with no release archive, HTML entry points, stylesheets, sitemap, manifest, Worker source, D1 migrations, or deployment configuration. The repository's Releases endpoint returned no releases, and its GitHub Actions artifacts endpoint returned zero artifacts. No additional branches or release artifacts were available as recovery sources in this check. This check does not rule out copies outside this repository or unlisted external storage. Treat the original PULSEFALL archive as unreassembled; for PulseGrid, use the recovered candidate archives only after resolving the source-alignment and safety gaps documented in `docs/ARCHIVE-RECOVERY-AUDIT.md`. The age-calculator singular-unit formatting and matching regression expectation were updated in commits `9928054` and `b4957d6`; test execution is recorded below; the 17-case run included daylight-saving transition coverage under `TZ=America/New_York`.


## Validation evidence

- 2026-12-27: A local run of the then-current calculator suite reported 17 tests passed, 0 failed, including a daylight-saving transition case under `TZ=America/New_York`. Three additional regression cases (pre-1900 date rejection, non-finite BMI inputs, and exact one-calendar-year age) were subsequently committed. The current 20-case suite has not yet been re-run; treat those three additions as unverified until a fresh local run. No dependencies were installed and no CI workflow was enabled.
- Scope is limited to the two checked-in calculator scripts and their VM-based regression harness. This does not validate the missing website pages, browser integration, Worker, D1, deployment, SEO, accessibility, or production security.
