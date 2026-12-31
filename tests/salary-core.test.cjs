const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateTakeHome, roundToTen } = require('../assets/salary-core.js');

test('TY 2026-27 new-regime standard deduction and section 156 rebate produce zero tax at ₹12.75 lakh salary', () => {
  const result = calculateTakeHome({ annualGrossSalary: 1275000 });
  assert.equal(result.standardDeduction, 75000);
  assert.equal(result.taxableIncome, 1200000);
  assert.equal(result.taxBeforeRebate, 60000);
  assert.equal(result.rebate, 60000);
  assert.equal(result.annualTax, 0);
});

test('section 156 marginal relief caps tax at income above ₹12 lakh', () => {
  const result = calculateTakeHome({ annualGrossSalary: 1300000 });
  assert.equal(result.taxableIncome, 1225000);
  assert.equal(result.taxBeforeRebate, 63750);
  assert.equal(result.rebate, 38750);
  assert.equal(result.taxAfterRebate, 25000);
  assert.equal(result.annualTax, 26000);
});

test('resident salary up to ₹12 lakh taxable income receives the full applicable rebate', () => {
  const result = calculateTakeHome({ annualGrossSalary: 1000000 });
  assert.equal(result.taxBeforeRebate, 32500);
  assert.equal(result.rebate, 32500);
  assert.equal(result.annualTax, 0);
});

test('non-residents do not receive the section 156 resident-individual rebate', () => {
  const result = calculateTakeHome({ annualGrossSalary: 1275000, resident: false });
  assert.equal(result.taxBeforeRebate, 60000);
  assert.equal(result.rebate, 0);
  assert.equal(result.annualTax, 62400);
});

test('taxable non-cash perquisites increase taxable salary but not cash take-home', () => {
  const base = calculateTakeHome({ annualGrossSalary: 1800000 });
  const withPerquisites = calculateTakeHome({ annualGrossSalary: 1800000, taxablePerquisitesAnnual: 300000 });
  assert.equal(withPerquisites.annualGrossSalary, base.annualGrossSalary);
  assert.equal(withPerquisites.annualTaxableSalary, base.annualTaxableSalary + 300000);
  assert.equal(withPerquisites.taxableIncome, base.taxableIncome + 300000);
  assert.equal(withPerquisites.annualTakeHome, base.annualTakeHome - (withPerquisites.annualTax - base.annualTax));
});

test('employee PF reduces take-home but is not deducted from taxable income in this new-regime estimate', () => {
  const noPf = calculateTakeHome({ annualGrossSalary: 1800000 });
  const withPf = calculateTakeHome({ annualGrossSalary: 1800000, employeePfAnnual: 90000 });
  assert.equal(withPf.taxableIncome, noPf.taxableIncome);
  assert.equal(withPf.annualTax, noPf.annualTax);
  assert.equal(withPf.annualTakeHome, noPf.annualTakeHome - 90000);
});

test('professional tax is withheld from take-home but is not deductible under the new regime', () => {
  const noPt = calculateTakeHome({ annualGrossSalary: 1800000 });
  const withPt = calculateTakeHome({ annualGrossSalary: 1800000, professionalTaxAnnual: 2500 });
  assert.equal(withPt.taxableIncome, noPt.taxableIncome);
  assert.equal(withPt.annualTax, noPt.annualTax);
  assert.equal(withPt.deductibleProfessionalTax, 0);
  assert.equal(withPt.professionalTax, 2500);
  assert.equal(withPt.annualTakeHome, noPt.annualTakeHome - 2500);
});

test('professional tax does not change the ₹12 lakh rebate threshold calculation', () => {
  const result = calculateTakeHome({ annualGrossSalary: 1275000, professionalTaxAnnual: 2500 });
  assert.equal(result.taxableIncome, 1200000);
  assert.equal(result.annualTax, 0);
  assert.equal(result.annualTakeHome, 1272500);
});

test('surcharge marginal relief applies immediately above the ₹50 lakh threshold', () => {
  const atThreshold = calculateTakeHome({ annualGrossSalary: 5075000 });
  const aboveThreshold = calculateTakeHome({ annualGrossSalary: 5175000 });
  assert.equal(atThreshold.surchargeRate, 0);
  assert.equal(aboveThreshold.surchargeRate, 0.10);
  assert.ok(aboveThreshold.marginalRelief > 0);
});

test('new-regime surcharge is capped at 25% above ₹2 crore', () => {
  const result = calculateTakeHome({ annualGrossSalary: 25000000 });
  assert.equal(result.surchargeRate, 0.25);
});

test('surcharge rate changes at ₹1 crore and ₹2 crore taxable income thresholds', () => {
  const atOneCrore = calculateTakeHome({ annualGrossSalary: 10075000 });
  const aboveOneCrore = calculateTakeHome({ annualGrossSalary: 10075005 });
  const atTwoCrore = calculateTakeHome({ annualGrossSalary: 20075000 });
  const aboveTwoCrore = calculateTakeHome({ annualGrossSalary: 20075005 });
  assert.equal(atOneCrore.surchargeRate, 0.10);
  assert.equal(aboveOneCrore.surchargeRate, 0.15);
  assert.equal(atTwoCrore.surchargeRate, 0.15);
  assert.equal(aboveTwoCrore.surchargeRate, 0.25);
  assert.ok(aboveOneCrore.marginalRelief > 0);
  assert.ok(aboveTwoCrore.marginalRelief > 0);
});

test('section 516 rounds taxable income and tax payable to the nearest ten rupees after ignoring paise', () => {
  assert.equal(roundToTen(1234.99), 1230);
  assert.equal(roundToTen(1235.01), 1240);
  const result = calculateTakeHome({ annualGrossSalary: 1075005 });
  assert.equal(result.taxableIncome, 1000010);
  assert.equal(result.annualTax % 10, 0);
});

test('rejects invalid salary and deductions exceeding gross salary', () => {
  assert.throws(() => calculateTakeHome({ annualGrossSalary: -1 }), RangeError);
  assert.throws(() => calculateTakeHome({ annualGrossSalary: 100000, employeePfAnnual: 100001 }), /cannot exceed/i);
});

test('rejects blank numeric values instead of silently interpreting them as zero', () => {
  assert.throws(() => calculateTakeHome({ annualGrossSalary: '' }), /required/);
  assert.throws(() => calculateTakeHome({ annualGrossSalary: 100000, employeePfAnnual: '' }), /required/);
  assert.throws(() => calculateTakeHome({ annualGrossSalary: 100000, professionalTaxAnnual: '   ' }), /required/);
});
