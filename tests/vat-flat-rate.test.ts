import { describe, expect, it } from "vitest";
import { calculateVatFlatRate } from "../src/vat-flat-rate.js";

describe("UK VAT Flat Rate Scheme calculations (2026/27)", () => {
  it("applies the 16.5% Limited Cost Business rate when goods spending is below 2% or £1,000", () => {
    const res = calculateVatFlatRate({
      netSales: 85_000,
      sectorRatePct: 14.5,
      relevantGoodsIncVat: 500,
      reclaimableInputVat: 1_200,
    });
    expect(res.valid).toBe(true);
    expect(res.grossSalesIncVat).toBe(102_000);
    expect(res.outputVat).toBe(17_000);
    expect(res.isLimitedCostBusiness).toBe(true);
    expect(res.effectiveFlatRatePct).toBe(16.5);
    expect(res.frsVatDue).toBe(16_830);
    expect(res.standardVatDue).toBe(15_800);
    expect(res.frsSavings).toBe(-1_030);
    expect(res.betterScheme).toBe("standard-vat");
    expect(res.eligibility).toBe("eligible");
  });

  it("uses sector rate and first-year 1% discount when goods threshold is met", () => {
    const res = calculateVatFlatRate({
      netSales: 100_000,
      sectorRatePct: 14.5,
      relevantGoodsIncVat: 3_000,
      reclaimableInputVat: 600,
      firstYearDiscount: true,
    });
    expect(res.valid).toBe(true);
    expect(res.isLimitedCostBusiness).toBe(false);
    expect(res.appliedFlatRateBeforeDiscountPct).toBe(14.5);
    expect(res.effectiveFlatRatePct).toBe(13.5);
    expect(res.frsVatDue).toBe(16_200);
    expect(res.standardVatDue).toBe(19_400);
    expect(res.frsSavings).toBe(3_200);
    expect(res.betterScheme).toBe("flat-rate");
    expect(res.aboveMandatoryVatThreshold).toBe(true);
  });

  it("applies 1% discount to 16.5% Limited Cost rate (15.5%) in year one and checks £150k/£230k limits", () => {
    const lcbFirstYear = calculateVatFlatRate({
      netSales: 160_000,
      sectorRatePct: 12,
      relevantGoodsIncVat: 200,
      firstYearDiscount: true,
    });
    expect(lcbFirstYear.effectiveFlatRatePct).toBe(15.5);
    expect(lcbFirstYear.eligibility).toBe("above-join-limit");

    const mustLeave = calculateVatFlatRate({
      netSales: 200_000,
      sectorRatePct: 12,
      relevantGoodsIncVat: 10_000,
    });
    expect(mustLeave.grossSalesIncVat).toBe(240_000);
    expect(mustLeave.eligibility).toBe("must-leave");
  });

  it("rejects invalid inputs", () => {
    expect(calculateVatFlatRate({ netSales: -100 }).valid).toBe(false);
    expect(calculateVatFlatRate({ netSales: 50_000, periodMonths: 15 }).valid).toBe(false);
  });
});
