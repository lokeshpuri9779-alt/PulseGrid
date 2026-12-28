# PulseGrid launch status

Last updated: 2026-12-28

## Current release candidate

The root homepage is a fresh, lightweight static MVP. It currently exposes six browser-side tools: percentage, BMI, GST, EMI, word count, and age calculation. The current source of truth is the files at the repository root:

- `index.html`
- `styles.css`
- `app.js`
- `privacy.html`
- `favicon.svg`
- `robots.txt`

The root README documents the static MVP. Older recovery archives, Worker/D1 source, and historical test inventories remain in the repository but are not integrated into this homepage.

## Completed in this release pass

- Replaced the root homepage with a fresh responsive tool directory.
- Added six calculator/counter interactions.
- Added input validation for calculator fields.
- Added search filtering, Escape/backdrop close, focus return, and visible keyboard focus styles.
- Added privacy copy, favicon, social preview metadata, and deployment instructions.
- Kept search indexing disabled while deployment and browser checks are pending.

## Release blockers

1. Confirm GitHub Pages is configured to deploy from `main` and `/ (root)`.
2. Verify the expected project URL responds publicly: `https://lokeshpuri9779-alt.github.io/PulseGrid/`.
3. Run real-browser checks on desktop and mobile, including all six tools and keyboard interaction.
4. After those checks pass, deliberately remove the temporary `noindex,nofollow` metadata and change `robots.txt` to allow indexing. Do not enable indexing before the public site is verified.

## Cost and infrastructure

No custom domain, paid hosting, paid API, database, Worker deployment, CI workflow, or scheduled job is required for this static MVP. GitHub Pages is the intended free host.

## Verification statement

The repository commits and file contents have been verified through GitHub. This is not a claim that the live Pages URL is working or that browser-level tests have passed. Do not describe the site as fully published until both are verified.
