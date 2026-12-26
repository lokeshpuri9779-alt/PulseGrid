#!/usr/bin/env node
'use strict';

// Zero-dependency release gate. It is expected to fail until the canonical
// domain, runtime endpoint, indexing policy, and Cloudflare config are set.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const blockers = [];
const warnings = [];

function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function block(message) { blockers.push(message); }
function warn(message) { warnings.push(message); }

const required = [
  'index.html', 'tools.html', '404.html', 'offline.html', 'privacy.html',
  'terms.html', 'disclaimer.html', 'manifest.webmanifest', 'sitemap.xml',
  'robots.txt', '_headers', 'data/tools.json', 'assets/styles.css',
  'assets/runtime-config.js', 'assets/app.js', 'assets/tool-runtime.js',
  'assets/telemetry.js', 'assets/admin.js', 'admin.html', 'sw.js',
  'cloudflare/src/worker.js', 'cloudflare/migrations/0001_trends.sql',
];
for (const rel of required) if (!exists(rel)) block(\`Missing required release file: \${rel}\`);

if (exists('robots.txt') && /^\s*Disallow:\s*\/\s*$/mi.test(read('robots.txt')))
  block('robots.txt still blocks all crawlers; only remove this after canonical URLs are configured.');

function walk(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (/\.(?:html|xml|json|webmanifest)$/i.test(entry.name)) found.push(full);
  }
  return found;
}
const scanFiles = walk(root);
for (const file of scanFiles) {
  const body = fs.readFileSync(file, 'utf8');
  if (/https?:\/\/(?:www\.)?example\.com\b/i.test(body)) {
    block(\`Placeholder production domain remains in \${path.relative(root, file)}.\`);
    break;
  }
}


const htmlFiles = scanFiles.filter(file => file.toLowerCase().endsWith('.html'));
const canonicalUrls = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  const canonicalTag = tags.find(tag => {
    const rel = tag.match(/\brel\s*=\s*(["'])(.*?)\1/i);
    return rel && rel[2].toLowerCase() === 'canonical';
  });
  if (!canonicalTag) continue;
  const href = canonicalTag.match(/\bhref\s*=\s*(["'])(.*?)\1/i);
  if (!href || !href[2].trim()) {
    block(\`Canonical link has no href in \${path.relative(root, file)}.\`);
    continue;
  }
  canonicalUrls.push(href[2].trim());
  const hasDescription = /<meta\b(?=[^>]*\bname\s*=\s*(["'])description\1)(?=[^>]*\bcontent\s*=\s*(["'])\s*[^"']+\2)[^>]*>/i.test(html);
  if (!hasDescription) block(\`Canonical page is missing a meta description: \${path.relative(root, file)}.\`);
}
if (exists('sitemap.xml')) {
  const sitemapUrls = [...read('sitemap.xml').matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(match => match[1].trim());
  if (new Set(sitemapUrls).size !== sitemapUrls.length) block('sitemap.xml contains duplicate URLs.');
  const sitemapSet = new Set(sitemapUrls);
  for (const url of canonicalUrls) if (!sitemapSet.has(url)) block(\`Canonical URL is missing from sitemap.xml: \${url}\`);
  const canonicalSet = new Set(canonicalUrls);
  for (const url of sitemapUrls) if (!canonicalSet.has(url)) block(\`Sitemap URL has no matching canonical page: \${url}\`);
}

if (exists('assets/runtime-config.js') && /PULSEGRID_TREND_API\s*=\s*window\.PULSEGRID_TREND_API\s*\|\|\s*['"]['"]/.test(read('assets/runtime-config.js')))
  block('Trend Worker endpoint is not configured in assets/runtime-config.js.');

if (exists('wrangler.toml')) {
  if (/REPLACE_ME|YOUR_ACCOUNT|YOUR_DATABASE|<account>/i.test(read('wrangler.toml')))
    block('wrangler.toml still contains deployment placeholders.');
} else {
  block('Missing configured wrangler.toml (wrangler.toml.example is not production configuration).');
}

if (exists('admin.html')) {
  const admin = read('admin.html');
  if (!/<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(admin) &&
      !/<meta\s+[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(admin))
    block('admin.html must remain noindex.');
}

if (!exists('scripts/check_site.py') || !exists('index.html'))
  warn('Full recovered static-site checker is not present in this checkout.');

console.log('PulseGrid release preflight');
console.log(\`Blockers: \${blockers.length}\`);
for (const item of blockers) console.log(\`BLOCK: \${item}\`);
console.log(\`Warnings: \${warnings.length}\`);
for (const item of warnings) console.log(\`WARN: \${item}\`);
if (blockers.length) process.exitCode = 1;
else console.log('PASS: release preconditions satisfied.');
