const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync(new URL('../cloudflare/src/worker.js', `file://${__filename}`), 'utf8');
const encoded = Buffer.from(source).toString('base64');
let workerPromise;
async function worker() {
  if (!workerPromise) workerPromise = import(`data:text/javascript;base64,${encoded}`);
  return (await workerPromise).default;
}

function makeDb() {
  const state = { payload: null, writes: 0 };
  return {
    state,
    prepare() {
      return {
        async first() { return state.payload ? { payload: state.payload } : null; },
        bind(payload) {
          return { async run() { state.payload = payload; state.writes += 1; return { success: true }; } };
        },
      };
    },
  };
}

function upstreamFetch({ failHN = false, failGitHub = false, oversizedHN = false } = {}) {
  return async url => {
    const value = String(url);
    if (value.includes('hn.algolia.com')) {
      if (failHN) return new Response('unavailable', { status: 503 });
      if (oversizedHN) return new Response('x'.repeat(262_145), { status: 200, headers: { 'content-type': 'application/json' } });
      return Response.json({ hits: [{ objectID: '101', title: 'HN story', points: 10, num_comments: 2, created_at_i: Math.floor(Date.now() / 1000), url: 'https://example.org/story' }] });
    }
    if (value.includes('api.github.com')) {
      if (failGitHub) return new Response('unavailable', { status: 429 });
      return Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'GitHub project', stargazers_count: 20, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
    }
    throw new Error(`Unexpected upstream ${value}`);
  };
}

async function scheduled(w, env, scheduledTime = Date.now()) {
  let pending;
  await w.scheduled({ scheduledTime }, env, { waitUntil(promise) { pending = promise; } });
  await pending;
}

const envFor = DB => ({ DB, ALLOWED_ORIGIN: 'https://pulsegrid.example' });

test('scheduled refresh writes source timestamps and client-compatible trend contract', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = upstreamFetch();
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.equal(DB.state.writes, 1);
    assert.equal(payload.items.length, 2);
    assert.ok(payload.items.some(item => item.url === 'https://github.com/owner/project'));
    assert.deepEqual(payload.stale_sources, []);
    assert.ok(payload.source_updated_at['Hacker News']);
    assert.ok(payload.source_updated_at.GitHub);
    assert.equal(payload.source_health['Hacker News'].failures, 0);
  } finally { global.fetch = original; }
});

test('trends endpoint serves stored snapshot and does not call upstream on demand', async () => {
  const w = await worker();
  const DB = makeDb();
  DB.state.payload = JSON.stringify({ generated_at: new Date().toISOString(), items: [{ id: 'x' }] });
  const original = global.fetch;
  global.fetch = async () => { throw new Error('unexpected upstream request'); };
  try {
    const response = await w.fetch(new Request('https://worker.example/api/trends'), envFor(DB));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).items[0].id, 'x');
  } finally { global.fetch = original; }
});

test('health endpoint returns the shape expected by the static client', async () => {
  const w = await worker();
  const DB = makeDb();
  const fresh = new Date().toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: fresh, stale_sources: [],
    source_updated_at: { 'Hacker News': fresh, GitHub: fresh },
    source_health: { 'Hacker News': { failures: 0 }, GitHub: { failures: 0 } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
  assert.equal(typeof data.age_seconds, 'number');
  assert.deepEqual(data.stale_sources, []);
  assert.deepEqual(data.source_refresh_interval_seconds, { 'Hacker News': 60, GitHub: 300 });
});

test('disallowed browser origins are rejected', async () => {
  const w = await worker();
  const DB = makeDb();
  const response = await w.fetch(new Request('https://worker.example/api/health', { headers: { Origin: 'https://attacker.example' } }), envFor(DB));
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('allowed browser origin receives exact CORS response', async () => {
  const w = await worker();
  const DB = makeDb();
  DB.state.payload = JSON.stringify({ generated_at: new Date().toISOString(), stale_sources: [] });
  const response = await w.fetch(new Request('https://worker.example/api/health', { headers: { Origin: 'https://pulsegrid.example' } }), envFor(DB));
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://pulsegrid.example');
});

test('CORS rejects credentialed Origin values', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/health', {
    headers: { Origin: 'https://attacker@pulsegrid.example' },
  }), envFor(makeDb()));
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('CORS rejects Origin values containing paths', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/health', {
    headers: { Origin: 'https://pulsegrid.example/attacker' },
  }), envFor(makeDb()));
  assert.equal(response.status, 403);
});

