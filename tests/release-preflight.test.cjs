const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.join(__dirname, '..', 'scripts', 'release-preflight.cjs');
const origin = 'https://pulsegrid-preview.com';
const workerUrl = 'https://trends.pulsegrid-preview.com/api/trends';

function fixture({ databaseId = '12345678-1234-1234-1234-123456789abc', cron = '* * * * *', runtimeUrl = workerUrl } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsegrid-preflight-'));
  const files = [
    'index.html', 'tools.html', '404.html', 'offline.html', 'sw.js', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/styles.css',
    'assets/app.js', 'assets/admin.js', 'assets/tool-runtime.js', 'assets/discovery-core.mjs', 'data/tools.json', 'admin.html', 'sitemap.xml',
    'robots.txt', '_headers', 'cloudflare/src/worker.js', 'cloudflare/migrations/0001_trends.sql', 'cloudflare/migrations/0002_snapshot_constraints.sql',
    'cloudflare/wrangler.toml',
  ];
  for (const file of files) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file === 'robots.txt' ? 'User-agent: *\nDisallow: /\n' : file.endsWith('.json') ? '{}' : 'fixture');
  }
  fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', '/offline.html', '/assets/discovery-core.mjs'];\n");
  fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\n");
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.copyFileSync(script, path.join(root, 'scripts/release-preflight.cjs'));
  fs.writeFileSync(path.join(root, 'assets/runtime-config.js'), `window.PULSEGRID_TREND_API = window.PULSEGRID_TREND_API || '${runtimeUrl}';`);
  fs.writeFileSync(path.join(root, 'cloudflare/wrangler.toml'), [
    'name = "pulsegrid-trends"', 'main = "src/worker.js"', 'compatibility_date = "2026-12-26"',
    '[[d1_databases]]', 'binding = "DB"', 'database_name = "pulsegrid-trends"', `database_id = "${databaseId}"`,
    '[vars]', `ALLOWED_ORIGIN = "${origin}"`, '[triggers]', `crons = ["${cron}"]`, '',
  ].join('\n'));
  return root;
}

function run(root, env = {}) {
  return spawnSync(process.execPath, [path.join(root, 'scripts/release-preflight.cjs')], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PULSEGRID_ENABLE_INDEXING: '0', PULSEGRID_SITE_ORIGIN: origin, PULSEGRID_WORKER_URL: workerUrl, ...env },
  });
}

function clean(root) { fs.rmSync(root, { recursive: true, force: true }); }

test('release preflight passes only with complete matching production configuration', () => {
  const root = fixture();
  try {
    const result = run(root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /RELEASE PREFLIGHT PASSED/);
  } finally { clean(root); }
});

test('release preflight rejects required files replaced by symlinks', () => {
  const root = fixture();
  const outside = path.join(path.dirname(root), 'pulsegrid-outside-index.html');
  try {
    fs.writeFileSync(outside, '<!doctype html>');
    fs.unlinkSync(path.join(root, 'index.html'));
    fs.symlinkSync(outside, path.join(root, 'index.html'));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /required release path must be a regular in-root file: index.html/);
  } finally {
    clean(root);
    fs.rmSync(outside, { force: true });
  }
});

test('release preflight blocks traversal paths before they can escape the release root', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', '/../../outside.txt'];\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /service-worker precache path is not a canonical root URL/);
  } finally { clean(root); }
});

test('release preflight rejects dynamic service-worker CORE entries', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', getDynamicPath()];\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /CORE manifest must contain only static quoted paths/);
  } finally { clean(root); }
});

test('release preflight blocks encoded or non-canonical precache URLs', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', '/assets/%2e%2e/outside.txt'];\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /precache path is not a canonical root URL/);
  } finally { clean(root); }
});

test('release preflight blocks precache symlinks that resolve outside the release root', () => {
  const root = fixture();
  const outside = path.join(path.dirname(root), 'pulsegrid-outside-precache.txt');
  try {
    fs.writeFileSync(outside, 'outside');
    fs.symlinkSync(outside, path.join(root, 'assets/outside-link.txt'));
    fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', '/assets/outside-link.txt'];\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /service-worker precache target must be a regular file|release tree contains symbolic link/);
  } finally {
    clean(root);
    fs.rmSync(outside, { force: true });
  }
});

