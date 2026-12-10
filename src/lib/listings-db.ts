import "server-only";
import { unstable_cache } from "next/cache";
import { supabasePublic } from "./supabase/server";
import { mediaUrl } from "./supabase/config";
import { getArea } from "@/data/places";
import { VERIFICATION_STEPS } from "@/content/verification";
import type { CitySlug, Lister, Listing, PropertyType, TitleType, VerificationCheck, VerificationSummary } from "./types";

/** Cache tag for everything built from public listings. Revalidated when a listing goes live, changes or leaves. */
export const LISTINGS_TAG = "public-listings";

export interface PublicListingRow {
  id: string;
  short_id: string;
  slug: string;
  title: string;
  purpose: "buy" | "rent";
  kind: PropertyType;
  price_ngn: number | string;
  price_period: "total" | "per-year";
  bedrooms: number | null;
  bathrooms: number | null;
  size_sqm: number | null;
  plot_sqm: number | null;
  parking: number | null;
  furnishing: Listing["furnishing"] | null;
  completion: Listing["completion"] | null;
  title_type: string;
  features: string[] | null;
  description: string | null;
  city_slug: CitySlug;
  area_slug: string;
  lat: number | null;
  lng: number | null;
  therizo_owned: boolean;
  featured: boolean;
  live_since: string | null;
  updated_at: string;
  expires_at: string | null;
  is_sample: boolean;
  lister_type: Lister["type"];
  lister_name: string;
  lister_company: string | null;
  lister_registration: string | null;
  lister_verified_since: string | null;
  lister_listings_count: number | null;
}

export interface MediaRow {
  listing_id: string;
  path: string;
  alt: string;
  position: number;
}

export interface CheckRow {
  listing_id: string;
  verified_on: string | null;
  reviewer_label: string | null;
  reverify_due: string | null;
  check_key: VerificationCheck["key"];
  result: string;
  public_detail: string | null;
}

const LABEL = Object.fromEntries(VERIFICATION_STEPS.map((s) => [s.key, s.title])) as Record<string, string>;
const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");

/** Pure mapping from the public view's rows to the site's Listing type. Tested without a database. */
export function toListings(rows: PublicListingRow[], media: MediaRow[], checks: CheckRow[]): Listing[] {
  const photos = new Map<string, MediaRow[]>();
  for (const m of media) photos.set(m.listing_id, [...(photos.get(m.listing_id) ?? []), m]);
  const ver = new Map<string, CheckRow[]>();
  for (const c of checks) ver.set(c.listing_id, [...(ver.get(c.listing_id) ?? []), c]);

  return rows.map((r) => {
    const area = getArea(r.city_slug, r.area_slug);
    const vc = ver.get(r.id) ?? [];
    const first = vc[0];
    const verification: VerificationSummary = {
      verifiedOn: day(first?.verified_on),
      reviewer: first?.reviewer_label ?? "Therizo verification team",
      nextReviewDue: day(first?.reverify_due) || day(r.expires_at),
      checks: VERIFICATION_STEPS.flatMap((s) => {
        const c = vc.find((x) => x.check_key === s.key);
        if (!c || (c.result !== "passed" && c.result !== "noted")) return [];
        return [{ key: s.key as VerificationCheck["key"], label: LABEL[s.key] ?? s.key, result: c.result, detail: c.public_detail ?? "" }];
      }),
    };
    const lister: Lister = {
      type: r.lister_type,
      name: r.lister_name,
      company: r.lister_company ?? undefined,
      verifiedSince: day(r.lister_verified_since),
      registration: r.lister_registration ?? undefined,
      listingsCount: r.lister_listings_count ?? 1,
    };
    return {
      id: r.short_id,
      slug: r.slug,
      title: r.title,
      city: r.city_slug,
      area: r.area_slug,
      purpose: r.purpose,
      type: r.kind,
      priceNgn: Number(r.price_ngn),
      pricePeriod: r.price_period,
      bedrooms: r.bedrooms ?? undefined,
      bathrooms: r.bathrooms ?? undefined,
      sizeSqm: r.size_sqm ?? undefined,
      plotSqm: r.plot_sqm ?? undefined,
      parking: r.parking ?? undefined,
      furnishing: r.furnishing ?? undefined,
      completion: r.completion ?? undefined,
      features: r.features ?? [],
      description: (r.description ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      photos: (photos.get(r.id) ?? [])
        .sort((a, b) => a.position - b.position)
        .map((m) => ({ src: mediaUrl(m.path), alt: m.alt || r.title })),
      lat: r.lat ?? area?.lat ?? 0,
      lng: r.lng ?? area?.lng ?? 0,
      titleType: r.title_type as TitleType,
      verification,
      lister,
      therizoOwned: r.therizo_owned,
      featured: r.featured,
      listedAt: day(r.live_since) || day(r.updated_at),
      updatedAt: day(r.updated_at),
      expiresAt: r.expires_at ?? "",
      isSample: r.is_sample,
    };
  });
}

async function fetchPublicListings(): Promise<Listing[]> {
  const db = supabasePublic();
  const { data: rows, error } = await db.from("public_listings").select("*").limit(5000);
  if (error) throw new Error(`public_listings: ${error.message}`);
  const list = (rows ?? []) as PublicListingRow[];
  if (!list.length) return [];
  const ids = list.map((r) => r.id);
  const [media, checks] = await Promise.all([
    db.from("listing_media").select("listing_id, path, alt, position").in("listing_id", ids),
    db.from("listing_verification_public").select("*").in("listing_id", ids),
  ]);
  if (media.error) throw new Error(`listing_media: ${media.error.message}`);
  if (checks.error) throw new Error(`listing_verification_public: ${checks.error.message}`);
  return toListings(list, (media.data ?? []) as MediaRow[], (checks.data ?? []) as CheckRow[]);
}

/** All public listings, cached for 5 minutes and refreshed at once when a listing's status changes. */
export const cachedPublicListings = unstable_cache(fetchPublicListings, ["public-listings-v1"], {
  tags: [LISTINGS_TAG],
  revalidate: 300,
});
