const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function run(values) {
  const html = readFileSync(join(__dirname, '..', 'attendance-calculator.html'), 'utf8');
  const match = html.match(/<script>([\\s\\S]*?)<\\/script>/);
  assert.ok(match, 'attendance calculator inline script exists');
  const elements = new Map();
  const make = id => ({
    id, value: '', textContent: '', children: [], listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    append(child) { this.children.push(child); }
  });
  for (const id of ['attended', 'held', 'target', 'result', 'calculate']) elements.set(id, make(id));
  for (const [id, value] of Object.entries(values)) elements.get(id).value = String(value);
  const document = {
    querySelector(selector) { return elements.get(selector.slice(1)); },
    createElement() { return make('span'); }
  };
  vm.runInNewContext(match[1], { document, Number, Math, String });
  for (const fn of elements.get('calculate').listeners.click || []) fn();
  return elements.get('result').children[0]?.textContent || elements.get('result').textContent;
}

test('Attendance: singular missed class uses correct grammar', () => {
  assert.match(run({ attended: 3, held: 4, target: 60 }), /miss up to 1 class in a row/);
});

test('Attendance: singular required class uses correct grammar', () => {
  assert.match(run({ attended: 2, held: 3, target: 75 }), /Attend 1 class consecutively/);
});

test('Attendance: plural class counts remain grammatically correct', () => {
  assert.match(run({ attended: 2, held: 4, target: 75 }), /Attend 4 classes consecutively/);
});
