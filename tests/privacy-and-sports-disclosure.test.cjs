const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');
const sportsPages = [
  'sports-live-scores.html',
  'ipl-live-scores.html',
  'fifa-world-cup-live-scores.html',
  'indian-super-league-live-scores.html'
];
const home = 'https://lokeshpuri9779-alt.github.io/PulseGrid/';

test('privacy policy explains direct SportScore requests and request metadata', () => {
  const policy = read('privacy.html');
  assert.match(policy, /SportScore at sportscore\.com/);
  assert.match(policy, /search terms for teams, players or competitions/);
  assert.match(policy, /IP address and ordinary browser\/network request metadata/);
  assert.match(policy, /embed SportScore standings content in an iframe/);
});

test('each sports page discloses provider requests beside its attribution', () => {
  for (const path of sportsPages) {
    const page = read(path);
    const attribution = page.indexOf('Powered by SportScore');
    const disclosure = page.indexOf('Live data is requested directly from SportScore', attribution);
    assert.ok(attribution >= 0, path + ' must credit SportScore');
    assert.ok(disclosure > attribution && disclosure - attribution < 500, path + ' must disclose the provider data flow near attribution');
    assert.match(page.slice(disclosure, disclosure + 400), /href="privacy\.html"/);
  }
});

test('sports breadcrumb structured data uses the canonical homepage URL', () => {
  for (const path of sportsPages) {
    const page = read(path);
    assert.ok(page.includes('"name":"Home","item":"' + home + '"'), path + ' must use the canonical homepage URL');
    assert.ok(!page.includes('PulseGrid/./'), path + ' must not use a dot-segment homepage URL');
  }
});
