// Numeric stability tests for home-loan calculators.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const root = join(__dirname, '..');

function loadPage(file, values) {
  const html = readFileSync(join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)].map(match => match[1]);
  assert.equal(scripts.length, 1, file + ' should contain one inline script');
  const elements = new Map();
  const makeElement = id => ({
    id, value: '', textContent: '', innerHTML: '', dataset: {}, firstChild: { textContent: '' },
    listeners: {},
    addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); },
    click() { for (const callback of this.listeners.click || []) callback(); }
  });
  for (const [, id] of html.matchAll(/\\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, makeElement(id));
  }
  for (const [id, value] of Object.entries(values)) {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    elements.get(id).value = String(value);
  }
  const document = {
    getElementById(id) { return elements.get(id) || null; },
    querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; },
    querySelectorAll() { return []; }
  };
  vm.runInNewContext(scripts[0], { document, Number, Math, String, Intl });
  return { elements };
}


test('Home-loan affordability: stable amortisation handles a near-zero positive rate', () => {
  const app = loadPage('home-loan-affordability-calculator.html', {
    income: 12000, existing: 0, ratio: 10, rate: '1e-10', years: 1, down: 0
  });
  assert.match(app.elements.get('result').innerHTML, /₹14,400/);
  assert.doesNotMatch(app.elements.get('result').innerHTML, /NaN|Infinity/);
});

test('Home-loan prepayment: stable EMI formula handles a near-zero positive rate', () => {
  const app = loadPage('home-loan-prepayment-calculator.html', {
    principal: 12000, rate: '1e-10', years: 1, method: 'monthly', extra: 0
  });
  assert.match(app.elements.get('result').innerHTML, /₹1,000/);
  assert.doesNotMatch(app.elements.get('result').innerHTML, /NaN|Infinity/);
});