test('release preflight blocks a missing service-worker precache dependency', () => {
  const root = fixture();
  try {
    fs.unlinkSync(path.join(root, 'assets/discovery-core.mjs'));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /service-worker precache file missing: \/assets\/discovery-core\.mjs/);
  } finally { clean(root); }
});

test('release preflight blocks a directory used as a service-worker precache target', () => {
  const root = fixture();
  try {
    fs.mkdirSync(path.join(root, 'assets', 'directory-target'));
    fs.writeFileSync(path.join(root, 'sw.js'), "const CORE = ['/', '/assets/directory-target'];\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /service-worker precache target must be a regular file: \/assets\/directory-target/);
  } finally { clean(root); }
});

test('release preflight blocks indexing unless explicitly enabled', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /robots.txt must keep indexing disabled/);
  } finally { clean(root); }
});

test('release preflight does not accept another crawler group Disallow as wildcard protection', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'robots.txt'),
      'User-agent: *\nAllow: /private\nUser-agent: ExampleBot\nDisallow: /\n');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /wildcard-group Disallow/);
  } finally { clean(root); }
});

test('release preflight evaluates every repeated wildcard robots group', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'robots.txt'),
      'User-agent: *\nDisallow: /\nUser-agent: ExampleBot\nDisallow: /private\nUser-agent: *\nAllow: /private\n');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /wildcard-group Disallow/);
  } finally { clean(root); }
});

test('release preflight permits indexing only with explicit flag and canonical sitemap', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
    const result = run(root, { PULSEGRID_ENABLE_INDEXING: '1' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /RELEASE PREFLIGHT PASSED/);
  } finally { clean(root); }
});

test('release preflight requires the admin dashboard and its script', () => {
  const root = fixture();
  try {
    fs.unlinkSync(path.join(root, 'admin.html'));
    const missingPage = run(root);
    assert.equal(missingPage.status, 1);
    assert.match(missingPage.stderr, /required release file missing: admin.html/);
    fs.writeFileSync(path.join(root, 'admin.html'), 'fixture');
    fs.unlinkSync(path.join(root, 'assets', 'admin.js'));
    const missingScript = run(root);
    assert.equal(missingScript.status, 1);
    assert.ok(missingScript.stderr.includes('required release file missing: assets/admin.js'));
  } finally { clean(root); }
});

test('release preflight rejects unlisted connect-src hosts even with the Worker origin present', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'),
      "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com https://evil.example;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /connect-src must contain only/);
  } finally { clean(root); }
});

test('release preflight rejects unlisted image hosts', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'),
      "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com https://evil.example; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /img-src must contain only/);
  } finally { clean(root); }
});

test('release preflight rejects unlisted style sources', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'),
      "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self' https://evil.example; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /style-src must contain only/);
  } finally { clean(root); }
});

test('release preflight rejects unlisted script sources', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'),
      "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js https://evil.example; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /script-src must contain only/);
  } finally { clean(root); }
});

test('release preflight blocks missing production origin', () => {
  const root = fixture();
  try {
    const result = run(root, { PULSEGRID_SITE_ORIGIN: '' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /PULSEGRID_SITE_ORIGIN/);
  } finally { clean(root); }
});

test('release preflight blocks a Worker URL that differs from frontend runtime config', () => {
  const root = fixture({ runtimeUrl: 'https://old.pulsegrid-preview.com/api/trends' });
  try {
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /runtime-config.js/);
  } finally { clean(root); }
});

test('release preflight blocks zero or malformed D1 database IDs', () => {
  for (const databaseId of ['00000000-0000-0000-0000-000000000000', 'not-a-uuid']) {
    const root = fixture({ databaseId });
    try {
      const result = run(root);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /nonzero UUID-shaped D1 database ID/);
    } finally { clean(root); }
  }
});

