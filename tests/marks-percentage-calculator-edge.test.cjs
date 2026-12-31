const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadMarks(subjects = [{ obtained: 78, maximum: 100 }, { obtained: 85, maximum: 100 }]) {
  const html = readFileSync(join(__dirname, '..', 'marks-percentage-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
  assert.ok(script);
  const make = value => ({ value: String(value ?? ''), textContent: '', disabled: false, listeners: {}, append(child) { this.textContent += child.textContent || ''; }, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }, click() { for (const fn of this.listeners.click || []) fn(); } });
  const rows = subjects.map(subject => ({
    remove: make(),
    querySelector(selector) {
      if (selector === '.obtained') return make(subject.obtained);
      if (selector === '.maximum') return make(subject.maximum);
      if (selector === '.remove') return this.remove;
      return null;
    }
  }));
  const container = { children: rows, listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); } };
  const elements = { subjects: container, result: make(), add: make(), calculate: make() };
  const document = { querySelector(selector) { return elements[selector.replace(/^#/, '')] || null; }, createElement() { return make(); } };
  vm.runInNewContext(script, { document, Number, Math, String });
  return elements;
}

test('Marks percentage: totals subject marks and weights each subject by maximum marks', () => {
  const el = loadMarks([{ obtained: 80, maximum: 100 }, { obtained: 45, maximum: 50 }]);
  el.calculate.click();
  assert.match(el.result.textContent, /Overall percentage: 83\.33%/);
});

test('Marks percentage: rejects marks above a subject maximum', () => {
  const el = loadMarks([{ obtained: 101, maximum: 100 }]);
  el.calculate.click();
  assert.match(el.result.textContent, /cannot exceed a positive maximum/);
});

test('Marks percentage: rejects blank values and zero maximum marks', () => {
  const blank = loadMarks([{ obtained: '', maximum: 100 }]);
  blank.calculate.click();
  assert.match(blank.result.textContent, /Check each subject/);
  const zero = loadMarks([{ obtained: 0, maximum: 0 }]);
  zero.calculate.click();
  assert.match(zero.result.textContent, /Check each subject/);
});

test('Marks percentage: rejects totals that overflow numeric precision', () => {
  const el = loadMarks([{ obtained: 1e308, maximum: 1e308 }, { obtained: 1e308, maximum: 1e308 }]);
  el.calculate.click();
  assert.match(el.result.textContent, /too large to calculate safely/);
});

test('Marks percentage: new subject labels keep unique numbers after removals', () => {
  const html = readFileSync(join(__dirname, '..', 'marks-percentage-calculator.html'), 'utf8');
  assert.match(html, /let nextSubjectNumber=subjects\.children\.length\+1;/);
  assert.match(html, /function addSubject\(\)\{const n=nextSubjectNumber\+\+,row=document\.createElement\("div"\);/);
  assert.doesNotMatch(html, /function addSubject\(\)\{const n=subjects\.children\.length\+1,/);
});
