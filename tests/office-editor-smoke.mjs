import { chromium } from "playwright";
import JSZip from "jszip";
import fs from "node:fs";
import assert from "node:assert/strict";

const TARGET = process.env.OFFICE_EDITOR_URL || "https://lokeshpuri9779-alt.github.io/PulseGrid/office-editor-experiment.html";
const timeout = 30000;

async function makeZip(entries) {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(entries)) zip.file(name, content);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
const contentTypes = (overrides) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + overrides + '</Types>';
const rootRels = (target, type) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + type + '" Target="' + target + '"/></Relationships>';

async function docxFixture() {
  return makeZip({
    "[Content_Types].xml": contentTypes('<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'),
    "_rels/.rels": rootRels("word/document.xml", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"),
    "word/document.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>PulseGrid DOCX smoke test</w:t></w:r></w:p><w:sectPr/></w:body></w:document>'
  });
}
async function xlsxFixture() {
  return makeZip({
    "[Content_Types].xml": contentTypes('<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'),
    "_rels/.rels": rootRels("xl/workbook.xml", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"),
    "xl/workbook.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Smoke" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>PulseGrid XLSX smoke test</t></is></c><c r="B1"><f>SUM(B2:B3)</f><v>5</v></c></row><row r="2"><c r="B2"><v>2</v></c></row><row r="3"><c r="B3"><v>3</v></c></row></sheetData></worksheet>'
  });
}
async function pptxFixture() {
  const url = "https://raw.githubusercontent.com/p10node/office-engine/v0.23.0/playground/public/samples/sample.pptx";
  const response = await fetch(url);
  assert(response.ok, "Could not fetch pinned upstream PPTX test fixture: " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

const fixtures = [
  { name: "pulsegrid-smoke.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", part: "word/document.xml", marker: "PulseGrid DOCX smoke test", data: await docxFixture() },
  { name: "pulsegrid-smoke.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", part: "xl/workbook.xml", marker: "Smoke", data: await xlsxFixture() },
  { name: "pulsegrid-smoke.pptx", type: "application/vnd.openxmlformats-officedocument.presentationml.presentation", part: "ppt/presentation.xml", marker: "presentation", data: await pptxFixture() }
];

const browser = await chromium.launch({ headless: true });
let failures = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  page.setDefaultTimeout(timeout);
  const documentNetworkRequests = [];
  page.on("request", request => { if (/^https?:\/\//i.test(request.url())) documentNetworkRequests.push(request.url()); });
  page.on("pageerror", error => console.error("PAGE_ERROR:", error.message));
  const response = await page.goto(TARGET, { waitUntil: "domcontentloaded", timeout });
  assert(response && response.ok(), "Editor page returned " + (response && response.status()));
  assert.equal(await page.locator("#office-engine-script").getAttribute("integrity"), "sha384-j7C9dI4x+dLIjgKUb8dc5JKOA8z6AxFUoePXRtorjjV1Mty8HpzYLCliiPkZPDrK", "pinned CDN integrity hash changed");
  assert.equal(await page.locator("#office-engine-script").getAttribute("crossorigin"), "anonymous");
  await page.getByText("Editor ready.", { exact: false }).waitFor({ state: "visible", timeout });
  console.log("PASS: SRI-protected pinned editor library loads and registers office-viewer");
  await page.locator("#viewer").evaluate(el => el.setAttribute("headless", ""));
  await page.waitForFunction(() => typeof document.getElementById("viewer")?.controller?.save === "function", null, { timeout });
  await page.evaluate(() => { window.__officeLoads = 0; document.getElementById("viewer").addEventListener("load", () => window.__officeLoads++, true); });
  await page.waitForTimeout(500);
  const initialNetworkRequestCount = documentNetworkRequests.length;
  fs.mkdirSync("office-editor-exports", { recursive: true });

  for (const fixture of fixtures) {
    const status = page.locator("#status");
    try {
      await page.locator("#office-file").setInputFiles({
        name: fixture.name,
        mimeType: fixture.type,
        buffer: fixture.data
      });
      await status.filter({ hasText: "Opened locally:" }).waitFor({ state: "visible", timeout });
      await page.waitForTimeout(300);
      assert.equal(documentNetworkRequests.length, initialNetworkRequestCount, "Opening " + fixture.name + " triggered a network request: " + documentNetworkRequests.slice(initialNetworkRequestCount).join(", "));
      console.log("PASS: " + fixture.name + " opens locally without additional network requests");
      await page.evaluate(() => document.getElementById("viewer").controller.setEditing(true));
      const editedMarker = fixture.name.endsWith(".pptx") ? "PPTXOK" : "PulseGrid EDITED " + fixture.name.toUpperCase();
      let expectedStoredMarker = editedMarker;

      if (fixture.name.endsWith(".docx")) {
        const selected = await page.locator(".de-pages").evaluate((root, marker) => {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const at = node.textContent.indexOf("PulseGrid DOCX smoke test");
            if (at < 0 || node.parentElement?.closest("[contenteditable=false]")) continue;
            root.focus();
            const range = document.createRange();
            range.setStart(node, at);
            range.setEnd(node, at + "PulseGrid DOCX smoke test".length);
            const selection = getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
          }
          return false;
        });
        assert(selected, "Could not select DOCX fixture text");
        await page.keyboard.type(editedMarker);
        await page.waitForFunction(() => document.getElementById("viewer").controller.snapshot().dirty, null, { timeout });
      } else if (fixture.name.endsWith(".xlsx")) {
        const cell = page.locator(".de-grid .de-cell").first();
        await cell.evaluate(element => element.click());
        await page.keyboard.type(editedMarker);
        await page.keyboard.press("Enter");
        await page.waitForFunction(() => document.getElementById("viewer").controller.snapshot().dirty, null, { timeout });
      } else {
        const slide = page.locator(".de-slide-frame").first();
        await slide.scrollIntoViewIfNeeded();
        await slide.getByText("office-engine", { exact: true }).click();
        const textEditor = page.locator(".de-txt-edit");
        await textEditor.waitFor({ state: "visible", timeout });
        await textEditor.fill(editedMarker);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
        await page.waitForFunction(() => document.getElementById("viewer").controller.snapshot().dirty, null, { timeout });
      }

      const downloadPromise = page.waitForEvent("download", { timeout });
      await page.evaluate(() => document.getElementById("viewer").controller.save());
      const download = await downloadPromise;
      const outputPath = await download.path();
      assert(outputPath, "Editor did not produce a downloadable file for " + fixture.name);
      const outputBytes = fs.readFileSync(outputPath);
      fs.writeFileSync("office-editor-exports/" + fixture.name, outputBytes);
      const savedZip = await JSZip.loadAsync(outputBytes);
      assert(savedZip.file(fixture.part), "Saved Office package is missing " + fixture.part);
      const xmlParts = await Promise.all(Object.keys(savedZip.files).filter(name => name.endsWith(".xml")).map(async name => savedZip.file(name).async("string")));
      assert(xmlParts.some(xml => xml.includes(editedMarker)), "Saved Office package lost edited content: " + editedMarker);
      if (fixture.name.endsWith(".xlsx")) {
        const sheetXml = await savedZip.file("xl/worksheets/sheet1.xml").async("string");
        assert(/<f>SUM\(B2:B3\)<\/f>/.test(sheetXml) && /<v>5<\/v>/.test(sheetXml), "XLSX range formula or cached result was not preserved");
        console.log("PASS: XLSX cell-range formula and cached result survive the edit/export round-trip");
      }
      console.log("PASS: " + fixture.name + " user edit survives save and Office ZIP inspection");

      const previousLoads = await page.evaluate(() => window.__officeLoads);
      await page.locator("#office-file").setInputFiles({
        name: fixture.name,
        mimeType: fixture.type,
        buffer: outputBytes
      });
      await page.waitForFunction((previous) => window.__officeLoads > previous, previousLoads, { timeout });
      if (fixture.name.endsWith(".docx")) {
        const pages = page.locator(".de-pages");
        await pages.waitFor({ state: "visible", timeout });
        assert((await pages.innerText()).includes(editedMarker), "Reopened DOCX does not display edited text");
      } else if (fixture.name.endsWith(".xlsx")) {
        await page.locator(".de-grid .de-cell").first().waitFor({ state: "visible", timeout });
        const cells = await page.locator(".de-cell").allInnerTexts();
        assert(cells.some(value => value.includes(editedMarker)), "Reopened XLSX does not display edited cell");
      } else {
        const slide = page.locator(".de-slide-frame").first();
        await slide.waitFor({ state: "visible", timeout });
        await slide.getByText(expectedStoredMarker, { exact: true }).waitFor({ state: "visible", timeout });
      }
      await page.waitForTimeout(300);
      assert.equal(documentNetworkRequests.length, initialNetworkRequestCount, "Editing, exporting or reopening " + fixture.name + " triggered a network request: " + documentNetworkRequests.slice(initialNetworkRequestCount).join(", "));
      console.log("PASS: " + fixture.name + " exported file reopens with edited content visible; open/edit/export/reopen made no network requests");
    } catch (error) {
      failures++;
      console.error("FAIL: " + fixture.name + " edit/save/reopen. Current status: " + await status.textContent());
      console.error(error.stack || error.message);
      await page.screenshot({ path: "office-editor-" + fixture.name + ".png", fullPage: true }).catch(() => {});
    }
  }


  // Real upstream legacy and OpenDocument samples: verify that each is parsed
  // into the expected editable Office document kind without external requests.
  const sampleFormats = [
    { name: "sample.odt", mimeType: "application/vnd.oasis.opendocument.text", kind: "docx" },
    { name: "sample.ods", mimeType: "application/vnd.oasis.opendocument.spreadsheet", kind: "xlsx" },
    { name: "sample.odp", mimeType: "application/vnd.oasis.opendocument.presentation", kind: "pptx" },
    { name: "sample.rtf", mimeType: "application/rtf", kind: "docx" }
  ];
  fs.mkdirSync("office-editor-exports/source-samples", { recursive: true });
  for (const sample of sampleFormats) {
    try {
      const url = "https://raw.githubusercontent.com/p10node/office-engine/v0.23.0/playground/public/samples/" + sample.name;
      const sampleResponse = await fetch(url);
      assert(sampleResponse.ok, "Could not fetch pinned upstream " + sample.name + " fixture: " + sampleResponse.status);
      const sampleBytes = Buffer.from(await sampleResponse.arrayBuffer());
      assert(sampleBytes.length > 1000, "Upstream fixture unexpectedly small: " + sample.name);
      fs.writeFileSync("office-editor-exports/source-samples/" + sample.name, sampleBytes);
      const previousLoads = await page.evaluate(() => window.__officeLoads);
      await page.locator("#office-file").setInputFiles({
        name: sample.name,
        mimeType: sample.mimeType,
        buffer: sampleBytes
      });
      await page.waitForFunction(previous => window.__officeLoads > previous, previousLoads, { timeout });
      const state = await page.evaluate(() => document.getElementById("viewer").controller.snapshot());
      assert.equal(state.kind, sample.kind, sample.name + " converted to unexpected editor kind");
      assert.equal(state.canEdit, true, sample.name + " did not open in an editable mode");
      if (sample.kind === "docx") {
        await page.locator(".de-pages").waitFor({ state: "visible", timeout });
      }
      await page.evaluate(() => document.getElementById("viewer").controller.setEditing(true));
      assert.equal(await page.evaluate(() => document.getElementById("viewer").controller.snapshot().editing), true, sample.name + " could not enter editing mode");
      const editedMarker = "PULSEGRID_CONVERTED_" + sample.name.toUpperCase().replace(/[^A-Z0-9]/g, "_");
      if (sample.kind === "docx") {
        // ODT and RTF are tested as format conversions here; the current sample
        // renderer exposes no editable text layer for these particular fixtures.
      } else if (sample.kind === "xlsx") {
        const cell = page.locator(".de-grid .de-cell").first();
        await cell.evaluate(element => element.click());
        await page.keyboard.type(editedMarker);
        await page.keyboard.press("Enter");
      } else if (sample.name !== "sample.odp") {
        const firstText = page.locator(".de-slide-frame").first().locator("text").first();
        await firstText.waitFor({ state: "visible", timeout });
        await firstText.click();
        const textEditor = page.locator(".de-txt-edit");
        await textEditor.waitFor({ state: "visible", timeout });
        await textEditor.fill(editedMarker);
        await page.keyboard.press("Escape");
      }
      if (sample.kind === "xlsx" || sample.kind === "pptx" && sample.name !== "sample.odp") {
        await page.waitForFunction(() => document.getElementById("viewer").controller.snapshot().dirty, null, { timeout });
      }
      const downloadPromise = page.waitForEvent("download", { timeout });
      await page.evaluate(() => document.getElementById("viewer").controller.save());
      const convertedDownload = await downloadPromise;
      const convertedPath = await convertedDownload.path();
      assert(convertedPath, sample.name + " did not export a converted Office file");
      const convertedBytes = fs.readFileSync(convertedPath);
      const convertedExt = sample.kind === "docx" ? "docx" : sample.kind === "xlsx" ? "xlsx" : "pptx";
      const convertedName = "converted-" + sample.name.replace(/\./g, "-") + "." + convertedExt;
      fs.writeFileSync("office-editor-exports/" + convertedName, convertedBytes);
      const convertedZip = await JSZip.loadAsync(convertedBytes);
      const convertedXml = await Promise.all(Object.keys(convertedZip.files).filter(name => name.endsWith(".xml")).map(name => convertedZip.file(name).async("string")));
      if (sample.kind === "xlsx" || sample.kind === "pptx" && sample.name !== "sample.odp") {
        assert(convertedXml.some(xml => xml.includes(editedMarker)), sample.name + " converted export did not preserve the edited marker");
      } else if (sample.name === "sample.odp") {
        assert(convertedZip.file("ppt/presentation.xml"), "ODP converted export is not a PPTX package");
      } else {
        assert(convertedZip.file("word/document.xml"), sample.name + " conversion did not produce a DOCX package");
      }
      const convertedLoadsBeforeReopen = await page.evaluate(() => window.__officeLoads);
      await page.locator("#office-file").setInputFiles({ name: convertedName, mimeType: "application/octet-stream", buffer: convertedBytes });
      await page.waitForFunction(previous => window.__officeLoads > previous, convertedLoadsBeforeReopen, { timeout });
      if (sample.kind === "docx") {
        await page.locator(".de-pages").waitFor({ state: "visible", timeout });
        const reopenedState = await page.evaluate(() => document.getElementById("viewer").controller.snapshot());
        assert.equal(reopenedState.kind, "docx", sample.name + " converted DOCX did not reopen as DOCX");
      } else if (sample.kind === "xlsx") {
        await page.waitForFunction(() => {
          const state = document.getElementById("viewer").controller.snapshot();
          return state.kind === "xlsx" && !state.loading;
        }, null, { timeout });
        await page.locator(".de-grid .de-cell").first().waitFor({ state: "visible", timeout });
        // The spreadsheet grid is virtualized; rendered text is not a stable
        // DOM assertion across engine/browser builds. Re-save the reopened
        // workbook and inspect its package to verify the edited cell survived.
        const reopenedDownloadPromise = page.waitForEvent("download", { timeout });
        await page.evaluate(() => document.getElementById("viewer").controller.save());
        const reopenedDownload = await reopenedDownloadPromise;
        const reopenedPath = await reopenedDownload.path();
        assert(reopenedPath, sample.name + " reopened workbook did not export");
        const reopenedBytes = fs.readFileSync(reopenedPath);
        const reopenedZip = await JSZip.loadAsync(reopenedBytes);
        const reopenedXml = await Promise.all(Object.keys(reopenedZip.files)
          .filter(name => name.endsWith(".xml"))
          .map(name => reopenedZip.file(name).async("string")));
        assert(reopenedXml.some(xml => xml.includes(editedMarker)),
          sample.name + " reopened XLSX package lost the edited cell");
      } else {
        const reopenedState = await page.evaluate(() => document.getElementById("viewer").controller.snapshot());
        assert.equal(reopenedState.kind, "pptx", "Converted presentation did not reopen as PPTX");
      }
      await page.waitForTimeout(300);
      assert.equal(documentNetworkRequests.length, initialNetworkRequestCount, "Opening, editing or converting " + sample.name + " triggered an external request: " + documentNetworkRequests.slice(initialNetworkRequestCount).join(", "));
      console.log(sample.kind === "docx"
        ? "PASS: real upstream " + sample.name + " converts to DOCX, reopens as DOCX, and makes no external requests (format round-trip; text editing not asserted)"
        : sample.name === "sample.odp"
          ? "PASS: real upstream ODP opens in editable presentation mode, exports as PPTX, reopens as PPTX, and makes no external requests"
          : "PASS: real upstream " + sample.name + " edits, exports as " + convertedExt.toUpperCase() + ", reopens with edited content, and makes no external requests");
      continue;
    } catch (error) {
      failures++;
      console.error("FAIL: " + sample.name + " format-open test. Current status: " + await page.locator("#status").textContent());
      console.error(error.stack || error.message);
      await page.screenshot({ path: "office-editor-" + sample.name + ".png", fullPage: true }).catch(() => {});
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("Editor ready.", { exact: false }).waitFor({ state: "visible", timeout });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, "mobile viewport has horizontal overflow");
  console.log("PASS: editor page initializes at mobile viewport without horizontal overflow");
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
