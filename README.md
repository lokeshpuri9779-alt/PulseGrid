# PulseGrid

A lightweight, zero-cost-first collection of everyday browser tools.

## Current toolkit

PulseGrid's homepage currently presents **28 tool cards**: 21 browser-based calculators plus seven additional destinations for file utilities, image compression, salary and home-loan estimates, gold-jewellery estimates, sports scores and world time zones. The 21 calculators run locally in the visitor's browser:

1. CGPA to percentage converter (editable institution-specific factor)
2. Date difference calculator (calendar duration, elapsed days, weeks and weekdays)
3. Average calculator (mean, median, mode, range, sum, minimum and maximum)
4. Percentage calculator (percentage of, ratio, percentage change)
5. BMI calculator
6. GST calculator (CGST, SGST and IGST breakdown)
7. EMI calculator
8. Word counter
9. Age calculator (exact age, age on a selected date, days lived and next birthday countdown)
10. Discount calculator
11. Tip splitter
12. Unit converter (length, weight, temperature)
13. Volume converter (metric, US customary and imperial units)
14. Area converter (metric and imperial surface units)
15. Fuel economy converter (km/L, L/100 km, US MPG and UK MPG)
16. Speed converter (km/h, mph, m/s, knots and ft/s)
17. Compound interest estimator (monthly compounding and recurring deposits)
18. Time duration calculator (overnight shifts and unpaid breaks)
19. GPA and CGPA calculator (credit-weighted semester GPA and cumulative CGPA)
20. Exam marks percentage calculator (weighted multi-subject marks)
21. Attendance calculator (current attendance and target planning)

No account, remote analytics service, database, paid API, or server-side calculator processing is required. The optional local telemetry module is browser-local and off by default.

## Dedicated calculator pages and guides

- [How to calculate GPA and CGPA with credits](how-to-calculate-gpa-cgpa.html)
- [CGPA conversion guide](cgpa-to-percentage-guide.html)
- [Exam marks percentage guide](marks-percentage-guide.html)
- [Attendance planning guide: how many classes can I miss?](attendance-calculator-guide.html)

- [CGPA to percentage](cgpa-percentage-converter.html)
- [Time duration](time-duration-calculator.html)
- [GPA and CGPA](gpa-cgpa-calculator.html)

The remaining 18 calculator pages have dedicated forms, explanations and FAQs:

- [Date difference](date-difference-calculator.html)
- [Average](average-calculator.html)
- [Percentage](percentage-calculator.html)
- [BMI](bmi-calculator.html)
- [GST](gst-calculator.html)
- [EMI](emi-calculator.html)
- [Word counter](word-counter.html)
- [Age](age-calculator.html)
- [Discount](discount-calculator.html)
- [Tip splitter](tip-splitter.html)
- [Unit converter](unit-converter.html)
- [Volume converter](volume-converter.html)
- [Area converter](area-converter.html)
- [Fuel economy](fuel-economy-converter.html)
- [Speed converter](speed-converter.html)
- [Compound interest](compound-interest-calculator.html)
- [Exam marks percentage](marks-percentage-calculator.html)
- [Attendance](attendance-calculator.html)

Each calculator is linked from its homepage tool card and included in the XML sitemap.

## Experimental Office editor

A separate, noindex proof of concept is available at [office-editor-experiment.html](office-editor-experiment.html). It tests the MIT-licensed `@p10node/office-engine` v0.23.0 browser embed for Office documents. An automated Playwright workflow has verified SRI-protected library initialization; actual DOCX text, XLSX cell and PPTX slide-text edits; save/export; and reopening each exported file in the editor with the edits visible. It also checks mobile-width layout. This is a basic edit/save/reopen and LibreOffice-openability smoke test, not Microsoft Office compatibility or full visual formatting, formula, chart, macro or complex-document fidelity testing. The page is not linked from the production File Tools page or sitemap; the existing File Tools page remains the supported production implementation. See [the reuse review](docs/FILE-TOOLS-REUSE-REVIEW.md) for the evaluation and remaining release gates.

## Run locally

Open `index.html` in a browser. The site is static HTML, CSS, and JavaScript; no build step or package installation is required.

## Live site and free hosting

`https://lokeshpuri9779-alt.github.io/PulseGrid/`

Hosted on GitHub Pages from the `main` branch and repository root.

## Search discovery and traffic measurement

Run the static sitemap and internal-link audit from the repository root with `python3 scripts/check_seo.py`. It uses only the Python standard library, makes no network requests, and checks sitemap-to-file mapping, canonical URLs, page titles, meta descriptions, one H1 per indexed page, and local link/fragment targets. This is a manual pre-publish check; it does not submit URLs to search engines or measure traffic.