test('CORS rejects non-canonical configured origins', async () => {
  const w = await worker();
  const env = { ...envFor(makeDb()), ALLOWED_ORIGIN: 'https://pulsegrid.example/path' };
  const response = await w.fetch(new Request('https://worker.example/api/health', {
    headers: { Origin: 'https://pulsegrid.example' },
  }), env);
  assert.equal(response.status, 403);
});

test('non-GET methods are rejected', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/trends', { method: 'POST' }), envFor(makeDb()));
  assert.equal(response.status, 405);
});

test('failed source refresh is marked stale and receives bounded retry backoff', async () => {
  const w = await worker();
  const original = global.fetch;
  const DB = makeDb();
  global.fetch = upstreamFetch();
  try { await scheduled(w, envFor(DB)); }
  finally { global.fetch = original; }
  const previous = JSON.parse(DB.state.payload);
  const originalUpdatedAt = previous.source_updated_at['Hacker News'];
  global.fetch = upstreamFetch({ failHN: true });
  try { await scheduled(w, envFor(DB), Date.now() + 60_000); }
  finally { global.fetch = original; }
  const current = JSON.parse(DB.state.payload);
  assert.ok(current.stale_sources.includes('Hacker News'));
  assert.equal(current.source_updated_at['Hacker News'], originalUpdatedAt);
  assert.equal(current.source_health['Hacker News'].failures, 1);
  assert.ok(Date.parse(current.source_health['Hacker News'].next_attempt_at) > Date.now());
});

test('oversized upstream payload is rejected and never marked fresh', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = upstreamFetch({ oversizedHN: true });
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('Hacker News'));
    assert.equal(payload.source_updated_at['Hacker News'], undefined);
    assert.match(payload.source_errors.join(' '), /size limit/i);
  } finally { global.fetch = original; }
});

test('missing snapshot is reported unavailable rather than fetched by a visitor', async () => {
  const w = await worker();
  const DB = makeDb();
  const response = await w.fetch(new Request('https://worker.example/api/trends'), envFor(DB));
  assert.equal(response.status, 503);
  assert.equal(DB.state.writes, 0);
});

test('health without a snapshot does not imply a zero-second-old snapshot', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(makeDb()));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.equal(data.age_seconds, 'unavailable');
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});


test('OPTIONS preflight is allowed only for the configured browser origin', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/trends', {
    method: 'OPTIONS',
    headers: { Origin: 'https://pulsegrid.example', 'Access-Control-Request-Method': 'GET' },
  }), envFor(makeDb()));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://pulsegrid.example');
  assert.equal(response.headers.get('access-control-allow-methods'), 'GET, OPTIONS');
});

test('OPTIONS preflight without an Origin header is rejected', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/trends', { method: 'OPTIONS' }), envFor(makeDb()));
  assert.equal(response.status, 403);
});


test('upstream redirects are rejected and do not mark a source fresh', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? new Response(null, { status: 302, headers: { location: 'https://attacker.example/collect' } })
    : Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'Project', stargazers_count: 1, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('Hacker News'));
    assert.equal(payload.source_updated_at['Hacker News'], undefined);
    assert.match(payload.source_errors.join(' '), /HTTP 302/);
  } finally { global.fetch = original; }
});

