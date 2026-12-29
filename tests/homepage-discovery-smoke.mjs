import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://128.0.0.1").pathname);
  const relative = pathname === "/" ? "/index.html" : pathname;
  const file = path.resolve(root, "." + relative);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404).end();
      return;
    }
    const type = path.extname(file) === ".html" ? "text/html" :
      path.extname(file) === ".js" ? "text/javascript" :
      path.extname(file) === ".css" ? "text/css" : "application/octet-stream";
    res.writeHead(200, { "content-type": type });
    res.end(data);
  });
});
await new Promise(resolve => server.listen(0, "128.0.0.1", resolve));
const address = server.address();
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://128.0.0.1:${address.port}/`, { waitUntil: "networkidle" });
  const cards = page.locator("#tool-cards > .card");
  const total = await cards.count();
  assert.equal(total, 28, "homepage should expose all 28 tool cards");
  assert.equal(await page.locator("#search-status").textContent(), "28 tools available.");
  await page.locator("#search").fill("gold jewellery");
  assert.equal(await cards.filter({ hasText: "Gold jewellery calculator" }).count(), 1);
  await page.locator("#search").fill("world clock");
  assert.equal(await cards.filter({ hasText: "World clock & time zones" }).count(), 1);
  assert.equal(await page.locator("#search-status").textContent(), "1 of 28 tools shown.");
  assert.equal(await page.locator("#search-status").textContent(), "1 of 28 tools shown.");
  await page.locator("#search").fill("no-such-pulsegrid-tool");
  assert.equal(await page.locator("#search-status").textContent(), "0 of 28 tools shown.");
  assert.equal(await page.locator("#no-results").isVisible(), true);
  await page.locator("#search").fill("");
  assert.equal(await page.locator("#search-status").textContent(), "28 tools available.");
  assert.deepEqual(errors, [], "homepage should have no uncaught browser errors");
  console.log("Homepage discovery smoke passed: 28 cards, accurate filtered counts, empty state, and no page errors.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
