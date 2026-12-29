import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const cdnjs = [
  ["pdf-lib", "1.17.1", "pdf-lib.min.js"],
  ["pdf.js", "3.11.174", "pdf.min.js"],
  ["pdf.js", "3.11.174", "pdf.worker.min.js"],
  ["mammoth", "1.8.0", "mammoth.browser.min.js"],
  ["xlsx", "0.18.5", "xlsx.full.min.js"],
  ["jszip", "3.10.1", "jszip.min.js"]
];

const results = [];
for (const [library, version, filename] of cdnjs) {
  const endpoint = `https://api.cdnjs.com/libraries/${encodeURIComponent(library)}/${version}?fields=version,sri`;
  const response = await fetch(endpoint, { headers: { "user-agent": "PulseGrid-SRI-verification/1.0" }, signal: AbortSignal.timeout(20000) });
  assert.ok(response.ok, `cdnjs metadata request failed for ${library}@${version}: HTTP ${response.status}`);
  const metadata = await response.json();
  assert.equal(metadata.version, version, `cdnjs returned unexpected version for ${library}`);
  const integrity = metadata.sri?.[filename];
  assert.ok(typeof integrity === "string" && /^sha(?:256|384|512)-[A-Za-z0-9+/]+=*$/.test(integrity),
    `cdnjs did not publish a valid SRI hash for ${library}@${version}/${filename}`);
  results.push({ url: `https://cdnjs.cloudflare.com/ajax/libs/${library}/${version}/${filename}`, integrity, source: endpoint });
}

const unpkgUrl = "https://unpkg.com/docx@8.5.0/build/index.umd.js";
const metadataUrl = "https://unpkg.com/docx@8.5.0/build/?meta";
const response = await fetch(metadataUrl, { headers: { "user-agent": "PulseGrid-SRI-verification/1.0" }, signal: AbortSignal.timeout(20000) });
assert.ok(response.ok, `UNPKG metadata request failed: HTTP ${response.status}`);
const metadata = await response.json();
const file = metadata.files?.find(item => item.path === "/build/index.umd.js");
assert.ok(file && /^sha(?:256|384|512)-[A-Za-z0-9+/]+=*$/.test(file.integrity || ""),
  "UNPKG did not publish a valid integrity hash for docx@8.5.0/build/index.umd.js");
results.push({ url: unpkgUrl, integrity: file.integrity, source: metadataUrl });

const html = await readFile(new URL("../file-tools.html", import.meta.url), "utf8");
const integrityBlock = html.match(/const libraryIntegrity\s*=\s*\{([^}]+)\}/);
assert.ok(integrityBlock, "file-tools.html must define the dynamic library SRI map");
const embedded = Object.fromEntries([...integrityBlock[1].matchAll(/([A-Za-z]+):"((?:sha256|sha384|sha512)-[A-Za-z0-9+/]+=*)"/g)].map(match => [match[1], match[2]]));
const names = ["PDFLib", "pdfjsLib", "mammoth", "docx", "XLSX", "JSZip"];
assert.deepEqual(Object.keys(embedded).sort(), names.sort(), "SRI map must contain exactly one entry for each dynamic library");
const keyByUrl = new Map([
  ["pdf-lib", "PDFLib"], ["pdf.js", "pdfjsLib"], ["mammoth", "mammoth"],
  ["xlsx", "XLSX"], ["jszip", "JSZip"]
]);
for (const result of results) {
  const library = result.url.includes("unpkg.com/docx@") ? "docx" : result.url.split("/ajax/libs/")[1].split("/")[0];
  if (library === "pdf.js" && result.url.endsWith("/pdf.worker.min.js")) {
    assert.equal(html.match(/const workerIntegrity\s*=\s*"([^"]+)"/)?.[1], result.integrity,
      "embedded PDF.js worker SRI must match CDNJS provider metadata");
  } else {
    const key = library === "docx" ? "docx" : keyByUrl.get(library);
    assert.ok(key, `unexpected CDNJS library in SRI metadata: ${library}`);
    assert.equal(embedded[key], result.integrity, `embedded SRI for ${key} must match provider metadata`);
  }
}
console.log(JSON.stringify({ verifiedCount: results.length, embeddedHashesMatched: results.length, results }, null, 2));
