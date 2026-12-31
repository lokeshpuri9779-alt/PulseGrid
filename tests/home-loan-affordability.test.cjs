const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = readFileSync(join(__dirname, '..', 'home-loan-affordability-calculator.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert.equal(script.length, 1);

function load(values = {}) {
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, {
      id, value: '', textContent: '', innerHTML: '', dataset: {}, listeners: {},
      addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    });
  }
  for (const [id, value] of Object.entries(values)) elements.get(id).value = String(value);
  const document = { getElementById(id) { return elements.get(id) || null; } };
  vm.runInNewContext(script[0], { document, Number, Math, String, Intl, Error, Object });
  const click = id => { for (const fn of elements.get(id).listeners.click || []) fn(); };
  const input = id => { for (const fn of elements.get(id).listeners.input || []) fn(); };
  return { elements, click, input };
}

test('standard affordability example calculates EMI capacity and property budget', () => {
  const app = load({ income: 100000, existing: 10000, ratio: 50, rate: 8.5, years: 20, down: 1000000 });
  const output = app.elements.get('result').innerHTML;
  assert.match(output, /Estimated new-loan EMI capacity/);
  assert.match(output, /₹40,000/);
  assert.match(output, /Interest-rate sensitivity/);
  assert.match(app.elements.get('result').dataset.copy, /Estimated loan:/);
});

test('zero-interest loan uses the linear principal formula', () => {
  const app = load({ income: 100000, existing: 10000, ratio: 50, rate: 0, years: 20, down: 0 });
  assert.match(app.elements.get('result').innerHTML, /₹96,00,000/);
});

test('existing EMIs at or above the ceiling leave no new EMI capacity', () => {
  const app = load({ income: 100000, existing: 50000, ratio: 50, rate: 8, years: 20, down: 500000 });
  assert.match(app.elements.get('result').innerHTML, /Estimated new-loan EMI capacity<strong>₹0/);
  assert.match(app.elements.get('result').innerHTML, /Illustrative loan amount<strong>₹0/);
});

test('higher interest-rate scenarios support a smaller loan principal', () => {
  const app = load({ income: 100000, existing: 0, ratio: 50, rate: 8, years: 20, down: 0 });
  const rows = [...app.elements.get('result').innerHTML.matchAll(/<tr><td>([\d.]+)%<\/td><td>([^<]+)<\/td><\/tr>/g)];
  assert.equal(rows.length, 3);
  const values = rows.map(row => Number(row[2].replace(/[^\d.]/g, '')));
  assert.ok(values[0] > values[1] && values[1] > values[2]);
});

test('rejects blank inputs and negative existing EMI or down payment', () => {
  const blank = load({ income: 100000, existing: 0, ratio: 50, rate: 8, years: 20, down: '' });
  assert.match(blank.elements.get('result').textContent, /Complete all fields/);
  const negative = load({ income: 100000, existing: -1, ratio: 50, rate: 8, years: 20, down: 0 });
  assert.match(negative.elements.get('result').textContent, /Enter valid values/);
});

test('enforces documented income, existing EMI and down-payment maximums', () => {
  for (const values of [
    { income: 100000001, existing: 0, ratio: 50, rate: 8, years: 20, down: 0 },
    { income: 100000, existing: 100000001, ratio: 50, rate: 8, years: 20, down: 0 },
    { income: 100000, existing: 0, ratio: 50, rate: 8, years: 20, down: 1000000001 }
  ]) {
    const app = load(values);
    assert.match(app.elements.get('result').textContent, /Enter valid values/);
  }
});

test('rejects ratio, rate and tenure outside their allowed ranges', () => {
  for (const values of [
    { income: 100000, existing: 0, ratio: 9, rate: 8, years: 20, down: 0 },
    { income: 100000, existing: 0, ratio: 50, rate: 41, years: 20, down: 0 },
    { income: 100000, existing: 0, ratio: 50, rate: 8, years: 41, down: 0 }
  ]) {
    const app = load(values);
    assert.match(app.elements.get('result').textContent, /Enter valid values/);
  }
});

test('editing a valid input clears the old copied-status message', () => {
  const app = load({ income: 100000, existing: 0, ratio: 50, rate: 8, years: 20, down: 0 });
  app.elements.get('copy-status').textContent = 'Result copied.';
  app.elements.get('rate').value = '8.5';
  app.input('rate');
  assert.equal(app.elements.get('copy-status').textContent, '');
  assert.match(app.elements.get('result').innerHTML, /Illustrative loan amount/);
});

test('recalculates when a user corrects an initially invalid input', () => {
  const app = load({ income: 100000001, existing: 0, ratio: 50, rate: 8, years: 20, down: 0 });
  assert.match(app.elements.get('result').textContent, /Enter valid values/);
  app.elements.get('income').value = '100000';
  app.input('income');
  assert.match(app.elements.get('result').innerHTML, /Illustrative loan amount/);
  assert.match(app.elements.get('result').dataset.copy, /Estimated loan:/);
});

test('clears stale copied result after an edited input becomes invalid', () => {
  const app = load({ income: 100000, existing: 0, ratio: 50, rate: 8, years: 20, down: 0 });
  app.elements.get('income').value = '100000001';
  app.input('income');
  assert.match(app.elements.get('result').textContent, /Enter valid values/);
  assert.equal(app.elements.get('result').dataset.copy, undefined);
});
