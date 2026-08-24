import { describe, expect, it } from "vitest";
import {
  TAX_YEAR_CONFIGS,
  calculateClass4NationalInsurance,
  calculateIncomeTax,
  calculateSelfAssessmentTax,
  calculateTradingProfit,
} from "../src/self-assessment-tax.js";

const config = TAX_YEAR_CONFIGS["2026/27"];

if (!config) {
  throw new Error("Missing 2026/27 tax configuration");
}

describe("UK Self Assessment tax estimates", () => {
  it("calculates trading profit from income and allowable expenses", () => {
    expect(calculateTradingProfit(60_000, 5_000)).toBe(55_000);
  });

  it("applies the Personal Allowance before basic-rate Income Tax", () => {
    expect(calculateIncomeTax(10_000, config)).toBe(0);
    expect(calculateIncomeTax(20_000, config)).toBe(1_486);
  });

  it("applies higher-rate Income Tax above the basic-rate band", () => {
    expect(calculateIncomeTax(55_000, config)).toBe(9_432);
  });

  it("calculates Class 4 National Insurance across both bands", () => {
    expect(calculateClass4NationalInsurance(12_570, config)).toBe(0);
    expect(calculateClass4NationalInsurance(55_000, config)).toBe(2_356.6);
  });

  it("estimates tax, take-home income and the monthly reserve", () => {
    expect(
      calculateSelfAssessmentTax({
        businessIncome: 60_000,
        businessExpenses: 5_000,
      }),
    ).toEqual({
      taxYear: "2026/27",
      businessIncome: 60_000,
      expenses: 5_000,
      profit: 55_000,
      taxableIncome: 42_430,
      incomeTax: 9_432,
      nationalInsurance: 2_356.6,
      totalTax: 11_788.6,
      takeHomeIncome: 43_211.4,
      monthlyTaxReserve: 982.38,
    });
  });

  it("returns no tax for zero profit", () => {
    const result = calculateSelfAssessmentTax({
      businessIncome: 0,
      businessExpenses: 0,
    });

    expect(result.totalTax).toBe(0);
    expect(result.monthlyTaxReserve).toBe(0);
  });

  it("returns no Income Tax below the Personal Allowance", () => {
    const result = calculateSelfAssessmentTax({
      businessIncome: 10_000,
      businessExpenses: 0,
    });

    expect(result.incomeTax).toBe(0);
    expect(result.nationalInsurance).toBe(0);
  });

  it("applies higher-rate tax to a £100,000 profit", () => {
    const result = calculateSelfAssessmentTax({
      businessIncome: 100_000,
      businessExpenses: 0,
    });

    expect(result.taxableIncome).toBe(87_430);
    expect(result.incomeTax).toBe(27_432);
    expect(result.nationalInsurance).toBe(3_256.6);
    expect(result.totalTax).toBe(30_688.6);
    expect(result.monthlyTaxReserve).toBe(2_557.38);
  });

  it("reduces the Personal Allowance when income exceeds £100,000", () => {
    const result = calculateSelfAssessmentTax({
      businessIncome: 110_000,
      businessExpenses: 0,
    });

    expect(result.taxableIncome).toBe(102_430);
    expect(result.incomeTax).toBe(33_432);
  });

  it("rejects unsupported tax years", () => {
    expect(() =>
      calculateSelfAssessmentTax({
        businessIncome: 50_000,
        businessExpenses: 5_000,
        taxYear: "2025/26",
      }),
    ).toThrow("Unsupported tax year: 2025/26");
  });
});
