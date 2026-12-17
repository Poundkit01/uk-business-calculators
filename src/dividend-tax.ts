/**
 * UK Dividend Tax calculator engine (2026/27 tax year).
 *
 * Implements the 2026/27 HMRC dividend rates (10.75% basic, 35.75% higher,
 * 39.35% additional) and £500 tax-free Dividend Allowance stacked on top of
 * non-dividend taxable income, including Personal Allowance tapering above
 * £100,000. UK dividend bands apply UK-wide (including Scotland).
 */

export const DIVIDEND_TAX_2026_27 = {
  taxYear: "2026/27",
  personalAllowance: 12_570,
  personalAllowanceIncomeLimit: 100_000,
  personalAllowanceTaperRate: 0.5,
  dividendAllowance: 500,
  basicRateLimit: 37_700,
  higherRateLimit: 125_140,
  basicRate: 10.75,
  higherRate: 35.75,
  additionalRate: 39.35,
} as const;

export type DividendTaxInput = {
  /** Non-dividend taxable income before Personal Allowance (£), e.g. salary or trading profit. */
  otherIncome?: number;
  /** Gross UK/overseas dividends received (£). */
  dividends: number;
};

export type DividendTaxResult = {
  valid: boolean;
  errors: string[];
  taxYear: string;
  otherIncome: number;
  dividends: number;
  totalIncome: number;
  personalAllowance: number;
  personalAllowanceReduction: number;
  otherTaxableIncome: number;
  dividendsInPersonalAllowance: number;
  taxableDividends: number;
  dividendAllowanceUsed: number;
  basicBandDividends: number;
  higherBandDividends: number;
  additionalBandDividends: number;
  basicTax: number;
  higherTax: number;
  additionalTax: number;
  totalDividendTax: number;
  effectiveDividendTaxRatePct: number;
  netDividends: number;
  marginalDividendRatePct: number;
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Estimates 2026/27 UK Dividend Tax on dividends stacked on top of other income.
 */
export function calculateDividendTax(
  input: DividendTaxInput,
): DividendTaxResult {
  const otherIncome = input.otherIncome ?? 0;
  const dividends = input.dividends;

  const errors: string[] = [];
  if (!Number.isFinite(otherIncome) || otherIncome < 0) {
    errors.push("Other income cannot be negative.");
  }
  if (!Number.isFinite(dividends) || dividends < 0) {
    errors.push("Dividends cannot be negative.");
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      taxYear: DIVIDEND_TAX_2026_27.taxYear,
      otherIncome: Number.isFinite(otherIncome) ? roundMoney(otherIncome) : 0,
      dividends: Number.isFinite(dividends) ? roundMoney(dividends) : 0,
      totalIncome: 0,
      personalAllowance: DIVIDEND_TAX_2026_27.personalAllowance,
      personalAllowanceReduction: 0,
      otherTaxableIncome: 0,
      dividendsInPersonalAllowance: 0,
      taxableDividends: 0,
      dividendAllowanceUsed: 0,
      basicBandDividends: 0,
      higherBandDividends: 0,
      additionalBandDividends: 0,
      basicTax: 0,
      higherTax: 0,
      additionalTax: 0,
      totalDividendTax: 0,
      effectiveDividendTaxRatePct: 0,
      netDividends: 0,
      marginalDividendRatePct: 0,
    };
  }

  const totalIncomeRaw = otherIncome + dividends;
  const taperReduction = Math.max(
    0,
    totalIncomeRaw - DIVIDEND_TAX_2026_27.personalAllowanceIncomeLimit,
  ) * DIVIDEND_TAX_2026_27.personalAllowanceTaperRate;
  const personalAllowanceRaw = Math.max(
    0,
    DIVIDEND_TAX_2026_27.personalAllowance - taperReduction,
  );
  const personalAllowanceReductionRaw =
    DIVIDEND_TAX_2026_27.personalAllowance - personalAllowanceRaw;

  const otherTaxableRaw = Math.max(0, otherIncome - personalAllowanceRaw);
  const unusedPaForDividends = Math.max(0, personalAllowanceRaw - otherIncome);
  const dividendsInPaRaw = Math.min(dividends, unusedPaForDividends);
  const taxableDividendsRaw = Math.max(0, dividends - dividendsInPaRaw);

  const basicRemaining = Math.max(
    0,
    DIVIDEND_TAX_2026_27.basicRateLimit - otherTaxableRaw,
  );
  const basicSlice = Math.min(taxableDividendsRaw, basicRemaining);

  const afterBasic = Math.max(0, taxableDividendsRaw - basicSlice);
  const higherTopStart = Math.max(
    otherTaxableRaw,
    DIVIDEND_TAX_2026_27.basicRateLimit,
  );
  const higherRemaining = Math.max(
    0,
    DIVIDEND_TAX_2026_27.higherRateLimit - higherTopStart,
  );
  const higherSlice = Math.min(afterBasic, higherRemaining);
  const additionalSlice = Math.max(0, afterBasic - higherSlice);

  // £500 Dividend Allowance absorbs slices from the lowest dividend band upward.
  let remainingAllowance = Math.min(
    taxableDividendsRaw,
    DIVIDEND_TAX_2026_27.dividendAllowance,
  );
  const dividendAllowanceUsed = remainingAllowance;

  const basicAllowance = Math.min(basicSlice, remainingAllowance);
  remainingAllowance -= basicAllowance;
  const basicTaxable = Math.max(0, basicSlice - basicAllowance);

  const higherAllowance = Math.min(higherSlice, remainingAllowance);
  remainingAllowance -= higherAllowance;
  const higherTaxable = Math.max(0, higherSlice - higherAllowance);

  const additionalAllowance = Math.min(additionalSlice, remainingAllowance);
  const additionalTaxable = Math.max(0, additionalSlice - additionalAllowance);

  const basicTax = roundMoney(
    basicTaxable * (DIVIDEND_TAX_2026_27.basicRate / 100),
  );
  const higherTax = roundMoney(
    higherTaxable * (DIVIDEND_TAX_2026_27.higherRate / 100),
  );
  const additionalTax = roundMoney(
    additionalTaxable * (DIVIDEND_TAX_2026_27.additionalRate / 100),
  );
  const totalDividendTax = roundMoney(basicTax + higherTax + additionalTax);

  const effectiveDividendTaxRatePct =
    dividends > 0 ? roundMoney((totalDividendTax / dividends) * 100) : 0;

  let marginalDividendRatePct = 0;
  if (dividends > 0) {
    if (
      taxableDividendsRaw <= DIVIDEND_TAX_2026_27.dividendAllowance ||
      dividendsInPaRaw === dividends
    ) {
      marginalDividendRatePct = 0;
    } else if (additionalSlice > 0) {
      marginalDividendRatePct = DIVIDEND_TAX_2026_27.additionalRate;
    } else if (higherSlice > 0) {
      marginalDividendRatePct = DIVIDEND_TAX_2026_27.higherRate;
    } else if (basicSlice > 0) {
      marginalDividendRatePct = DIVIDEND_TAX_2026_27.basicRate;
    }
  }

  return {
    valid: true,
    errors: [],
    taxYear: DIVIDEND_TAX_2026_27.taxYear,
    otherIncome: roundMoney(otherIncome),
    dividends: roundMoney(dividends),
    totalIncome: roundMoney(totalIncomeRaw),
    personalAllowance: roundMoney(personalAllowanceRaw),
    personalAllowanceReduction: roundMoney(personalAllowanceReductionRaw),
    otherTaxableIncome: roundMoney(otherTaxableRaw),
    dividendsInPersonalAllowance: roundMoney(dividendsInPaRaw),
    taxableDividends: roundMoney(taxableDividendsRaw),
    dividendAllowanceUsed: roundMoney(dividendAllowanceUsed),
    basicBandDividends: roundMoney(basicSlice),
    higherBandDividends: roundMoney(higherSlice),
    additionalBandDividends: roundMoney(additionalSlice),
    basicTax,
    higherTax,
    additionalTax,
    totalDividendTax,
    effectiveDividendTaxRatePct,
    netDividends: roundMoney(dividends - totalDividendTax),
    marginalDividendRatePct,
  };
}
