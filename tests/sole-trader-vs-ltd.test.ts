import { describe, expect, it } from "vitest";
import { calculateSoleTraderVsLtd } from "../src/sole-trader-vs-ltd.js";

describe("UK Sole Trader vs Limited Company comparison (2026/27)", () => {
  it("compares £80,000 profit with full payout for a single-director company", () => {
    const res = calculateSoleTraderVsLtd({ annualProfit: 80_000 });
    expect(res.valid).toBe(true);
    expect(res.soleTrader.totalTax).toBe(22_288.6);
    expect(res.soleTrader.takeHomeIncome).toBe(57_711.4);
    expect(res.ltd.effectiveSalary).toBe(12_570);
    expect(res.ltd.employerNi).toBe(1_135.5);
    expect(res.ltd.corporationTax).toBe(13_818.04);
    expect(res.ltd.dividendTax).toBe(9_281.58);
    expect(res.ltd.personalTakeHome).toBe(55_764.88);
    expect(res.takeHomeDifference).toBe(-1_946.52);
    expect(res.betterForTakeHome).toBe("sole-trader");
  });

  it("tracks retained company profits separately when payout is below 100%", () => {
    const res = calculateSoleTraderVsLtd({
      annualProfit: 120_000,
      dividendPayoutPct: 50,
      extraLtdAdminCost: 1_500,
    });
    expect(res.valid).toBe(true);
    expect(res.ltd.retainedInCompany).toBeGreaterThan(35_000);
    expect(res.ltd.totalValueWithRetained).toBeGreaterThan(res.ltd.personalTakeHome);
    expect(res.totalValueDifference).toBeGreaterThan(res.takeHomeDifference);
  });

  it("applies Employment Allowance and Scottish tax bands when requested", () => {
    const withAllowance = calculateSoleTraderVsLtd({
      annualProfit: 80_000,
      employmentAllowanceEligible: true,
    });
    expect(withAllowance.ltd.employerNi).toBe(0);

    const scotland = calculateSoleTraderVsLtd({
      annualProfit: 80_000,
      region: "scotland",
    });
    expect(scotland.region).toBe("scotland");
    expect(scotland.soleTrader.incomeTax).toBeGreaterThan(20_000);
  });

  it("caps director salary at available profit after admin cost and validates inputs", () => {
    const low = calculateSoleTraderVsLtd({
      annualProfit: 8_000,
      directorSalary: 12_570,
      extraLtdAdminCost: 1_000,
    });
    expect(low.valid).toBe(true);
    expect(low.ltd.effectiveSalary).toBe(7_000);
    expect(low.ltd.corporationTax).toBe(0);

    expect(calculateSoleTraderVsLtd({ annualProfit: -1 }).valid).toBe(false);
    expect(
      calculateSoleTraderVsLtd({ annualProfit: 50_000, dividendPayoutPct: 120 }).valid,
    ).toBe(false);
  });
});
