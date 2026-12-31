import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";

const target = process.env.PDF_EDITOR_URL || "http://127.0.0.1:4173/PulseGrid/pdf-editor-experiment/";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const externalRequests = [];
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("request", request => {
    if (/^https?:/i.test(request.url()) && new URL(request.url()).origin !== new URL(target).origin) externalRequests.push(request.url());
  });
  page.on("requestfailed", request => {
    failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" });
  });
  page.on("console", message => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
      void (async () => {
        const details = [];
        for (const arg of message.args()) {
          try {
            details.push(await arg.evaluate(value => ({
              name: value?.name ?? null,
              message: value?.message ?? null,
              stack: value?.stack ?? null,
              value: String(value)
            })));
          } catch {
            details.push({ value: "[unavailable]" });
          }
        }
        console.error("BROWSER_CONSOLE_ERROR:", JSON.stringify({ text: message.text(), location: message.location(), details }));
      })();
    }
  });
  page.on("pageerror", error => { pageErrors.push(error.stack || error.message); console.error("PAGE_ERROR_STACK:", error.stack || error.message); });
  await page.addInitScript(() => {
    window.addEventListener("error", event => console.error("WINDOW_ERROR_META:", JSON.stringify({
      message: event.message, filename: event.filename, line: event.lineno, column: event.colno,
      stack: event.error?.stack || null
    })));
    window.addEventListener("unhandledrejection", event => console.error("UNHANDLED_REJECTION_META:", String(event.reason), event.reason?.stack || ""));
  });
  const response = await page.goto(target, { waitUntil: "domcontentloaded", timeout: 30000 });
  assert(response?.ok(), "PDF editor page did not load");
  assert.equal(await page.title(), "Leafline");
  assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex,nofollow/);
  assert.equal(await page.locator('[data-action="open-url"]').count(), 0, "Remote URL import should not be exposed in this local-first build");
  await page.waitForFunction(() => Boolean(window.leafline), null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => typeof Math.sumPrecise), "function", "Math.sumPrecise compatibility is missing in the main page");
  await page.locator("#fileInput").setInputFiles("public/samples/welcome.pdf");
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) >= 7, null, { timeout: 30000 });
  await page.locator("#viewer .page canvas").first().waitFor({ state: "visible", timeout: 30000 });
  assert((await page.locator("#viewer .page").count()) >= 7, "Sample PDF pages did not render");
  console.log("Browser errors after open:", pageErrors.length);
  await page.locator("#btnSidebar").click();
  assert.equal(await page.locator("#sidebar").isVisible(), true, "Pages/outline sidebar did not open");
  await page.locator("#thumbnails .thumb").first().waitFor({ state: "visible", timeout: 30000 });
  await page.locator("#thumbnails .thumb").first().click({ modifiers: ["Control"] });
  console.log("Browser errors after selection:", pageErrors.length);
  await page.locator("#pagesSelectionBar").waitFor({ state: "visible", timeout: 10000 });

  // Exercise page rotation and extraction through the actual UI, not only pageops unit tests.
  await page.locator("#pgRotateCw").click();
  await page.getByText("Rotated 1 page(s).", { exact: false }).waitFor({ state: "visible", timeout: 30000 });
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) === 7, null, { timeout: 30000 });
  // Extraction must respect the shared operation lock so it cannot race with a save/page mutation.
  await page.evaluate(() => { window.leafline.busy = true; });
  let blockedExtractionDownload = false;
  page.once("download", () => { blockedExtractionDownload = true; });
  await page.locator("#pgExtract").click();
  await page.waitForTimeout(150);
  assert.equal(blockedExtractionDownload, false, "page extraction must not start while another document operation is busy");
  await page.evaluate(() => { window.leafline.busy = false; });
  const extractPromise = page.waitForEvent("download", { timeout: 30000 });
  await page.locator("#pgExtract").click();
  const extracted = await extractPromise;
  const extractedPath = await extracted.path();
  assert(extractedPath, "Selected-page extraction did not produce a download");
  assert.equal(fs.readFileSync(extractedPath).subarray(0, 5).toString("ascii"), "%PDF-", "Extracted file is not a PDF");

  await page.locator("#pgDelete").click();
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) === 6, null, { timeout: 30000 });
  console.log("Browser errors after rotate/extract/delete:", pageErrors.length);

  // Merge a second local PDF and verify the page count grows by its seven pages.
  await page.locator("#mergeInput").setInputFiles("public/samples/welcome.pdf");
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) === 13, null, { timeout: 30000 });
  await page.locator("#viewer .page canvas").first().waitFor({ state: "visible", timeout: 30000 });
  console.log("Browser errors after merge:", pageErrors.length);

  // Create a real free-text annotation, commit it, save, then reopen the saved PDF.
  await page.locator('.tool[data-tool="freetext"]').click();
  await page.locator("#editorBar").waitFor({ state: "visible", timeout: 10000 });
  const firstCanvas = page.locator("#viewer .page canvas").first();
  const canvasBox = await firstCanvas.boundingBox();
  assert(canvasBox, "First PDF page canvas has no visible bounds");
  await page.mouse.click(canvasBox.x + Math.min(130, canvasBox.width / 3), canvasBox.y + Math.min(140, canvasBox.height / 3));
  const freeTextInput = page.locator('.annotationEditorLayer [contenteditable="true"]').first();
  await freeTextInput.waitFor({ state: "visible", timeout: 15000 });
  await freeTextInput.fill("PULSEGRID ANNOTATION TEST");
  await page.locator("#btnEditorDone").click();
  await page.waitForFunction(() => {
    const layers = [...document.querySelectorAll(".annotationEditorLayer, .annotationLayer")];
    return layers.some(layer => layer.textContent?.includes("PULSEGRID ANNOTATION TEST"));
  }, null, { timeout: 15000 });
  await page.evaluate(() => {
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async () => { throw new Error("smoke-test fallback to browser download"); }
    });
  });
  const downloadPromise = page.waitForEvent("download", { timeout: 30000 }).catch(() => null);
  await page.locator("#btnSave").click();
  await page.waitForFunction(() => {
    const app = document.querySelector("#app");
    const messages = document.querySelector("#toasts")?.textContent || "";
    return app?.dataset.dirty === "false" || messages.includes("Could not save:");
  }, null, { timeout: 30000 });
  const saveMessages = await page.locator("#toasts").innerText();
  console.log("ANNOTATION_SAVE_TOASTS:", saveMessages);
  const download = await downloadPromise;
  assert(download, "Saving the annotated PDF did not trigger a download");
  const path = await download.path();
  assert(path, "PDF save did not produce a downloadable file");
  const bytes = fs.readFileSync(path);
  assert.equal(bytes.subarray(0, 5).toString("ascii"), "%PDF-", "Export is not a PDF");

  await page.locator("#fileInput").setInputFiles(path);
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) === 13, null, { timeout: 30000 });
  await page.waitForFunction(() => {
    const layers = [...document.querySelectorAll(".annotationEditorLayer, .annotationLayer")];
    return layers.some(layer => layer.textContent?.includes("PULSEGRID ANNOTATION TEST"));
  }, null, { timeout: 30000 });
  console.log("Browser errors after annotation save/reopen:", pageErrors.length);

  // A write that completes after a newer edit must not clear the dirty indicator.
  await page.evaluate(() => {
    const app = window.leafline;
    app.setDirty(true);
    let releaseWrite;
    let startedWrite;
    const started = new Promise(resolve => { startedWrite = resolve; });
    const gate = new Promise(resolve => { releaseWrite = resolve; });
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async () => ({
        name: "delayed-save.pdf",
        createWritable: async () => ({
          write: async () => { startedWrite(); await gate; },
          close: async () => {}
        })
      })
    });
    window.__saveRace = { started, releaseWrite, save: app.save(false) };
  });
  await page.evaluate(() => window.__saveRace.started);
  await page.evaluate(() => window.leafline.setDirty(true));
  await page.evaluate(() => window.__saveRace.releaseWrite());
  await page.evaluate(() => window.__saveRace.save);
  assert.equal(await page.locator("#app").getAttribute("data-dirty"), "true",
    "a newer edit during a pending save must remain marked dirty");

  // A delayed file read must hold the same operation lock and reject concurrent saves.
  await page.evaluate(async () => {
    const response = await fetch("public/samples/welcome.pdf");
    const bytes = await response.arrayBuffer();
    const file = new File([bytes], "delayed-open.pdf", { type: "application/pdf" });
    let releaseRead;
    let startedRead;
    const started = new Promise(resolve => { startedRead = resolve; });
    const gate = new Promise(resolve => { releaseRead = resolve; });
    file.arrayBuffer = async () => { startedRead(); await gate; return bytes; };
    window.leafline.setDirty(false);
    window.__openRace = { started, releaseRead, open: window.leafline.openFile(file) };
  });
  await page.evaluate(() => window.__openRace.started);
  assert.equal(await page.evaluate(() => window.leafline.busy), true,
    "opening a replacement document must hold the operation lock during file reading");
  await page.evaluate(() => window.leafline.save());
  await page.evaluate(() => window.__openRace.releaseRead());
  await page.evaluate(() => window.__openRace.open);
  assert.equal(await page.evaluate(() => window.leafline.busy), false,
    "opening a replacement document must release the operation lock after loading");
  await page.waitForFunction(() => Number(document.querySelector("#pageCount")?.textContent || 0) === 7, null, { timeout: 30000 });

  console.log("Browser errors after export:", pageErrors.length);
  assert.deepEqual(pageErrors, [], "PDF editor raised browser errors: " + pageErrors.join("; "));
  assert.deepEqual(consoleErrors, [], "PDF editor logged console errors: " + consoleErrors.join("; "));
  assert.deepEqual(failedRequests, [], "PDF editor had failed requests: " + JSON.stringify(failedRequests));
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, "Mobile layout has horizontal page overflow");
  assert.deepEqual(externalRequests, [], "Local PDF open/save unexpectedly contacted an external origin: " + externalRequests.join(", "));
  console.log("DIAGNOSTICS:", JSON.stringify({ pageErrors, consoleErrors, failedRequests }));
  console.log("PASS: local PDF open/render, rotate, extract, delete, merge, free-text annotation save/reopen, mobile layout, zero browser errors, and no external requests");
} finally {
  await browser.close();
}
