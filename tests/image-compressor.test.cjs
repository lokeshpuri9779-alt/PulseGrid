const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('image compressor ignores stale image-load callbacks', () => {
  const html = fs.readFileSync(new URL('../image-compressor.html', 'file://' + __filename), 'utf8');
  assert.match(html, /selectionVersion\+\+/);
  assert.match(html, /if\(version!==selectionVersion\)return/);
  assert.match(html, /selectedImage=null;button\.disabled=true/);
});

test('image compressor locks file and settings while encoding', () => {
  const html = fs.readFileSync(new URL('../image-compressor.html', 'file://' + __filename), 'utf8');
  assert.match(html, /compressionControls=\[\$\("imageFile"\),\$\("targetKb"\),\$\("format"\),\$\("maxWidth"\),\$\("maxHeight"\)\]/);
  assert.match(html, /compressionControls\.forEach\(control=>control\.disabled=true\)/);
  assert.match(html, /compressionControls\.forEach\(control=>control\.disabled=false\)/);
  assert.match(html, /a\.download=sourceFile\.name/);
});
