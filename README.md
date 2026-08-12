# UK Business Calculators

Open formulas and test cases behind [PoundKit's free UK business calculators](https://poundkit.co.uk/).

This TypeScript library keeps common business calculations transparent, reusable, and easy to verify. Explore the calculators and background at the [PoundKit open calculator library](https://poundkit.co.uk/open-calculator-library/).

## Features

- Add VAT to a net amount, remove VAT from a gross amount, or calculate the VAT amount at a configurable rate
- Calculate gross profit and profit margin percentage
- Calculate break-even units and revenue
- Calculate a freelancer's required hourly rate using working time and billable utilisation
- TypeScript types, input validation, and unit tests with realistic UK business examples

## Installation

Clone the repository and install its development dependencies:

```sh
git clone https://github.com/poundkit/uk-business-calculators.git
cd uk-business-calculators
npm install
```

The package is not currently published to the npm registry. You can use it from a local checkout or install it directly from GitHub.

## Usage

```ts
import {
  calculateBreakEven,
  calculateFreelanceRate,
  calculateProfitMargin,
  calculateVatFromGross,
  calculateVatFromNet,
} from "@poundkit/uk-business-calculators";

calculateVatFromNet(100, 20);
// { net: 100, vat: 20, gross: 120 }

calculateVatFromGross(120, 20);
// { net: 100, vat: 20, gross: 120 }

calculateProfitMargin(10_000, 6_000);
// { revenue: 10000, cost: 6000, grossProfit: 4000, profitMarginPercentage: 40 }

calculateBreakEven(12_000, 50, 30);
// { contributionPerUnit: 20, contributionMarginPercentage: 40,
//   breakEvenUnits: 600, breakEvenRevenue: 30000 }

calculateFreelanceRate(60_000, 46, 37.5, 70);
// { annualBillableHours: 1207.5, requiredHourlyRate: 49.69 }
```

All monetary results are rounded to two decimal places. Percentage inputs use whole percentage values: pass `20` for 20%, not `0.2`.

To try the browser example, first run `npm run build`, serve the repository root with a local HTTP server, and open `examples/vat-widget.html`.

## Formula explanations

### VAT

```text
VAT amount = net amount × (VAT rate ÷ 100)
Gross amount = net amount + VAT amount
Net amount from gross = gross amount ÷ (1 + VAT rate ÷ 100)
```

The VAT rate is configurable. The examples and tests include the standard UK rate of 20%; confirm the rate applicable to your transaction.

### Profit margin

```text
Gross profit = revenue − cost
Profit margin (%) = gross profit ÷ revenue × 100
```

### Break-even

```text
Contribution per unit = sale price per unit − variable cost per unit
Break-even units = fixed costs ÷ contribution per unit
Break-even revenue = break-even units × sale price per unit
```

Break-even units are rounded up to the next whole unit, and revenue is calculated from that whole-unit result.

### Freelance rate

```text
Annual billable hours = working weeks × weekly hours × (billable utilisation ÷ 100)
Required hourly rate = desired annual income ÷ annual billable hours
```

Desired annual income should include any business costs, pension contributions, tax allowance, and profit the freelancer wants the rate to recover.

## Testing

```sh
npm test
npm run build
```

The test suite covers the standard UK VAT rate, common invoice values, product margin and break-even examples, and freelancer pricing scenarios.

## License

[MIT](LICENSE) © PoundKit.

These calculators are provided for general information and are not accounting, tax, or financial advice.
