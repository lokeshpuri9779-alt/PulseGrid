const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('../sw.js', \`file://\${__filename}\`), 'utf8');

function harness({ fetchImpl = async () => new Response('ok'), cachedOffline = new Response('offline'), cachedAsset = null } = {}) {
  const listeners = {};
  const deleted = [];
  const stored = [];
  const cache = {
    async addAll(paths) { stored.push(...paths); },
    async put(request) { stored.push(new URL(request.url).pathname); },
    async match(request) {
      const pathname = typeof request === 'string' ? request : new URL(request.url).pathname;
      if (pathname === '/offline.html') return cachedOffline;
      return cachedAsset;
    },
  };
  const caches = {
    async open() { return cache; },
    async keys() { return ['pulsegrid-static-old', 'unrelated-cache', 'pulsegrid-other']; },
    async delete(key) { deleted.push(key); return true; },
    async match(request) { return cache.match(request); },
  };
  const self = {
    location: { origin: 'https://pulsegrid.example' },
    clients: { async claim() {} },
    async skipWaiting() {},
    addEventListener(name, fn) { listeners[name] = fn; },
  };
  const context = { self, caches, fetch: fetchImpl, URL, Promise, Set, Response, Request };
  vm.runInNewContext(source, context, { filename: 'sw.js' });
  return { listeners, deleted, stored, caches };
}

function dispatchFetch(h, url, { method = 'GET', mode = 'cors' } = {}) {
  let responsePromise;
  h.listeners.fetch({
    request: { url, method, mode },
    respondWith(promise) { responsePromise = promise; },
  });
  return responsePromise;
}

test('service worker never intercepts admin, feeds, API, or cross-origin requests', () => {
  const h = harness();
  for (const url of [
    'https://pulsegrid.example/admin.html',
    'https://pulsegrid.example/data/trends.json',
    'https://pulsegrid.example/data/deals.json',
    'https://pulsegrid.example/data/opportunities.json',
    'https://pulsegrid.example/api/trends',
    'https://third-party.example/library.js',
  ]) {
    assert.equal(dispatchFetch(h, url), undefined, url);
  }
});

test('service worker does not intercept non-GET requests', () => {
  const h = harness();
  assert.equal(dispatchFetch(h, 'https://pulsegrid.example/tools/bmi.html', { method: 'POST' }), undefined);
});

test('offline navigation falls back to the cached offline page', async () => {
  const h = harness({ fetchImpl: async () => { throw new Error('offline'); } });
  const response = await dispatchFetch(h, 'https://pulsegrid.example/tools/bmi.html', { mode: 'navigate' });
  assert.equal(await response.text(), 'offline');
});

test('activation deletes only old PulseGrid static caches', async () => {
  const h = harness();
  let pending;
  h.listeners.activate({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.deepEqual(h.deleted, ['pulsegrid-static-old']);
});

test('install precaches only the declared core resources', async () => {
  const h = harness();
  let pending;
  h.listeners.install({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.ok(h.stored.includes('/offline.html'));
  assert.ok(h.stored.includes('/assets/styles.css'));
  assert.ok(!h.stored.includes('/admin.html'));
  assert.ok(!h.stored.includes('/data/trends.json'));
});

test('cached static assets remain available when the network is offline', async () => {
  const cached = new Response('cached stylesheet');
  const h = harness({ fetchImpl: async () => { throw new Error('offline'); }, cachedAsset: cached });
  const response = await dispatchFetch(h, 'https://pulsegrid.example/assets/styles.css');
  assert.equal(await response.text(), 'cached stylesheet');
});
