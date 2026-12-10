import { describe, expect, it } from "vitest";
import { BOARD_STAGES, STAGES, dealValue, realisedProfit } from "./deals";

describe("acquisition pipeline helpers", () => {
  it("has the ten board stages in the brief's order, plus dropped", () => {
    expect(BOARD_STAGES.map((s) => s.label)).toEqual([
      "New", "Reviewing", "Title check", "Inspection booked", "Offer made", "Under contract", "Acquired", "Renovating", "Listed", "Sold",
    ]);
    expect(STAGES.at(-1)?.key).toBe("dropped");
  });

  it("values a deal by the best figure known, like the database view", () => {
    expect(dealValue({ asking_price_ngn: 100 })).toBe(100);
    expect(dealValue({ asking_price_ngn: 100, offer_ngn: "90" })).toBe(90);
    expect(dealValue({ asking_price_ngn: 100, est_resale_ngn: 200, list_price_ngn: 190 })).toBe(190);
    expect(dealValue({ sale_price_ngn: 180, list_price_ngn: 190 })).toBe(180);
    expect(dealValue({})).toBe(0);
  });

  it("works out realised profit only once bought and sold", () => {
    expect(realisedProfit({ purchase_price_ngn: 80, repair_budget_ngn: 20 })).toBeNull();
    expect(realisedProfit({ sale_price_ngn: 150, purchase_price_ngn: 80, repair_budget_ngn: 20 })).toBe(50);
  });
});
