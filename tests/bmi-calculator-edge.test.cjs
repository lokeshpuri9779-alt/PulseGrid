const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadBMI({ units = 'metric', weight = 70, height = 175, feet = 5, inches = 9 } = {}) {
  const html = readFileSync(join(__dirname, '..', 'bmi-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]).at(-1);
  assert.ok(script, 'BMI calculator inline script should exist');
  const make = (id, value = '') => ({ id, value: String(value), textContent: '', hidden: false, firstChild: { textContent: '' }, listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }, click() { for (const fn of this.listeners.click || []) fn(); } });
  const ids = ['units','w','h','feet','inches','result','calculate','height-metric','height-imperial','weight-label'];
  const elements = Object.fromEntries(ids.map(id => [id, make(id)]));
  elements.units.value = units; elements.w.value = String(weight); elements.h.value = String(height); elements.feet.value = String(feet); elements.inches.value = String(inches);
  const document = { querySelector(s) { return elements[s.replace(/^#/, '')] || null; }, querySelectorAll() { return []; } };
  vm.runInNewContext(script, { document, Number, Math, String, navigator: {} });
  return elements;
}

test('BMI: calculates metric inputs', () => {
  const el = loadBMI();
  el.calculate.click();
  assert.match(el.result.textContent, /BMI: 22.9/);
});

test('BMI: rejects fractional feet instead of silently accepting invalid height units', () => {
  const el = loadBMI({ units: 'imperial', feet: 5.5, inches: 9 });
  el.calculate.click();
  assert.match(el.result.textContent, /valid height/);
});

test('BMI: rejects 12 inches and missing imperial height components', () => {
  const invalidInches = loadBMI({ units: 'imperial', feet: 5, inches: 12 });
  invalidInches.calculate.click();
  assert.match(invalidInches.result.textContent, /valid height/);
  const missing = loadBMI({ units: 'imperial', feet: '', inches: 9 });
  missing.calculate.click();
  assert.match(missing.result.textContent, /valid height/);
});
