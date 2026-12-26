# PulseGrid deployment status

**Current status (2026-12-27): blocked — the complete static production source is not yet in the repository.**

The current `main` branch contains a candidate trend Worker, D1 schema and Wrangler template, Worker documentation and tests, two calculator scripts, and `admin.html`/`sw.js` entrypoint scaffolding. Their frontend dependencies are not yet present on `main`; the 76-tool frontend's production HTML pages, full CSS bundle, sitemap, manifest, data files and full page-script set have not been imported. Do not deploy `main` as the production site.

- The connected Library contains a 76-tool static frontend ZIP and an older 74-tool v10 ZIP. Both pass ZIP integrity checks, but they are not a matched release. See `docs/ARCHIVE-RECOVERY-AUDIT.md`.
- The 76-tool frontend's missing local dashboard route and service-worker file have been reconstructed in `main`, but the referenced frontend assets still need to be imported before either can work as a complete site. The dashboard is a local-device privacy control, not a protected administrator console.
- A locally assembled recovery candidate passed its static checker: 99 HTML pages, 76 tools, local links valid. JavaScript syntax, JSON/manifest parsing, unique tool-index and CSS local-asset checks also passed. The package still has production-domain placeholders and an unset Worker URL.
- The Worker candidate has 10 passing mocked tests, but live Cloudflare, D1, Cron and provider behavior are unverified.
- The current 20-case calculator suite has not been freshly re-run; the previously recorded 17-case run passed before the last three cases were added.
- GitHub reports only the `main` branch, no Releases, and zero Actions artifacts in the latest recovery check. The separate historical four-part PULSEFALL archive remains unreassembled.
- GitHub Actions CI and scheduled workflows remain disabled.
- Cloudflare Pages, Worker, D1, Cron Trigger, production URL and live trend refresh are not verified.

## Release gate

Do not deploy, enable indexing, configure production DNS, create production databases, or enable scheduled refreshes until the full static source is synchronized with the candidate Worker, production origin is confirmed, and end-to-end checks pass. Keep the zero-cost-first constraint; do not enable paid services without explicit approval.
