export interface VatCalculation {
  net: number;
  vat: number;
  gross: number;
}

function assertAmount(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

function assertVatRate(rate: number): void {
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError("VAT rate must be a finite, non-negative percentage");
  }
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Adds VAT at the supplied percentage rate to a net amount. */
export function calculateVatFromNet(net: number, vatRate: number): VatCalculation {
  assertAmount(net, "Net amount");
  assertVatRate(vatRate);

  const roundedNet = roundMoney(net);
  const vat = calculateVatAmount(roundedNet, vatRate);

  return {
    net: roundedNet,
    vat,
    gross: roundMoney(roundedNet + vat),
  };
}

/** Removes VAT at the supplied percentage rate from a VAT-inclusive amount. */
export function calculateVatFromGross(gross: number, vatRate: number): VatCalculation {
  assertAmount(gross, "Gross amount");
  assertVatRate(vatRate);

  const roundedGross = roundMoney(gross);
  const net = roundMoney(roundedGross / (1 + vatRate / 100));

  return {
    net,
    vat: roundMoney(roundedGross - net),
    gross: roundedGross,
  };
}

/** Calculates the VAT portion to add to a net amount. */
export function calculateVatAmount(net: number, vatRate: number): number {
  assertAmount(net, "Net amount");
  assertVatRate(vatRate);

  return roundMoney(net * (vatRate / 100));
}
