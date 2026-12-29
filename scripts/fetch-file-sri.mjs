import assert from "node:assert/strict";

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

console.log(JSON.stringify({ verifiedCount: results.length, results }, null, 2));
