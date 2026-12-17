/**
 * UK Sole Trader vs Limited Company take-home comparison engine (2026/27).
 *
 * Reuses the Self Assessment, Corporation Tax, and Dividend Tax modules
 * alongside 2026/27 Employer & Employee Class 1 National Insurance thresholds.
 */

import { calculateCorporationTax } from "./corporation-tax.js";
import { calculateDividendTax } from "./dividend-tax.js";
import {
  calculateSelfAssessmentTax,
  TAX_YEAR_CONFIGS,
  type TaxBand,
  type TaxRegion,
} from "./self-assessment-tax.js";

export const EMPLOYER_NI_2026_27 = {
  secondaryThreshold: 5_000,
  rate: 15,
  employmentAllowance: 10_500,
} as const;

export const EMPLOYEE_NI_2026_27 = {
  primaryThreshold: 12_570,
  upperEarningsLimit: 50_270,
  mainRate: 8,
  upperRate: 2,
} as const;

export type SoleTraderVsLtdInput = {
  /** Annual business profit before director salary and taxes (£). */
  annualProfit: number;
  /** Other taxable non-dividend income outside the business (£). */
  otherIncome?: number;
  /** UK tax region for non-dividend Income Tax bands. */
  region?: TaxRegion;
  /** Annual director salary extracted from the limited company (£). */
  directorSalary?: number;
  /** Whether the company qualifies for Employment Allowance (sole-director companies usually do not). */
  employmentAllowanceEligible?: boolean;
  /** Percentage of post-tax company profits extracted as dividends (0–100). */
  dividendPayoutPct?: number;
  /** Additional annual accountancy/admin cost of running a limited company (£). */
  extraLtdAdminCost?: number;
};

export type SoleTraderSummary = {
  profit: number;
  incomeTax: number;
  nationalInsurance: number;
  totalTax: number;
  takeHomeIncome: number;
  effectiveTaxRatePct: number;
};

export type LimitedCompanySummary = {
  extraAdminCost: number;
  effectiveSalary: number;
  employerNi: number;
  companyProfitBeforeTax: number;
  corporationTax: number;
  postTaxProfit: number;
  dividendsPaid: number;
  retainedInCompany: number;
  salaryIncomeTax: number;
  employeeNi: number;
  dividendTax: number;
  totalTax: number;
  personalTakeHome: number;
  totalValueWithRetained: number;
  effectiveTaxRatePct: number;
};

