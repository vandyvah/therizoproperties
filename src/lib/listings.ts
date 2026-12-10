/**
 * Listing queries. With Supabase configured they read the public_listings view
 * (live, verified, paid listings only: the rule is enforced in the database).
 * Without it (design previews) they read the clearly marked sample data.
 * Pages only ever call these functions.
 */
import { z } from "zod";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import { supabaseConfigured } from "./supabase/config";
import { AREAS } from "@/data/places";
import type { Listing, PropertyType } from "./types";

export const PAGE_SIZE = 12;

import { PROPERTY_TYPES, SORTS, type Sort } from "./constants";
export { PROPERTY_TYPES, SORTS, type Sort };

const optionalInt = z.preprocess(
  (v) => {
    const digits = v === undefined || v === null ? "" : String(v).replace(/[^\d]/g, "");
    return digits === "" ? undefined : Number(digits);
  },
  z.number().int().nonnegative().optional(),
);

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const blankToUndef = (v: unknown) => (v === "" ? undefined : v);

export const filtersSchema = z.object({
  q: z.preprocess(one, z.string().trim().max(80).optional()).catch(undefined),
  city: z.preprocess((v) => blankToUndef(one(v)), z.enum(["abuja", "lagos", "port-harcourt"]).optional()).catch(undefined),
  area: z.preprocess((v) => blankToUndef(one(v)), z.string().regex(/^[a-z0-9-]+$/).max(60).optional()).catch(undefined),
  purpose: z.preprocess((v) => blankToUndef(one(v)), z.enum(["buy", "rent", "land"]).optional()).catch(undefined),
  type: z.preprocess((v) => blankToUndef(one(v)), z.enum(PROPERTY_TYPES as [PropertyType, ...PropertyType[]]).optional()).catch(undefined),
  minPrice: z.preprocess(one, optionalInt).catch(undefined),
  maxPrice: z.preprocess(one, optionalInt).catch(undefined),
  beds: z.preprocess(one, optionalInt).catch(undefined),
  owned: z.preprocess(one, z.literal("1").optional()).catch(undefined),
  sort: z.preprocess((v) => blankToUndef(one(v)), z.enum(Object.keys(SORTS) as [Sort, ...Sort[]]).default("newest")).catch("newest"),
  page: z.preprocess(one, z.coerce.number().int().min(1).max(500).default(1)).catch(1),
  view: z.preprocess((v) => blankToUndef(one(v)), z.enum(["grid", "map"]).default("grid")).catch("grid"),
});

/** Query string for a filter set, dropping defaults. Used by sort and pagination links. */
export function filtersToQuery(f: Partial<Filters>, overrides: Partial<Filters> = {}): string {
  const merged = { ...f, ...overrides };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v === undefined || v === "" || v === null) continue;
    if (k === "sort" && v === "newest") continue;
    if (k === "page" && v === 1) continue;
    if (k === "view" && v === "grid") continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export type Filters = z.infer<typeof filtersSchema>;

export function parseFilters(params: Record<string, string | string[] | undefined>): Filters {
  return filtersSchema.parse(params);
}

/** True when any filter that narrows results is set (used for canonical/noindex). */
export function hasActiveFilters(f: Filters): boolean {
  return Boolean(f.q || f.area || f.purpose || f.type || f.minPrice || f.maxPrice || f.beds || f.owned || f.sort !== "newest" || f.page > 1);
}

/** True when the site shows the built-in sample listings (no database connected). */
export const usingSampleListings = () => !supabaseConfigured();

/** Only live listings are ever returned: from the database the view enforces it, for samples this same rule in code. */
function isLive(l: Listing, now: Date): boolean {
  return new Date(l.expiresAt) > now && new Date(l.verification.nextReviewDue) > now;
}

async function allLive(now = new Date()): Promise<Listing[]> {
  if (usingSampleListings()) return SAMPLE_LISTINGS.filter((l) => isLive(l, now));
  const { cachedPublicListings } = await import("./listings-db");
  try {
    return await cachedPublicListings();
  } catch (e) {
    // A failed read is not cached: the next request tries again. Show no listings rather than an error page.
    console.error("[listings] public read failed", e);
    return [];
  }
}

