/**
 * UK late commercial payment interest engine.
 *
 * Estimates simple statutory or contractual interest on overdue commercial
 * invoices, plus the fixed statutory recovery amount.
 *
 * This is an estimate for planning only. It does not determine entitlement,
 * enforceability, or whether a debt qualifies.
 */

export const STATUTORY_MARGIN_POINTS = 8;
export const DAYS_IN_YEAR = 365;

export type InterestBasis = "statutory" | "contractual";

function roundMoney(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function toUtcMidnight(value: string | Date): number {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return NaN;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Whole days between the due date and the calculation date.
 * Never negative: a payment made on or before the due date is not overdue.
 */
export function calculateDaysOverdue(
  dueDate: string | Date,
  calculationDate: string | Date,
): number {
  const due = toUtcMidnight(dueDate);
  const calc = toUtcMidnight(calculationDate);
  if (Number.isNaN(due) || Number.isNaN(calc)) return 0;
  const diff = Math.round((calc - due) / 86_400_000);
  return Math.max(0, diff);
}

/**
 * Applicable annual rate as a percentage.
 * Statutory = reference (Bank of England) rate + 8 percentage points.
 */
export function calculateAnnualRatePct(
  basis: InterestBasis,
  ratePct: number,
): number {
  if (!Number.isFinite(ratePct) || ratePct < 0) return 0;
  return basis === "statutory" ? ratePct + STATUTORY_MARGIN_POINTS : ratePct;
}

/** Interest for a full year on the debt at the given annual rate (%). */
export function calculateAnnualInterest(debt: number, annualRatePct: number): number {
  if (!Number.isFinite(debt) || debt <= 0) return 0;
  if (!Number.isFinite(annualRatePct) || annualRatePct <= 0) return 0;
  return debt * (annualRatePct / 100);
}

/** Simple daily interest = annual interest ÷ 365. Not compounded. */
export function calculateDailyInterest(debt: number, annualRatePct: number): number {
  return calculateAnnualInterest(debt, annualRatePct) / DAYS_IN_YEAR;
}

/** Simple interest accrued over the overdue days. */
export function calculateLatePaymentInterest(
  debt: number,
  annualRatePct: number,
  daysOverdue: number,
): number {
  if (!Number.isFinite(daysOverdue) || daysOverdue <= 0) return 0;
  return roundMoney(calculateDailyInterest(debt, annualRatePct) * daysOverdue);
}

/**
 * Fixed statutory recovery amount for a commercial debt.
 * Up to £999.99 → £40 · £1,000–£9,999.99 → £70 · £10,000+ → £100.
 */
export function calculateRecoveryCost(debt: number): number {
  if (!Number.isFinite(debt) || debt <= 0) return 0;
  if (debt < 1000) return 40;
  if (debt < 10000) return 70;
  return 100;
}

export type LatePaymentInput = {
  invoiceAmount: number;
  dueDate: string | Date;
  calculationDate: string | Date;
  basis: InterestBasis;
  /** Reference rate for statutory basis, or the contractual annual rate. */
  ratePct: number;
  includeRecoveryCost?: boolean;
};

export type LatePaymentResult = {
  valid: boolean;
  errors: string[];
  invoiceAmount: number;
  daysOverdue: number;
  annualRatePct: number;
  annualInterest: number;
  dailyInterest: number;
  interest: number;
  recoveryCost: number;
  total: number;
};

/** Estimates total overdue invoice balance including simple interest and recovery cost. */
export function calculateLatePaymentTotal(input: LatePaymentInput): LatePaymentResult {
  const errors: string[] = [];
  const amount = Number(input.invoiceAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    errors.push("Invoice amount must be greater than £0.");
  }
  if (!Number.isFinite(Number(input.ratePct)) || Number(input.ratePct) < 0) {
    errors.push("Interest rate cannot be negative.");
  }
  if (Number.isNaN(toUtcMidnight(input.dueDate))) {
    errors.push("Enter a valid due date.");
  }
  if (Number.isNaN(toUtcMidnight(input.calculationDate))) {
    errors.push("Enter a valid payment or calculation date.");
  }

  const safeAmount = errors.length === 0 ? amount : 0;
  const daysOverdue =
    errors.length === 0
      ? calculateDaysOverdue(input.dueDate, input.calculationDate)
      : 0;
  const annualRatePct = calculateAnnualRatePct(input.basis, Number(input.ratePct) || 0);
  const annualInterest = roundMoney(calculateAnnualInterest(safeAmount, annualRatePct));
  const dailyInterest = calculateDailyInterest(safeAmount, annualRatePct);
  const interest = calculateLatePaymentInterest(safeAmount, annualRatePct, daysOverdue);
  const recoveryCost =
    input.includeRecoveryCost === false || daysOverdue <= 0
      ? 0
      : calculateRecoveryCost(safeAmount);

  return {
    valid: errors.length === 0,
    errors,
    invoiceAmount: roundMoney(safeAmount),
    daysOverdue,
    annualRatePct: Math.round((annualRatePct + Number.EPSILON) * 1000) / 1000,
    annualInterest,
    dailyInterest: roundMoney(dailyInterest),
    interest,
    recoveryCost,
    total: roundMoney(safeAmount + interest + recoveryCost),
  };
}
