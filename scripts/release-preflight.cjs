'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const rootReal = fs.realpathSync(root);
const required = [
  'index.html', 'tools.html', 'admin.html', '404.html', 'offline.html', 'sw.js', 'manifest.webmanifest', 'assets/icon-192.png',
  'assets/styles.css', 'assets/app.js', 'assets/admin.js', 'assets/tool-runtime.js',
  'assets/runtime-config.js', 'data/tools.json', 'sitemap.xml',
  'robots.txt', '_headers', 'cloudflare/src/worker.js',
  'cloudflare/migrations/0001_trends.sql', 'cloudflare/wrangler.toml',
];
const blockers = [];
for (const file of required) {
  const target = path.resolve(root, file);
  try {
    const stat = fs.lstatSync(target);
    const real = fs.realpathSync(target);
    if (stat.isSymbolicLink() || !stat.isFile() || !real.startsWith(rootReal + path.sep)) {
      blockers.push('required release path must be a regular in-root file: ' + file);
    }
  } catch {
    blockers.push('required release file missing: ' + file);
  }
}
const swPath = path.join(root, 'sw.js');
if (fs.existsSync(swPath)) {
  const sw = fs.readFileSync(swPath, 'utf8');
  const manifestStart = sw.indexOf('const CORE = [');
  const manifestEnd = manifestStart < 0 ? -1 : sw.indexOf('];', manifestStart);
  if (manifestStart < 0 || manifestEnd < 0) blockers.push('sw.js must declare a parseable CORE precache manifest');
  else {
    const manifest = sw.slice(manifestStart, manifestEnd + 1);
    const body = manifest.slice('const CORE = ['.length, -1);
    const remainder = body.replace(/(['"])[^'"]*\1/g, '').replace(/[\s,]/g, '');
    if (remainder) blockers.push('sw.js CORE manifest must contain only static quoted paths');
    const precachePaths = [...manifest.matchAll(/['"]([^'"]+)['"]/g)].map(match => match[1]);
    for (const target of precachePaths) {
      const relative = target.startsWith('/') ? target.slice(1) : target;
      const resolved = path.resolve(root, relative);
      const segments = relative.split('/');
      if (target !== '/' && (!/^\/[A-Za-z0-9._~/-]+$/.test(target) ||
          segments.some(segment => segment === '.' || segment === '..') || target.includes('//'))) {
        blockers.push('service-worker precache path is not a canonical root URL: ' + target);
      } else if (target !== '/' && !resolved.startsWith(root + path.sep)) {
        blockers.push('service-worker precache path escapes release root: ' + target);
      } else if (target !== '/' && !fs.existsSync(resolved)) {
        blockers.push('service-worker precache file missing: ' + target);
      } else if (target !== '/') {
        try {
          const stat = fs.lstatSync(resolved);
          if (stat.isSymbolicLink() || !stat.isFile()) {
            blockers.push('service-worker precache target must be a regular file: ' + target);
            continue;
          }
          const real = fs.realpathSync(resolved);
          if (!real.startsWith(rootReal + path.sep)) {
            blockers.push('service-worker precache target resolves outside release root: ' + target);
          }
        } catch {
          blockers.push('service-worker precache target cannot be resolved: ' + target);
        }
      }
    }
  }
}
const origin = process.env.PULSEGRID_SITE_ORIGIN || '';
const workerUrl = process.env.PULSEGRID_WORKER_URL || '';
const robotsPath = path.join(root, 'robots.txt');
if (fs.existsSync(robotsPath)) {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  const groups = [];
  let current = null;
  for (const rawLine of robots.split(/\r?\n/)) {
    const line = rawLine.split('#', 1)[0].trim();
    if (!line) continue;
    const agent = line.match(/^User-agent:\s*(.+)$/i);
    if (agent) {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(agent[1].trim().toLowerCase());
      continue;
    }
    const directive = line.match(/^(Disallow|Allow):\s*(.*)$/i);
    if (directive && current) current.rules.push({ name: directive[1].toLowerCase(), value: directive[2].trim() });
  }
  // Repeated wildcard groups must be evaluated together; otherwise a later
  // group could weaken the policy while the first group still appears safe.
  const wildcardGroups = groups.filter(group => group.agents.includes('*'));
  const wildcardRules = wildcardGroups.flatMap(group => group.rules);
  const hasDisallowAll = wildcardRules.some(rule => rule.name === 'disallow' && rule.value === '/');
  const hasAnyAllow = wildcardRules.some(rule => rule.name === 'allow');
  const hasAllowAll = wildcardRules.some(rule => rule.name === 'allow' && rule.value === '/');
  const hasAnyDisallow = wildcardRules.some(rule => rule.name === 'disallow');
  const indexingEnabled = process.env.PULSEGRID_ENABLE_INDEXING === '1';
  const sitemapLine = 'Sitemap: ' + origin + '/sitemap.xml';
  const hasCanonicalSitemap = robots.split(/\r?\n/).some(rawLine =>
    rawLine.split('#', 1)[0].trim() === sitemapLine
  );
  if (!wildcardGroups.length) blockers.push('robots.txt must declare User-agent: *');
  if (indexingEnabled) {
    if (!hasAllowAll || hasAnyDisallow) blockers.push('indexing requires wildcard-group Allow: / and no wildcard-group Disallow rules');
    if (!origin || !hasCanonicalSitemap) blockers.push('indexing requires the production-origin sitemap URL in robots.txt');
  } else if (!hasDisallowAll || hasAnyAllow) {
    blockers.push('robots.txt must keep indexing disabled with wildcard-group Disallow: / and no wildcard-group Allow rules');
  }
} else {
  blockers.push('robots.txt is required for the indexing release gate');
}

function isPrivateIp(host) {
  host = String(host || '').replace(/\\.+$/, '');
  if (host.includes(':') || host.startsWith('[')) return true;
  const parts = host.split('.');
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return false;
  const [a, b, c] = parts.map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113) || a >= 224;
}

function isReservedHostname(value) {
  const host = String(value || '').toLowerCase().replace(/\\.+$/, '');
  const reservedDomains = ['example.com', 'example.net', 'example.org'];
  return isPrivateIp(host) ||
    reservedDomains.some(domain => host === domain || host.endsWith('.' + domain)) ||
    ['example', 'invalid', 'test', 'localhost', 'local'].some(label => host === label || host.endsWith('.' + label));
}
function validHttps(value, originOnly = false) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const reserved = isReservedHostname(host);
    return url.protocol === 'https:' && !reserved && host.includes('.') && !isPrivateIp(host) && !url.username && !url.password &&
      !url.search && !url.hash &&
      (originOnly ? (url.pathname === '/' && !url.port && value === url.origin) : value === url.href);
  } catch {
    return false;
  }
}
if (!validHttps(origin, true)) blockers.push('PULSEGRID_SITE_ORIGIN must be a real HTTPS origin (scheme + host only)');
if (!validHttps(workerUrl) || (() => { try { return new URL(workerUrl).pathname !== '/api/trends'; } catch { return true; } })()) blockers.push('PULSEGRID_WORKER_URL must be an HTTPS endpoint ending in /api/trends');
const headersPath = path.join(root, '_headers');
if (fs.existsSync(headersPath) && validHttps(workerUrl)) {
  const headers = fs.readFileSync(headersPath, 'utf8');
  const csp = headers.match(/Content-Security-Policy:\s*([^\n]+)/i)?.[1] || '';
  const requiredPolicies = [
    ['default-src', "'self'"],
    ['base-uri', "'self'"],
    ['object-src', "'none'"],
    ['frame-ancestors', "'none'"],
    ['form-action', "'self'"],
  ];
  for (const [directive, expected] of requiredPolicies) {
    const value = csp.match(new RegExp('(?:^|;)\\s*' + directive + '\\s+([^;]+)', 'i'))?.[1]?.trim().split(/\\s+/) || [];
    if (value.length !== 1 || value[0] !== expected) {
      blockers.push('_headers CSP ' + directive + ' must contain only ' + expected);
    }
  }
  if (!/(?:^|;)\\s*upgrade-insecure-requests(?:\\s*;|\\s*$)/i.test(csp)) {
    blockers.push('_headers CSP must include upgrade-insecure-requests');
  }
  const connect = csp.match(/(?:^|;)\s*connect-src\s+([^;]+)/i)?.[1] || '';
  const connectSources = connect.trim().split(/\s+/).filter(Boolean);
  let workerOrigin = '';
  let siteOrigin = '';
  try { workerOrigin = new URL(workerUrl).origin; siteOrigin = new URL(origin).origin; } catch {}
  if (!connect) blockers.push('_headers CSP must define connect-src');
  if (connectSources.includes('https:') || connectSources.includes('*')) blockers.push('_headers connect-src must not allow every HTTPS host');
  if (workerOrigin && workerOrigin !== siteOrigin && !connectSources.includes(workerOrigin)) blockers.push('_headers connect-src must allow the exact Worker origin');
  const expectedConnect = new Set(["'self'", ...(workerOrigin && workerOrigin !== siteOrigin ? [workerOrigin] : [])]);
  if (connectSources.length !== expectedConnect.size || connectSources.some(source => !expectedConnect.has(source))) {
    blockers.push('_headers connect-src must contain only self and the exact Worker origin when cross-origin');
  }
  const images = csp.match(/(?:^|;)\s*img-src\s+([^;]+)/i)?.[1] || '';
  const imageSources = images.trim().split(/\s+/).filter(Boolean);
  if (!images) blockers.push('_headers CSP must define img-src');
  if (imageSources.includes('https:') || imageSources.includes('*')) blockers.push('_headers img-src must not allow every HTTPS host');
  if (!imageSources.includes('https://api.qrserver.com')) blockers.push('_headers img-src must allow the QR rendering service explicitly');
  const expectedImages = new Set(["'self'", 'data:', 'blob:', 'https://api.qrserver.com']);
  if (imageSources.length !== expectedImages.size || imageSources.some(source => !expectedImages.has(source))) {
    blockers.push('_headers img-src must contain only self, data, blob and the QR rendering service');
  }
  const styles = csp.match(/(?:^|;)\s*style-src\s+([^;]+)/i)?.[1] || '';
  const styleSources = styles.trim().split(/\s+/).filter(Boolean);
  if (!styles) blockers.push('_headers CSP must define style-src');
  if (styleSources.includes("'unsafe-inline'") || styleSources.includes('*')) blockers.push('_headers style-src must not allow inline styles or wildcards');
  if (!styleSources.includes("'self'")) blockers.push('_headers style-src must allow same-origin stylesheets');
  if (styleSources.length !== 1 || styleSources[0] !== "'self'") {
    blockers.push("_headers style-src must contain only 'self'");
  }
  const scripts = csp.match(/(?:^|;)\s*script-src\s+([^;]+)/i)?.[1] || '';
  const scriptSources = scripts.trim().split(/\s+/).filter(Boolean);
  const pdfScript = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
  if (!scripts) blockers.push('_headers CSP must define script-src');
  if (!scriptSources.includes("'self'") || !scriptSources.includes(pdfScript)) blockers.push('_headers script-src must allow self and the exact pinned pdf-lib asset');
  if (scriptSources.includes('https:') || scriptSources.includes('*') || scriptSources.includes("'unsafe-inline'") ||
      scriptSources.includes('https://cdnjs.cloudflare.com')) blockers.push('_headers script-src must not allow broad HTTPS hosts, wildcards or inline scripts');
  const expectedScripts = new Set(["'self'", pdfScript]);
  if (scriptSources.length !== expectedScripts.size || scriptSources.some(source => !expectedScripts.has(source))) {
    blockers.push('_headers script-src must contain only self and the exact pinned pdf-lib asset');
  }
}
const runtimePath = path.join(root, 'assets/runtime-config.js');
if (fs.existsSync(runtimePath) && workerUrl && !fs.readFileSync(runtimePath, 'utf8').includes(workerUrl)) blockers.push('assets/runtime-config.js does not contain PULSEGRID_WORKER_URL');
function stripTomlComments(source) {
  return source.split(/\r?\n/).map(line => {
    let quote = '';
    let escaped = false;
    for (let index = 0; index < line.length; index++) {
      const character = line[index];
      if (quote === '"') {
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === '"') quote = '';
      } else if (quote === "'") {
        if (character === "'") quote = '';
      } else if (character === '"' || character === "'") {
        quote = character;
      } else if (character === '#') {
        return line.slice(0, index);
      }
    }
    return line;
  }).join('\n');
}
function getTomlSection(source, header) {
  let active = false;
  const lines = [];
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*(\[\[[^\]]+\]\]|\[[^\]]+\])\s*$/);
    if (match) {
      if (active) break;
      active = match[1] === header;
      continue;
    }
    if (active) lines.push(line);
  }
  return active ? lines.join('\n') : '';
}
function getUniqueTomlString(section, key) {
  const pattern = new RegExp('^\\s*' + key + '\\s*=\\s*"([^"]*)"\\s*$', 'gim');
  const matches = [...section.matchAll(pattern)];
  return matches.length === 1 ? matches[0][1] : '';
}
const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
if (fs.existsSync(wranglerPath)) {
  const wrangler = fs.readFileSync(wranglerPath, 'utf8');
  const activeWrangler = stripTomlComments(wrangler);
  if (/REPLACE_WITH_D1_DATABASE_ID|YOUR-PRODUCTION-DOMAIN|YOUR_[A-Z0-9_-]+/.test(wrangler)) blockers.push('cloudflare/wrangler.toml still contains configuration placeholders');
  const rootToml = activeWrangler.split(/^\s*\[/m, 1)[0];
  const workerName = getUniqueTomlString(rootToml, 'name');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(workerName)) blockers.push('cloudflare/wrangler.toml must define a valid Worker name');
  const workerMain = getUniqueTomlString(rootToml, 'main');
  if (workerMain !== 'src/worker.js') blockers.push('cloudflare/wrangler.toml main must be src/worker.js');
  const compatibilityDate = getUniqueTomlString(rootToml, 'compatibility_date');
  const parsedCompatibilityDate = new Date(compatibilityDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(compatibilityDate) ||
      Number.isNaN(parsedCompatibilityDate.getTime()) ||
      parsedCompatibilityDate.toISOString().slice(0, 10) !== compatibilityDate) {
    blockers.push('cloudflare/wrangler.toml must define a valid YYYY-MM-DD compatibility_date');
  }

  const varsHeaders = [...activeWrangler.matchAll(/^\s*\[vars\]\s*$/gm)];
  if (varsHeaders.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [vars] section');
  const varsSection = getTomlSection(activeWrangler, '[vars]');
  const allowedOrigin = getUniqueTomlString(varsSection, 'ALLOWED_ORIGIN');
  if (!origin || allowedOrigin !== origin) blockers.push('cloudflare/wrangler.toml ALLOWED_ORIGIN does not match PULSEGRID_SITE_ORIGIN');

  const d1Sections = [...activeWrangler.matchAll(/^\s*\[\[d1_databases\]\]\s*$/gm)];
  if (d1Sections.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [[d1_databases]] section');
  const d1Section = getTomlSection(activeWrangler, '[[d1_databases]]');
  const binding = getUniqueTomlString(d1Section, 'binding');
  if (binding !== 'DB') blockers.push('cloudflare/wrangler.toml must bind the D1 database as DB');
  const databaseName = getUniqueTomlString(d1Section, 'database_name');
  if (!/^[a-zA-Z0-9_-]{1,63}$/.test(databaseName)) blockers.push('cloudflare/wrangler.toml must define a valid D1 database_name');
  const databaseId = getUniqueTomlString(d1Section, 'database_id');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(databaseId) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/i.test(databaseId)) blockers.push('cloudflare/wrangler.toml must contain a nonzero UUID-shaped D1 database ID');

  const triggersHeaders = [...activeWrangler.matchAll(/^\s*\[triggers\]\s*$/gm)];
  if (triggersHeaders.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [triggers] section');
  const triggersSection = getTomlSection(activeWrangler, '[triggers]');
  const cronMatches = [...triggersSection.matchAll(/^\s*crons\s*=\s*\[([^\]]*)\]\s*$/gim)];
  const cronBlock = cronMatches.length === 1 ? cronMatches[0][1] : '';
  const crons = [...cronBlock.matchAll(/"([^"]+)"/g)].map(match => match[1]);
  if (crons.length !== 1 || crons[0] !== '* * * * *') blockers.push('cloudflare/wrangler.toml must contain exactly one every-minute Cron Trigger');
}
if (fs.existsSync(path.join(root, '.github/workflows'))) {
  const workflows = fs.readdirSync(path.join(root, '.github/workflows'))
    .filter(file => /\.(ya?ml)$/i.test(file));
  if (workflows.length) blockers.push('GitHub Actions workflows exist; CI/scheduled automation is disabled by project policy');
}

const scanExtensions = new Set(['.html', '.xml', '.json', '.webmanifest', '.svg', '.js', '.mjs', '.css', '.txt', '.toml']);
const ignoredDirs = new Set(['.git', 'node_modules', '.wrangler']);
const placeholders = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      blockers.push('release tree contains symbolic link: ' + path.relative(root, path.join(dir, entry.name)));
      continue;
    }
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(path.join(dir, entry.name));
      continue;
    }
    const file = path.join(dir, entry.name);
    const rel = path.relative(root, file);
    if ((!scanExtensions.has(path.extname(entry.name).toLowerCase()) && entry.name !== '_headers') || rel.endsWith('.example')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (path.extname(entry.name).toLowerCase() === '.html') {
      for (const match of text.matchAll(/<script\b([^>]*)>/gi)) {
        const attrs = match[1];
        const sourceMatch = attrs.match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const hasSource = Boolean(sourceMatch && (sourceMatch[1] || sourceMatch[2] || sourceMatch[3] || '').trim());
        const type = attrs.match(/(?:^|\s)type\s*=\s*['"]([^'"]+)['"]/i)?.[1]?.trim().toLowerCase() || '';
        if (!hasSource && type !== 'application/ld+json') {
          blockers.push('HTML contains executable inline script: ' + rel);
        }
      }
    }
    const containsReservedDomain = [...text.matchAll(/(?:https?:)?\/\/[^\s"'<>]+/gi)].some(([candidate]) => {
      try { return isReservedHostname(new URL(candidate, 'https://placeholder.invalid').hostname); } catch { return false; }
    });
    if (containsReservedDomain || /YOUR_[A-Z0-9_-]+|REPLACE_ME|ACCOUNT_ID|DATABASE_ID/.test(text)) {
      placeholders.push(rel);
    }
  }
}
walk(root);
if (placeholders.length) blockers.push('Production placeholders remain in: ' + [...new Set(placeholders)].join(', '));

