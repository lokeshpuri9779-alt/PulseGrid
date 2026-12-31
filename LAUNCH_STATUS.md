# PulseGrid release status

Last updated: 2026-12-31

## Current release

PulseGrid currently presents **28 homepage tool cards**: 21 browser-based calculators plus seven additional destinations covering file utilities, image compression, salary and home-loan estimates, gold-jewellery estimates, sports scores and world time zones. The calculators have standalone pages; the homepage also provides modal access to selected tools.

- Live site: https://lokeshpuri9779-alt.github.io/PulseGrid/
- Repository: https://github.com/lokeshpuri9779-alt/PulseGrid
- Main branch: `main`

## Calculator inventory

1. CGPA to percentage converter
2. Average
3. Date difference
4. Percentage
5. BMI
6. GST
7. EMI
8. Word counter
9. Age
10. Discount
11. Tip splitter
12. Unit converter
13. Volume converter
14. Area converter
15. Fuel economy converter
16. Speed converter
17. Compound interest estimator
18. Time duration calculator
19. GPA and CGPA calculator
20. Marks percentage calculator
21. Attendance calculator

## Completed implementation

- 28 homepage tool cards with search and live result counts; calculator cards link to dedicated tools or open supported modal calculators.
- 21 standalone calculator pages plus three supporting student guides.
- GST calculator now supports intra-state CGST/SGST and inter-state IGST breakdowns, with editable tax rates and common rate suggestions.
- EMI calculator page expanded for home-loan, car-loan and personal-loan search intent, including formula guidance and examples.
- Percentage calculator expanded for percentage-of, increase, decrease, change, difference and reverse-percentage search intent.
- Age calculator expanded for exact age, age on a selected date, days lived and next-birthday countdown searches.
- XML sitemap currently contains 42 URLs across the homepage, calculators, guides, information pages, file utilities, finance tools, sports pages and world clock.
- Canonical metadata, social metadata, FAQ structured data and breadcrumbs on calculator pages.
- Related-tool navigation and copy-result controls on standalone pages.
- Keyboard Enter-to-calculate support on standalone forms.
- Input validation and numeric overflow handling on applicable calculators.
- Search filter now reports the number of matching tools to assistive technology and explicitly hides filtered cards.
- Modal includes Escape-to-close, focus return, focus trapping and background inerting.
- Shared stylesheet includes visible keyboard focus, reduced-motion support and larger touch targets.
- No paid API, database, backend, build step or additional CI workflow introduced.

## Source-level checks

- The homepage presents 28 tool cards; the XML sitemap contains 42 public URLs.
- The 2026-12-31 SEO audit passed all 42 sitemap URLs: unique entries, existing HTML targets, matching canonicals, titles, descriptions, one H1 per page and valid local link/fragment targets.
- The 2026-12-31 accessibility baseline audit checked all 42 sitemap pages and reported zero issues.
- The 2026-12-31 static performance audit passed all 42 sitemap pages and their first-party resource budgets. The largest HTML page was `sports-live-scores.html` at 58,674 bytes against a 65,536-byte limit.
- The complete utility regression workflow passed on source revision `86d8ac3b4dabd11198730b281380f232a888c590` (581 Node.js tests and 33 Python tests): https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52989942867
- Focused salary and gold calculator validation workflows passed earlier on 2026-12-31. Those workflow runs are not a substitute for a full browser/device audit.
- Real-device, cross-browser and comprehensive screen-reader testing remain outstanding.

- CGPA-to-percentage converter supports an editable institution-specific factor and an explicit formula warning.
- GPA/CGPA calculator supports credit-weighted semester GPA and cumulative CGPA with an editable grade-point scale.

## Traffic and monetization priorities

- Homepage title, description and primary heading explicitly target the broad "free online calculators" search intent.
- Google Search Console and Bing Webmaster Tools setup remains an owner-verification task; submit the XML sitemap after verification.
- Search-performance reporting is not the same as full visitor analytics. No separate analytics tracker is installed. The AdSense loader is present and publisher review is pending; approval, ad delivery and revenue are not confirmed.
- Next measurement milestones: verified search properties, first indexed calculator URLs, query/impression data, then page-level click-through and traffic growth.
- Advertising monetization should be added only after the owner has an approved publisher account and a privacy/cookie disclosure appropriate to the chosen ad provider.

## Average and converter traffic updates

Average, volume, area, fuel-economy and speed page titles/descriptions now target common calculator and conversion queries. Homepage search terms include average/mean/median/mode, litres-to-gallons, acres-to-hectares, km/L-to-MPG and km/h-to-mph variants. US and imperial gallon/MPG distinctions remain explicit.

## Date and work-hours traffic updates

Date-difference metadata and content target days-between-dates, calendar duration, weeks and business-day searches. Time-duration metadata and content target work-hours, time-card, overnight-shift, break-deduction and decimal-hour searches. Homepage search terms include these query variants.

## Unit converter traffic update

The unit converter page now explicitly targets common conversion searches such as cm to inches, kg to lbs and Celsius to Fahrenheit, with examples in the page content. The homepage search index includes these conversion phrases.

## Compound interest and SIP-style traffic update

The compound-interest estimator now targets lump-sum and SIP-style monthly investment searches, explains month-end contributions and monthly compounding, and reports contributions separately from illustrative growth. It explicitly avoids guaranteed-return claims and notes that taxes, fees and inflation are excluded.

## BMI calculator traffic update

The BMI page now accepts both metric (kg/cm) and imperial (lb/ft/in) inputs. Homepage search terms cover both unit systems and adult BMI queries. The page retains screening-only language and does not apply adult categories to children or teenagers.

