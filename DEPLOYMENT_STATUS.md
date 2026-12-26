# PulseGrid deployment status

**Current status (2026-12-27): blocked — static production source is incomplete.**

The current `main` branch now contains a candidate Cloudflare trend Worker, D1 schema, Wrangler template, Worker documentation, and a 10-case mocked Worker test suite. It still does not contain the complete static website: production HTML pages, full stylesheets, sitemap, manifest, all tool pages, and the complete page-script set have not been imported. Do not deploy `main` as the production site.

- The Library contains two candidate source archives: a 76-tool static frontend ZIP and an older 74-tool v10 ZIP with a Worker and PWA/admin components. Their integrity and preliminary checks passed, but neither is a complete matched release. See `docs/ARCHIVE-RECOVERY-AUDIT.md`.
- The recovered 76-tool static ZIP has a missing `/admin.html` link, registers a missing `/sw.js`, retains `example.com` canonical URLs, and has an unset Worker endpoint.
- The new Worker candidate matches the newer frontend's source-freshness contract and has exact-origin CORS, bounded upstream requests, per-source freshness, and retry backoff. Its 10 mocked regression tests passed locally. It has not been deployed or tested against live Cloudflare D1 or providers.
- The current 20-case calculator suite has not been freshly re-run; the previously recorded 17-case run passed before the last three cases were added.
- GitHub reports only the `main` branch, no Releases, and zero Actions artifacts in the latest recovery check. The separate historical four-part PULSEFALL archive remains unreassembled.
- GitHub Actions CI and scheduled workflows remain disabled.
- Cloudflare Pages, Worker, D1, Cron Trigger, production URL, and live trend refresh are not verified.

## Release gate

Do not deploy, enable indexing, configure production DNS, create production databases, or enable scheduled refreshes until the full static source is synchronized with the candidate Worker, source alignment is reviewed, and end-to-end checks pass. Keep the zero-cost-first constraint; do not enable paid services without explicit approval.
