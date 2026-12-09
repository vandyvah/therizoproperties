import Link from "next/link";
import { LayoutGrid, Map as MapIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { SORTS, filtersToQuery, searchListings, type Filters, type Sort } from "@/lib/listings";
import { listingPath } from "@/lib/urls";
import { formatNgnCompact } from "@/lib/format";
import { getArea, getCity } from "@/data/places";
import type { CitySlug } from "@/lib/types";
import { FilterForm } from "./filters";
import { FilterDrawer, SortSelect } from "./results-controls";
import { ListingGrid } from "./listing-card";
import { MapNow } from "./lazy-map";
import { cn } from "@/lib/cn";

function activeCount(f: Filters, fixedCity?: CitySlug) {
  return [f.q, !fixedCity && f.city, f.area, f.purpose, f.type, f.minPrice, f.maxPrice, f.beds, f.owned].filter(Boolean).length;
}

/** Results area shared by /properties and the city pages. Server component. */
export async function ListingsBrowser({ filters, basePath, fixedCity }: { filters: Filters; basePath: string; fixedCity?: CitySlug }) {
  const f: Filters = fixedCity ? { ...filters, city: fixedCity } : filters;
  const result = await searchListings(f);
  const queryBase = { ...filters, city: fixedCity ? undefined : filters.city };
  const href = (o: Partial<Filters>) => `${basePath}${filtersToQuery(queryBase, o)}`;
  const sortHrefs = Object.fromEntries((Object.keys(SORTS) as Sort[]).map((s) => [s, href({ sort: s, page: 1 })])) as Record<Sort, string>;
  const where = f.area ? `${getArea(f.city ?? "", f.area)?.name ?? ""}` : f.city ? getCity(f.city)?.name : "Nigeria";
  const isMap = f.view === "map";

  return (
    <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-28 rounded-[var(--radius-card)] border hairline bg-white p-6">
          <h2 className="mb-5 font-display text-2xl text-ink-950">Filters</h2>
          <FilterForm filters={f} action={basePath} fixedCity={fixedCity} idPrefix="side" />
        </div>
      </aside>
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[0.9375rem] font-normal text-ink-700" aria-live="polite">
            <strong className="font-semibold text-ink-950">{result.total}</strong> verified {result.total === 1 ? "property" : "properties"} in {where}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <FilterDrawer activeCount={activeCount(f, fixedCity)}>
              <FilterForm filters={f} action={basePath} fixedCity={fixedCity} idPrefix="drawer" />
            </FilterDrawer>
            <div className="inline-flex rounded-full border border-stone-300 bg-white p-0.5" role="group" aria-label="View">
              <Link href={href({ view: "grid" })} aria-current={!isMap ? "true" : undefined} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium", !isMap ? "bg-ink-950 text-paper" : "text-ink-700")} scroll={false}>
                <LayoutGrid className="size-4" aria-hidden /> Grid
              </Link>
              <Link href={href({ view: "map" })} aria-current={isMap ? "true" : undefined} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium", isMap ? "bg-ink-950 text-paper" : "text-ink-700")} scroll={false}>
                <MapIcon className="size-4" aria-hidden /> Map
              </Link>
            </div>
            <SortSelect value={f.sort} hrefFor={sortHrefs} />
          </div>
        </div>

        {result.total === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
            <p className="font-display text-3xl text-ink-950">No verified listings match yet.</p>
            <p className="mx-auto mt-3 max-w-md text-ink-600">Try widening your price range or area. New listings appear as soon as they pass verification.</p>
            <Link href={basePath} className="mt-6 inline-block font-semibold text-verified-700 underline underline-offset-4">Clear all filters</Link>
          </div>
        ) : (
          <>
            {isMap && (
              <MapNow
                className="mb-8 h-[420px] overflow-hidden rounded-[var(--radius-card)] ring-1 ring-stone-200 sm:h-[520px]"
                pins={result.items.map((l) => ({ id: l.id, lat: l.lat, lng: l.lng, label: formatNgnCompact(l.priceNgn), title: l.title, href: listingPath(l) }))}
              />
            )}
            <ListingGrid listings={result.items} className="lg:grid-cols-2 xl:grid-cols-3" priorityFirst={isMap ? 0 : 3} />
          </>
        )}

        {result.pages > 1 && (
          <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-1">
            {result.page > 1 && (
              <Link href={href({ page: result.page - 1 })} className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-stone-100" rel="prev">
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </Link>
            )}
            {Array.from({ length: result.pages }, (_, i) => i + 1).map((p) => (
              <Link key={p} href={href({ page: p })} aria-current={p === result.page ? "page" : undefined} className={cn("inline-flex size-10 items-center justify-center rounded-full text-sm font-semibold", p === result.page ? "bg-ink-950 text-paper" : "hover:bg-stone-100")}>
                {p}
              </Link>
            ))}
            {result.page < result.pages && (
              <Link href={href({ page: result.page + 1 })} className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-stone-100" rel="next">
                Next <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
