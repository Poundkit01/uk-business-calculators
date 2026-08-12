import { describe, expect, it } from "vitest";
import { calculateProfitMargin } from "../src/profit-margin.js";

describe("profit margin calculations", () => {
  it("calculates gross profit and margin", () => {
    expect(calculateProfitMargin(10_000, 6_000)).toEqual({
      revenue: 10_000,
      cost: 6_000,
      grossProfit: 4_000,
      profitMarginPercentage: 40,
    });
  });

  it("handles a typical product sale", () => {
    expect(calculateProfitMargin(79.99, 48)).toEqual({
      revenue: 79.99,
      cost: 48,
      grossProfit: 31.99,
      profitMarginPercentage: 39.99,
    });
  });

  it("rejects zero revenue because the margin is undefined", () => {
    expect(() => calculateProfitMargin(0, 0)).toThrow("Revenue must be greater than zero");
  });
});
