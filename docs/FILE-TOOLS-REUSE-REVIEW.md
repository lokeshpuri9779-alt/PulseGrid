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
- The prototype uses the exact npm-listed v0.23.0 CDN version. A verified Subresource Integrity hash is still missing; obtain and verify the hash against the exact CDN bytes before production use. This is a remaining supply-chain hardening gate before production use.

**PulseGrid validation status:** the Pages build and deploy completed successfully for commit `3d847f2a80e301a5e597990a99c89f97af723c33`. The upstream v0.23.0 source repository's latest checked main-branch CI at commit `5f007698bad7ca5bf79d8ae23733c9d133247af8` passed all 16 reported checks, including 10 browser-test groups, three unit-test groups, typecheck/build and deployment. This validates the upstream project at its current main commit, not the exact pinned v0.23.0 bundle in PulseGrid.

**Not yet verified in PulseGrid:** live browser initialization, desktop/mobile behavior, worker loading under the deployed site's policy, network requests, bundle size, memory use, and DOCX/XLSX/PPTX round-trip fidelity. Browser testing from the current execution environment was blocked because external CDN hostnames could not be resolved. The documented custom-element `.file = File` property and `load` / `error` events match the prototype's integration pattern. The CDN script still has no verified Subresource Integrity hash; keep this page noindex and out of production navigation until that supply-chain check and the file round-trip tests are complete. The GitHub Pages build and deploy jobs completed successfully, but browser initialization and interactive behavior have not been tested. Do not describe this prototype as tested or production-ready.
