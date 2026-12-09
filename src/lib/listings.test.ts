import { describe, expect, it } from "vitest";
import { AREA_INDEX_MIN_LISTINGS, computeAreaStats, filtersToQuery, getListingById, hasActiveFilters, parseFilters, searchListings } from "./listings";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import { AREAS } from "@/data/places";

const NOW = new Date("2026-12-09T12:00:00Z");

describe("filter parsing", () => {
  it("defaults safely and ignores junk", () => {
    const f = parseFilters({ city: "atlantis", page: "-3", sort: "cheapest", beds: "abc", type: "castle" });
    expect(f.city).toBeUndefined();
    expect(f.page).toBe(1);
    expect(f.sort).toBe("newest");
    expect(f.beds).toBeUndefined();
    expect(f.type).toBeUndefined();
    expect(hasActiveFilters(f)).toBe(false);
  });
  it("reads numbers with separators", () => {
    expect(parseFilters({ maxPrice: "₦300,000,000" }).maxPrice).toBe(300_000_000);
  });
  it("round-trips to a minimal query string", () => {
    const f = parseFilters({ city: "abuja", beds: "3", sort: "newest", page: "1" });
    expect(filtersToQuery(f)).toBe("?city=abuja&beds=3");
    expect(filtersToQuery(f, { page: 2 })).toBe("?city=abuja&beds=3&page=2");
  });
});

describe("search", () => {
  it("filters by city, purpose and beds", async () => {
    const r = await searchListings(parseFilters({ city: "abuja", purpose: "buy", beds: "4" }), NOW);
    expect(r.total).toBeGreaterThan(0);
    for (const l of r.items) {
      expect(l.city).toBe("abuja");
      expect(l.purpose).toBe("buy");
      expect(l.bedrooms ?? 0).toBeGreaterThanOrEqual(4);
    }
  });
  it("'land' returns only land", async () => {
    const r = await searchListings(parseFilters({ purpose: "land" }), NOW);
    expect(r.items.every((l) => l.type === "land")).toBe(true);
  });
  it("sorts by price", async () => {
    const r = await searchListings(parseFilters({ sort: "price-asc", city: "abuja" }), NOW);
    const prices = r.items.map((l) => l.priceNgn);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
  it("clamps the page to the last page", async () => {
    const r = await searchListings(parseFilters({ page: "99" }), NOW);
    expect(r.page).toBe(r.pages);
  });
  it("hides expired listings and listings past re-verification (go-live rule)", async () => {
    const later = new Date("2030-01-01T00:00:00Z");
    const r = await searchListings(parseFilters({}), later);
    expect(r.total).toBe(0);
  });
});

describe("area stats", () => {
  it("computes sale range and median from live listings", () => {
    const s = computeAreaStats(SAMPLE_LISTINGS.filter((l) => l.area === "gwarinpa"));
    expect(s.saleCount).toBe(2);
    expect(s.saleMin).toBe(215_000_000);
    expect(s.saleMax).toBe(310_000_000);
    expect(s.saleMedian).toBe(262_500_000);
    expect(s.rentCount).toBe(1);
  });
  it("has at least one indexable area and at least one noindexed area", () => {
    const counts = AREAS.map((a) => SAMPLE_LISTINGS.filter((l) => l.city === a.city && l.area === a.slug).length);
    expect(counts.some((c) => c >= AREA_INDEX_MIN_LISTINGS)).toBe(true);
    expect(counts.some((c) => c < AREA_INDEX_MIN_LISTINGS)).toBe(true);
  });
});

describe("sample data integrity", () => {
  it("every listing is marked sample, has a unique id, valid area and photos", async () => {
    const ids = new Set<string>();
    for (const l of SAMPLE_LISTINGS) {
      expect(l.isSample).toBe(true);
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(AREAS.some((a) => a.city === l.city && a.slug === l.area)).toBe(true);
      expect(l.photos.length).toBeGreaterThan(0);
      expect(l.photos.every((p) => p.alt.length > 5)).toBe(true);
      expect(l.verification.checks).toHaveLength(6);
    }
    expect(await getListingById("zzzzzz")).toBeUndefined();
  });
});
