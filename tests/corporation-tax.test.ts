import { describe, expect, it } from "vitest";
import { calculateCorporationTax } from "../src/corporation-tax.js";

describe("UK Corporation Tax calculations (2026/27)", () => {
  it("returns zero tax for zero taxable profits", () => {
    const result = calculateCorporationTax({ taxableProfits: 0 });
    expect(result.valid).toBe(true);
    expect(result.band).toBe("nil");
    expect(result.corporationTax).toBe(0);
    expect(result.marginalRelief).toBe(0);
    expect(result.effectiveRatePct).toBe(0);
  });

  it("applies the 19% small profits rate up to £50,000", () => {
    const result = calculateCorporationTax({ taxableProfits: 50_000 });
    expect(result.valid).toBe(true);
    expect(result.band).toBe("small-profits");
    expect(result.corporationTax).toBe(9_500);
    expect(result.marginalRelief).toBe(0);
    expect(result.effectiveRatePct).toBe(19);
    expect(result.marginalRatePct).toBe(19);
    expect(result.postTaxProfit).toBe(40_500);
  });

  it("applies Marginal Relief between £50,000 and £250,000", () => {
    const result = calculateCorporationTax({ taxableProfits: 100_000 });
    expect(result.valid).toBe(true);
    expect(result.band).toBe("marginal-relief");
    expect(result.marginalRelief).toBe(2_250);
    expect(result.corporationTax).toBe(22_750);
    expect(result.effectiveRatePct).toBe(22.75);
    expect(result.marginalRatePct).toBe(26.5);
    expect(result.postTaxProfit).toBe(77_250);
  });

  it("applies the 25% main rate at and above £250,000", () => {
    const result = calculateCorporationTax({ taxableProfits: 250_000 });
    expect(result.valid).toBe(true);
    expect(result.band).toBe("main");
    expect(result.marginalRelief).toBe(0);
    expect(result.corporationTax).toBe(62_500);
    expect(result.effectiveRatePct).toBe(25);
  });

  it("divides thresholds by (1 + associated companies)", () => {
    const result = calculateCorporationTax({
      taxableProfits: 75_000,
      associatedCompanies: 1,
    });
    expect(result.valid).toBe(true);
    expect(result.effectiveLowerLimit).toBe(25_000);
    expect(result.effectiveUpperLimit).toBe(125_000);
    expect(result.band).toBe("marginal-relief");
    expect(result.marginalRelief).toBe(750);
    expect(result.corporationTax).toBe(18_000);
  });

  it("scales thresholds proportionally for short accounting periods", () => {
    const result = calculateCorporationTax({
      taxableProfits: 30_000,
      accountingPeriodDays: 73,
    });
    expect(result.valid).toBe(true);
    expect(result.effectiveLowerLimit).toBe(10_000);
    expect(result.effectiveUpperLimit).toBe(50_000);
    expect(result.band).toBe("marginal-relief");
    expect(result.marginalRelief).toBe(300);
    expect(result.corporationTax).toBe(7_200);
  });

  it("accounts for exempt ABGH distributions in augmented profits", () => {
    const result = calculateCorporationTax({
      taxableProfits: 60_000,
      exemptDistributions: 40_000,
    });
    expect(result.valid).toBe(true);
    expect(result.augmentedProfits).toBe(100_000);
    expect(result.band).toBe("marginal-relief");
    expect(result.marginalRelief).toBe(1_350);
    expect(result.corporationTax).toBe(13_650);
    expect(result.marginalRatePct).toBe(25);

    const nextPound = calculateCorporationTax({
      taxableProfits: 60_001,
      exemptDistributions: 40_000,
    });
    expect(nextPound.corporationTax - result.corporationTax).toBeCloseTo(
      0.25,
      2,
    );
  });

  it("calculates lower marginal rates for higher exempt dividend shares and associated companies", () => {
    const highExempt = calculateCorporationTax({
      taxableProfits: 20_000,
      exemptDistributions: 80_000,
    });
    expect(highExempt.valid).toBe(true);
    expect(highExempt.band).toBe("marginal-relief");
    expect(highExempt.marginalRatePct).toBe(23.5);

    const withAssociated = calculateCorporationTax({
      taxableProfits: 30_000,
      exemptDistributions: 20_000,
      associatedCompanies: 1,
    });
    expect(withAssociated.valid).toBe(true);
    expect(withAssociated.band).toBe("marginal-relief");
    expect(withAssociated.marginalRatePct).toBe(25);
  });

  it("rejects negative profits and invalid accounting period days", () => {
    const neg = calculateCorporationTax({ taxableProfits: -1_000 });
    expect(neg.valid).toBe(false);
    expect(neg.errors.length).toBeGreaterThan(0);

    const badDays = calculateCorporationTax({
      taxableProfits: 50_000,
      accountingPeriodDays: 400,
    });
    expect(badDays.valid).toBe(false);
    expect(badDays.errors.length).toBeGreaterThan(0);
  });
});
