import { describe, expect, it } from "vitest";
import { calculateFreelanceRate } from "../src/freelance-rate.js";

describe("freelance hourly rate calculations", () => {
  it("prices a full-time freelancer at 70% utilisation", () => {
    expect(calculateFreelanceRate(60_000, 46, 37.5, 70)).toEqual({
      annualBillableHours: 1_207.5,
      requiredHourlyRate: 49.69,
    });
  });

  it("prices a four-day-week consultant", () => {
    expect(calculateFreelanceRate(85_000, 44, 30, 65)).toEqual({
      annualBillableHours: 858,
      requiredHourlyRate: 99.07,
    });
  });

  it("rejects utilisation above 100%", () => {
    expect(() => calculateFreelanceRate(50_000, 48, 35, 101)).toThrow(
      "Billable utilisation cannot exceed 100%",
    );
  });
});
