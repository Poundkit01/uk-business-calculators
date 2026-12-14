/**
 * PoundKit freelance project pricing engine.
 *
 * Turns an hourly or day rate into a project quote by accounting for
 * delivery time, meetings/admin, revisions, other non-delivery time,
 * direct project expenses and a contingency/risk allowance.
 */

export const DISPLAY_HOURS_PER_DAY = 7.5;

export type ProjectPricingMode = "hourly" | "day";

export type ProjectPriceInput = {
  rate: number;
  delivery: number;
  meetings?: number;
  revisions?: number;
  other?: number;
  expenses?: number;
  contingencyPct?: number;
};

export type ProjectPriceResult = {
  valid: boolean;
  errors: string[];
  mode: ProjectPricingMode;
  rate: number;
  totalTime: number;
  totalHoursDisplay: number;
  labourCost: number;
  expenses: number;
  minimumQuote: number;
  contingencyPct: number;
  contingency: number;
  suggestedProjectPrice: number;
  effectiveHourlyRate: number;
  effectiveDayRate: number;
};

function roundMoney(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function num(v: number | undefined): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Total project time = delivery + meetings + revisions + other. */
export function calculateTotalProjectTime(input: ProjectPriceInput): number {
  return (
    num(input.delivery) + num(input.meetings) + num(input.revisions) + num(input.other)
  );
}

/** Minimum working quote: labour plus direct expenses, before contingency. */
export function calculateProjectSubtotal(labourCost: number, expenses: number): number {
  return roundMoney(num(labourCost) + num(expenses));
}

/** Contingency allowance as a percentage of the subtotal (labour + expenses). */
export function calculateContingency(subtotal: number, contingencyPct: number): number {
  const pct = num(contingencyPct);
  if (pct <= 0) return 0;
  return roundMoney(num(subtotal) * (pct / 100));
}

/** Suggested price ÷ total hours. Returns 0 when there is no time entered. */
export function calculateEffectiveHourlyRate(
  suggestedPrice: number,
  totalHours: number,
): number {
  const hours = num(totalHours);
  if (hours <= 0) return 0;
  return roundMoney(num(suggestedPrice) / hours);
}

/** Suggested price ÷ total days. Returns 0 when there is no time entered. */
export function calculateEffectiveDayRate(
  suggestedPrice: number,
  totalDays: number,
): number {
  const days = num(totalDays);
  if (days <= 0) return 0;
  return roundMoney(num(suggestedPrice) / days);
}

function validate(input: ProjectPriceInput, mode: ProjectPricingMode): string[] {
  const errors: string[] = [];
  const rate = Number(input.rate);
  const fields: [string, number | undefined][] = [
    ["Delivery time", input.delivery],
    ["Meetings and admin time", input.meetings],
    ["Revision allowance", input.revisions],
    ["Other project time", input.other],
    ["Project expenses", input.expenses],
    ["Contingency", input.contingencyPct],
  ];

  if (!Number.isFinite(rate) || rate <= 0) {
    errors.push(
      mode === "hourly"
        ? "Hourly rate must be greater than £0."
        : "Day rate must be greater than £0.",
    );
  }
  for (const [label, value] of fields) {
    if (value === undefined || value === null || value === ("" as unknown)) continue;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) errors.push(`${label} cannot be negative.`);
  }
  if (calculateTotalProjectTime(input) <= 0) {
    errors.push(
      mode === "hourly"
        ? "Enter at least some project hours."
        : "Enter at least some project days.",
    );
  }
  return errors;
}

function build(input: ProjectPriceInput, mode: ProjectPricingMode): ProjectPriceResult {
  const errors = validate(input, mode);
  const ok = errors.length === 0;

  const rate = ok ? Number(input.rate) : 0;
  const totalTime = ok ? calculateTotalProjectTime(input) : 0;
  const expenses = ok ? num(input.expenses) : 0;
  const contingencyPct = ok ? Math.max(0, num(input.contingencyPct)) : 0;

  const labourCost = roundMoney(rate * totalTime);
  const minimumQuote = calculateProjectSubtotal(labourCost, expenses);
  const contingency = calculateContingency(minimumQuote, contingencyPct);
  const suggestedProjectPrice = roundMoney(minimumQuote + contingency);

  const totalHoursDisplay =
    mode === "hourly"
      ? totalTime
      : roundMoney(totalTime * DISPLAY_HOURS_PER_DAY);

  return {
    valid: ok,
    errors,
    mode,
    rate: roundMoney(rate),
    totalTime: Math.round((totalTime + Number.EPSILON) * 100) / 100,
    totalHoursDisplay,
    labourCost,
    expenses: roundMoney(expenses),
    minimumQuote,
    contingencyPct,
    contingency,
    suggestedProjectPrice,
    effectiveHourlyRate: calculateEffectiveHourlyRate(
      suggestedProjectPrice,
      totalHoursDisplay,
    ),
    effectiveDayRate:
      mode === "day" ? calculateEffectiveDayRate(suggestedProjectPrice, totalTime) : 0,
  };
}

/** Price a project from an hourly rate and project hours. */
export function calculateHourlyProjectPrice(
  input: ProjectPriceInput,
): ProjectPriceResult {
  return build(input, "hourly");
}

/** Price a project from a day rate and project days (decimals allowed). */
export function calculateDayRateProjectPrice(
  input: ProjectPriceInput,
): ProjectPriceResult {
  return build(input, "day");
}

/** Optional presentation helper: nearest cleaner commercial figures. */
export function roundCommercialQuote(value: number, step = 50): number {
  const v = num(value);
  const s = num(step);
  if (v <= 0 || s <= 0) return 0;
  return Math.round(v / s) * s;
}

/** A small set of cleaner quote figures around the calculated price. */
export function quoteRoundingOptions(value: number): number[] {
  const v = num(value);
  if (v <= 0) return [];
  const step = v >= 10000 ? 500 : v >= 2000 ? 50 : v >= 500 ? 25 : 10;
  const base = Math.floor(v / step) * step;
  const options = [base, base + step, base + step * 2];
  return Array.from(new Set(options.filter((n) => n > 0)));
}
