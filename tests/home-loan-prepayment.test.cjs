const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');

function load(values = {}) {
  const html = readFileSync(join(root, 'home-loan-prepayment-calculator.html'), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(scripts.length, 1);
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, { id, value: '', textContent: '', innerHTML: '', dataset: {}, firstChild: { textContent: '' }, listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); } });
  }
  for (const [id, value] of Object.entries(values)) elements.get(id).value = String(value);
  const document = { getElementById(id) { return elements.get(id) || null; } };
  vm.runInNewContext(scripts[0], { document, Number, Math, String, Intl, Error });
  const click = id => { for (const fn of elements.get(id).listeners.click || []) fn(); };
  const input = id => { for (const fn of elements.get(id).listeners.input || []) fn(); };
  return { elements, click, input };
}

test('monthly prepayment reduces interest and shortens tenure versus no prepayment', () => {
  const app = load({ principal: 5000000, rate: 8.5, years: 20, method: 'monthly', extra: 5000 });
  const html = app.elements.get('result').innerHTML;
  assert.match(html, /Estimated interest saved/);
  assert.match(html, /Estimated time saved:<\/strong> [1-9]\d* months/);
  assert.match(html, /Interest with prepayment/);
});

test('zero extra payment produces no interest or tenure savings', () => {
  const app = load({ principal: 1000000, rate: 8, years: 10, method: 'monthly', extra: 0 });
  const html = app.elements.get('result').innerHTML;
  assert.match(html, /Estimated interest saved<strong>₹0/);
  assert.match(html, /Estimated time saved:<\/strong> 0 months/);
});

test('annual lump sum is applied on 12-month boundaries and reduces interest', () => {
  const app = load({ principal: 1000000, rate: 8, years: 10, method: 'annual', extra: 50000 });
  assert.match(app.elements.get('result').innerHTML, /Estimated interest saved<strong>₹[1-9]/);
  assert.match(app.elements.get('result').dataset.copy, /Extra principal paid: ₹[1-9]/);
});

test('zero-interest loan has zero interest and monthly extras still shorten tenure', () => {
  const app = load({ principal: 120000, rate: 0, years: 10, method: 'monthly', extra: 1000 });
  const html = app.elements.get('result').innerHTML;
  assert.match(html, /Interest without prepayment<strong>₹0/);
  assert.match(html, /Interest with prepayment<strong>₹0/);
  assert.match(html, /Estimated time saved:<\/strong> [1-9]\d* months/);
});

test('a very large extra payment is capped at the remaining principal', () => {
  const app = load({ principal: 100000, rate: 10, years: 10, method: 'monthly', extra: 100000000 });
  assert.match(app.elements.get('result').innerHTML, /Tenure with prepayment<strong>0 years 1 months/);
  assert.match(app.elements.get('result').dataset.copy, /Extra principal paid: ₹[1-9]/);
  assert.doesNotMatch(app.elements.get('result').dataset.copy, /-₹/);
});

test('rejects blank fields and values outside documented limits', () => {
  const blank = load({ principal: 100000, rate: 8, years: 10, method: 'monthly', extra: '' });
  assert.match(blank.elements.get('result').textContent, /Complete all fields/);
  const invalid = load({ principal: 100000, rate: 41, years: 10, method: 'monthly', extra: 100 });
  assert.match(invalid.elements.get('result').textContent, /Enter valid values/);
});

test('editing a valid input clears the old copied-status message', () => {
  const app = load({ principal: 1000000, rate: 8, years: 10, method: 'monthly', extra: 1000 });
  app.elements.get('copy-status').textContent = 'Result copied.';
  app.elements.get('rate').value = '8.5';
  app.input('rate');
  assert.equal(app.elements.get('copy-status').textContent, '');
  assert.match(app.elements.get('result').innerHTML, /Regular monthly EMI/);
});

test('maximum supported principal and rate still amortise within the selected tenure', () => {
  const app = load({ principal: 1000000000, rate: 40, years: 1, method: 'monthly', extra: 0 });
  assert.match(app.elements.get('result').innerHTML, /Tenure without prepayment<strong>1 years 0 months/);
  assert.match(app.elements.get('result').innerHTML, /Estimated interest saved<strong>₹0/);
});

test('changing an input refreshes the estimate and clears stale invalid output', () => {
  const app = load({ principal: 1000000, rate: 8, years: 10, method: 'monthly', extra: 1000 });
  app.elements.get('rate').value = '41';
  app.input('rate');
  assert.match(app.elements.get('result').textContent, /Enter valid values/);
  assert.equal(app.elements.get('result').dataset.copy, undefined);
});
