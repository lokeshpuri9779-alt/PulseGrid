const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadAverage() {
  const html = readFileSync(join(__dirname, '..', 'average-calculator.html'), 'utf8');
  const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  assert.ok(script);
  const make = value => ({ value: String(value ?? ''), textContent: '', innerHTML: '', listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }, click() { for (const fn of this.listeners.click || []) fn(); } });
  const elements = { values: make('2, 4, 6'), result: make(), stats: make(), 'count-hint': make(), calculate: make(), 'copy-result': make(), 'copy-status': make() };
  const document = { querySelector(selector) { return elements[selector.replace(/^#/, '')] || null; }, querySelectorAll() { return []; } };
  vm.runInNewContext(script, { document, Number, Math, String, Map, navigator: {} });
  return elements;
}

test('Average calculator recalculates edited values and clears stale copy status', () => {
  const el = loadAverage();
  assert.match(el.result.textContent, /Mean: 4/);
  el['copy-status'].textContent = 'Result copied.';
  el.values.value = '10, 20, 30';
  for (const fn of el.values.listeners.input || []) fn();
  assert.match(el.result.textContent, /Mean: 20/);
  assert.equal(el['copy-status'].textContent, '');
});


test('Average calculator rejects input containing only separators and whitespace', () => {
  const el = loadAverage();
  el.values.value = ' , ; \\n ; , ';
  for (const fn of el.values.listeners.input || []) fn();
  assert.equal(el.result.textContent, 'Enter at least one number.');
  assert.equal(el['count-hint'].textContent, 'No values entered.');
  assert.equal(el.stats.innerHTML, '');
});
