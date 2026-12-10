import { describe, expect, it } from "vitest";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import {
  MIN_LISTINGS, cityFromReportSlug, computePriceReport, editionOf, editionPath, figure, headline, percentile, reportPath, roundPrice,
} from "./price-report";
import type { Listing } from "./types";

const base = SAMPLE_LISTINGS.find((l) => l.city === "abuja" && l.purpose === "buy" && l.type !== "land")!;
const home = (over: Partial<Listing>): Listing => ({ ...base, ...over });

describe("price report maths", () => {
  it("interpolates percentiles", () => {
    expect(percentile([10, 20, 30, 40], 0.5)).toBe(25);
    expect(percentile([10, 20, 30, 40, 50], 0.25)).toBe(20);
    expect(percentile([7], 0.75)).toBe(7);
  });

  it("rounds to three significant figures", () => {
    expect(roundPrice(215_437_000)).toBe(215_000_000);
    expect(roundPrice(4_567_890)).toBe(4_570_000);
    expect(roundPrice(950)).toBe(950);
  });

  it(`publishes nothing from fewer than ${MIN_LISTINGS} listings`, () => {
    expect(figure([100_000_000, 200_000_000])).toEqual({ count: 2 });
    expect(figure([100_000_000, 200_000_000, 300_000_000])).toMatchObject({ count: 3, median: 200_000_000, low: 150_000_000, high: 250_000_000 });
  });
});

describe("city report", () => {
  const listings = [
    home({ id: "a1", area: "gwarinpa", priceNgn: 100_000_000, bedrooms: 3, sizeSqm: 200 }),
    home({ id: "a2", area: "gwarinpa", priceNgn: 120_000_000, bedrooms: 3, sizeSqm: 240 }),
    home({ id: "a3", area: "gwarinpa", priceNgn: 140_000_000, bedrooms: 4, sizeSqm: 280 }),
    home({ id: "b1", area: "maitama", priceNgn: 900_000_000, bedrooms: 5 }),
    home({ id: "r1", area: "gwarinpa", purpose: "rent", pricePeriod: "per-year", priceNgn: 6_000_000 }),
    home({ id: "l1", area: "kubwa", type: "land", priceNgn: 20_000_000, plotSqm: 500 }),
    home({ id: "x1", city: "lagos", area: "ikoyi", priceNgn: 2_000_000_000 }),
  ];
  const r = computePriceReport(listings, "abuja", new Date("2026-12-01T08:00:00Z"));

  it("covers one city only", () => {
    expect(r.listingCount).toBe(6);
    expect(r.cityName).toBe("Abuja");
    expect(r.asOf).toBe("2026-12-01");
  });

  it("separates homes for sale, homes for rent and land", () => {
    expect(r.homesForSale).toMatchObject({ count: 4, median: 130_000_000 });
    expect(r.homesForRent).toEqual({ count: 1 });
    expect(r.land).toEqual({ count: 1 });
  });

  it("shows an area only when it has enough listings, and lists the rest", () => {
    expect(r.areas.map((a) => a.area)).toEqual(["gwarinpa"]);
    expect(r.areas[0]!.homesForSale).toMatchObject({ count: 3, median: 120_000_000, medianPerSqm: 500_000 });
    expect(r.areasWithTooFew).toEqual(["Kubwa", "Maitama"]);
  });

  it("bands by bedrooms", () => {
    expect(r.byBedrooms.find((b) => b.bedrooms === "3")!.homesForSale).toEqual({ count: 2 });
    expect(r.byBedrooms.map((b) => b.bedrooms)).toEqual(["1–2", "3", "4", "5+"]);
  });

  it("answers in one sentence, and says so when there is too little data", () => {
    expect(headline(r, "1 December 2026")).toMatch(/^As of 1 December 2026, the median asking price of a verified home for sale in Abuja was ₦130,000,000 \(4 homes\)/);
    const empty = computePriceReport([], "abuja");
    expect(headline(empty, "today")).toMatch(/not yet enough verified listings/);
  });

  it("builds stable URLs", () => {
    expect(reportPath("abuja")).toBe("/reports/abuja-property-price-report");
    expect(editionPath("abuja", "2026-12-01")).toBe("/reports/abuja-property-price-report/2026-12");
    expect(cityFromReportSlug("port-harcourt-property-price-report")).toBe("port-harcourt");
    expect(cityFromReportSlug("mars-property-price-report")).toBeUndefined();
    expect(editionOf(new Date("2026-12-17T12:00:00Z"))).toBe("2026-12-01");
  });
});
