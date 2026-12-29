const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateJewelleryPrice } = require('../assets/gold-jewellery-core.js');

test('calculates 22K jewellery value, making, wastage and 3% GST on the total transaction value', () => {
  const result = calculateJewelleryPrice({
    ratePerGram: 11426.6,
    weightGrams: 10,
    makingMode: 'percent',
    makingRate: 10,
    wastagePercent: 2,
    gstPercent: 3
  });
  assert.equal(result.goldValue, 114266);
  assert.equal(result.makingCharges, 11426.6);
  assert.equal(result.wastageValue, 2285.32);
  assert.equal(result.taxableValue, 127977.92);
  assert.equal(result.gst, 3839.34);
  assert.equal(Number(result.total.toFixed(2)), 131817.26);
});

test('supports making charges per gram and other charges', () => {
  const result = calculateJewelleryPrice({
    ratePerGram: 10000,
    weightGrams: 5,
    makingMode: 'perGram',
    makingRate: 400,
    otherCharges: 1000,
    gstPercent: 3
  });
  assert.equal(result.goldValue, 50000);
  assert.equal(result.makingCharges, 2000);
  assert.equal(result.taxableValue, 53000);
  assert.equal(result.gst, 1590);
  assert.equal(result.total, 54590);
});

test('applies discount before GST', () => {
  const result = calculateJewelleryPrice({
    ratePerGram: 10000,
    weightGrams: 10,
    makingRate: 0,
    discountPercent: 10,
    gstPercent: 3
  });
  assert.equal(result.beforeDiscount, 100000);
  assert.equal(result.discount, 10000);
  assert.equal(result.taxableValue, 90000);
  assert.equal(result.gst, 2700);
  assert.equal(result.total, 92700);
});

test('supports zero making, wastage, discount and GST', () => {
  const result = calculateJewelleryPrice({
    ratePerGram: 9500,
    weightGrams: 2,
    makingMode: 'percent',
    makingRate: 0,
    wastagePercent: 0,
    discountPercent: 0,
    gstPercent: 0
  });
  assert.equal(result.total, 19000);
});

test('rejects invalid amounts, percentages and making mode', () => {
  assert.throws(() => calculateJewelleryPrice({ ratePerGram: 0, weightGrams: 1 }), RangeError);
  assert.throws(() => calculateJewelleryPrice({ ratePerGram: 100, weightGrams: -1 }), RangeError);
  assert.throws(() => calculateJewelleryPrice({ ratePerGram: 100, weightGrams: 1, wastagePercent: 101 }), RangeError);
  assert.throws(() => calculateJewelleryPrice({ ratePerGram: 100, weightGrams: 1, discountPercent: 101 }), RangeError);
  assert.throws(() => calculateJewelleryPrice({ ratePerGram: 100, weightGrams: 1, makingMode: 'unknown' }), /Choose/);
});

test('rejects overflow in gold value and derived jewellery charges', () => {
  assert.throws(() => calculateJewelleryPrice({
    ratePerGram: 1e308,
    weightGrams: 10
  }), /outside the supported numeric range/);
  assert.throws(() => calculateJewelleryPrice({
    ratePerGram: 1e200,
    weightGrams: 1e100
  }), /outside the supported numeric range/);
  assert.throws(() => calculateJewelleryPrice({
    ratePerGram: 1e100,
    weightGrams: 1,
    makingRate: 1e210
  }), /outside the supported numeric range/);
});

test('rejects overflow when rounding a large but finite amount to paise', () => {
  assert.throws(() => calculateJewelleryPrice({
    ratePerGram: 2e306,
    weightGrams: 1
  }), /outside the supported numeric range/);
});
