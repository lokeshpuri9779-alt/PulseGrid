# In-hand salary calculator — tax assumptions

**Version:** 1.0  
**Tax year:** 2026-27  
**Scope:** Resident or non-resident individual with salary income taxed under the default/new regime only.

## Calculation

1. Start with annual gross salary before employee-side deductions.
2. Subtract the standard deduction, capped at ₹75,000 for section 202(1) salary income.
3. Under the new regime, do not subtract professional tax from taxable salary: section 202(2)(a)(iv) excludes the deduction in section 19(1), Table Sl. No. 1. The professional-tax payment is still subtracted from cash take-home.
4. Apply the Tax Year 2026-27 section 202 slabs:
   - Up to ₹4,00,000: nil
   - ₹4,00,001–₹8,00,000: 5%
   - ₹8,00,001–₹12,00,000: 10%
   - ₹12,00,001–₹16,00,000: 15%
   - ₹16,00,001–₹20,00,000: 20%
   - ₹20,00,001–₹24,00,000: 25%
   - Above ₹24,00,000: 30%
5. For resident individuals, apply section 156:
   - Taxable income up to ₹12,00,000: rebate up to the tax payable or ₹60,000, whichever is lower.
   - Above ₹12,00,000: marginal relief where the tax exceeds the amount by which taxable income exceeds ₹12,00,000.
6. Apply new-regime surcharge where taxable income exceeds ₹50 lakh. The implemented bands are 10% above ₹50 lakh, 15% above ₹1 crore and 25% above ₹2 crore, with marginal relief at the thresholds.
7. Add 4% health and education cess on tax after rebate and surcharge.
8. Round computed total income and final amount payable to the nearest ₹10 under section 516 (ignore paise first).
9. Estimate take-home by subtracting annual income tax, employee PF, professional tax and user-entered other payroll deductions from gross salary; divide by 12 for monthly take-home.

## Important limitations

- This is a salary-only estimate, not a complete CTC calculator. Users must enter gross salary, not CTC. Employer PF, gratuity, insurance and non-cash benefits are not modelled.
- Employee PF is treated as a payroll deduction from take-home, not as a taxable-income deduction under the new-regime estimate.
- Professional tax paid by the employee is not deductible from taxable salary under the new regime because of section 202(2)(a)(iv); it is still deducted from estimated cash take-home.
- No old-regime comparison is provided.
- Other income, special-rate capital gains, HRA exemption, employer NPS contribution, tax credits, salary arrears relief, foreign income and complex perquisites are not modelled.
- Rebate under section 156 is only for resident individuals. Non-residents receive no section 156 rebate in this calculator.
- For income above ₹50 lakh, surcharge and threshold marginal relief are included for normal slab-rate salary income. Special-rate income can change the result.
- Output is an estimate. Users should verify with the official Income Tax Department calculator and their payroll documents.

## Official references

- Finance Bill 2026 memorandum (Tax Year 2026-27 slabs, surcharge and 4% cess): https://www.indiabudget.gov.in/doc/memo.pdf
- Income-tax Act, 2025, section 156 (rebate and marginal relief): https://wmstatic-prd.incometaxindia.gov.in/documents/20117/42998/Section-156_2026-04-01_05-11-58_344893_en.pdf
- Income-tax Act, 2025, section 19 (salary deductions and ₹75,000 standard deduction under section 202(1)): https://www.incometaxindia.gov.in/documents/20117/43006/Income-tax-Act-2025_2026_2026-08-25_10-41-45_a1d3cd_en.pdf
- Income-tax Act, 2025, section 202(2)(a)(iv) (excludes the section 19(1), Table Sl. No. 1 employment-tax deduction under the new regime): https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf
- Income-tax Act, 2025, section 516 (rounding to the nearest ₹10): https://www.incometaxindia.gov.in/documents/20117/43006/Income-tax-Act-2025_2026_2026-08-25_10-41-45_a1d3cd_en.pdf
- Official Income Tax Department calculator: https://www.incometax.gov.in/iec/foportal/income-tax-calculator

## Automated checks

- `tests/salary-core.test.cjs`: slabs, section 156 rebate, marginal relief, resident eligibility, PF handling, professional-tax withholding without a new-regime deduction, surcharge and invalid inputs (14 unit tests).
- `tests/salary-calculator-smoke.mjs`: browser check for the ₹12.75 lakh gross-salary example and non-resident no-rebate result.
- `.github/workflows/salary-calculator-validation.yml`: runs the unit tests, sitemap/SEO check and Chromium smoke test.

## Verified release status

- The calculation engine's 14 unit tests passed.
- SEO/sitemap/internal-link validation passed.
- The Chromium browser smoke test passed with zero page errors. It verified ₹1,06,250 monthly take-home for a resident individual with ₹12.75 lakh gross salary and zero employee deductions, and ₹62,400 annual tax for the same taxable income when resident-individual rebate eligibility is disabled.
- GitHub Actions validation: https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52497684610
- Static Pages deployment: https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52497683517

## CTC mode extension

- Gross-salary mode remains available.
- CTC mode accepts the non-taxable portions of employer PF, gratuity provision, other non-taxable employer benefits and taxable non-cash perquisites as separate, non-overlapping amounts.
- Cash gross salary is CTC less those components. Taxable perquisites are added to taxable salary but are not treated as monthly cash pay.
- The calculator does not infer employer PF or gratuity amounts. Users must use their salary structure values, enter only non-taxable portions in the PF/gratuity fields, and place any taxable employer contribution/perquisite in the taxable-perquisites field. Never count the same CTC component twice.
- Employer contribution tax exemptions, perquisite valuation rules and non-standard benefit treatment can be complex; this mode is an estimate, not a payroll engine.

- CTC mode was included in the passing browser run. The smoke test verified a ₹18 lakh CTC example with non-taxable employer components and ₹20,000 taxable perquisites, producing ₹16,48,985 cash gross and a separate taxable-salary figure.
- Final combined validation run, including salary, home-loan and sports browser tests: https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52498947284
