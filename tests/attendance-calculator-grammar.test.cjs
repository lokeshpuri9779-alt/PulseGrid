const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function run(values) {
  const html = readFileSync(join(__dirname, '..', 'attendance-calculator.html'), 'utf8');
  const start = html.lastIndexOf('<script>');
  const end = html.indexOf('</script>', start);
  assert.ok(start >= 0 && end > start, 'attendance calculator inline script exists');
  const script = html.slice(start + 8, end);
  const elements = new Map();
  const make = id => {
    const el = { id, value: '', children: [], listeners: {}, _text: '',
      addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
      append(child) { this.children.push(child); }
    };
    Object.defineProperty(el, 'textContent', {
      get() { return el._text + el.children.map(child => child.textContent).join(''); },
      set(value) { el._text = String(value); el.children = []; }
    });
    return el;
  };
  for (const id of ['attended', 'held', 'target', 'result', 'calculate']) elements.set(id, make(id));
  for (const [id, value] of Object.entries(values)) elements.get(id).value = String(value);
  const document = {
    querySelector(selector) { return elements.get(selector.slice(1)); },
    createElement() { return make('span'); }
  };
  vm.runInNewContext(script, { document, Number, Math, String });
  for (const fn of elements.get('calculate').listeners.click || []) fn();
  return elements.get('result').textContent;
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