test('invalid upstream item URLs are replaced with trusted HTTPS fallbacks', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [
      { objectID: 'unsafe', title: 'HN story', points: 1, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://attacker.example@news.ycombinator.com/item?id=unsafe' },
      { objectID: 'port', title: 'Port HN story', points: 2, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://news.ycombinator.com:8443/item?id=port' },
      { objectID: 'local', title: 'Local HN story', points: 3, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://127.0.0.1/item?id=local' },
      { objectID: 'localhost', title: 'Localhost HN story', points: 4, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://localhost/item?id=localhost' },
      { objectID: 'reserved', title: 'Reserved HN story', points: 5, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://preview.example.com/item?id=reserved' },
    ] })
    : Response.json({ items: [{ id: 303, full_name: 'owner/safe-project', description: 'Project', stargazers_count: 2, created_at: new Date().toISOString(), html_url: 'https://github.com.attacker.example/owner/safe-project' }] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.items.every(item => item.url.startsWith('https://')));
    assert.ok(payload.items.some(item => item.url === 'https://news.ycombinator.com/item?id=unsafe'));
    assert.ok(payload.items.some(item => item.id === 'hn-port' && item.url === 'https://news.ycombinator.com/item?id=port'));
    assert.ok(payload.items.some(item => item.id === 'hn-local' && item.url === 'https://news.ycombinator.com/item?id=local'));
    assert.ok(payload.items.some(item => item.id === 'hn-localhost' && item.url === 'https://news.ycombinator.com/item?id=localhost'));
    assert.ok(payload.items.some(item => item.id === 'hn-reserved' && item.url === 'https://news.ycombinator.com/item?id=reserved'));
    assert.ok(payload.items.some(item => item.url === 'https://github.com/owner/safe-project'));
  } finally { global.fetch = original; }
});

test('GitHub links with mismatched paths or non-default ports use canonical fallbacks', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [{ objectID: 'safe-url', title: 'Safe HN story', points: 1, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://news.ycombinator.com/item?id=safe-url' }] })
    : Response.json({ items: [
      { id: 505, full_name: 'owner/project', description: 'Wrong path', stargazers_count: 3, created_at: new Date().toISOString(), html_url: 'https://github.com/attacker/other' },
      { id: 506, full_name: 'owner/project-two', description: 'Wrong port', stargazers_count: 4, created_at: new Date().toISOString(), html_url: 'https://github.com:8443/owner/project-two' },
    ] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.items.some(item => item.url === 'https://github.com/owner/project'));
    assert.ok(payload.items.some(item => item.url === 'https://github.com/owner/project-two'));
  } finally { global.fetch = original; }
});

test('GitHub records with malformed repository identities are discarded', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [{ objectID: 'safe', title: 'Safe HN story', points: 1, num_comments: 0, created_at_i: Math.floor(Date.now() / 1000), url: 'https://news.ycombinator.com/item?id=safe' }] })
    : Response.json({ items: [{ id: 404, full_name: 'owner/../attacker', description: 'Malformed identity', stargazers_count: 999, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/../attacker' }] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('GitHub'));
    assert.ok(payload.items.every(item => !item.title.includes('attacker')));
  } finally { global.fetch = original; }
});

test('empty upstream result sets are treated as failed refreshes', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [] }) : Response.json({ items: [] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.deepEqual(payload.stale_sources, ['Hacker News', 'GitHub']);
    assert.equal(payload.items.length, 0);
    assert.equal(payload.source_updated_at['Hacker News'], undefined);
    assert.equal(payload.source_updated_at.GitHub, undefined);
  } finally { global.fetch = original; }
});


test('health marks sources stale when Cron stops refreshing beyond source max age', async () => {
  const w = await worker(), DB = makeDb();
  const old = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: new Date().toISOString(), stale_sources: [],
    source_updated_at: { 'Hacker News': old, GitHub: old },
    source_health: { 'Hacker News': { failures: 0 }, GitHub: { failures: 0 } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.ok, false);
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});

test('health treats malformed provider failure counters as stale', async () => {
  const w = await worker(), DB = makeDb(), fresh = new Date().toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: fresh, stale_sources: [],
    source_updated_at: { 'Hacker News': fresh, GitHub: fresh },
    source_health: { 'Hacker News': { failures: 'unknown' }, GitHub: { failures: null } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});

test('health rejects snapshot timestamps more than one minute in the future', async () => {
  const w = await worker(), DB = makeDb();
  DB.state.payload = JSON.stringify({
    generated_at: new Date(Date.now() + 120_000).toISOString(),
    stale_sources: [], source_updated_at: {}, source_health: {},
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.equal(data.age_seconds, 'unavailable');
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});

test('future source timestamps remain stale even when a retry is deferred', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb(), future = new Date(Date.now() + 120_000).toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: new Date().toISOString(), items: [],
    source_updated_at: { 'Hacker News': future, GitHub: new Date().toISOString() },
    source_health: { 'Hacker News': { failures: 1, next_attempt_at: new Date(Date.now() + 300_000).toISOString(), last_success_at: future } },
    stale_sources: [],
  });
  global.fetch = upstreamFetch();
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('Hacker News'));
    assert.equal(payload.source_updated_at['Hacker News'], future);
  } finally { global.fetch = original; }
});


