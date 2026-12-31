const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadWordCounter() {
  const html = readFileSync(join(__dirname, '..', 'word-counter.html'), 'utf8');
  const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const make = value => ({ value: String(value ?? ''), textContent: '', innerHTML: '', listeners: {}, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); } });
  const elements = { text: make('Hello world.'), result: make(), 'copy-status': make(), 'copy-result': make() };
  const document = { querySelector(selector) { return elements[selector.replace(/^#/, '')] || null; } };
  vm.runInNewContext(script, { document, Intl, Array, Math, navigator: {} });
  return elements;
}

test('Word counter updates counts and clears stale copy status after text edits', () => {
  const el = loadWordCounter();
  assert.match(el.result.innerHTML, /^2 words/);
  el['copy-status'].textContent = 'Result copied.';
  el.text.value = 'One two three';
  for (const fn of el.text.listeners.input || []) fn();
  assert.match(el.result.innerHTML, /^3 words/);
  assert.equal(el['copy-status'].textContent, '');
});