- XML sitemap: [sitemap.xml](sitemap.xml)
- Crawler rules: [robots.txt](robots.txt)
- The homepage and all calculator pages have canonical URLs; calculator pages also include FAQ and breadcrumb structured data.
- After verifying the site in [Google Search Console](https://search.google.com/search-console/about), submit `https://lokeshpuri9779-alt.github.io/PulseGrid/sitemap.xml` and monitor indexed pages, impressions, clicks, queries and average position.
- Add the site to [Bing Webmaster Tools](https://www.bing.com/webmasters/about) and submit the same sitemap.
- The site does not use a third-party web-analytics tracker. The AdSense loader is included for publisher review; this does not mean ads are approved, ad units are configured, or ads are being served. Search Console and Bing Webmaster Tools provide search-performance reporting; they do not provide a complete count of all site visits.
- No search-engine indexing, ranking or traffic volume is guaranteed.

## Site information and feedback

- [About PulseGrid](about.html)
- [Contact and feedback](contact.html) (public GitHub issue tracker)
- [Terms of Use](terms.html)
- [Privacy](privacy.html)

## Privacy

Inputs are processed locally in the browser. The compound-interest tool provides an estimate, not a guaranteed return. BMI is a screening measure, not a diagnosis. See [privacy.html](privacy.html).

## Scope

This is a deliberately lightweight static MVP. Historical recovery archives and Worker/D1 infrastructure are not part of the live toolkit. No paid service, custom domain, database, or build step is required.


## Regression smoke tests

The checked-in Node.js and Python suites cover calculator formulas and boundaries, request-race guards, file-processing helpers, local telemetry, sports rendering and static release checks. The local runner executes every `*.test.cjs` and `*.test.mjs` file plus the complete Python unittest suite. Run from the repository root with:

```sh
sh scripts/test-all.sh
```

To run only the Node.js tests:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

The tests use Node's built-in test runner and lightweight DOM mocks; they do not add a site build step or CI workflow. Eight focused in-memory mock-DOM checks passed for the three newer calculators during development. These source-level checks are not a substitute for running the complete local suite or testing in real desktop and mobile browsers.


## Accessibility

The shared stylesheet includes visible keyboard focus, reduced-motion support and larger touch targets. Standalone calculator pages label their navigation landmarks for assistive technology. Real-device and screen-reader verification is still required.


## Search metadata

Each standalone calculator page includes canonical metadata, FAQ structured data and a breadcrumb trail. The XML sitemap currently lists 42 URLs across the homepage, calculator pages, supporting guides, information pages, file utilities, sports pages, finance tools and the world-clock page. Search-engine indexing and rich-result eligibility are not guaranteed by these source changes.


## Navigation and release checks

Standalone calculator pages include relevant links to related tools. The sitemap currently lists 42 URLs. It includes the homepage, legal and information pages, calculator pages, supporting guides, file utilities, sports pages, finance tools and the world-clock page. The manual `python3 scripts/check_seo.py` preflight checks sitemap-to-file mapping, canonical URLs, titles, descriptions, one H1 per indexed page, and local link/fragment targets. It does not perform an HTTP crawl or browser-based checks.


## Calculator validation

The age input is capped at the current local date, and EMI tenure exposes its 1,200-month limit in the form. Calculator scripts and embedded JSON-LD have been source-checked for syntax. Run the full local regression suite with `sh scripts/test-all.sh`.


## Latest regression smoke check

Focused in-memory mock-DOM checks have been run for the Average, Date Difference, Volume, Area, Fuel Economy and Speed calculators. These checks cover representative conversions, date boundaries, invalid inputs and numeric overflow. These focused checks are not a substitute for running the complete local regression suite or testing in real browsers.


## Copy results

Each standalone calculator includes a keyboard-accessible Copy result control. It uses the browser clipboard after a user click and reports success or an unavailable/failed copy state. Actual clipboard behavior should be verified in a browser over HTTPS.


## Not-found page

GitHub Pages serves the custom `404.html` page for missing site paths. It links visitors back to the homepage and directly to popular calculators.


The privacy page includes a canonical URL, descriptive metadata, keyboard skip navigation and labelled site navigation.


## Homepage dialog accessibility

The homepage calculator dialog isolates background page content while open, locks background scrolling, traps keyboard focus within visible dialog controls, and restores focus to the launching tool when closed. Verify these interactions with real keyboard, screen-reader and mobile-browser testing before treating them as fully validated.


## Unit converter input boundaries

Negative values are rejected for length and weight conversions because those quantities cannot be negative in this tool's supported use cases. Negative Celsius/Fahrenheit temperatures remain valid. Two regression cases cover both behaviors; run the Node.js suite with `node --test tests/*.test.cjs`.


## Unit converter numeric range

Length, weight and temperature conversions now check that the calculated result remains finite before formatting it. Values that overflow the supported JavaScript numeric range produce a clear validation message instead of displaying Infinity. A regression case covers an extreme kilometre-to-metre conversion.


## Average calculator

Added a local-only average calculator for mean, median, mode, range, sum, minimum and maximum. It accepts up to 1,000 finite numbers separated by commas, whitespace, semicolons or new lines. The standalone page and homepage calculator use no external library or API.


## Date difference calculator

Added a local-only date difference calculator for calendar years, months and days, total elapsed days, weeks and weekdays. Business days count Monday through Friday, exclude the start date, include the end date, and do not remove public holidays. Date inputs are validated as calendar dates and use UTC date arithmetic to avoid time-zone and daylight-saving shifts. Four regression cases cover leap-day spans, month-end clamping, weekday counting and reversed ranges.


## Volume converter

Added a local-only volume converter for millilitres, litres, cubic metres, US gallons, imperial gallons, US liquid quarts and cubic feet. It uses litre-based standard conversion factors, distinguishes US and imperial gallons, rejects negative/non-finite inputs and detects overflow. Four regression cases cover metric conversion, gallon differences, cubic units and invalid numeric ranges.


## Area converter

Added a local-only area converter for square millimetres, square centimetres, square metres, hectares, square kilometres, acres, square inches, square feet and square yards. Factors use square metres as the base unit, including the international acre and international foot. Four regression cases cover hectares, acres, square kilometres and invalid numeric ranges.


## Fuel economy converter

Added a local-only vehicle fuel-economy converter for km/L, L/100 km, US MPG and UK imperial MPG. Uses distinct US and imperial gallon constants and reciprocal conversion for consumption versus distance-per-fuel units. Rejects zero, negative, non-finite and overflowed values. Four regression cases cover consumption conversion, US/UK distinction, round-tripping and invalid inputs.


## Speed converter

Added a local-only speed converter for km/h, mph, m/s, knots and ft/s. Uses exact international unit factors, accepts signed values for velocity use cases, and rejects non-finite inputs or overflowed results. Four regression cases cover road-speed conversion, knots, SI-to-imperial conversion and signed values.


## Conversion precision

Area, volume, fuel-economy and speed converters display very small or very large finite results in scientific notation when locale formatting would otherwise round them to zero or produce unreadable output. The homepage modal converters use the same small-number formatting rule. Three regression cases protect small area, volume and speed conversions.


## GST calculator update

The GST page accepts a numeric rate, offers common rate suggestions, and calculates the CGST/SGST split for intra-state supplies or IGST for inter-state supplies. Users must select the legally applicable rate for their specific goods or service; the tool is not a rate-classification service.


## EMI calculator search coverage

The standalone EMI page covers home-loan, car-loan and personal-loan EMI queries, explains converting loan years into monthly instalments, and includes reducing-balance formula examples. Estimates exclude lender-specific fees and charges.


## Percentage calculator search coverage

The standalone percentage page supports percentage of a value, part-as-a-percentage, percentage change, increase, decrease, percentage difference and reverse-percentage calculations. The percentage difference formula uses the average of the absolute input values as its reference; percentage change uses the starting value.


## Average and conversion search coverage

The average calculator targets average-of-numbers, mean, median, mode, range and summary-statistic searches. The volume, area, fuel-economy and speed pages target common conversion pairs including litres/gallons, acres/hectares, km/L/MPG and km/h/mph. US and imperial units remain distinguished where their conversion factors differ.


## Date and work-hours search coverage

The date-difference page covers days between dates, calendar years/months/days, weeks, weekdays and business days, with UTC calendar arithmetic for leap-year handling. The work-hours page covers elapsed hours, overnight shifts, unpaid break deductions and decimal-hour output for timesheet estimates.


## Unit converter search coverage

The unit converter supports length, weight and temperature conversions, including centimetres/inches, feet/metres, kilograms/pounds, grams/ounces and Celsius/Fahrenheit. The standalone page now includes common conversion examples for high-intent conversion queries.


## Compound interest and SIP-style estimator

The compound-interest page estimates a starting balance plus fixed monthly contributions using monthly compounding and a constant assumed annual rate. It reports estimated future value, total contributions and illustrative growth. It is not a fund-specific SIP forecast or guaranteed return; taxes, fees and inflation are excluded. Durations are converted to whole monthly periods.


## BMI calculator search coverage

The BMI calculator accepts metric weight/height (kg and cm) or imperial measurements (lb, ft and in), converts inputs to metric units and calculates adult BMI using the same formula. The result is a screening measure, not a diagnosis; adult categories are not intended for children or teenagers.


## Tip calculator search coverage

The tip and bill splitter accepts a bill, tip percentage, optional sales-tax percentage and group size. Users choose whether the tip is calculated on the pre-tax bill or the bill including tax. It reports tax, tip, total and equal per-person share. Tax and tip are user-entered estimates; local rules and customary tip bases vary.


## Discount calculator search coverage

The discount calculator supports both forward pricing (original price, percentage off, savings and sale price) and reverse pricing (discounted price plus percentage off to estimate the original price). Reverse calculation rejects a 100% discount because the original price cannot be recovered from a zero sale price. Additional taxes, delivery fees and retailer-specific conditions are not included.


## Word counter search coverage

The word counter reports words, characters including whitespace, characters excluding whitespace, estimated sentences, non-empty paragraphs, reading time at 200 words per minute and speaking time at 130 words per minute. It uses browser word segmentation where available and a Unicode-aware fallback. Timing and sentence counts are estimates; text is processed locally in the browser.


## Age calculator search coverage

The age calculator supports exact calendar age in years, months and days, age on a selected past or future date, elapsed days lived and a next-birthday countdown. The calculation uses local calendar dates converted to UTC day values to avoid time-of-day and daylight-saving errors. February 29 birthdays are treated as February 28 in non-leap years.


## GPA and CGPA search guide

The student guide explains credit-weighted semester GPA and cumulative CGPA, includes worked examples with unequal course and semester credits, and clarifies why a simple average can differ. It also explains that grade-point scales and policies for failed or repeated courses vary by institution. The guide links directly to the calculator and is included in the XML sitemap.


## Exam marks percentage calculator

Added a dedicated marks-percentage page for single-subject and multi-subject exam calculations. It sums obtained marks and maximum marks before calculating the overall percentage, so subjects with different maximum marks are weighted correctly. Input validation prevents negative marks, zero maximums and obtained marks above the maximum. Board-specific exclusions and special weighting remain subject to official rules.


## Exam marks percentage calculator and guide

The marks-percentage calculator supports single and multiple subjects, sums obtained and maximum marks for a weighted overall result, validates score ranges, and explains board-specific exceptions. The companion guide covers the formula, worked examples, unequal subject maxima, and common calculation mistakes.


## Attendance calculator

Added a local attendance calculator for current attendance percentage, consecutive classes needed to reach a target, and additional classes that can be missed while remaining at or above the target. It validates whole-number class counts and a target between 0 and 100%. It does not model institutional exemptions, condonation or subject-specific attendance rules.


## PDF and file tools

The [PDF and file tools page](file-tools.html) provides browser-side PDF operations (merge, page extraction, rotation, reordering, preview, page removal, crop margins, paper-size resizing and text watermarks), image resizing and format conversion, batch ZIP processing, DOCX plain-text extraction/editing, spreadsheet data editing/export, and PPTX slide-text extraction. Selected files are processed in the browser rather than uploaded to a PulseGrid application server. PDF, Office and ZIP libraries load from public CDNs, so ordinary network metadata may be visible to those providers. DOCX and spreadsheet exports are simplified rebuilds and do not preserve all formatting, formulas, macros or embedded objects; PPTX is text extraction only. PDF crop margins do not securely redact hidden content. Avoid using the tools with confidential files unless these limitations and third-party library loading are acceptable.


## Native browser-based file tools

The [File Tools page](file-tools.html) now includes local browser operations for PDF merge, page extraction and rotation; image resize and conversion to JPEG, PNG or WebP; DOCX plain-text extraction; and XLSX/XLS/CSV worksheet export to CSV. Selected files are processed in the browser and are not uploaded to a PulseGrid application server. PDF, DOCX and spreadsheet engines are loaded from public CDNs. These are first-version utilities: encrypted PDFs, full Word editing, full workbook editing, and complex document-layout conversion are not supported. Large files may exceed browser memory.


### Additional document editing capabilities

The File Tools page also provides PDF page reordering, crop margins, scaling to common paper sizes (A4, A5, Letter and Legal), text watermarking, plain-text extraction and editing from DOCX with export to a new text-only DOCX, image resizing with aspect-ratio preservation, and CSV-based worksheet editing with export to CSV or a new XLSX workbook. DOCX and spreadsheet exports are simplified rebuilds; they do not preserve original document formatting, macros, formulas or embedded objects.

### PowerPoint and batch image support

The File Tools page can extract text from standard PPTX slide XML and export a plain-text slide outline. It follows the slide order stored in the presentation relationship data when available, with numeric slide-file ordering as a fallback. It does not render or edit presentation layouts and does not include speaker notes or embedded media. Batch image resizing/conversion processes selected images in the browser and packages the results into a ZIP archive. Batch PDF rotation and page-range extraction process each selected PDF independently and package successful outputs into ZIP archives, reporting any skipped files. Batch ZIP exports automatically number duplicate output filenames instead of overwriting them.

### PDF preview and page removal

The PDF tools now include an in-browser page preview with previous/next navigation, single-page rotation and removal actions that export new PDFs. Previewing uses PDF.js in the browser.