# File-tool reuse review

**Reviewed:** 2026-12-29  
**Project objective:** Expand PulseGrid's browser-local file toolkit without adding a paid API, mandatory server, or avoidable privacy risk.

## Decision

Do not import VERT or the AGPL-licensed ranuts/document application into PulseGrid at this stage.

Run an isolated proof of concept for **p10node/office-engine v0.23.0** as a possible separate Office-editor page. Keep the existing PDF tools as the PDF-processing layer unless a dedicated PDF editor is independently validated.

## Candidate comparison

| Project | Licence | Useful capability | Fit and risks |
|---|---|---|---|
| [p10node/office-engine](https://github.com/p10node/office-engine) | MIT | Browser editing of DOCX, XLSX, PPTX; also legacy Office and OpenDocument formats. PDF is view-only and requires host-provided pdf.js. Has a vanilla custom-element embed. | Best candidate for a contained Office-editor experiment. The repo is very new (created Nov 2026) and actively changing. The advertised capabilities and performance claims have not been independently verified by PulseGrid. Pin v0.23.0, review its full feature/limitations matrix, test round-trip fidelity, worker/CSP behavior, mobile performance and package size before release. Preserve MIT notices. |
| [VERT](https://github.com/VERT-sh/VERT) | AGPL-3.0 | Local browser conversion for many image, audio and document formats; video may use a separate daemon. Has an adapter-static build and a Pages workflow. | Not a PDF tool and not a full Office editor. Its SvelteKit/Vite/WASM stack is substantially larger than PulseGrid's no-build static HTML site. The official configuration can make requests to analytics, donation and video services; external requests must be disabled and verified if ever used. AGPL obligations need review before distributing a modified/combined deployment. |
| [ranuts/document](https://github.com/ranuts/document) | AGPL-3.0 | Local-first Word, Excel, PowerPoint and PDF editor; static self-hosting and embedding are documented. | Broad feature overlap, but a large multi-package TypeScript application with a complex build and AGPL-3.0 obligations. Do not embed or fork into PulseGrid without a deliberate licensing and deployment decision. |
| [Ream / reamkit](https://github.com/alex-krassavin/reamkit) | MIT | Reads DOCX/XLSX/PPTX/PDF and converts among document formats in browser-compatible TypeScript. | Useful conversion engine candidate, not a WYSIWYG Office editor. Test output fidelity and loss reports before considering it. |

## Verified repository facts

- VERT's own README describes a WebAssembly-based converter for 250+ formats and explicitly notes that some video conversions use server-side processing. Its licence is AGPL-3.0.
- VERT's current build configuration uses SvelteKit, Vite, adapter-static, WASM plugins and a large converter dependency set. Its Pages workflow sets a repository base path, so it is not a drop-in script for the existing root-level HTML site.
- p10node/office-engine v0.23.0 publishes a vanilla `office-viewer` custom element bundle as well as a React API. Its API documents `.file = File`, `load` and `error` events, editable DOCX/XLSX/PPTX, password prompts for encrypted Office files, and PDF as view-only with host-provided pdf.js. Its package declares MIT. The API also documents that the default worker uses a Blob URL and needs `worker-src blob:` under CSP.
- ranuts/document declares AGPL-3.0 and a Node 24+/pnpm workspace build.

## Integration gates for office-engine

1. Pin the exact version and integrity hash; do not use an unversioned CDN URL.
2. Build a separate experimental page; do not replace `file-tools.html` or the existing PDF operations.
3. Confirm that the viewer works under the PulseGrid GitHub Pages path and that its worker loads correctly.
4. Test representative DOCX, XLSX and PPTX fixtures on desktop and mobile; edit and export each, then reopen the exported file in an independent office application.
5. Check unsupported features, formulas, charts, fonts, images, macros, embedded objects, document comments and metadata preservation. The current API documents limits including some advanced shape effects, OLE fallback rendering and SmartArt without a saved drawing. Also test encrypted inputs: the documented save output is unencrypted.
6. Verify that selected files remain local, no unexpected requests are made, and the browser can recover gracefully from malformed/oversized files.
7. Measure compressed bundle size, initial load, memory use and worker behavior on a mid-range phone.
8. Preserve the MIT licence and notices for the library and all bundled third-party components.
9. Only after the gates pass, add a discoverable link from the existing file-tools page and update sitemap/SEO metadata.

## Proof-of-concept status

- Added `office-editor-experiment.html` as a separate, noindex/nofollow experiment. It loads the pinned v0.23.0 standalone embed from jsDelivr and passes the selected local `File` object to the editor. The file-processing code does not upload the selected file to PulseGrid.
- The page is not linked from the main File Tools page or sitemap. It is not a production feature.
- The prototype does not enable PDF viewing because that requires a separately supplied pdf.js module. The existing PDF tools remain unchanged.
- The prototype uses the exact npm-listed v0.23.0 CDN version. A SHA-384 Subresource Integrity hash was calculated from the exact jsDelivr asset bytes in CI; the CDN response also returned `Access-Control-Allow-Origin: *`. The page now sets that hash in `integrity` and uses `crossorigin="anonymous"`. The browser smoke test asserts both attributes and successfully loads the script with SRI enabled. Recalculate and review the hash whenever the pinned library version changes.

**PulseGrid validation status:**

- GitHub Pages deployment completed successfully for the SRI-protected experiment in [run 52479064489](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52479064489), building commit `98cdab6426b35701514b82fdb2f6f3fa480a77ea`.
- Automated two-job workflow [run 52483297709](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52483297709) passed on commit `1ed2cde4e5642d67bcea1dec7809ddd98bb26d25`; the corresponding GitHub Pages deployment [run 52483295149](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52483295149) also succeeded.
- The Playwright job asserted the SRI hash and `crossorigin="anonymous"`, loaded the published page, edited text in a generated DOCX, entered a value in an XLSX cell, and edited slide text in the upstream v0.23.0 sample PPTX. It saved each file, inspected the exported Office ZIP for the edited content, reopened each exported file in the editor and confirmed the edit was visible. It also reloaded at a 390px mobile viewport and found no horizontal overflow.
- The second job downloaded those exact edited exports, installed LibreOffice Writer, Calc and Impress, opened each DOCX/XLSX/PPTX with LibreOffice headless and converted each to a non-empty PDF. All three conversions passed.
- The PPTX fixture is downloaded from the upstream repository's `v0.23.0` tag, so the test exercises a complete real presentation rather than a minimal synthetic package.
- This verifies basic edit/save/reopen in the editor and independent LibreOffice openability. It does not establish Microsoft Office compatibility or visual fidelity, nor preservation of real-world formatting, formulas, charts, macros, embedded objects, metadata or password protection.
- Upstream v0.23.0 source repository CI at commit `5f007698bad7ca5bf79d8ae23733c9d133247af8` passed all 16 reported checks. This is upstream evidence and is separate from the PulseGrid smoke run.


- Latest end-to-end workflow [run 52488822532](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52488822532) passed both jobs on commit `7ae7c47ad2890865cef83dd61849ddb89fdba2a0`; GitHub Pages deployment [run 52488820571](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52488820571) also succeeded.
- The expanded Playwright suite passed SRI loading, DOCX/XLSX/PPTX edit-export-reopen, XLSX `SUM(B2:B3)` formula and cached-result retention, ODS edit-to-XLSX conversion, ODT and RTF conversion to DOCX with reopen, ODP conversion to PPTX with reopen, no unexpected HTTP/HTTPS requests during tested file operations, and mobile-width layout.
- The independent LibreOffice job opened all three edited Office exports, all four original ODT/ODS/ODP/RTF samples, and all four converted Office outputs. Writer, Calc and Impress each produced non-empty PDFs for the corresponding files.
- Scope clarification: ODT and RTF were validated for format conversion and reopening only; the current sample tests do not assert text edits for them. ODP was validated for presentation conversion and reopening, not slide-text edit persistence. ODS has the full edit/export/reopen assertion. These checks establish openability, not visual fidelity.

**Still not verified in PulseGrid:** Microsoft Office compatibility, detailed visual/formatting comparison, formula/chart preservation, large/complex documents, password-protected file save behavior, full privacy/network audit, worker/CSP behavior under a restrictive policy, bundle size, memory use and physical-device mobile performance. Keep this page noindex and out of production navigation until those fidelity/security/performance checks are complete. Do not describe the prototype as production-ready.


## Separate PDF-editor reuse review

The Office engine is not a PDF editor. Keep the existing PDF utilities and evaluate a dedicated browser-local PDF editor as a separate module rather than replacing the working File Tools page.

| Candidate | Licence / deployment | Useful capabilities | Risks and fit |
|---|---|---|---|
| [Leafline / GreatOSS/pdf-fable](https://github.com/GreatOSS/pdf-fable) | MIT; Vite static build; GitHub Pages workflow | PDF.js viewer, annotations, form filling, page reorder/rotate/delete/insert/merge/extract/split, undo, encrypted PDF prompts, XFA and CJK support. Runtime dependencies are pdf.js and pdf-lib. | Best lightweight architecture match. Small vanilla TypeScript app, but young project, very low adoption, latest observed source push 2026-10-08, and no PulseGrid browser validation. Requires a Vite build and careful worker/CMap/wasm asset hosting. |
| [vensas/pdf-editor](https://github.com/vensas/pdf-editor) | MIT; static build and GitHub Pages deployment | Existing-text edits, object removal for image/form XObjects, annotations, signatures, page management, multi-document tabs, undo/redo, worker-based export. | More mature feature set and stronger test architecture, but React/Tiptap/Zustand/Rsbuild dependency footprint, Node 22+/pnpm toolchain, and password-protected PDFs are unsupported. More integration and bundle cost. |
| [yourbimentor/pdf-studio](https://github.com/yourbimentor/pdf-studio) | MIT; no build step; static hosting | Existing text overlay edits, OCR with English/Hindi bundled, annotations, image/PDF merge, page operations. | Easiest static import, but fewer features and limited test coverage; other OCR languages download at first use; password-protected PDFs unsupported. |
| [magicklibrary/OpenDocTool](https://github.com/magicklibrary/OpenDocTool) | No explicit licence file found in inspected repository tree | PDF/TIFF editor, merge, split, page operations, redaction and signatures. | Do not reuse until the owner supplies a clear licence. Small repository size and feature claims are not substitutes for a licence and validation. |

**Decision:** Leafline is the preferred first candidate for an isolated PDF-editor proof of concept because its MIT licence, two-dependency core, vanilla TypeScript architecture and static deployment fit PulseGrid's no-server constraint. Do not iframe the third-party hosted demo or link it from production. First import a pinned source revision into an isolated subdirectory, preserve all MIT/third-party notices, build locally in CI, and add PulseGrid Playwright tests for annotations, forms, page operations, encrypted-file behavior, local-only processing, mobile layout and export/reopen. Compare its page operations with existing File Tools before exposing overlapping controls. The existing File Tools page remains the production PDF path until those gates pass.


## PDF editor experiment: imported and deployed

- Imported [GreatOSS/pdf-fable](https://github.com/GreatOSS/pdf-fable) at pinned upstream commit `81b871537c9b47208bebfaa7b1e2b6b8e096aaa9` into `tools/pdf-editor/source/`; MIT licence and third-party notices are preserved.
- The isolated static build is served at `/PulseGrid/pdf-editor-experiment/`. It is marked `noindex,nofollow`, is not linked from production File Tools, removes external URL import controls, and rejects cross-origin URL loads. The existing File Tools page remains the production PDF entry point.
- Build output after disabling public source maps: approximately 6.9 MB across 293 files. Main app bundle is about 1.07 MB (371 KB gzip); PDF.js worker is about 1.27 MB. CMaps, fonts, wasm and other PDF.js assets are hosted locally.
- Build workflow [run 52492157404](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52493291166) passed upstream unit tests, Vite build, production dependency audit and Playwright smoke test. The workflow applied compatible npm security updates and the post-fix full audit reported zero vulnerabilities. The lockfile updates are committed with generated assets.
- Playwright verified opening/rendering the seven-page local sample; selecting and rotating a page; extracting the selected page to a valid PDF; deleting a page (seven to six); merging a second local seven-page PDF (six to thirteen); exporting a valid PDF; fitting a 390 px mobile viewport; and making no external HTTP/HTTPS requests. The test asserts zero uncaught page errors, console errors and failed network requests.
- A PDF.js worker compatibility issue was identified and fixed: the worker runs in its own JavaScript global, so the main-page `Map.getOrInsertComputed` polyfill did not reach it. A dedicated ES-module worker bootstrap now installs the polyfill before importing the PDF.js worker. The expanded browser run reported zero page errors, console errors and failed requests.
- The workflow applied compatible npm security updates; the production dependency audit and full dependency audit both report zero vulnerabilities after the lockfile update. The PDF.js worker and support assets are hosted locally.
- GitHub Pages deployment [run 52493409275](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52493487063) is the deployment for the corrected worker build; succeeded for the latest corrected worker build.


## Verified follow-up — 29 December 2026

### PDF editor experiment
- The PDF.js compatibility fix now installs a standards-based `Math.sumPrecise` fallback in both the main browser page and the dedicated worker.
- The isolated PDF editor workflow passed its production dependency audit, upstream unit tests, build and Playwright browser smoke test in run [52496338163](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52496338163).
- Browser smoke verified local PDF open/render, page rotation, extraction, deletion, merge, free-text annotation save/reopen, mobile layout, zero page/console errors, zero failed requests and no external HTTP/HTTPS requests during local document operations.
- The generated static assets were published into the repository successfully. The experiment remains isolated and is not linked from production File Tools.

### Target-KB image compression
- Added a first-party Canvas-based JPEG/WebP compressor to the File Tools page and a dedicated SEO landing page at `image-compressor.html`.
- The target is treated as a maximum file size. The search checks the highest quality first, then minimum quality and a binary quality search; if necessary it reduces dimensions in controlled steps. Impossible targets are reported honestly.
- PNG is accepted as input but target-size output is limited to JPEG/WebP because Canvas quality settings do not control PNG encoding.
- The reusable search helper has no runtime dependencies. Its four unit tests passed in [run 52496236147](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52496236147).
- The File Tools page passed a Chromium smoke test in [run 52496295521](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52496295521): a synthetic image was compressed to 100 KB maximum and produced a 100,531-byte JPG with zero browser page errors.
- The dedicated `image-compressor.html` landing page also passed the same Chromium smoke test in [run 52496613253](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52496613253): it produced a 100,531-byte JPG under the 100 KB maximum with zero page errors.

### Deployment and promotion
- The PDF editor and target-KB image compressor are separate from the existing File Tools production workflow. Keep the PDF editor noindex and unlinked until its feature matrix and accessibility/performance testing are complete.
- The image compressor is linked from the homepage and File Tools page and is included in the sitemap. Confirm the latest Pages deployment before claiming it is live.
