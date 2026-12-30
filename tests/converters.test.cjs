const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');

class Element {
  constructor(id) { this.id = id; this.value = ''; this.textContent = ''; this.listeners = {}; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  click() { for (const fn of this.listeners.click || []) fn({ target: this }); }
}

function loadConverter(file, values) {
  const html = readFileSync(join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)];
  assert.equal(scripts.length, 1, file + ' should have one executable inline script');
  const elements = new Map();
  for (const [, id] of html.matchAll(/\\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, new Element(id));
  }
  for (const [id, value] of Object.entries(values)) elements.get(id).value = String(value);
  const document = { querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; } };
  vm.runInNewContext(scripts[0][1], { document, Number, Math, String });
  return elements;
}

function convert(file, from, to, value) {
  const elements = loadConverter(file, { from, to, value });
  elements.get('calculate').click();
  return elements.get('result').textContent;
}

test('speed converter: mph to km/h uses the exact international factor', () => {
  assert.equal(convert('speed-converter.html', 'mph', 'kmh', 60), '60 mph = 96.56064 km/h');
});

test('speed converter: knots to km/h uses the exact international factor', () => {
  assert.equal(convert('speed-converter.html', 'kn', 'kmh', 1), '1 kn = 1.852 km/h');
});

test('speed converter: signed velocity is supported', () => {
  assert.equal(convert('speed-converter.html', 'ms', 'kmh', -2), '-2 m/s = -7.2 km/h');
});

test('speed converter: blank and non-finite inputs are rejected', () => {
  assert.match(convert('speed-converter.html', 'kmh', 'mph', ''), /Enter a valid finite speed/);
  assert.match(convert('speed-converter.html', 'kmh', 'mph', 'Infinity'), /Enter a valid finite speed/);
});

test('speed converter: overflow is reported rather than displaying Infinity', () => {
  assert.match(convert('speed-converter.html', 'kmh', 'mph', '1e308'), /outside the supported numeric range/);
});

test('area converter: acre to square metres uses the exact international factor', () => {
  assert.equal(convert('area-converter.html', 'acre', 'm2', 1), '1 ac = 4,046.8564224 m²');
});

test('area converter: hectare to square metres is exact', () => {
  assert.equal(convert('area-converter.html', 'ha', 'm2', 1), '1 ha = 10,000 m²');
});

test('area converter: negative and blank inputs are rejected', () => {
  assert.match(convert('area-converter.html', 'm2', 'acre', -1), /zero or greater/);
  assert.match(convert('area-converter.html', 'm2', 'acre', ''), /zero or greater/);
});

test('area converter: overflow is reported', () => {
  assert.match(convert('area-converter.html', 'km2', 'mm2', '1e308'), /outside the supported numeric range/);
});

test('volume converter: US gallon and imperial gallon remain distinct', () => {
  assert.equal(convert('volume-converter.html', 'usgal', 'l', 1), '1 US gal = 3.78541178 L');
  assert.equal(convert('volume-converter.html', 'ukgal', 'l', 1), '1 Imp gal = 4.54609 L');
});

test('volume converter: cubic metres to litres is exact', () => {
  assert.equal(convert('volume-converter.html', 'm3', 'l', 1), '1 m³ = 1,000 L');
});

test('volume converter: negative and blank inputs are rejected', () => {
  assert.match(convert('volume-converter.html', 'l', 'ml', -1), /zero or greater/);
  assert.match(convert('volume-converter.html', 'l', 'ml', ''), /zero or greater/);
});

test('volume converter: overflow is reported', () => {
  assert.match(convert('volume-converter.html', 'm3', 'ml', '1e308'), /outside the supported numeric range/);
});
