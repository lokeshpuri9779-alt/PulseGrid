const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const salary = require("../assets/salary-core.js");
const gold = require("../assets/gold-jewellery-core.js");

test("salary: standard deduction and resident rebate produce zero tax at ₹12 lakh gross", () => {
  const result = salary.calculateTakeHome({ annualGrossSalary: 1200000 });
  assert.equal(result.standardDeduction, 75000);
  assert.equal(result.taxableIncome, 1125000);
  assert.equal(result.annualTax, 0);
  assert.equal(result.annualTakeHome, 1200000);
});

test("salary: calculates tax and cess above the rebate threshold", () => {
  const result = salary.calculateTakeHome({ annualGrossSalary: 1300000 });
  assert.equal(result.taxableIncome, 1225000);
  assert.equal(result.taxAfterRebate, 25000);
  assert.equal(result.cess, 1000);
  assert.equal(result.annualTax, 26000);
  assert.equal(result.annualTakeHome, 1274000);
});

test("salary: non-resident does not receive the resident rebate", () => {
  const result = salary.calculateTakeHome({ annualGrossSalary: 1200000, resident: false });
  assert.equal(result.rebate, 0);
  assert.ok(result.annualTax > 0);
});

test("salary: PF, professional tax and other deductions reduce take-home", () => {
  const result = salary.calculateTakeHome({
    annualGrossSalary: 900000,
    employeePfAnnual: 24000,
    professionalTaxAnnual: 2500,
    otherDeductionsAnnual: 10000
  });
  assert.equal(result.annualTakeHome, 863500);
});

test("salary: rejects negative salary and deductions greater than gross", () => {
  assert.throws(() => salary.calculateTakeHome({ annualGrossSalary: -1 }), /non-negative/);
  assert.throws(() => salary.calculateTakeHome({
    annualGrossSalary: 100000,
    employeePfAnnual: 100001
  }), /cannot exceed gross/);
});

test("salary: rejects values above its documented ₹10 crore limit", () => {
  assert.throws(() => salary.calculateTakeHome({ annualGrossSalary: 100000001 }), /₹10 crore/);
});

test("gold: calculates gold, wastage, making charge, discount, GST and total", () => {
  const result = gold.calculateJewelleryPrice({
    ratePerGram: 7500,
    weightGrams: 10,
    makingMode: "percent",
    makingRate: 10,
    wastagePercent: 5,
    otherCharges: 500,
    discountPercent: 10,
    gstPercent: 3
  });
  assert.equal(result.goldValue, 75000);
  assert.equal(result.wastageValue, 3750);
  assert.equal(result.makingCharges, 7500);
  assert.equal(result.discount, 8675);
  assert.equal(result.taxableValue, 78075);
  assert.equal(result.gst, 2342.25);
  assert.equal(result.total, 80417.25);
});

test("gold: supports per-gram making charges", () => {
  const result = gold.calculateJewelleryPrice({
    ratePerGram: 7000, weightGrams: 8, makingMode: "perGram", makingRate: 125
  });
  assert.equal(result.makingCharges, 1000);
  assert.equal(result.total, 58710);
});

test("gold: zero discount and zero GST preserve the pre-tax total", () => {
  const result = gold.calculateJewelleryPrice({
    ratePerGram: 6000, weightGrams: 5, gstPercent: 0
  });
  assert.equal(result.total, 30000);
});

test("gold: rejects zero gold rate or weight", () => {
  assert.throws(() => gold.calculateJewelleryPrice({ ratePerGram: 0, weightGrams: 1 }), /greater than zero/);
  assert.throws(() => gold.calculateJewelleryPrice({ ratePerGram: 1, weightGrams: 0 }), /greater than zero/);
});

test("gold: rejects percentages outside the supported range and unknown modes", () => {
  assert.throws(() => gold.calculateJewelleryPrice({
    ratePerGram: 100, weightGrams: 1, discountPercent: 101
  }), /0–100/);
  assert.throws(() => gold.calculateJewelleryPrice({
    ratePerGram: 100, weightGrams: 1, makingMode: "unknown"
  }), /Choose percentage or per-gram/);
});

test("regression: CGPA converter guards results above the 10-point scale", () => {
  const html = fs.readFileSync(path.join(__dirname, "../cgpa-percentage-converter.html"), "utf8");
  assert.match(html, /if\(cgpa>10\)/);
});

test("regression: speed converter continues to support signed velocity", () => {
  const html = fs.readFileSync(path.join(__dirname, "../speed-converter.html"), "utf8");
  assert.match(html, /Number\.isFinite\(value\)/);
  assert.doesNotMatch(html, /value<0/);
  assert.doesNotMatch(html, /min="0" step="any" placeholder="Enter a speed"/);
});
