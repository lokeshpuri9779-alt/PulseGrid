# PulseGrid archive recovery audit

Audit date: 2026-12-27

## Recovered Library candidates

The connected Library contains two distinct PulseGrid source ZIPs that were not surfaced by the earlier semantic searches:

| Archive | Size | SHA-256 | Contents |
|---|---:|---|---|
| `PulseGrid-Cloudflare-Deploy.zip` | 187,347 bytes | `c37b04c545e244ffd4a596666f69aece558ed85043f98941d4c451b58e3b8c15` | 204 files; 76 tool pages; 98 HTML pages; static assets, metadata, categories, guides and JSON data |
| `pulsegrid-mvp-zero-cost-v10-evolving.zip` | 148,152 bytes | `79b8a6313479e60f20f3b092b26228b7b8c2460328f573ef6bde291294bfefc5` | 118 files; 74 tool pages; static site, Worker source, D1 migration, Wrangler template, scripts, admin page and service worker |

Both ZIP archives passed Python ZIP CRC validation (`testzip() == None`).

## Validation performed

### 76-tool Cloudflare deploy archive

- 98 HTML files and 76 tool pages found.
- 76 entries in `data/tools.json`; no duplicate slugs.
- All referenced HTML `src`/local `href` paths resolved except one: `privacy.html` links to missing `/admin.html`.
- No missing HTML script references.
- All JavaScript and MJS assets passed `node --check`.
- The app and several page scripts register `/sw.js`, but this archive does not contain `sw.js`.
- Canonical and structured-data URLs still use `https://example.com`; `assets/runtime-config.js` leaves the Worker endpoint blank.
- The archive contains no Worker source, D1 migration, Wrangler configuration, or deployment/readme instructions.
- `data/trends.json` is an October 8, 2026 placeholder snapshot, not live trend evidence.

### v10 evolving archive

- Its included `python scripts/check_site.py` ran successfully: `OK: 92 HTML files, 74 tools, local links valid`.
- It includes `cloudflare/src/worker.js`, `cloudflare/migrations/0001_trends.sql`, `cloudflare/wrangler.toml.example`, `admin.html`, and `sw.js`.
- The Wrangler file contains a placeholder D1 database ID; it is not deploy-ready.
- Its Worker is not drop-in compatible with the 76-tool static export. The newer `assets/trend-visibility.mjs` requires `source_updated_at` timestamps and `stale_sources` metadata, while the v10 Worker returns `generated_at`, `items`, `source_errors`, and `cadence_seconds` only. The newer client will therefore reject the v10 Worker items as unverified.
- Preliminary Worker safety gaps: wildcard CORS, no explicit upstream timeout or response-size bound, no source-specific last-success timestamps, and no bounded per-source retry/backoff state. These need correction before any production use.

## Follow-up implementation

A contract-aligned Worker candidate was added to the repository after this archive review:

- `cloudflare/src/worker.js` — scheduled-only source refresh, exact-origin CORS, GET/OPTIONS routes, bounded eight-second upstream fetches and one-megabyte response bodies, source-specific timestamps, immediate stale marking after a failed refresh, and exponential backoff capped at one hour.
- `cloudflare/migrations/0001_trends.sql` and `cloudflare/wrangler.toml.example` — D1 snapshot schema and non-deployable configuration template with placeholders.
- `tests/worker.test.cjs` — 10 mocked regression cases; all 10 passed in the local Node test run.
- A separate local integration check imported the exact recovered `assets/trend-visibility.mjs` and confirmed that the candidate Worker payload exposes both expected source items.

The Worker was written to match the 76-tool frontend's `source_updated_at`, `source_health`, `stale_sources`, and `/api/health` contract. This resolves the identified v10 schema mismatch at the candidate-code level, but it is not yet a live deployment or a complete end-to-end test. No static files have been imported into `main`; the missing admin page, service worker, production canonical domain, and runtime endpoint still need to be reconciled.

## Recovery decision

Treat `PulseGrid-Cloudflare-Deploy.zip` as the strongest recovered candidate for the latest static frontend, and v10 as a useful but older reference for backend and missing PWA/admin components. Do not combine or deploy them unchanged. First align the API contract, repair the missing static references, replace placeholder canonical URLs only after the production domain is confirmed, and test the assembled source.

The separate historical `PULSEFALL_BLACKSITE` four-part archive remains unreassembled; these PulseGrid ZIPs are independent recovery evidence and do not prove that its four payload parts were found.

No files were imported into `main`, no deployment was made, and CI remains disabled.
