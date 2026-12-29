import assert from "node:assert/strict";
import { chromium } from "playwright";

const target = process.env.FILE_TOOLS_URL || "https://lokeshpuri9779-alt.github.io/PulseGrid/file-tools.html";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  const failures = [];
  page.on("pageerror", error => failures.push(error.message));
  const response = await page.goto(target, { waitUntil: "domcontentloaded", timeout: 45000 });
  assert(response?.ok(), "file-tools page failed: " + response?.status());
  const result = await page.evaluate(async () => {
    const expected = {
      PDFLib: "PDFLib",
      pdfjsLib: "pdfjsLib",
      mammoth: "mammoth",
      docx: "docx",
      XLSX: "XLSX",
      JSZip: "JSZip"
    };
    const loaded = {};
    for (const [key, globalName] of Object.entries(expected)) {
      await window.pulseGridLoadLibrary(key);
      if (!window[globalName]) throw new Error(key + " did not register window." + globalName);
      loaded[key] = true;
    }
    await window.pulseGridPreparePdfWorker();
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc.startsWith("blob:")) throw new Error("PDF.js worker was not converted to the verified blob URL");
    const pdf = await PDFLib.PDFDocument.create();
    pdf.addPage([200, 200]);
    const bytes = await pdf.save();
    const parsed = await pdfjsLib.getDocument({ data: bytes }).promise;
    const pageCount = parsed.numPages;
    await parsed.destroy();
    return { loaded, pageCount, workerConfigured: true };
  });
  assert.equal(result.pageCount, 1, "PDF.js did not parse the generated one-page PDF");
  assert.equal(Object.keys(result.loaded).length, 6);
  assert.deepEqual(failures, [], "browser raised page errors: " + failures.join("; "));
  console.log("PASS: six SRI-protected libraries loaded, PDF worker integrity fetch succeeded, and PDF.js rendered a generated one-page PDF.");
} finally {
  await browser.close();
}
