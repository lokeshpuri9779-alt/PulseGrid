const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync(new URL('../assets/trend-visibility.mjs', \`file://\${__filename}\`), 'utf8');
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
let modulePromise;
async function select() {
  if (!modulePromise) modulePromise = import(moduleUrl);
  return (await modulePromise).selectVisibleTrends;
}
const NOW = Date.parse('2026-12-27T00:00:00.000Z');
function fresh(items, overrides = {}) {
  return {
    generated_at: new Date(NOW - 60_000).toISOString(),
    source_updated_at: {
      'Hacker News': new Date(NOW - 120_000).toISOString(),
      GitHub: new Date(NOW - 180_000).toISOString(),
    },
    stale_sources: [],
    items,
    ...overrides,
  };
}
const hn = (id = 'hn-1', extra = {}) => ({
  type: 'trend', id, title: 'Fresh story', source: 'Hacker News',
  url: 'https://news.ycombinator.com/item?id=1', ...extra,
});

test('seed placeholder trend feed is never shown as live data', async () => {
  const selectVisibleTrends = await select();
  const seed = JSON.parse(fs.readFileSync(new URL('../data/trends.json', \`file://\${__filename}\`), 'utf8'));
  assert.deepEqual(selectVisibleTrends(seed, NOW), []);
});

test('fresh items from both trusted sources remain visible', async () => {
  const selectVisibleTrends = await select();
  const data = fresh([hn(), hn('gh-1', {
    source: 'GitHub', title: 'owner/project',
    url: 'https://github.com/owner/project',
  })]);
  assert.equal(selectVisibleTrends(data, NOW).length, 2);
});

test('items from a source marked stale are hidden', async () => {
  const selectVisibleTrends = await select();
  const data = fresh([hn()], { stale_sources: ['Hacker News'] });
  assert.deepEqual(selectVisibleTrends(data, NOW), []);
});

test('untrusted source names are hidden', async () => {
  const selectVisibleTrends = await select();
  assert.deepEqual(selectVisibleTrends(fresh([hn('x', { source: 'Seed' })]), NOW), []);
});

test('non-HTTPS external URLs are hidden', async () => {
  const selectVisibleTrends = await select();
  assert.deepEqual(selectVisibleTrends(fresh([hn('x', { url: 'javascript:alert(1)' })]), NOW), []);
});

test('duplicate trend IDs are emitted only once', async () => {
  const selectVisibleTrends = await select();
  assert.equal(selectVisibleTrends(fresh([hn('same'), hn('same')]), NOW).length, 1);
});

test('stale and implausibly future source timestamps are hidden', async () => {
  const selectVisibleTrends = await select();
  const stale = fresh([hn()], { source_updated_at: { 'Hacker News': new Date(NOW - 3 * 60 * 60 * 1000).toISOString() } });
  assert.deepEqual(selectVisibleTrends(stale, NOW), []);
  const future = fresh([hn()], { source_updated_at: { 'Hacker News': new Date(NOW + 5 * 60_000).toISOString() } });
  assert.deepEqual(selectVisibleTrends(future, NOW), []);
});