test('release preflight blocks non-minute Cron schedules', () => {
  const root = fixture({ cron: '*/5 * * * *' });
  try {
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /exactly one every-minute Cron Trigger/);
  } finally { clean(root); }
});

test('release preflight blocks multiple Cron schedules', () => {
  const root = fixture({ cron: '* * * * *", "*/5 * * * *' });
  try {
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /exactly one every-minute Cron Trigger/);
  } finally { clean(root); }
});

test('release preflight blocks reserved test domains', () => {
  const root = fixture();
  try {
    const result = run(root, { PULSEGRID_SITE_ORIGIN: 'https://pulsegrid.test' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /PULSEGRID_SITE_ORIGIN/);
  } finally { clean(root); }
});

test('release preflight blocks GitHub Actions workflow files', () => {
  const root = fixture();
  try {
    const workflow = path.join(root, '.github/workflows/ci.yml');
    fs.mkdirSync(path.dirname(workflow), { recursive: true });
    fs.writeFileSync(workflow, 'name: CI');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /GitHub Actions workflows exist/);
  } finally { clean(root); }
});

test('release preflight blocks private and reserved IPv4 site and Worker endpoints', () => {
  const root = fixture();
  const blocked = ['0.0.0.0', '10.0.0.8', '100.64.0.1', '127.0.0.1', '169.254.1.1',
    '172.16.1.1', '192.0.2.1', '192.168.1.20', '198.18.0.1', '203.0.113.1', '224.0.0.1'];
  try {
    for (const ip of blocked) {
      const site = run(root, { PULSEGRID_SITE_ORIGIN: `https://${ip}` });
      assert.equal(site.status, 1, ip);
      assert.match(site.stderr, /PULSEGRID_SITE_ORIGIN/);
      const worker = run(root, { PULSEGRID_WORKER_URL: `https://${ip}/api/trends` });
      assert.equal(worker.status, 1, ip);
      assert.match(worker.stderr, /PULSEGRID_WORKER_URL/);
    }
  } finally { clean(root); }
});

test('release preflight blocks wildcard HTTPS connect-src', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https:;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /connect-src must not allow every HTTPS host/);
  } finally { clean(root); }
});

test('release preflight requires the exact Worker origin in connect-src', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://other.example;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /connect-src must allow the exact Worker origin/);
  } finally { clean(root); }
});

test('release preflight blocks wildcard HTTPS image sources', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https:; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /img-src must not allow every HTTPS host/);
  } finally { clean(root); }
});

test('release preflight requires the QR service to be explicitly allowlisted', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /img-src must allow the QR rendering service explicitly/);
  } finally { clean(root); }
});

test('release preflight blocks unsafe-inline style sources', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /style-src must not allow inline styles or wildcards/);
  } finally { clean(root); }
});

test('release preflight blocks broad or inline script sources', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com 'unsafe-inline'; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /script-src must allow self and the exact pinned pdf-lib asset/);
    assert.match(result.stderr, /script-src must not allow broad HTTPS hosts, wildcards or inline scripts/);
  } finally { clean(root); }
});


test('release preflight rejects executable inline scripts in HTML', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><script>alert(1)</script>');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /HTML contains executable inline script: index.html/);
  } finally { clean(root); }
});

test('release preflight permits JSON-LD structured data without permitting inline JavaScript', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'),
      '<!doctype html><script type="application/ld+json">{"@context":"https://schema.org"}</script>');
    const result = run(root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /RELEASE PREFLIGHT PASSED/);
  } finally { clean(root); }
});


test('release preflight does not mistake data-src for a real script src attribute', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><script data-src="/assets/app.js">alert(1)</script>');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /HTML contains executable inline script: index.html/);
  } finally { clean(root); }
});

test('release preflight recognizes a genuine external script src attribute', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><script src="/assets/app.js"></script>');
    const result = run(root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /RELEASE PREFLIGHT PASSED/);
  } finally { clean(root); }
});


test('release preflight rejects empty script src attributes as external-script exemptions', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><script src="">alert(1)</script>');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /HTML contains executable inline script: index.html/);
  } finally { clean(root); }
});

