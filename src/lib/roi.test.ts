import { describe, expect, it } from "vitest";
import { ROI_DEFAULTS, calculateRoi } from "./roi";

describe("ROI calculator", () => {
  it("adds purchase costs to the price", () => {
    const r = calculateRoi({ ...ROI_DEFAULTS, price: 100_000_000, legalPct: 5, agencyPct: 5, titlePct: 3, renovation: 7_000_000 });
    expect(r.totalCost).toBeCloseTo(120_000_000, 2);
  });
  it("computes yields, net income and payback", () => {
    const r = calculateRoi({ price: 100_000_000, legalPct: 0, agencyPct: 0, titlePct: 0, renovation: 0, annualRent: 12_000_000, serviceCharge: 1_000_000, maintenancePct: 0, managementPct: 0, voidMonths: 0, insurance: 0 });
    expect(r.grossYield).toBeCloseTo(12);
    expect(r.netIncome).toBe(11_000_000);
    expect(r.netYield).toBeCloseTo(11);
    expect(r.paybackYears).toBeCloseTo(100 / 11);
  });
  it("applies void months and percentage costs to rent", () => {
    const r = calculateRoi({ price: 100_000_000, legalPct: 0, agencyPct: 0, titlePct: 0, renovation: 0, annualRent: 12_000_000, serviceCharge: 0, maintenancePct: 5, managementPct: 10, voidMonths: 1, insurance: 0 });
    expect(r.netIncome).toBe(11_000_000 - 1_800_000);
  });
  it("reports no payback when income is negative", () => {
    expect(calculateRoi({ ...ROI_DEFAULTS, annualRent: 0 }).paybackYears).toBeNull();
  });
});
