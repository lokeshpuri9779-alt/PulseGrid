
## Run 198 — isolate malformed upstream JSON failures

- Added a Worker regression where Hacker News returns a successful HTTP response with a JSON media type but a truncated JSON body, while GitHub returns a valid feed.
- The test asserts that the malformed Hacker News payload is rejected, its failure counter increments and error is recorded, while the GitHub feed is still accepted and remains healthy. This documents the intended per-source failure isolation at the JSON parsing boundary.
- Worker suite inventory is now 42 cases; repository inventory is 250 declared cases (233 Node.js + 17 Python). README and deployment inventory were updated.
- The new test has not been executed. No full suite, live provider, Cloudflare, D1, Cron, CI, or deployment validation is claimed. No production resources changed.
# PulseGrid deployment status

**Current status (2026-12-28): blocked — the complete static production source is not yet in the repository.**

The current `main` branch contains a candidate trend Worker, D1 schema and Wrangler template, Worker documentation and tests, two calculator scripts, the standalone trend-visibility gate and hidden seed feed, and `admin.html`/`sw.js` entrypoint scaffolding. Their frontend dependencies are not yet present on `main`; the 76-tool frontend's production HTML pages, full CSS bundle, sitemap, manifest, data files and full page-script set have not been imported. Do not deploy `main` as the production site.

- The connected Library contains a 76-tool static frontend ZIP and an older 74-tool v10 ZIP. Both pass ZIP integrity checks, but they are not a matched release. See `docs/ARCHIVE-RECOVERY-AUDIT.md`.
- The 76-tool frontend's missing local dashboard route and service-worker file have been reconstructed in `main`, but the referenced frontend assets still need to be imported before either can work as a complete site. The dashboard is a local-device privacy control, not a protected administrator console.
- A locally assembled recovery candidate passed its static checker: 99 HTML pages, 76 tools, local links valid. JavaScript syntax, JSON/manifest parsing, unique tool-index and CSS local-asset checks also passed. The package still has production-domain placeholders and an unset Worker URL.
- A historical local recovery candidate recorded 10 passing mocked Worker tests. The current checked-in Worker suite declares 42 cases and has not been executed against current `main`; live Cloudflare, D1, Cron and provider behavior remain unverified.
- The current 20-case calculator suite has not been freshly re-run; the previously recorded 17-case run passed before the last three cases were added.
- GitHub branch search currently returns only `main`; the latest deployment-status commit has no CI status checks. The separate historical four-part PULSEFALL archive remains unreassembled.
- The current repository inventory declares 250 tests (233 Node.js + 17 Python): 20 calculator, 41 Worker, 5 PDF loader, 7 trend-visibility, 65 service-worker, 51 release-preflight, 10 listings-validation, 5 listings-UI, 12 telemetry/privacy, 9 discovery, and 7 admin-dashboard Node.js cases; plus 5 site-configuration, 6 inline-style/security-policy, and 6 D1 migration Python cases. The six D1 migration tests passed in an isolated SQLite/JSON1 harness; this is not Cloudflare D1 validation. The full repository test runner has not been executed.
- GitHub Actions CI and scheduled workflows remain disabled.
- Cloudflare Pages, Worker, D1, Cron Trigger, production URL and live trend refresh are not verified.

## Run 197 — independently reconcile the local test runner inventory

- Re-read every test file referenced by `scripts/test-all.sh` and counted declared cases directly from the current `main` branch: 232 Node.js cases across 11 suites and 17 Python cases across 3 suites, 249 total.
- Confirmed the runner invokes all 11 Node.js files and discovers all three Python files through `unittest discover -s tests -p 'test_*.py'`.
- This is a source/inventory audit only. No test suite was executed, and it does not change the existing qualification that the full repository runner has not been run against this revision.
- No application code, CI, Cloudflare resources, D1, Cron, or deployment state changed.

## Run 196 — reconcile deployment inventory and migration evidence

- Corrected the deployment-status overview to match the current README and checked-in suite declarations: 249 total cases (232 Node.js + 17 Python), including 41 Worker, 65 service-worker, 51 release-preflight, and 6 D1 migration cases.
- Recorded the six D1 migration tests as passed only in an isolated local SQLite/JSON1 harness. The full repository test runner and Cloudflare D1 runtime remain unverified.
- No Worker logic, production configuration, CI, Cloudflare resources, or deployment state changed.

## Release gate

Do not deploy, enable indexing, configure production DNS, create production databases, or enable scheduled refreshes until the full static source is synchronized with the candidate Worker, production origin is confirmed, and end-to-end checks pass. Keep the zero-cost-first constraint; do not enable paid services without explicit approval.

## Run 177 — cover navigation no-store headers

- Added a regression proving that a navigation request carrying `Cache-Control: no-store` bypasses service-worker interception, matching the existing global behavior for static assets.
- The service-worker suite now declares 52 cases; repository inventory declares 220 total (209 Node + 11 Python). Tests have not been executed against this GitHub revision. (Historical Run 177 count; superseded by the current 57-case suite.)

## Run 176 — test eviction for cookie-varied entries

