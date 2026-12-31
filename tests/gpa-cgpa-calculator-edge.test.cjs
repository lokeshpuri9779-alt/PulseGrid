const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadGPA({ scale = 10, courses = [{ credits: 4, points: 9 }, { credits: 3, points: 8 }], semesters = [{ credits: 20, points: 8.5 }, { credits: 22, points: 9 }] } = {}) {
  const html = readFileSync(join(__dirname, '..', 'gpa-cgpa-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
  assert.ok(script);
  const make = value => ({ value: String(value ?? ''), textContent: '', disabled: false, listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }, click() { for (const fn of this.listeners.click || []) fn(); } });
  const row = (creditClass, pointClass, credits, points) => ({ remove: make(), querySelector(selector) { if (selector === '.' + creditClass) return make(credits); if (selector === '.' + pointClass) return make(points); if (selector === '.remove') return this.remove; return null; } });
  const container = rows => ({ children: rows, listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); } });
  const elements = {
    scale: make(scale), courses: container(courses.map(x => row('credits','points',x.credits,x.points))),
    semesters: container(semesters.map(x => row('semester-credits','semester-gpa',x.credits,x.points))),
    'add-course': make(), 'add-semester': make(), 'calc-gpa': make(), 'calc-cgpa': make(),
    'gpa-result': make(), 'cgpa-result': make()
  };
  const document = { querySelector(selector) { return elements[selector.replace(/^#/, '')] || null; } };
  vm.runInNewContext(script, { document, Number, Math, String });
  return elements;
}

test('GPA: calculates credit-weighted course grade points', () => {
  const el = loadGPA();
  el['calc-gpa'].click();
  assert.match(el['gpa-result'].textContent, /Semester GPA: 8\.5714/);
});

test('CGPA: weights semester GPAs by semester credits', () => {
  const el = loadGPA();
  el['calc-cgpa'].click();
  assert.match(el['cgpa-result'].textContent, /Cumulative CGPA: 8\.7619/);
});

test('GPA: avoids underflow when multiplying subnormal credits by grade points', () => {
  const el = loadGPA({ courses: [{ credits: 5e-324, points: 0.1 }] });
  el['calc-gpa'].click();
  assert.match(el['gpa-result'].textContent, /Semester GPA: 0\.1000/);
});

test('GPA: rejects credits whose accumulated total overflows', () => {
  const el = loadGPA({ courses: [{ credits: 1e308, points: 9 }, { credits: 1e308, points: 8 }] });
  el['calc-gpa'].click();
  assert.match(el['gpa-result'].textContent, /Check every course/);
});

test('GPA: rejects blank and out-of-scale grade points', () => {
  const blank = loadGPA({ courses: [{ credits: 3, points: '' }] });
  blank['calc-gpa'].click();
  assert.match(blank['gpa-result'].textContent, /Check every course/);
  const high = loadGPA({ courses: [{ credits: 3, points: 10.01 }] });
  high['calc-gpa'].click();
  assert.match(high['gpa-result'].textContent, /Check every course/);
});

test('GPA and CGPA: new row labels remain unique after removals', () => {
  const html = readFileSync(join(__dirname, '..', 'gpa-cgpa-calculator.html'), 'utf8');
  assert.match(html, /let nextCourseNumber=courses\\.children\\.length\\+1,nextSemesterNumber=semesters\\.children\\.length\\+1;/);
  assert.match(html, /const isCourse=type===\\"course\\",index=isCourse\\?nextCourseNumber\\+\\+:nextSemesterNumber\\+\\+;/);
  assert.doesNotMatch(html, /const index=container\\.children\\.length\\+1;/);
});
