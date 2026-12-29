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
- Automated Playwright browser smoke workflow [run 52479045015](https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52479045015) passed on commit `3170acc8e3a58b4a139e33dfa9e979cc61f2d77d`, including explicit assertions for the SRI hash and `crossorigin="anonymous"`.
- The workflow loaded the published page, confirmed the pinned CDN library registered `office-viewer`, opened minimal generated DOCX, XLSX and PPTX fixtures and observed the expected editor load event for each. It then used the documented headless controller save method, captured each download, reopened it as a ZIP package and verified the expected core XML part and marker remained present. Finally it reloaded at a 390px mobile viewport and found no horizontal overflow.
- This is a no-edit save integrity check; it does not yet prove user edits survive export or that real-world formatting, formulas, charts, macros or embedded objects are preserved.
- Upstream v0.23.0 source repository CI at commit `5f007698bad7ca5bf79d8ae23733c9d133247af8` passed all 16 reported checks. This is upstream evidence and is separate from the PulseGrid smoke run.

**Still not verified in PulseGrid:** actual edit-and-export round trips, reopened exported files in a separate Office application, formatting/formula/chart preservation, large/complex documents, password-protected file save behavior, full privacy/network audit, worker/CSP behavior under a restrictive policy, bundle size, memory use and physical-device mobile performance. The browser workflow now verifies SRI-protected loading and no-edit save/download package integrity, but it does not edit content before saving. Keep this page noindex and out of production navigation until user-edit round trips and the remaining fidelity/security/performance checks are complete. Do not describe the prototype as production-ready.
