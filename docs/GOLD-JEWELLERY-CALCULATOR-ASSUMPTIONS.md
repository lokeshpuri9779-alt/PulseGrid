# Gold jewellery price calculator assumptions

**Scope:** Consumer estimate for retail jewellery pricing in India. It is not a live-rate feed or a jeweller quotation.

## Inputs and calculation

- Rate per gram: user enters the current rate for the selected purity (24K/999, 22K/916, 18K/750 or 14K/585). The purity selector is descriptive; the calculator does not convert one purity's rate into another.
- Gold value = rate per gram × weight in grams.
- Wastage value = gold value × wastage percentage.
- Making charges = gold value × making percentage, or weight × rupees-per-gram charge.
- Other included charges are user-entered.
- Discount is applied to gold value + wastage + making charges + other included charges.
- GST is applied to the resulting taxable transaction value using the rate entered by the user (default 3%).
- Total = taxable transaction value + GST. Currency components are rounded to two decimal places (paise).

## GST scope

The default 3% is intended for the retail sale of finished gold, diamond or silver jewellery to an end consumer. CBIC's Sectoral FAQ states GST at 3% on the total transaction value of jewellery whether making charges are shown separately or not. Job-work services are a different transaction and can have a different GST treatment (including 5% on job charges in the FAQ example). Users should verify their exact invoice and transaction type.

## Limitations

- Gold rate is manual. The page links to IBJA indicative rates; it does not scrape or automatically fetch a live rate.
- IBJA benchmark rates are not necessarily the final local jeweller rate. City premiums, taxes, import costs, product type and jeweller pricing may differ.
- Purity is a label only; enter the matching per-gram rate for the selected purity.
- Stone/other charges are included in the user-entered transaction value. Different products and invoice structures may require different tax treatment.
- The tool does not estimate buyback value, exchange deductions, hallmarking charges, stone valuation, investment returns or making-charge negotiations.
- No purchase recommendation is provided.

## Official references

- IBJA indicative retail selling rates: https://ibja.co/
- CBIC GST Sectoral FAQs (jewellery retail transaction value and job work): https://cbic-gst.gov.in/hindi/sectoral-faq.html?ld=SDINSOADirect
- GST Sectoral FAQ PDF (Gems & Jewellery): https://cgsthyderabadzone.gov.in/pages/faq/sectoralfaqs/5403gstsectoralfaq.pdf

## Automated checks

- `tests/gold-jewellery-core.test.cjs`: percent/per-gram making charges, wastage, discount, GST and invalid inputs.
- `tests/gold-jewellery-smoke.mjs`: Chromium browser test for sample jewellery bill calculations.
- `.github/workflows/gold-jewellery-validation.yml`: unit, SEO and browser validation.

## Verified release status

- All seven gold jewellery calculation unit tests passed.
- SEO/sitemap/internal-link validation passed.
- Chromium browser smoke passed both a percentage-based making-charge example (₹1,31,817.26) and a per-gram making-charge example (₹54,590.00), with zero page errors.
- Validation run: https://github.com/lokeshpuri9779-alt/PulseGrid/actions/runs/52499966830
