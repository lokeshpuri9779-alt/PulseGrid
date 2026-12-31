# PulseGrid regression tests

Run the complete local regression suite from the repository root:

```sh
npm test
```

The suite uses Node.js built-in `node:test`; it does not require third-party packages.

- `calculator-core.test.js` covers the salary and gold-jewellery calculation cores and existing regression cases.
- `browser-calculators.test.js` executes the inline scripts used by calculator pages in a lightweight simulated DOM. It covers EMI, GST, compound interest, attendance, date difference, discount, tip splitting, averages and time duration.
- `seo-smoke.test.js` checks sitemap URL uniqueness and scope, robots.txt sitemap declaration, canonical/title/description/language/primary-heading metadata on every sitemap page, and local HTML links.
- `accessibility-smoke.test.js` checks viewport metadata, one main landmark, skip-link targets, one primary heading, labelled form controls, image alternatives, named buttons, keyboard focus styles, reduced-motion support and responsive breakpoints.

GitHub Actions runs `npm test` on pushes to `main` and pull requests targeting `main`.
