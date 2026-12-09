import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect, notFound } from "next/navigation";
import { Info } from "lucide-react";
import { ListingsBrowser } from "@/components/listing/listings-browser";
import { Container } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { CITIES, areasIn, getCity, isCitySlug } from "@/data/places";
import { getListingsIn, hasActiveFilters, parseFilters, computeAreaStats } from "@/lib/listings";
import { pageMetadata } from "@/lib/seo";
import { areaPath, cityPath } from "@/lib/urls";
import { formatNgnCompact } from "@/lib/format";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { city: slug } = await params;
  const city = getCity(slug);
  if (!city) return {};
  const f = parseFilters(await searchParams);
  return pageMetadata({
    title: `Verified properties for sale and rent in ${city.name}`,
    description: `Title-checked, inspected properties in ${city.name}, ${city.state}. Browse by area, see verification reports and prices from our own listings.`,
    path: cityPath(city.slug),
    image: city.slug === "abuja" ? "/og/og-abuja.jpg" : city.slug === "lagos" ? "/og/og-lagos.jpg" : "/og/og-port-harcourt.jpg",
    noindex: hasActiveFilters(f),
  });
}

export default async function CityPage({ params, searchParams }: Props) {
  const { city: slug } = await params;
  if (!isCitySlug(slug)) {
    // Old site: /properties/:idOrSlug. No old listings carried over, so send to the index.
    if (/^[a-z0-9-]+$/i.test(slug)) permanentRedirect("/properties");
    notFound();
  }
  const city = getCity(slug)!;
  const filters = parseFilters(await searchParams);
  const all = await getListingsIn(city.slug);
  const areas = areasIn(city.slug).map((a) => ({ a, stats: computeAreaStats(all.filter((l) => l.area === a.slug)) }));

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Properties", path: "/properties" }, { name: city.name, path: cityPath(city.slug) }]} />
      <header className="mb-8 mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <p className="t-eyebrow text-verified-700">{city.state}</p>
          <h1 className="t-display-lg mt-3 text-ink-950">Verified properties in {city.name}</h1>
          <p className="t-lead mt-4 text-ink-600">{city.intro}</p>
        </div>
        {city.status === "coming-soon" && (
          <p className="flex gap-3 rounded-[var(--radius-card)] border border-brass-500/40 bg-brass-100/50 p-5 text-sm leading-relaxed text-ink-800">
            <Info className="mt-0.5 size-5 shrink-0 text-brass-700" aria-hidden />
            <span>
              <strong className="text-ink-950">{city.name} opens after Abuja.</strong> The listings shown here are a preview.{" "}
              <Link href="/list-your-property" className="font-semibold text-verified-700 underline underline-offset-4">Listers can register interest now.</Link>
            </span>
          </p>
        )}
      </header>
      <nav aria-label={`Areas in ${city.name}`} className="mb-12 -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        <ul className="flex gap-2 pb-2 sm:flex-wrap">
          {areas.map(({ a, stats }) => (
            <li key={a.slug} className="shrink-0">
              <Link href={areaPath(city.slug, a.slug)} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:border-ink-950">
                {a.name}
                <span className="text-xs text-ink-600">{stats.count}{stats.saleMedian ? ` · ${formatNgnCompact(stats.saleMedian)}` : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ListingsBrowser filters={filters} basePath={cityPath(city.slug)} fixedCity={city.slug} />
    </Container>
  );
}