export function matches(l: Listing, f: Filters): boolean {
  if (f.city && l.city !== f.city) return false;
  if (f.area && l.area !== f.area) return false;
  if (f.purpose === "land" && l.type !== "land") return false;
  if (f.purpose === "buy" && l.purpose !== "buy") return false;
  if (f.purpose === "rent" && l.purpose !== "rent") return false;
  if (f.type && l.type !== f.type) return false;
  if (f.minPrice !== undefined && l.priceNgn < f.minPrice) return false;
  if (f.maxPrice !== undefined && f.maxPrice > 0 && l.priceNgn > f.maxPrice) return false;
  if (f.beds && (l.bedrooms ?? 0) < f.beds) return false;
  if (f.owned && !l.therizoOwned) return false;
  if (f.q) {
    const area = AREAS.find((a) => a.slug === l.area);
    const hay = `${l.title} ${area?.name ?? ""} ${l.city} ${l.features.join(" ")}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

function sortListings(list: Listing[], sort: Sort): Listing[] {
  const out = [...list];
  switch (sort) {
    case "price-asc":
      return out.sort((a, b) => a.priceNgn - b.priceNgn);
    case "price-desc":
      return out.sort((a, b) => b.priceNgn - a.priceNgn);
    case "recently-verified":
      return out.sort((a, b) => b.verification.verifiedOn.localeCompare(a.verification.verifiedOn));
    default:
      return out.sort((a, b) => b.listedAt.localeCompare(a.listedAt) || Number(b.featured) - Number(a.featured));
  }
}

export interface SearchResult {
  items: Listing[];
  total: number;
  page: number;
  pages: number;
}

export async function searchListings(f: Filters, now = new Date()): Promise<SearchResult> {
  const filtered = sortListings((await allLive(now)).filter((l) => matches(l, f)), f.sort);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  return { items: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: filtered.length, page, pages };
}

export async function getListingById(id: string): Promise<Listing | undefined> {
  return (await allLive()).find((l) => l.id === id);
}

export async function getFeatured(limit = 6): Promise<Listing[]> {
  return (await allLive())
    .filter((l) => l.featured && l.city === "abuja")
    .sort((a, b) => b.listedAt.localeCompare(a.listedAt))
    .slice(0, limit);
}

export async function getTherizoOwned(): Promise<Listing[]> {
  return (await allLive()).filter((l) => l.therizoOwned);
}

export async function getListingsIn(city: string, area?: string): Promise<Listing[]> {
  return sortListings(
    (await allLive()).filter((l) => l.city === city && (!area || l.area === area)),
    "newest",
  );
}

export async function getSimilar(l: Listing, limit = 3): Promise<Listing[]> {
  const score = (o: Listing) =>
    (o.area === l.area ? 3 : 0) + (o.type === l.type ? 2 : 0) + (o.purpose === l.purpose ? 2 : 0) -
    Math.abs(Math.log(o.priceNgn / l.priceNgn));
  return (await allLive())
    .filter((o) => o.id !== l.id && o.city === l.city && o.purpose === l.purpose)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

export async function getAllListings(): Promise<Listing[]> {
  return allLive();
}

/** Area price stats from our own live listings (sale prices only). */
export interface AreaStats {
  count: number;
  saleCount: number;
  rentCount: number;
  saleMin?: number;
  saleMax?: number;
  saleMedian?: number;
  rentMedian?: number;
}

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
};

export function computeAreaStats(list: Listing[]): AreaStats {
  const sale = list.filter((l) => l.purpose === "buy" && l.type !== "land").map((l) => l.priceNgn);
  const rent = list.filter((l) => l.purpose === "rent").map((l) => l.priceNgn);
  return {
    count: list.length,
    saleCount: sale.length,
    rentCount: rent.length,
    saleMin: sale.length ? Math.min(...sale) : undefined,
    saleMax: sale.length ? Math.max(...sale) : undefined,
    saleMedian: median(sale),
    rentMedian: median(rent),
  };
}

/** Area pages with fewer live listings than this are noindexed (no thin pages). */
export const AREA_INDEX_MIN_LISTINGS = 2;
