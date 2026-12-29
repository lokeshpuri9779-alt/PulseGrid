# Open-Source Reuse Candidates for PulseGrid
**Reviewed:** 29 December 2026  
**Decision rule:** Reuse a library or isolated module only after verifying its licence, current maintenance, runtime dependencies, browser compatibility, security posture and fit with PulseGrid's static/no-paid-API architecture.

## Recommended candidate: browser image resizing/compression

### alefduarte/image-resize-compress
- Repository: https://github.com/alefduarte/image-resize-compress
- Licence: MIT (verified from repository metadata and LICENSE file).
- npm release inspected: image-resize-compress@2.1.1.
- Runtime dependencies: zero.
- Bundle claim in package metadata: approximately 2.86 kB ESM and 3.13 kB global build.
- Browser features documented: resize, format conversion, target file-size search, optional worker, progress callback, cancellation, EXIF orientation handling.
- Maintenance evidence: repository pushed 22 October 2026; recent signed commits in July 2026. Repository is not archived.
- Maintenance risk: 9 open issues at review time; small project and small maintainer base.
- Fit: excellent for a static/browser-local tool; can support exam photo/signature KB targets and exact file-size compression workflows.
- Decision: **prototype as a pinned dependency, do not replace existing image processing until tests show measurable benefit.** Compare its output size, quality, EXIF behaviour, browser support, worker fallback and memory use against the current native Canvas implementation. Retain MIT notice if bundled.

Useful links:
- https://github.com/alefduarte/image-resize-compress
- https://www.npmjs.com/package/image-resize-compress

## Finance calculation reuse candidates

### dabhishek31/tax-calculator
- Repository: https://github.com/dabhishek31/tax-calculator
- Licence: Apache-2.0 (verified).
- Stack: React 18, TypeScript, Vite; pure TypeScript tax engine; app has additional UI dependencies.
- Scope: FY 2026-27 old/new regime comparison, deductions, surcharge and cess.
- Maintenance: latest repository commit observed 29 April 2026; no stars/forks at review time.
- Documented limitations include no marginal relief calculation for surcharge threshold edge cases, no separate capital-gains treatment and limited presumptive-tax modelling.
- Decision: **do not transplant the whole app or rely on it as the authority.** It may be inspected as a secondary implementation reference. Any PulseGrid tax calculation must be independently checked against current official Income Tax Department / Union Budget rules and edge-case fixtures. Preserve Apache-2.0 notices if code is ever reused.

### soumendrak/sip-calculator
- Repository: https://github.com/soumendrak/sip-calculator
- Licence: MIT (verified).
- Stack: single-file vanilla HTML/JS, no npm dependencies or build step.
- Documented scope: SIP, lump-sum comparison and inflation adjustment.
- Maintenance: repository created June 2026 and last pushed 6 June 2026; no stars/forks at review time.
- Decision: **use as a formula/UI reference only.** It is simple and compatible with static hosting, but lacks evidence of a comprehensive automated test suite or broad financial product coverage. Reimplement only after independent mathematical test vectors are defined.

### finworth package
- Registry metadata identifies MIT licence, zero runtime dependencies, TypeScript support and 21 tests; it advertises SIP/SWP, XIRR, CAGR, FD, RD, PPF, NPS, EMI and tax modules.
- A corresponding source repository could not be confirmed from the inspected public repository lookup.
- Decision: **do not adopt yet.** Verify publisher provenance, exact package source, release integrity, test quality and rule correctness before adding it to a public financial calculator.

## PDF and Office reuse decisions

### mrxdevs/pdf-studio
- Repository: https://github.com/mrxdevs/pdf-studio
- Search-indexed README describes a browser-local, MIT-licensed PDF editor with text/image annotations, signatures and page organization.
- Decision: keep as a comparison candidate, not a replacement. PulseGrid already has an isolated Leafline PDF editor experiment with a dedicated build, worker, unit and browser smoke pipeline. Do not introduce a second overlapping PDF engine without a clear capability advantage.

### p10node/office-engine@0.23.0
- Already integrated as a separate noindex Office editor experiment.
- MIT; browser-first Office document editing with no core runtime dependencies.
- PDF is view-only, so it does not replace the separate PDF experiment.
- Keep isolated until full compatibility, accessibility, mobile performance and save/reopen validation are complete.

## Current implementation gap worth testing

PulseGrid's existing File Tools page already uses Canvas for single and batch image resizing and JPEG/PNG/WebP conversion. It currently asks for output width/height and quality, but does not provide a dedicated target-KB search mode or form-photo presets.

The image library is therefore a **candidate enhancement**, not a missing core capability. A useful differentiator would be:
1. Target size in KB (for example, user-selected target rather than a hardcoded claim).
2. Exam photo/signature presets that show the exact resulting dimensions, format and file size.
3. Quality-first iterative compression with a clear warning if the target is impossible without unacceptable quality loss.
4. Batch processing with a per-file result summary.
5. All processing in-browser, with a regression test confirming no image bytes are sent to external origins.

## Reuse gate before shipping

- Pin an exact release or commit; do not use floating 'latest' CDN URLs.
- Verify the complete licence and preserve notices.
- Review the source and transitive dependencies; run a production dependency audit.
- Add deterministic unit tests and browser tests with synthetic fixtures.
- Test mobile Safari/Chrome, large images, transparency, EXIF orientation, unsupported codecs and cancellation.
- Confirm no external upload/network requests for selected file contents.
- Measure bundle size and memory use.
- Keep new capability isolated until CI passes; then decide whether it belongs in production File Tools.

## Official tax reference

Tax logic must be checked against primary government sources, not copied from another calculator. A government budget memorandum for tax year 2026-27 lists the applicable slab schedule:
https://www.indiabudget.gov.in/doc/memo.pdf

This document is a research note, not legal, tax or investment advice. It intentionally does not claim that any candidate repository is production-ready.

## Implementation follow-up: target-KB image compression

- PulseGrid added a browser-local target-size mode to the existing File Tools image panel.
- Users choose JPEG or WebP, set a maximum KB target, and run a quality-first search. If quality alone cannot meet the limit, the algorithm reduces output dimensions in controlled steps.
- PNG is excluded from this mode because the browser Canvas quality parameter does not control PNG encoding size.
- The implementation uses a small first-party search helper over the existing Canvas encoder rather than importing the third-party package. This avoids adding a runtime dependency while keeping the same target-size use case.
- The helper is covered by Node tests for quality search, dimension fallback, impossible targets and invalid inputs. A new GitHub Actions regression workflow runs the Node and Python suites.
- Browser-level verification and successful Pages deployment are still required before calling the feature fully validated. The tool must not claim an exact byte count: it treats the entered size as an upper limit and reports when that limit could not be met.
