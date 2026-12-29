# PulseGrid monetization readiness

**Goal:** earn sustainable publisher revenue from useful organic-search traffic without degrading the tools or creating thin pages.

## Current status

- Static GitHub Pages deployment.
- 24 calculator pages, a browser-local file-tools cluster, an image compressor, a salary/CTC calculator, home-loan affordability and prepayment calculators, a gold jewellery calculator and a sports live-score page.
- Sitemap and SEO metadata/internal-link checks are automated.
- Image compression, salary/CTC, home-loan and sports UI have browser smoke tests.
- SportScore live API health is checked every six hours; attribution remains visible on the sports page.
- Google Search Console verification and AdSense publisher integration are not configured yet. No publisher ID, verification token or ad script is fabricated in this repository.

## Required setup gates

### 1. Google Search Console

- Add the GitHub Pages URL-prefix property: `https://lokeshpuri9779-alt.github.io/PulseGrid/`.
- Verify ownership using the exact HTML meta token or HTML file Google provides.
- Submit `https://lokeshpuri9779-alt.github.io/PulseGrid/sitemap.xml`.
- Monitor indexing, canonical selection, mobile usability, impressions, clicks and query-level performance.
- Do not treat a submitted sitemap as proof that URLs are indexed.

**User input required:** the exact Search Console verification token or HTML verification file, unless verification is completed through the account UI.

### 2. Google AdSense

- Apply using the actual Google publisher account and wait for site review.
- Add ad code only after the publisher account provides the exact client/publisher ID and site-specific code.
- Create `ads.txt` only with the exact record supplied by AdSense. Do not publish a guessed `pub-` ID.
- Keep ad placements away from primary controls, download buttons and accidental-click zones.
- Do not ask users to click ads, incentivize clicks, or generate artificial traffic.
- Respect Google consent requirements for users in applicable regions and the site's privacy obligations.
- Keep the sports data attribution visible; do not cover it with ads.

**User input required:** the approved AdSense publisher ID and the exact ad snippet / ads.txt record supplied by Google.

### 3. Measurement before optimization

Track these metrics by page and country:
- Search impressions, organic clicks, CTR and average position.
- Engaged sessions and return usage.
- Ad impressions, viewability, fill rate, CTR, CPC and page RPM after approval.
- Tool completion rate and download rate.
- API cost, if any, and third-party rate-limit usage.

Use page RPM as the main publisher-yield metric:

`Estimated ad revenue = pageviews ÷ 1,000 × page RPM`

Do not substitute advertiser CPC for publisher RPM. Do not forecast revenue until real traffic and RPM data exist.

## Page-quality gates before monetization

- Each page must solve a distinct user task and provide accurate, tested outputs.
- Keep tax/finance assumptions dated and linked to official sources.
- Keep PDF and Office experiments isolated until compatibility and privacy gates are satisfied.
- Avoid mass-producing near-duplicate keyword pages. Consolidate overlapping intent and maintain useful internal links.
- Keep pages fast, accessible, mobile-friendly and honest about limitations.
- Disclose affiliate relationships clearly if referral monetization is added.

## Decision

Prioritize search intent, completion quality and returning usage first. Add ads only after verification and approval. Do not optimize for raw pageviews at the expense of trust, tool usability or policy compliance.
