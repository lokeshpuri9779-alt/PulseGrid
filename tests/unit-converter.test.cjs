const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = readFileSync(join(__dirname, '..', 'unit-converter.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, 'unit converter should have one executable inline script');

class Element {
  constructor(id) { this.id = id; this.value = ''; this.textContent = ''; this.listeners = {}; this.innerHTML = ''; this.options = []; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event = {}) { for (const fn of this.listeners[type] || []) fn({ target: this, ...event }); }
  click() { this.dispatch('click'); }
  set innerHTML(value) {
    this._innerHTML = value;
    this.options = [...value.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(([, value, label]) => ({ value, label }));
    if (this.options.length && !this.options.some(option => option.value === this.value)) this.value = this.options[0].value;
  }
  get innerHTML() { return this._innerHTML || ''; }
}

function setup({ category = 'length', from = 'm', to = 'km', value = '' } = {}) {
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) if (!elements.has(id)) elements.set(id, new Element(id));
  const categoryElement = elements.get('category');
  categoryElement.value = category;
  elements.get('value').value = String(value);
  const document = {
    querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; },
    querySelectorAll() { return [...elements.values()].filter(element => ["category", "from", "to", "value"].includes(element.id)); }
  };
  vm.runInNewContext(scripts[0][1], { document, Number, Math, String });
  elements.get('from').value = from;
  elements.get('to').value = to;
  return elements;
}

function convert(options) {
  const elements = setup(options);
  elements.get('calculate').click();
  return elements.get('result').textContent;
}

test('length: centimetres to inches uses the exact 2.54 cm ratio', () => {
  assert.equal(convert({ from: 'cm', to: 'in', value: 2.54 }), '1 in');
});

test('length: feet to metres uses the exact international foot', () => {
  assert.equal(convert({ from: 'ft', to: 'm', value: 1 }), '0.3048 m');
});

test('weight: kilograms to pounds uses the standard avoirdupois factor', () => {
  assert.equal(convert({ category: 'weight', from: 'kg', to: 'lb', value: 1 }), '2.2046226 lb');
});

test('weight: ounces to grams uses the standard conversion factor', () => {
  assert.equal(convert({ category: 'weight', from: 'oz', to: 'g', value: 1 }), '28.3495231 g');
});

test('temperature: zero Celsius equals 32 Fahrenheit', () => {
  assert.equal(convert({ category: 'temperature', from: 'c', to: 'f', value: 0 }), '32 °F');
});

test('temperature: negative Celsius values convert correctly', () => {
  assert.equal(convert({ category: 'temperature', from: 'c', to: 'f', value: -40 }), '-40 °F');
});

test('temperature: rejects values below absolute zero in Celsius and Fahrenheit', () => {
  assert.equal(convert({ category: 'temperature', from: 'c', to: 'f', value: -273.16 }), 'Temperature cannot be below absolute zero.');
  assert.equal(convert({ category: 'temperature', from: 'f', to: 'c', value: -459.68 }), 'Temperature cannot be below absolute zero.');
});

test('temperature: accepts absolute zero in Celsius and Fahrenheit', () => {
  assert.equal(convert({ category: 'temperature', from: 'c', to: 'f', value: -273.15 }), '-459.67 °F');
  assert.equal(convert({ category: 'temperature', from: 'f', to: 'c', value: -459.67 }), '-273.15 °C');
});

test('same-unit conversions preserve the value', () => {
  assert.equal(convert({ from: 'km', to: 'km', value: 12.5 }), '12.5 km');
  assert.equal(convert({ category: 'temperature', from: 'f', to: 'f', value: 72 }), '72 °F');
});

test('blank and non-finite numeric inputs are rejected', () => {
  assert.equal(convert({ value: '' }), 'Enter a valid value.');
  assert.equal(convert({ value: 'Infinity' }), 'Enter a valid value.');
});

test('negative length and weight values are rejected', () => {
  assert.match(convert({ from: 'm', to: 'cm', value: -1 }), /Negative values are not valid/);
  assert.match(convert({ category: 'weight', from: 'kg', to: 'g', value: -1 }), /Negative values are not valid/);
});

test('length and weight overflow are reported instead of displaying Infinity', () => {
  assert.equal(convert({ from: 'km', to: 'cm', value: '1.7e308' }), 'Result is outside the supported numeric range.');
  assert.equal(convert({ category: 'weight', from: 'kg', to: 'g', value: '1.7e308' }), 'Result is outside the supported numeric range.');
});

test('temperature overflow is reported instead of displaying Infinity', () => {
  assert.equal(convert({ category: 'temperature', from: 'c', to: 'f', value: '1.7e308' }), 'Result is outside the supported numeric range.');
});


test('editing a value invalidates the previous conversion and copy status', () => {
  const elements = setup({ from: 'm', to: 'km', value: 2500 });
  elements.get('calculate').click();
  assert.equal(elements.get('result').textContent, '2.5 km');
  elements.get('copy-status').textContent = 'Result copied.';
  elements.get('value').value = '3000';
  elements.get('value').dispatch('input');
  assert.equal(elements.get('result').textContent, 'Values changed. Convert again.');
  assert.equal(elements.get('copy-status').textContent, '');
});

test('changing category or units invalidates the previous conversion', () => {
  const elements = setup({ from: 'm', to: 'km', value: 1000 });
  elements.get('calculate').click();
  elements.get('from').dispatch('change');
  assert.equal(elements.get('result').textContent, 'Values changed. Convert again.');
  elements.get('calculate').click();
  elements.get('category').value = 'weight';
  elements.get('category').dispatch('change');
  assert.equal(elements.get('result').textContent, 'Values changed. Convert again.');
  assert.equal(elements.get('copy-status').textContent, '');
});
