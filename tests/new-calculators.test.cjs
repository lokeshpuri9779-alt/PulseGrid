// Run with: node --test tests/*.test.cjs
// Focused regression coverage for the three calculator pages added after the
// original standalone calculator smoke suite.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');

class MockElement {
  constructor(id = '') {
    this.id = id;
    this.value = '';
    this.textContent = '';
    this.disabled = false;
    this.children = [];
    this.listeners = {};
  }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  click() {
    for (const callback of this.listeners.click || []) callback({ target: this });
  }
  append(child) {
    this.children.push(child);
    this.textContent += child.textContent || '';
  }
  querySelector() {
    return null;
  }
}

class MockRow extends MockElement {
  constructor(className, html = '') {
    super();
    this.className = className;
    this.fields = {};
    this.parent = null;
    if (html) this.parse(html);
  }
  parse(html) {
    this.fields = {};
    for (const match of html.matchAll(/<input\b[^>]*>/g)) {
      const tag = match[0];
      const className = tag.match(/\bclass="([^"]+)"/)?.[1];
      if (!className) continue;
      const field = new MockElement();
      field.value = tag.match(/\bvalue="([^"]*)"/)?.[1] || '';
      this.fields[className] = field;
    }
    if (/<button\b[^>]*class="[^"]*remove/.test(html)) {
      const button = new MockElement();
      button.disabled = /\bdisabled(?:\s|>)/.test(html);
      this.fields.remove = button;
    }
  }
  querySelector(selector) {
    return this.fields[selector.replace(/^\./, '')] || null;
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(row => row !== this);
  }
  closest() {
    return this;
  }
  set innerHTML(html) {
    this.parse(html);
  }
}

function loadPage(file, containerIds) {
  const html = readFileSync(join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  assert.equal(scripts.length, 1, file + ' should contain one inline calculator script');
  const elements = new Map();
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    if (!elements.has(id)) elements.set(id, new MockElement(id));
  }
  for (const match of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const input = elements.get(match[1]);
    input.value = match[0].match(/\bvalue="([^"]*)"/)?.[1] || '';
  }
  for (const id of containerIds) {
    const container = elements.get(id);
    const rowClass = { courses: 'course-row', semesters: 'semester-row', subjects: 'subject' }[id];
    const rowPattern = new RegExp('<div class="' + rowClass + '">([\\s\\S]*?)<\\/div>', 'g');
    for (const match of html.matchAll(rowPattern)) {
      const row = new MockRow(rowClass, match[1]);
      row.parent = container;
      container.children.push(row);
    }
  }
  const document = {
    querySelector(selector) {
      return elements.get(selector.replace(/^#/, '')) || null;
    },
    createElement(tag) {
      return tag === 'div' ? new MockRow('') : new MockElement();
    },
  };
  vm.runInNewContext(scripts[0], { document, Number, Math, Date, String });
  return { elements };
}

test('GPA calculator: calculates credit-weighted semester GPA', () => {
  const app = loadPage('gpa-cgpa-calculator.html', ['courses', 'semesters']);
  app.elements.get('calc-gpa').click();
  assert.match(app.elements.get('gpa-result').textContent, /^Semester GPA: 8\.5714/);
});

test('GPA calculator: calculates credit-weighted cumulative CGPA', () => {
  const app = loadPage('gpa-cgpa-calculator.html', ['courses', 'semesters']);
  app.elements.get('calc-cgpa').click();
  assert.match(app.elements.get('cgpa-result').textContent, /^Cumulative CGPA: 8\.7619/);
});

test('GPA calculator: rejects grade points above the selected scale', () => {
  const app = loadPage('gpa-cgpa-calculator.html', ['courses', 'semesters']);
  app.elements.get('courses').children[0].querySelector('.points').value = '11';
  app.elements.get('calc-gpa').click();
  assert.match(app.elements.get('gpa-result').textContent, /grade points must be between 0 and the selected scale/);
});

test('Marks calculator: weights subjects by their maximum marks', () => {
  const app = loadPage('marks-percentage-calculator.html', ['subjects']);
  app.elements.get('calculate').click();
  assert.match(app.elements.get('result').textContent, /^Overall percentage: 81\.50%/);
});

test('Marks calculator: rejects obtained marks above a subject maximum', () => {
  const app = loadPage('marks-percentage-calculator.html', ['subjects']);
  app.elements.get('subjects').children[0].querySelector('.obtained').value = '101';
  app.elements.get('calculate').click();
  assert.match(app.elements.get('result').textContent, /cannot exceed a positive maximum/);
});

test('Attendance calculator: calculates current attendance and missed-class allowance', () => {
  const app = loadPage('attendance-calculator.html', []);
  app.elements.get('calculate').click();
  const output = app.elements.get('result').textContent;
  assert.match(output, /^Current attendance: 84\.00%/);
  assert.match(output, /miss up to 6 classes/);
});

test('Attendance calculator: explains why a missed class prevents reaching 100%', () => {
  const app = loadPage('attendance-calculator.html', []);
  app.elements.get('target').value = '100';
  app.elements.get('calculate').click();
  assert.match(app.elements.get('result').textContent, /100% target cannot be reached/);
});


function loadPercentage(mode, x, y) {
  const html = readFileSync(join(root, 'percentage-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
  assert.ok(script);
  const elements = new Map();
  for (const id of ['mode', 'x', 'y', 'calculate', 'result']) elements.set(id, new MockElement(id));
  elements.get('mode').value = mode;
  elements.get('x').value = String(x);
  elements.get('y').value = String(y);
  const document = { querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; }, querySelectorAll() { return []; } };
  vm.runInNewContext(script, { document, Number, Math, String, navigator: {} });
  elements.get('calculate').click();
  return elements.get('result').textContent;
}

test('Percentage calculator: percentage-of calculation avoids avoidable intermediate underflow', () => {
  assert.equal(loadPercentage('of', 1e-320, 1e308), '9.99988867e-15');
});

test('Percentage calculator: percentage difference avoids overflow for opposite-sign large values', () => {
  assert.match(loadPercentage('difference', 1e308, -1e308), /^200\.0000% difference$/);
});


test('Percentage calculator: percentage change avoids overflow when values have opposite extreme signs', () => {
  assert.match(loadPercentage('change', 1e308, -1e308), /^-200\.0000% change$/);
});

test('Percentage calculator: percentage change reports unsupported range when true result overflows', () => {
  assert.equal(loadPercentage('change', 1e-308, 1e308), 'The result is outside the supported numeric range.');
});


function convertCgpaPercentage(mode, value, factor) {
  const html = readFileSync(join(root, 'cgpa-percentage-converter.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
  assert.ok(script);
  const elements = new Map();
  for (const id of ['mode', 'value', 'factor', 'calculate', 'result', 'value-label', 'copy-result', 'copy-status']) elements.set(id, new MockElement(id));
  elements.get('mode').value = mode;
  elements.get('value').value = String(value);
  elements.get('factor').value = String(factor);
  const document = { querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; }, querySelectorAll() { return [...elements.values()]; } };
  vm.runInNewContext(script, { document, Number, Math, String, navigator: {} });
  elements.get('calculate').click();
  return elements.get('result').textContent;
}

test('CGPA converter: rejects a factor below the input minimum', () => {
  assert.equal(convertCgpaPercentage('cgpa', 8, 0.001), 'Enter a valid value and a conversion factor from 0.01 to 10.');
});

test('CGPA converter: accepts the minimum supported factor', () => {
  assert.equal(convertCgpaPercentage('cgpa', 8, 0.01), '8 CGPA × 0.01 = 0.08% (using the selected factor).');
});
