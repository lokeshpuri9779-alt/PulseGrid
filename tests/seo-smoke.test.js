const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const base = "https://lokeshpuri9779-alt.github.io/PulseGrid/";
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => match[1].trim());

function localPath(url) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, new URL(base).origin, "Sitemap URL must use the canonical site origin");
  assert.ok(parsed.pathname.startsWith("/PulseGrid/"), "Sitemap URL must remain under the GitHub Pages project path");
  return parsed.pathname.replace(/^\/PulseGrid\/?/, "") || "index.html";
}

test("sitemap contains unique, valid same-site URLs", () => {
  assert.ok(urls.length > 0, "Sitemap must contain at least one URL");
  assert.equal(new Set(urls).size, urls.length, "Sitemap must not contain duplicate URLs");
  for (const url of urls) assert.doesNotThrow(() => localPath(url));
});

test("robots.txt points to the published sitemap", () => {
  const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
  assert.match(robots, /^User-agent:\s*\*/m);
  assert.match(robots, /^Allow:\s*\/\s*$/m);
  assert.ok(robots.includes("Sitemap: " + base + "sitemap.xml"));
});

test("every sitemap page has complete canonical SEO basics", () => {
  const failures = [];
  for (const url of urls) {
    const relative = localPath(url);
    const file = path.join(root, relative);
    if (!fs.existsSync(file)) {
      failures.push(relative + ": missing local file");
      continue;
    }
    const html = fs.readFileSync(file, "utf8");
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.trim();
    const description = (html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) || [])[1];
    const canonical = (html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i) || [])[1];
    const lang = (html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i) || [])[1];
    const h1 = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
    if (!title) failures.push(relative + ": missing title");
    if (!description?.trim()) failures.push(relative + ": missing meta description");
    if (canonical !== url) failures.push(relative + ": canonical does not match sitemap URL");
    if (!lang) failures.push(relative + ": missing html lang");
    if (!h1?.replace(/<[^>]*>/g, "").trim()) failures.push(relative + ": missing primary heading");
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("internal HTML links from sitemap pages resolve to repository files", () => {
  const missing = [];
  for (const pageUrl of urls) {
    const html = fs.readFileSync(path.join(root, localPath(pageUrl)), "utf8");
    for (const match of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
      const href = match[1].trim();
      if (!href || href.startsWith("#") || /^(?:https?:|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
      const resolved = new URL(href, pageUrl);
      if (resolved.origin !== new URL(base).origin || !resolved.pathname.endsWith(".html")) continue;
      const relative = resolved.pathname.replace(/^\/PulseGrid\/?/, "");
      if (!fs.existsSync(path.join(root, relative))) missing.push(localPath(pageUrl) + " -> " + href);
    }
  }
  assert.deepEqual(missing, [], missing.join("\n"));
});


test("HTML directory links to every sitemap URL", () => {
  const html = fs.readFileSync(path.join(root, "all-tools.html"), "utf8");
  const hrefs = new Set([...html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)].map(match => {
    const href = match[1].split("#")[0];
    if (href.startsWith("http")) return href;
    if (href === "./") return base;
    return base + href.replace(/^\.?\//, "");
  }));
  const missing = urls.filter(url => !hrefs.has(url));
  assert.deepEqual(missing, [], "Directory is missing sitemap URLs: " + missing.join(", "));
});

test("all JSON-LD blocks on sitemap pages contain valid schema.org JSON", () => {
  const failures = [];
  for (const url of urls) {
    const html = fs.readFileSync(path.join(root, localPath(url)), "utf8");
    for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const data = JSON.parse(match[1]);
        if (!data || data["@context"] !== "https://schema.org" || (!data["@type"] && !Array.isArray(data["@graph"]))) {
          failures.push(localPath(url) + ": schema missing schema.org context or type");
        }
      } catch (error) {
        failures.push(localPath(url) + ": invalid JSON-LD (" + error.message + ")");
      }
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("every sitemap page has matching Twitter summary metadata", () => {
  const failures = [];
  for (const url of urls) {
    const relative = localPath(url);
    const html = fs.readFileSync(path.join(root, relative), "utf8");
    const get = (pattern) => (html.match(pattern) || [])[1];
    const ogTitle = get(/<meta\\s+property=["']og:title["']\\s+content=["']([^"']*)["']/i);
    const ogDescription = get(/<meta\\s+property=["']og:description["']\\s+content=["']([^"']*)["']/i);
    const twitterCard = get(/<meta\\s+name=["']twitter:card["']\\s+content=["']([^"']*)["']/i);
    const twitterTitle = get(/<meta\\s+name=["']twitter:title["']\\s+content=["']([^"']*)["']/i);
    const twitterDescription = get(/<meta\\s+name=["']twitter:description["']\\s+content=["']([^"']*)["']/i);
    if (twitterCard !== "summary") failures.push(relative + ": twitter:card must be summary");
    if (!twitterTitle || twitterTitle !== ogTitle) failures.push(relative + ": Twitter title must match Open Graph title");
    if (!twitterDescription || twitterDescription !== ogDescription) failures.push(relative + ": Twitter description must match Open Graph description");
  }
  assert.deepEqual(failures, [], failures.join("\\n"));
});
