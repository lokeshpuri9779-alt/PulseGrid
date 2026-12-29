# Home-loan calculator assumptions

## Affordability calculator

Page: `home-loan-affordability-calculator.html`

- User enters monthly household take-home income, existing monthly EMIs, an assumed EMI-to-income obligation ratio, annual interest rate, tenure and down payment.
- Maximum total EMI capacity = monthly income × obligation ratio.
- New-loan EMI capacity = max(0, maximum total EMI capacity − existing EMIs).
- Loan principal is the present value of the new-loan EMI capacity over the selected tenure at the entered monthly interest rate.
- Illustrative property budget = estimated loan principal + user-entered down payment.
- The page shows rate sensitivity at the entered rate and +1/+2 percentage points while holding EMI capacity and tenure constant.

Limitations:
- The obligation ratio is a user-selected assumption, not a bank rule or approval decision.
- It does not apply lender-specific FOIR, credit score, age, property valuation, loan-to-value, fees, insurance or eligibility policies.
- Property budget excludes stamp duty, registration, brokerage, interiors and other purchase costs unless the user accounts for them separately.
- Interest is assumed fixed for the full tenure.

## Prepayment calculator

Page: `home-loan-prepayment-calculator.html`

- Calculates the regular EMI from principal, annual rate and tenure.
- Simulates monthly interest on the outstanding balance, then applies the regular EMI.
- Applies the extra principal payment after the regular EMI either every month or in each 12th month, depending on the selected mode.
- Compares the regular amortisation schedule with the accelerated schedule and reports interest saved, months saved and total extra principal paid.

Limitations:
- Assumes the regular EMI remains unchanged; extra payments reduce tenure.
- Assumes a constant interest rate and monthly payment timing.
- Excludes prepayment fees, rate resets, lender restrictions, payment-date differences, tax effects and contractual rules.
- It is an estimate, not a lender quote or recommendation to prepay.

## Automated validation

- `tests/home-loan-affordability-smoke.mjs` checks loan capacity, rate sensitivity and mobile layout.
- `tests/home-loan-prepayment-smoke.mjs` checks monthly and annual extra-payment scenarios.
- `.github/workflows/salary-calculator-validation.yml` runs the browser checks and SEO validation alongside the salary and sports tests.