if (blockers.length) {
  console.error('RELEASE BLOCKED');
  for (const blocker of blockers) console.error('- ' + blocker);
  process.exitCode = 1;
} else {
  console.log('RELEASE PREFLIGHT PASSED. This is not deployment authorization.');
}
, 'gim'))];
  return matches.length === 1 ? matches[0][1] : '';
}
const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
if (fs.existsSync(wranglerPath)) {
  const wrangler = fs.readFileSync(wranglerPath, 'utf8');
  const activeWrangler = stripTomlComments(wrangler);
  if (/REPLACE_WITH_D1_DATABASE_ID|YOUR-PRODUCTION-DOMAIN|YOUR_[A-Z0-9_-]+/.test(wrangler)) blockers.push('cloudflare/wrangler.toml still contains configuration placeholders');
  const rootToml = activeWrangler.split(/^\s*\[/m, 1)[0];
  const workerName = rootToml.match(/^\s*name\s*=\s*"([^"]+)"\s*$/m)?.[1] || '';
  if (!/^[a-z0-9][a-z0-9-]*$/.test(workerName)) blockers.push('cloudflare/wrangler.toml must define a valid Worker name');
  const workerMain = rootToml.match(/^\s*main\s*=\s*"([^"]+)"\s*$/m)?.[1] || '';
  if (workerMain !== 'src/worker.js') blockers.push('cloudflare/wrangler.toml main must be src/worker.js');
  const compatibilityDate = rootToml.match(/^\s*compatibility_date\s*=\s*"([^"]+)"\s*$/m)?.[1] || '';
  const parsedCompatibilityDate = new Date(compatibilityDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(compatibilityDate) ||
      Number.isNaN(parsedCompatibilityDate.getTime()) ||
      parsedCompatibilityDate.toISOString().slice(0, 10) !== compatibilityDate) {
    blockers.push('cloudflare/wrangler.toml must define a valid YYYY-MM-DD compatibility_date');
  }

  const varsHeaders = [...activeWrangler.matchAll(/^\s*\[vars\]\s*$/gm)];
  if (varsHeaders.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [vars] section');
  const varsSection = getTomlSection(activeWrangler, '[vars]');
  const allowedOrigin = varsSection.match(/^\s*ALLOWED_ORIGIN\s*=\s*"([^"]+)"\s*$/m)?.[1] || '';
  if (!origin || allowedOrigin !== origin) blockers.push('cloudflare/wrangler.toml ALLOWED_ORIGIN does not match PULSEGRID_SITE_ORIGIN');

  const d1Sections = [...activeWrangler.matchAll(/^\s*\[\[d1_databases\]\]\s*$/gm)];
  if (d1Sections.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [[d1_databases]] section');
  const d1Section = getTomlSection(activeWrangler, '[[d1_databases]]');
  const binding = d1Section.match(/^\s*binding\s*=\s*"([^"]+)"\s*$/m)?.[1] || '';
  if (binding !== 'DB') blockers.push('cloudflare/wrangler.toml must bind the D1 database as DB');
  const databaseName = d1Section.match(/^\s*database_name\s*=\s*"([^"]+)"\s*$/im)?.[1] || '';
  if (!/^[a-zA-Z0-9_-]{1,63}$/.test(databaseName)) blockers.push('cloudflare/wrangler.toml must define a valid D1 database_name');
  const databaseId = d1Section.match(/^\s*database_id\s*=\s*"([^"]+)"\s*$/im)?.[1] || '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(databaseId) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/i.test(databaseId)) blockers.push('cloudflare/wrangler.toml must contain a nonzero UUID-shaped D1 database ID');

  const triggersHeaders = [...activeWrangler.matchAll(/^\s*\[triggers\]\s*$/gm)];
  if (triggersHeaders.length !== 1) blockers.push('cloudflare/wrangler.toml must declare exactly one active [triggers] section');
  const triggersSection = getTomlSection(activeWrangler, '[triggers]');
  const cronBlock = triggersSection.match(/^\s*crons\s*=\s*\[([^\]]*)\]\s*$/im)?.[1] || '';
  const crons = [...cronBlock.matchAll(/"([^"]+)"/g)].map(match => match[1]);
  if (crons.length !== 1 || crons[0] !== '* * * * *') blockers.push('cloudflare/wrangler.toml must contain exactly one every-minute Cron Trigger');
}
if (fs.existsSync(path.join(root, '.github/workflows'))) {
  const workflows = fs.readdirSync(path.join(root, '.github/workflows'))
    .filter(file => /\.(ya?ml)$/i.test(file));
  if (workflows.length) blockers.push('GitHub Actions workflows exist; CI/scheduled automation is disabled by project policy');
}

