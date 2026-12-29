import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
const pages = [...sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)]
  .map(([, loc]) => new URL(loc.trim()))
  .filter(url => url.pathname.startsWith('/PulseGrid/') && url.pathname.endsWith('.html'))
  .map(url => decodeURIComponent(url.pathname.slice('/PulseGrid/'.length)));

assert.ok(pages.length > 0, 'sitemap must contain public HTML pages');

for (const page of pages) {
  test(page + ' provides keyboard navigation and labelled controls', () => {
    const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
    assert.match(html, /<html\b[^>]*\blang=["'][^"']+["']/i, 'document language must be declared');
    const skipLinks = [...html.matchAll(/<a\b[^>]*>/gi)]
      .filter(([tag]) => /\bclass=["'][^"']*\bskip-link\b[^"']*["']/i.test(tag));
    assert.equal(skipLinks.length, 1, 'exactly one skip link must be present');
    const skipTarget = (skipLinks[0][0].match(/\bhref=["']#([^"']+)["']/i) || [])[1];
    assert.ok(skipTarget, 'skip link must use an in-page fragment target');
    const mainLandmarks = [...html.matchAll(/<main\b([^>]*)>/gi)];
    assert.equal(mainLandmarks.length, 1, 'page must have exactly one main landmark');
    const mainId = (mainLandmarks[0][1].match(/\\bid=["']([^"']+)["']/i) || [])[1];
    assert.equal(mainId, skipTarget, 'skip link must target the main landmark');
      'skip link must target the main landmark');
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
