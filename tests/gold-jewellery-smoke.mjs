import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const file = path.resolve(root, "." + pathname);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end("Forbidden"); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

await new Promise(resolve => server.listen(4181, "127.0.0.1", resolve));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") return route.continue();
    return route.abort();
  });
  await page.goto("http://127.0.0.1:4181/gold-jewellery-calculator.html", { waitUntil: "domcontentloaded" });
  await page.locator("#rate").fill("11426.6");
  await page.locator("#weight").fill("10");
  await page.locator("#makingMode").selectOption("percent");
  await page.locator("#makingRate").fill("10");
  await page.locator("#wastage").fill("2");
  await page.locator("#gstRate").fill("3");
  await page.locator("#calculate").click();
  await page.locator("#resultCard").waitFor({ state: "visible" });
  assert.match(await page.locator("#goldValueOut").innerText(), /1,14,266\.00/);
  assert.match(await page.locator("#totalOut").innerText(), /1,31,817\.26/);

  await page.locator("#rate").fill("10000");
  assert.equal(await page.locator("#resultCard").isVisible(), false, "editing an input hides the previous estimate");
  await page.locator("#weight").fill("5");
  await page.locator("#makingMode").selectOption("perGram");
  await page.locator("#makingRate").fill("400");
  await page.locator("#wastage").fill("0");
  await page.locator("#other").fill("1000");
  await page.locator("#discount").fill("0");
  await page.locator("#gstRate").fill("3");
  await page.locator("#calculate").click();
  assert.match(await page.locator("#totalOut").innerText(), /54,590\.00/);
  assert.deepEqual(errors, [], "browser page errors were reported");
  console.log(JSON.stringify({ test: "gold jewellery calculator browser smoke", firstBill: "₹1,31,817.26", perGramMakingBill: "₹54,590.00", pageErrors: errors.length }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
