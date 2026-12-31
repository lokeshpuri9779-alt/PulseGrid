// Run with: node --test tests/standalone-calculators.test.cjs
// Dependency-free smoke tests for the standalone calculator page scripts.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');

class MockElement {
  constructor(id, value = '') {
    this.id = id;
    this.value = value;
    this.textContent = '';
    this._innerHTML = '';
    this.listeners = {};
    this.options = [];
    this.firstChild = { textContent: '' };
  }
  get innerHTML() {
    return this._innerHTML;
  }
  set innerHTML(html) {
    this._innerHTML = String(html);
    this.options = [...this._innerHTML.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
    if (this.options.length && !this.value) this.value = this.options[0];
  }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  click() {
    for (const callback of this.listeners.click || []) callback();
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners[type] || []) callback(event);
  }
  append(child) { this.children ||= []; this.children.push(child); this.textContent += child.textContent || ''; }
}

function loadPage(file, values = {}) {
  const html = readFileSync(join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1, file + ' should contain one inline calculator script');
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, new MockElement(id));
  }
  for (const [id, value] of Object.entries(values)) {
    if (!elements.has(id)) elements.set(id, new MockElement(id));
    elements.get(id).value = String(value);
  }
  const document = {
    querySelector(selector) {
      return elements.get(selector.replace(/^#/, '')) || null;
    },
    querySelectorAll() { return [...elements.values()]; },
    createElement() { return new MockElement(); },
  };
  vm.runInNewContext(scripts[0], { document, Number, Math, Date, String });
  return { elements, click: () => elements.get('calculate').click() };
}

test('speed converter: converts km/h to mph', () => {
  const app = loadPage('speed-converter.html', { from: 'kmh', to: 'mph', value: 100 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '100 km/h = 62.13711922 mph');
});

test('speed converter: one knot equals 1.852 km/h', () => {
  const app = loadPage('speed-converter.html', { from: 'kn', to: 'kmh', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 kn = 1.852 km/h');
});

test('speed converter: converts metres per second to feet per second', () => {
  const app = loadPage('speed-converter.html', { from: 'ms', to: 'fts', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 m/s = 3.2808399 ft/s');
});

test('speed converter: keeps very small converted speeds visible', () => {
  const app = loadPage('speed-converter.html', { from: 'kmh', to: 'ms', value: '1e-9' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1.00000000e-9 km/h = 2.77777778e-10 m/s');
});

test('speed converter: supports signed velocity and rejects non-finite values', () => {
  const app = loadPage('speed-converter.html', { from: 'kmh', to: 'mph', value: -10 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '-10 km/h = -6.21371192 mph');
  app.elements.get('from').value = 'mph';
  app.elements.get('to').value = 'kmh';
  app.elements.get('value').value = '1.7e308';
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('fuel economy: converts 15 km/L to L/100 km', () => {
  const app = loadPage('fuel-economy-converter.html', { from: 'kmpl', to: 'l100', value: 15 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '15 km/L = 6.66666667 L/100 km');
});

test('fuel economy: distinguishes US MPG from UK MPG', () => {
  const app = loadPage('fuel-economy-converter.html', { from: 'usmpg', to: 'kmpl', value: 30 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '30 US MPG = 12.75431122 km/L');
  app.elements.get('from').value = 'ukmpg';
  app.click();
  assert.equal(app.elements.get('result').textContent, '30 UK MPG = 10.6201857 km/L');
});

test('fuel economy: round-trips km/L through US MPG', () => {
  const app = loadPage('fuel-economy-converter.html', { from: 'kmpl', to: 'usmpg', value: 20 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '20 km/L = 47.04291667 US MPG');
});

test('fuel economy: rejects zero, negative and overflowing values', () => {
  const app = loadPage('fuel-economy-converter.html', { from: 'kmpl', to: 'l100', value: 0 });
  app.click();
  assert.match(app.elements.get('result').textContent, /positive, finite/);
  app.elements.get('value').value = '-1';
  app.click();
  assert.match(app.elements.get('result').textContent, /positive, finite/);
  app.elements.get('value').value = '1e-308';
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('area converter: one hectare equals 10,000 square metres', () => {
  const app = loadPage('area-converter.html', { from: 'ha', to: 'm2', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 ha = 10,000 m²');
});

test('area converter: one acre converts to square feet', () => {
  const app = loadPage('area-converter.html', { from: 'acre', to: 'ft2', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 ac = 43,560 ft²');
});

test('area converter: converts square kilometres to hectares', () => {
  const app = loadPage('area-converter.html', { from: 'km2', to: 'ha', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 km² = 100 ha');
});

test('area converter: displays small converted areas without rounding to zero', () => {
  const app = loadPage('area-converter.html', { from: 'm2', to: 'km2', value: '0.01' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '0.01 m² = 1.00000000e-8 km²');
});

test('area converter: rejects negative and overflowing areas', () => {
  const app = loadPage('area-converter.html', { from: 'm2', to: 'mm2', value: -1 });
  app.click();
  assert.match(app.elements.get('result').textContent, /zero or greater/);
  app.elements.get('value').value = '1e308';
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('volume converter: one litre equals 1,000 millilitres', () => {
  const app = loadPage('volume-converter.html', { from: 'l', to: 'ml', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 L = 1,000 mL');
});

test('volume converter: US and imperial gallons use distinct factors', () => {
  const app = loadPage('volume-converter.html', { from: 'usgal', to: 'l', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 US gal = 3.78541178 L');
  app.elements.get('from').value = 'ukgal';
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 Imp gal = 4.54609 L');
});

test('volume converter: converts cubic metres to cubic feet', () => {
  const app = loadPage('volume-converter.html', { from: 'm3', to: 'ft3', value: 1 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1 m³ = 35.31466672 ft³');
});

test('volume converter: displays very small converted volumes without rounding to zero', () => {
  const app = loadPage('volume-converter.html', { from: 'l', to: 'm3', value: '1e-7' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '1.00000000e-7 L = 1.00000000e-10 m³');
});

test('volume converter: rejects negative and overflowing quantities', () => {
  const app = loadPage('volume-converter.html', { from: 'l', to: 'ml', value: -1 });
  app.click();
  assert.match(app.elements.get('result').textContent, /zero or greater/);
  app.elements.get('value').value = '1e308';
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('date difference: leap day interval counts two elapsed days', () => {
  const app = loadPage('date-difference-calculator.html', { 'start-date': '2024-02-28', 'end-date': '2024-03-01' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '0 years · 0 months · 2 days');
  assert.match(app.elements.get('stats').innerHTML, /Total days/);
});

test('date difference: Jan 31 to Mar 31 is two calendar months', () => {
  const app = loadPage('date-difference-calculator.html', { 'start-date': '2025-01-31', 'end-date': '2025-03-31' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '0 years · 2 months · 0 days');
});

test('date difference: counts weekdays excluding start and including end', () => {
  const app = loadPage('date-difference-calculator.html', { 'start-date': '2026-12-28', 'end-date': '2027-01-01' });
  app.click();
  assert.match(app.elements.get('stats').innerHTML, /Business days[\s\S]*?4/);
});

test('date difference: rejects end dates before start dates', () => {
  const app = loadPage('date-difference-calculator.html', { 'start-date': '2025-03-02', 'end-date': '2025-03-01' });
  app.click();
  assert.match(app.elements.get('result').textContent, /on or after the start date/);
});

test('average: calculates mean, median, mode and range', () => {
  const app = loadPage('average-calculator.html', { values: '12, 7, 3, 9, 12, 15' });
  app.click();
  assert.equal(app.elements.get('result').textContent, 'Mean: 9.66666667');
  assert.match(app.elements.get('stats').innerHTML, /Median/);
  assert.match(app.elements.get('stats').innerHTML, /Mode/);
  assert.match(app.elements.get('stats').innerHTML, /Range/);
});

test('average: rejects invalid entries', () => {
  const app = loadPage('average-calculator.html', { values: '1, nope, 3' });
  app.click();
  assert.match(app.elements.get('result').textContent, /valid finite numbers/);
});

test('average: rejects a sum outside numeric range', () => {
  const app = loadPage('average-calculator.html', { values: '1e308, 1e308' });
  app.click();
  assert.match(app.elements.get('result').textContent, /sum exceeds the supported numeric range/);
});

test('percentage: 15% of 200 is 30', () => {
  const app = loadPage('percentage-calculator.html', { x: 15, y: 200, mode: 'of' });
  app.click();
  assert.equal(app.elements.get('result').textContent, '30');
});

test('percentage: zero denominator is rejected', () => {
  const app = loadPage('percentage-calculator.html', { x: 15, y: 0, mode: 'is' });
  app.click();
  assert.match(app.elements.get('result').textContent, /cannot be zero/);
});

test('BMI: 70 kg at 175 cm returns 22.9', () => {
  const app = loadPage('bmi-calculator.html', { units: 'metric', w: 70, h: 175 });
  app.click();
  assert.match(app.elements.get('result').textContent, /BMI: 22\.9/);
});

test('GST: adding 18% to ₹1,000 returns ₹1,180', () => {
  const app = loadPage('gst-calculator.html', { amount: 1000, rate: 18, mode: 'add' });
  app.click();
  assert.match(app.elements.get('result').textContent, /Invoice total: ₹1,180\.00/);
});

test('EMI: zero-interest ₹12,000 over 12 months returns ₹1,000', () => {
  const app = loadPage('emi-calculator.html', { p: 12000, rate: 0, months: 12 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Monthly EMI: ₹1,000\.00/);
});

test('word counter: counts words and characters including newline', () => {
  const app = loadPage('word-counter.html', { text: 'hello\nworld' });
  app.elements.get('text').dispatch('input');
  assert.match(app.elements.get('result').innerHTML, /2 words · 11 characters · 10 characters without spaces/);
});

test('age calculator: rejects a future date', () => {
  const futureYear = new Date().getFullYear() + 1;
  const app = loadPage('age-calculator.html', { dob: String(futureYear) + '-01-01' });
  app.click();
  assert.match(app.elements.get('result').textContent, /must be on or before the calculation date/);
});

test('discount: 20% off ₹1,000 saves ₹200', () => {
  const app = loadPage('discount-calculator.html', { price: 1000, discount: 20 });
  app.click();
  assert.match(app.elements.get('result').textContent, /You save: ₹200\.00 · Sale price: ₹800\.00/);
});

test('tip splitter: ₹1,000 plus 10% split two ways is ₹550 each', () => {
  const app = loadPage('tip-splitter.html', { bill: 1000, tip: 10, tax: 0, people: 2, 'tip-basis': 'before-tax' });
  app.click();
  assert.match(app.elements.get('result').textContent, /Each person: ₹550\.00/);
});

test('unit converter: one kilometre equals 1,000 metres', () => {
  const app = loadPage('unit-converter.html', { category: 'length', value: 1 });
  app.elements.get('from').value = 'km';
  app.elements.get('to').value = 'm';
  app.click();
  assert.equal(app.elements.get('result').textContent, '1,000 m');
});

test('unit converter: rejects negative length values', () => {
  const app = loadPage('unit-converter.html', { category: 'length', from: 'km', to: 'm', value: -1 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Negative values are not valid/);
});

test('unit converter: reports values outside numeric range', () => {
  const app = loadPage('unit-converter.html', { category: 'length', from: 'km', to: 'm', value: '1e308' });
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('unit converter: permits negative temperatures', () => {
  const app = loadPage('unit-converter.html', { category: 'temperature', from: 'c', to: 'f', value: -10 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '14 °F');
});

test('compound interest: ₹1,000 plus ₹100 monthly at zero rate gives ₹2,200', () => {
  const app = loadPage('compound-interest-calculator.html', {
    principal: 1000, rate: 0, years: 1, monthly: 100,
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /Estimated future value: ₹2,200\.00/);
});

test('time duration: calculates a daytime shift and deducts break', () => {
  const app = loadPage('time-duration-calculator.html', {
    'start-time': '09:00', 'end-time': '17:30', 'break-minutes': '30',
  });
  app.click();
  assert.equal(app.elements.get('result').textContent, 'Elapsed: 8h 30m · Break: 0h 30m · Net duration: 8h 00m · Decimal hours: 8.00');
});

test('time duration: supports overnight shifts', () => {
  const app = loadPage('time-duration-calculator.html', {
    'start-time': '22:00', 'end-time': '06:00', 'break-minutes': '0',
  });
  app.click();
  assert.equal(app.elements.get('result').textContent, 'Elapsed: 8h 00m · Break: 0h 00m · Net duration: 8h 00m · Decimal hours: 8.00');
});

test('time duration: rejects breaks longer than elapsed time', () => {
  const app = loadPage('time-duration-calculator.html', {
    'start-time': '09:00', 'end-time': '10:00', 'break-minutes': '61',
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /cannot exceed the elapsed duration/);
});

test('time duration: treats equal times as zero duration', () => {
  const app = loadPage('time-duration-calculator.html', {
    'start-time': '09:00', 'end-time': '09:00', 'break-minutes': '0',
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /Net duration: 0h 00m/);
});


test('CGPA converter: converts CGPA using the default illustrative factor', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'cgpa', value: 8, factor: 9.5 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '8 CGPA × 9.5 = 76% (using the selected factor).');
});

test('CGPA converter: converts percentage back to CGPA', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'percentage', value: 76, factor: 9.5 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '76% ÷ 9.5 = 8 CGPA (using the selected factor).');
});

test('CGPA converter: accepts an institution-specific custom factor', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'cgpa', value: 8, factor: 10 });
  app.click();
  assert.equal(app.elements.get('result').textContent, '8 CGPA × 10 = 80% (using the selected factor).');
});

test('CGPA converter: rejects CGPA and percentage outside their ranges', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'cgpa', value: 10.1, factor: 9.5 });
  app.click();
  assert.match(app.elements.get('result').textContent, /CGPA must be between 0 and 10/);
  app.elements.get('mode').value = 'percentage';
  app.elements.get('value').value = '101';
  app.click();
  assert.match(app.elements.get('result').textContent, /Percentage must be between 0 and 100/);
});

test('CGPA converter: rejects invalid conversion factors', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'cgpa', value: 8, factor: 0 });
  app.click();
  assert.match(app.elements.get('result').textContent, /factor from 0\.01 to 10/);
});


const gpaPage = readFileSync(join(root, 'gpa-cgpa-calculator.html'), 'utf8');

test('GPA/CGPA page: canonical URL and structured FAQ are valid', () => {
  assert.match(gpaPage, /<link rel="canonical" href="https:\/\/lokeshpuri9779-alt\.github\.io\/PulseGrid\/gpa-cgpa-calculator\.html">/);
  const blocks = [...gpaPage.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 2);
  for (const block of blocks) assert.doesNotThrow(() => JSON.parse(block[1]));
});

test('GPA calculator: course inputs support editable credits and grade points', () => {
  assert.match(gpaPage, /class="credits"/);
  assert.match(gpaPage, /class="points"/);
  assert.match(gpaPage, /id="scale"/);
  assert.match(gpaPage, /id="add-course"/);
  assert.match(gpaPage, /id="calc-gpa"/);
});

test('CGPA calculator: cumulative calculation weights semester GPA by total credits', () => {
  assert.match(gpaPage, /class="semester-gpa"/);
  assert.match(gpaPage, /class="semester-credits"/);
  assert.match(gpaPage, /parseRows\(semesters,"semester-credits","semester-gpa",max\)/);
  assert.match(gpaPage, /entry\.points\s*\*\s*\(entry\.credits\s*\/\s*totalCredits\)/);
});

test('GPA calculator: grading scale and course values are bounded and validated', () => {
  assert.match(gpaPage, /max="100"/);
  assert.match(gpaPage, /credits<=0/);
  assert.match(gpaPage, /points<0\|\|points>max/);
  assert.match(gpaPage, /max<=0\|\|max>100/);
});

test('GPA calculator: initial rows initialize removable row controls', () => {
  assert.match(gpaPage, /updateRemoveButtons\(courses\);updateRemoveButtons\(semesters\)/);
});


const gpaGuide = readFileSync(join(root, 'how-to-calculate-gpa-cgpa.html'), 'utf8');
test('GPA guide: canonical URL and structured data are valid', () => {
  assert.match(gpaGuide, /<link rel="canonical" href="https:\/\/lokeshpuri9779-alt\.github\.io\/PulseGrid\/how-to-calculate-gpa-cgpa\.html">/);
  const blocks = [...gpaGuide.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  for (const block of blocks) assert.doesNotThrow(() => JSON.parse(block[1]));
});
test('GPA guide: explains credit-weighted formulas and links calculator', () => {
  assert.match(gpaGuide, /Semester GPA = Σ \(course credits × course grade points\)/);
  assert.match(gpaGuide, /Cumulative CGPA = Σ \(semester GPA × semester credits\)/);
  assert.match(gpaGuide, /href="gpa-cgpa-calculator\.html"/);
});


test('Gold jewellery discovery copy includes every supported purity', () => {
  const page = readFileSync(join(root, 'gold-jewellery-calculator.html'), 'utf8');
  const index = readFileSync(join(root, 'finance-calculators.html'), 'utf8');
  for (const purity of ['22K', '24K', '18K', '14K']) {
    assert.ok(page.includes(purity), 'gold calculator should describe ' + purity + ' support');
    assert.ok(index.includes(purity), 'finance index should advertise ' + purity + ' support');
  }
});


test('Gold jewellery social and structured metadata describes all supported purities', () => {
  const page = readFileSync(join(root, 'gold-jewellery-calculator.html'), 'utf8');
  const og = page.match(/<meta property="og:description" content="([^"]+)"/);
  const opening = '<script type="application/ld+json">';
  const schemaStart = page.indexOf(opening);
  const schemaEnd = page.indexOf('</script>', schemaStart);
  const schema = schemaStart >= 0 && schemaEnd > schemaStart
    ? page.slice(schemaStart + opening.length, schemaEnd)
    : null;
  assert.ok(og, 'Open Graph description must exist');
  assert.ok(schema, 'JSON-LD block must exist');
  const structured = JSON.parse(schema);
  for (const purity of ['22K', '24K', '18K', '14K']) {
    assert.ok(og[1].includes(purity), 'Open Graph description should include ' + purity);
    assert.ok(structured.description.includes(purity), 'structured description should include ' + purity);
  }
});


test('GST calculator: changing inputs invalidates the displayed estimate', () => {
  const app = loadPage('gst-calculator.html', { amount: 1000, rate: 18, mode: 'add', supply: 'intra' });
  app.click();
  assert.match(app.elements.get('result').textContent, /Invoice total: ₹1,180\.00/);
  app.elements.get('rate').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('EMI calculator: changing loan inputs invalidates the previous estimate', () => {
  const app = loadPage('emi-calculator.html', { p: 500000, rate: 10, months: 60 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Monthly EMI:/);
  app.elements.get('rate').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('Compound interest: changing any input invalidates the previous estimate', () => {
  const app = loadPage('compound-interest-calculator.html', {
    principal: 10000, rate: 6, years: 5, monthly: 1000,
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /Estimated future value:/);
  app.elements.get('monthly').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('Tip splitter: changing bill inputs invalidates the previous split', () => {
  const app = loadPage('tip-splitter.html', { bill: 1000, tip: 10, tax: 5, people: 2 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Each person: ₹/);
  app.elements.get('people').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('BMI calculator: changing measurements invalidates the previous result', () => {
  const app = loadPage('bmi-calculator.html', { units: 'metric', w: 70, h: 175 });
  app.click();
  assert.match(app.elements.get('result').textContent, /^BMI: /);
  app.elements.get('w').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('Age calculator: changing either date invalidates the previous result', () => {
  const app = loadPage('age-calculator.html', { dob: '1999-02-06', 'as-of': '2026-12-31' });
  app.click();
  assert.match(app.elements.get('result').textContent, /years · .*months · .*days/);
  app.elements.get('dob').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Dates changed. Calculate again.');
});


test('Date difference calculator: changing either date invalidates previous statistics', () => {
  const app = loadPage('date-difference-calculator.html', { 'start-date': '2026-01-01', 'end-date': '2026-01-31' });
  app.click();
  assert.match(app.elements.get('result').textContent, /0 years · 0 months · 30 days/);
  app.elements.get('end-date').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Dates changed. Calculate again.');
  assert.equal(app.elements.get('stats').innerHTML, '');
});

test('Unit converters: changing value or units invalidates the previous conversion', () => {
  const cases = [
    ['speed-converter.html', { value: 100, from: 'kmh', to: 'mph' }, /km\/h = .* mph/],
    ['area-converter.html', { value: 100, from: 'm2', to: 'ft2' }, /m² = .* ft²/],
    ['volume-converter.html', { value: 100, from: 'l', to: 'ml' }, /L = .* mL/],
    ['fuel-economy-converter.html', { value: 15, from: 'kmpl', to: 'usmpg' }, /km\/L = .* US MPG/],
  ];
  for (const [page, fields, expected] of cases) {
    const app = loadPage(page, fields);
    app.click();
    assert.match(app.elements.get('result').textContent, expected, page + ' should calculate');
    app.elements.get('from').dispatch('change');
    assert.equal(app.elements.get('result').textContent, 'Values changed. Convert again.', page + ' should invalidate');
  }
});


test('CGPA converter: changing direction, value or factor invalidates the previous conversion', () => {
  const app = loadPage('cgpa-percentage-converter.html', { mode: 'cgpa', value: 8, factor: 9.5 });
  app.click();
  assert.match(app.elements.get('result').textContent, /8 CGPA × 9.5 = 76%/);
  app.elements.get('factor').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Convert again.');
  app.elements.get('mode').value = 'percentage';
  app.elements.get('mode').dispatch('change');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Convert again.');
});


test('Attendance calculator: changing attendance inputs invalidates the previous result', () => {
  const app = loadPage('attendance-calculator.html', { attended: 42, held: 50, target: 75 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Current attendance: 84\.00%/);
  app.elements.get('attended').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('Time duration calculator: changing a time or break invalidates the previous result', () => {
  const app = loadPage('time-duration-calculator.html', {
    'start-time': '09:00', 'end-time': '17:30', 'break-minutes': 30,
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /Net duration: 8h 00m/);
  app.elements.get('end-time').dispatch('input');
  assert.equal(app.elements.get('result').textContent, 'Values changed. Calculate again.');
});


test('GPA and CGPA calculator: course, semester and scale edits invalidate both results', () => {
  const source = readFileSync(join(root, 'gpa-cgpa-calculator.html'), 'utf8');
  assert.match(source, /function invalidateResults\(\)/);
  assert.match(source, /\[scale,courses,semesters\]\.forEach/);
  assert.match(source, /Values changed\. Calculate again\./);
  assert.match(source, /#add-course.*invalidateResults/s);
  assert.match(source, /#add-semester.*invalidateResults/s);
});

test('Marks percentage calculator: subject edits and row changes invalidate the result', () => {
  const source = readFileSync(join(root, 'marks-percentage-calculator.html'), 'utf8');
  assert.match(source, /subjects\.addEventListener\("input"/);
  assert.match(source, /subjects\.addEventListener\("change"/);
  assert.match(source, /#add.*Values changed\. Calculate again\./s);
  assert.match(source, /subjects\.addEventListener\("click",e=>\{if\(e\.target\.matches\("\.remove"\).*Values changed\. Calculate again\./s);
});