test('Hacker News rejects malformed metrics and future-dated items', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [
      { objectID: 'bad-points', title: 'Bad points', points: 'NaN', num_comments: 2, created_at_i: Math.floor(Date.now() / 1000), url: 'https://news.ycombinator.com/item?id=bad-points' },
      { objectID: 'future-story', title: 'Future story', points: 5, num_comments: 1, created_at_i: Math.floor(Date.now() / 1000) + 3600, url: 'https://news.ycombinator.com/item?id=future-story' },
    ] })
    : Response.json({ items: [{ id: 707, full_name: 'owner/project', description: 'Valid project', stargazers_count: 5, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('Hacker News'));
    assert.equal(payload.source_updated_at['Hacker News'], undefined);
    assert.ok(payload.items.every(item => item.source !== 'Hacker News'));
  } finally { global.fetch = original; }
});

test('GitHub rejects invalid star metrics and future-dated repositories', async () => {
  const w = await worker(), original = global.fetch, DB = makeDb();
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [{ objectID: 'valid-hn', title: 'Valid HN story', points: 2, num_comments: 1, created_at_i: Math.floor(Date.now() / 1000), url: 'https://news.ycombinator.com/item?id=valid-hn' }] })
    : Response.json({ items: [
      { id: 808, full_name: 'owner/bad-stars', description: 'Bad stars', stargazers_count: 'NaN', created_at: new Date().toISOString(), html_url: 'https://github.com/owner/bad-stars' },
      { id: 809, full_name: 'owner/future', description: 'Future date', stargazers_count: 5, created_at: new Date(Date.now() + 3600_000).toISOString(), html_url: 'https://github.com/owner/future' },
      { id: 810, full_name: 'owner/invalid-date', description: 'Invalid date', stargazers_count: 3, created_at: 'not-a-date', html_url: 'https://github.com/owner/invalid-date' },
    ] });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(payload.stale_sources.includes('GitHub'));
    assert.equal(payload.source_updated_at.GitHub, undefined);
    assert.ok(payload.items.every(item => item.source !== 'GitHub'));
  } finally { global.fetch = original; }
});


test('GitHub searches are throttled to five minutes while Hacker News refreshes every minute', async () => {
  const w = await worker(), originalFetch = global.fetch, DB = makeDb();
  let clock = Date.now();
  const calls = { hn: 0, github: 0 };
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      calls.hn++;
      return Response.json({ hits: [{ objectID: 'cadence-hn', title: 'Cadence HN', points: 3, num_comments: 1, created_at_i: Math.floor(clock / 1000), url: 'https://news.ycombinator.com/item?id=cadence-hn' }] });
    }
    calls.github++;
    return Response.json({ items: [{ id: 901, full_name: 'owner/cadence', description: 'Cadence project', stargazers_count: 9, created_at: new Date(clock).toISOString(), html_url: 'https://github.com/owner/cadence' }] });
  };
  try {
    await scheduled(w, envFor(DB), clock);
    clock += 60_000;
    await scheduled(w, envFor(DB), clock);
    clock += 240_000;
    await scheduled(w, envFor(DB), clock);
    const payload = JSON.parse(DB.state.payload);
    assert.deepEqual(calls, { hn: 3, github: 2 });
    assert.deepEqual(payload.source_refresh_interval_seconds, { 'Hacker News': 60, GitHub: 300 });
  } finally { global.fetch = originalFetch; }
});

