/**
 * A simplified Self Assessment estimate for sole traders and freelancers.
 *
 * Supports both England/Wales/Northern Ireland ("ewni") and Scotland
 * ("scotland") non-savings, non-dividend Income Tax bands alongside UK-wide
 * Class 4 National Insurance.
 *
 * Tax rules vary by tax year and personal circumstances. This module is not a
 * filing system: users should verify estimates with HMRC or a tax professional.
 */

export type TaxRegion = "ewni" | "scotland";

export interface TaxBand {
  /** Cumulative taxable-income ceiling above Personal Allowance; null for top band. */
  upTo: number | null;
  /** Percentage rate (e.g. 20 represents 20%). */
  rate: number;
}

export interface TaxYearConfig {
  taxYear: string;
  personalAllowance: number;
  personalAllowanceIncomeLimit: number;
  personalAllowanceTaperRate: number;
  /** Upper limit of the EWNI basic-rate band after allowances. */
  basicRateLimit: number;
  /** Upper limit of the higher/advanced band after allowances. */
  higherRateLimit: number;
  basicRate: number;
  higherRate: number;
  additionalRate: number;
  /** Scottish non-savings, non-dividend bands above Personal Allowance. */
  scottishBands: readonly TaxBand[];
  class4LowerLimit: number;
  class4UpperLimit: number;
  class4LowerRate: number;
  class4UpperRate: number;
}

export interface SelfAssessmentTaxInput {
  businessIncome: number;
  businessExpenses: number;
  /** Treated as non-savings, non-dividend income for this estimate. */
  otherIncome?: number;
  taxYear?: string;
  region?: TaxRegion;
}

export interface SelfAssessmentTaxCalculation {
  taxYear: string;
  region: TaxRegion;
  businessIncome: number;
  expenses: number;
  profit: number;
  taxableIncome: number;
  incomeTax: number;
  nationalInsurance: number;
  totalTax: number;
  takeHomeIncome: number;
  monthlyTaxReserve: number;
}

/**
 * Rates are percentages, so 20 represents 20%.
 * EWNI & Scottish 2026/27 bands align with GOV.UK published thresholds assuming
 * the standard £12,570 Personal Allowance.
 */
export const TAX_YEAR_CONFIGS: Readonly<
  Record<string, Readonly<TaxYearConfig>>
> = {
  "2026/27": {
    taxYear: "2026/27",
    personalAllowance: 12_570,
    personalAllowanceIncomeLimit: 100_000,
    personalAllowanceTaperRate: 0.5,
    basicRateLimit: 37_700,
    higherRateLimit: 125_140,
    basicRate: 20,
    higherRate: 40,
    additionalRate: 45,
    scottishBands: [
      { upTo: 3_967, rate: 19 },
      { upTo: 16_956, rate: 20 },
      { upTo: 31_092, rate: 21 },
      { upTo: 62_430, rate: 42 },
      { upTo: 125_140, rate: 45 },
      { upTo: null, rate: 48 },
    ],
    class4LowerLimit: 12_570,
    class4UpperLimit: 50_270,
    class4LowerRate: 6,
    class4UpperRate: 2,
  },
};

export const DEFAULT_TAX_YEAR = "2026/27";

function assertNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite number of zero or more`);
  }
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getTaxYearConfig(taxYear: string): Readonly<TaxYearConfig> {
  const config = TAX_YEAR_CONFIGS[taxYear];

  if (!config) {
    throw new RangeError(`Unsupported tax year: ${taxYear}`);
  }

  return config;
}

function calculatePersonalAllowance(
  incomeBeforeAllowance: number,
  config: Readonly<TaxYearConfig>,
): number {
  const incomeAboveLimit = Math.max(
    0,
    incomeBeforeAllowance - config.personalAllowanceIncomeLimit,
  );

  return Math.max(
    0,
    config.personalAllowance -
      incomeAboveLimit * config.personalAllowanceTaperRate,
  );
}

function calculateTaxFromBands(
  taxableIncome: number,
  bands: readonly TaxBand[],
): number {
  let remaining = taxableIncome;
  let prevLimit = 0;
  let tax = 0;

  for (const band of bands) {
    if (remaining <= 0) break;
    const width = band.upTo === null ? remaining : Math.max(0, band.upTo - prevLimit);
    const slice = Math.min(remaining, width);
    tax += slice * (band.rate / 100);
    remaining -= slice;
    if (band.upTo !== null) prevLimit = band.upTo;
  }

  return roundMoney(tax);
}

/** Calculates trading profit before tax from income less allowable expenses. */
export function calculateTradingProfit(
  businessIncome: number,
  businessExpenses: number,
): number {
  assertNonNegative(businessIncome, "Business income");
  assertNonNegative(businessExpenses, "Business expenses");

  return roundMoney(businessIncome - businessExpenses);
}

/**
 * Estimates Income Tax on income before the Personal Allowance. This simplified
 * calculation treats the input as non-savings, non-dividend income.
 */
export function calculateIncomeTax(
  incomeBeforeAllowance: number,
  config: Readonly<TaxYearConfig> = getTaxYearConfig(DEFAULT_TAX_YEAR),
  region: TaxRegion = "ewni",
): number {
  assertNonNegative(incomeBeforeAllowance, "Income before allowance");

  const personalAllowance = calculatePersonalAllowance(
    incomeBeforeAllowance,
    config,
  );
  const taxableIncome = Math.max(0, incomeBeforeAllowance - personalAllowance);

  if (region === "scotland") {
    return calculateTaxFromBands(taxableIncome, config.scottishBands);
  }

  return calculateTaxFromBands(taxableIncome, [
    { upTo: config.basicRateLimit, rate: config.basicRate },
    { upTo: config.higherRateLimit, rate: config.higherRate },
    { upTo: null, rate: config.additionalRate },
  ]);
}

/** Estimates Class 4 National Insurance from self-employed trading profit. */
export function calculateClass4NationalInsurance(
  profit: number,
  config: Readonly<TaxYearConfig> = getTaxYearConfig(DEFAULT_TAX_YEAR),
): number {
  assertNonNegative(profit, "Profit");

  const lowerBandProfit = Math.min(
    Math.max(0, profit - config.class4LowerLimit),
    config.class4UpperLimit - config.class4LowerLimit,
  );
  const upperBandProfit = Math.max(0, profit - config.class4UpperLimit);

  return roundMoney(
    lowerBandProfit * (config.class4LowerRate / 100) +
      upperBandProfit * (config.class4UpperRate / 100),
  );
}

/**
 * Produces a transparent Self Assessment estimate for the selected tax year and
 * UK tax region. Excludes reliefs and special income rules; verify results with
 * HMRC or a tax professional before making financial or filing decisions.
 */
export function calculateSelfAssessmentTax({
  businessIncome,
  businessExpenses,
  otherIncome = 0,
  taxYear = DEFAULT_TAX_YEAR,
  region = "ewni",
}: SelfAssessmentTaxInput): SelfAssessmentTaxCalculation {
  assertNonNegative(otherIncome, "Other income");

  const config = getTaxYearConfig(taxYear);
  const profit = calculateTradingProfit(businessIncome, businessExpenses);
  const incomeBeforeAllowance = Math.max(0, profit) + otherIncome;
  const personalAllowance = calculatePersonalAllowance(
    incomeBeforeAllowance,
    config,
  );
  const taxableIncome = roundMoney(
    Math.max(0, incomeBeforeAllowance - personalAllowance),
  );
  const incomeTax = calculateIncomeTax(incomeBeforeAllowance, config, region);
  const nationalInsurance = calculateClass4NationalInsurance(
    Math.max(0, profit),
    config,
  );
  const totalTax = roundMoney(incomeTax + nationalInsurance);

  return {
    taxYear: config.taxYear,
    region,
    businessIncome: roundMoney(businessIncome),
    expenses: roundMoney(businessExpenses),
    profit,
    taxableIncome,
    incomeTax,
    nationalInsurance,
    totalTax,
    takeHomeIncome: roundMoney(profit + otherIncome - totalTax),
    monthlyTaxReserve: roundMoney(totalTax / 12),
  };
}
