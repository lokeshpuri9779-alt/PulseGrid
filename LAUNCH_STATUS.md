# PulseGrid release status

Last updated: 2026-12-28

## Live release

Public GitHub Pages URL: `https://lokeshpuri9779-alt.github.io/PulseGrid/`. The site owner confirmed the homepage loads. The static site is served from `main` and repository root.

## Current toolkit

Sixteen browser-side tools are available from the homepage: date difference, average, percentage, BMI, GST, EMI, word counter, age, discount, tip splitter, unit converter (length/weight/temperature), volume converter, area converter, fuel economy converter, speed converter, and compound-interest estimator.

Each of the thirteen tools now has its own standalone page with a dedicated calculator, explanatory content and FAQ structured data. The pages are linked from their homepage cards and included in the sitemap:
- `percentage-calculator.html`
- `bmi-calculator.html`
- `gst-calculator.html`
- `emi-calculator.html`
- `word-counter.html`
- `age-calculator.html`
- `discount-calculator.html`
- `tip-splitter.html`
- `unit-converter.html`
- `compound-interest-calculator.html`, `average-calculator.html`

## Completed

- Responsive static homepage and thirteen browser-side tools.
- Sixteen standalone calculator pages with unique titles, descriptions, canonical URLs, explanatory copy and FAQs.
- FAQPage structured data on each standalone tool page.
- All sixteen tool cards link to their standalone pages.
- XML sitemap lists the homepage, privacy page and all sixteen tool pages.
- Crawler rules permit indexing and point to the sitemap.
- Local browser-only calculations; no paid APIs, database, account system or analytics.
- Search filter, modal close controls, Escape handling, focus return and modal Tab focus containment.
- Privacy notice, favicon and social metadata.
- Executable JavaScript syntax validation passed for all thirteen standalone page scripts and the homepage app.
- Homepage exposes thirteen tool cards; all sixteen tool links and sitemap entries verified in committed source.
- Files re-fetched from GitHub after changes.

## Remaining validation

- The owner confirmed the homepage loads. A real browser session testing every tool on desktop and mobile has not been independently run here.
- Search engine indexing is not guaranteed. Sitemap submission through Google Search Console or Bing Webmaster Tools requires owner verification.
- No credentials or verification codes should be shared in chat.

## Cost and architecture

Static HTML/CSS/JavaScript on GitHub Pages. No custom domain, paid hosting, paid API, database, server-side processing or build workflow required.


## Content quality pass — worked examples

- Added a practical worked example to each of the thirteen standalone calculator pages.
- Examples show representative inputs and outputs, explain assumptions, and include relevant cross-links where useful.
- Corrected and verified the word-counter sample: the sample sentence contains 5 words and 46 characters including spaces and punctuation.
- Re-fetched all thirteen pages from GitHub and verified each contains its worked-example section, FAQPage structured data, canonical URL, and content section.
- Examples are explanatory and do not guarantee financial, tax, health or investment outcomes.

## Keyboard usability pass — Enter-to-calculate

- Added Enter-key submission to the calculator controls on the percentage, BMI, GST, EMI, age, discount, tip-splitter, unit-converter and compound-interest pages.
- The handler is limited to inputs and selects inside each calculator panel; it does not intercept Enter in the word-counter text area, where Enter must remain available for new lines.
- Re-fetched all nine modified pages from GitHub and verified the handler is present and each document retains its expected closing structure.
- This source-level check does not replace real browser testing on mobile and desktop.

## Latest source checkpoint

- Latest commit: `f84a7b4daedd04a353d4d9242893452569624545`
- Nine standalone calculators now support both button activation and Enter-key calculation.


## Regression test coverage

- Added `tests/standalone-calculators.test.cjs`, a dependency-free Node.js smoke suite covering representative calculations across all sixteen standalone pages, including percentage edge cases, BMI, GST, zero-interest EMI, word counting, future-date rejection, discounts, bill splitting, unit conversion, and monthly compound-interest contributions.
- The test file passed a JavaScript syntax check and was re-fetched from GitHub.
- Run from the repository root with `node --test tests/standalone-calculators.test.cjs`.
- The suite has not been executed in this environment because the runtime cannot clone the GitHub repository; do not treat its cases as passed until the command is run in a Node.js environment.
- No CI workflow or build dependency was added.