test('release preflight rejects whitespace-only script src attributes', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><script src="   ">alert(1)</script>');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /HTML contains executable inline script: index.html/);
  } finally { clean(root); }
});

test('release preflight blocks reserved example-domain subdomains in config and site files', () => {
  const root = fixture();
  try {
    const site = run(root, { PULSEGRID_SITE_ORIGIN: 'https://preview.example.com' });
    assert.equal(site.status, 1);
    assert.match(site.stderr, /PULSEGRID_SITE_ORIGIN/);
    const worker = run(root, { PULSEGRID_WORKER_URL: 'https://trends.example.net/api/trends' });
    assert.equal(worker.status, 1);
    assert.match(worker.stderr, /PULSEGRID_WORKER_URL/);
    fs.writeFileSync(path.join(root, 'index.html'), '<a href="https://preview.example.com">Preview</a>');
    const filePlaceholder = run(root);
    assert.equal(filePlaceholder.status, 1);
    assert.match(filePlaceholder.stderr, /Production placeholders remain in: index.html/);
  } finally { clean(root); }
});

test('release preflight scans web manifests for reserved-domain placeholders', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"https://preview.example.com/"}');
    const exampleDomain = run(root);
    assert.equal(exampleDomain.status, 1);
    assert.match(exampleDomain.stderr, /Production placeholders remain in: manifest\.webmanifest/);
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"https://pulsegrid.test/"}');
    const reservedTld = run(root);
    assert.equal(reservedTld.status, 1);
    assert.match(reservedTld.stderr, /Production placeholders remain in: manifest\.webmanifest/);
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"https://192.168.1.1/"}');
    const privateAddress = run(root);
    assert.equal(privateAddress.status, 1);
    assert.match(privateAddress.stderr, /Production placeholders remain in: manifest\.webmanifest/);
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"//preview.example.net/"}');
    const protocolRelative = run(root);
    assert.equal(protocolRelative.status, 1);
    assert.match(protocolRelative.stderr, /Production placeholders remain in: manifest\.webmanifest/);
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"https://preview.example.com./"}');
    const trailingDot = run(root);
    assert.equal(trailingDot.status, 1);
    assert.match(trailingDot.stderr, /Production placeholders remain in: manifest\.webmanifest/);
    fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{"start_url":"https://localhost/"}');
    const localhost = run(root);
    assert.equal(localhost.status, 1);
    assert.match(localhost.stderr, /Production placeholders remain in: manifest\.webmanifest/);
  } finally { clean(root); }
});

test('release preflight rejects a wildcard default-src policy', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src *; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /default-src must contain only 'self'/);
  } finally { clean(root); }
});

test('release preflight requires object-src none to disable embedded plugins', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '_headers'), "Content-Security-Policy: default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests; script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; style-src 'self'; img-src 'self' data: blob: https://api.qrserver.com; connect-src 'self' https://trends.pulsegrid-preview.com;\\n");
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /object-src must contain only 'none'/);
  } finally { clean(root); }
});

test('release preflight requires base-uri, frame-ancestors, form-action and HTTPS upgrades', () => {
  const root = fixture();
  const headersPath = path.join(root, '_headers');
  const original = fs.readFileSync(headersPath, 'utf8');
  const cases = [
    ["base-uri 'self';", /base-uri must contain only 'self'/],
    ["frame-ancestors 'none';", /frame-ancestors must contain only 'none'/],
    ["form-action 'self';", /form-action must contain only 'self'/],
    ['upgrade-insecure-requests;', /must include upgrade-insecure-requests/],
  ];
  try {
    for (const [directive, expected] of cases) {
      fs.writeFileSync(headersPath, original.replace(directive, ''));
      const result = run(root);
      assert.equal(result.status, 1, directive);
      assert.match(result.stderr, expected);
    }
  } finally { clean(root); }
});

