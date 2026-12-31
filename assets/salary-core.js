(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PulseGridSalary = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STANDARD_DEDUCTION = 75000;
  const CESS_RATE = 0.04;
  const SLABS = [
    [400000, 0],
    [800000, 0.05],
    [1200000, 0.10],
    [1600000, 0.15],
    [2000000, 0.20],
    [2400000, 0.25],
    [Infinity, 0.30]
  ];
  function number(value, label) {
    if (typeof value === "string" && value.trim() === "") throw new RangeError(label + " is required");
    const result = Number(value);
    if (!Number.isFinite(result) || result < 0) throw new RangeError(label + " must be a non-negative number");
    return result;
  }

  function roundToTen(value) {
    const wholeRupees = Math.floor(value);
    return Math.round(wholeRupees / 10) * 10;
  }

  function taxAtSlabs(income) {
    let tax = 0;
    let lower = 0;
    for (const [upper, rate] of SLABS) {
      if (income <= lower) break;
      tax += (Math.min(income, upper) - lower) * rate;
      lower = upper;
      if (income <= upper) break;
    }
    return tax;
  }

  function taxAfterRebate(income, resident) {
    const tax = taxAtSlabs(income);
    if (!resident) return { taxBeforeRebate: tax, rebate: 0, taxAfterRebate: tax };
    let rebate = 0;
    if (income <= 1200000) {
      rebate = Math.min(tax, 60000);
    } else {
      rebate = Math.min(tax, Math.max(0, tax - (income - 1200000)));
    }
    return { taxBeforeRebate: tax, rebate, taxAfterRebate: tax - rebate };
  }

  function surchargeFor(income, tax, resident) {
    if (income <= 5000000 || tax <= 0) return { rate: 0, surcharge: 0, marginalRelief: 0 };
    let rate, previousRate, previousThreshold;
    if (income <= 10000000) {
      rate = 0.10; previousRate = 0; previousThreshold = 5000000;
    } else if (income <= 20000000) {
      rate = 0.15; previousRate = 0.10; previousThreshold = 10000000;
    } else {
      rate = 0.25; previousRate = 0.15; previousThreshold = 20000000;
    }
    const normalSurcharge = tax * rate;
    const previousTax = taxAfterRebate(previousThreshold, resident).taxAfterRebate;
    const maximumTaxAtIncome = previousTax * (1 + previousRate) + (income - previousThreshold);
    const permittedSurcharge = Math.max(0, Math.min(normalSurcharge, maximumTaxAtIncome - tax));
    return {
      rate,
      surcharge: permittedSurcharge,
      marginalRelief: normalSurcharge - permittedSurcharge
    };
  }

  function calculateTakeHome(input = {}) {
    const gross = number(input.annualGrossSalary, "Annual gross salary");
    const employeePf = number(input.employeePfAnnual ?? 0, "Employee PF");
    const professionalTax = number(input.professionalTaxAnnual ?? 0, "Professional tax");
    const otherDeductions = number(input.otherDeductionsAnnual ?? 0, "Other deductions");
    const taxablePerquisites = number(input.taxablePerquisitesAnnual ?? 0, "Taxable perquisites");
    const resident = input.resident !== false;
    if (gross > 100000000) throw new RangeError("Annual gross salary must not exceed ₹10 crore");
    if (employeePf + professionalTax + otherDeductions > gross) {
      throw new RangeError("Employee deductions cannot exceed gross salary");
    }

    const annualTaxableSalary = gross + taxablePerquisites;
    const standardDeduction = Math.min(STANDARD_DEDUCTION, annualTaxableSalary);
    // Section 202(2)(a)(iv) disallows the section 19(1), Table Sl. No. 1
    // employment-tax deduction under the new regime. Professional tax still
    // reduces cash take-home below, but must not reduce taxable income.
    const deductibleProfessionalTax = 0;
    const taxableIncome = roundToTen(Math.max(0, annualTaxableSalary - standardDeduction));
    const base = taxAfterRebate(taxableIncome, resident);
    const surchargeData = surchargeFor(taxableIncome, base.taxAfterRebate, resident);
    const cess = (base.taxAfterRebate + surchargeData.surcharge) * CESS_RATE;
    const annualTax = roundToTen(base.taxAfterRebate + surchargeData.surcharge + cess);
    const annualTakeHome = gross - employeePf - professionalTax - otherDeductions - annualTax;

    return {
      annualGrossSalary: gross,
      annualTaxableSalary,
      taxablePerquisites,
      standardDeduction,
      deductibleProfessionalTax,
      taxableIncome,
      taxBeforeRebate: base.taxBeforeRebate,
      rebate: base.rebate,
      taxAfterRebate: base.taxAfterRebate,
      surchargeRate: surchargeData.rate,
      surcharge: surchargeData.surcharge,
      marginalRelief: surchargeData.marginalRelief,
      cess,
      annualTax,
      employeePf,
      professionalTax,
      otherDeductions,
      annualTakeHome,
      monthlyGrossSalary: gross / 12,
      monthlyTax: annualTax / 12,
      monthlyTakeHome: annualTakeHome / 12,
      resident,
      taxYear: "2026-27",
      regime: "new"
    };
  }

  return { calculateTakeHome, taxAtSlabs, roundToTen, STANDARD_DEDUCTION, SLABS };
});
