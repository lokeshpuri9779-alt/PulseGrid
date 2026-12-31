# PulseGrid deployment status

Last reconciled: 2026-12-31

## Public release

**Static site deployment: live on GitHub Pages.**

- Public origin: https://lokeshpuri9779-alt.github.io/PulseGrid/
- Repository: https://github.com/lokeshpuri9779-alt/PulseGrid
- Branch: `main`
- Homepage inventory: 28 tool cards — 21 calculator cards and seven additional tool destinations.
- XML sitemap: 42 URLs.
- Crawler file: `robots.txt` allows crawling and points to the GitHub Pages sitemap.
- Custom domain: `pulsegrid.runs-at.dev` is not verified as live. The saved CNAME targets `lokeshpuri9779-alt.github.io`, but the third-party runs-at.dev DNS synchronization workflow previously failed before DNS publication because its PowerDNS WireGuard tunnel did not come up. Do not remove or replace the saved CNAME as a speculative fix.

## Latest verified deployment

The latest verified GitHub Pages deployment is commit `345c73b8893a4abcfe79966042cb38ae0845f9df`, deployed successfully on 2026-12-31:

https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52990074667

The complete utility regression suite passed on the source revision used to build the isolated PDF editor artifact:

https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52989942867

The isolated PDF editor dependency audit, upstream unit tests, build and Playwright smoke test also passed:

https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52989942900

Check the Pages workflow for every later revision before describing it as deployed.

## SEO and discovery

- `sitemap.xml` contains 42 page URLs.
- `robots.txt` declares the sitemap.
- The source includes canonical metadata, page titles, descriptions, structured data and internal links.
- Run `python3 scripts/check_seo.py` after changes to page structure or sitemap entries. This is a local source-level check, not a live HTTP crawl, Lighthouse audit or indexing test.
- Google Search Console and Bing Webmaster Tools verification and sitemap submission remain owner-side steps.
- Search-engine indexing, ranking and visitor traffic are not guaranteed.

## Monetization

- The Google AdSense loader is present in the homepage source and the site has been submitted for publisher review.
- Publisher approval is pending; do not claim ads are approved, configured, or being served, and do not claim ad revenue.
- The presence of the AdSense loader is not visitor analytics. No separate analytics tracker is installed.
- Recheck the privacy/cookie disclosures and consent requirements before enabling ad units or serving ads.
- Keep the project zero-cost-first; do not enable paid infrastructure or APIs without explicit approval.

## Quality and limitations

- The repository includes Node.js and Python regression suites, plus static SEO checks. Do not claim the full suite passed unless it has been executed against the exact current commit.
- Desktop/mobile browser, screen-reader and real-device QA remain separate from automated source checks.
- File utilities run in the browser, but some document operations rely on public CDNs and simplified export formats. See README for limitations.
- Sports scores depend on external data providers and are not guaranteed to be continuously available.

## Separate experimental infrastructure

The repository also contains Cloudflare/Worker-related code and documentation. Its presence does not establish that a Worker, D1 database, Cron trigger, live trend refresh or other backend service is deployed or healthy. Treat each such component as unverified unless a current deployment and runtime check proves otherwise.
