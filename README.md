# PulseGrid

PulseGrid is intended to be a zero-cost-first utility and discovery website with browser-side tools, SEO guides, local personalization, and a Cloudflare Worker/D1 one-minute trend architecture.

## Repository status (2026-12-27)

**This repository is not currently verified as deployable.** The current tree includes two calculator scripts and their test harness, a candidate trend Worker with D1 schema/configuration template, and project/readiness documentation. The complete static website is still absent from `main`. Candidate static and older full-project ZIPs were recovered from the connected Library, but they have unresolved missing files, placeholder production URLs, and backend/frontend version differences. See [docs/ARCHIVE-RECOVERY-AUDIT.md](docs/ARCHIVE-RECOVERY-AUDIT.md) and [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md).

The checked-in Worker harness has 10 mocked cases, and the service-worker cache-boundary harness has 5 mocked cases; these do not prove live Cloudflare, D1, cron, provider, or browser lifecycle operation. In Run 68, the recovered candidate package passed its 20-case calculator suite (20/20) and its separate 8-case Worker suite (8/8). The static checker passed for 99 HTML pages and 76 tools. The package Worker harness and the checked-in 10-case Worker harness are distinct revisions; do not treat their counts as interchangeable.

## Operating requirements

- No automatic GitHub Actions CI or scheduled GitHub Actions refreshes.
- Zero-cost-first Cloudflare Pages and Worker/D1 architecture; no paid upgrades without approval.
- Worker Cron Trigger is designed for one-minute checks; source-specific rate limits and backoff still apply.
- Production origin, Worker URL, D1 database and cron execution are not yet verified.
- Keep search indexing disabled until a public HTTPS deployment and production audit are complete.

## Next steps

Synchronize and audit the complete static source with the candidate Worker, validate Pages/Worker/D1 configuration, then verify live trends, accessibility, security, Core Web Vitals and consent-based analytics. No live traffic or revenue claims have been established.


## Release preflight

Before any production release, run `node scripts/release-preflight.cjs`. The gate documents its current blockers in [`docs/RELEASE-GATE.md`](docs/RELEASE-GATE.md); it intentionally fails while the canonical domain, Worker endpoint, and Cloudflare configuration remain placeholders.


## Local validation commands

Run without CI or third-party dependencies:

```sh
TZ=America/New_York node --test tests/calculators.test.cjs
node --test tests/worker.test.cjs
node --test tests/service-worker.test.cjs
python scripts/check_site.py
node scripts/release-preflight.cjs
```

The release preflight is expected to fail until production domain and Cloudflare settings are supplied deliberately. Test success does not authorize deployment.
