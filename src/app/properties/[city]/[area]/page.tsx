import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileCheck, MapPin } from "lucide-react";
import { Container } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { ListingGrid } from "@/components/listing/listing-card";
import { LazyMap } from "@/components/listing/lazy-map";
import { AREAS, areasIn, getArea, getCity } from "@/data/places";
import { AREA_INDEX_MIN_LISTINGS, computeAreaStats, getListingsIn } from "@/lib/listings";
import { faqSchema, pageMetadata, placeSchema } from "@/lib/seo";
import { areaPath, cityPath, listingPath } from "@/lib/urls";
import { formatDate, formatNgn, formatNgnCompact } from "@/lib/format";
import { reportPath } from "@/lib/price-report";
import { sizedPhoto } from "@/lib/photo-url";

type Props = { params: Promise<{ city: string; area: string }> };

export function generateStaticParams() {
  return AREAS.map((a) => ({ city: a.city, area: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: c, area: a } = await params;
  const area = getArea(c, a);
  const city = getCity(c);
  if (!area || !city) return {};
  const listings = await getListingsIn(c, a);
  return pageMetadata({
    title: `Verified properties for sale and rent in ${area.name}, ${city.name}`,
    description: `${area.summary} See verified listings, current price ranges from our own data and title notes for ${area.name}.`,
    path: areaPath(c, a),
    image: listings[0]?.photos[0] ? sizedPhoto(listings[0].photos[0].src, { w: 1200, h: 630 }) : undefined,
    noindex: listings.length < AREA_INDEX_MIN_LISTINGS,
  });
}

export default async function AreaPage({ params }: Props) {
  const { city: c, area: a } = await params;
  const area = getArea(c, a);
  const city = getCity(c);
  if (!area || !city) notFound();
  const listings = await getListingsIn(c, a);
  const stats = computeAreaStats(listings);
  const neighbours = areasIn(city.slug).filter((x) => x.slug !== area.slug).slice(0, 6);
  const asOf = formatDate(new Date().toISOString());
  const faqs = [
    {
      q: `How much does a house cost in ${area.name}, ${city.name}?`,
      a: stats.saleCount
        ? `Across ${stats.saleCount} verified homes for sale on Therizo in ${area.name}, asking prices run from ${formatNgn(stats.saleMin!)} to ${formatNgn(stats.saleMax!)}, with a median of ${formatNgn(stats.saleMedian!)} (as of ${asOf}).`
        : `We don't have enough verified homes for sale in ${area.name} yet to give a reliable price range.`,
    },
    { q: `What title documents should I expect in ${area.name}?`, a: area.titleNotes },
    { q: `Is ${area.name} a good place to live?`, a: `${area.summary} ${area.character}.` },
  ];

  return (
    <>
      <JsonLd data={[placeSchema(area, city, areaPath(c, a)), faqSchema(faqs)]} />
      <Container className="py-10 sm:py-14">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Properties", path: "/properties" }, { name: city.name, path: cityPath(c) }, { name: area.name, path: areaPath(c, a) }]} />
        <header className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="t-eyebrow text-verified-700">{city.name} · Area guide</p>
            <h1 className="t-display-lg mt-3 text-ink-950">Verified properties in {area.name}, {city.name}</h1>
            <p className="t-lead mt-5 text-ink-600">{area.summary}</p>
          </div>
          <div className="self-end">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] bg-stone-200 ring-1 ring-stone-200">
            {[
              { k: "Verified listings", v: String(stats.count) },
              { k: "Median asking (sale)", v: stats.saleMedian ? formatNgnCompact(stats.saleMedian) : "—" },
              { k: "Sale range", v: stats.saleMin ? `${formatNgnCompact(stats.saleMin)} – ${formatNgnCompact(stats.saleMax!)}` : "—" },
              { k: "Median rent / year", v: stats.rentMedian ? formatNgnCompact(stats.rentMedian) : "—" },
            ].map((s) => (
              <div key={s.k} className="bg-white p-5">
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-600">{s.k}</dt>
                <dd className="mt-2 font-display text-[1.625rem] leading-tight text-ink-950 sm:text-3xl">{s.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 px-1 text-xs text-ink-600">
            From Therizo&apos;s own verified listings, as of {asOf}. Asking prices, not sale prices.
            {city.status === "live" && (
              <>
                {" "}
                <Link href={reportPath(city.slug)} className="font-semibold text-verified-700 underline underline-offset-2">
                  {city.name} price report
                </Link>
              </>
            )}
          </p>
          </div>
        </header>

        <section aria-labelledby="listings" className="mt-16">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 id="listings" className="t-display-sm text-ink-950">Live listings in {area.name}</h2>
            <Link href={`${cityPath(c)}?area=${a}`} className="hidden items-center gap-1.5 text-sm font-semibold text-verified-700 sm:inline-flex">
              Filter these <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {listings.length ? (
            <ListingGrid listings={listings} priorityFirst={0} />
          ) : (
            <p className="rounded-[var(--radius-card)] border border-dashed border-stone-300 bg-white p-8 text-ink-600">
              No verified listings in {area.name} right now. <Link href="/list-your-property" className="font-semibold text-verified-700 underline underline-offset-4">Own a property here? List it.</Link>
            </p>
          )}
        </section>

        <div className="mt-20 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <article className="prose-therizo">
            <h2 className="mt-0!">Living in {area.name}</h2>
            {area.overview.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            <h3>What&apos;s nearby</h3>
            <ul>
              {area.amenities.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <h2>Title notes for {area.name}</h2>
            <p>{area.titleNotes}</p>
            <p>
              <Link href="/guides/title-verification">How to verify a property title in Nigeria</Link>
            </p>
            <h2>Questions about {area.name}</h2>
            {faqs.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </article>
          <aside className="space-y-6">
            <LazyMap
              className="aspect-square overflow-hidden rounded-[var(--radius-card)] ring-1 ring-stone-200"
              zoom={13}
              pins={
                listings.length
                  ? listings.map((l) => ({ id: l.id, lat: l.lat, lng: l.lng, label: formatNgnCompact(l.priceNgn), title: l.title, href: listingPath(l) }))
                  : [{ id: area.slug, lat: area.lat, lng: area.lng, label: area.name, title: area.name }]
              }
              caption={`Map of ${area.name}`}
            />
            <div className="rounded-[var(--radius-card)] border hairline bg-white p-6">
              <FileCheck className="size-6 text-verified-700" aria-hidden />
              <p className="mt-3 font-semibold text-ink-950">Own property in {area.name}?</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">Get it verified and in front of buyers who are ready to move.</p>
              <ButtonLink href="/list-your-property" size="sm" className="mt-4">List your property</ButtonLink>
            </div>
            <nav aria-label={`Other areas in ${city.name}`} className="rounded-[var(--radius-card)] border hairline bg-white p-6">
              <p className="font-semibold text-ink-950">Nearby areas</p>
              <ul className="mt-3 space-y-2">
                {neighbours.map((n) => (
                  <li key={n.slug}>
                    <Link href={areaPath(c, n.slug)} className="inline-flex items-center gap-2 text-sm text-ink-800 hover:text-verified-700">
                      <MapPin className="size-3.5 text-ink-400" aria-hidden /> {n.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </Container>
    </>
  );
}
