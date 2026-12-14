import { describe, expect, it } from "vitest";
import {
  calculateQualifyingIncome,
  checkMTDThreshold,
  getMTDStartDate,
  getMTDThresholdForTaxYear,
  getNextThreshold,
} from "../src/mtd-income-tax.js";

describe("Making Tax Digital for Income Tax threshold checks", () => {
  it("returns staged thresholds and start dates", () => {
    expect(getMTDThresholdForTaxYear("2024/25")).toBe(50_000);
    expect(getMTDThresholdForTaxYear("2025/26")).toBe(30_000);
    expect(getMTDThresholdForTaxYear("2026/27")).toBe(20_000);
    expect(getMTDStartDate("2024/25")).toBe("2026-04-06");
    expect(getMTDStartDate("2025/26")).toBe("2027-04-06");
    expect(getMTDStartDate("2026/27")).toBe("2028-04-06");
  });

  it("applies strict 'more than' threshold semantics", () => {
    const atThreshold = checkMTDThreshold({
      taxYear: "2024/25",
      selfEmployment: 50_000,
    });
    expect(atThreshold.exceedsThreshold).toBe(false);
    expect(atThreshold.status).toBe("at-threshold");

    const aboveThreshold = checkMTDThreshold({
      taxYear: "2024/25",
      selfEmployment: 50_000.01,
    });
    expect(aboveThreshold.exceedsThreshold).toBe(true);
    expect(aboveThreshold.status).toBe("required");
  });

  it("combines gross self-employment, property and other qualifying income", () => {
    expect(calculateQualifyingIncome({ selfEmployment: 40_000, property: 15_000 })).toBe(55_000);

    const below = checkMTDThreshold({
      taxYear: "2024/25",
      selfEmployment: 42_000,
    });
    expect(below.status).toBe("below-threshold");
    expect(below.nextThreshold?.threshold).toBe(30_000);
    expect(getNextThreshold("2026/27")).toBeNull();
  });

  it("handles out-of-scope, unsupported years and invalid input", () => {
    expect(
      checkMTDThreshold({ taxYear: "2024/25", selfEmployment: 90_000, isIndividual: false }).status,
    ).toBe("out-of-scope");
    expect(
      checkMTDThreshold({ taxYear: "2030/31", selfEmployment: 80_000 }).status,
    ).toBe("unsupported-year");
    expect(
      checkMTDThreshold({ taxYear: "2024/25", selfEmployment: -500 }).status,
    ).toBe("invalid-input");
  });
});