## Latest source checkpoint

- Test-suite commit: `9775378008b2724806c9a7260f8eadee858b6fed`


## Accessibility refinement — keyboard, touch and motion

- Added a consistent high-visibility `:focus-visible` outline for links, buttons, form controls and FAQ summaries.
- Increased calculator form controls and primary action targets to a 44px minimum height.
- Added a reduced-motion media query to suppress smooth scrolling and non-essential animation/transition effects when the visitor requests reduced motion.
- Added an accessible `Main navigation` label to the navigation landmark on all thirteen standalone calculator pages.
- Re-fetched all ten pages and the shared stylesheet; confirmed the original standalone navigation labels and the shared focus/reduced-motion rules are present in GitHub source.
- These are source-level checks. Screen-reader and real-device tests remain outstanding.

## Latest accessibility checkpoint

- Latest calculator page commit: `e3caf6929553c36db70330a7c1d87ee9592c784b`


## Search discovery refinement — structured breadcrumbs

- Added Schema.org `BreadcrumbList` JSON-LD to each of the original ten standalone calculator pages, linking Home to the current calculator URL.
- Expanded the homepage meta description to describe all ten available tools rather than only the first six.
- Updated sitemap `lastmod` entries for all listed URLs to 2026-12-28 as the current source refresh date.
- Source checks are not a guarantee of indexing or rich-result display. Search Console/Bing site ownership verification and live crawl checks remain outstanding.


## Navigation and link-integrity pass

- Added two context-relevant cross-links to each of the ten standalone calculator pages, with a labeled Related calculators navigation landmark.
- Styled the related-tool section to remain readable and keyboard accessible on narrow screens.
- Audited local page anchors: no missing in-page anchor targets were found across the homepage, privacy page and ten calculator pages.
- Refreshed the homepage sitemap `lastmod`; all 18 sitemap URLs now carry the same source-refresh date.
- Internal links were checked against the repository's known page inventory. This is a source audit, not an HTTP status or browser crawl.


## Input validation and source syntax pass

- Age calculator now sets the date input maximum to the user's local current date and marks the field required; its calculation still rejects invalid and future dates.
- EMI tenure field now exposes the existing 1–1,200 month validation as an HTML maximum.
- Re-fetched all 12 HTML pages from GitHub. All embedded JSON-LD blocks parsed as JSON, and all eleven calculator scripts passed JavaScript syntax compilation.
- Existing 21-case Node regression suite remains available at `tests/standalone-calculators.test.cjs`. It has not been executed in this environment; source syntax validation is not a substitute for running the suite or testing in a browser.


## Regression smoke-check result

- Executed all 11 calculator scenarios against the current GitHub page scripts using an in-memory mock DOM: 11/11 expected outputs matched.
- The unit-converter assertion was corrected to expect the localized output `1,000 m` rather than `1000 m`.
- The repository's Node test file is updated, but the `node --test` command itself has not been run in this environment. The in-memory checks are behavioral smoke checks, not a claim that the Node test runner passed.


## Result-copy usability improvement

- Added a Copy result button to all thirteen standalone calculator pages, including the live word counter.
- Uses the browser Clipboard API after an explicit user click and announces success or a useful fallback message in an `aria-live` status region.
- Controls use the shared 44px touch-target styling and remain keyboard focusable.
- Re-fetched all ten pages and verified copy controls, live status regions, clipboard handlers and JavaScript syntax. Clipboard behavior still needs a real HTTPS browser interaction test.


## Custom not-found page

- Added `404.html` for GitHub Pages with PulseGrid branding, shared styling, a skip link, a clear return-home action and direct links to popular calculators.
- The page is marked `noindex,follow` so the not-found response is not intended to appear as a normal search result.
- Source re-fetch confirmed the page structure, navigation links and shared stylesheet reference. Live 404 routing still requires a browser check after Pages publishes the commit.


