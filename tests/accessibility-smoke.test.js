const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const base = "https://lokeshpuri9779-alt.github.io/PulseGrid/";
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => match[1].trim());

function pageHtml(url) {
  const pathname = new URL(url).pathname.replace(/^\/PulseGrid\/?/, "");
  const file = path.join(root, pathname || "index.html");
  assert.ok(fs.existsSync(file), "Missing sitemap page: " + pathname);
  return fs.readFileSync(file, "utf8").replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
}

function attributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attrs;
}

function controlsHaveLabels(html) {
  const controls = [...html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)];
  const explicitLabels = new Set([...html.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["']/gi)].map(m => m[1]));
  return controls.flatMap(match => {
    const attrs = attributes(match[0]);
    if ((attrs.type || "").toLowerCase() === "hidden") return [];
    if (attrs["aria-label"] || attrs["aria-labelledby"] || explicitLabels.has(attrs.id)) return [];
    const before = html.slice(0, match.index);
    const lastOpen = before.lastIndexOf("<label");
    const lastClose = before.lastIndexOf("</label");
    return lastOpen > lastClose ? [] : [attrs.id || match[0]];
  });
}

test("all sitemap pages provide viewport, main landmark and working skip link", () => {
  const failures = [];
  for (const url of urls) {
    const html = pageHtml(url);
    const skip = (html.match(/<a\b[^>]*class=["'][^"']*\bskip-link\b[^"']*["'][^>]*>/i) || [])[0];
    const target = skip && (attributes(skip).href || "").replace(/^#/, "");
    if (!/<meta\b[^>]*name=["']viewport["']/i.test(html)) failures.push(url + ": missing viewport");
    if ((html.match(/<main\b/gi) || []).length !== 1) failures.push(url + ": expected exactly one main landmark");
    const mainTag = (html.match(/<main\\b[^>]*>/i) || [])[0];
    const mainId = mainTag ? attributes(mainTag).id : "";
    if (!target || target !== mainId) failures.push(url + ": skip link does not target main");
    const h1 = (html.match(/<h1\b/gi) || []).length;
    if (h1 !== 1) failures.push(url + ": expected one primary h1, found " + h1);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("all form controls have an accessible label", () => {
  const failures = [];
  for (const url of urls) {
    const html = pageHtml(url);
    for (const control of controlsHaveLabels(html)) failures.push(url + ": unlabelled control " + control);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("all content images have alternative text and buttons have names", () => {
  const failures = [];
  for (const url of urls) {
    const html = pageHtml(url);
    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      if (!/\balt\s*=/.test(match[0])) failures.push(url + ": image missing alt text");
    }
    for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const attrs = attributes("<button " + match[1] + ">");
      const text = match[2].replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
      if (!text && !attrs["aria-label"] && !attrs.title) failures.push(url + ": button without accessible name");
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("shared stylesheet includes visible keyboard focus and reduced-motion support", () => {
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion\s*:\s*reduce/);
  assert.match(css, /@media\s*\(\s*max-width\s*:\s*(?:480|760)px\s*\)/);
});