test('failed GitHub source retries bypass the normal five-minute refresh interval', async () => {
  const w = await worker(), originalFetch = global.fetch, DB = makeDb();
  let clock = Date.now(), githubCalls = 0;
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      return Response.json({ hits: [{ objectID: 'retry-hn', title: 'Retry HN', points: 2, num_comments: 1, created_at_i: Math.floor(clock / 1000), url: 'https://news.ycombinator.com/item?id=retry-hn' }] });
    }
    githubCalls++;
    if (githubCalls === 1) return new Response('temporarily unavailable', { status: 503 });
    return Response.json({ items: [{ id: 902, full_name: 'owner/retry', description: 'Retry project', stargazers_count: 4, created_at: new Date(clock).toISOString(), html_url: 'https://github.com/owner/retry' }] });
  };
  try {
    await scheduled(w, envFor(DB), clock);
    assert.equal(githubCalls, 1);
    clock += 60_000;
    await scheduled(w, envFor(DB), clock);
    const payload = JSON.parse(DB.state.payload);
    assert.equal(githubCalls, 2);
    assert.ok(!payload.stale_sources.includes('GitHub'));
  } finally { global.fetch = originalFetch; }
});


test('health response fails closed on unknown stale-source labels', async () => {
  const w = await worker(), DB = makeDb(), fresh = new Date().toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: fresh, stale_sources: ['<script>alert(1)</script>', { source: 'unknown' }],
    source_updated_at: { 'Hacker News': fresh, GitHub: fresh },
    source_health: { 'Hacker News': { failures: 0 }, GitHub: { failures: 0 } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});

test('D1 migration constrains singleton snapshot and JSON payload types', () => {
  const schema = fs.readFileSync(new URL('../cloudflare/migrations/0001_trends.sql', `file://${__filename}`), 'utf8');
  const migration = fs.readFileSync(new URL('../cloudflare/migrations/0002_snapshot_constraints.sql', `file://${__filename}`), 'utf8');
  assert.match(schema, /id INTEGER PRIMARY KEY CHECK \(id = 1\)/);
  assert.match(migration, /CREATE TRIGGER IF NOT EXISTS trend_snapshot_validate_insert/);
  assert.match(migration, /CREATE TRIGGER IF NOT EXISTS trend_snapshot_validate_update/);
  assert.match(migration, /json_valid\(NEW\.payload\)/);
  assert.match(migration, /json_type\(NEW\.payload\) <> 'object'/);
  assert.match(migration, /json_valid\(NEW\.source_errors\)/);
  assert.match(migration, /json_type\(NEW\.source_errors\) <> 'array'/);
  assert.match(migration, /length\(trim\(NEW\.generated_at\)\) = 0/);
});

test('CORS rejects non-HTTPS configured origins even when Origin matches', async () => {
  const w = await worker();
  const env = { ...envFor(makeDb()), ALLOWED_ORIGIN: 'http://pulsegrid.example' };
  const response = await w.fetch(new Request('https://worker.example/api/health', {
    headers: { Origin: 'http://pulsegrid.example' },
  }), env);
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('CORS rejects an Origin with an explicit default HTTPS port', async () => {
  const w = await worker();
  const response = await w.fetch(new Request('https://worker.example/api/health', {
    headers: { Origin: 'https://pulsegrid.example:443' },
  }), envFor(makeDb()));
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});


test('Hacker News rejects non-string titles and non-numeric metrics', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [{ objectID: 'bad-title', title: { text: 'not plain text' }, points: 1, num_comments: 1, created_at_i: Math.floor(Date.now() / 1000) }] })
    : Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'valid', stargazers_count: 20, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(!payload.items.some(item => item.id === 'hn-bad-title'));
    assert.equal(payload.source_health['Hacker News'].failures, 1);
  } finally { global.fetch = original; }
});

