import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: () => undefined }));

import { toListings, type CheckRow, type MediaRow, type PublicListingRow } from "./listings-db";
import { indexNowPayload, validIndexNowKey } from "./indexnow";

const row = (over: Partial<PublicListingRow> = {}): PublicListingRow => ({
  id: "uuid-1",
  short_id: "q3r8tw",
  slug: "4-bed-terrace",
  title: "4-bed terrace in Gwarinpa",
  purpose: "buy",
  kind: "terrace",
  price_ngn: "215000000",
  price_period: "total",
  bedrooms: 4,
  bathrooms: null,
  size_sqm: null,
  plot_sqm: null,
  parking: null,
  furnishing: null,
  completion: "completed",
  title_type: "Certificate of Occupancy (C of O)",
  features: null,
  description: "First paragraph.\n\nSecond paragraph.",
  city_slug: "abuja",
  area_slug: "gwarinpa",
  lat: null,
  lng: null,
  therizo_owned: false,
  featured: false,
  live_since: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-05T10:00:00Z",
  expires_at: "2027-02-01T10:00:00Z",
  is_sample: false,
  lister_type: "owner",
  lister_name: "Private owner",
  lister_company: null,
  lister_registration: null,
  lister_verified_since: "2026-11-30",
  lister_listings_count: 1,
  ...over,
});

const check = (key: CheckRow["check_key"], result = "passed"): CheckRow => ({
  listing_id: "uuid-1",
  verified_on: "2026-12-01T09:00:00Z",
  reviewer_label: "Verification officer, A.A.",
  reverify_due: "2027-06-01",
  check_key: key,
  result,
  public_detail: `${key} ok`,
});

describe("public listing rows → Listing", () => {
  it("maps the view's columns, using the short id as the public id", () => {
    const [l] = toListings([row()], [], []);
    expect(l).toMatchObject({ id: "q3r8tw", city: "abuja", area: "gwarinpa", type: "terrace", priceNgn: 215_000_000, bedrooms: 4, listedAt: "2026-12-01" });
    expect(l!.description).toEqual(["First paragraph.", "Second paragraph."]);
    expect(l!.bathrooms).toBeUndefined();
    expect(l!.features).toEqual([]);
  });

  it("falls back to the area's map position when the listing has none", () => {
    const [l] = toListings([row()], [], []);
    expect(l!.lat).not.toBe(0);
    expect(l!.lng).not.toBe(0);
  });

  it("orders photos and points them at the public media bucket", () => {
    const media: MediaRow[] = [
      { listing_id: "uuid-1", path: "uuid-1/b.jpg", alt: "", position: 1 },
      { listing_id: "uuid-1", path: "uuid-1/a.jpg", alt: "Front", position: 0 },
    ];
    const [l] = toListings([row()], media, []);
    expect(l!.photos.map((p) => p.src.split("/").pop())).toEqual(["a.jpg", "b.jpg"]);
    expect(l!.photos[0]!.src).toContain("/storage/v1/object/public/listing-media/");
    expect(l!.photos[1]!.alt).toBe("4-bed terrace in Gwarinpa"); // empty alt falls back to the title
  });

  it("shows passed and noted checks in the standard order, and hides any other result", () => {
    const checks = [check("survey"), check("title"), check("registry", "noted"), check("identity", "failed")];
    const [l] = toListings([row()], [], checks);
    expect(l!.verification.checks.map((c) => `${c.key}:${c.result}`)).toEqual(["title:passed", "registry:noted", "survey:passed"]);
    expect(l!.verification).toMatchObject({ verifiedOn: "2026-12-01", reviewer: "Verification officer, A.A.", nextReviewDue: "2027-06-01" });
  });

  it("keeps a private owner anonymous and marks Therizo Owned listings", () => {
    const [owner, own] = toListings([row(), row({ id: "uuid-2", short_id: "zz9zz9", therizo_owned: true, lister_type: "therizo", lister_name: "Therizo Property Development Ltd" })], [], []);
    expect(owner!.lister).toMatchObject({ type: "owner", name: "Private owner" });
    expect(own!.therizoOwned).toBe(true);
    expect(own!.lister.type).toBe("therizo");
  });
});

describe("IndexNow payload", () => {
  it("accepts only protocol-valid keys", () => {
    expect(validIndexNowKey("abc")).toBe(false);
    expect(validIndexNowKey("a1b2c3d4e5f6")).toBe(true);
    expect(validIndexNowKey("has space here")).toBe(false);
  });

  it("deduplicates URLs and drops other hosts", () => {
    const p = indexNowPayload(
      ["https://therizoproperties.com/properties", "https://therizoproperties.com/properties", "https://example.com/x", "not a url"],
      "a1b2c3d4e5f6",
      "https://therizoproperties.com",
    );
    expect(p).toEqual({
      host: "therizoproperties.com",
      key: "a1b2c3d4e5f6",
      keyLocation: "https://therizoproperties.com/indexnow-key.txt",
      urlList: ["https://therizoproperties.com/properties"],
    });
  });
});
