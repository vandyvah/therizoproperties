import "server-only";
import { revalidateTag } from "next/cache";
import { LISTINGS_TAG } from "./listings-db";
import { pingIndexNow } from "./indexnow";
import { absoluteUrl } from "./site";
import { areaPath, cityPath, listingPath } from "./urls";
import { supabaseAdmin } from "./supabase/server";
import { supabaseConfigured } from "./supabase/config";
import type { CitySlug } from "./types";

/**
 * Call after anything that can change what the public sees: a listing going live,
 * being edited, withdrawn, expired or losing its verification. Public pages are
 * rebuilt on their next visit (no stale listing is served), and, when `announce`
 * is set, search engines are told through IndexNow.
 */
export async function refreshPublicListings(listingIds: string[] = [], opts: { announce?: boolean } = {}) {
  revalidateTag(LISTINGS_TAG, { expire: 0 });
  if (!opts.announce || !listingIds.length || !supabaseConfigured()) return;
  try {
    const db = supabaseAdmin();
    const { data } = await db.from("listings").select("short_id, slug, city_slug, areas(slug)").in("id", listingIds);
    const urls = new Set<string>([absoluteUrl("/properties")]);
    for (const l of (data ?? []) as unknown as { short_id: string; slug: string; city_slug: CitySlug; areas: { slug: string } | null }[]) {
      if (!l.areas) continue;
      urls.add(absoluteUrl(listingPath({ city: l.city_slug, area: l.areas.slug, slug: l.slug, id: l.short_id })));
      urls.add(absoluteUrl(areaPath(l.city_slug, l.areas.slug)));
      urls.add(absoluteUrl(cityPath(l.city_slug)));
    }
    await pingIndexNow([...urls]);
  } catch (e) {
    console.error("[refresh] announce failed", e);
  }
}
