const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const corePath = path.join(__dirname, '..', 'assets', 'pdf-tool-core.js');
const PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
const INTEGRITY = 'sha256-D5pcrQeUHwgmWGyU4InYm5GMRuXBfPLVo8b2ZuO8aU8=';
function setup(appendChild) {
  const window = {};
  global.window = window;
  global.document = { createElement: tag => ({ tagName: tag }), head: { appendChild } };
  delete require.cache[require.resolve(corePath)];
  return { window, api: require(corePath) };
}
function ui() {
  return {
    button: { disabled: false, setAttribute() {}, removeAttribute() {} },
    result: { textContent: '', setAttribute() {}, removeAttribute() {} },
  };
}

test('PDF library is not fetched until the user runs a PDF tool', async () => {
  let appended = 0;
  const { window, api } = setup(() => { appended++; });
  assert.equal(appended, 0);
  window.PDFLib = { PDFDocument: {} };
  const { button, result } = ui();
  await api.run(button, result, async () => 'completed');
  assert.equal(appended, 0);
  assert.equal(result.textContent, 'completed');
});

test('first use loads the exact pinned CDN asset with SRI and anonymous CORS', async () => {
  let script;
  const { window, api } = setup(value => {
    script = value;
    window.PDFLib = { PDFDocument: {} };
    script.onload();
  });
  const { button, result } = ui();
  await api.run(button, result, async () => 'pdf ready');
  assert.equal(script.src, PDF_URL);
  assert.equal(script.integrity, INTEGRITY);
  assert.equal(script.crossOrigin, 'anonymous');
  assert.equal(script.referrerPolicy, 'no-referrer');
  assert.equal(result.textContent, 'pdf ready');
});

test('concurrent PDF actions share one in-flight library download', async () => {
  const scripts = [];
  const { window, api } = setup(script => scripts.push(script));
  const first = ui(), second = ui();
  const one = api.run(first.button, first.result, async () => 'one');
  const two = api.run(second.button, second.result, async () => 'two');
  assert.equal(scripts.length, 1);
  window.PDFLib = { PDFDocument: {} };
  scripts[0].onload();
  await Promise.all([one, two]);
  assert.equal(first.result.textContent, 'one');
  assert.equal(second.result.textContent, 'two');
});

test('failed CDN load reports a safe message and restores the button', async () => {
  let script;
  const { api } = setup(value => { script = value; script.onerror(); });
  const { button, result } = ui();
  await api.run(button, result, async () => 'should not run');
  assert.equal(result.textContent, 'PDF tools could not load. Check your connection and try again.');
  assert.equal(button.disabled, false);
});

test('failed CDN load can be retried on a later user action', async () => {
  const scripts = [];
  const { window, api } = setup(script => scripts.push(script));
  const first = ui();
  const failed = api.run(first.button, first.result, async () => 'not yet');
  scripts[0].onerror();
  await failed;
  const second = ui();
  const retry = api.run(second.button, second.result, async () => 'retried');
  assert.equal(scripts.length, 2);
  window.PDFLib = { PDFDocument: {} };
  scripts[1].onload();
  await retry;
  assert.equal(second.result.textContent, 'retried');
});
