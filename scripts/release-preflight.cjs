#!/usr/bin/env node
'use strict';

// Zero-dependency release gate. It is intentionally expected to fail until
// the canonical domain, runtime endpoint, indexing policy, and full source are set.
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
  'index.html', 'manifest.webmanifest', 'sitemap.xml', 'robots.txt', '_headers',
  'data/tools.json', 'assets/runtime-config.js', 'assets/app.js',
  'assets/telemetry.js', 'assets/admin.js', 'admin.html', 'sw.js',
  'cloudflare/src/worker.js', 'cloudflare/migrations/0001_trends.sql',
];
for (const rel of required) if (!exists(rel)) block(\`Missing required release file: \${rel}\`);

if (exists('robots.txt') && /^\s*Disallow:\s*\/\s*$/mi.test(read('robots.txt')))
  block('robots.txt still blocks all crawlers; only remove this after canonical URLs are configured.');

const scanRoots = ['index.html', 'sitemap.xml', 'manifest.webmanifest', 'data'];
const scanFiles = [];
for (const rel of scanRoots) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) continue;
  const st = fs.statSync(abs);
  if (st.isFile()) scanFiles.push(abs);
  else for (const name of fs.readdirSync(abs, { recursive: true })) {
    const file = path.join(abs, name);
    if (fs.existsSync(file) && fs.statSync(file).isFile()) scanFiles.push(file);
  }
}
for (const file of scanFiles) {
  const body = fs.readFileSync(file, 'utf8');
  if (/https?:\/\/(?:www\.)?example\.com\b/i.test(body)) {
    block(\`Placeholder production domain remains in \${path.relative(root, file)}.\`);
    break;
  }
}

if (exists('assets/runtime-config.js') && /PULSEGRID_TREND_API\s*=\s*window\.PULSEGRID_TREND_API\s*\|\|\s*['"]['"]/.test(read('assets/runtime-config.js')))
  block('Trend Worker endpoint is not configured in assets/runtime-config.js.');

if (exists('wrangler.toml')) {
  const wrangler = read('wrangler.toml');
  if (/REPLACE_ME|YOUR_ACCOUNT|YOUR_DATABASE|<account>/i.test(wrangler))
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

if (exists('scripts/check_site.py') && exists('index.html')) {
  // The comprehensive checker is run separately; this gate only verifies its presence.
} else {
  warn('Full recovered static-site checker is not present in this checkout.');
}

console.log('PulseGrid release preflight');
console.log(\`Blockers: \${blockers.length}\`);
for (const item of blockers) console.log(\`BLOCK: \${item}\`);
console.log(\`Warnings: \${warnings.length}\`);
for (const item of warnings) console.log(\`WARN: \${item}\`);
if (blockers.length) process.exitCode = 1;
else console.log('PASS: release preconditions satisfied.');
