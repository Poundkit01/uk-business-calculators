/**
 * Making Tax Digital for Income Tax — eligibility threshold engine.
 *
 * Informational only. This module models the published staged thresholds for
 * MTD for Income Tax. It does not produce an official HMRC determination and
 * it does not decide exemptions.
 */

export type MTDTaxYear = "2024/25" | "2025/26" | "2026/27";

export type MTDScheduleEntry = {
  taxYear: MTDTaxYear;
  threshold: number;
  startDate: string;
  startDateLabel: string;
};

export const MTD_SCHEDULE: MTDScheduleEntry[] = [
  {
    taxYear: "2024/25",
    threshold: 50000,
    startDate: "2026-04-06",
    startDateLabel: "6 April 2026",
  },
  {
    taxYear: "2025/26",
    threshold: 30000,
    startDate: "2027-04-06",
    startDateLabel: "6 April 2027",
  },
  {
    taxYear: "2026/27",
    threshold: 20000,
    startDate: "2028-04-06",
    startDateLabel: "6 April 2028",
  },
];

export type MTDStatus =
  | "required"
  | "below-threshold"
  | "at-threshold"
  | "out-of-scope"
  | "unsupported-year"
  | "invalid-input";

export type QualifyingIncomeInput = {
  selfEmployment?: number;
  property?: number;
  other?: number;
};

export type MTDCheckInput = QualifyingIncomeInput & {
  taxYear: string;
  isIndividual?: boolean;
  hasQualifyingSource?: boolean;
};

export type MTDCheckResult = {
  taxYear: string;
  qualifyingIncome: number;
  threshold: number | null;
  exceedsThreshold: boolean;
  startDate: string | null;
  startDateLabel: string | null;
  status: MTDStatus;
  nextThreshold: MTDScheduleEntry | null;
  errors: string[];
};

function roundMoney(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isSupportedTaxYear(taxYear: string): taxYear is MTDTaxYear {
  return MTD_SCHEDULE.some((e) => e.taxYear === taxYear);
}

/**
 * Total gross qualifying income: self-employment + property + other qualifying
 * self-employment/property sources before expenses.
 */
export function calculateQualifyingIncome(input: QualifyingIncomeInput): number {
  const parts = [input.selfEmployment, input.property, input.other];
  let total = 0;
  for (const part of parts) {
    if (part === undefined || part === null) continue;
    if (!Number.isFinite(part) || part < 0) continue;
    total += part;
  }
  return roundMoney(total);
}

/** Validation errors for the supplied income figures. */
export function validateIncomeInput(input: QualifyingIncomeInput): string[] {
  const errors: string[] = [];
  const named: [string, number | undefined][] = [
    ["Self-employment income", input.selfEmployment],
    ["Property income", input.property],
    ["Other qualifying income", input.other],
  ];
  for (const [label, value] of named) {
    if (value === undefined || value === null) continue;
    if (!Number.isFinite(value)) errors.push(`${label} must be a number.`);
    else if (value < 0) errors.push(`${label} cannot be negative.`);
  }
  return errors;
}

export function getMTDScheduleEntry(taxYear: string): MTDScheduleEntry | null {
  return MTD_SCHEDULE.find((e) => e.taxYear === taxYear) ?? null;
}

/** Threshold figure for a tax year, or null if the year is not in the schedule. */
export function getMTDThresholdForTaxYear(taxYear: string): number | null {
  return getMTDScheduleEntry(taxYear)?.threshold ?? null;
}

/** ISO start date for a tax year's cohort, or null if unsupported. */
export function getMTDStartDate(taxYear: string): string | null {
  return getMTDScheduleEntry(taxYear)?.startDate ?? null;
}

/** The next scheduled (lower) threshold after the given tax year, if any. */
export function getNextThreshold(taxYear: string): MTDScheduleEntry | null {
  const index = MTD_SCHEDULE.findIndex((e) => e.taxYear === taxYear);
  if (index === -1) return null;
  return MTD_SCHEDULE[index + 1] ?? null;
}

/**
 * Core check. The rule is "more than" the threshold, so a figure exactly equal
 * to the threshold does NOT bring someone into scope.
 */
export function checkMTDThreshold(input: MTDCheckInput): MTDCheckResult {
  const qualifyingIncome = calculateQualifyingIncome(input);
  const errors = validateIncomeInput(input);
  const entry = getMTDScheduleEntry(input.taxYear);
  const nextThreshold = getNextThreshold(input.taxYear);

  const base: MTDCheckResult = {
    taxYear: input.taxYear,
    qualifyingIncome,
    threshold: entry?.threshold ?? null,
    exceedsThreshold: false,
    startDate: entry?.startDate ?? null,
    startDateLabel: entry?.startDateLabel ?? null,
    status: "below-threshold",
    nextThreshold,
    errors,
  };

  if (errors.length > 0) return { ...base, status: "invalid-input" };
  if (!entry) return { ...base, status: "unsupported-year" };

  if (input.isIndividual === false || input.hasQualifyingSource === false) {
    return { ...base, status: "out-of-scope" };
  }

  if (qualifyingIncome <= 0) return { ...base, status: "out-of-scope" };

  if (qualifyingIncome > entry.threshold) {
    return { ...base, exceedsThreshold: true, status: "required" };
  }

  if (qualifyingIncome === entry.threshold) {
    return { ...base, status: "at-threshold" };
  }

  return base;
}
