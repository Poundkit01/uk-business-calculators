export interface BreakEvenCalculation {
  contributionPerUnit: number;
  contributionMarginPercentage: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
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

/**
 * Calculates the whole units and corresponding revenue required to cover costs.
 * Units are rounded up because a fraction of a unit cannot normally be sold.
 */
export function calculateBreakEven(
  fixedCosts: number,
  salePricePerUnit: number,
  variableCostPerUnit: number,
): BreakEvenCalculation {
  assertFiniteNonNegative(fixedCosts, "Fixed costs");
  assertFiniteNonNegative(salePricePerUnit, "Sale price per unit");
  assertFiniteNonNegative(variableCostPerUnit, "Variable cost per unit");

  if (salePricePerUnit === 0) {
    throw new RangeError("Sale price per unit must be greater than zero");
  }

  const contributionPerUnit = salePricePerUnit - variableCostPerUnit;
  if (contributionPerUnit <= 0) {
    throw new RangeError("Sale price per unit must exceed variable cost per unit");
  }

  const breakEvenUnits = Math.ceil(fixedCosts / contributionPerUnit);

  return {
    contributionPerUnit: round(contributionPerUnit, 2),
    contributionMarginPercentage: round(
      (contributionPerUnit / salePricePerUnit) * 100,
      2,
    ),
    breakEvenUnits,
    breakEvenRevenue: round(breakEvenUnits * salePricePerUnit, 2),
  };
}
