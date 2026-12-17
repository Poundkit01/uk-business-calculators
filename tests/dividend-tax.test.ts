import { describe, expect, it } from "vitest";
import { calculateDividendTax } from "../src/dividend-tax.js";

describe("UK Dividend Tax calculations (2026/27)", () => {
  it("calculates basic-rate dividend tax above a £12,570 salary", () => {
    const res = calculateDividendTax({ otherIncome: 12_570, dividends: 37_700 });
    expect(res.valid).toBe(true);
    expect(res.personalAllowance).toBe(12_570);
    expect(res.dividendAllowanceUsed).toBe(500);
    expect(res.basicBandDividends).toBe(37_700);
    expect(res.higherBandDividends).toBe(0);
    expect(res.basicTax).toBe(3_999);
    expect(res.totalDividendTax).toBe(3_999);
    expect(res.netDividends).toBe(33_701);
    expect(res.marginalDividendRatePct).toBe(10.75);
  });

  it("consumes £500 Dividend Allowance from the lowest occupied band", () => {
    const res = calculateDividendTax({ otherIncome: 40_000, dividends: 20_000 });
    expect(res.valid).toBe(true);
    expect(res.otherTaxableIncome).toBe(27_430);
    expect(res.basicBandDividends).toBe(10_270);
    expect(res.higherBandDividends).toBe(9_730);
    expect(res.basicTax).toBe(1_050.28);
    expect(res.higherTax).toBe(3_478.48);
    expect(res.totalDividendTax).toBe(4_528.76);
    expect(res.marginalDividendRatePct).toBe(35.75);
  });

  it("uses unused Personal Allowance before applying the £500 Dividend Allowance", () => {
    const res = calculateDividendTax({ otherIncome: 0, dividends: 20_000 });
    expect(res.valid).toBe(true);
    expect(res.dividendsInPersonalAllowance).toBe(12_570);
    expect(res.taxableDividends).toBe(7_430);
    expect(res.dividendAllowanceUsed).toBe(500);
    expect(res.totalDividendTax).toBe(744.98);
  });

  it("tapers Personal Allowance above £100,000 total income and applies 39.35% additional rate", () => {
    const res = calculateDividendTax({ otherIncome: 50_000, dividends: 100_000 });
    expect(res.valid).toBe(true);
    expect(res.personalAllowance).toBe(0);
    expect(res.personalAllowanceReduction).toBe(12_570);
    expect(res.additionalBandDividends).toBe(24_860);
    expect(res.marginalDividendRatePct).toBe(39.35);
    expect(res.totalDividendTax).toBeGreaterThan(35_000);
  });

  it("rejects negative income or negative dividends", () => {
    expect(calculateDividendTax({ dividends: -1 }).valid).toBe(false);
    expect(calculateDividendTax({ otherIncome: -10, dividends: 5_000 }).valid).toBe(false);
  });
});
