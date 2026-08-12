import { describe, expect, it } from "vitest";
import { calculateBreakEven } from "../src/break-even.js";

describe("break-even calculations", () => {
  it("calculates units and revenue for a small UK retailer", () => {
    expect(calculateBreakEven(12_000, 50, 30)).toEqual({
      contributionPerUnit: 20,
      contributionMarginPercentage: 40,
      breakEvenUnits: 600,
      breakEvenRevenue: 30_000,
    });
  });

  it("rounds required units up to the next sale", () => {
    expect(calculateBreakEven(5_000, 75, 28)).toEqual({
      contributionPerUnit: 47,
      contributionMarginPercentage: 62.67,
      breakEvenUnits: 107,
      breakEvenRevenue: 8_025,
    });
  });

  it("rejects a product with no positive contribution", () => {
    expect(() => calculateBreakEven(1_000, 20, 20)).toThrow(
      "Sale price per unit must exceed variable cost per unit",
    );
  });
});
