// Focused numeric edge tests for EMI and GST calculator browser scripts.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');

function loadPage(file, values) {
  const html = readFileSync(join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  assert.equal(scripts.length, 1, file + ' should contain one inline script');
  const elements = new Map();
  const makeElement = id => ({
    id, value: '', textContent: '', firstChild: { textContent: '' }, placeholder: '', listeners: {},
    addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); },
    click() { for (const callback of this.listeners.click || []) callback(); },
  });
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, makeElement(id));
  }
  for (const [id, value] of Object.entries(values)) {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    elements.get(id).value = String(value);
  }
  const document = {
    querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; },
    querySelectorAll() { return []; },
  };
  vm.runInNewContext(scripts[0], { document, Number, Math, String });
  return { elements, click() { elements.get('calculate').click(); } };
}

test('EMI: zero-interest loan divides principal evenly across instalments', () => {
  const app = loadPage('emi-calculator.html', { p: 12000, rate: 0, months: 12 });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('Monthly EMI: ₹1,000.00'));
});

test('EMI: rejects an overflowing high-rate estimate instead of displaying NaN', () => {
  const app = loadPage('emi-calculator.html', { p: 100000, rate: '1e308', months: 1200 });
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('GST: adds 18% and splits intra-state tax equally', () => {
  const app = loadPage('gst-calculator.html', { amount: 1000, rate: 18, mode: 'add', supply: 'intra' });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('CGST: ₹90.00 · SGST: ₹90.00 · Total GST: ₹180.00 · Invoice total: ₹1,180.00'));
});

test('GST: removes 18% from an inclusive inter-state price', () => {
  const app = loadPage('gst-calculator.html', { amount: 1180, rate: 18, mode: 'remove', supply: 'inter' });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('Taxable value: ₹1,000.00 · IGST: ₹180.00 · Invoice total: ₹1,180.00'));
});

test('GST: rejects arithmetic overflow instead of displaying Infinity', () => {
  const app = loadPage('gst-calculator.html', { amount: '1e308', rate: 100, mode: 'add', supply: 'inter' });
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('Compound interest: worked example totals ₹83,258.53 with month-end deposits', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: 10000, rate: 6, years: 5, monthly: 1000 });
  app.click();
  const output = app.elements.get('result').textContent;
  assert.ok(output.includes('Estimated future value: ₹83,258.53'));
  assert.ok(output.includes('Contributions: ₹70,000.00'));
  assert.ok(output.includes('Illustrative growth: ₹13,258.53'));
});

test('Compound interest: rejects a blank duration instead of treating it as zero', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: 10000, rate: 6, years: '', monthly: 1000 });
  app.click();
  assert.match(app.elements.get('result').textContent, /duration of at least one month/);
});

test('Discount: 25% off ₹2,000 saves ₹500 and returns ₹1,500', () => {
  const app = loadPage('discount-calculator.html', { mode: 'sale', price: 2000, discount: 25 });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('You save: ₹500.00 · Sale price: ₹1,500.00'));
});

test('Discount: 100% sale discount returns a zero sale price', () => {
  const app = loadPage('discount-calculator.html', { mode: 'sale', price: 2499, discount: 100 });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('You save: ₹2,499.00 · Sale price: ₹0.00'));
});

test('Discount: reverse calculation rejects a 100% discount as undefined', () => {
  const app = loadPage('discount-calculator.html', { mode: 'reverse', price: 0, discount: 100 });
  app.click();
  assert.match(app.elements.get('result').textContent, /cannot be reversed/);
});

test('Discount: reverse calculation detects an overflowing original price', () => {
  const app = loadPage('discount-calculator.html', { mode: 'reverse', price: '1e308', discount: 99.99999999999999 });
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('Compound interest: rejects durations shorter than one month', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: 10000, rate: 6, years: 0.01, monthly: 1000 });
  app.click();
  assert.match(app.elements.get('result').textContent, /at least one month/);
});

test('Compound interest: accepts exactly one month at zero interest', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: 12000, rate: 0, years: 1 / 12, monthly: 0 });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('Estimated future value: ₹12,000.00'));
  assert.ok(app.elements.get('result').textContent.includes('1 monthly periods'));
});

test('GST: zero-rate inclusive price has no tax and preserves the total', () => {
  const app = loadPage('gst-calculator.html', { amount: 1234.56, rate: 0, mode: 'remove', supply: 'inter' });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('Taxable value: ₹1,234.56 · IGST: ₹0.00 · Invoice total: ₹1,234.56'));
});

