# PulseGrid

PulseGrid is intended to be a zero-cost-first utility and discovery website with browser-side tools, SEO guides, local personalization, and a Cloudflare Worker/D1 one-minute trend architecture. The production website is not currently present in this repository.

## Repository status (2026-12-27)

**This repository is not currently verified as deployable.** The complete v45 prelaunch source is not present in the current tree. A history inspection recovered only `release/part00.b64` (9,942 bytes) from the 2026-10-08 commit `0223911a`; its commit message identifies it as chunk 1/4. The file was removed in the next commit, and the inspected commit history contains no remaining chunks 2/4–4/4. This is not enough to reconstruct or validate the release archive. Do not configure Cloudflare Pages to build from this repository until the complete source, including static pages, `cloudflare/src/worker.js`, D1 schema/migrations, and deployment scripts, has been synchronized and validated.

The production-readiness gates are documented in [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md). That checklist is a planning and verification aid; it is not evidence that deployment, tests, live refresh, traffic, or revenue have been achieved.

## Operating requirements

- No automatic GitHub Actions CI or scheduled GitHub Actions refreshes.
- Zero-cost-first Cloudflare Pages and Worker/D1 architecture; no paid upgrades without approval.
- Worker Cron Trigger is designed for one-minute checks; source-specific rate limits and backoff still apply.
- Production origin, Worker URL, D1 database and cron execution are not yet verified.
- Keep search indexing disabled until a public HTTPS deployment and production audit are complete.

## Next steps

Synchronize and audit the complete source, validate the Pages/Worker/D1 deployment, then verify live trends, accessibility, security, Core Web Vitals and consent-based analytics. No live traffic or revenue claims have been established.
