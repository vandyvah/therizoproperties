import { describe, expect, it } from "vitest";
import { landedCost, propertyDedupeKey, scorePropertyLead, scoreSupplierLead, supplierDedupeKey } from "./sonar-score";

const base = { price_ngn: 91_000_000, est_market_ngn: 130_000_000, city_slug: "abuja", area_slug: "gwarinpa", title_type: "Certificate of Occupancy (C of O)",
  kind: "terrace", bedrooms: 4, purpose: "buy" as const, signals: [] as string[] };

describe("property lead scoring", () => {
  it("gives full marks to a 30%-below-market, titled, target-district home", () => {
    const r = scorePropertyLead(base);
    expect(r.score).toBe(100);
    expect(r.subscores.find((s) => s.key === "discount")!.reason).toMatch(/30% below/);
  });
  it("explains every sub-score and stays within 0–100", () => {
    const r = scorePropertyLead({ ...base, price_ngn: null, est_market_ngn: null, city_slug: null, area_slug: null, title_type: null, kind: null, bedrooms: null, signals: ["court"] });
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThan(40);
    for (const s of r.subscores) { expect(s.reason.length).toBeGreaterThan(5); expect(s.points).toBeLessThanOrEqual(s.max); }
  });
  it("uses the area median when the lead has no estimate, and penalises court disputes", () => {
    const withMedian = scorePropertyLead({ ...base, est_market_ngn: null }, { areaMedianNgn: 100_000_000 });
    expect(withMedian.subscores[0]!.reason).toMatch(/9% below.*area median/);
    const disputed = scorePropertyLead({ ...base, signals: ["dispute"] });
    expect(disputed.subscores.find((s) => s.key === "title")!.points).toBeLessThan(10);
  });
  it("honours weight overrides", () => {
    const r = scorePropertyLead(base, { weights: { discount: 0 } });
    expect(r.subscores[0]!.max).toBe(0);
    expect(r.score).toBe(100);
  });
});

describe("supplier scoring and landed cost", () => {
  const rate = { duty_pct: 10, vat_pct: 7.5, levies_pct: 0, clearing_pct: 3 };
  it("computes CIF, duty, VAT on duty-inclusive value and clearing", () => {
    const c = landedCost(1000, 200, rate);
    expect(c).toMatchObject({ cif: 1200, duty: 120, vat: 99, clearing: 36, total: 1455 });
    expect(c.multiple).toBe(1.46);
  });
  it("ranks a maker with no Nigerian distributor above one that has one", () => {
    const lead = { category: "solar-panels", distributor_status: "NO_DISTRIBUTOR" as const, evidence_urls: ["https://a", "https://b"], certification_note: "SONCAP certified", fob_price_usd: 1000, freight_usd: 100 };
    const none = scoreSupplierLead(lead, rate);
    const has = scoreSupplierLead({ ...lead, distributor_status: "HAS_DISTRIBUTOR" }, rate);
    expect(none.score).toBeGreaterThan(has.score + 30);
    expect(scoreSupplierLead({ ...lead, certification_note: "SONCAP needed" }, rate).subscores.find((s) => s.key === "certification")!.points).toBe(2);
  });
});

describe("dedupe keys", () => {
  it("match the same address however it is written", () => {
    const a = propertyDedupeKey({ ...base, address_text: "12, 3rd Avenue, Gwarinpa" });
    const b = propertyDedupeKey({ ...base, price_ngn: 1, address_text: "12 3rd avenue gwarinpa" });
    expect(a).toBe(b);
  });
  it("otherwise match on the facts, with price to the nearest million", () => {
    expect(propertyDedupeKey({ ...base, price_ngn: 91_200_000 })).toBe(propertyDedupeKey({ ...base, price_ngn: 90_900_000 }));
    expect(propertyDedupeKey({ ...base, bedrooms: 3 })).not.toBe(propertyDedupeKey(base));
  });
  it("use the website's domain for makers", () => {
    expect(supplierDedupeKey("Acme Solar", "https://www.acme.com/where-to-buy")).toBe(supplierDedupeKey("ACME", "https://acme.com"));
  });
});
