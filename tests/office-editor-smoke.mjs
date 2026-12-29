import { chromium } from "playwright";
import JSZip from "jszip";
import fs from "node:fs";
import assert from "node:assert/strict";

const TARGET = process.env.OFFICE_EDITOR_URL || "https://lokeshpuri9779-alt.github.io/PulseGrid/office-editor-experiment.html";
const timeout = 90000;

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
    "xl/worksheets/sheet1.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>PulseGrid XLSX smoke test</t></is></c></row></sheetData></worksheet>'
  });
}
async function pptxFixture() {
  return makeZip({
    "[Content_Types].xml": contentTypes('<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'),
    "_rels/.rels": rootRels("ppt/presentation.xml", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"),
    "ppt/presentation.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>',
    "ppt/_rels/presentation.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>',
    "ppt/slides/slide1.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>PulseGrid PPTX smoke test</a:t></a:r><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>'
  });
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
  page.on("pageerror", error => console.error("PAGE_ERROR:", error.message));
  const response = await page.goto(TARGET, { waitUntil: "domcontentloaded", timeout });
  assert(response && response.ok(), "Editor page returned " + (response && response.status()));
  assert.equal(await page.locator("#office-engine-script").getAttribute("integrity"), "sha384-j7C9dI4x+dLIjgKUb8dc5JKOA8z6AxFUoePXRtorjjV1Mty8HpzYLCliiPkZPDrK", "pinned CDN integrity hash changed");
  assert.equal(await page.locator("#office-engine-script").getAttribute("crossorigin"), "anonymous");
  await page.getByText("Editor ready.", { exact: false }).waitFor({ state: "visible", timeout });
  console.log("PASS: SRI-protected pinned editor library loads and registers office-viewer");
  await page.locator("#viewer").evaluate(el => el.setAttribute("headless", ""));
  await page.waitForFunction(() => typeof document.getElementById("viewer")?.controller?.save === "function", null, { timeout });

  for (const fixture of fixtures) {
    const status = page.locator("#status");
    await page.locator("#office-file").setInputFiles({
      name: fixture.name,
      mimeType: fixture.type,
      buffer: fixture.data
    });
    try {
      await status.filter({ hasText: "Opened locally:" }).waitFor({ state: "visible", timeout });
      console.log("PASS: " + fixture.name + " opens and emits the editor load event");
      const downloadPromise = page.waitForEvent("download", { timeout });
      await page.evaluate(() => document.getElementById("viewer").controller.save());
      const download = await downloadPromise;
      const outputPath = await download.path();
      assert(outputPath, "Editor did not produce a downloadable file for " + fixture.name);
      const savedZip = await JSZip.loadAsync(fs.readFileSync(outputPath));
      assert(savedZip.file(fixture.part), "Saved Office package is missing " + fixture.part);
      const savedXml = await savedZip.file(fixture.part).async("string");
      assert(savedXml.includes(fixture.marker), "Saved Office package lost its expected marker: " + fixture.marker);
      console.log("PASS: " + fixture.name + " saves as a readable Office ZIP with its core content preserved");
    } catch (error) {
      failures++;
      console.error("FAIL: " + fixture.name + " did not open. Current status: " + await status.textContent());
      await page.screenshot({ path: "office-editor-" + fixture.name + ".png", fullPage: true }).catch(() => {});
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
