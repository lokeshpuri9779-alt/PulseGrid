const test = require('node:test');
const assert = require('node:assert/strict');
const { findUnderTarget } = require('../assets/image-target-core.js');

test('finds the highest tested quality that fits the target', async () => {
  const calls = [];
  const result = await findUnderTarget(async (quality, scale) => {
    calls.push({ quality, scale });
    return { size: Math.round(quality * 1000) };
  }, 700, { qualitySteps: 12, maxScaleSteps: 0 });
  assert.equal(result.withinTarget, true);
  assert.ok(result.blob.size <= 700);
  assert.ok(result.quality >= 0.68);
  assert.equal(result.scale, 1);
  assert.ok(calls.length > 1);
});

test('reduces dimensions only after quality search cannot meet the target', async () => {
  const result = await findUnderTarget(async (quality, scale) => ({
    size: Math.round(quality * 1000 * scale * scale),
  }), 400, { qualitySteps: 12, maxScaleSteps: 8 });
  assert.equal(result.withinTarget, true);
  assert.ok(result.blob.size <= 400);
  assert.ok(result.scale < 1);
});

test('returns the smallest available result and reports impossible targets', async () => {
  const result = await findUnderTarget(async () => ({ size: 900 }), 100, {
    qualitySteps: 4, maxScaleSteps: 2,
  });
  assert.equal(result.withinTarget, false);
  assert.equal(result.blob.size, 900);
  assert.equal(result.attempts, 12);
});

test('rejects invalid inputs and encoder output', async () => {
  await assert.rejects(() => findUnderTarget(null, 100), TypeError);
  await assert.rejects(() => findUnderTarget(async () => ({}), 100), /invalid result/i);
  await assert.rejects(() => findUnderTarget(async () => ({ size: 1 }), 0), RangeError);
});