test('GitHub rejects boolean star counts instead of coercing them into numbers', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? Response.json({ hits: [{ objectID: 'valid', title: 'Valid HN', points: 1, num_comments: 1, created_at_i: Math.floor(Date.now() / 1000) }] })
    : Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'invalid metrics', stargazers_count: true, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(!payload.items.some(item => item.id === 'gh-202'));
    assert.equal(payload.source_health.GitHub.failures, 1);
  } finally { global.fetch = original; }
});


test('upstream JSON parsing requires a JSON media type and accepts vendor JSON', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      return new Response(JSON.stringify({ hits: [{ objectID: '101', title: 'HN story', points: 10, num_comments: 2, created_at_i: Math.floor(Date.now() / 1000) }] }), {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    return new Response(JSON.stringify({ items: [{ id: 202, full_name: 'owner/project', description: 'GitHub project', stargazers_count: 20, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] }), {
      headers: { 'content-type': 'application/vnd.github+json; charset=utf-8' },
    });
  };
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(!payload.items.some(item => item.id === 'hn-101'));
    assert.ok(payload.items.some(item => item.id === 'gh-202'));
    assert.equal(payload.source_health['Hacker News'].failures, 1);
    assert.equal(payload.source_health.GitHub.failures, 0);
  } finally { global.fetch = original; }
});


test('malformed upstream JSON fails only the affected source refresh', async () => {
  const w = await worker();
  const original = global.fetch;
  global.fetch = async url => String(url).includes('hn.algolia.com')
    ? new Response('{"hits":[', { status: 200, headers: { 'content-type': 'application/json' } })
    : Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'GitHub project', stargazers_count: 20, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.ok(!payload.items.some(item => item.id === 'hn-101'));
    assert.ok(payload.items.some(item => item.id === 'gh-202'));
    assert.equal(payload.source_health['Hacker News'].failures, 1);
    assert.equal(payload.source_health.GitHub.failures, 0);
    assert.match(payload.source_errors.join(' '), /invalid JSON/i);
  } finally { global.fetch = original; }
});

test('Hacker News links to private-use DNS suffixes are replaced with trusted fallbacks', async () => {
  const w = await worker();
  const original = global.fetch;
  const unsafe = ['https://dashboard.internal/story', 'https://printer.home.arpa/status', 'https://service.onion/page'];
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      return Response.json({ hits: unsafe.map((value, index) => ({
        objectID: String(700 + index), title: 'Private network link', points: 1,
        num_comments: 1, created_at_i: Math.floor(Date.now() / 1000), url: value,
      })) });
    }
    return Response.json({ items: [{ id: 202, full_name: 'owner/project', description: 'GitHub project', stargazers_count: 20, created_at: new Date().toISOString(), html_url: 'https://github.com/owner/project' }] });
  };
  try {
    const DB = makeDb();
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    const hnItems = payload.items.filter(item => item.source === 'Hacker News');
    assert.equal(hnItems.length, 3);
    assert.ok(hnItems.every(item => item.url.startsWith('https://news.ycombinator.com/item?id=')));
  } finally { global.fetch = original; }
});


