const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(new URL('../assets/admin.js', 'file://' + __filename), 'utf8');
function harness({ api = null } = {}) {
  const nodes = new Map();
  const makeNode = () => ({ textContent: '', innerHTML: '', checked: false, disabled: false, className: '', children: [], listeners: {},
    replaceChildren() { this.children = []; }, append(child) { this.children.push(child); },
    addEventListener(name, fn) { this.listeners[name] = fn; }, click() { this.listeners.click?.({ currentTarget: this, target: this }); } });
  const created = [];
  const document = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, makeNode()); return nodes.get(id); }, createElement() { const node = makeNode(); created.push(node); return node; } };
  const downloads = [];
  const URL = { createObjectURL(blob) { downloads.push(blob); return 'blob:test'; }, revokeObjectURL() {} };
  const window = { pgTelemetry: api };
  vm.runInNewContext(source, { window, document, URL, Blob, JSON, Number, Math, Object, String, setTimeout(fn) { fn(); } });
  return { nodes, downloads, document, created };
}
function api(overrides = {}) {
  const state = { enabled: false, cleared: 0, opted: [], events: [], usage: {} };
  return { state, enabled: () => state.enabled, setEnabled(value) { state.enabled = value; state.opted.push(value); if (!value) this.clear(); },
    clear() { state.cleared++; state.events = []; state.usage = {}; }, snapshot: () => ({ events: state.events, usage: state.usage }),
    exportSummary: () => ({ format: 'test-summary', event_counts: { tool_use: 1 }, tool_usage: {} }), ...overrides };
}
test('dashboard safely reports missing telemetry module', () => { const h = harness(); assert.match(h.nodes.get('consentStatus').textContent, /unavailable/i); assert.equal(h.nodes.get('consentToggle').disabled, true); });
test('dashboard initializes consent and local usage summaries', () => { const a = api(); a.state.enabled = true; a.state.events = [{ name: 'tool_saved', data: { saved: true } }]; a.state.usage = { bmi: { views: 2, uses: 3 } }; const h = harness({ api: a }); assert.equal(h.nodes.get('consentToggle').checked, true); assert.equal(h.nodes.get('count').textContent, 1); assert.equal(h.nodes.get('saved').textContent, 0); assert.equal(h.nodes.get('tracked').textContent, 1); assert.match(h.nodes.get('toolScores').innerHTML, /Local score 17/); });
test('search terms are rendered as escaped text, never interpreted as markup', () => { const a = api(); a.state.events = [{ name: 'search', data: { q: '<img src=x onerror=alert(1)>' } }]; const h = harness({ api: a }); const html = h.nodes.get('searches').innerHTML; assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/); assert.doesNotMatch(html, /<img/); });
test('unmatched searches and recent event summaries are displayed', () => { const a = api(); a.state.events = [{ name: 'search_no_match', data: { q: 'rare tool' }, ts: 'today' }]; const h = harness({ api: a }); assert.match(h.nodes.get('unmet').innerHTML, /rare tool/); assert.match(h.nodes.get('events').textContent, /search_no_match/); });
test('consent toggle updates telemetry consent', () => { const a = api(), h = harness({ api: a }); h.nodes.get('consentToggle').listeners.change({ target: { checked: true } }); assert.equal(a.state.enabled, true); assert.deepEqual(a.state.opted, [true]); });
test('clear button clears local analytics and refreshes dashboard', () => { const a = api(); a.state.events = [{ name: 'tool_use' }]; const h = harness({ api: a }); h.nodes.get('clearData').click(); assert.equal(a.state.cleared, 1); assert.equal(h.nodes.get('count').textContent, 0); assert.match(h.nodes.get('consentStatus').textContent, /Off/); });
test('export creates an aggregate JSON download', () => { const a = api(), h = harness({ api: a }); h.nodes.get('exportData').click(); assert.equal(h.downloads.length, 1); assert.equal(h.created.length, 1); assert.equal(h.created[0].download, 'pulsegrid-local-summary.json'); assert.equal(h.created[0].href, 'blob:test'); });
