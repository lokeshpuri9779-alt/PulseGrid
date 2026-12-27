const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(new URL('../assets/listings.js', 'file://' + __filename), 'utf8')
  .replace("import {verifiedDeals,verifiedOpportunities} from './listings-core.mjs';", 'const verifiedDeals=()=>[];const verifiedOpportunities=()=>[];');

async function harness({ endpoint = 'https://worker.example/api/trends', health = null, failHealth = false } = {}) {
  const nodes = new Map();
  const document = { hidden: false, getElementById(id) { if (!nodes.has(id)) nodes.set(id, { textContent: '', innerHTML: '' }); return nodes.get(id); } };
  const calls = [];
  const fetch = async url => {
    calls.push(String(url));
    if (String(url).includes('/api/health')) {
      if (failHealth) throw new Error('offline');
      return Response.json(health || { ok: true, age_seconds: 0, stale_sources: [], source_updated_at: {}, source_refresh_interval_seconds: { 'Hacker News': 60, GitHub: 300 } });
    }
    return Response.json({ schema_version: 1, updated_at: null, items: [] });
  };
  const window = { PULSEGRID_TREND_API: endpoint };
  vm.runInNewContext(source, { window, document, location: { href: 'https://pulsegrid.example/' }, fetch, URL, Response, AbortController, setTimeout, clearTimeout, setInterval() { return 1; }, clearInterval() {}, Date, Math, Number, String, Array, JSON, Promise });
  await new Promise(resolve => setTimeout(resolve, 10));
  return { nodes, calls };
}

test('homepage health summary shows each source age and refresh cadence', async () => {
  const now = Date.now();
  const h = await harness({ health: { ok: true, age_seconds: 4, stale_sources: [], source_updated_at: { 'Hacker News': new Date(now - 10_000).toISOString(), GitHub: new Date(now - 100_000).toISOString() }, source_refresh_interval_seconds: { 'Hacker News': 60, GitHub: 300 } } });
  assert.match(h.nodes.get('sourceHealth').textContent, /Live source healthy/);
  assert.match(h.nodes.get('sourceHealth').textContent, /Hacker News: 10s old · refresh every 60s/);
  assert.match(h.nodes.get('sourceHealth').textContent, /GitHub: 100s old · refresh every 300s/);
});

test('homepage reports a degraded source while preserving per-source freshness details', async () => {
  const now = Date.now();
  const h = await harness({ health: { ok: false, age_seconds: 20, stale_sources: ['GitHub'], source_updated_at: { 'Hacker News': new Date(now - 8_000).toISOString(), GitHub: new Date(now - 7200_000).toISOString() }, source_refresh_interval_seconds: { 'Hacker News': 60, GitHub: 300 } } });
  assert.match(h.nodes.get('sourceHealth').textContent, /Partially degraded · GitHub unavailable/);
  assert.match(h.nodes.get('sourceHealth').textContent, /Hacker News: 8s old/);
  assert.match(h.nodes.get('sourceHealth').textContent, /GitHub: 7200s old/);
});

test('homepage clearly reports when the Worker endpoint is not configured', async () => {
  const h = await harness({ endpoint: '' });
  assert.match(h.nodes.get('sourceHealth').textContent, /Live refresh not connected/);
  assert.equal(h.calls.some(url => url.includes('/api/health')), false);
});

test('homepage falls back safely when the health endpoint is unreachable', async () => {
  const h = await harness({ failHealth: true });
  assert.match(h.nodes.get('sourceHealth').textContent, /Live source unreachable · fallback active/);
});


test('homepage marks missing or future source timestamps as unknown', async () => {
  const h = await harness({ health: { ok: false, age_seconds: 'unavailable', stale_sources: ['Hacker News', 'GitHub'], source_updated_at: { 'Hacker News': new Date(Date.now() + 120_000).toISOString() } } });
  assert.match(h.nodes.get('sourceHealth').textContent, /Hacker News: age unknown · refresh every 60s/);
  assert.match(h.nodes.get('sourceHealth').textContent, /GitHub: age unknown · refresh every 300s/);
});
