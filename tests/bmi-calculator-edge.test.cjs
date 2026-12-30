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

test('BMI: rejects blank, zero and negative metric measurements', () => {
  for (const values of [{ weight: '', height: 175 }, { weight: 70, height: '' }, { weight: 0, height: 175 }, { weight: 70, height: 0 }, { weight: -1, height: 175 }, { weight: 70, height: -1 }]) {
    const el = loadBMI(values);
    el.calculate.click();
    assert.match(el.result.textContent, /positive weight and a valid height/);
  }
});

test('BMI: classifies values at standard adult screening boundaries', () => {
  const cases = [
    { weight: 18.5 * 1.75 * 1.75, height: 175, expected: 'Standard adult range' },
    { weight: 25 * 1.75 * 1.75, height: 175, expected: 'Above standard adult range' },
    { weight: 30 * 1.75 * 1.75, height: 175, expected: 'High adult BMI range' },
  ];
  for (const item of cases) {
    const el = loadBMI({ weight: item.weight, height: item.height });
    el.calculate.click();
    assert.match(el.result.textContent, new RegExp(item.expected));
  }
});

test('BMI: imperial pounds and feet/inches match the equivalent metric result', () => {
  const metric = loadBMI({ units: 'metric', weight: 70, height: 175 });
  metric.calculate.click();
  const imperial = loadBMI({ units: 'imperial', weight: 70 / 0.45359237, feet: 5, inches: 8.89763779527559 });
  imperial.calculate.click();
  assert.match(metric.result.textContent, /BMI: 22\.9/);
  assert.match(imperial.result.textContent, /BMI: 22\.9/);
});

test('BMI: rejects an imperial negative weight and negative inches', () => {
  const negativeWeight = loadBMI({ units: 'imperial', weight: -150, feet: 5, inches: 9 });
  negativeWeight.calculate.click();
  assert.match(negativeWeight.result.textContent, /positive weight and a valid height/);
  const negativeInches = loadBMI({ units: 'imperial', weight: 150, feet: 5, inches: -1 });
  negativeInches.calculate.click();
  assert.match(negativeInches.result.textContent, /positive weight and a valid height/);
});

test('BMI: reports numeric underflow instead of misclassifying a zero result', () => {
  const el = loadBMI({ weight: 70, height: '1e200' });
  el.calculate.click();
  assert.match(el.result.textContent, /outside the supported numeric range/);
});
