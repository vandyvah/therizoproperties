import { describe, expect, it } from "vitest";
import { listingSchema, signUpSchema } from "./listing-form";

const base = {
  title: "Four bedroom detached duplex with BQ",
  purpose: "buy",
  kind: "detached-duplex",
  price_ngn: "₦250,000,000",
  bedrooms: "4",
  title_type: "Certificate of Occupancy (C of O)",
  features: ["Borehole", "Not a real feature"],
  description: "A well-finished four bedroom duplex on a quiet close in Gwarinpa, with a boys' quarters, borehole and fitted kitchen.",
  city_slug: "abuja",
  area_slug: "gwarinpa",
  address_line: "12 Example Close, 3rd Avenue",
};

describe("listingSchema", () => {
  it("accepts a complete listing and cleans the price and features", () => {
    const r = listingSchema.parse(base);
    expect(r.price_ngn).toBe(250_000_000);
    expect(r.features).toEqual(["Borehole"]);
  });
  it("needs a plot size for land and bedrooms for buildings", () => {
    expect(listingSchema.safeParse({ ...base, kind: "land", bedrooms: "" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...base, bedrooms: "" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...base, kind: "land", bedrooms: "", plot_sqm: "600" }).success).toBe(true);
  });
  it("rejects prices that are clearly not naira totals", () => {
    expect(listingSchema.safeParse({ ...base, price_ngn: "250" }).success).toBe(false);
  });
});

describe("signUpSchema", () => {
  const ok = { full_name: "Ada Obi", email: "ADA@example.com", phone: "0803 123 4567", password: "a-long-password", account_type: "agent", terms: "on" };
  it("accepts Nigerian mobile numbers in common formats", () => {
    for (const phone of ["08031234567", "+2348031234567", "2348031234567", "0907 123 4567"]) {
      expect(signUpSchema.safeParse({ ...ok, phone }).success).toBe(true);
    }
    expect(signUpSchema.safeParse({ ...ok, phone: "12345" }).success).toBe(false);
  });
  it("lowercases the email and requires the terms", () => {
    expect(signUpSchema.parse(ok).email).toBe("ada@example.com");
    expect(signUpSchema.safeParse({ ...ok, terms: undefined }).success).toBe(false);
  });
});
