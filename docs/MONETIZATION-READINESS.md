# PulseGrid monetization readiness

**Last reconciled:** 2026-12-31

## Current status

- Static site is deployed on GitHub Pages at https://lokeshpuri9779-alt.github.io/PulseGrid/.
- The homepage presents 28 tool cards; the XML sitemap contains 42 public URLs.
- SEO, accessibility-baseline and static performance checks passed for all 42 sitemap pages in the 2026-12-31 regression run: https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52989942867.
- The homepage contains the Google AdSense loader with publisher ID `ca-pub-1336303238926348`.
- The root-site `ads.txt` file in the account's GitHub Pages repository contains the corresponding Google seller record: `google.com, pub-1336303238926348, DIRECT, f08c47fec0942fa0`.
- The AdSense publisher review is pending. Approval, configured ad units, ad serving and revenue are not confirmed.
- A Google Search Console HTML verification file is present in the PulseGrid repository. Its presence does not prove account-side ownership verification or sitemap submission; those states remain unconfirmed.
- No separate third-party analytics tracker is installed. The site's optional local telemetry module is browser-local and off by default.
- Sports pages request live data directly from SportScore. The privacy notice explains that search terms and selected sports parameters are sent to that provider.

## Remaining setup gates

### 1. Google Search Console

- Confirm ownership verification in the actual Search Console account using the existing HTML verification file.
- Submit https://lokeshpuri9779-alt.github.io/PulseGrid/sitemap.xml after verification.
- Monitor indexing, canonical selection, impressions, clicks, queries and average position.
- A submitted sitemap is not proof that URLs are indexed. No indexing or traffic level is guaranteed.

### 2. Google AdSense

- Check the publisher account for the current site-review decision; do not describe the site as approved until Google confirms it.
- Confirm the publisher's site entry, ads.txt status and any required site-specific changes in AdSense.
- The loader being present does not prove ad units are configured or ads are being served.
- Before ads are served, review Google's current consent requirements for applicable regions and implement a Google-certified CMP where required. The privacy-policy statement alone is not a consent interface.
- Keep ad placements away from primary calculator controls, file-selection/download actions and provider attribution.
- Never ask visitors to click ads, incentivize clicks or generate artificial traffic.

### 3. Measurement

- Use Search Console for search impressions, organic clicks, CTR and average position after account verification.
- Do not claim complete visitor analytics from Search Console.
- Do not forecast publisher revenue until actual pageviews and page RPM are available.
- Use page RPM, not advertiser CPC, for publisher-yield calculations:

  `Estimated ad revenue = pageviews ÷ 1,000 × page RPM`

### 4. Page quality and trust

- Keep each page focused on a distinct task with tested outputs and clear assumptions.
- Keep tax and finance assumptions dated and linked to official sources.
- Keep PDF and Office experiments isolated until compatibility, privacy and licensing gates are satisfied.
- Keep third-party sports-provider disclosure and attribution visible.
- Preserve browser-local file processing; disclose any future feature that sends user-entered content to a third party.
- Keep pages accessible, mobile-friendly and honest about limitations.
- Disclose affiliate relationships clearly if referral monetization is added.

## Decision

Prioritize useful search traffic, task completion and visitor trust. AdSense approval and delivery remain unconfirmed. Do not add paid services, claim revenue, or expand data collection without a deliberate review of cost, privacy and policy requirements.
