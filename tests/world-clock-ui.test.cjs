const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = readFileSync(join(__dirname, '..', 'world-clock-time-zone-converter.html'), 'utf8');
const script = [...html.matchAll(/<script type="module">([\\s\\S]*?)<\\/script>/g)][0]?.[1];

test('world clock invalidates stale conversion and copy status when local time changes', () => {
  assert.ok(script, 'world clock module script should exist');
  assert.match(script, /input\\.addEventListener\\("input",invalidateConversion\\)/);
  assert.match(script, /function invalidateConversion\\(\\)[\\s\\S]*?copyStatus\\.textContent=""/);
  assert.match(script, /result\\.textContent="Time inputs changed\\. Convert again\\."/);
});

test('changing destination time zone refreshes the conversion and clears copied status', () => {
  assert.ok(script, 'world clock module script should exist');
  assert.match(script, /select\\.addEventListener\\("change",\\(\\)=>\\{invalidateConversion\\(\\);if\\(input\\.value\\)convert\\(\\);\\}\\)/);
});
