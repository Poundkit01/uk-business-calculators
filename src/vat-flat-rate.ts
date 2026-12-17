/**
 * UK VAT Flat Rate Scheme (FRS) & Limited Cost Business calculator (2026/27).
 *
 * Implements HMRC's £90,000 VAT registration threshold, £150,000 FRS joining
 * limit (ex-VAT), £230,000 FRS leaving limit (inc-VAT), the 16.5% Limited Cost
 * Business rule (<2% of VAT-inclusive turnover or <£1,000/year on goods), and
 * the 1% first-year VAT registration discount.
 */

export const VAT_FLAT_RATE_2026_27 = {
  vatRegistrationThreshold: 90_000,
  joiningThresholdExVat: 150_000,
  leavingThresholdIncVat: 230_000,
  limitedCostRatePct: 16.5,
  limitedCostTurnoverPct: 2,
  limitedCostAnnualFloorGbp: 1_000,
  firstYearDiscountPct: 1,
} as const;

export const VAT_FLAT_RATE_SECTORS = [
  { id: "computer-it", label: "Computer and IT consultancy or data processing", ratePct: 14.5 },
  { id: "management-consultancy", label: "Management consultancy", ratePct: 14 },
  { id: "accountancy", label: "Accountancy or book-keeping", ratePct: 14.5 },
  { id: "advertising", label: "Advertising", ratePct: 11 },
  { id: "photography", label: "Photography", ratePct: 11 },
  { id: "business-services", label: "Business services (not listed elsewhere)", ratePct: 12 },
  { id: "custom", label: "Custom sector percentage", ratePct: 12 },
] as const;

export type VatFlatRateInput = {
  /** Net VAT-taxable turnover excluding VAT (£). */
  netSales: number;
  /** Standard VAT rate charged to customers (%). Defaults to 20. */
  standardVatRatePct?: number;
  /** Sector flat rate percentage (%). Defaults to 14.5. */
  sectorRatePct?: number;
  /** VAT-inclusive spending on relevant goods in the period (£). Defaults to 0. */
  relevantGoodsIncVat?: number;
  /** Input VAT reclaimable under standard VAT accounting (£). Defaults to 0. */
  reclaimableInputVat?: number;
  /** True if within the first year of VAT registration (1% FRS reduction). */
  firstYearDiscount?: boolean;
  /** Length of the entered period in months (1–12). Defaults to 12. */
  periodMonths?: number;
};