test('release preflight rejects non-canonical origins and Worker endpoints', () => {
  const root = fixture();
  try {
    for (const value of ['https://pulsegrid-preview.com/', 'https://pulsegrid-preview.com:443']) {
      const site = run(root, { PULSEGRID_SITE_ORIGIN: value });
      assert.equal(site.status, 1, value);
      assert.match(site.stderr, /PULSEGRID_SITE_ORIGIN/);
    }
    const worker = run(root, { PULSEGRID_WORKER_URL: 'https://trends.pulsegrid-preview.com:443/api/trends' });
    assert.equal(worker.status, 1);
    assert.match(worker.stderr, /PULSEGRID_WORKER_URL/);
  } finally { clean(root); }
});

test('release preflight ignores commented-out Wrangler configuration', () => {
  const root = fixture();
  const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
  try {
    const original = fs.readFileSync(wranglerPath, 'utf8');
    fs.writeFileSync(wranglerPath, original.split(/\r?\n/).map(line => '# ' + line).join('\n'));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /must define a valid Worker name/);
    assert.match(result.stderr, /main must be src\/worker\.js/);
    assert.match(result.stderr, /valid YYYY-MM-DD compatibility_date/);
    assert.match(result.stderr, /ALLOWED_ORIGIN does not match/);
    assert.match(result.stderr, /must declare exactly one active \[vars\] section/);
    assert.match(result.stderr, /must declare exactly one active \[\[d1_databases\]\] section/);
    assert.match(result.stderr, /must bind the D1 database as DB/);
    assert.match(result.stderr, /must define a valid D1 database_name/);
    assert.match(result.stderr, /must contain a nonzero UUID-shaped D1 database ID/);
    assert.match(result.stderr, /must declare exactly one active \[triggers\] section/);
    assert.match(result.stderr, /must contain exactly one every-minute Cron Trigger/);
  } finally { clean(root); }
});

test('release preflight requires a Worker name, entrypoint and valid compatibility date', () => {
  const root = fixture();
  const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
  try {
    const original = fs.readFileSync(wranglerPath, 'utf8');
    const cases = [
      ['name = "pulsegrid-trends"', /must define a valid Worker name/],
      ['main = "src/worker.js"', /main must be src\/worker\.js/],
      ['compatibility_date = "2026-12-26"', /must define a valid YYYY-MM-DD compatibility_date/],
    ];
    for (const [line, expected] of cases) {
      fs.writeFileSync(wranglerPath, original.replace(line, ''));
      const result = run(root);
      assert.equal(result.status, 1, line);
      assert.match(result.stderr, expected);
    }
    fs.writeFileSync(wranglerPath, original.replace('2026-12-26', '2026-02-30'));
    const invalidDate = run(root);
    assert.equal(invalidDate.status, 1);
    assert.match(invalidDate.stderr, /valid YYYY-MM-DD compatibility_date/);
  } finally { clean(root); }
});

test('release preflight requires an active D1 database_name', () => {
  const root = fixture();
  try {
    const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
    const original = fs.readFileSync(wranglerPath, 'utf8');
    fs.writeFileSync(wranglerPath, original.replace('database_name = "pulsegrid-trends"\n', ''));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /must define a valid D1 database_name/);
  } finally { clean(root); }
});

test('release preflight rejects duplicate active Wrangler triggers tables', () => {
  const root = fixture();
  try {
    const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
    fs.appendFileSync(wranglerPath, '\n[triggers]\ncrons = ["* * * * *"]\n');
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /must declare exactly one active \[triggers\] section/);
  } finally { clean(root); }
});

test('release preflight rejects duplicate active vars and D1 tables', () => {
  const root = fixture();
  const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
  try {
    const original = fs.readFileSync(wranglerPath, 'utf8');
    const cases = [
      ['\n[vars]\nALLOWED_ORIGIN = "' + origin + '"\n', /must declare exactly one active \[vars\] section/],
      ['\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "duplicate"\ndatabase_id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"\n',
        /must declare exactly one active \[\[d1_databases\]\] section/],
    ];
    for (const [append, expected] of cases) {
      fs.writeFileSync(wranglerPath, original + append);
      const result = run(root);
      assert.equal(result.status, 1);
      assert.match(result.stderr, expected);
    }
  } finally { clean(root); }
});