## Privacy page refinement

- Improved the privacy page description and added a canonical URL, theme color and social-sharing metadata.
- Added a keyboard skip link, a labelled main navigation landmark and a stable main-content target.
- Re-fetched the page and verified the metadata and accessibility landmarks. The privacy notice still describes the current static site and GitHub Pages hosting accurately.


## Modal accessibility refinement — homepage tools

- Opening a homepage calculator now makes the page header, main content and footer inert while the modal is active, preventing background interaction by keyboard and assistive technology.
- Page scrolling is locked while the modal is open and restored on close.
- The modal's Tab and Shift+Tab cycle now includes all visible focusable elements, and Escape closes the dialog while restoring focus to its trigger.
- The updated homepage application script was re-fetched from GitHub and passed JavaScript syntax compilation. Real screen-reader and browser testing remains outstanding.


## Unit converter boundary validation

- Both the homepage modal and standalone unit converter reject negative length and weight values while preserving negative temperature conversions.
- Added two regression cases: negative length rejection and −10 °C to 14 °F conversion.
- Updated homepage and standalone scripts plus test source were re-fetched; JavaScript syntax checks passed. The full Node.js test runner and browser interaction have not been executed in this environment.


## Unit converter overflow guard

- Added finite-result checks to the standalone unit converter and homepage calculator so extreme values that overflow JavaScript numeric range display a clear error instead of Infinity.
- Added a regression case using an extreme kilometre-to-metre input.
- Updated source and test files were re-fetched and passed JavaScript syntax compilation. The Node.js test runner and real browser testing have not been run here.


## Average calculator addition

- Added a standalone average calculator and a homepage modal entry.
- Calculates mean, median, mode (including ties), range, sum, minimum and maximum.
- Accepts comma, whitespace, semicolon and newline-separated input, with a 1,000-value limit and finite-number/overflow validation.
- Added page metadata, FAQ and breadcrumb structured data, related-tool links, and sitemap entry.
- Source and script verification is recorded separately from browser testing; no real-browser test has been performed for this addition.
\n\n## Date difference calculator addition\n\n- Added a standalone date-difference page and homepage modal/card.\n- Calculates calendar years/months/days, elapsed days, weeks and business days.\n- Business-day convention: Monday–Friday, start date excluded, end date included; public holidays are not removed.\n- Uses validated UTC calendar dates to avoid time-zone and daylight-saving boundary errors.\n- Added four regression cases and sitemap/metadata/documentation entries.\n- Source and in-memory checks are distinct from real browser testing; browser verification remains outstanding.\n

## Volume converter addition

- Added a standalone volume converter and homepage modal/card.
- Supports mL, L, m³, US gallons, imperial gallons, US liquid quarts and cubic feet.
- Uses standard litre-based factors, validates non-negative finite values and detects overflow.
- Added four regression cases, structured metadata, sitemap entry and documentation.
- Source syntax and in-memory behavior checks are separate from full Node test-runner and browser testing.


## Area converter addition

- Added a standalone area converter and homepage modal/card.
- Supports nine metric and imperial surface units, including hectares and acres.
- Uses square metres as the base unit and validates non-negative finite values with overflow detection.
- Added four regression cases, structured metadata, sitemap entry and documentation.
- Syntax and mock-DOM checks are separate from full Node runner and browser testing.


## Fuel economy converter addition

- Added a standalone fuel economy converter and homepage modal/card.
- Supports km/L, L/100 km, US MPG and UK imperial MPG with distinct gallon factors.
- Rejects zero/negative values and detects overflow in reciprocal conversions.
- Added four regression cases, structured metadata, sitemap entry and documentation.
- Syntax and mock-DOM checks are separate from full Node runner and browser testing.


## Speed converter addition

- Added a standalone speed converter and homepage modal/card.
- Supports km/h, mph, m/s, knots and ft/s with international conversion factors.
- Accepts signed velocity values, rejects non-finite inputs and detects overflow.
- Added four regression cases, structured metadata, sitemap entry and documentation.
- Syntax and mock-DOM checks are separate from full Node runner and browser testing.
