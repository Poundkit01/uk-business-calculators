import { describe, expect, it } from "vitest";
import {
  calculateVatAmount,
  calculateVatFromGross,
  calculateVatFromNet,
} from "../src/vat.js";

describe("VAT calculations", () => {
  it("adds the standard UK 20% VAT rate", () => {
    expect(calculateVatFromNet(100, 20)).toEqual({ net: 100, vat: 20, gross: 120 });
  });

  it("calculates VAT for a common invoice value", () => {
    expect(calculateVatFromNet(1_250, 20)).toEqual({
      net: 1_250,
      vat: 250,
      gross: 1_500,
    });
  });

  it("removes 20% VAT from a VAT-inclusive invoice", () => {
    expect(calculateVatFromGross(599.99, 20)).toEqual({
      net: 499.99,
      vat: 100,
      gross: 599.99,
    });
  });

  it("supports configurable VAT rates", () => {
    expect(calculateVatAmount(80, 5)).toBe(4);
  });
});