test('corrupt far-future retry timestamps cannot suppress a source indefinitely', async () => {
  const w = await worker(), originalFetch = global.fetch, DB = makeDb();
  const now = Date.now(), old = new Date(now - 10 * 60_000).toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: old,
    items: [],
    source_updated_at: { 'Hacker News': old, GitHub: old },
    source_health: {
      'Hacker News': { failures: 0, next_attempt_at: null },
      GitHub: { failures: 1, next_attempt_at: new Date(now + 24 * 60 * 60_000).toISOString() },
    },
  });
  let githubCalls = 0;
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      return Response.json({ hits: [{ objectID: 'retry-bound-hn', title: 'Retry bound HN', points: 2, num_comments: 1, created_at_i: Math.floor(now / 1000) }] });
    }
    githubCalls++;
    return Response.json({ items: [{ id: 990, full_name: 'owner/retry-bound', description: 'Retry bound', stargazers_count: 3, created_at: new Date(now).toISOString(), html_url: 'https://github.com/owner/retry-bound' }] });
  };
  try {
    await scheduled(w, envFor(DB), now);
    const payload = JSON.parse(DB.state.payload);
    assert.equal(githubCalls, 1);
    assert.equal(payload.source_health.GitHub.failures, 0);
    assert.equal(payload.source_health.GitHub.next_attempt_at, null);
    assert.ok(payload.items.some(item => item.id === 'gh-990'));
  } finally { global.fetch = originalFetch; }
});


test('orphaned retry timestamps do not delay sources with zero failures', async () => {
  const w = await worker(), DB = makeDb(), original = global.fetch, now = Date.now();
  const old = new Date(now - 10 * 60_000).toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: old,
    items: [],
    source_updated_at: { 'Hacker News': old, GitHub: old },
    source_health: {
      'Hacker News': { failures: 0, next_attempt_at: new Date(now + 45_000).toISOString() },
      GitHub: { failures: 0, next_attempt_at: new Date(now + 45_000).toISOString() },
    },
  });
  let hnCalls = 0, githubCalls = 0;
  global.fetch = async url => {
    if (String(url).includes('hn.algolia.com')) {
      hnCalls++;
      return Response.json({ hits: [{ objectID: 'orphan-retry-hn', title: 'Orphan retry HN', points: 2, num_comments: 1, created_at_i: Math.floor(now / 1000) }] });
    }
    githubCalls++;
    return Response.json({ items: [{ id: 991, full_name: 'owner/orphan-retry', description: 'Orphan retry', stargazers_count: 3, created_at: new Date(now).toISOString(), html_url: 'https://github.com/owner/orphan-retry' }] });
  };
  try {
    await scheduled(w, envFor(DB), now);
    const payload = JSON.parse(DB.state.payload);
    assert.equal(hnCalls, 1);
    assert.equal(githubCalls, 1);
    assert.equal(payload.source_health['Hacker News'].failures, 0);
    assert.equal(payload.source_health.GitHub.failures, 0);
    assert.ok(payload.items.some(item => item.id === 'hn-orphan-retry-hn'));
    assert.ok(payload.items.some(item => item.id === 'gh-991'));
  } finally { global.fetch = original; }
});


test('array-shaped D1 snapshots are rejected and rebuilt on scheduled refresh', async () => {
  const w = await worker(), DB = makeDb(), original = global.fetch;
  DB.state.payload = JSON.stringify([{ generated_at: new Date().toISOString(), items: [] }]);
  global.fetch = upstreamFetch();
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.equal(payload.items.length, 2);
    assert.deepEqual(Object.keys(payload.source_updated_at).sort(), ['GitHub', 'Hacker News'].sort());
    assert.equal(payload.source_health.GitHub.failures, 0);
  } finally { global.fetch = original; }
});