export type SoleTraderVsLtdResult = {
  valid: boolean;
  errors: string[];
  taxYear: string;
  region: TaxRegion;
  annualProfit: number;
  otherIncome: number;
  soleTrader: SoleTraderSummary;
  ltd: LimitedCompanySummary;
  takeHomeDifference: number;
  totalValueDifference: number;
  betterForTakeHome: "sole-trader" | "limited-company" | "tie";
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateNonDividendIncomeTaxWithTotalIncome(
  nonDividendIncome: number,
  totalPersonalIncome: number,
  region: TaxRegion,
): number {
  const cfg = TAX_YEAR_CONFIGS["2026/27"];
  if (!cfg) {
    throw new Error("Missing 2026/27 tax year configuration.");
  }
  const taper = Math.max(
    0,
    totalPersonalIncome - cfg.personalAllowanceIncomeLimit,
  ) * cfg.personalAllowanceTaperRate;
  const effectivePA = Math.max(0, cfg.personalAllowance - taper);
  const taxable = Math.max(0, nonDividendIncome - effectivePA);

  const bands: readonly TaxBand[] =
    region === "scotland"
      ? cfg.scottishBands
      : [
          { upTo: cfg.basicRateLimit, rate: cfg.basicRate },
          { upTo: cfg.higherRateLimit, rate: cfg.higherRate },
          { upTo: null, rate: cfg.additionalRate },
        ];

  let remaining = taxable;
  let prevLimit = 0;
  let tax = 0;
  for (const band of bands) {
    if (remaining <= 0) break;
    const width =
      band.upTo === null ? remaining : Math.max(0, band.upTo - prevLimit);
    const slice = Math.min(remaining, width);
    tax += slice * (band.rate / 100);
    remaining -= slice;
    if (band.upTo !== null) prevLimit = band.upTo;
  }
  return roundMoney(tax);
}

function calculateEmployeeNi(salary: number): number {
  const mainSlice = Math.min(
    Math.max(0, salary - EMPLOYEE_NI_2026_27.primaryThreshold),
    EMPLOYEE_NI_2026_27.upperEarningsLimit -
      EMPLOYEE_NI_2026_27.primaryThreshold,
  );
  const upperSlice = Math.max(
    0,
    salary - EMPLOYEE_NI_2026_27.upperEarningsLimit,
  );
  return roundMoney(
    mainSlice * (EMPLOYEE_NI_2026_27.mainRate / 100) +
      upperSlice * (EMPLOYEE_NI_2026_27.upperRate / 100),
  );
}

/**
 * Compares 2026/27 UK take-home income and tax burden between trading as a
 * Sole Trader vs operating through a Limited Company.
 */
export function calculateSoleTraderVsLtd(
  input: SoleTraderVsLtdInput,
): SoleTraderVsLtdResult {
  const annualProfit = input.annualProfit;
  const otherIncome = input.otherIncome ?? 0;
  const region: TaxRegion = input.region ?? "ewni";
  const directorSalary = input.directorSalary ?? 12_570;
  const employmentAllowanceEligible =
    input.employmentAllowanceEligible ?? false;
  const dividendPayoutPct = input.dividendPayoutPct ?? 100;
  const extraLtdAdminCost = input.extraLtdAdminCost ?? 0;

  const errors: string[] = [];
  if (!Number.isFinite(annualProfit) || annualProfit < 0) {
    errors.push("Annual business profit cannot be negative.");
  }
  if (!Number.isFinite(otherIncome) || otherIncome < 0) {
    errors.push("Other income cannot be negative.");
  }
  if (!Number.isFinite(directorSalary) || directorSalary < 0) {
    errors.push("Director salary cannot be negative.");
  }
  if (
    !Number.isFinite(dividendPayoutPct) ||
    dividendPayoutPct < 0 ||
    dividendPayoutPct > 100
  ) {
    errors.push("Dividend payout percentage must be between 0 and 100.");
  }
  if (!Number.isFinite(extraLtdAdminCost) || extraLtdAdminCost < 0) {
    errors.push("Extra limited company admin cost cannot be negative.");
  }

  if (errors.length > 0) {
    const emptySole: SoleTraderSummary = {
      profit: 0,
      incomeTax: 0,
      nationalInsurance: 0,
      totalTax: 0,
      takeHomeIncome: 0,
      effectiveTaxRatePct: 0,
    };
    const emptyLtd: LimitedCompanySummary = {
      extraAdminCost: 0,
      effectiveSalary: 0,
      employerNi: 0,
      companyProfitBeforeTax: 0,
      corporationTax: 0,
      postTaxProfit: 0,
      dividendsPaid: 0,
      retainedInCompany: 0,
      salaryIncomeTax: 0,
      employeeNi: 0,
      dividendTax: 0,
      totalTax: 0,
      personalTakeHome: 0,
      totalValueWithRetained: 0,
      effectiveTaxRatePct: 0,
    };
    return {
      valid: false,
      errors,
      taxYear: "2026/27",
      region,
      annualProfit: Number.isFinite(annualProfit) ? roundMoney(annualProfit) : 0,
      otherIncome: Number.isFinite(otherIncome) ? roundMoney(otherIncome) : 0,
      soleTrader: emptySole,
      ltd: emptyLtd,
      takeHomeDifference: 0,
      totalValueDifference: 0,
      betterForTakeHome: "tie",
    };
  }

  const soleRes = calculateSelfAssessmentTax({
    businessIncome: annualProfit,
    businessExpenses: 0,
    otherIncome,
    region,
  });
  const soleBaseIncome = annualProfit + otherIncome;
  const soleTrader: SoleTraderSummary = {
    profit: soleRes.profit,
    incomeTax: soleRes.incomeTax,
    nationalInsurance: soleRes.nationalInsurance,
    totalTax: soleRes.totalTax,
    takeHomeIncome: soleRes.takeHomeIncome,
    effectiveTaxRatePct:
      soleBaseIncome > 0
        ? roundMoney((soleRes.totalTax / soleBaseIncome) * 100)
        : 0,
  };

  const availableBeforeSalary = Math.max(0, annualProfit - extraLtdAdminCost);
  const effectiveSalary = roundMoney(
    Math.min(directorSalary, availableBeforeSalary),
  );
  const rawEmployerNi =
    Math.max(0, effectiveSalary - EMPLOYER_NI_2026_27.secondaryThreshold) *
    (EMPLOYER_NI_2026_27.rate / 100);
  const employerNi = roundMoney(
    employmentAllowanceEligible
      ? Math.max(0, rawEmployerNi - EMPLOYER_NI_2026_27.employmentAllowance)
      : rawEmployerNi,
  );
  const companyProfitBeforeTax = roundMoney(
    Math.max(0, availableBeforeSalary - effectiveSalary - employerNi),
  );
  const corpRes = calculateCorporationTax({
    taxableProfits: companyProfitBeforeTax,
  });
  const corporationTax = corpRes.corporationTax;
  const postTaxProfit = corpRes.postTaxProfit;
  const dividendsPaid = roundMoney(postTaxProfit * (dividendPayoutPct / 100));
  const retainedInCompany = roundMoney(postTaxProfit - dividendsPaid);

  const nonDividendIncome = otherIncome + effectiveSalary;
  const totalPersonalIncome = nonDividendIncome + dividendsPaid;
  const salaryIncomeTax = calculateNonDividendIncomeTaxWithTotalIncome(
    nonDividendIncome,
    totalPersonalIncome,
    region,
  );
  const employeeNi = calculateEmployeeNi(effectiveSalary);
  const dividendRes = calculateDividendTax({
    otherIncome: nonDividendIncome,
    dividends: dividendsPaid,
  });
  const dividendTax = dividendRes.totalDividendTax;

  const ltdTotalTax = roundMoney(
    employerNi + corporationTax + salaryIncomeTax + employeeNi + dividendTax,
  );
  const personalTakeHome = roundMoney(
    otherIncome +
      effectiveSalary +
      dividendsPaid -
      salaryIncomeTax -
      employeeNi -
      dividendTax,
  );
  const totalValueWithRetained = roundMoney(
    personalTakeHome + retainedInCompany,
  );
  const ltd: LimitedCompanySummary = {
    extraAdminCost: roundMoney(extraLtdAdminCost),
    effectiveSalary,
    employerNi,
    companyProfitBeforeTax,
    corporationTax,
    postTaxProfit,
    dividendsPaid,
    retainedInCompany,
    salaryIncomeTax,
    employeeNi,
    dividendTax,
    totalTax: ltdTotalTax,
    personalTakeHome,
    totalValueWithRetained,
    effectiveTaxRatePct:
      soleBaseIncome > 0
        ? roundMoney((ltdTotalTax / soleBaseIncome) * 100)
        : 0,
  };

  const takeHomeDifference = roundMoney(
    ltd.personalTakeHome - soleTrader.takeHomeIncome,
  );
  const totalValueDifference = roundMoney(
    ltd.totalValueWithRetained - soleTrader.takeHomeIncome,
  );
  const betterForTakeHome =
    Math.abs(takeHomeDifference) < 0.01
      ? "tie"
      : takeHomeDifference > 0
        ? "limited-company"
        : "sole-trader";

  return {
    valid: true,
    errors: [],
    taxYear: "2026/27",
    region,
    annualProfit: roundMoney(annualProfit),
    otherIncome: roundMoney(otherIncome),
    soleTrader,
    ltd,
    takeHomeDifference,
    totalValueDifference,
    betterForTakeHome,
  };
}
