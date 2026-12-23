# UK Business Calculators

[![CI](https://github.com/Poundkit01/uk-business-calculators/actions/workflows/test.yml/badge.svg)](https://github.com/Poundkit01/uk-business-calculators/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/github/license/Poundkit01/uk-business-calculators)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Open formulas and test cases behind [PoundKit's free UK business calculators](https://poundkit.co.uk/).

**Official PoundKit links:** [Website](https://poundkit.co.uk/) · [Open Calculator Library](https://poundkit.co.uk/open-calculator-library/)

This repository is a small, dependency-light TypeScript library for common UK business calculations. Its formulas, rounding rules, validation, and realistic test cases are public so developers and business owners can inspect how PoundKit produces its results.

Explore the complete [Open Calculator Library](https://poundkit.co.uk/open-calculator-library/) on PoundKit.

## Why this repository exists

Business calculators should be understandable and verifiable. This project makes the core calculation logic behind PoundKit's free tools available as open source so that people can:

- inspect the formulas instead of treating a calculator as a black box;
- verify expected results against reusable test cases;
- reuse the TypeScript functions in their own tools and prototypes; and
- suggest corrections or improvements through normal open-source collaboration.

The library contains calculation logic only. It does not process or store private user data, and it is not accounting, tax, financial, or legal advice.

## Supported calculators

| Calculator | Library capability | PoundKit tool |
| --- | --- | --- |
| VAT | Add VAT, remove VAT, and calculate the VAT amount at a configurable rate | [UK VAT Calculator](https://poundkit.co.uk/vat-calculator/) |
| Profit margin | Calculate gross profit and profit margin percentage | [Profit Margin Calculator](https://poundkit.co.uk/profit-margin-calculator/) |
| Break-even | Calculate whole break-even units and the corresponding revenue | [Break-even Calculator](https://poundkit.co.uk/break-even-calculator/) |
| Freelance rate | Calculate the hourly rate required for an annual income target and billable utilisation | [Freelance Rate Calculator](https://poundkit.co.uk/freelance-rate-calculator/) |
| Freelance project price | Turn an hourly or day rate into a project quote with meetings, revisions, expenses, and contingency | [Freelance Project Price Calculator](https://poundkit.co.uk/freelance-project-price-calculator/) |
| Self Assessment tax | Estimate UK Income Tax, Class 4 National Insurance, take-home income, and monthly reserve | [Self Assessment Tax Calculator](https://poundkit.co.uk/self-assessment-tax-calculator/) |
| Late payment interest | Estimate simple statutory or contractual interest and fixed recovery costs on overdue invoices | [Late Payment Interest Calculator](https://poundkit.co.uk/late-payment-interest-calculator/) |
| MTD Income Tax | Check Making Tax Digital for Income Tax staged qualifying-income thresholds | [Making Tax Digital Checker](https://poundkit.co.uk/making-tax-digital-income-tax-checker/) |
| Corporation Tax | Estimate 2026/27 UK Corporation Tax at 19%, 25% and Marginal Relief (including exempt ABGH dividends) | [UK Corporation Tax Calculator](https://poundkit.co.uk/corporation-tax-calculator/) |
| Dividend Tax | Estimate 2026/27 UK Dividend Tax (10.75%, 35.75%, 39.35%) with £500 allowance and PA tapering | [UK Dividend Tax Calculator](https://poundkit.co.uk/dividend-tax-calculator/) |
| Sole Trader vs Limited Company | Compare 2026/27 UK take-home pay across Self Assessment, Employer NI, Corporation Tax and Dividends | [Sole Trader vs Limited Company Calculator](https://poundkit.co.uk/sole-trader-vs-limited-company-calculator/) |
| VAT Flat Rate Scheme | Check the 16.5% Limited Cost Business rule, 1% first-year discount and Standard VAT savings | [UK VAT Flat Rate Scheme Calculator](https://poundkit.co.uk/vat-flat-rate-calculator/) |

## Related PoundKit Resources

- [VAT Calculator](https://poundkit.co.uk/vat-calculator/)
- [UK VAT Flat Rate Scheme Calculator](https://poundkit.co.uk/vat-flat-rate-calculator/)
- [Profit Margin Calculator](https://poundkit.co.uk/profit-margin-calculator/)
- [Break-even Calculator](https://poundkit.co.uk/break-even-calculator/)
- [Freelance Rate Calculator](https://poundkit.co.uk/freelance-rate-calculator/)
- [Freelance Project Price Calculator](https://poundkit.co.uk/freelance-project-price-calculator/)
- [Self Assessment Tax Calculator](https://poundkit.co.uk/self-assessment-tax-calculator/)
- [Late Payment Interest Calculator](https://poundkit.co.uk/late-payment-interest-calculator/)
- [Making Tax Digital Checker](https://poundkit.co.uk/making-tax-digital-income-tax-checker/)
- [UK Corporation Tax Calculator](https://poundkit.co.uk/corporation-tax-calculator/)
- [UK Dividend Tax Calculator](https://poundkit.co.uk/dividend-tax-calculator/)
- [Sole Trader vs Limited Company Calculator](https://poundkit.co.uk/sole-trader-vs-limited-company-calculator/)

## Installation

Install from npm:

```sh
npm install @poundkit/uk-business-calculators
```

Or clone the repository and install its development dependencies for local development:

```sh
git clone https://github.com/Poundkit01/uk-business-calculators.git
cd uk-business-calculators
npm install
```

Build the JavaScript and TypeScript declaration files into `dist/`:

```sh
npm run build
```

## Usage examples

The public API is defined in `src/index.ts` and emitted to `dist/index.js` by the build.

### VAT

```ts
import {
  calculateVatAmount,
  calculateVatFromGross,
  calculateVatFromNet,
} from "./dist/index.js";

calculateVatFromNet(100, 20);
// { net: 100, vat: 20, gross: 120 }

calculateVatFromGross(120, 20);
// { net: 100, vat: 20, gross: 120 }

calculateVatAmount(250, 20);
// 50
```

### Profit margin

```ts
import { calculateProfitMargin } from "./dist/index.js";

calculateProfitMargin(10_000, 6_000);
// {
//   revenue: 10000,
//   cost: 6000,
//   grossProfit: 4000,
//   profitMarginPercentage: 40
// }
```

### Break-even

```ts
import { calculateBreakEven } from "./dist/index.js";

calculateBreakEven(12_000, 50, 30);
// {
//   contributionPerUnit: 20,
//   contributionMarginPercentage: 40,
//   breakEvenUnits: 600,
//   breakEvenRevenue: 30000
// }
```

### Freelance rate

```ts
import { calculateFreelanceRate } from "./dist/index.js";

calculateFreelanceRate(60_000, 46, 37.5, 70);
// { annualBillableHours: 1207.5, requiredHourlyRate: 49.69 }
```

### Freelance project price

```ts
import { calculateHourlyProjectPrice } from "./dist/index.js";

calculateHourlyProjectPrice({
  rate: 55,
  delivery: 30,
  meetings: 5,
  revisions: 5,
  expenses: 100,
  contingencyPct: 10,
});
// suggestedProjectPrice: 2530
```

### Self Assessment tax

```ts
import { calculateSelfAssessmentTax } from "./dist/index.js";

calculateSelfAssessmentTax({
  businessIncome: 60_000,
  businessExpenses: 5_000,
  region: "ewni", // or "scotland" for 2026/27 Scottish Income Tax bands
});
// { taxYear: "2026/27", region: "ewni", profit: 55000, totalTax: 11788.6, ... }
```

### Late payment interest

```ts
import { calculateLatePaymentTotal } from "./dist/index.js";

calculateLatePaymentTotal({
  invoiceAmount: 2_000,
  dueDate: "2026-01-01",
  calculationDate: "2026-02-15",
  basis: "statutory",
  ratePct: 4.75,
});
// { daysOverdue: 45, annualRatePct: 12.75, interest: 31.44, recoveryCost: 70, total: 2101.44, ... }
```

### MTD for Income Tax

```ts
import { checkMTDThreshold } from "./dist/index.js";

checkMTDThreshold({
  taxYear: "2024/25",
  selfEmployment: 45_000,
  property: 12_000,
});
// { qualifyingIncome: 57000, threshold: 50000, exceedsThreshold: true, status: "required", ... }
```

### Corporation Tax (2026/27)

```ts
import { calculateCorporationTax } from "./dist/index.js";

calculateCorporationTax({
  taxableProfits: 100_000,
  associatedCompanies: 0,
  accountingPeriodDays: 365,
});
// { band: "marginal-relief", marginalRelief: 2250, corporationTax: 22750, effectiveRatePct: 22.75, marginalRatePct: 26.5, ... }
```

### Dividend Tax (2026/27)

```ts
import { calculateDividendTax } from "./dist/index.js";

calculateDividendTax({
  otherIncome: 40_000,
  dividends: 20_000,
});
// { totalDividendTax: 4528.76, netDividends: 15471.24, marginalDividendRatePct: 35.75, ... }
```

### Sole Trader vs Limited Company (2026/27)

```ts
import { calculateSoleTraderVsLtd } from "./dist/index.js";

calculateSoleTraderVsLtd({
  annualProfit: 80_000,
  region: "ewni",
  directorSalary: 12_570,
  dividendPayoutPct: 100,
});
// { soleTrader: { takeHomeIncome: 57711.4 }, ltd: { personalTakeHome: 55764.88 }, takeHomeDifference: -1946.52, ... }
```

### VAT Flat Rate Scheme (2026/27)

```ts
import { calculateVatFlatRate } from "./dist/index.js";

calculateVatFlatRate({
  netSales: 100_000,
  sectorRatePct: 14.5,
  relevantGoodsIncVat: 3_000,
  reclaimableInputVat: 600,
  firstYearDiscount: true,
});
// { isLimitedCostBusiness: false, effectiveFlatRatePct: 13.5, frsVatDue: 16200, standardVatDue: 19400, frsSavings: 3200, ... }
```

Monetary results are rounded to two decimal places. Percentage inputs use whole percentage values: pass `20` for 20%, not `0.2`.

The repository also includes a browser example at `examples/vat-widget.html`. Run `npm run build`, serve the repository root with a local HTTP server, and open the example page.

## Formula explanations

### VAT

```text
VAT amount = net amount × (VAT rate ÷ 100)
Gross amount = net amount + VAT amount
Net amount from gross = gross amount ÷ (1 + VAT rate ÷ 100)
VAT amount from gross = gross amount − net amount
```

The VAT rate is configurable. Tests include the standard UK rate of 20% as well as common invoice values. Confirm which rate applies to a transaction before using the result.

### Profit margin

```text
Gross profit = revenue − cost
Profit margin (%) = gross profit ÷ revenue × 100
```

Revenue must be greater than zero because a percentage margin is otherwise undefined.

### Break-even

```text
Contribution per unit = sale price per unit − variable cost per unit
Contribution margin (%) = contribution per unit ÷ sale price per unit × 100
Break-even units = fixed costs ÷ contribution per unit
Break-even revenue = break-even units × sale price per unit
```

The implementation rounds break-even units up to the next whole unit, then calculates revenue from that whole-unit result.

### Freelance rate

```text
Annual billable hours = working weeks × weekly hours × (billable utilisation ÷ 100)
Required hourly rate = desired annual income ÷ annual billable hours
```

Billable utilisation is the percentage of working time that can actually be invoiced to clients. Income targets should account for the costs and reserves the freelancer expects their rate to recover.

### Freelance project price

```text
Minimum quote = (rate × total project time) + direct expenses
Contingency = minimum quote × (contingency % ÷ 100)
Suggested quote = minimum quote + contingency
```

### Self Assessment tax

```text
Trading profit = business income − allowable expenses
Taxable income = max(0, profit + other income − Personal Allowance)
Total tax = Income Tax (bands) + Class 4 National Insurance
Monthly reserve = total tax ÷ 12
```

### Late payment interest

```text
Statutory annual rate = Bank of England reference rate + 8%
Daily interest = (debt × annual rate ÷ 100) ÷ 365
Simple interest = daily interest × overdue days
```

### Making Tax Digital for Income Tax

```text
Qualifying income = gross self-employment + gross property + other qualifying income (before expenses)
Required when qualifying income > staged tax-year threshold (£50,000 / £30,000 / £20,000)
```

### Corporation Tax (2026/27)

```text
Effective lower limit = (£50,000 ÷ (1 + associated companies)) × (accounting period days ÷ 365)
Effective upper limit = (£250,000 ÷ (1 + associated companies)) × (accounting period days ÷ 365)
Augmented profits = taxable profits + exempt ABGH distributions
Marginal Relief = (effective upper − augmented) × (taxable profits ÷ augmented) × 3/200
Marginal rate (in band) = 26.5% − 1.5% × (effective upper × exempt distributions ÷ augmented²)
```

### Dividend Tax (2026/27)

```text
Personal Allowance = max(0, £12,570 − max(0, total income − £100,000) ÷ 2)
Taxable dividends = max(0, gross dividends − unused Personal Allowance)
Bands (above £500 Dividend Allowance at 0%): 10.75% basic / 35.75% higher / 39.35% additional
```

### Sole Trader vs Limited Company (2026/27)

```text
Employer Class 1 NI = max(0, (director salary − £5,000) × 15% − Employment Allowance if eligible)
Company profit before CT = annual profit − director salary − Employer NI − extra admin cost
Ltd personal take-home = director salary − salary tax − Employee NI + dividends − Dividend Tax
```

### VAT Flat Rate Scheme (2026/27)

```text
Gross sales = net sales × (1 + standard VAT rate ÷ 100)
Minimum goods spend = max(2% × gross sales, £1,000 × periodMonths ÷ 12)
Flat rate = 16.5% if relevant goods < minimum goods spend, else sector rate (minus 1% in first year)
FRS VAT payable = gross sales × (effective flat rate ÷ 100)
```

## Testing

Run the unit tests:

```sh
npm test
```

Run the TypeScript build:

```sh
npm run build
```

Continuous integration runs both commands on Node.js 22 for every push and pull request. The test suite covers UK VAT, common invoice values, profit margin, break-even, validation, and freelancer pricing scenarios.

## About PoundKit

PoundKit provides free UK business calculators, invoice tools and templates for freelancers, sole traders and small businesses.

The calculator library publishes transparent formulas, examples and automated tests so users can understand and verify how calculations work.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the local setup, testing, and pull request process. Please report security concerns according to [SECURITY.md](SECURITY.md).

## License

Licensed under the [MIT License](LICENSE). Copyright © 2026 PoundKit.

PoundKit calculators are provided for general information and planning only. They do not constitute accounting, tax, financial, or legal advice.
