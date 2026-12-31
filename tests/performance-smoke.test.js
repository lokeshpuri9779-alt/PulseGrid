const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => match[1].trim());
const pages = urls.map(url => {
  const pathname = new URL(url).pathname.replace(/^\/PulseGrid\/?/, "") || "index.html";
  return { pathname, html: fs.readFileSync(path.join(root, pathname), "utf8") };
});

test("no parser-blocking external JavaScript is loaded from document heads", () => {
  const failures = [];
  for (const { pathname, html } of pages) {
    const head = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || "";
    for (const match of head.matchAll(/<script\b([^>]*)>/gi)) {
      const attrs = match[1];
      if (/type=["']application\/ld\+json["']/i.test(attrs)) continue;
      if (/\b(?:async|defer)\b/i.test(attrs) || /\btype=["']module["']/i.test(attrs)) continue;
      failures.push(pathname + ": blocking script in head: " + match[0]);
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("homepage keeps advertising asynchronous and app code deferred", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /<script\b(?=[^>]*\basync\b)(?=[^>]*pagead2\.googlesyndication\.com)[^>]*>/i);
  assert.match(html, /<script\b(?=[^>]*\bdefer\b)(?=[^>]*app\.js)[^>]*>/i);
});

test("file-tool libraries load on demand with async and subresource integrity", () => {
  const html = fs.readFileSync(path.join(root, "file-tools.html"), "utf8");
  assert.match(html, /window\.pulseGridLoadLibrary\s*=\s*name\s*=>/);
  assert.match(html, /s\.integrity\s*=\s*libraryIntegrity\[name\]/);
  assert.match(html, /s\.async\s*=\s*true/);
  assert.match(html, /document\.head\.append\(s\)/);
});

test("sports standings iframe is lazy and background refresh pauses in hidden tabs", () => {
  const html = fs.readFileSync(path.join(root, "sports-live-scores.html"), "utf8");
  const iframe = (html.match(/<iframe\b[^>]*>/i) || [])[0] || "";
  assert.match(iframe, /\bloading=["']lazy["']/i);
  assert.match(html, /setInterval\(\(\)=>\{\s*if\(!document\.hidden\)load\(\);\s*\},\s*60000\)/);
  assert.match(html, /visibilitychange/);
});

test("all sitemap pages remain small enough to avoid accidental asset bundles", () => {
  const oversized = pages.filter(({ html }) => Buffer.byteLength(html, "utf8") > 100000)
    .map(({ pathname, html }) => pathname + ": " + Buffer.byteLength(html, "utf8") + " bytes");
  assert.deepEqual(oversized, [], oversized.join("\n"));
});