const scanExtensions = new Set(['.html', '.xml', '.json', '.webmanifest', '.svg', '.js', '.mjs', '.css', '.txt', '.toml']);
const ignoredDirs = new Set(['.git', 'node_modules', '.wrangler']);
const placeholders = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      blockers.push('release tree contains symbolic link: ' + path.relative(root, path.join(dir, entry.name)));
      continue;
    }
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(path.join(dir, entry.name));
      continue;
    }
    const file = path.join(dir, entry.name);
    const rel = path.relative(root, file);
    if ((!scanExtensions.has(path.extname(entry.name).toLowerCase()) && entry.name !== '_headers') || rel.endsWith('.example')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (path.extname(entry.name).toLowerCase() === '.html') {
      for (const match of text.matchAll(/<script\b([^>]*)>/gi)) {
        const attrs = match[1];
        const sourceMatch = attrs.match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const hasSource = Boolean(sourceMatch && (sourceMatch[1] || sourceMatch[2] || sourceMatch[3] || '').trim());
        const type = attrs.match(/(?:^|\s)type\s*=\s*['"]([^'"]+)['"]/i)?.[1]?.trim().toLowerCase() || '';
        if (!hasSource && type !== 'application/ld+json') {
          blockers.push('HTML contains executable inline script: ' + rel);
        }
      }
    }
    const containsReservedDomain = [...text.matchAll(/(?:https?:)?\/\/[^\s"'<>]+/gi)].some(([candidate]) => {
      try { return isReservedHostname(new URL(candidate, 'https://placeholder.invalid').hostname); } catch { return false; }
    });
    if (containsReservedDomain || /YOUR_[A-Z0-9_-]+|REPLACE_ME|ACCOUNT_ID|DATABASE_ID/.test(text)) {
      placeholders.push(rel);
    }
  }
}
walk(root);
if (placeholders.length) blockers.push('Production placeholders remain in: ' + [...new Set(placeholders)].join(', '));

if (blockers.length) {
  console.error('RELEASE BLOCKED');
  for (const blocker of blockers) console.error('- ' + blocker);
  process.exitCode = 1;
} else {
  console.log('RELEASE PREFLIGHT PASSED. This is not deployment authorization.');
}
