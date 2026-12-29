import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const file = path.resolve(root, "." + pathname);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, "index.html")) {
    res.writeHead(403).end("Forbidden"); return;
  }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

await new Promise(resolve => server.listen(4179, "127.0.0.1", resolve));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = [];
  const externalRequests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") externalRequests.push(url.href);
  });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") return route.continue();
    return route.abort();
  });
  await page.goto("http://127.0.0.1:4179/file-tools.html", { waitUntil: "domcontentloaded" });
  await page.locator('[data-tab="image"]').click();
  await page.locator("#tab-image").waitFor({ state: "visible" });
  assert.deepEqual(externalRequests, [], "File Tools should not download optional processing libraries on initial page load");

  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 700;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(canvas.width, canvas.height);
    let seed = 20261229;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const value = seed >>> 24;
      image.data[i] = value;
      image.data[i + 1] = (value * 3) % 256;
      image.data[i + 2] = (value * 7) % 256;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator("#imgFile").setInputFiles({
    name: "synthetic-exam-photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(dataUrl, "base64")
  });
  await page.waitForFunction(() => document.querySelector("#preview")?.naturalWidth === 900);
  await page.locator("#imgType").selectOption("image/jpeg");
  await page.locator("#targetKb").fill("100");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#targetCompress").click();
  const download = await downloadPromise;
  const outputPath = await download.path();
  const stat = fs.statSync(outputPath);
  assert.ok(stat.size > 0, "target compressor produced an empty file");
  assert.ok(stat.size <= 100 * 1024, `target size exceeded: ${stat.size} bytes`);
  assert.match(download.suggestedFilename(), /target-100kb\.jpg$/);
  assert.match(await page.locator("#imgOut").innerText(), /Target met:/);
  assert.deepEqual(errors, [], "browser page errors were reported");
  console.log(JSON.stringify({ test: "File Tools target-KB image compression", bytes: stat.size, filename: download.suggestedFilename(), pageErrors: errors.length }));

  await page.goto("http://127.0.0.1:4179/image-compressor.html", { waitUntil: "domcontentloaded" });
  const standaloneData = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 700;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(canvas.width, canvas.height);
    let seed = 20261229;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const value = seed >>> 24;
      image.data[i] = value;
      image.data[i + 1] = (value * 3) % 256;
      image.data[i + 2] = (value * 7) % 256;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator("#imageFile").setInputFiles({
    name: "standalone-photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(standaloneData, "base64")
  });
  await page.waitForFunction(() => document.querySelector("#preview")?.naturalWidth === 900);
  await page.locator("#targetKb").fill("100");
  const standaloneDownloadPromise = page.waitForEvent("download");
  await page.locator("#compress").click();
  const standaloneDownload = await standaloneDownloadPromise;
  const standalonePath = await standaloneDownload.path();
  const standaloneStat = fs.statSync(standalonePath);
  assert.ok(standaloneStat.size > 0, "standalone compressor produced an empty file");
  assert.ok(standaloneStat.size <= 100 * 1024, `standalone target size exceeded: ${standaloneStat.size} bytes`);
  assert.match(standaloneDownload.suggestedFilename(), /-compressed\.jpg$/);
  assert.match(await page.locator("#result").innerText(), /Target met:/);
  assert.deepEqual(errors, [], "browser page errors were reported");
  console.log(JSON.stringify({ test: "standalone image compressor", bytes: standaloneStat.size, filename: standaloneDownload.suggestedFilename(), pageErrors: errors.length }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
