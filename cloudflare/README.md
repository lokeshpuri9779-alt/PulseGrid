# PulseGrid trend Worker

This Worker is designed for the recovered 76-tool static frontend. Its JSON response includes per-source verification timestamps and stale-source state required by `assets/trend-visibility.mjs` and `assets/listings.js`.

## Runtime contract

- `GET /api/trends`: returns the latest D1 snapshot, including `generated_at`, `items`, `source_updated_at`, `source_health`, `stale_sources`, `stale`, and `source_errors`.
- `GET /api/health`: returns `ok`, `age_seconds`, `stale_sources`, `source_updated_at`, and `source_health`. It recomputes source freshness from provider timestamps on each request, so a stopped Cron cannot leave an old source marked healthy merely because the stored snapshot's `generated_at` is recent.
- `OPTIONS`: allows browser preflight only for the exact `ALLOWED_ORIGIN`. Both the configured value and incoming `Origin` must be canonical serialized HTTPS origins; userinfo, paths, queries, fragments and non-canonical configured values are rejected.
- Only GET and OPTIONS are accepted. Visitor requests never trigger upstream refreshes; the Cron Trigger does that work.

Each source is fetched independently. A failed source retains its last snapshot but is immediately listed as stale, so the frontend does not present those items as verified. Retry backoff starts at one minute and doubles up to one hour. Upstream requests have an eight-second timeout and a 256 KiB response limit.

## Local checks

From the repository root:

```bash
node --input-type=module --check < cloudflare/src/worker.js
node --test tests/worker.test.cjs
node --test tests/service-worker.test.cjs
python -m unittest discover -s tests -p 'test_d1_migrations.py'
```

Worker tests use mocked upstream responses and an in-memory D1 substitute. The migration test executes the SQL against local SQLite/JSON1, not Cloudflare D1. These checks do not validate a live Cloudflare account, D1 binding, Cron Trigger, deployed CORS, or provider availability.

## Configuration outline — not executed

1. Create a D1 database named `pulsegrid-trends` and set its ID in a local copy of `wrangler.toml.example`.
2. Apply the migrations in order: `migrations/0001_trends.sql`, then `migrations/0002_snapshot_constraints.sql`. The second migration adds idempotent insert/update triggers that enforce JSON object/array and non-empty timestamp invariants without rebuilding or discarding the existing table.
3. Set `ALLOWED_ORIGIN` to the exact production HTTPS origin (scheme and hostname; no path).
4. Optionally set `GITHUB_TOKEN` with `wrangler secret put GITHUB_TOKEN`; never place the token in source or plain-text vars.
5. Configure the `* * * * *` Cron Trigger only after the static frontend and Worker contract are assembled and audited.
6. Set `window.PULSEGRID_TREND_API` in the static site's runtime config to the deployed `/api/trends` URL.

No deployment, database creation, secret configuration, CI activation, or paid service operation has been performed.


## Zero-cost plan feasibility (checked 2026-12-27)

The configured `* * * * *` expression is a documented every-minute Cron Trigger. The Workers Free plan currently lists up to five Cron Triggers per account, 100,000 Worker requests per day, 10 ms CPU per HTTP/Cron invocation, and 50 subrequests per invocation. D1 Free currently lists 5 million rows read/day, 100,000 rows written/day, 500 MB maximum size per database, and 10 databases per account. Official limits can change; check the linked documentation again before provisioning.

Design implications:

- Keep this project to one Cron Trigger and one D1 database.
- A one-minute schedule represents 1,440 scheduled runs/day before visitor traffic; budget conservatively against account quotas and inspect actual usage in Cloudflare analytics. Cron changes can take up to 15 minutes to propagate, and scheduled invocations may be missed during propagation; schedules execute in UTC.
- Keep Worker CPU under the 10 ms Free-plan ceiling. Network waiting does not count as CPU, but parsing, filtering, serialization and D1 work do. The candidate Worker now caps each upstream JSON response at 256 KiB to bound parse work; profile actual scheduled CPU in Cloudflare before treating this as verified.
- Keep each invocation below 50 subrequests, including redirects and service calls.
- Keep D1 queries indexed and batched; avoid broad table scans and per-item query loops.
- Add retention/cleanup for old snapshots so the 500 MB database ceiling is not approached.
- Do not enable extra triggers or upgrade plans automatically.

Official references:
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
