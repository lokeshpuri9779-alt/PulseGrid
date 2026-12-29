import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../file-tools.html", import.meta.url), "utf8");
const match = html.match(/const libraryUrls\s*=\s*\{([\s\S]*?)\};/);
assert.ok(match, "file-tools.html must expose its pinned library URL map");

const urls = [...match[1].matchAll(/["\'](https:\/\/[^"\']+\.js)["\']/g)].map(item => item[1]);
const workerMatch = html.match(/pdfjsLib\.GlobalWorkerOptions\.workerSrc\s*=\s*["\'](https:\/\/[^"\']+\.js)["\']/);
assert.ok(workerMatch, "PDF.js worker URL must be explicitly configured and monitored");
urls.push(workerMatch[1]);
const pdfLibraryMatch = match[1].match(/pdfjsLib\s*:\s*["\']https:\/\/[^"\']*pdf\.js\/(\d+\.\d+\.\d+)\//);
const workerVersionMatch = workerMatch[1].match(/pdf\.js\/(\d+\.\d+\.\d+)\//);
assert.ok(pdfLibraryMatch && workerVersionMatch, "PDF.js library and worker versions must be detectable");
assert.equal(workerVersionMatch[1], pdfLibraryMatch[1], "PDF.js worker and main library must use the same version");
assert.ok(urls.length >= 7, `expected at least six libraries plus the PDF.js worker, found ${urls.length}`);
for (const url of urls) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, "https:", `dependency must use HTTPS: ${url}`);
  assert.ok(/@\d+\.\d+\.\d+/.test(parsed.pathname) || /\/\d+\.\d+\.\d+\//.test(parsed.pathname),
    `dependency URL should pin an explicit version: ${url}`);
}

const results = await Promise.all(urls.map(async url => {
  let response = await fetch(url, {
    method: "HEAD",
    redirect: "follow",
    headers: { "user-agent": "PulseGrid-dependency-health/1.0" },
    signal: AbortSignal.timeout(20000)
  });
  if (response.status === 405 || response.status === 501) {
    response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "user-agent": "PulseGrid-dependency-health/1.0", range: "bytes=0-0" },
      signal: AbortSignal.timeout(20000)
    });
  }
  assert.ok(response.ok, `dependency returned HTTP ${response.status}: ${url}`);
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  assert.ok(/javascript|ecmascript|octet-stream/.test(contentType),
    `unexpected content type for ${url}: ${contentType || "missing"}`);
  return {
    requested: url,
    finalUrl: response.url,
    status: response.status,
    contentType: contentType || "not supplied"
  };
}));

console.log(JSON.stringify({
  checkedAt: new Date().toISOString(),
  dependencyCount: results.length,
  results
}, null, 2));