test('GST: rejects a negative amount and rates above 100%', () => {
  const negative = loadPage('gst-calculator.html', { amount: -1, rate: 18, mode: 'add', supply: 'intra' });
  negative.click();
  assert.match(negative.elements.get('result').textContent, /non-negative amount/);
  const highRate = loadPage('gst-calculator.html', { amount: 100, rate: 100.01, mode: 'add', supply: 'inter' });
  highRate.click();
  assert.match(highRate.elements.get('result').textContent, /rate from 0% to 100%/);
});

test('EMI: rejects blank rate instead of silently treating it as zero', () => {
  const app = loadPage('emi-calculator.html', { p: 100000, rate: '', months: 12 });
  app.click();
  assert.match(app.elements.get('result').textContent, /positive loan amount/);
});

test('EMI: rejects blank months and negative interest rates', () => {
  const blankMonths = loadPage('emi-calculator.html', { p: 100000, rate: 8.5, months: '' });
  blankMonths.click();
  assert.match(blankMonths.elements.get('result').textContent, /whole-number months/);
  const negativeRate = loadPage('emi-calculator.html', { p: 100000, rate: -1, months: 12 });
  negativeRate.click();
  assert.match(negativeRate.elements.get('result').textContent, /non-negative rate/);
});

test('GST: rejects a blank amount and a negative rate', () => {
  const blankAmount = loadPage('gst-calculator.html', { amount: '', rate: 18, mode: 'add', supply: 'intra' });
  blankAmount.click();
  assert.match(blankAmount.elements.get('result').textContent, /non-negative amount/);
  const negativeRate = loadPage('gst-calculator.html', { amount: 1000, rate: -1, mode: 'add', supply: 'inter' });
  negativeRate.click();
  assert.match(negativeRate.elements.get('result').textContent, /GST rate from 0% to 100%/);
});

test('Discount: rejects blank values and negative original prices', () => {
  const blank = loadPage('discount-calculator.html', { mode: 'sale', price: '', discount: 10 });
  blank.click();
  assert.match(blank.elements.get('result').textContent, /valid price/);
  const negative = loadPage('discount-calculator.html', { mode: 'sale', price: -1, discount: 10 });
  negative.click();
  assert.match(negative.elements.get('result').textContent, /valid price/);
});

test('Compound interest: rejects numeric overflow from an extreme principal', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: '1e308', rate: 100, years: 100, monthly: 1e308 });
  app.click();
  assert.match(app.elements.get('result').textContent, /outside the supported numeric range/);
});

test('Attendance: rejects a missed-class estimate beyond safe integer precision', () => {
  const app = loadPage('attendance-calculator.html', {
    attended: Number.MAX_SAFE_INTEGER,
    held: Number.MAX_SAFE_INTEGER,
    target: 0.01
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /additional classes is outside the supported range/);
});

test('Attendance: rejects a future class total beyond safe integer precision', () => {
  const app = loadPage('attendance-calculator.html', {
    attended: Number.MAX_SAFE_INTEGER,
    held: Number.MAX_SAFE_INTEGER,
    target: 99
  });
  app.click();
  assert.match(app.elements.get('result').textContent, /additional classes is outside the supported range/);
});


test('EMI: stable formula preserves precision for a very small positive interest rate', () => {
  const app = loadPage('emi-calculator.html', { p: 12000, rate: '1e-10', months: 12 });
  app.click();
  assert.match(app.elements.get('result').textContent, /Monthly EMI: ₹1,000\.00/);
  assert.doesNotMatch(app.elements.get('result').textContent, /outside the supported numeric range|NaN|Infinity/);
});



test('Compound interest: zero-rate contributions do not create false negative growth at large principal values', () => {
  const app = loadPage('compound-interest-calculator.html', { principal: '1e16', rate: 0, years: 100, monthly: 1 });
  app.click();
  const output = app.elements.get('result').textContent;
  assert.ok(output.includes('Illustrative growth: ₹0.00'));
  assert.doesNotMatch(output, /Illustrative growth: ₹-/);
});


test('Discount: displayed savings and sale price reconcile to the original price', () => {
  const app = loadPage('discount-calculator.html', { mode: 'sale', price: 0.05, discount: 10 });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('You save: ₹0.01 · Sale price: ₹0.04'));
});

test('GST: odd-paise intrastate tax allocates the remainder so CGST and SGST reconcile', () => {
  const app = loadPage('gst-calculator.html', { amount: 0.05, rate: 10, mode: 'add', supply: 'intra' });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('CGST: ₹0.01 · SGST: ₹0.00 · Total GST: ₹0.01 · Invoice total: ₹0.06'));
});

test('GST: displayed taxable value and tax reconcile to the invoice total', () => {
  const app = loadPage('gst-calculator.html', { amount: 0.05, rate: 18, mode: 'add', supply: 'inter' });
  app.click();
  assert.ok(app.elements.get('result').textContent.includes('Taxable value: ₹0.05 · IGST: ₹0.01 · Invoice total: ₹0.06'));
});
