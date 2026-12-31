const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = readFileSync(join(__dirname, '..', 'age-calculator.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, 'age calculator should have one executable inline script');

class Element {
  constructor(id) { this.id=id; this.value=''; this.textContent=''; this.max=''; this.listeners={}; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  click() { for (const fn of this.listeners.click || []) fn({ target:this }); }
}

function calculate(dob, asOf) {
  const ids=['dob','as-of','calculate','result','copy-result','copy-status'];
  const elements=new Map(ids.map(id=>[id,new Element(id)]));
  elements.get('dob').value=dob;
  const document={
    querySelector(selector){ return elements.get(selector.replace(/^#/,'')) || null; },
    querySelectorAll(){ return []; }
  };
  vm.runInNewContext(scripts[0][1],{document,navigator:{},Date,Number,Math,String,Promise});
  elements.get('as-of').value=asOf;
  elements.get('calculate').click();
  return elements.get('result').textContent;
}

test('calculates exact age and days lived on a normal birthday',()=>{
  assert.equal(calculate('2000-01-15','2025-01-15'),
    '25 years · 0 months · 0 days\n9,132 days lived\nNext birthday: 2025-01-15 (today)');
});
test('same-day birth and calculation date returns zero age and days lived',()=>{
  assert.equal(calculate('2026-12-30','2026-12-30'),
    '0 years · 0 months · 0 days\n0 days lived\nNext birthday: 2026-12-30 (today)');
});
test('rejects invalid calendar dates and a birth date after the calculation date',()=>{
  assert.equal(calculate('2025-02-29','2025-03-01'),'Enter valid dates for both fields.');
  assert.equal(calculate('2026-12-31','2026-12-30'),'Date of birth must be on or before the calculation date.');
});
test('handles February 29 birthdays in non-leap years',()=>{
  assert.equal(calculate('2024-02-29','2025-02-28'),
    '1 years · 0 months · 0 days\n365 days lived\nNext birthday: 2025-02-28 (today)');
});
test('handles month-end dates without negative remaining days',()=>{
  assert.equal(calculate('2000-01-31','2000-03-01'),
    '0 years · 1 months · 1 day\n30 days lived\nNext birthday: 2001-01-31 (336 days away)');
});
test('supports age calculations on a future selected date',()=>{
  assert.equal(calculate('2000-06-15','2030-06-16'),
    '30 years · 0 months · 1 day\n10,958 days lived\nNext birthday: 2031-06-15 (364 days away)');
});
test('birthday countdown advances to next year after this year’s birthday',()=>{
  assert.equal(calculate('2000-04-10','2026-04-11'),
    '26 years · 0 months · 1 day\n9,497 days lived\nNext birthday: 2027-04-10 (364 days away)');
});

test('accepts and calculates dates in years 0001 through 0099',()=>{
  assert.equal(calculate('0001-01-01','0001-01-02'),
    '0 years · 0 months · 1 day\n1 day lived\nNext birthday: 0002-01-01 (364 days away)');
});
test('calculates age and birthday countdown across year 0099 to 0100',()=>{
  assert.equal(calculate('0099-12-31','0100-01-01'),
    '0 years · 0 months · 1 day\n1 day lived\nNext birthday: 0100-12-31 (364 days away)');
});
test('clamps early-year month ends without remapping the calendar year',()=>{
  assert.equal(calculate('0099-01-31','0099-02-28'),
    '0 years · 1 months · 0 days\n28 days lived\nNext birthday: 0100-01-31 (337 days away)');
});
