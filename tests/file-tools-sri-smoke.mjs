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
    const expected = ["PDFLib", "pdfjsLib", "mammoth", "docx", "XLSX", "JSZip"];
    for (const name of expected) {
      await window.pulseGridLoadLibrary(name);
      if (!window[name]) throw new Error(name + " did not register its browser global");
    }

    // PDF: generate with pdf-lib, then parse using the separately SRI-verified PDF.js worker.
    await window.pulseGridPreparePdfWorker();
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc.startsWith("blob:")) throw new Error("PDF worker was not installed from its integrity-verified blob");
    const pdf = await PDFLib.PDFDocument.create();
    pdf.addPage([200, 200]);
    const pdfBytes = await pdf.save();
    const parsedPdf = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
    const pdfPages = parsedPdf.numPages;
    await parsedPdf.destroy();
    if (pdfPages !== 1) throw new Error("Generated PDF did not parse as exactly one page");

    // DOCX: create a real document with docx, then extract its text with Mammoth.
    const generatedDocx = new docx.Document({
      sections: [{ children: [new docx.Paragraph({ children: [new docx.TextRun("PulseGrid DOCX round trip")] })] }]
    });
    const docxBlob = await docx.Packer.toBlob(generatedDocx);
    const docxBuffer = await docxBlob.arrayBuffer();
    const extracted = await mammoth.extractRawText({ arrayBuffer: docxBuffer });
    if (!extracted.value.includes("PulseGrid DOCX round trip")) throw new Error("DOCX generation/import round trip lost its text");

    // XLSX: write a workbook, reload it, and verify a cell value.
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([["PulseGrid", "Value"], ["SRI", 42]]);
    XLSX.utils.book_append_sheet(workbook, sheet, "Smoke");
    const workbookBytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const reloadedWorkbook = XLSX.read(workbookBytes, { type: "array" });
    const cellValue = reloadedWorkbook.Sheets.Smoke.B2.v;
    if (cellValue !== 42) throw new Error("XLSX write/read round trip returned " + cellValue);

    // JSZip: verify browser-side archive creation and extraction.
    const archive = new JSZip();
    archive.file("smoke.txt", "PulseGrid JSZip round trip");
    const archiveBytes = await archive.generateAsync({ type: "uint8array" });
    const reopenedArchive = await JSZip.loadAsync(archiveBytes);
    const archiveText = await reopenedArchive.file("smoke.txt").async("string");
    if (archiveText !== "PulseGrid JSZip round trip") throw new Error("JSZip archive round trip failed");

    return {
      loadedLibraries: expected,
      pdfPages,
      docxText: extracted.value.trim(),
      xlsxCell: cellValue,
      zipText: archiveText,
      workerVerified: true
    };
  });
  assert.equal(result.pdfPages, 1);
  assert.equal(result.xlsxCell, 42);
  assert.equal(result.docxText, "PulseGrid DOCX round trip");
  assert.equal(result.zipText, "PulseGrid JSZip round trip");
  assert.equal(result.loadedLibraries.length, 6);
  assert.deepEqual(failures, [], "browser raised page errors: " + failures.join("; "));
  console.log("PASS: SRI-protected PDF, PDF.js worker, DOCX generation/Mammoth extraction, XLSX read/write and JSZip archive round trips.");
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
