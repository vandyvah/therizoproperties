import { describe, expect, it } from "vitest";
import { listingPath, parseListingSegment, slugify } from "./urls";

describe("listing URLs", () => {
  it("builds /properties/<city>/<area>/<slug>-<id>", () => {
    expect(listingPath({ city: "abuja", area: "maitama", slug: "4-bed-duplex", id: "k7m2qp" })).toBe("/properties/abuja/maitama/4-bed-duplex-k7m2qp");
  });
  it("parses the id from the last segment", () => {
    expect(parseListingSegment("4-bed-detached-duplex-k7m2qp")).toEqual({ slug: "4-bed-detached-duplex", id: "k7m2qp" });
  });
  it("rejects segments without a valid 6-char id", () => {
    expect(parseListingSegment("maitama")).toBeNull();
    expect(parseListingSegment("4-bed-duplex-K7M2QP")).toBeNull();
    expect(parseListingSegment("4-bed-duplex-")).toBeNull();
    expect(parseListingSegment("-k7m2qp")).toBeNull();
  });
  it("slugifies text", () => {
    expect(slugify("Governor's Consent – Lekki Phase 1")).toBe("governors-consent-lekki-phase-1");
  });
});

describe("safeNext", () => {
  it("keeps same-site paths and rejects everything else", async () => {
    const { safeNext } = await import("./urls");
    expect(safeNext("/consent/abc")).toBe("/consent/abc");
    expect(safeNext("//evil.com")).toBe("/account");
    expect(safeNext("/\\evil.com")).toBe("/account");
    expect(safeNext("https://evil.com")).toBe("/account");
    expect(safeNext(null)).toBe("/account");
  });
});
