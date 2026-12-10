import "server-only";
import { CITIES } from "@/data/places";
import { getAllListings } from "./listings";
import { computePriceReport, editionOf, type PriceReport } from "./price-report";
import { supabaseAdmin, supabasePublic } from "./supabase/server";
import { supabaseConfigured } from "./supabase/config";
import type { CitySlug } from "./types";

export interface Edition {
  edition: string; // YYYY-MM-01
  listingCount: number;
  report: PriceReport;
  publishedAt: string;
}

/** The report as of now, from the live listings. */
export async function currentReport(city: CitySlug): Promise<PriceReport> {
  return computePriceReport(await getAllListings(), city);
}

/** Published monthly editions, newest first. Empty without a database. */
export async function listEditions(city: CitySlug): Promise<Omit<Edition, "report">[]> {
  if (!supabaseConfigured()) return [];
  const { data, error } = await supabasePublic()
    .from("price_reports").select("edition, listing_count, published_at").eq("city_slug", city).order("edition", { ascending: false });
  if (error) {
    console.error("[price-report] list failed", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({ edition: r.edition as string, listingCount: r.listing_count as number, publishedAt: r.published_at as string }));
}

export async function getEdition(city: CitySlug, edition: string): Promise<Edition | null> {
  if (!supabaseConfigured()) return null;
  const { data } = await supabasePublic()
    .from("price_reports").select("edition, listing_count, data, published_at").eq("city_slug", city).eq("edition", edition).maybeSingle();
  if (!data) return null;
  return { edition: data.edition, listingCount: data.listing_count, report: data.data as PriceReport, publishedAt: data.published_at };
}

/**
 * Daily job: on the first run of each month, freeze this month's edition for every
 * live city from the listings live at that moment. Existing editions are never touched.
 */
export async function publishMonthlyEditions(now = new Date()): Promise<string[]> {
  if (!supabaseConfigured()) return [];
  const db = supabaseAdmin();
  const edition = editionOf(now);
  const listings = await getAllListings();
  const published: string[] = [];
  for (const c of CITIES.filter((x) => x.status === "live")) {
    const { count } = await db.from("price_reports").select("edition", { count: "exact", head: true }).eq("city_slug", c.slug).eq("edition", edition);
    if (count) continue;
    const report = computePriceReport(listings, c.slug, now);
    const { error } = await db.from("price_reports").insert({
      city_slug: c.slug, edition, listing_count: report.listingCount, data: report, method_version: report.methodVersion, is_sample: report.isSample,
    });
    if (error) console.error("[price-report] publish failed", c.slug, error.message);
    else published.push(`${c.slug} ${edition}`);
  }
  return published;
}
