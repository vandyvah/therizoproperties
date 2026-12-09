/** Rental ROI maths (see /guides/roi-methodology). All figures in naira, annual. */
export interface RoiInput {
  price: number;
  legalPct: number; // % of price
  agencyPct: number; // % of price
  titlePct: number; // consent, stamp duty, registration, % of price
  renovation: number;
  annualRent: number;
  serviceCharge: number;
  maintenancePct: number; // % of rent
  managementPct: number; // % of rent
  voidMonths: number; // expected empty months per year
  insurance: number;
}

export interface RoiResult {
  totalCost: number;
  grossYield: number; // %
  netIncome: number;
  netYield: number; // %
  paybackYears: number | null;
}

export function calculateRoi(i: RoiInput): RoiResult {
  const totalCost = i.price * (1 + (i.legalPct + i.agencyPct + i.titlePct) / 100) + i.renovation;
  const effectiveRent = i.annualRent * (1 - Math.min(Math.max(i.voidMonths, 0), 12) / 12);
  const costs = i.serviceCharge + i.insurance + i.annualRent * ((i.maintenancePct + i.managementPct) / 100);
  const netIncome = effectiveRent - costs;
  const pct = (n: number) => (totalCost > 0 ? (n / totalCost) * 100 : 0);
  return {
    totalCost,
    grossYield: pct(i.annualRent),
    netIncome,
    netYield: pct(netIncome),
    paybackYears: netIncome > 0 ? totalCost / netIncome : null,
  };
}

export const ROI_DEFAULTS: RoiInput = {
  price: 215_000_000,
  legalPct: 5,
  agencyPct: 5,
  titlePct: 3,
  renovation: 0,
  annualRent: 12_000_000,
  serviceCharge: 600_000,
  maintenancePct: 5,
  managementPct: 10,
  voidMonths: 1,
  insurance: 150_000,
};