export type VatFlatRateResult = {
  valid: boolean;
  errors: string[];
  netSales: number;
  grossSalesIncVat: number;
  outputVat: number;
  periodMonths: number;
  relevantGoodsIncVat: number;
  minimumGoodsForSectorRate: number;
  isLimitedCostBusiness: boolean;
  appliedFlatRateBeforeDiscountPct: number;
  effectiveFlatRatePct: number;
  frsVatDue: number;
  standardVatDue: number;
  frsSavings: number;
  betterScheme: "flat-rate" | "standard-vat" | "tie";
  aboveMandatoryVatThreshold: boolean;
  eligibility: "eligible" | "above-join-limit" | "must-leave";
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Compares UK VAT Flat Rate Scheme liability against standard VAT accounting
 * and checks Limited Cost Business & eligibility thresholds.
 */
export function calculateVatFlatRate(
  input: VatFlatRateInput,
): VatFlatRateResult {
  const netSales = input.netSales;
  const standardVatRatePct = input.standardVatRatePct ?? 20;
  const sectorRatePct = input.sectorRatePct ?? 14.5;
  const relevantGoodsIncVat = input.relevantGoodsIncVat ?? 0;
  const reclaimableInputVat = input.reclaimableInputVat ?? 0;
  const firstYearDiscount = input.firstYearDiscount ?? false;
  const periodMonths = input.periodMonths ?? 12;

  const errors: string[] = [];
  if (!Number.isFinite(netSales) || netSales < 0) {
    errors.push("Net sales cannot be negative.");
  }
  if (!Number.isFinite(standardVatRatePct) || standardVatRatePct < 0 || standardVatRatePct > 100) {
    errors.push("Standard VAT rate must be between 0% and 100%.");
  }
  if (!Number.isFinite(sectorRatePct) || sectorRatePct <= 0 || sectorRatePct > 100) {
    errors.push("Sector flat rate must be greater than 0% and up to 100%.");
  }
  if (!Number.isFinite(relevantGoodsIncVat) || relevantGoodsIncVat < 0) {
    errors.push("Relevant goods spending cannot be negative.");
  }
  if (!Number.isFinite(reclaimableInputVat) || reclaimableInputVat < 0) {
    errors.push("Reclaimable input VAT cannot be negative.");
  }
  if (!Number.isInteger(periodMonths) || periodMonths < 1 || periodMonths > 12) {
    errors.push("Period length must be between 1 and 12 months.");
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      netSales: Number.isFinite(netSales) ? roundMoney(netSales) : 0,
      grossSalesIncVat: 0,
      outputVat: 0,
      periodMonths: Number.isInteger(periodMonths) ? periodMonths : 12,
      relevantGoodsIncVat: 0,
      minimumGoodsForSectorRate: 0,
      isLimitedCostBusiness: false,
      appliedFlatRateBeforeDiscountPct: 0,
      effectiveFlatRatePct: 0,
      frsVatDue: 0,
      standardVatDue: 0,
      frsSavings: 0,
      betterScheme: "tie",
      aboveMandatoryVatThreshold: false,
      eligibility: "eligible",
    };
  }

  const grossSalesRaw = netSales * (1 + standardVatRatePct / 100);
  const outputVatRaw = grossSalesRaw - netSales;
  const pctFloor =
    grossSalesRaw * (VAT_FLAT_RATE_2026_27.limitedCostTurnoverPct / 100);
  const gbpFloor =
    VAT_FLAT_RATE_2026_27.limitedCostAnnualFloorGbp * (periodMonths / 12);
  const minimumGoodsForSectorRate = roundMoney(Math.max(pctFloor, gbpFloor));

  const isLimitedCostBusiness =
    netSales > 0 &&
    (relevantGoodsIncVat < pctFloor || relevantGoodsIncVat < gbpFloor);

  const appliedFlatRateBeforeDiscountPct = isLimitedCostBusiness
    ? VAT_FLAT_RATE_2026_27.limitedCostRatePct
    : sectorRatePct;
  const effectiveFlatRatePct = roundMoney(
    Math.max(
      0,
      appliedFlatRateBeforeDiscountPct -
        (firstYearDiscount ? VAT_FLAT_RATE_2026_27.firstYearDiscountPct : 0),
    ),
  );

  const frsVatDue = roundMoney(grossSalesRaw * (effectiveFlatRatePct / 100));
  const standardVatDue = roundMoney(outputVatRaw - reclaimableInputVat);
  const frsSavings = roundMoney(standardVatDue - frsVatDue);
  const betterScheme =
    Math.abs(frsSavings) < 0.01
      ? "tie"
      : frsSavings > 0
        ? "flat-rate"
        : "standard-vat";

  const annualisedNet = netSales * (12 / periodMonths);
  const annualisedGross = grossSalesRaw * (12 / periodMonths);
  const aboveMandatoryVatThreshold =
    annualisedNet > VAT_FLAT_RATE_2026_27.vatRegistrationThreshold;

  let eligibility: VatFlatRateResult["eligibility"] = "eligible";
  if (annualisedGross > VAT_FLAT_RATE_2026_27.leavingThresholdIncVat) {
    eligibility = "must-leave";
  } else if (annualisedNet > VAT_FLAT_RATE_2026_27.joiningThresholdExVat) {
    eligibility = "above-join-limit";
  }

  return {
    valid: true,
    errors: [],
    netSales: roundMoney(netSales),
    grossSalesIncVat: roundMoney(grossSalesRaw),
    outputVat: roundMoney(outputVatRaw),
    periodMonths,
    relevantGoodsIncVat: roundMoney(relevantGoodsIncVat),
    minimumGoodsForSectorRate,
    isLimitedCostBusiness,
    appliedFlatRateBeforeDiscountPct: roundMoney(appliedFlatRateBeforeDiscountPct),
    effectiveFlatRatePct,
    frsVatDue,
    standardVatDue,
    frsSavings,
    betterScheme,
    aboveMandatoryVatThreshold,
    eligibility,
  };
}