- Added a regression proving that a fresh `Vary: Cookie` response removes a previously cached copy of the same asset URL.
- The service-worker suite now declares 51 cases; repository inventory declares 219 total (208 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 175 — verify trimmed timestamp enforcement

- Re-ran the local SQLite smoke check against the updated trigger definition. Valid object/array snapshots were accepted; malformed JSON, wrong JSON types, empty timestamps, and whitespace-only timestamps were rejected.
- This remains a local SQLite check, not a Cloudflare D1 integration test.

## Run 174 — align timestamp constraint assertion

- Corrected the Worker migration regression to assert the new `trim(generated_at)` check rather than the previous empty-string-only expression.
- Test counts are unchanged; syntax is checked, but the suite has not been executed.

## Run 173 — reject whitespace-only D1 timestamps

- Tightened both D1 validation triggers to reject timestamps that are empty or contain only whitespace, using `length(trim(NEW.generated_at)) = 0`.
- Updated the Worker migration regression. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 172 — reject sensitive Vary dimensions

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-17`.
- Responses with `Vary: Cookie` or `Vary: Authorization` are now treated as unsafe for Cache Storage, alongside `Vary: *`. This avoids persisting representations keyed on credentials that the service worker cannot safely inspect or isolate.
- Added two regression cases. The service-worker suite now declares 50 cases; repository inventory declares 218 total (207 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 171 — extend unsafe trend-link regression cases

- Extended the existing Hacker News URL regression to verify canonical fallbacks for bare `localhost` and reserved example-domain subdomains, in addition to loopback IPs and non-default ports.
- Test counts are unchanged. Tests have not been executed against this GitHub revision.

## Run 170 — refresh repository test count

- Updated the deployment-status overview to 216 declared tests (205 Node + 11 Python), reflecting the new CORS port regression.

## Run 169 — test canonical CORS Origin ports

- Added a Worker regression proving that an Origin serialized with an explicit default HTTPS port (`:443`) is rejected as non-canonical.
- The Worker suite now declares 32 cases; repository inventory declares 216 total (205 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 168 — refresh repository inventory after preflight test

- Updated the deployment-status overview to 215 declared tests (204 Node + 11 Python), reflecting the new inline-comment regression.
- No runtime code changed.

## Run 167 — verify inline-comment parsing

- Added a positive release-preflight regression proving that valid Worker name, origin, and Cron values remain readable when followed by TOML inline comments.
- The release-preflight suite now declares 50 cases; repository inventory declares 215 total (204 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 166 — refresh GitHub branch and status observations

- Rechecked repository branches: only `main` is returned. The latest deployment-status commit has no combined CI status entries.
- This is consistent with CI remaining disabled; no workflow was run or enabled.

## Run 165 — refresh repository test count

- Updated the deployment-status overview to 214 declared tests (203 Node + 11 Python), reflecting the additional Worker CORS regression.
- No code or test behavior changed.

## Run 164 — verify D1 upsert compatibility

- Exercised the migration triggers with the Worker’s `INSERT ... ON CONFLICT(id) DO UPDATE` write pattern in local SQLite. Both an initial valid insert and a subsequent valid upsert succeeded; invalid insert/update payloads remained rejected.
- This is a local SQLite compatibility check only, not a Cloudflare D1 integration test.

## Run 163 — cover insecure CORS configuration

- Confirmed the Worker already requires HTTPS for both configured and supplied CORS origins. Added a missing regression proving that a matching HTTP `Origin` and HTTP `ALLOWED_ORIGIN` are still rejected.
- The Worker suite now declares 31 cases; repository inventory declares 214 total (203 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 162 — refresh deployment test inventory

- Updated the deployment-status overview to reflect the latest checked-in Worker suite count (30) and repository inventory (213 total: 202 Node + 11 Python).
- No code or test behavior changed.

## Run 161 — local SQLite migration smoke check

- Exercised the new trigger migration against a local SQLite runtime: a valid singleton object/array snapshot was accepted; invalid JSON, non-object payloads, non-array source errors, and empty timestamps were rejected.
- This is a local SQLite smoke check, not a Cloudflare D1 integration test. No D1 database was provisioned or modified.

## Run 160 — make D1 validation migration non-destructive

- Reworked `0002_snapshot_constraints.sql` to add idempotent BEFORE INSERT and BEFORE UPDATE triggers instead of rebuilding the table. The triggers enforce JSON object payloads, JSON array source errors, and non-empty timestamps without copying or dropping existing data.
- Updated the Worker migration regression and Cloudflare instructions to reflect the trigger-based migration.
- Test counts are unchanged (30 Worker, 49 release-preflight; 213 total). Tests have not been executed against this GitHub revision; no D1 database was created or modified.

## Run 159 — preserve migration history and add D1 constraints

- Restored `0001_trends.sql` to its original schema and moved the JSON object/array and non-empty timestamp constraints into a new append-only `0002_snapshot_constraints.sql` migration.
- The new migration creates a constrained replacement table, copies the existing singleton row, then swaps tables. Invalid existing data causes the migration to fail rather than being silently discarded.
- Updated release-preflight required files and fixtures, Worker schema tests, and Cloudflare migration instructions to require both migrations in order.
- Test counts are unchanged (30 Worker, 49 release-preflight; 213 total). Tests have not been executed; no D1 database was created or modified.

## Run 158 — constrain D1 snapshot JSON

- Hardened the initial D1 migration: the singleton row remains constrained to ID 1; `payload` must be valid JSON object data; `source_errors` must be a valid JSON array; and `generated_at` cannot be empty.
- Added a Worker-suite regression that checks these migration constraints.
- The Worker suite now declares 30 cases; repository inventory declares 213 total (202 Node + 11 Python). Tests have not been executed against this GitHub revision. No D1 database was created or modified.

## Run 157 — honor zero max-age directives

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-16`.
- Response `Cache-Control: max-age=0` is now treated as requiring revalidation: such responses are not persisted and replace no prior cached entry. Request `Cache-Control: max-age=0` forces a network refresh instead of serving a stale Cache Storage entry.
- Added three regression cases for response storage, stale-entry eviction, and request revalidation. The service-worker suite now declares 48 cases; repository inventory declares 212 total (201 Node + 11 Python).
- Tests have not been executed against this GitHub revision.

## Run 156 — honor request cache-control headers

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-15`.
- Requests with `Cache-Control: no-store` now bypass service-worker interception. Requests with `Cache-Control: no-cache` or `Pragma: no-cache` bypass cached content and use the network refresh path, just like the corresponding Fetch `Request.cache` modes.
- Added three regression cases for request header behavior. The service-worker suite now declares 45 cases; repository inventory declares 209 total (198 Node + 11 Python).
- Tests have not been executed against this GitHub revision.

## Run 155 — correct local-host matching expressions

- Corrected the hostname normalization and IPv4-literal regular expressions in the new upstream-link filter so trailing dots and dotted IPv4 addresses are recognized as intended.
- Test counts are unchanged. The Worker module and its test file are syntax-checked; tests have not been executed.

## Run 154 — reject local and reserved trend-link hosts

- Upstream Hacker News links now reject IP-literal hosts and reserved/local hostnames, in addition to non-HTTPS schemes, credentials, and non-default ports. Unsafe links use the canonical Hacker News item URL.
- Extended the existing URL regression with a loopback IP link. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 153 — restrict upstream trend-link ports

- `safeHttpsUrl` now rejects HTTPS links with non-default ports, in addition to rejecting non-HTTPS schemes and embedded credentials. Unsafe Hacker News links fall back to the canonical item URL.
- Extended the existing upstream URL regression with a non-default-port Hacker News link. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 152 — cover duplicate top-level Worker keys

- Extended the duplicate-key regression to include a repeated top-level Worker `name`, in addition to D1 ID, allowed origin, and Cron assignments.
- Test counts are unchanged. Syntax checks pass; the Node test suite has not been executed.

## Run 151 — remove duplicated release-gate code

- Removed a duplicated legacy Wrangler-validation block and the stray tail left by the unique-key helper edit. The intended comment-aware, unique-key parser remains as the single active configuration-validation path.
- This was a source-integrity correction. Syntax is rechecked after the cleanup; test counts are unchanged and tests remain unexecuted.

## Run 150 — repair unique-key parser and test fixtures

- Repaired the unique-key TOML helper after a malformed source insertion and corrected the duplicate-key fixtures to write actual newline-separated TOML assignments.
- The affected script and test file are syntax-checked after this correction. Test counts are unchanged; the suite has not been executed.

## Run 149 — reject duplicate Wrangler keys

- Added a unique-key reader for top-level Worker metadata and active `[vars]`, D1, and `[triggers]` values. Duplicate assignments no longer pass by matching only the first occurrence.
- Added regression cases for duplicate `database_id`, `ALLOWED_ORIGIN`, and `crons` assignments.
- The release-preflight suite now declares 49 cases; repository inventory declares 206 total (195 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 148 — correct duplicate-table test line breaks

- Corrected the duplicate `[vars]` / `[[d1_databases]]` regression to append actual TOML lines rather than literal backslash-n text.
- Test counts are unchanged. Syntax was checked; tests have not been executed against this GitHub revision.

## Run 147 — test duplicate vars and D1 tables

- Added regression coverage for duplicate active `[vars]` and `[[d1_databases]]` tables, complementing the existing duplicate-`[triggers]` case.
- The release-preflight suite now declares 48 cases; repository inventory declares 205 total (194 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 146 — assert every commented Wrangler blocker

- Expanded the commented-configuration regression to assert all missing active values are reported: Worker name, entrypoint, compatibility date, vars table/origin, D1 table/binding/name/ID, and triggers table/Cron.
- Test counts are unchanged. Tests have not been executed against this GitHub revision.

## Run 145 — correct duplicate-table fixture newline handling

- Corrected the duplicate-Wrangler-table regression fixture so it appends actual TOML lines rather than literal backslash-n characters.
- Test counts are unchanged. Syntax was checked; tests have not been executed against this GitHub revision.

## Run 144 — reject duplicate Wrangler tables

- The release gate now requires exactly one active `[vars]` table and exactly one active `[triggers]` table, in addition to the single D1 array-of-tables section.
- Added a regression for a duplicate active `[triggers]` table, which is invalid TOML and must not be accepted as a valid Cron configuration.
- The release-preflight suite now declares 47 cases; repository inventory declares 204 total (193 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 143 — validate required Worker and D1 metadata

- The release gate now validates active top-level Wrangler `name`, exact `main = "src/worker.js"`, and a real calendar `compatibility_date`.
- The active D1 section must now include a valid `database_name` as well as the `DB` binding and nonzero UUID-shaped database ID.
- Updated the test fixture to represent a complete Worker configuration and added two regression cases covering missing/invalid Worker metadata and missing D1 database name.
- The release-preflight suite now declares 46 cases; repository inventory declares 203 total (192 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 142 — validate active Wrangler configuration

- Replaced whole-file regex checks with comment-aware parsing of the active `[vars]`, `[[d1_databases]]`, and `[triggers]` sections.
- The release gate now requires exactly one active D1 database section, an active `binding = "DB"`, a nonzero UUID-shaped database ID, the exact active `ALLOWED_ORIGIN`, and exactly one active every-minute Cron Trigger. Commented-out examples can no longer satisfy these checks.
- Added a regression that comments out every valid Wrangler line and verifies that each configuration requirement blocks release.
- The release-preflight suite now declares 44 cases; repository inventory declares 201 total (190 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 141 — require canonical HTTPS endpoints

- The release gate now requires the configured site origin to equal its canonical `URL.origin` and the Worker endpoint to equal its canonical `URL.href`. This rejects trailing slashes on the origin, explicit default ports, and non-canonical host casing that can cause origin/CORS mismatches.
- Added a regression for trailing-slash and explicit-port site origins plus an explicit-port Worker URL.
- The release-preflight suite now declares 43 cases; repository inventory declares 200 total (189 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 140 — detect bare reserved host labels

- Extended reserved-host detection to catch bare `localhost`, `test`, `invalid`, `example` and `local` hostnames, as well as their subdomains.
- Added a web-manifest regression for `https://localhost/`. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 139 — cover the full baseline CSP contract

- Added a regression that independently removes `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, and `upgrade-insecure-requests` and verifies that each omission blocks release.
- The release-preflight suite now declares 42 cases; repository inventory declares 199 total (188 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 138 — normalize fully qualified hostnames

- Reserved-host and private-IP checks now strip trailing DNS root dots before classification. This closes a bypass where a reserved host such as `example.com.` could evade hostname suffix matching.
- Added a web-manifest regression for a trailing-dot reserved hostname. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 137 — detect protocol-relative placeholder URLs

- Expanded site-file URL scanning to recognize protocol-relative URLs such as `//preview.example.net/`, in addition to explicit HTTP and HTTPS URLs.
- Added a regression case for a reserved-domain protocol-relative web-manifest URL. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 136 — reject private IPs in site-file URLs

- Extended the shared reserved-host predicate to treat private, loopback, link-local, documentation and other blocked IP ranges as placeholders when they appear in scanned site-file URLs, not only when used as the configured site or Worker endpoint.
- Extended the manifest regression to cover a private IPv4 address. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 135 — restrictive baseline Content Security Policy

- The release gate now requires `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`, and `upgrade-insecure-requests`, in addition to the existing exact script/style/image/connect source allowlists.
- Updated the release-preflight fixture to represent the stricter baseline and added regressions for wildcard `default-src` and missing `object-src 'none'`.
- The release-preflight suite now declares 41 cases; repository inventory declares 198 total (187 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 134 — unified reserved-host scanning

- Centralized reserved-host detection so URL configuration validation and site-file placeholder scanning share the same rules: example.com/.net/.org and subdomains, plus reserved `.example`, `.invalid`, `.test`, `.localhost` and `.local` names.
- Placeholder scanning now parses URLs rather than matching only a few domain spellings. SVG files were added to the scanned site-file types.
- Extended the web-manifest regression to cover both an example.com subdomain and the reserved `.test` domain. Test counts are unchanged; tests have not been executed against this GitHub revision.

## Run 133 — scan web manifests and hosting headers

- Expanded the release placeholder scan to include `.webmanifest` files and the extensionless Cloudflare `_headers` file. This closes a gap where reserved-domain placeholders in the web app manifest or hosting headers could escape the scan.
- Added a regression case for a reserved-domain `start_url` in `manifest.webmanifest`.
- The release-preflight suite now declares 39 cases; repository inventory declares 196 total (185 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 132 — verify reserved-domain placeholder scan

- Extended the reserved-domain regression to verify not only the site-origin and Worker URL validators, but also placeholder scanning of HTML content containing a subdomain of `example.com`.
- No test-count change. Tests have not been executed against this GitHub revision.

## Run 131 — reject reserved example-domain subdomains

- Tightened release URL validation to reject `example.com`, `example.net`, `example.org` and all their subdomains, not just the apex domains.
- Expanded placeholder scanning to detect those reserved domains when embedded in site files, regardless of hostname case.
- Added a regression case for reserved site-origin and Worker subdomains.
- The release-preflight suite now declares 38 cases; repository inventory declares 195 total (184 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 130 — require regular-file precache targets

- Hardened `scripts/release-preflight.cjs`: every service-worker precache target other than the root URL must now be a regular file, not a directory or symlink.
- Added a regression case proving that a directory cannot satisfy a precache dependency.
- The release-preflight suite now declares 37 cases; repository inventory declares 194 total (183 Node + 11 Python).
- Tests have not been executed against this GitHub revision. CI remains disabled.

## Run 129 — forced-reload eviction regression

- Added a regression case proving that a forced reload removes an older cached response when the fresh response changes to `Cache-Control: no-store`.
- This covers the forced-reload path separately from normal background refresh and navigation, all of which now use the same cache-update helper.
- The service-worker suite now declares 42 cases; repository inventory declares 193 total (182 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 128 — exact precache key protection

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-14`.
- Cache pruning previously protected any URL whose pathname matched a core path, including arbitrarily many query-string variants. It now protects only exact canonical precache URLs; versioned variants count toward the 120-entry runtime cap and can be pruned.
- Updated the test Cache Storage mock to preserve query strings and added a regression that creates 106 stylesheet variants, verifies the exact core stylesheet remains protected, and confirms the oldest variant is pruned.
- The service-worker suite now declares 41 cases; repository inventory declares 192 total (181 Node + 11 Python). Tests have not been executed against this GitHub revision.

## Run 127 — honor force-cache requests

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-13`.
- Static asset requests with `cache: "force-cache"` now return an existing Cache Storage entry without background revalidation. On a miss, they fetch once and store the response only if it passes the shared cache policy.
- Added two regression cases for hit and miss behavior. The service-worker suite now declares 40 cases; repository inventory declares 191 total (180 Node + 11 Python).
- Tests have not been executed against this GitHub revision.

## Run 126 — honor only-if-cached requests

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-12`.
- Requests using `cache: "only-if-cached"` now consult Cache Storage only. A hit is returned directly; a miss returns HTTP 504 without triggering a network fetch. API, cross-origin and explicitly excluded routes remain outside this handling.
- Added two regression cases for cache hit and miss behavior. The service-worker suite now declares 38 cases; repository inventory declares 189 total (178 Node + 11 Python).
- Tests have not been executed against this GitHub revision.

## Run 125 — improve Cache Storage test fidelity

- Updated the mocked Cache Storage harness to track actual request-path entries and cloned response bodies. Cache reads now return only seeded or previously stored entries rather than returning one generic cached response for every URL.
- Precache writes, runtime writes, deletes, key enumeration and offline-page fallback now share the same mock state. This makes cache-first and eviction assertions more representative while remaining a Node mock, not a browser integration test.
- Test declarations remain 36 service-worker cases and 187 total. Tests have not been executed against this GitHub revision.

## Run 124 — MIME allowlist regression coverage

- Added four mocked cases covering valid CSS with charset, JSON data, web-manifest MIME, and rejection of a known static asset with no content type.
- The service-worker suite now declares 36 cases; repository inventory declares 187 total (176 Node + 11 Python).
- No runtime code changed in this run. Tests have not been executed against this GitHub revision.

## Run 123 — validate static asset MIME types

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-11`.
- Known static extensions now require an appropriate response MIME type before caching: JavaScript/MJS, CSS, JSON, web manifests, SVG/raster images and common font formats. Charset parameters are normalized before comparison; HTML fallbacks and missing MIME types remain rejected for static assets.
- Added three regression cases for incorrect JavaScript MIME, incorrect CSS MIME, and valid JavaScript MIME with a charset.
- The service-worker suite now declares 32 cases; repository inventory declares 183 total (172 Node + 11 Python).
- Tests have not been executed against this GitHub revision. MIME behavior still needs browser validation against the actual hosting headers.

## Run 122 — close cache-policy eviction gaps

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-10`.
- Review found that unsafe response policies evicted prior entries only in the forced reload path; the normal cache-first refresh path did not evict them, and navigation did not evict them either. Consolidated storage/eviction into one helper and applied it to navigation, forced reload and normal asset refresh.
- Removed a duplicated unsafe-policy branch in the forced reload path.
- Added three regression cases for `no-store` / `private` policy changes on normal asset refresh and `no-store` navigation. The service-worker suite now declares 29 cases; repository inventory declares 180 total (169 Node + 11 Python).
- Tests have not been executed against this GitHub revision.

## Run 121 — global no-store request bypass

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-9`.
- A request with `cache: "no-store"` now bypasses service-worker interception globally, including navigation routes. This closes a gap where the static-asset branch honored the request mode but navigation could still be cached.
- Added a navigation regression case. The service-worker suite now declares 26 cases; repository inventory declares 177 total (166 Node + 11 Python).
- Tests have not been executed against this GitHub revision. Browser navigation and cache-mode behavior remain unverified.

## Run 120 — bypass sensitive and partial requests

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-8`.
- Requests carrying an `Authorization` header or a `Range` header now bypass service-worker interception. This avoids placing authenticated responses into the shared runtime cache and avoids serving a full cached representation for a partial-content request.
- Added two mocked regression cases. The service-worker suite now declares 25 cases; repository inventory declares 176 total (165 Node + 11 Python).
- Tests have not been executed against this GitHub revision. Real browser request and range semantics remain unverified.

## Run 119 — evict stale entries after cache-policy changes

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-7`.
- When a fresh network response carries `no-store`, `no-cache`, `private`, `must-revalidate`, or `Vary: *`, the service worker now removes any older cached copy for that request rather than leaving a stale entry available for later offline use.
- Added two mocked regression cases for policy changes from previously cacheable to `no-store` and `Vary: *`. The suite now declares 23 service-worker cases; the repository inventory declares 174 total (163 Node + 11 Python).
- Tests have not been executed against this GitHub revision. Browser storage behavior remains unverified.

## Run 118 — explicit request cache modes

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-6`.
- Requests with `cache: "no-store"` now bypass the runtime cache and are not persisted. Requests with `cache: "reload"` or `cache: "no-cache"` bypass cached content, fetch from the network, and refresh the cache only when the response passes the existing cache policy.
- Added three mocked regression cases for these request modes. The service-worker suite now declares 21 cases; repository inventory declares 172 total (161 Node + 11 Python).
- Tests have not been executed against this GitHub revision. The mock harness does not replace real browser Request/CacheStorage lifecycle testing.

## Run 117 — stricter cache-control handling

- Bumped the cache namespace to `pulsegrid-static-v76-5`.
- The service worker now declines to persist responses marked `private`, `no-cache`, or `must-revalidate`, in addition to `no-store` and `Vary: *`. This prevents account-specific responses from entering the shared origin cache and avoids serving responses that require revalidation through the cache-first path.
- Added three mocked regression cases; the service-worker suite now declares 18 cases and the repository inventory declares 169 total (158 Node + 11 Python).
- Tests have not been executed against this GitHub revision. Browser Cache Storage semantics and live response behavior remain unverified.

## Run 116 — service-worker cache policy

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-4`.
- Static and navigation responses now respect an explicit `Cache-Control: no-store` directive and reject `Vary: *` before writing to Cache Storage. This avoids persisting responses whose origin policy or representation semantics make storage unsafe.
- Added three mocked regression cases for `no-store`, `Vary: *`, and HTTP 206 partial responses. The service-worker suite now declares 15 cases; the repository inventory declares 166 total tests (155 Node + 11 Python).
- Tests have not been executed against this GitHub revision. These are source-level changes and declared regression coverage, not a browser lifecycle or Cache Storage integration pass.
- CI remains disabled. No deployment, Cloudflare changes, paid services, or production configuration was performed.

## Run 68 validation update

The recovered frontend candidate now has a second ZIP revision with current checked-in age/BMI scripts and local test harnesses. The static checker reports 99 HTML pages and 76 tools with valid local links; JavaScript/MJS and Worker syntax checks pass; manifest JSON and ZIP CRC checks pass. The 20-case calculator suite passed 20/20 under the New York timezone. An additional eight-case mocked Worker check passed 8/8, and the Worker payload passed the frontend's trend-visibility gate for both trusted sources.

This is validation of a local recovery candidate only. The complete frontend is not yet synchronized into `main`, and no production deployment has been performed.


## Run 68 — release-gate and static audit

- Added `scripts/release-preflight.cjs`, a dependency-free release gate. It checks required frontend/Worker files, scans all HTML/XML/JSON/webmanifest files for `example.com`, checks the indexing lock, verifies the Worker endpoint, requires a configured `wrangler.toml`, and keeps the admin page noindex.
- Tested the gate against the recovered candidate: it correctly reports four blockers — placeholder canonical domain (first found in `about.html`), robots disallow-all, blank Worker URL, and missing configured Wrangler file.
- Static accessibility/security scan found no missing image alt attributes, unlabelled form controls, unnamed buttons, unsafe `target=_blank` links, executable inline scripts, or `eval` / `new Function` / `document.write` use in local scripts.
- Six PDF pages still load pinned `pdf-lib@1.17.1` without SRI. Do not reuse an SRI hash for a different build; resolve from exact UMD bytes or vendor/review the library.
- Run 68 local rerun: recovered candidate static checker passed (99 pages, 76 tools), calculator suite passed 20/20, candidate Worker mock suite passed 8/8, and all local JS/MJS, service worker and Worker syntax checks passed.
- No live browser, Cloudflare, D1, Cron, DNS, production or performance validation was performed.

**Release remains blocked.** Complete frontend source is not synchronized into `main`; production domain and Cloudflare settings remain intentionally unset.

### Run 68 v3 handoff update

The latest local candidate package (v3) contains 217 files, 99 HTML pages and 76 tools. It includes a zero-dependency release preflight script and static security/accessibility audit. Revalidation: site checker passed; calculator tests 20/20; candidate Worker tests 10/10; syntax checks and ZIP integrity passed. Preflight correctly blocks on the placeholder production domain, safe robots disallow rule, blank Worker endpoint, and missing configured `wrangler.toml`. Full static source is still not synchronized into GitHub `main`; no deployment occurred.


### Service-worker regression suite

Added `tests/service-worker.test.cjs` with five mocked checks: admin/feed/API/cross-origin bypass, non-GET bypass, offline navigation fallback, safe old-cache cleanup, and precache allowlist. The suite passes 5/5 locally against the recovered service worker. This does not replace browser lifecycle/cache testing.

### Run 68 v4 handoff update

Candidate v4 contains 219 files and all three regression suites. Latest local validation: 20/20 calculator tests, 10/10 Worker tests, 5/5 service-worker tests, 99-page/76-tool static checker passed, syntax checks passed, and ZIP CRC passed. Release preflight continues to correctly block the placeholder domain, robots disallow-all, blank Worker endpoint and missing configured Wrangler file. GitHub `main` still lacks the complete static frontend.

## Run 69 status

The service worker was hardened for offline failures and now has six mocked regression cases. A local release preflight script and release-gate document were added. Checked-in test coverage is 20 calculator + 10 Worker + 6 service-worker cases; the separate recovery ZIP uses an 10-case Worker harness.

The latest local recovery candidate is v3 (222 files, 99 HTML pages, 76 tools; SHA-256 `edae6baa095665d9f84bc480f5de7f6859f39dce8206ec6853034305921d9deb`). It passed static link, syntax, JSON, ZIP, and local mocked test checks. Browser-level smoke testing was attempted but blocked by this runtime. Production remains blocked by missing synchronized source, unset domain/Worker configuration, and `example.com` placeholders.


Run 70 CPU-risk reduction: the candidate Worker now rejects upstream JSON bodies above 256 KiB before parsing. This bounds worst-case input but does not prove the Workers Free 10 ms CPU budget; measure actual scheduled CPU after a real Cloudflare deployment.

## Run 71 — recovery package re-alignment

The local recovery candidate was aligned with the latest checked-in Worker (256 KiB upstream JSON cap), current release-preflight/configuration scripts, and their regression tests. The service-worker source was aligned with the current checked-in version and gained a sixth regression case for serving cached static assets while offline.

Latest local validation against candidate v7:
- 20/20 calculator tests
- 10/10 Worker tests
- 6/6 service-worker tests
- 7/7 release-preflight tests
- 3/3 Python site-configuration tests
- 99-page/76-tool static checker passed, including metadata and basic accessibility checks
- All local JS/MJS syntax checks, Worker/service-worker syntax, JSON/webmanifest parsing and CSS asset references passed
- ZIP integrity passed

The release preflight intentionally exits non-zero because the real domain, Worker URL and configured `cloudflare/wrangler.toml` are absent and the recovered public URLs still use `example.com`. No live Cloudflare or browser validation was performed. Candidate v7 is a review artifact, not a production release.

### Run 71 follow-up — CORS and offline regression coverage

Added two Worker tests for exact-origin OPTIONS preflight and rejection of preflight without an Origin header. The checked-in Worker suite now has 12 cases. The service-worker suite now has six cases, including a cached-static-asset offline fallback regression. The current local candidate v8 passes 48/48 mocked/unit cases (20 calculator, 12 Worker, 6 service worker, 7 release preflight, 3 Python configuration) and the 99-page/76-tool static checker.

Candidate v8 SHA-256: `f87e406ce94ecea720e5c61910d15cc2a80b22956b99efa20e34db5ab5f2ba78`. This package includes the latest 256 KiB Worker response cap and current configuration/preflight scripts. Production remains blocked and no live deployment test has been performed.

### Run 71 candidate v9 — final audit expansion

Candidate v9 supersedes earlier handoff archives. It contains the latest Worker source and 12 Worker tests, six service-worker tests, the 20-case calculator suite, seven release-preflight tests, three Python configuration tests, and the enhanced static checker. It passes all 48 tests. The checker also confirms 76 unique tool-index records map to 76 existing pages, 96 canonical URLs exactly match 96 unique sitemap locations, and all service-worker precache assets exist.

Artifact SHA-256: `20eb900fdf446f8dcce218c77585e5fb9a39d6d23ec6eafd7190e52996c349ec`. The release preflight still correctly blocks on missing production origin, Worker URL and configured Wrangler file, plus `example.com` placeholders. No live deployment or browser pass is claimed.

### Run 71 trend trust-gate coverage

Added `tests/trend-visibility.test.cjs` with seven cases against the actual frontend `selectVisibleTrends` module. The tests confirm the stale October seed record is hidden, fresh Hacker News/GitHub records remain visible, stale or unknown sources are suppressed, only HTTPS URLs are accepted, duplicate IDs are removed, and stale/future source timestamps are rejected. The candidate now passes 55/55 local mocked/unit tests. This is frontend contract validation, not live feed availability.

### Run 71 candidate v10 — trend trust regression

Added seven tests against the actual frontend trend visibility module. They verify that the seeded October placeholder is hidden and that only recent HTTPS-linked items from Hacker News/GitHub pass. Unknown sources, stale-source flags, duplicate IDs, stale timestamps and implausibly future timestamps are rejected.

Candidate v10 passes 55/55 local mocked/unit tests (20 calculator, 12 Worker, 7 trend visibility, 6 service worker, 7 release preflight, 3 Python configuration). Static validation confirms 99 HTML pages, 76 tools, one-to-one tool index mapping, exact canonical/sitemap equality for 96 public pages and complete service-worker precache assets. SHA-256: `e3c775f94fbb12bf05043dab577a76ad6851722fde7b6f4e5ba39bc3480652e8`. No live providers, browser or Cloudflare deployment were tested.

### Run 71 minimal trend-source synchronization

Imported `assets/trend-visibility.mjs` and the intentionally stale `data/trends.json` seed record into `main` because the new provenance regression tests depend on those exact files. The stale `Seed` record is explicitly rejected by the UI gate and remains non-public. This is a narrow test dependency import, not the complete frontend synchronization. The rest of the site assets/pages remain absent.

### Run 71 candidate v11 — SEO configuration safety

The guarded site configuration helper now adds missing `og:type`, `og:title`, `og:description`, `og:url` and `twitter:card` metadata using existing page titles, descriptions and canonical URLs. It skips noindex pages and preserves the robots disallow-all policy unless both explicit indexing flags are supplied. A whole-candidate dry run against a temporary preview origin completed all five social tags on 96 public pages and left the three noindex pages untouched.

Candidate v11 passes 52/52 Node tests plus 3/3 Python configuration tests (55 total), the 99-page/76-tool static checker and ZIP integrity. SHA-256: `9561b64db77248e02a5f06684735db7f1bafd0e3568909f88fa0b8daad63a683`. A headless Chromium attempt timed out because of this runtime's browser/DBus/proxy constraints; no browser pass is claimed.

### Run 71 candidate v12 — endpoint and D1 guard hardening

The site configurator and release preflight now reject private, loopback and link-local IP addresses as site or Worker endpoints. D1 preflight wording now accurately describes what it can prove: a nonzero UUID-shaped identifier, not the existence of the database. The release gate still requires the owner to verify the identifier in Cloudflare.

Candidate v12 passes 53/53 Node tests plus 3/3 Python configuration tests (56 total), the 99-page/76-tool static checker, syntax checks and ZIP integrity. An isolated configuration fixture using a temporary preview origin and UUID-shaped D1 fixture passes preflight; this is not a live Cloudflare validation.

Artifact SHA-256: `b1f09768e37d7bbce13915ff9c17f514fa9e49ba8ab860edab584e943c8c9306`.

### Run 71 PDF CDN integrity

The six PDF tool pages in the recovery candidate now use the version-pinned cdnjs pdf-lib 1.17.1 UMD file with SHA-256 SRI and `crossorigin="anonymous"`. CSP was narrowed to the required CDN host, and the static checker now requires SRI for every external script. Hash source: cdnjs/cdnjs versioned asset, Git blob `edb12c72cdaa11b608eb5967cf1531892b7f3b31`. Browser-level CDN/SRI acceptance remains unverified because Chromium could not complete in this environment.

### Run 71 candidate v13 — external script integrity

Candidate v13 passes 56/56 local tests and the expanded static checker. All six PDF tools now use the version-pinned cdnjs pdf-lib 1.17.1 UMD asset with SHA-256 SRI and anonymous CORS. CSP is restricted to the required CDN host for scripts, and the static checker rejects any external script without SRI. ZIP integrity passes.

Candidate v13 SHA-256: `5382dc6628425413b93f09cd6b4deac564ae529b52772216da349b53a06f6362`. Browser-level SRI acceptance remains unverified due to the Chromium runtime limitation.

### Run 71 candidate v14 — pin the PDF dependency policy

Candidate v14 adds strict static enforcement for the exact pdf-lib 1.17.1 UMD CDN URL, its computed SHA-256 SRI value, anonymous CORS, and the matching CSP script-src allowlist. The checker now fails if the URL, version, hash or CSP host drifts. All 56 local tests and the expanded static checker pass; ZIP integrity passes.

Candidate v14 SHA-256: `b26edc8f471f20bc23872ffaecf9cdc0d3d1cfe4e734f93aa79fa5b7b0a5559a`. Real-browser CDN/SRI verification remains outstanding.

### Run 72 candidate v15 — privacy transparency

Candidate v15 adds an explicit privacy disclosure that QR input text/URLs are sent to api.qrserver.com and warns against entering passwords, tokens, personal data or confidential content. The policy also names the pdf-lib CDN and clarifies local processing of selected PDF/image files. The static checker now enforces both provider disclosures and the exact pinned PDF CDN URL/version/SRI/CSP policy; three Python privacy tests were added.

Candidate v15 passes 53 Node tests plus 6 Python tests (59 total), the 99-page/76-tool static checker, syntax/JSON checks and ZIP integrity. SHA-256: `1d6482ea075abe2a5016fff478a7a60b61ca86e25b8c62c31592c543c1f83c45`. This candidate remains a local handoff archive; full frontend synchronization, browser testing and live Cloudflare validation remain open. No deployment, CI activation, DNS or spending.

### Run 71 candidate v16 — complete non-public IP guard

The release preflight now rejects private, loopback, link-local, carrier-grade NAT, documentation, benchmarking, multicast and reserved IPv4 ranges for both site and Worker endpoints. The Python configurator applies IP address classification and rejects multicast/reserved/unspecified IP literals. This is configuration validation only; it does not resolve hostnames or verify DNS ownership.

Candidate v16 passes 56/56 local tests, the expanded 99-page/76-tool checker, syntax checks and ZIP integrity. SHA-256: `6f4c7ef2311c811dc551ab764d20b44847dc8ebb3992f530718b13ed1db39daf`.

### Run 71 candidate v17 — accessibility structure gate

The static HTML checker now also enforces one H1 per page, no skipped heading levels, and accessible names for all links, including text, image-alt, ARIA-label and title cases. It continues to check labeled controls, button names, image alt attributes, duplicate IDs/attributes, local dependencies, tool index, sitemap, service-worker precache and external-script SRI/CSP.

Candidate v17 passes 56/56 local tests, the expanded static checker across 99 HTML pages/76 tools, syntax checks and ZIP integrity. SHA-256: `bd495118143a80041010b4d9afe6614b7d0b66cb0f26b2933a267228df66b2a5`.

### Run 73 candidate v16 — deal/opportunity feed trust hardening

Candidate v16 adds hardened pure validators for deal and opportunity feeds. They reject HTTP links, embedded URL credentials, IP literals, localhost/reserved domains, duplicate IDs and malformed or stale records. Input processing is capped at 100 records; deal prices and opportunity compensation are bounded and validated against supported currencies, periods and record types.

Ten Node regression tests cover valid records, freshness/expiry, unsafe URLs, duplicate suppression, record bounds, currencies, prices, kinds and compensation. Candidate v16 passes 63 Node plus 6 Python tests (69 total), the 99-page/76-tool static checker, syntax/JSON/SRI/CSP checks and ZIP integrity. Artifact SHA-256: `c8e70411bf87be2fa4ee3c086f1f2aa154d91840c60c707c3cbbaefcf5f611bc`. The listing feeds remain empty; no unverified claims are shown. The full frontend remains unsynchronized to `main`; browser/live Cloudflare validation and production configuration remain open.

### Run 74 candidate v17 — browser-local analytics safeguards

Candidate v17 hardens the local telemetry module against malformed or tampered localStorage, unexpected event field types, oversized counters and unsafe path-derived tool slugs. It retains explicit opt-in, 30-day retention, a 500-event cap, aggregate-only export and deletion when consent is disabled. Eleven new tests cover the telemetry boundary.

Candidate v17 passes 74 Node plus 6 Python tests (80 total), the 99-page/76-tool static checker, syntax/JSON/SRI/CSP checks and ZIP integrity. SHA-256: `e52b19433f6b1d95c02b015ddd11d2a3e3ca3e0da0f08af3fef6246180e38efa`. This is still a local handoff package; full frontend source synchronization, browser tests and live Cloudflare validation remain outstanding.

### Run 71 candidate v18 — on-demand PDF engine

The six PDF pages no longer fetch pdf-lib during initial page load. `assets/pdf-tool-core.js` loads the pinned UMD asset only after a user starts a PDF action, applies the audited SRI and anonymous CORS, shares one in-flight download between concurrent actions, and resets after failure for retry. Privacy copy now explains the third-party request happens on use, not on page load.

Added five mocked PDF loader tests: lazy loading, exact URL/SRI/CORS, concurrent deduplication, safe failure state and retry. Candidate v18 passes 58/58 Node tests plus 3/3 Python tests (61 total), the 99-page/76-tool static checker and ZIP integrity.

Candidate v18 SHA-256: `7fb03aef724a728fc6b07ca6a14827b9b81c0c64d06acd930c9611d4b7084542`.

### Run 75 candidate v18 — static performance budget

Candidate v18 adds a 40 KB HTML-page budget, 50 KB JS/CSS per-file budgets and a 200 KB summed-gzip budget across HTML plus assets. The current measured baseline is 149,644 bytes for 99 HTML pages and 98 asset files. Four Python tests and the static checker enforce the budget.

Candidate v18 passes 74 Node plus 10 Python tests (84 total), static site checks, syntax/JSON/SRI/CSP checks and ZIP integrity. SHA-256: `a469b746e5ea84ab8677214275fe34cc5e519dabaea192806f356482c8377d2f`. This is a static transfer-size baseline, not browser or Core Web Vitals validation.

### Run 76 candidate v19 — upstream trust boundaries

Candidate v19 adds three Worker regression tests: redirect responses are rejected, unsafe Hacker News/GitHub item URLs are replaced with safe HTTPS fallbacks, and empty provider result sets are treated as failed/stale refreshes rather than fresh data.

Candidate v19 passes 77 Node plus 10 Python tests (87 total), the 99-page/76-tool static checker, syntax/JSON/SRI/CSP/performance checks and ZIP integrity. SHA-256: `5a83bfdd39d6f0646f68f1d8d4fdbe7420b7c40821a7ee228f9b08f334029ecc`. All provider responses are mocked in tests; no live Worker, D1 or Cron validation is claimed.

### Run 77 candidate v20 — service-worker cache revision

Candidate v20 increments the cache namespace to `pulsegrid-static-v76-2`, forcing the updated telemetry/listings assets to be re-precached on the next service-worker installation. A new regression test checks the exact cache key.

Candidate v20 passes 78 Node plus 10 Python tests (88 total), the 99-page/76-tool static checker, syntax/JSON/SRI/CSP/performance checks and ZIP integrity. SHA-256: `0ee43c6eec7a8dcfb1a098476347e64ee101079f1e9d8da06629338838f69d8b`. Browser lifecycle, live Worker and Cloudflare checks remain outstanding.

### Run 78 candidate v21 — Worker clock-skew guard

Candidate v21 rejects snapshots more than 60 seconds in the future from being reported healthy and marks future source timestamps stale if a provider refresh fails. Two Worker regression tests cover these paths.

Candidate v21 passes 80 Node plus 10 Python tests (90 total), static site/performance, syntax/JSON/SRI/CSP and ZIP integrity checks. SHA-256: `0d5969b47ad3c5e0a13c7ba4240f7c80e4aff07fdb7f9daf7fba23fb90cc67e1`. Live Cloudflare/D1/Cron verification remains outstanding.


## Run 74 — discovery regression coverage and repository inventory

- Added `tests/discovery-core.test.cjs` with nine cases for type filtering, title ranking, salary/wage aliases, multi-token matching, saved-item ranking, consent-gated usage boosts, bounded limits, canonical tool routes and result de-duplication.
- Updated the README's current suite inventory to 91 Node.js test cases plus 3 Python configuration cases (94 total), and added the missing test commands. These are source-level test counts, not a claim that all tests were executed on this revision.
- Verified the current `main` tree contains 47 tracked paths, includes the discovery module and test, and has no `.github/workflows/` files. Latest verified commit: `c1a0f854d878c9030e3115612738841c9e5afc25`.
- No production deployment, CI activation, Cloudflare configuration, scheduled refresh, paid service, or indexing change was performed. The full static frontend is still not synchronized into `main`; release remains blocked.

### Run 78 — source modules and regression synchronization

Imported the pure listing validator, listing UI module, discovery core, opt-in local telemetry, runtime config and empty deals/opportunities feeds into `main`. Added regression suites for listing validation and telemetry, synchronized the service-worker cache to `pulsegrid-static-v76-2`, and expanded Worker coverage for redirects, unsafe URLs and empty provider results. Main now has 92 Node tests and 3 Python configuration tests.

Candidate v22 also includes the full recovered static frontend, the privacy/performance Python checks, and the lazy PDF loader. It passes 92/92 Node tests, 10/10 Python tests, the 99-page/76-tool checker and ZIP integrity. SHA-256: `96833867dcdbd8436916c8fe2bacdd72f98f66ad13cbd45129e3235b0f6b4328`.

The complete static pages, styles, tool pages and manifest are still not synchronized into `main`; no production deployment occurred.


## Run 79 — local regression entrypoint and dashboard completion

Added `scripts/test-all.sh` as a single dependency-free command for the nine Node.js suites and Python configuration tests; removed duplicate test invocations from the README and documented the separate release-gate command. Added `assets/admin.js` to connect the local privacy dashboard controls to the consent-gated telemetry API using text-only DOM rendering and aggregate-only export. These files were committed to `main`; this run did not execute the runner because the repository is accessed through GitHub file operations rather than a checked-out working tree. The runner and dashboard script still require local syntax/test execution and full-frontend integration. Production remains blocked: the complete static source and referenced styles are not synchronized into `main`, and no live Cloudflare or browser checks were performed.


## Run 80 — privacy dashboard regression coverage

Added seven mocked DOM tests for dashboard initialization, consent controls, local data clearing, aggregate export, search rendering and event summaries. The local test runner now includes this tenth Node.js suite; README count is 98 Node cases plus 3 Python cases (101 total). The test source and runner were reviewed through repository reads, but tests were not executed in this environment. The full production frontend remains absent from `main`; no deployment or live browser validation occurred.

### Run 79 — privacy and listing-source hardening

Removed free-form `message` values from the telemetry allowlist, changed aggregate counters to a null-prototype object, and made startup purge old analytics whenever consent is explicitly off. Added a regression case for legacy data under opt-out.

Listing validators now reject reserved example domains and their subdomains in addition to HTTP, credentials, IP literals and local/reserved suffixes.

Main now contains 93 Node tests and 3 Python configuration tests. Candidate v23 passes 93/93 Node tests, 10/10 Python checks, the static checker and ZIP integrity. SHA-256: `d46e70df0d82bc35e14852b349a97bbdf4f61dc05b2ed5c5f7272f77fb6f7d6b`.


## Run 81 — static-checker and regression-accounting fixes

Fixed a missing Python `gzip` import in `scripts/check_site.py`, which otherwise would raise `NameError` when the HTML/asset compression budget was evaluated. Audited the checked-in test declarations and corrected README counts to 100 Node.js cases plus 3 Python unittest methods (103 total). Also corrected the dashboard export test to inspect the generated anchor element rather than the export button. These are source-level corrections only; the full test runner and static checker have not been executed against this repository head. Production remains blocked by missing frontend source and live configuration.


## Run 82 — service-worker precache contract regression

Added a regression case that checks the service-worker `CORE` manifest contains the first-party app runtime, discovery, listings, telemetry, tool index and web-manifest dependencies. The README inventory now reflects 101 Node declarations plus 3 Python unittest methods (104 total). The test source and repository metadata were inspected through GitHub; the suite was not executed. The service worker still cannot install from the current incomplete `main` tree because the full frontend assets are not synchronized.


## Run 83 — release preflight Cron cardinality

Corrected a release-preflight test title so it describes the non-minute schedule actually exercised, and added a separate regression case proving that two Cron triggers are rejected. Recomputed the checked-in inventory: 102 Node.js cases across ten suites plus 3 Python unittest methods (105 total). README totals are aligned. Source-level review only; no tests were executed. Full frontend source synchronization remains the primary blocker.


## Run 84 — release preflight validates precache resources

The release preflight now requires `sw.js`, the web manifest and app icon, and parses the service-worker `CORE` manifest to reject any missing precache path. Its fixture now supplies a minimal valid cache manifest, and a regression case removes one declared dependency to verify the gate blocks it. This closes a gap where a production preflight could otherwise pass despite a service worker guaranteed to fail installation. The repository's current eight missing precache paths are now explicit blockers. Tests have not been executed; source-level changes only.


## Run 85 — precache path traversal protection

Hardened release preflight so every service-worker precache path is resolved and checked to remain inside the release root before existence is tested. A traversal-style cache path now blocks release. Added a dedicated regression test. The checked-in inventory is now 105 Node.js cases across ten suites plus 3 Python unittest methods (108 total). These changes are source-reviewed only; no test execution is claimed. The eight missing static frontend resources remain unresolved in `main`.

### Run 84 — admin dashboard, service-worker and Cron gates

Added seven admin-dashboard regression cases and hardened the dashboard to fail safely if the telemetry module is unavailable. Tests cover safe rendering of search strings, consent toggle, local data clearing and aggregate export. Added a service-worker CORE manifest contract test and a multiple-Cron rejection test.

Candidate v25 passes 102/102 Node tests and 12/12 Python checks, the 99-page/76-tool static checker, JS/MJS syntax checks and ZIP integrity. SHA-256: `15d0ea2f64d03a539709105e3c35d87d08f93732d74decbd9a6e47c9c80ea26b`.

No deployment or live Cloudflare changes were made. The complete static frontend remains a local candidate package rather than a synchronized GitHub tree.


## Run 86 — recovered frontend package reassembled and validated

Materialized the two recovered Library ZIPs into the working container and independently revalidated their ZIP CRCs and SHA-256 hashes. Reassembled a frontend recovery handoff from the 76-tool static archive plus the current hardened `admin.html` and `sw.js` from `main`. The resulting package contains 99 HTML pages (98 recovered + dashboard), 76 tool pages, a 76-record unique tool index, and 15 service-worker CORE paths.

Validation actually executed against the assembled package: all local HTML href/src targets resolve; all local CSS `url()` references resolve; every JavaScript/MJS file passes `node --check`; all JSON and web-manifest files parse; every CORE path exists; ZIP integrity passes. The package has 231 `example.com` occurrences across HTML and therefore is not production-ready. The Worker, D1 migration and Wrangler deployment config are deliberately not bundled because the older v10 Worker is incompatible with the current frontend freshness contract; use the separately reviewed current Worker source from this repository. Candidate ZIP: `PulseGrid-frontend-recovery-run85.zip`, SHA-256 `44f5acbb885aaf9b3edfb076cf1a27b517f7c468ba9a87299affa87313a5c245`. This artifact has not been synchronized to GitHub `main` and is not deployed.


## Run 87 — recovery package metadata polish

The frontend handoff package was rechecked with a lightweight HTML audit. It found that the 404 and offline utility pages lacked meta descriptions; both now have concise descriptions while retaining their existing `noindex` directives. The rerun confirms all 99 HTML pages have descriptions. Other audit findings: exactly one H1 per page, no duplicate IDs, no unlabeled form controls, no missing image alt/dimensions, no unnamed links/buttons, and no executable inline scripts. These are static checks only. Updated local handoff: `PulseGrid-frontend-recovery-run86.zip`, SHA-256 `f6de918d23fc547f0c3247022cc8876c0e61863be6ece6a08fa87a7e6ebbb958`.

### Run 85 — Worker timestamp integrity

The Worker now treats a snapshot timestamp more than 60 seconds in the future as unavailable, reports all sources stale, and refuses to mark future source timestamps fresh even when retry backoff defers a refresh. Added two regression cases for corrupted snapshot time and future source time.

Candidate v26 passes 104/104 Node tests, 12/12 Python checks, the 99-page/76-tool static checker, syntax checks and ZIP integrity. SHA-256: `612e088662252126c55f5395c06b202068502b702bda1a1ecbbdcf69813f06d8`. Live Cloudflare clock, D1 and Cron behavior remains unverified.


## Run 88 — PDF library loading and final frontend handoff validation

A source-to-package comparison found that the recovered ZIP's six PDF pages still eagerly loaded the old jsDelivr script, while its bundled `pdf-tool-core.js` predated the lazy loader in `main`. Corrected the handoff by replacing the helper with the current pinned cdnjs/SRI loader, removing all six eager CDN script tags, updating privacy text to disclose on-demand loading, and aligning CSP to cdnjs. Executed the exact checked-in five-case PDF loader regression suite against the package: 5/5 passed. Re-ran package checks: 99 HTML pages, 76 tool pages, 76 unique index entries, 15 valid CORE paths, 96 canonical URLs matching 96 unique sitemap locations, all JS/MJS syntax, JSON/web-manifest parsing, local HTML/CSS references, external script SRI/CORS, all page descriptions, and ZIP CRC passed. Static checks reported zero errors. The 231 `example.com` occurrences remain a production-domain blocker. Latest handoff: `PulseGrid-frontend-recovery-run87.zip`, SHA-256 `ffb48a7817873178bfe65af39f62bdc335374a15fd8d2ecd6d61ef1ace3698a7`. This remains a local artifact, not synchronized to `main` or deployed.

### Run 86 — local dashboard privacy boundary

The privacy suite now checks that the local dashboard is explicitly described as not password-protected, remains noindex/nofollow and receives Cache-Control: no-store. The static checker enforces the no-store response policy as well as the robots restriction.

Candidate v27 passes 104/104 Node tests and 13/13 Python checks, static site audit and ZIP integrity. SHA-256: `737c631a678f7068243cec5bf16a7d73480bf083944c10bf8daaf97e18c564a6`.


## Run 89 — frontend recovery handoff finalized

Updated the package's `RECOVERY-NOTES.md` with the PDF dependency reconciliation and exact validation scope. Repacked the handoff and rechecked ZIP integrity. Final artifact: `PulseGrid-frontend-recovery-final.zip`, SHA-256 `f097c81fa8a737f2a319bcbd61978c569411b27cb440094c0e055b0c00eac3ea`. The artifact contains the 76-tool frontend, hardened dashboard and service worker, and the current lazy PDF loader with its five passing regression cases. It is frontend-only: the current Worker/D1 source remains separate in `main`, production origin is unconfirmed, Worker runtime URL is blank, and `example.com` placeholders remain. No deployment.

### Run 87 — admin dashboard test alignment

Updated the dashboard regression harness to match the current text-node rendering implementation. It verifies missing-telemetry fallback, consent state, saved/tracked counts, escaped search text via textContent, unmatched searches, local clearing and aggregate export. No dashboard behavior relies on injecting user search strings as HTML.

Candidate v28 passes 104/104 Node tests and 13/13 Python checks, static site checker, syntax checks and ZIP integrity. SHA-256: `6ecb774306310c9312eb2a6639bcfacbd0a4777052bd8000bf6fb766d240ecd5`.


## Run 90 — release-preflight path canonicalization

Extended the release gate to reject non-canonical service-worker cache URLs, encoded traversal, query/fragment-bearing paths, and cache targets whose filesystem realpath escapes the release root through a symlink. Added regressions for encoded traversal and symlink escape. A fresh audit of test declarations also corrected stale README counts: 108 Node cases across ten suites plus 3 Python cases (111 total); Worker coverage is 17 and release-preflight coverage is 13. Source review only; these new changes have not been executed locally. The release gate remains blocked by missing full frontend source in `main`.


## Run 91 — trend URL credential hardening

The Worker now rejects HTTPS URLs containing username/password credentials before including provider items in the trend payload. This prevents deceptive userinfo URLs such as `attacker.example@github.com` from being emitted as apparently trusted links. Extended the existing provider URL regression fixture to cover the credential case. The suite declaration count remains 17 Worker cases; total checked-in inventory remains 108 Node plus 3 Python cases (111). Source review only; no tests executed on this revision.

### Run 88 — color contrast accessibility

The recovered candidate's light theme now uses darker accent/live-status text and hero emphasis colors, and the primary-button gradient was darkened for readable white text. Added three Python WCAG contrast tests for dark/light body, muted and accent text plus primary button gradient stops. All checked ratios meet 4.5:1.

Candidate v29 passes 104/104 Node tests and 16/16 Python checks, static checker, syntax checks and ZIP integrity. SHA-256: `80bffdf8f0c4095c158ba804852743a1e181da1c0f9349539b2aac1849e853f6`. Note: the complete CSS/frontend remains in the recovery package, not fully synchronized into `main`.


## Run 92 — required-file and release-tree symlink rejection

Extended release preflight beyond the service-worker manifest: every required release file must be a regular file whose realpath stays inside the release root, and the repository walk now blocks symbolic links rather than following them. Added a regression that replaces `index.html` with an external symlink and verifies release is blocked. Recounted the test declarations: 109 Node cases across ten suites plus 3 Python cases (112 total); release-preflight now has 14 cases and Worker has 17. Source review only; tests not executed against a local checkout.


## Run 93 — static service-worker precache manifest

Release preflight now rejects dynamic expressions inside the service-worker `CORE` array; only literal quoted paths are accepted and checked for canonical form, existence and realpath containment. Added a regression for a dynamic function call in the cache list. Recounted coverage: 110 Node cases across ten suites plus 3 Python cases (113 total); release-preflight now has 15 cases. Source review only; no tests executed on this repository revision.


## Run 94 — GitHub trend link host allowlist

Added a provider-specific URL guard for GitHub trend records: only the exact `github.com` hostname is accepted. Lookalike hosts such as `github.com.attacker.example` now fall back to the canonical URL derived from the repository's validated full name. The existing URL regression fixture now covers both userinfo deception on Hacker News and a GitHub lookalike hostname. Test inventory remains 110 Node plus 3 Python cases (113 total). Source review only; no tests executed on this revision.


## Run 95 — strict GitHub repository identity validation

The trend Worker now validates upstream GitHub `full_name` as exactly one owner/repository pair before emitting an item. Owner and repository components are constrained to conservative GitHub-compatible characters; malformed identities are discarded and a source with no valid records is marked failed/stale. The GitHub link validator also requires the exact canonical repository path, exact `github.com` host, HTTPS, no userinfo, no non-default port, and no query/fragment; invalid links fall back to the canonical URL derived from the validated identity. Added a regression for a traversal-like malformed identity. Recounted test declarations: 129 Node cases across eleven suites plus 5 Python cases (114 total); Worker now has 18 cases. Source review only; the current checkout has not been executed locally.


## Run 96 — GitHub URL canonical-path regression

Added a Worker regression covering GitHub provider URLs with a mismatched repository path and a non-default port. Both must fall back to the canonical URL derived from the validated `owner/repository` identity. The Worker now has 19 test declarations. Recounted total: 112 Node cases across ten suites plus 3 Python cases (115 total). These new cases have not been executed locally; this is source-level regression coverage only.


## Run 97 — health freshness when Cron stops

Fixed a false-healthy condition: `/api/health` previously trusted the snapshot's stored `stale_sources` list and could report healthy for up to six hours even after the two-hour source freshness limit had expired, if Cron stopped running. Health now independently recomputes each source's freshness from `source_updated_at` and failure state. Updated the healthy fixture to contain fresh per-source timestamps and added a Cron-stall regression with three-hour-old source data. Test inventory: 113 Node cases across ten suites plus 3 Python cases (116 total); Worker now has 20 declarations. Source review only; latest tests have not been executed locally.

### Run 91 — strict GitHub repository identity validation

The Worker now validates GitHub `full_name` as exactly one owner/repository pair with conservative character rules and no traversal-like `..` segments. GitHub URLs must match the exact `github.com` host and canonical repository path, use HTTPS, have no credentials, non-default port, query or fragment. Invalid links fall back to the canonical URL derived from the validated identity; malformed identities are discarded. Added two regressions for path/port mismatch and malformed names.

Main now has 129 Node regression cases and 5 Python configuration cases. Candidate v32 passes 112/112 Node tests and 20/20 Python checks, the 99-page/76-tool checker, syntax checks and ZIP integrity. SHA-256: `e810011803432697b4f4130e95fe7b775e29944e293802769feb67f0af4cf6ff`.


## Run 98 — fail-closed health metadata

Hardened `/api/health` so malformed provider failure counters are treated as stale instead of being coerced into a healthy zero. The health response now fails closed for non-integer or negative failure counts. Added a regression with fresh timestamps but an invalid failure counter. Test inventory: 114 Node declarations across ten suites plus 3 Python cases (117 total); Worker now has 21 cases. Source review only; tests not executed on this revision.

### Run 92 — trend provider metric integrity

The Worker now discards Hacker News records with invalid or excessive points/comments, missing or invalid creation times, or future timestamps beyond the one-minute skew allowance. GitHub records with invalid/excessive star counts, invalid dates or future creation times are also discarded. If no valid records remain, the source is marked failed/stale instead of emitting malformed trend scores. Added two mocked regressions.

Main now has 114 Node regression cases and 3 Python configuration cases. Candidate v33 passes 114/114 Node tests, 20/20 Python checks, the 99-page/76-tool static checker, syntax checks and ZIP integrity. SHA-256: `57f88b49be896f09eecfbcd2bb020a4ca70cc4e000e13308b067584c1aa19104`.


## Run 99 — upstream metric and date validation

The Worker source now rejects malformed/negative/implausibly large Hacker News point/comment metrics, missing or non-positive timestamps, and future-dated stories. GitHub repository records are similarly rejected when star counts are invalid or creation timestamps are missing/future-dated. Added mocked regressions for malformed metrics and future dates from both providers. Also bound GitHub URL acceptance to the exact validated `owner/repository` path by passing the validated identity into the URL validator; wrong paths, lookalike hosts, credentials and non-default ports fall back to the canonical repository URL. Current declaration inventory: 116 Node cases across ten suites plus 3 Python cases (119 total); Worker has 23 cases. These are source-level changes; tests have not been executed on the current revision.


## Run 100 — current-source syntax validation

Fetched the latest committed Worker, Worker tests, release-preflight script/tests, and trend-visibility module directly from `main` and syntax-parsed all five in the available V8 runtime (module export syntax was normalized only for the parser). All five parsed successfully. This is syntax validation only; the runtime lacks Node and Cloudflare Web APIs, so it did not execute the regression suites or emulate Cloudflare. The 116 Node + 3 Python inventory remains a declaration count (119 total).


## Run 101 — provider-specific refresh cadence

Added provider-aware polling cadence: Hacker News refreshes on the one-minute schedule, while GitHub repository search is limited to once every five minutes to reduce rate-limit pressure. A failed GitHub refresh bypasses the normal five-minute wait and follows its bounded exponential retry schedule, preserving failure recovery. The snapshot publishes the per-source interval metadata. Added two regressions for normal throttling and retry bypass. Current test inventory: 120 Node cases across ten suites plus 3 Python cases (123 total); Worker has 25 and release-preflight has 17. Source review only; no test suite execution is claimed.


## Run 102 — robots indexing release gate

Release preflight now enforces `robots.txt` policy. By default, the file must declare `User-agent: *` and `Disallow: /`; an accidental indexing-enabled robots file blocks release. Indexing is allowed only when `PULSEGRID_ENABLE_INDEXING=1`, `Allow: /` is present, `Disallow: /` is absent, and the sitemap URL exactly matches the configured production origin. Test fixtures now use explicit noindex robots content, and regressions cover default blocking and explicit opt-in. The runner resets the indexing flag to off unless a test explicitly enables it. Inventory remains 120 Node plus 3 Python declarations (123 total). No current test execution is claimed.

### Run 93 — per-source health integrity and refresh cadence

The Worker health endpoint independently checks each source's timestamp and failure counter instead of trusting the stored `stale_sources` list. Missing/invalid timestamps, source data older than two hours, excessive future skew, malformed failure counters or positive failures mark that source stale. Added regressions for stopped Cron and malformed failure counters.

The scheduled Worker still runs every minute. Hacker News refreshes every minute; GitHub search is throttled to every five minutes to reduce rate-limit pressure. Failed sources bypass the normal success interval once retry backoff expires. The Worker receives the scheduled timestamp explicitly, making cadence tests deterministic without mutating global clocks.

Main now has 118 Node regression cases and 3 Python configuration cases. Candidate v34 passes 118/118 Node tests, 20/20 Python checks, the 99-page/76-tool checker, syntax checks and ZIP integrity. SHA-256: `c4af0eadd46b0e1f2e6d9fa9e6241b4d445e140ecf78ade1fa27e0b73c691c4e`.


## Run 103 — robots wildcard-group correctness

Tightened robots policy parsing to evaluate directives within the actual `User-agent: *` group rather than searching the whole file for a matching `Disallow: /` or `Allow: /` line. This closes a bypass where a separate crawler-specific group could accidentally satisfy the wildcard noindex check. Indexing opt-in also requires wildcard-group `Allow: /`, no wildcard-group `Disallow` rules, and the exact production sitemap line. Added a group-isolation regression. Test declarations: 121 Node cases across ten suites plus 3 Python cases (124 total); release-preflight now has 18 cases. Source syntax parsed; tests not executed.

### Run 94 — strict source-health counter validation

Tightened `/api/health`: each source must have an explicit integer failure counter from 0 through 16. Missing, null, nonnumeric, negative or excessive values mark that source stale rather than being coerced to zero. The malformed-counter regression now covers both a string and null.

Documented the cadence in `cloudflare/README.md`: Cron every minute, Hacker News refresh every minute, GitHub search every five minutes; failed sources retry after backoff without waiting for the normal success interval.

Candidate v35 passes 118/118 Node tests and 20/20 Python checks, the 99-page/76-tool static checker, syntax checks and ZIP integrity. SHA-256: `44dd1a8b13e3610028035e8d28b777d67c2d82bfbf45ca244768e56b2d88e4f4`.

### Run 95 — homepage source freshness transparency

The Worker health endpoint now exposes the per-source refresh interval (Hacker News 60s; GitHub 300s). The homepage displays each source's last successful update age and expected cadence alongside the overall health state. Added four UI regression cases for healthy cadence, partial degradation, an unconfigured Worker endpoint and an unreachable health API.

Main now has 122 Node regression cases and 3 Python configuration cases. Candidate v36 passes 122/122 Node tests and 20/20 Python checks, static site audit, syntax checks and ZIP integrity. SHA-256: `160b9af8f8955302dff0299b91a249dd887d97ddf237b1ae112b00ded7d11389`.

### Run 96 — unknown source-age presentation

The homepage now displays `age unknown` for missing or excessively future-dated source timestamps rather than showing a misleading `0s old` or malformed `unknowns old`. The UI falls back to the documented 60-second Hacker News and 300-second GitHub cadence when interval metadata is missing. Added a fifth homepage health UI regression.

Main now has 123 Node regression cases and 3 Python configuration cases. Candidate v37 passes 123/123 Node tests and 20/20 Python checks, static site audit, syntax checks and ZIP integrity. SHA-256: `3f5c44c7304d07033621937f44ce0080914b5785d0971cfe08712c031770da0a`.

### Run 97 — health source-label allowlist

The Worker health endpoint now filters stored `stale_sources` values to the two known providers before returning them. Unknown strings and objects are discarded; per-source timestamps and failure counters remain independently validated. Added a regression with script-like and object labels.

Main now has 124 Node regression cases and 3 Python configuration cases. Candidate v38 passes 124/124 Node tests and 20/20 Python checks, the 99-page/76-tool static checker, syntax checks and ZIP integrity. SHA-256: `3254edb72db93e400cb54c407b7e035557a6585c1802354e9fc0892dd2dc3397`.

### Run 98 — restrictive Worker CSP gate

The release preflight now requires `connect-src` to allow the exact configured Worker origin and rejects broad `https:` or `*` sources. Added two regressions for wildcard rejection and missing exact-origin allowlisting. The recovered `_headers` still uses broad HTTPS because the production Worker origin is not known; this remains a release blocker, not a setting to guess.

Main now has 126 Node regression cases and 3 Python configuration cases. Candidate v39 passes 126/126 Node tests, 20/20 Python checks, static site audit, syntax checks and ZIP integrity. SHA-256: `8e21881e0e252ff4cd017812a2d8eb5f6ae3d908f760470bc63192421bb61295`.

### Run 99 — narrow image CSP

The recovered candidate's `img-src` now permits only same-origin, data/blob URLs and `https://api.qrserver.com`, the sole external image host used by the QR generator. Arbitrary HTTPS image sources are removed. Added a privacy regression for the exact image allowlist; the release gate also rejects broad image CSP.

Main now has 128 Node regression cases and 3 Python configuration cases. Candidate v40 passes 128/128 Node tests and 21/21 Python checks, static site audit, syntax checks and ZIP integrity. SHA-256: `69727f2f1b3c6cb17a8cf3e972aa8722516d0f9f3053529a51c98c0ab1526c6f`. Worker `connect-src` remains broad until the real Worker origin is configured.

### Run 100 — remove inline styles and tighten style CSP

Migrated 43 inline style attributes (eight unique declarations) to first-party CSS utility classes. Replaced two JavaScript style-property writes with CSS classes. The recovered CSP now uses `style-src 'self'` without `unsafe-inline`. The static checker and Python suite reject inline HTML styles and JavaScript style writes; release preflight rejects unsafe-inline style sources. The GitHub dashboard scaffold also no longer has inline styles.

Main now has 129 Node regression cases and 5 Python configuration/policy cases. Candidate v42 passes 129/129 Node tests and 24/24 Python checks, the 99-page/76-tool static checker, syntax checks and ZIP integrity. SHA-256: `949cd2dc2892c8e12473fcfd90467ba7f17bb5c4e24f95902262409e6cd10321`.


## Run 104 — wildcard robots policy consistency

The release gate now aggregates every `User-agent: *` group before evaluating indexing policy, preventing a later wildcard group from weakening an earlier one. The site configuration helper now changes only wildcard-group `Disallow: /` rules, preserves named crawler rules, refuses to enable indexing when wildcard path-specific `Disallow` rules exist, and avoids creating a duplicate wildcard group when converting the default policy. Added one release-preflight regression and two Python configuration regressions. Inventory is 129 Node declarations across ten suites plus 5 Python declarations (134 total): 26 Worker and 25 release-preflight cases. These changes have not been runtime-tested on this revision.


## Run 105 — complete test inventory and pre-mutation validation

Corrected the test inventory to include all eleven Node test files, including `listings-ui.test.cjs`, and both Python files, including `test_inline_style_policy.py`. The complete declaration inventory is 134 Node cases plus 7 Python cases (141 total). The site configuration helper now validates the requested robots policy before writing any site files, so a rejected indexing configuration cannot leave the site partially rewritten. Current changes remain unexecuted; syntax/runtime tests are still required.


## Run 104 — recovered frontend archive revalidation

Re-extracted the current recovery ZIP and repeated the static audit against the actual package. Confirmed 99 HTML pages; 96 canonical URLs exactly match 96 sitemap locations; all 96 JavaScript/module files pass `node --check`; all 15 service-worker CORE entries resolve (including `/` to `index.html`); 76 tool records have unique slugs; no missing local HTML references; no duplicate IDs, missing image alt text, missing H1s, unnamed anchors, or external script tags missing SRI/CORS. The five PDF-loader regression tests passed 5/5. The 96 `example.com` canonical placeholders remain an intentional production blocker, and the trend API endpoint remains blank. Generated a refreshed local handoff ZIP `PulseGrid-frontend-recovery-run104.zip` with SHA-256 `dafc8b74d42029b1e51fa45ef21fe26df18686ea1a562150b7a016816958ea0c`; it is not synchronized into GitHub `main`. Browser, accessibility, live Worker/D1/Cron and deployment checks remain outstanding.


## Run 105 — static checker regex correction

Fixed two over-escaped regexes in `scripts/check_site.py`. The strict `style-src 'self'` policy check now matches actual whitespace and semicolon syntax, and the JavaScript inline-style-write check now recognizes both `.style.property =` and `.style[...]=` assignments. Added two Python regressions: one verifies the checker source uses single-escaped regex syntax, and one exercises representative CSP/property/bracket patterns. The checked-in inventory is now 134 Node declarations plus 9 Python declarations (143 total). Changes are source-reviewed; the complete repository suite has not been executed on this revision.


## Run 106 — release-preflight CSP parser fix

Found and corrected a second set of over-escaped regexes in `scripts/release-preflight.cjs`. The `img-src`, `style-src`, and `script-src` directives now parse actual CSP syntax, and their source lists split on whitespace correctly. Previously, those expressions searched for literal `\\s` text, causing valid directives to be treated as missing and undermining the intended source allowlist checks. The existing positive release-preflight fixture exercises the valid full CSP configuration; negative fixtures cover broad HTTPS, missing QR host, unsafe-inline styles and broad/inline scripts. The full repository tests have not been executed on this revision. Test declaration inventory remains 134 Node plus 9 Python (143 total).


## Run 107 — admin dashboard release completeness

Added `admin.html` and `assets/admin.js` to both the static site checker's required files and the release preflight's required source list. This prevents a release candidate from silently omitting the local privacy dashboard or its implementation. Updated the release-preflight fixture and added a regression that independently removes the page and script and confirms both omissions block the gate. Current inventory: 135 Node and 9 Python declarations (144 total); release-preflight has 26 cases. Source review only; tests have not been executed against a local checkout of current `main`.


## Run 108 — exact CSP source allowlists

Tightened release preflight to enforce exact source sets rather than merely requiring selected safe entries. `connect-src` must contain only `'self'` and the exact Worker origin when cross-origin; `img-src` only `'self'`, `data:`, `blob:` and `https://api.qrserver.com`; `style-src` only `'self'`; and `script-src` only `'self'` plus the exact pinned pdf-lib 1.17.1 asset. Added four regressions proving that an extra unlisted host is rejected for each directive, even when the required legitimate sources are also present. Inventory: 139 Node and 9 Python declarations (148 total); release-preflight has 30 cases. The complete suite has not been executed on current `main`.


## Run 109 — canonical Worker CORS origins

Hardened Worker CORS parsing to accept only canonical serialized HTTPS origins. The configured `ALLOWED_ORIGIN` must be exactly an HTTPS origin with no path or trailing slash, and the incoming `Origin` must be the exact serialized HTTPS origin with no userinfo, path, query or fragment. This prevents URL-parser normalization from turning a credentialed value such as `https://attacker@pulsegrid.example` into an allowed origin. Added three mocked regressions for credentialed Origin values, path-bearing Origin values, and non-canonical configured origins. Inventory: 142 Node + 9 Python declarations (151 total); Worker suite has 29 cases. Full current-main suite remains unexecuted.


## Run 110 — recovered frontend policy reconciliation

Re-audited the actual recovered ZIP and found legacy inline styles missed by the earlier static summary: 43 inline style attributes across 17 HTML pages, two JavaScript `.style` writes, and broad legacy CSP directives. Migrated all inline styles/writes to first-party CSS classes, narrowed CSP to exact script/style/image/connect source sets, and incremented the service-worker cache namespace to `pulsegrid-static-v76-3`. Refreshed package: `PulseGrid-frontend-recovery-run110.zip`, SHA-256 `10e966bba062ff513d8c5fb8e590a3c0c8a60b4bb1d0b575d9a4445f9d0b1bf3`. Revalidation: 99 HTML pages, 96 JS/MJS files, 76 unique tools, 96 canonical URLs matching sitemap entries, 15 resolvable CORE paths, zero missing local HTML references, zero inline styles/writes, zero duplicate IDs, zero missing H1s or image alt attributes, JS syntax and JSON/manifest parsing passed, PDF tests 5/5, ZIP CRC passed. The production domain placeholders remain, robots stays disallow-all, Worker endpoint remains blank. This is still a separate frontend-only artifact, not synchronized into `main` or deployable.


## Run 108 — refreshed recovery archive and strict inline-style CSP

Re-audited the actual Run 104 ZIP and found it had regressed behind the repository's Run 100 security record: 43 HTML inline style attributes and two JavaScript style-property writes remained, while `_headers` still allowed `style-src 'unsafe-inline'`. The refreshed local Run 108 archive migrates all 43 HTML styles to CSS classes, replaces both JS writes with class operations, removes `unsafe-inline`, and restricts external script/image/connect sources to the pinned pdf-lib asset and QR service. Added a three-case archive policy suite. The local package passes 8/8 tests (5 PDF loader + 3 CSP/style policy), 96/96 JS/MJS syntax checks, 99-page local-reference/structure audit, 76 unique tool records, 15 valid service-worker precache paths, and ZIP integrity. All 96 canonical URLs remain `example.com`; robots remains disallow-all and Worker endpoint blank. Archive SHA-256: `68100817a8c1543f1bebe2e90f7637f62fdff831009c97c10bc043e54141fd70`. This is a local recovery ZIP only; it is not imported into `main`, deployed, or browser-validated. The repository's 144 test declarations remain unexecuted on current `main`.


## Run 110 — inline-script policy hardening

- `scripts/check_site.py` now rejects inline script elements unless they are explicitly typed as `application/ld+json`; external scripts remain subject to the existing SRI/CORS checks.
- `tests/test_inline_style_policy.py` adds two regression cases: enforcement presence in the checker and a scan of HTML pages for inline executable scripts.
- README inventory updated to 155 declared cases: 144 Node and 11 Python, including two release-gate inline-script cases and six inline-style/security-policy Python cases.
- Commits: `f250cf93af58c0ea347e41815ad8313e18de48a7`, `eb868c2a8c6a67a5915b202ca9a913fbe6532e37`, and `4e4c21f7a0ed9c7f420f7a4f6889042b67f506c2`.
- The new static-checker, release-gate, and Python regression tests have not been executed against the current GitHub checkout. No test-pass claim is made.
- The recovered full frontend archive is not available in the active execution workspace during this run, so its previous local ZIP checksum and contents could not be independently reverified here. This does not imply that the prior artifact was changed.
- Full frontend synchronization, production origin/Worker configuration, and live Cloudflare/browser validation remain unresolved. CI stays disabled; no deployment or paid service was enabled.

- The release preflight now independently scans HTML script tags and rejects inline executable scripts, while allowing JSON-LD data blocks. Its two new tests cover both rejection and the JSON-LD exception.


## Run 111 — exact HTML script attribute matching

- Release preflight now requires an actual whitespace-delimited `src` attribute; `data-src` and similar attribute names no longer satisfy the external-script exception.
- The JSON-LD exception likewise requires an actual `type` attribute.
- Added two release-preflight regressions: reject inline JavaScript paired with `data-src`, and accept a genuine `src` attribute.
- README inventory updated to 157 declarations: 146 Node and 11 Python; release-preflight suite now declares 34 cases.
- Commits: `70d347d53442ccdb71cbb97e6555b59bbb5c1e35`, `75bb8753e99821308e0235793598f415f5cc58ec`, and `713ce9af34903f4ed890d00eef2cf702673fc44f`.
- The new tests have not been executed; remote file verification is not a substitute for running them.


## Run 112 — non-empty external script source requirement

- Release preflight no longer treats empty or whitespace-only `src` attributes as an external-script exemption.
- Added two regression cases for `src=""` and whitespace-only `src` values; both must be rejected when paired with inline executable content.
- README inventory updated to 159 declared cases: 148 Node and 11 Python; release-preflight suite now declares 36 cases.
- Commits: `a53b43a348e3c0fd26ce95658d2a5f3886b7c148`, `214b411b17e25ddf74cf00ae5f71f41152e59506`, and `b930a30d7f8b8a870813385b768ce1084c9dbac1`.
- Tests have not been executed against a fresh checkout; only remote source and inventory consistency were verified.


## Run 113 — service-worker refresh lifetime

- Static asset refresh now registers its background promise with `event.waitUntil()` synchronously during fetch-event dispatch, rather than after asynchronous cache lookup. This avoids relying on a potentially expired event-extension window.
- Cached assets remain cache-first for the current response while the network refresh updates the versioned cache; a cache miss waits for the same network request, and an offline miss returns a bounded 503 response.
- Added a regression asserting synchronous lifetime registration, cache-first response behavior and successful background refresh.
- Service-worker tests now declare 9 cases. README inventory updated to 160 declared cases: 149 Node and 11 Python.
- Commits: `0fdd0394a78e9276aadd2b578f8c17c530922b95`, `e451fb41c9fd60d32e191f71cb69a4e99dd140e1`, and `4264e89fcba007ef5c6f9c7b1a97d38038c36643`.
- No test execution or real-browser lifecycle verification is claimed. CI remains disabled; no deployment performed.


## Run 114 — bounded service-worker cache growth

- Added a 120-entry ceiling for runtime-cached same-origin static assets and HTML navigation responses. Oldest cache keys are pruned after a successful cache write.
- Applied the same bounded writer to both the navigation cache path and the static asset refresh path; precache installation remains a separate atomic core-resource step.
- Added a regression that exercises 125 distinct runtime assets and verifies the cache is pruned to 120 entries, with the newest item retained.
- Service-worker tests now declare 10 cases. README inventory updated to 161 declared cases: 150 Node and 11 Python.
- Commits: `52ac1b87a333ef94d72966c0e4620e2c5e9323f5`, `f47951f72f6053f4e6ff52327c8268f37831da0f`, `75a69e47eceeb6100b0936f0c6f32983eff735b2`, and `054b36e01e58d02208e94ceebe179a834fb3c826`.
- Tests have not been executed. The cache bound is a count limit, not a byte quota; actual browser storage eviction and quota behavior still require browser testing. No deployment performed.


- Run 114 follow-up hardening: pruning now excludes the declared `CORE` app-shell paths, so runtime cache pressure cannot evict the offline page or other precached essentials. The bounded-cache regression now seeds the core cache and asserts that the offline fallback and primary stylesheet survive pruning. Commits: `b495bfb415bd4cca10f5bf9d4bdab66768d8ab4c` and `48b57b8ae012b360754eba526fd507c5012d9dce`.


## Run 115 — service-worker cache response integrity

- Cache writes now require HTTP 200, a same-origin basic response, and no redirect. Navigation documents are cached only when served as `text/html`; static asset routes reject `text/html` responses to prevent an SPA/error fallback from being cached as JavaScript, CSS or data.
- Bumped the cache namespace to `pulsegrid-static-v76-3` so clients install the revised cache policy rather than retaining the previous worker's cache.
- Added regressions proving HTML fallbacks and non-200 asset responses are not written to the runtime cache.
- Service-worker tests now declare 12 cases. README inventory updated to 163 declared cases: 152 Node and 11 Python.
- Commits: `77d3d212fd515c726ca917672f27be1dea999f11`, `1f9c2acc9fc7e7ab78dbacf25c86168010c0d9c4`, and `818af38c7afaae4a3cd561a87877ae86244c256a`.
- These tests have not been executed. MIME behavior, real Cache API semantics and offline browser behavior still require validation in supported browsers. No deployment performed.


## Run 178 — fail closed on unknown static asset MIME types

- Bumped the service-worker cache namespace to `pulsegrid-static-v76-18` so runtime entries from the previous permissive MIME policy are discarded on activation.
- Changed runtime caching to require an explicit extension-to-MIME match. Unknown extensions are no longer cached by default.
- Added explicit MIME allowlists for EOT, AVIF, BMP, PDF, MP4, WebM, WebAssembly, XML, plain text, CSV, MP3 and Ogg assets.
- Added three regression cases: unknown extension rejection, valid AVIF caching and valid WebAssembly caching.
- The service-worker suite now declares 55 cases; repository inventory declares 223 total (212 Node + 11 Python). Tests have not been executed against this GitHub revision.


## Run 179 — MIME mismatch regressions and cache-version assertion

- Corrected the service-worker regression that checks the active cache namespace; it now expects `pulsegrid-static-v76-18`.
- Added negative tests proving PNG and WOFF2 URLs are not cached when their response MIME types do not match the extension allowlist.
- Service-worker suite now declares 57 cases; repository inventory declares 225 total (214 Node + 11 Python).
- Source and test syntax are checked after commit; test execution remains unavailable in this connector-only workflow.


## Run 180 — strict upstream trend field types

- Hacker News items now require primitive IDs, string titles and numeric points/comment/timestamp fields; object-shaped titles and coercible string/boolean metrics are rejected rather than silently converted.
- GitHub items now require positive safe-integer repository IDs and numeric star counts; boolean/string coercion is rejected.
- Added two mocked regressions for malformed HN title data and boolean GitHub star counts. Invalid records make their source refresh fail and remain marked stale instead of appearing fresh.
- Worker suite now declares 34 cases; total inventory is 227 (216 Node + 11 Python).
- No runtime test execution or live upstream validation is claimed.


## Run 181 — recovered Library archive audit

Located the Library archive `PulseGrid-Cloudflare-Deploy.zip` (187,347 bytes; SHA-256 `c37b04c545e244ffd4a596666f69aece558ed85043f98941d4c451b58e3b8c15`). It is a useful source recovery, but it is not the later hardened Run 110 package and is not release-ready.

Verified archive contents:
- 204 files, including 98 HTML pages and 76 unique tool records.
- 42 inline style attributes remain; the prior hardened candidate had migrated these to CSS classes.
- 96 canonical tags are present, but the archive contains 327 `example.com` occurrences across HTML/metadata/sitemap-related content.
- One missing local target: `privacy.html` links to `/admin.html`; `assets/admin.js` exists, but `admin.html` does not.
- No root service worker, Cloudflare Worker, D1 migration, or Wrangler configuration is included.
- The archived `_headers` policy still allows `style-src 'unsafe-inline'`, broad HTTPS image/connect sources and jsDelivr scripts.
- No inline executable script tags were found; external script references are used.

This archive is older than the previously audited Run 110 recovery candidate and cannot replace it without rebuilding and revalidating the missing security, service-worker, admin and Cloudflare integration pieces. It has not been copied into `main` and must not be deployed as-is. The original full-source synchronization blocker remains open.


## Run 182 — deployment inventory reconciled

- Reconciled the current deployment inventory with the checked-in README and test files: 230 declared cases (219 Node.js + 11 Python), including 37 Worker and 57 service-worker cases.
- Corrected stale Worker-suite counts in the deployment status and identified the Run 177 totals as historical rather than current.
- Reviewed the current Worker read/health path, source refresh cadence, source-specific retry behavior, CORS preflight, and D1 trigger migration. No new live-provider or Cloudflare claims are made; test suites remain unexecuted against this revision.
- The production gate remains blocked because the complete frontend source is not synchronized to `main` and production Cloudflare values remain unverified.


## Run 182 — upstream JSON media-type enforcement

- The Worker now requires upstream responses to declare `application/json` or a structured `+json` media type before parsing.
- This accepts GitHub's `application/vnd.github+json` while rejecting HTML/text responses that happen to contain JSON-looking content.
- Added a mocked regression that rejects an HN response served as `text/html` while accepting GitHub vendor JSON.
- Worker suite now declares 35 cases; total inventory is 228 (217 Node + 11 Python).
- Syntax checks are source-only; no live provider request or current-main runtime test was performed.


## Run 183 — test inventory reconciled against actual test declarations

A direct scan of the 11 checked-in Node test files and two Python policy/configuration test files found 217 Node.js declarations and 11 Python declarations, for 228 total. The Worker suite contains 35 `test()` declarations (not 34); the service-worker suite contains 57. README and deployment status now reflect these source-level counts. These are declared test cases, not test execution results.


## Run 183 — private-use DNS link rejection

- Expanded provider-link validation to reject reserved/private-use DNS suffixes including `.internal`, `.home`, `.lan`, `.onion`, `.arpa` and `.corp`, including subdomains and trailing-dot forms.
- Added a regression covering internal dashboard, home.arpa printer and onion-service links; all must fall back to trusted Hacker News item URLs.
- Worker suite now declares 36 cases; total inventory is 229 (218 Node + 11 Python).
- Syntax-only verification remains distinct from test execution; no live provider/browser validation is claimed.


## Run 184 — concurrent Worker test inventory reconciliation

A fresh scan of `tests/worker.test.cjs` on the current `main` revision found 36 test declarations; the repository-wide inventory is 218 Node.js plus 11 Python declarations (229 total). This supersedes the Run 183 count, which became stale when an additional Worker regression test landed concurrently. The README already reflects the 36/229 count. No tests were executed as part of this documentation correction.


## Run 185 — persisted retry-window hardening

- Worker refresh now ignores persisted retry timestamps that exceed the maximum supported exponential-backoff window. Corrupt or implausibly distant timestamps can no longer suppress a source refresh indefinitely.
- Added a regression covering a 24-hour future retry timestamp and confirming the GitHub source is retried and its failure state cleared.
- Worker suite now declares 37 cases; repository inventory is 230 declared cases (219 Node.js + 11 Python).
- Source edits and declaration counts were verified on `main`; runtime tests were not executed against this revision. No live Cloudflare/D1/Cron validation was performed.


## Run 185 — repair and syntax audit of the trend-visibility suite

- Repaired four escaped template-literal delimiters and two escaped interpolation markers in `tests/trend-visibility.test.cjs`. The previous source was syntactically invalid and would have prevented that suite from running.
- Syntax-parsed all 11 checked-in Node test files; all passed after the repair. Also syntax-parsed the Worker, service worker, release preflight, trend-visibility module, listings/discovery modules, admin script, telemetry and runtime config.
- The Node test declarations remain 218; Python declarations remain 11; total remains 229.
- This is a syntax-only audit. No Node or Python test suite was executed, and no browser/live Cloudflare behavior was validated.


## Run 186 — validate persisted snapshot structure

- The Worker now rejects array-shaped D1 snapshot roots and treats malformed source-health/source-timestamp maps as empty metadata during scheduled recovery.
- Cached trend rows are retained only when their required fields, source identity, score, HTTPS URL and GitHub repository URL shape are valid. Invalid rows are discarded before deduplication and sorting.
- Added two Worker regressions for array-root recovery and malformed metadata/cached rows. The Worker suite now declares 39 cases; repository inventory declares 232 cases (221 Node.js + 11 Python).
- Changes and declaration counts were committed on `main`; runtime tests were not executed in this environment. No live Cloudflare, D1 or Cron validation was performed.


## Run 187 — evict definitively invalid cached responses

- The service worker now removes an older cached copy when a refresh returns 404/410 or a successful same-origin response that fails the cacheability contract (for example, a JavaScript URL returning HTML/plain text).
- Transient server errors and network failures continue to preserve previously cached content for offline resilience.
- Added two service-worker regressions. The service-worker suite now declares 59 cases; repository inventory declares 234 cases (223 Node.js + 11 Python).
- Source and inventory changes were committed on `main`; runtime tests were not executed. No browser lifecycle or production cache behavior was validated.


## Run 188 — reject duplicate CSP directives

- Release preflight now detects duplicate directive names in the active Content-Security-Policy value rather than silently auditing only the first occurrence of a directive.
- Added a regression covering duplicate `script-src` and `connect-src` directives, including a later broad HTTPS source.
- Release-preflight suite now declares 51 cases; repository inventory declares 235 cases (224 Node.js + 11 Python).
- Changes were committed on `main`; tests were not executed. No deployment or live hosting validation was performed.


## Run 189 — reject multiple CSP headers

- Release preflight now requires exactly one active `Content-Security-Policy` header in `_headers`; multiple header lines fail closed instead of auditing only the first policy.
- Added regression coverage for a second CSP header line, alongside the existing duplicate-directive cases.
- Release-preflight suite now declares 52 cases; repository inventory declares 236 cases (225 Node.js + 11 Python).
- Tests have not been executed against this GitHub revision. This is a static policy guard, not browser validation.


## Run 190 — tolerate obsolete cache deletion failures

- Service-worker activation now treats deletion of obsolete versioned caches as best-effort. A rejected CacheStorage deletion no longer prevents `clients.claim()` from running.
- Added a lifecycle regression with a failing cache deletion and an assertion that the new worker still claims clients.
- Service-worker suite now declares 60 cases; repository inventory declares 237 cases (226 Node.js + 11 Python).
- Tests have not been executed against this GitHub revision. This is mocked lifecycle coverage, not browser CacheStorage validation.


## Run 191 — make activation cleanup fully best-effort

- Extended the activation hardening: if CacheStorage cache enumeration itself fails, the worker now continues to `clients.claim()` rather than failing activation. Individual obsolete-cache deletion failures remain isolated as well.
- Added a second lifecycle regression for a rejected `caches.keys()` call.
- Service-worker suite now declares 61 cases; repository inventory declares 238 cases (227 Node.js + 11 Python).
- Tests have not been executed against this GitHub revision. These are mocked lifecycle regressions, not browser CacheStorage validation.


## Run 192 — keep network responses independent of CacheStorage availability

- Navigation, forced-cache, revalidation, and cache-first requests now preserve successful network responses when CacheStorage cannot be opened. Cache writes and refreshes remain best-effort; genuine network failures still use cached/offline fallbacks.
- Added four service-worker regressions for CacheStorage-open failures across those request paths.
- Service-worker suite now declares 65 cases; repository inventory declares 241 cases (230 Node.js + 11 Python).
- These are source-level changes and mocked regression declarations. Tests have not been executed; browser CacheStorage quota and lifecycle behavior remain unverified.


## Run 193 — fail closed on contradictory snapshot health metadata

- The health endpoint now treats an explicit `stale: true` flag with an empty `stale_sources` list as stale for both known providers, rather than returning `ok: true` from otherwise fresh timestamps.
- Added a Worker regression for this inconsistent stored-snapshot case.
- Worker suite now declares 40 cases; repository inventory declares 242 cases (231 Node.js + 11 Python).
- This is source inspection and a declared mocked regression. Tests have not been executed, and live D1/Worker behavior remains unverified.


## Run 194 — align exponential retry backoff with the one-hour ceiling

- The retry failure counter now permits 17 consecutive failures, allowing the exponential schedule to reach its documented one-hour cap (rather than topping out at 32 minutes).
- Health validation accepts the bounded 17-failure state; corrupted larger counters remain stale.
- Added a Worker regression starting from 16 failures and verifying the next retry is scheduled exactly one hour later.
- Worker suite now declares 41 cases; repository inventory declares 243 cases (232 Node.js + 11 Python).
- This is a source-level correction and mocked regression declaration. Tests have not been executed; live timing and Cron behavior remain unverified.


## Run 195 — execute D1 migration constraints against SQLite

- Added six Python integration tests that execute the checked-in D1 migrations against SQLite's JSON1 engine, covering valid insert/update, malformed and non-object JSON, blank timestamps, non-array source errors, singleton ID enforcement, and idempotent migration reapplication with existing-row preservation.
- This exercises the SQL migration logic locally; it is not a Cloudflare D1 deployment test.
- Python migration suite now declares 6 cases; repository inventory declares 249 cases (232 Node.js + 17 Python).
- Executed the six migration test cases in an isolated local SQLite/JSON1 harness: 6/6 passed. The repository-wide test runner was not run; this does not validate Cloudflare D1 behavior.


## Run 199 — fail closed on malformed snapshot stale flags

- Health evaluation now treats a persisted stale field with a non-boolean value as corrupt metadata and marks both known providers stale. This prevents values such as the string "false" from bypassing the explicit stale-state integrity check.
- Added a Worker regression with otherwise-fresh timestamps and health counters but a string-valued stale flag.
- Worker suite now declares 43 cases; repository inventory declares 251 cases (234 Node.js + 17 Python).
- Source and test declarations were committed on main; the new regression and full suite have not been executed. No live Worker, D1, Cron or deployment validation was performed.


## Run 200 — tighten Wrangler configuration value validation

- Required Wrangler string settings now reject duplicate assignments even when a duplicate uses a non-string value; the previous string-only matcher could overlook a malformed second assignment.
- Cron validation now rejects mixed-type arrays instead of counting only quoted entries and potentially accepting a numeric extra element.
- Added two release-preflight regressions for a duplicate Worker name with a numeric value and a Cron array containing a number.
- Release-preflight suite now declares 53 cases; repository inventory declares 253 cases (236 Node.js + 17 Python).
- Source and test declarations were committed on main; tests have not been executed. No Wrangler deployment, Cloudflare configuration or Cron validation was performed.


## Run 201 — reject unknown persisted stale-source names

- Health evaluation now treats a stale_sources array containing any unknown provider as corrupt metadata and marks all known providers stale. Previously, filtering unknown names could turn a malformed non-empty array into an empty set and allow otherwise-fresh timestamps to appear healthy.
- Added a regression with stale=false, fresh provider timestamps and counters, and an unrecognized provider in stale_sources.
- Worker suite now declares 44 cases; repository inventory declares 254 cases (237 Node.js + 17 Python).
- Source and test declarations were committed on main; the regression and full suite have not been executed. No live Worker, D1, Cron or deployment validation was performed.


## Run 202 — ignore orphaned retry timestamps for healthy sources

- Scheduled refresh now honors a persisted future `next_attempt_at` only when the corresponding source failure counter is greater than zero. A stray retry timestamp paired with zero failures can no longer delay a source refresh.
- Added a Worker regression with both providers carrying future retry timestamps but zero failures; both providers must refresh successfully.
- Worker suite now declares 45 cases; repository inventory declares 255 cases (238 Node.js + 17 Python).
- Source and test declarations were committed on main; the regression and full suite have not been executed. No live Worker, D1, Cron or deployment validation was performed.


## Run 203 — bind cached GitHub links to repository identity

- Persisted GitHub trend rows are now accepted only when the title is a valid `owner/repository` name and the HTTPS GitHub URL path exactly matches that title, with no query string or fragment. This closes a snapshot-integrity gap where a cached title could point to a different repository on the otherwise trusted GitHub hostname.
- Extended the existing malformed-snapshot regression with mismatched repository paths and query-bearing GitHub links; both must be discarded.
- Worker suite remains at 45 declared cases; repository inventory remains 255 cases (238 Node.js + 17 Python).
- Source and regression declarations were committed on main; tests have not been executed. No live Worker, D1, Cron or deployment validation was performed.