test('release preflight rejects duplicate active Wrangler configuration keys', () => {
  const root = fixture();
  const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
  try {
    const original = fs.readFileSync(wranglerPath, 'utf8');
    const cases = [
      [original.replace('name = "pulsegrid-trends"',
        'name = "pulsegrid-trends"\\nname = "pulsegrid-shadow"'),
        /must define a valid Worker name/],
      [original.replace('database_id = "12345678-1234-1234-1234-123456789abc"',
        'database_id = "12345678-1234-1234-1234-123456789abc"\ndatabase_id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"'),
        /must contain a nonzero UUID-shaped D1 database ID/],
      [original.replace('ALLOWED_ORIGIN = "' + origin + '"',
        'ALLOWED_ORIGIN = "' + origin + '"\nALLOWED_ORIGIN = "' + origin + '"'),
        /ALLOWED_ORIGIN does not match/],
      [original.replace('crons = ["* * * * *"]',
        'crons = ["* * * * *"]\ncrons = ["* * * * *"]'),
        /must contain exactly one every-minute Cron Trigger/],
    ];
    for (const [configuration, expected] of cases) {
      fs.writeFileSync(wranglerPath, configuration);
      const result = run(root);
      assert.equal(result.status, 1);
      assert.match(result.stderr, expected);
    }
  } finally { clean(root); }
});

test('release preflight accepts valid Wrangler values with inline comments', () => {
  const root = fixture();
  try {
    const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
    const original = fs.readFileSync(wranglerPath, 'utf8');
    const commented = original
      .replace('name = "pulsegrid-trends"', 'name = "pulsegrid-trends" # worker')
      .replace('ALLOWED_ORIGIN = "' + origin + '"', 'ALLOWED_ORIGIN = "' + origin + '" # public origin')
      .replace('crons = ["* * * * *"]', 'crons = ["* * * * *"] # every minute');
    fs.writeFileSync(wranglerPath, commented);
    const result = run(root);
    assert.equal(result.status, 0, result.stderr);
  } finally { clean(root); }
});


test('release preflight rejects duplicate CSP directives instead of auditing only the first', () => {
  const root = fixture();
  const headersPath = path.join(root, '_headers');
  const original = fs.readFileSync(headersPath, 'utf8');
  try {
    const cases = [
      [original.replace("script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js;",
        "script-src 'self' https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js; script-src https:;"),
        /CSP contains duplicate script-src directives/],
      [original.replace("connect-src 'self' https://trends.pulsegrid-preview.com;",
        "connect-src 'self' https://trends.pulsegrid-preview.com; connect-src https:;"),
        /CSP contains duplicate connect-src directives/],
      [original + original.match(/^Content-Security-Policy:.*$/im)[0] + "\n",
        /must declare exactly one Content-Security-Policy header/],
    ];
    for (const [policy, expected] of cases) {
      fs.writeFileSync(headersPath, policy);
      const result = run(root);
      assert.equal(result.status, 1);
      assert.match(result.stderr, expected);
    }
  } finally { clean(root); }
});


test('release preflight rejects a duplicate required Wrangler key with a non-string value', () => {
  const root = fixture();
  try {
    const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
    const original = fs.readFileSync(wranglerPath, 'utf8');
    fs.writeFileSync(wranglerPath, original.replace(
      'name = "pulsegrid-trends"',
      'name = "pulsegrid-trends"\nname = 42'
    ));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /must define a valid Worker name/);
  } finally { clean(root); }
});

test('release preflight rejects non-string values inside the Cron array', () => {
  const root = fixture();
  try {
    const wranglerPath = path.join(root, 'cloudflare/wrangler.toml');
    const original = fs.readFileSync(wranglerPath, 'utf8');
    fs.writeFileSync(wranglerPath, original.replace(
      'crons = ["* * * * *"]',
      'crons = ["* * * * *", 60]'
    ));
    const result = run(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /must contain exactly one every-minute Cron Trigger/);
  } finally { clean(root); }
});
