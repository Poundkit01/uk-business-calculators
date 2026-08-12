export interface ProfitMarginCalculation {
  revenue: number;
  cost: number;
  grossProfit: number;
  profitMarginPercentage: number;
}

function assertFiniteNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

function round(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** Calculates gross profit and gross profit margin from revenue and direct cost. */
export function calculateProfitMargin(
  revenue: number,
  cost: number,
): ProfitMarginCalculation {
  assertFiniteNonNegative(revenue, "Revenue");
  assertFiniteNonNegative(cost, "Cost");

  if (revenue === 0) {
    throw new RangeError("Revenue must be greater than zero");
  }

  const grossProfit = round(revenue - cost, 2);

  return {
    revenue: round(revenue, 2),
    cost: round(cost, 2),
    grossProfit,
    profitMarginPercentage: round((grossProfit / revenue) * 100, 2),
  };
}