## Tip calculator traffic update

The tip splitter now supports sales tax and an explicit tip basis (before tax or after tax), then calculates tax, tip, total and equal per-person share. Homepage search terms target tip calculator, tip with tax, restaurant bill splitter and per-person tip. Tax and tip practices vary by location; the user selects the assumptions.

## Discount calculator traffic update

The standalone discount page now covers sale price, percent off, discount amount, savings and reverse discount/original-price calculations. Homepage search terms include these purchase-intent phrases. A 100% discount is valid for forward sale-price calculation but cannot be reversed. Taxes and delivery charges are excluded.

## Word counter traffic update

The standalone Word Counter page now targets word count, character count with/without whitespace, sentence count, paragraph count, reading time and speaking time search intent. Word segmentation uses `Intl.Segmenter` where available with a Unicode-aware fallback. Reading time assumes 200 words/minute; speaking time assumes 130 words/minute. Both are estimates. The homepage search terms include these related queries. Text remains local to the visitor's browser.

## Deployment

GitHub Pages workflow is the source of deployment status. Latest verified GitHub Pages deployment: successful run https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52546263907 (2026-12-29). The `pulsegrid.runs-at.dev` custom domain remains blocked because the third-party `runs-at.dev` DNS sync workflow failed to establish its PowerDNS WireGuard tunnel; the GitHub Pages URL remains the working public origin.

Do not treat a queued or in-progress workflow as a successful deployment. Verify its final conclusion before describing the newest commit as live.

## Current discovery and monetization gate

- The GitHub Pages origin is deployed; the custom domain is not yet publishing DNS. Do not advertise the custom domain as live until DNS and HTTPS are verified.
- Search Console and Bing Webmaster Tools ownership verification and sitemap submission remain owner-side tasks.
- The AdSense loader is installed, but publisher review is pending. Do not claim approval or live ad delivery; confirm privacy/cookie disclosures and consent requirements before enabling ad units.
- The homepage has 28 tool cards and the XML sitemap has 42 URLs; run `python3 scripts/check_seo.py` before future sitemap or page-structure changes.

## Remaining QA

1. Run the Node regression suite from a working checkout.
2. Test desktop and mobile browsers, including keyboard navigation, focus behavior, clipboard and responsive layout.
3. Confirm the public URL from a normal browser/network.

No claim of complete browser QA or search-engine indexing is made.

## GST calculator traffic and accuracy update

The GST page now targets CGST, SGST, IGST and reverse-GST use cases. The calculator distinguishes intra-state and inter-state tax presentation and accepts an editable rate rather than relying on an outdated fixed list of four slabs. The applicable rate remains the user's responsibility and depends on classification and effective date. This is a calculation aid, not tax advice.

## EMI calculator search coverage update

The EMI page now explicitly addresses home, car and personal loan use cases, tenure conversion from years to months, the reducing-balance formula, key EMI factors and worked examples. No lender rates, eligibility promises or financial recommendations are presented.

## Percentage calculator search coverage update

The standalone percentage calculator now supports seven modes: percentage of a value, part as a percentage of a whole, percentage change, percentage increase, percentage decrease, percentage difference and reverse percentage. Formula explanations, FAQs, worked examples and homepage search terms cover these intents. Percentage difference uses the average absolute input as its denominator; percentage change uses the starting value.

## Age calculator search coverage update

The age page now accepts a date of birth and a selected calculation date (defaulting to the current local date), and displays calendar age, elapsed days lived and the next birthday countdown. Date parsing validates calendar dates and calculations use UTC day values to avoid time-of-day and daylight-saving shifts. February 29 birthdays use February 28 in non-leap years. These are calendar estimates, not legal-age determinations.


## GPA and CGPA traffic update

A dedicated GPA/CGPA calculator now calculates weighted semester GPA from course credits and grade points, and cumulative CGPA from semester GPA weighted by represented credits. The maximum grade-point scale is editable; the tool does not impose a universal letter-grade mapping or percentage formula. Homepage search terms and the XML sitemap include the new student-intent page.


## GPA and CGPA guide traffic update

Added a supporting article explaining credit-weighted semester GPA and cumulative CGPA, with worked examples that demonstrate why unequal credit totals change the result. The page includes Article and FAQ structured data, canonical and social metadata, and internal links to the calculator. It is listed in the XML sitemap and linked from the homepage and calculator page. Institutional rules for repeated, failed or excluded courses are explicitly left to the official transcript policy.


## Exam marks percentage traffic update

Added a dedicated exam marks percentage calculator for searches such as marks to percentage, exam percentage, subject-wise marks percentage and total marks percentage. The calculator supports multiple subjects with different maximum marks and calculates the overall result from combined totals. It does not assume board-specific best-of-subject, practical or internal assessment rules. The page includes formula examples, FAQ structured data, canonical/social metadata, related-tool links and a sitemap entry.


## Exam marks percentage guide

A supporting article explains the marks-percentage formula for one subject and combined subject totals, including why unequal maximum marks should be weighted using raw totals rather than averaging percentages. It includes worked examples, common mistakes, FAQ structured data, canonical/social metadata and links to the calculator. The sitemap now uses normal XML line breaks and includes the guide.


## Attendance calculator traffic update

Added a student attendance calculator targeting attendance percentage, attendance shortage, classes required to reach 75% (or another chosen target), and classes that can be missed while remaining above a target. The calculation uses whole class counts and a user-entered target; institutional exemptions, condonation and subject-specific rules are excluded. The page includes FAQ structured data, canonical/social metadata, internal links and a sitemap entry.
