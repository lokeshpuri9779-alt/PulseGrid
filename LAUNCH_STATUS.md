# PulseGrid release status

Last updated: 2026-12-28

## Current release

PulseGrid contains **16 browser-based calculators** with 16 dedicated pages, hosted on GitHub Pages.

- Live site: https://lokeshpuri9779-alt.github.io/PulseGrid/
- Repository: https://github.com/lokeshpuri9779-alt/PulseGrid
- Latest source commit at this checkpoint: `1e81ed2a7cfb09fe47cb1547d4fba0d85982165f`

## Calculator inventory

1. Date difference
2. Average
3. Percentage
4. BMI
5. GST
6. EMI
7. Word counter
8. Age
9. Discount
10. Tip splitter
11. Unit converter
12. Volume converter
13. Area converter
14. Fuel economy converter
15. Speed converter
16. Compound interest estimator

Every calculator has a homepage modal and standalone HTML page. All 16 standalone pages are included in the 18-URL sitemap with the homepage and privacy page.

## Completed implementation

- Homepage cards, search and calculator modals for all 16 tools.
- 16 standalone pages with canonical URLs, descriptions, social metadata, FAQ structured data and breadcrumbs.
- Related-tool navigation, copy-result controls and keyboard Enter-to-calculate support on standalone forms.
- Input validation and numeric overflow handling on applicable calculators.
- Distinct US and imperial gallon conversion factors.
- Small and large finite conversion outputs use scientific notation where locale formatting would otherwise obscure precision.
- Privacy page, robots.txt, sitemap.xml, favicon and custom 404 page.
- README and launch notes updated to reflect the 16-tool release.
- No paid API, database, backend, build step or extra CI workflow introduced.

## Source verification

- Re-fetched all 16 calculator pages, homepage, app script, sitemap, tests and documentation from GitHub.
- JavaScript syntax checks passed for all standalone page scripts, homepage app and regression test file.
- JSON-LD parsed successfully on all 16 standalone calculator pages.
- All 16 homepage tool IDs are unique and match modal definitions.
- All 16 calculator pages are listed in the 18-URL sitemap.
- Local HTML file references were checked across all standalone pages; no missing local target was found.
- The test suite currently defines **40 regression cases**. It has not been executed with the Node test runner in this environment because outbound DNS/network access to GitHub is unavailable. Run `node --test tests/standalone-calculators.test.cjs` from the repository root to execute it.
- Focused in-memory mock-DOM checks passed for representative area, volume, fuel-economy and speed conversions, including invalid values and numeric overflow. These are not a substitute for the complete Node suite or real browser QA.

## Deployment

- The GitHub Pages build and deploy workflow completed successfully for commit `c0cc2c7023f5142a65fa5dd8cc49927748dce901`.
- Later source refinements (test harness, homepage metadata and conversion display precision) are committed after that deployment and are being published by GitHub Pages. Confirm the latest run below before considering those final refinements live.
- Latest deployment run for the current source: https://github.com/lokeshpuri9779-alt/PulseGrid/actions

## Remaining release checks

1. Confirm the newest Pages workflow run completes successfully.
2. Run the 40-case Node test suite in a Node.js environment.
3. Test all calculators in real desktop and mobile browsers, including keyboard flow, modal focus handling, copy-to-clipboard and responsive layout.
4. Confirm the public site loads from the target browser/network.

No claim of full browser QA or search-engine indexing is made until those checks are completed.
