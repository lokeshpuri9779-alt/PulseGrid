const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('file-tools image selection ignores stale preview callbacks', () => {
  const html = fs.readFileSync(new URL('../file-tools.html', 'file://' + __filename), 'utf8');
  assert.match(html, /\\+\\+imageSelectionVersion/);
  assert.match(html, /if\(version!==imageSelectionVersion\)return/);
});

test('file-tools locks image and settings during target-size compression', () => {
  const html = fs.readFileSync(new URL('../file-tools.html', 'file://' + __filename), 'utf8');
  assert.match(html, /targetImageControls=\[\$\("imgFile"\),\$\("imgW"\),\$\("imgH"\),\$\("keepRatio"\),\$\("imgType"\),\$\("targetKb"\)\]/);
  assert.match(html, /targetImageControls\.forEach\(control=>control\.disabled=true\)/);
  assert.match(html, /targetImageControls\.forEach\(control=>control\.disabled=false\)/);
  assert.match(html, /clean\(sourceFile\.name\)\+"-target-"/);
});
