# PulseGrid trend Worker

This Worker is designed for the recovered 76-tool static frontend. Its JSON response includes per-source verification timestamps and stale-source state required by `assets/trend-visibility.mjs` and `assets/listings.js`.

## Runtime contract

- `GET /api/trends`: returns the latest D1 snapshot, including `generated_at`, `items`, `source_updated_at`, `source_health`, `stale_sources`, `stale`, and `source_errors`.
- `GET /api/health`: returns `ok`, `age_seconds`, `stale_sources`, `source_updated_at`, and `source_health`.
- `OPTIONS`: allows browser preflight only for the exact `ALLOWED_ORIGIN`.
- Only GET and OPTIONS are accepted. Visitor requests never trigger upstream refreshes; the Cron Trigger does that work.

Each source is fetched independently. A failed source retains its last snapshot but is immediately listed as stale, so the frontend does not present those items as verified. Retry backoff starts at one minute and doubles up to one hour. Upstream requests have an eight-second timeout and a one-megabyte response limit.

## Local checks

From the repository root:

```bash
node --input-type=module --check < cloudflare/src/worker.js
node --test tests/worker.test.cjs
```

These tests use mocked upstream responses and an in-memory D1 substitute. They do not validate a live Cloudflare account, D1 binding, Cron Trigger, deployed CORS, or provider availability.

## Configuration outline — not executed

1. Create a D1 database named `pulsegrid-trends` and set its ID in a local copy of `wrangler.toml.example`.
2. Apply `migrations/0001_trends.sql` deliberately.
3. Set `ALLOWED_ORIGIN` to the exact production HTTPS origin (scheme and hostname; no path).
4. Optionally set `GITHUB_TOKEN` with `wrangler secret put GITHUB_TOKEN`; never place the token in source or plain-text vars.
5. Configure the `* * * * *` Cron Trigger only after the static frontend and Worker contract are assembled and audited.
6. Set `window.PULSEGRID_TREND_API` in the static site's runtime config to the deployed `/api/trends` URL.

No deployment, database creation, secret configuration, CI activation, or paid service operation has been performed.
