import { describe, expect, it } from "vitest";
import {
  calculateContingency,
  calculateDayRateProjectPrice,
  calculateEffectiveDayRate,
  calculateEffectiveHourlyRate,
  calculateHourlyProjectPrice,
  calculateProjectSubtotal,
  quoteRoundingOptions,
  roundCommercialQuote,
} from "../src/freelance-project-price.js";

describe("freelance project pricing calculations", () => {
  it("prices an hourly project with meetings, revisions, expenses and contingency", () => {
    const result = calculateHourlyProjectPrice({
      rate: 55,
      delivery: 30,
      meetings: 5,
      revisions: 5,
      expenses: 100,
      contingencyPct: 10,
    });

    expect(result.valid).toBe(true);
    expect(result.totalTime).toBe(40);
    expect(result.labourCost).toBe(2_200);
    expect(result.minimumQuote).toBe(2_300);
    expect(result.contingency).toBe(230);
    expect(result.suggestedProjectPrice).toBe(2_530);
    expect(result.effectiveHourlyRate).toBe(63.25);
  });

  it("prices a day-rate project with decimal days", () => {
    const result = calculateDayRateProjectPrice({
      rate: 450,
      delivery: 10,
    });

    expect(result.valid).toBe(true);
    expect(result.totalHoursDisplay).toBe(75);
    expect(result.effectiveHourlyRate).toBe(60);
    expect(result.effectiveDayRate).toBe(450);
  });

  it("applies contingency to labour plus expenses without double counting", () => {
    const subtotal = calculateProjectSubtotal(1_000, 250);
    expect(subtotal).toBe(1_250);
    expect(calculateContingency(subtotal, 10)).toBe(125);
    expect(calculateEffectiveHourlyRate(2_530, 40)).toBe(63.25);
    expect(calculateEffectiveDayRate(4_400, 10)).toBe(440);
  });

  it("rejects negative inputs or zero rate/time", () => {
    expect(calculateHourlyProjectPrice({ rate: 0, delivery: 10 }).valid).toBe(false);
    expect(calculateHourlyProjectPrice({ rate: 50, delivery: 0 }).valid).toBe(false);
    expect(
      calculateHourlyProjectPrice({ rate: 50, delivery: 5, expenses: -20 }).valid,
    ).toBe(false);
  });

  it("provides clean rounding helper options", () => {
    expect(roundCommercialQuote(2_530, 50)).toBe(2_550);
    expect(quoteRoundingOptions(2_530)).toEqual([2_500, 2_550, 2_600]);
  });
});
