/**
 * UK Corporation Tax & Marginal Relief calculator engine (2026/27 financial year).
 *
 * Implements the standard UK Corporation Tax small profits rate (19%), main rate
 * (25%), and Marginal Relief formula, scaled for associated companies and short
 * accounting periods.
 *
 * Estimate only for planning and illustration. Always verify with HMRC guidance
 * or a qualified accountant before filing a Company Tax Return (CT600).
 */

export const CORPORATION_TAX_2026_27 = {
  financialYear: "2026/27",
  smallProfitsRate: 19,
  mainRate: 25,
  lowerLimit: 50_000,
  upperLimit: 250_000,
  marginalReliefFractionNum: 3,
  marginalReliefFractionDen: 200,
} as const;

export type CorporationTaxBand =
  | "nil"
  | "small-profits"
  | "marginal-relief"
  | "main";

export type CorporationTaxInput = {
  /** Taxable profits chargeable to Corporation Tax (£). */
  taxableProfits: number;
  /** Exempt ABGH distributions received (£), added to get augmented profits. */
  exemptDistributions?: number;
  /** Number of associated companies (0 for a standalone company). */
  associatedCompanies?: number;
  /** Length of the accounting period in days (1–366). Defaults to 365. */
  accountingPeriodDays?: number;
};

export type CorporationTaxResult = {
  valid: boolean;
  errors: string[];
  taxableProfits: number;
  exemptDistributions: number;
  augmentedProfits: number;
  associatedCompanies: number;
  accountingPeriodDays: number;
  effectiveLowerLimit: number;
  effectiveUpperLimit: number;
  band: CorporationTaxBand;
  marginalRatePct: number;
  marginalRelief: number;
  corporationTax: number;
  effectiveRatePct: number;
  postTaxProfit: number;
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Estimates UK Corporation Tax and Marginal Relief for a given accounting period.
 */
export function calculateCorporationTax(
  input: CorporationTaxInput,
): CorporationTaxResult {
  const taxableProfits = input.taxableProfits;
  const exemptDistributions = input.exemptDistributions ?? 0;
  const associatedCompanies = input.associatedCompanies ?? 0;
  const accountingPeriodDays = input.accountingPeriodDays ?? 365;

  const errors: string[] = [];
  if (!Number.isFinite(taxableProfits) || taxableProfits < 0) {
    errors.push("Taxable profits cannot be negative.");
  }
  if (!Number.isFinite(exemptDistributions) || exemptDistributions < 0) {
    errors.push("Exempt distributions cannot be negative.");
  }
  if (!Number.isInteger(associatedCompanies) || associatedCompanies < 0) {
    errors.push("Associated companies must be a whole number (0 or more).");
  }
  if (
    !Number.isInteger(accountingPeriodDays) ||
    accountingPeriodDays < 1 ||
    accountingPeriodDays > 366
  ) {
    errors.push("Accounting period length must be between 1 and 366 days.");
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      taxableProfits: Number.isFinite(taxableProfits) ? taxableProfits : 0,
      exemptDistributions: Number.isFinite(exemptDistributions)
        ? exemptDistributions
        : 0,
      augmentedProfits: 0,
      associatedCompanies: Number.isFinite(associatedCompanies)
        ? associatedCompanies
        : 0,
      accountingPeriodDays: Number.isFinite(accountingPeriodDays)
        ? accountingPeriodDays
        : 365,
      effectiveLowerLimit: CORPORATION_TAX_2026_27.lowerLimit,
      effectiveUpperLimit: CORPORATION_TAX_2026_27.upperLimit,
      band: "nil",
      marginalRatePct: 0,
      marginalRelief: 0,
      corporationTax: 0,
      effectiveRatePct: 0,
      postTaxProfit: 0,
    };
  }

  const augmentedProfitsRaw = taxableProfits + exemptDistributions;
  const divisor = 1 + associatedCompanies;
  const dayRatio = accountingPeriodDays / 365;
  const rawLower = (CORPORATION_TAX_2026_27.lowerLimit / divisor) * dayRatio;
  const rawUpper = (CORPORATION_TAX_2026_27.upperLimit / divisor) * dayRatio;

  let band: CorporationTaxBand;
  let marginalRatePct: number;
  let marginalReliefRaw = 0;
  let corporationTaxRaw = 0;

  if (taxableProfits <= 0) {
    band = "nil";
    marginalRatePct = 0;
  } else if (augmentedProfitsRaw <= rawLower) {
    band = "small-profits";
    marginalRatePct = CORPORATION_TAX_2026_27.smallProfitsRate;
    corporationTaxRaw =
      taxableProfits * (CORPORATION_TAX_2026_27.smallProfitsRate / 100);
  } else if (augmentedProfitsRaw >= rawUpper) {
    band = "main";
    marginalRatePct = CORPORATION_TAX_2026_27.mainRate;
    corporationTaxRaw =
      taxableProfits * (CORPORATION_TAX_2026_27.mainRate / 100);
  } else {
    band = "marginal-relief";
    const taxBeforeRelief =
      taxableProfits * (CORPORATION_TAX_2026_27.mainRate / 100);
    const fraction =
      CORPORATION_TAX_2026_27.marginalReliefFractionNum /
      CORPORATION_TAX_2026_27.marginalReliefFractionDen;
    const marginalRateRaw =
      CORPORATION_TAX_2026_27.mainRate +
      fraction * 100 -
      (exemptDistributions > 0
        ? fraction *
          100 *
          ((rawUpper * exemptDistributions) /
            (augmentedProfitsRaw * augmentedProfitsRaw))
        : 0);
    marginalRatePct = roundMoney(marginalRateRaw);
    marginalReliefRaw =
      (rawUpper - augmentedProfitsRaw) *
      (taxableProfits / augmentedProfitsRaw) *
      fraction;
    corporationTaxRaw = taxBeforeRelief - marginalReliefRaw;
  }

  const corporationTax = roundMoney(corporationTaxRaw);
  const marginalRelief = roundMoney(marginalReliefRaw);
  const effectiveRatePct =
    taxableProfits > 0 ? roundMoney((corporationTax / taxableProfits) * 100) : 0;

  return {
    valid: true,
    errors: [],
    taxableProfits: roundMoney(taxableProfits),
    exemptDistributions: roundMoney(exemptDistributions),
    augmentedProfits: roundMoney(augmentedProfitsRaw),
    associatedCompanies,
    accountingPeriodDays,
    effectiveLowerLimit: roundMoney(rawLower),
    effectiveUpperLimit: roundMoney(rawUpper),
    band,
    marginalRatePct,
    marginalRelief,
    corporationTax,
    effectiveRatePct,
    postTaxProfit: roundMoney(taxableProfits - corporationTax),
  };
}
