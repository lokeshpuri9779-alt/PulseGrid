# PulseGrid release status

Last updated: 2026-12-28

## Current release scope

PulseGrid is a static, browser-only toolkit hosted on GitHub Pages. The current source contains **16 calculators**, each available as a homepage modal and a dedicated standalone page.

### Calculators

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
11. Unit converter (length, weight and temperature)
12. Volume converter
13. Area converter
14. Fuel economy converter
15. Speed converter
16. Compound interest estimator

### Standalone pages

- `date-difference-calculator.html`
- `average-calculator.html`
- `percentage-calculator.html`
- `bmi-calculator.html`
- `gst-calculator.html`
- `emi-calculator.html`
- `word-counter.html`
- `age-calculator.html`
- `discount-calculator.html`
- `tip-splitter.html`
- `unit-converter.html`
- `volume-converter.html`
- `area-converter.html`
- `fuel-economy-converter.html`
- `speed-converter.html`
- `compound-interest-calculator.html`

## Completed source work

- 16 unique homepage calculator cards and matching modal definitions.
- 16 standalone calculator pages with canonical URLs, descriptive metadata, FAQ structured data and breadcrumb structured data.
- Related-tool links, copy-result controls and accessible navigation landmarks on standalone pages.
- XML sitemap contains 18 URLs: homepage, privacy page and all 16 calculators.
- `robots.txt`, custom `404.html`, privacy page and favicon are present.
- README and this release note reflect the current 16-tool scope.
- Static HTML/CSS/JavaScript only. No paid API, database, backend, build step or new CI workflow was introduced.

## Verification completed in this work session

- Re-fetched the 16 standalone pages, homepage, app script, sitemap, regression tests and project documentation from GitHub.
- JavaScript syntax checks passed for all 16 standalone calculator scripts, the homepage app and the test file.
- Both JSON-LD blocks parsed successfully on every standalone calculator page.
- All 16 homepage cards have unique tool IDs and matching modal definitions.
- All 16 calculator pages are represented in the 18-URL sitemap.
- The regression file contains 37 test cases, including new coverage for Average, Date Difference, Volume, Area, Fuel Economy and Speed.
- In-memory mock-DOM checks passed for representative Area, Fuel Economy and Speed conversions, signed velocity, invalid values and overflow handling.
- The full Node test runner has **not** been executed in this environment. Run `node --test tests/standalone-calculators.test.cjs` from the repository root to execute all 37 tests.

## Deployment status

- Latest source commit at this checkpoint: `8ca804b16a7cf5622327859bdda0828a46b084e8`.
- GitHub Pages build/deployment run for this source update was observed in progress; final deployment completion and live-site availability still need confirmation.
- A live-page request through the available web viewer was inaccessible. This does not establish whether the site is down; check the Pages URL directly in a browser after the deployment run completes.

## Remaining release checks

1. Confirm the latest GitHub Pages workflow run completes successfully.
2. Open the homepage and all calculator pages in real desktop and mobile browsers.
3. Test keyboard navigation, modal focus trapping, copy-to-clipboard, date pickers and responsive layouts.
4. Run the 37-case Node test suite locally.
5. Submit the sitemap through Google Search Console or Bing Webmaster Tools after verifying site ownership, if search indexing is desired.

No claim of full browser QA or search-engine indexing is made until those checks are completed.