test('corrupt snapshot metadata and malformed cached trend rows are discarded safely', async () => {
  const w = await worker(), DB = makeDb(), original = global.fetch;
  const old = new Date(Date.now() - 10 * 60_000).toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: old,
    items: [
      null,
      { id: 'bad-score', title: 'Bad score', source: 'Hacker News', trend_score: '999', url: 'https://news.ycombinator.com/item?id=1' },
      { type: 'trend', id: 'bad-link', title: 'Bad link', desc: '', velocity: '', trend_score: 1, source: 'Hacker News', url: 'javascript:alert(1)' },
      { type: 'trend', id: 'mismatched-github', title: 'owner/expected', desc: '', velocity: '', trend_score: 1, source: 'GitHub', url: 'https://github.com/owner/other' },
      { type: 'trend', id: 'query-github', title: 'owner/project', desc: '', velocity: '', trend_score: 1, source: 'GitHub', url: 'https://github.com/owner/project?tab=readme' },
    ],
    source_updated_at: 'not-an-object',
    source_health: ['not', 'a', 'source map'],
  });
  global.fetch = upstreamFetch({ failHN: true, failGitHub: true });
  try {
    await scheduled(w, envFor(DB));
    const payload = JSON.parse(DB.state.payload);
    assert.deepEqual(payload.items, []);
    assert.deepEqual(Object.keys(payload.source_updated_at), []);
    assert.deepEqual(Object.keys(payload.source_health).sort(), ['GitHub', 'Hacker News'].sort());
    assert.deepEqual(payload.stale_sources.sort(), ['GitHub', 'Hacker News'].sort());
  } finally { global.fetch = original; }
});


test('health fails closed when the snapshot stale flag contradicts an empty stale-source list',async()=>{
 const w=await worker(),DB=makeDb(),fresh=new Date().toISOString();
 DB.state.payload=JSON.stringify({
  generated_at:fresh,stale:true,stale_sources:[],
  source_updated_at:{'Hacker News':fresh,GitHub:fresh},
  source_health:{'Hacker News':{failures:0},GitHub:{failures:0}},
 });
 const response=await w.fetch(new Request('https://worker.example/api/health'),envFor(DB));
 const data=await response.json();
 assert.equal(data.ok,false);
 assert.deepEqual(data.stale_sources,['Hacker News','GitHub']);
});


test('source retry backoff reaches the documented one-hour ceiling',async()=>{
 const w=await worker(),DB=makeDb(),original=global.fetch,now=Date.now();
 const old=new Date(now-10*60_000).toISOString();
 DB.state.payload=JSON.stringify({
  generated_at:old,items:[],
  source_updated_at:{'Hacker News':old,GitHub:old},
  source_health:{
   'Hacker News':{failures:16,next_attempt_at:new Date(now-1).toISOString(),last_success_at:old},
   GitHub:{failures:0,next_attempt_at:null,last_success_at:old},
  },
  stale_sources:['Hacker News','GitHub'],stale:true,
 });
 global.fetch=async url=>String(url).includes('hn.algolia.com')
  ? new Response('temporarily unavailable',{status:503})
  : Response.json({items:[{id:992,full_name:'owner/backoff',description:'Backoff cap',stargazers_count:2,created_at:new Date(now).toISOString(),html_url:'https://github.com/owner/backoff'}]});
 try{
  await scheduled(w,envFor(DB),now);
  const payload=JSON.parse(DB.state.payload);
  assert.equal(payload.source_health['Hacker News'].failures,17);
  assert.equal(Date.parse(payload.source_health['Hacker News'].next_attempt_at),now+60*60_000);
  assert.ok(payload.stale_sources.includes('Hacker News'));
 }finally{global.fetch=original}
});


test('health fails closed when the persisted stale flag has a non-boolean type', async () => {
  const w = await worker(), DB = makeDb(), fresh = new Date().toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: fresh, stale: 'false', stale_sources: [],
    source_updated_at: { 'Hacker News': fresh, GitHub: fresh },
    source_health: { 'Hacker News': { failures: 0 }, GitHub: { failures: 0 } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});


test('health fails closed when stale_sources contains an unknown provider', async () => {
  const w = await worker(), DB = makeDb(), fresh = new Date().toISOString();
  DB.state.payload = JSON.stringify({
    generated_at: fresh, stale: false, stale_sources: ['Untrusted Provider'],
    source_updated_at: { 'Hacker News': fresh, GitHub: fresh },
    source_health: { 'Hacker News': { failures: 0 }, GitHub: { failures: 0 } },
  });
  const response = await w.fetch(new Request('https://worker.example/api/health'), envFor(DB));
  const data = await response.json();
  assert.equal(data.ok, false);
  assert.deepEqual(data.stale_sources, ['Hacker News', 'GitHub']);
});
