/**
 * A simplified Self Assessment estimate for sole traders and freelancers.
 *
 * Tax rules vary by tax year and personal circumstances. This module is not a
 * filing system: users should verify estimates with HMRC or a tax professional.
 */

export interface TaxYearConfig {
  taxYear: string;
  personalAllowance: number;
  personalAllowanceIncomeLimit: number;
  personalAllowanceTaperRate: number;
  /** Upper limit of the basic-rate band after allowances. */
  basicRateLimit: number;
  /** Upper limit of the higher-rate band after allowances. */
  higherRateLimit: number;
  basicRate: number;
  higherRate: number;
  additionalRate: number;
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
}

export interface SelfAssessmentTaxCalculation {
  taxYear: string;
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
 * Income Tax bands are for England, Wales and Northern Ireland. Scottish
 * non-savings, non-dividend Income Tax uses different bands and rates.
 * Rates are percentages, so 20 represents 20%.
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
): number {
  assertNonNegative(incomeBeforeAllowance, "Income before allowance");

  const personalAllowance = calculatePersonalAllowance(
    incomeBeforeAllowance,
    config,
  );
  const taxableIncome = Math.max(0, incomeBeforeAllowance - personalAllowance);
  const basicRateIncome = Math.min(taxableIncome, config.basicRateLimit);
  const higherRateIncome = Math.min(
    Math.max(0, taxableIncome - config.basicRateLimit),
    config.higherRateLimit - config.basicRateLimit,
  );
  const additionalRateIncome = Math.max(
    0,
    taxableIncome - config.higherRateLimit,
  );

  return roundMoney(
    basicRateIncome * (config.basicRate / 100) +
      higherRateIncome * (config.higherRate / 100) +
      additionalRateIncome * (config.additionalRate / 100),
  );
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
 * Produces a transparent Self Assessment estimate for the selected tax year.
 * It excludes reliefs and special income rules; verify results with HMRC or a
 * tax professional before making financial or filing decisions.
 */
export function calculateSelfAssessmentTax({
  businessIncome,
  businessExpenses,
  otherIncome = 0,
  taxYear = DEFAULT_TAX_YEAR,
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
  const incomeTax = calculateIncomeTax(incomeBeforeAllowance, config);
  const nationalInsurance = calculateClass4NationalInsurance(
    Math.max(0, profit),
    config,
  );
  const totalTax = roundMoney(incomeTax + nationalInsurance);

  return {
    taxYear: config.taxYear,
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
