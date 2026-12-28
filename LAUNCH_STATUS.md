# PulseGrid release status

Last updated: 2026-12-28

## Live release

Public GitHub Pages URL: `https://lokeshpuri9779-alt.github.io/PulseGrid/`. The site owner confirmed the homepage loads. The static site is served from `main` and repository root.

## Current toolkit

Ten browser-side tools: percentage, BMI, GST, EMI, word counter, age, discount, tip splitter, unit converter (length/weight/temperature), and compound-interest estimator.

Four tools now also have standalone search-oriented pages with dedicated calculator forms, explanatory formulas and FAQs:
- `percentage-calculator.html`
- `emi-calculator.html`
- `gst-calculator.html`
- `discount-calculator.html`

These pages are linked from the homepage cards and included in the XML sitemap.

## Completed

- Responsive static homepage and ten browser-side tools.
- Percentage calculator supports three modes.
- Four dedicated calculator landing pages added with canonical URLs, FAQ structured data and distinct explanatory content.
- Homepage cards link to their dedicated pages.
- XML sitemap lists the homepage, privacy page and all four dedicated calculator pages.
- Crawler rules permit indexing and point to the sitemap.
- Local browser-only calculations; no paid APIs, database, account system, or analytics.
- Search filter, modal close controls, Escape handling, focus return and modal Tab focus containment.
- Privacy notice, favicon and social metadata.
- JavaScript syntax validation passed for the main app and all four dedicated calculator scripts.
- Homepage tool keys match all ten JavaScript definitions.
- Re-fetched committed source files from GitHub after changes.

## Remaining validation

- The owner confirmed the homepage loads. A real browser session testing every tool on desktop and mobile has not been independently run here.
- Search engine indexing is not guaranteed. Sitemap submission through Google Search Console or Bing Webmaster Tools requires owner verification.
- No credentials or verification codes should be shared in chat.

## Cost and architecture

Static HTML/CSS/JavaScript on GitHub Pages. No custom domain, paid hosting, paid API, database, server-side processing, or build workflow required.
