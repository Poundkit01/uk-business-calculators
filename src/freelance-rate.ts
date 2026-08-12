export interface FreelanceRateCalculation {
  annualBillableHours: number;
  requiredHourlyRate: number;
}

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than zero`);
  }
}

function round(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculates the hourly rate required to reach a desired annual income.
 * Billable utilisation is supplied as a percentage, for example 70 for 70%.
 */
export function calculateFreelanceRate(
  desiredAnnualIncome: number,
  workingWeeks: number,
  workingHoursPerWeek: number,
  billableUtilisationPercentage: number,
): FreelanceRateCalculation {
  assertPositive(desiredAnnualIncome, "Desired annual income");
  assertPositive(workingWeeks, "Working weeks");
  assertPositive(workingHoursPerWeek, "Working hours per week");
  assertPositive(billableUtilisationPercentage, "Billable utilisation");

  if (billableUtilisationPercentage > 100) {
    throw new RangeError("Billable utilisation cannot exceed 100%");
  }

  const annualBillableHours =
    workingWeeks * workingHoursPerWeek * (billableUtilisationPercentage / 100);

  return {
    annualBillableHours: round(annualBillableHours, 2),
    requiredHourlyRate: round(desiredAnnualIncome / annualBillableHours, 2),
  };
}
