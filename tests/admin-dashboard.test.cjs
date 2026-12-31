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
  const document = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, makeNode()); return nodes.get(id); }, createElement(tag) { const node = makeNode(); node.tagName = tag; created.push(node); return node; } };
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
test('dashboard safely reports missing telemetry module', () => { const h = harness(); assert.match(h.nodes.get('consentStatus').textContent, /unavailable/i); });
test('dashboard initializes consent and local usage summaries', () => { const a = api(); a.state.enabled = true; a.state.events = [{ name: 'tool_saved', data: { saved: true } }]; a.state.usage = { bmi: { views: 2, uses: 3 } }; const h = harness({ api: a }); assert.equal(h.nodes.get('consentToggle').checked, true); assert.equal(h.nodes.get('count').textContent, '1'); assert.equal(h.nodes.get('saved').textContent, '1'); assert.equal(h.nodes.get('tracked').textContent, '1'); assert.match(h.nodes.get('toolScores').children[0].textContent, /bmi: 8 weighted actions/); });
test('search terms are rendered as text, never interpreted as markup', () => { const a = api(); a.state.events = [{ name: 'search', data: { q: '<img src=x onerror=alert(1)>' } }]; const h = harness({ api: a }); assert.equal(h.nodes.get('searches').children[0].textContent, '<img src=x onerror=alert(1)>: 1'); assert.equal(h.nodes.get('searches').children[0].innerHTML, ''); });
test('unmatched searches and recent event summaries are displayed', () => { const a = api(); a.state.events = [{ name: 'search_unmatched', data: { q: 'rare tool' }, ts: 'today' }]; const h = harness({ api: a }); assert.match(h.nodes.get('unmet').children[0].textContent, /rare tool: 1/); assert.match(h.nodes.get('events').textContent, /search_unmatched/); });
test('consent toggle updates telemetry consent', () => { const a = api(), h = harness({ api: a }); h.nodes.get('consentToggle').listeners.change({ currentTarget: { checked: true } }); assert.equal(a.state.enabled, true); assert.deepEqual(a.state.opted, [true]); });
test('clear button clears local analytics and refreshes dashboard', () => { const a = api(); a.state.events = [{ name: 'tool_use' }]; const h = harness({ api: a }); h.nodes.get('clearData').click(); assert.equal(a.state.cleared, 1); assert.equal(h.nodes.get('count').textContent, '0'); assert.match(h.nodes.get('consentStatus').textContent, /Local analytics cleared/); });
test('export creates an aggregate JSON download', () => { const a = api(), h = harness({ api: a }); h.nodes.get('exportData').click(); assert.equal(h.downloads.length, 1); const link = h.created.find(node => node.tagName === 'a'); assert.ok(link); assert.equal(link.download, 'pulsegrid-local-summary.json'); assert.equal(link.href, 'blob:test'); });


test('admin dashboard uses project-relative assets and navigation on GitHub Pages', () => {
  const html = fs.readFileSync(new URL('../admin.html', 'file://' + __filename), 'utf8');
  for (const path of ['assets/styles.css', 'assets/telemetry.js', 'assets/admin.js', 'privacy.html']) {
    assert.ok(html.includes(path), 'admin dashboard should reference ' + path);
  }
  assert.match(html, /href="\.\/"[^>]*>Home/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?:assets\/|privacy\.html|")/);
});

test('PDF editor experiment links back to the PulseGrid project root', () => {
  const html = fs.readFileSync(new URL('../pdf-editor-experiment/index.html', 'file://' + __filename), 'utf8');
  assert.ok(html.includes('href="../favicon.svg"'), 'PDF editor should load the shared project favicon');
  assert.match(html, /<a class="brand" href="\.\.\/" title="Leafline">/, 'PDF editor brand should navigate to PulseGrid root');
  assert.doesNotMatch(html, /href="\.\/favicon\.svg"|<a class="brand" href="\.\/" title="Leafline">/);
});


test('homepage age calculator preserves four-digit years below 0100', () => {
  const source = fs.readFileSync(new URL('../app.js', 'file://' + __filename), 'utf8');
  assert.ok(source.includes('d.setFullYear(y0,m0-1,d0)'), 'age modal should set the full year explicitly');
  assert.ok(!source.includes('new Date(y0,m0-1,d0)'), 'age modal must avoid Date constructor year remapping for 0–99');
});

test('homepage EMI calculator uses a stable formula and rejects non-finite results', () => {
  const source = fs.readFileSync(new URL('../app.js', 'file://' + __filename), 'utf8');
  assert.ok(source.includes('p*r/(1-Math.pow(1+r,-n))'), 'homepage EMI should avoid exponential overflow in the numerator');
  assert.ok(source.includes('if(!valid(m,total,interest))return show("Result is outside the supported numeric range.")'), 'homepage EMI should reject unsupported results');
  assert.ok(!source.includes('p*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1)'), 'homepage EMI must not use the overflow-prone formula');
});

test('homepage no-results message is exposed when search filters hide every tool', () => {
  const html = fs.readFileSync(new URL('../index.html', 'file://' + __filename), 'utf8');
  const match = html.match(/<p class="empty" id="no-results"([^>]*)>/);
  assert.ok(match, 'homepage should retain its no-results message');
  assert.doesNotMatch(match[1], /aria-hidden\s*=\s*["']true["']/i, 'visible no-results feedback must remain available to assistive technology');
});

test('homepage search field has a visible focus-within indicator', () => {
  const css = fs.readFileSync(new URL('../styles.css', 'file://' + __filename), 'utf8');
  assert.match(css, /\.search:focus-within\s*\{[^}]*outline\s*:\s*3px solid var\(--lime\)/, 'keyboard focus on the search field should be visibly indicated');
});

test('homepage date difference calculator handles years below 0100 without Date.UTC remapping', () => {
  const source = fs.readFileSync(new URL('../app.js', 'file://' + __filename), 'utf8');
  assert.ok(source.includes('date.setUTCFullYear(year,month,day)'), 'homepage date helper should preserve four-digit years 0001–0099');
  const start = source.indexOf('dateDifference:{');
  const end = source.indexOf('\nage:{', start);
  assert.ok(start >= 0 && end > start, 'date difference definition should exist');
  const definition = source.slice(start, end);
  assert.ok(definition.includes('utcDate(y,m-1,d)'), 'date parsing should use the year-safe UTC helper');
  assert.ok(definition.includes('utcDate(first.getUTCFullYear(),first.getUTCMonth()+1,0)'), 'month arithmetic should use the year-safe UTC helper');
  assert.doesNotMatch(definition, /Date\.UTC\(/, 'date difference must not use Date.UTC for years 0–99');
});
