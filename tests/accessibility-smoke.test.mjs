import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = [
  'file-tools.html',
  'sports-live-scores.html',
  'finance-calculators.html',
  'world-clock-time-zone-converter.html',
  'image-compressor.html',
  'in-hand-salary-calculator.html',
  'gold-jewellery-calculator.html',
];

for (const page of pages) {
  test(page + ' provides keyboard navigation and labelled controls', () => {
    const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
    assert.match(html, /<html\b[^>]*\blang=["']en["']/i, 'document language must be declared');
    assert.equal((html.match(/<a\b[^>]*class=["'][^"']*\bskip-link\b[^"']*["'][^>]*href=["']#main["']/gi) || []).length, 1,
      'exactly one skip link must target main content');
    assert.equal((html.match(/<main\b[^>]*id=["']main["']/gi) || []).length, 1,
      'exactly one main landmark must have the skip-link target');
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, 'page must have one primary heading');
    assert.equal((html.match(/<img\b(?![^>]*\balt=)[^>]*>/gi) || []).length, 0,
      'all images must declare alternative text');
    const controls = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
    for (const [, tag, attrs] of controls) {
      if (/\btype=["'](?:hidden|submit|button|reset|image)["']/i.test(attrs)) continue;
      const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1];
      const explicitlyLabelled = id && (html.includes('for="' + id + '"') || html.includes("for='" + id + "'"));
      const controlOffset = html.indexOf(attrs);
      const preceding = html.slice(0, controlOffset);
      const nestedLabel = preceding.lastIndexOf('<label') > preceding.lastIndexOf('</label>') &&
        html.indexOf('</label>', controlOffset) !== -1;
      const labelled = /\baria-label(?:ledby)?=["'][^"']+["']/i.test(attrs) || explicitlyLabelled || nestedLabel;
      assert.ok(labelled, 'form control ' + (id || tag) + ' must have an accessible label');
    }
  });
}
