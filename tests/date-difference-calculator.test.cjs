const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = readFileSync(join(__dirname, '..', 'date-difference-calculator.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, 'date difference calculator should have one executable inline script');

class Element {
  constructor(id) { this.id = id; this.value = ''; this.textContent = ''; this.listeners = {}; this.innerHTML = ''; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event = {}) { for (const fn of this.listeners[type] || []) fn({ target: this, ...event }); }
  click() { this.dispatch('click'); }
}

function calculate(start, end) {
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, new Element(id));
  }
  elements.get('start-date').value = start;
  elements.get('end-date').value = end;
  const document = {
    querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; },
    querySelectorAll(selector) {
      return selector === '.calculator-panel input'
        ? [elements.get('start-date'), elements.get('end-date')]
        : [];
    }
  };
  vm.runInNewContext(scripts[0][1], { document, Date, Number, Math, String });
  elements.get('calculate').click();
  return {
    result: elements.get('result').textContent,
    stats: elements.get('stats').innerHTML
  };
}

test('same date returns zero elapsed, business and weekend days', () => {
  const out = calculate('2026-12-30', '2026-12-30');
  assert.equal(out.result, '0 years · 0 months · 0 days');
  assert.match(out.stats, /Total days<\/small><strong>0/);
  assert.match(out.stats, /Business days<\/small><strong>0/);
  assert.match(out.stats, /Weekend days<\/small><strong>0/);
});

test('one calendar day across a weekday counts one business day', () => {
  const out = calculate('2026-12-28', '2026-12-29');
  assert.equal(out.result, '0 years · 0 months · 1 days');
  assert.ok(out.stats.includes('Business days</small><strong>1'));
});

test('weekend-only interval has zero business days', () => {
  const out = calculate('2026-12-25', '2026-12-27');
  assert.match(out.stats, /Total days<\/small><strong>2/);
  assert.match(out.stats, /Business days<\/small><strong>0/);
  assert.match(out.stats, /Weekend days<\/small><strong>2/);
});

test('business-day counting excludes the start and includes the end', () => {
  const out = calculate('2026-12-25', '2026-12-28');
  assert.ok(out.stats.includes('Business days</small><strong>1'));
  assert.match(out.stats, /Weekend days<\/small><strong>2/);
});

test('leap-day interval counts both elapsed calendar days', () => {
  const out = calculate('2024-02-28', '2024-03-01');
  assert.equal(out.result, '0 years · 0 months · 2 days');
  assert.match(out.stats, /Total days<\/small><strong>2/);
});

test('calendar month duration clamps at the last valid day of shorter months', () => {
  const out = calculate('2025-01-31', '2025-02-28');
  assert.equal(out.result, '0 years · 1 months · 0 days');
  assert.ok(out.stats.includes('Total days</small><strong>28'));
});

test('calendar year duration crosses leap day correctly', () => {
  const out = calculate('2024-02-29', '2025-02-28');
  assert.equal(out.result, '1 years · 0 months · 0 days');
});

test('invalid dates are rejected instead of being normalized', () => {
  const out = calculate('2025-02-29', '2025-03-01');
  assert.equal(out.result, 'Enter two valid calendar dates.');
  assert.equal(out.stats, '');
});

test('end dates before start dates are rejected', () => {
  const out = calculate('2026-12-30', '2026-12-29');
  assert.equal(out.result, 'End date must be on or after the start date.');
  assert.equal(out.stats, '');
});

test('accepts and calculates dates in years 0001 through 0099', () => {
  const out = calculate('0001-01-01', '0001-01-02');
  assert.equal(out.result, '0 years · 0 months · 1 days');
  assert.ok(out.stats.includes('Total days</small><strong>1'));
  assert.ok(out.stats.includes('Business days</small><strong>1'));
});

test('clamps early-year month ends without JavaScript Date.UTC year remapping', () => {
  const out = calculate('0099-01-31', '0099-02-28');
  assert.equal(out.result, '0 years · 1 months · 0 days');
  assert.ok(out.stats.includes('Total days</small><strong>28'));
});

test('calculates elapsed days across the year 0099 to 0100 boundary', () => {
  const out = calculate('0099-12-31', '0100-01-01');
  assert.equal(out.result, '0 years · 0 months · 1 days');
  assert.ok(out.stats.includes('Total days</small><strong>1'));
});
