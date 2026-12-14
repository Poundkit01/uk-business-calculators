import { describe, expect, it } from "vitest";
import {
  calculateAnnualRatePct,
  calculateDailyInterest,
  calculateDaysOverdue,
  calculateLatePaymentInterest,
  calculateLatePaymentTotal,
  calculateRecoveryCost,
} from "../src/late-payment-interest.js";

describe("UK late payment interest calculations", () => {
  it("clamps on-time and early payments to 0 days overdue", () => {
    expect(calculateDaysOverdue("2026-03-01", "2026-03-01")).toBe(0);
    expect(calculateDaysOverdue("2026-03-10", "2026-03-01")).toBe(0);
  });

  it("counts overdue days accurately across leap years", () => {
    expect(calculateDaysOverdue("2026-01-01", "2026-02-15")).toBe(45);
    expect(calculateDaysOverdue("2028-02-01", "2028-03-01")).toBe(29);
    expect(calculateDaysOverdue("2027-06-01", "2028-06-01")).toBe(366);
  });

  it("applies fixed statutory recovery bands", () => {
    expect(calculateRecoveryCost(999.99)).toBe(40);
    expect(calculateRecoveryCost(1_000)).toBe(70);
    expect(calculateRecoveryCost(9_999.99)).toBe(70);
    expect(calculateRecoveryCost(10_000)).toBe(100);
    expect(calculateRecoveryCost(0)).toBe(0);
  });

  it("computes statutory and contractual rates", () => {
    expect(calculateAnnualRatePct("statutory", 4.75)).toBe(12.75);
    expect(calculateAnnualRatePct("contractual", 10)).toBe(10);
    expect(calculateDailyInterest(2_000, 12.75)).toBeCloseTo(0.6986, 3);
    expect(calculateLatePaymentInterest(1_000, 12.75, 50)).toBeCloseTo(17.47, 2);
  });

  it("estimates total balance with interest and recovery cost", () => {
    const result = calculateLatePaymentTotal({
      invoiceAmount: 2_000,
      dueDate: "2026-01-01",
      calculationDate: "2026-02-15",
      basis: "statutory",
      ratePct: 4.75,
    });
    expect(result.valid).toBe(true);
    expect(result.daysOverdue).toBe(45);
    expect(result.annualRatePct).toBe(12.75);
    expect(result.interest).toBeCloseTo(31.44, 2);
    expect(result.recoveryCost).toBe(70);
    expect(result.total).toBeCloseTo(2_101.44, 2);
  });

  it("rejects non-positive invoice amounts", () => {
    const result = calculateLatePaymentTotal({
      invoiceAmount: -500,
      dueDate: "2026-01-01",
      calculationDate: "2026-02-01",
      basis: "statutory",
      ratePct: 4.75,
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
