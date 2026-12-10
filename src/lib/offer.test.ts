import { describe, expect, it } from "vitest";
import { DEFAULT_ASSUMPTIONS, calculateOffer, costsAt, offerInputSchema, readAssumptions } from "./offer";

const base = { ...DEFAULT_ASSUMPTIONS, resaleNgn: 150_000_000, repairNgn: 20_000_000 };

describe("offer calculator", () => {
  it("works the worked example by hand", () => {
    // top = 150m × (1 − 5% − 20%) − 20m × 1.15 − 0.5m − 6 × 0.25m = 87.5m; bottom = 1 + 5% + 3% = 1.08
    // 87.5m / 1.08 = 81,018,518 → rounded down to 81,000,000
    const r = calculateOffer(base);
    expect(r.maxOfferNgn).toBe(81_000_000);
    expect(r.works).toBe(true);
    expect(r.repairsNgn).toBe(23_000_000);
    expect(r.buyingFeesNgn).toBe(6_980_000);
    expect(r.holdingNgn).toBe(1_500_000);
    expect(r.sellingFeesNgn).toBe(7_500_000);
    expect(r.targetProfitNgn).toBe(30_000_000);
    expect(r.totalCostNgn).toBe(119_980_000);
  });

  it("at the max offer the profit meets the target, and ₦100,000 more would miss it", () => {
    const x = offerInputSchema.parse(base);
    const r = calculateOffer(base);
    expect(costsAt(r.maxOfferNgn, x).profit).toBeGreaterThanOrEqual(r.targetProfitNgn);
    expect(costsAt(r.maxOfferNgn + 1_100_000, x).profit).toBeLessThan(r.targetProfitNgn);
  });

  it("finance cost scales with the price and the months held", () => {
    const cash = calculateOffer(base).maxOfferNgn;
    const financed = calculateOffer({ ...base, financeRatePct: 24 });
    expect(financed.maxOfferNgn).toBeLessThan(cash);
    expect(financed.financeNgn).toBe(Math.round(financed.maxOfferNgn * 0.24 * 0.5));
  });

  it("compares the seller's asking price with the max offer", () => {
    const r = calculateOffer({ ...base, askingNgn: 95_000_000 });
    expect(r.atAsking?.overMaxNgn).toBe(14_000_000);
    // At ₦95m: cost 95 + 23 + 8.1 (fees 7.6 + DD 0.5) + 1.5 + 7.5 = 135.1m → profit 14.9m → 9.9% of resale
    expect(r.atAsking?.profitNgn).toBe(14_900_000);
    expect(r.atAsking?.marginPct).toBe(9.9);
  });

  it("says when the numbers don't work instead of returning a negative offer", () => {
    const r = calculateOffer({ ...base, resaleNgn: 30_000_000, repairNgn: 40_000_000 });
    expect(r.works).toBe(false);
    expect(r.maxOfferNgn).toBe(0);
  });

  it("rejects impossible inputs", () => {
    expect(() => calculateOffer({ ...base, resaleNgn: 0 })).toThrow();
    expect(() => calculateOffer({ ...base, targetMarginPct: 95 })).toThrow();
  });

  it("reads stored assumptions field by field and keeps the sample flag", () => {
    expect(readAssumptions(null)).toEqual({ ...DEFAULT_ASSUMPTIONS, isSample: true });
    expect(readAssumptions({ agentFeePct: 10, isSample: false })).toEqual({ ...DEFAULT_ASSUMPTIONS, agentFeePct: 10, isSample: false });
    expect(readAssumptions({ agentFeePct: "nonsense" }).agentFeePct).toBe(DEFAULT_ASSUMPTIONS.agentFeePct);
  });
});
