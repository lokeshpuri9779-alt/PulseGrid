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

await new Promise(resolve => server.listen(4180, "127.0.0.1", resolve));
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
  await page.goto("http://127.0.0.1:4180/in-hand-salary-calculator.html", { waitUntil: "domcontentloaded" });
  await page.locator("#gross").fill("1275000");
  await page.locator("#calculate").click();
  await page.locator("#resultCard").waitFor({ state: "visible" });
  assert.match(await page.locator("#monthlyTakeHome").innerText(), /1,06,250/);
  assert.match(await page.locator("#annualTaxOut").innerText(), /₹0/);

  await page.locator("#resident").selectOption("no");
  await page.locator("#calculate").click();
  assert.match(await page.locator("#annualTaxOut").innerText(), /₹62,400/);
  assert.deepEqual(errors, [], "browser page errors were reported");
  console.log(JSON.stringify({ test: "salary calculator browser smoke", residentMonthlyNet: "₹1,06,250", nonResidentAnnualTax: "₹62,400", pageErrors: errors.length }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
