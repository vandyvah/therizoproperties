import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Check, MapPin, Phone, Play } from "lucide-react";
import { Container } from "@/components/ui/layout";
import { OwnedBadge, SampleTag, VerifiedBadge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { Gallery } from "@/components/listing/gallery";
import { VerificationReport } from "@/components/listing/verification-report";
import { ListingContactForms, ReportListingButton } from "@/components/listing/contact-forms";
import { ListingCard, ListingFacts } from "@/components/listing/listing-card";
import { LazyMap } from "@/components/listing/lazy-map";
import { Price } from "@/components/currency";
import { WhatsAppIcon } from "@/components/icons";
import { getArea, getCity } from "@/data/places";
import { getAllListings, getListingById, getSimilar } from "@/lib/listings";
import { areaPath, cityPath, listingPath, parseListingSegment } from "@/lib/urls";
import { TYPE_LABEL, formatArea, formatDate, formatNgnCompact, isoDateFromNow, priceSuffix } from "@/lib/format";
import { listingSchema, pageMetadata } from "@/lib/seo";
import { SITE, absoluteUrl, whatsappLink } from "@/lib/site";
import { sizedPhoto } from "@/lib/photo-url";

type Props = { params: Promise<{ city: string; area: string; listing: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const all = await getAllListings();
  return all.map((l) => ({ city: l.city, area: l.area, listing: `${l.slug}-${l.id}` }));
}

async function load(p: Awaited<Props["params"]>) {
  const seg = parseListingSegment(p.listing);
  if (!seg) return null;
  const l = await getListingById(seg.id);
  if (!l) return null;
  return l;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await load(await params);
  if (!l) return {};
  const area = getArea(l.city, l.area)!;
  const city = getCity(l.city)!;
  const what = `${l.bedrooms ? `${l.bedrooms}-bed ` : ""}${TYPE_LABEL[l.type].toLowerCase()}${l.type === "land" && l.plotSqm ? ` (${l.plotSqm} m²)` : ""}`;
  return pageMetadata({
    title: `${what[0]!.toUpperCase()}${what.slice(1)} ${l.purpose === "rent" ? "for rent" : "for sale"} in ${area.name}, ${city.name} · ${formatNgnCompact(l.priceNgn)}`,
    description: `Verified ${what} in ${area.name}, ${city.name}. ${l.titleType}, registry-searched and inspected ${formatDate(l.verification.verifiedOn)}. ${l.description[0]}`.slice(0, 300),
    path: listingPath(l),
    image: l.photos[0] ? sizedPhoto(l.photos[0].src, { w: 1200, h: 630 }) : undefined,
  });
}

export default async function ListingPage({ params }: Props) {
  const p = await params;
  const l = await load(p);
  if (!l) notFound();
  // Canonical URL: fix any outdated city/area/slug in the address.
  const canonical = listingPath(l);
  if (`/properties/${p.city}/${p.area}/${p.listing}` !== canonical) permanentRedirect(canonical);

  const area = getArea(l.city, l.area)!;
  const city = getCity(l.city)!;
  const similar = await getSimilar(l, 3);
  const headline = `${l.bedrooms ? `${l.bedrooms}-bedroom ` : ""}${TYPE_LABEL[l.type].toLowerCase()} ${l.purpose === "rent" ? "for rent" : "for sale"} in ${area.name}`;
  const waText = `Hello Therizo, I'm interested in "${l.title}" (ref ${l.id}): ${absoluteUrl(canonical)}`;

  const facts: [string, string][] = [
    ["Price", `${formatNgnCompact(l.priceNgn)}${priceSuffix(l)}`],
    ["Type", TYPE_LABEL[l.type]],
    ...(l.bedrooms ? ([["Bedrooms", String(l.bedrooms)]] as [string, string][]) : []),
    ...(l.bathrooms ? ([["Bathrooms", String(l.bathrooms)]] as [string, string][]) : []),
    ...(l.sizeSqm ? ([["Floor area", formatArea(l.sizeSqm)]] as [string, string][]) : []),
    ...(l.plotSqm ? ([["Plot size", formatArea(l.plotSqm)]] as [string, string][]) : []),
    ...(l.parking ? ([["Parking", `${l.parking} cars`]] as [string, string][]) : []),
    ...(l.furnishing ? ([["Furnishing", l.furnishing.replace("-", " ")]] as [string, string][]) : []),
    ...(l.completion ? ([["Status", l.completion === "off-plan" ? "Off-plan" : "Completed"]] as [string, string][]) : []),
    ["Title", l.titleType],
    ["Listed", formatDate(l.listedAt)],
    ["Reference", l.id.toUpperCase()],
  ];

  return (
    <>
      <JsonLd data={listingSchema(l, area.name, city.name)} />
      <Container className="pb-16 pt-6 sm:pt-8 lg:pb-20">
        <Breadcrumbs
          className="mb-5"
          items={[
            { name: "Home", path: "/" },
            { name: city.name, path: cityPath(city.slug) },
            { name: area.name, path: areaPath(city.slug, area.slug) },
            { name: `Ref ${l.id.toUpperCase()}`, path: canonical },
          ]}
        />
        {l.photos.length > 0 && <Gallery photos={l.photos} title={l.title} />}

        <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <VerifiedBadge />
              {l.therizoOwned && <OwnedBadge />}
              {l.isSample && <SampleTag />}
            </div>
            <h1 className="t-display-md mt-4 text-ink-950">{headline}</h1>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[0.9375rem] text-ink-600">
              <MapPin className="size-4" aria-hidden /> {area.name}, {city.name} · {city.state}
            </p>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-y hairline py-5">
              <Price amountNgn={l.priceNgn} suffix={priceSuffix(l)} className="font-display text-[2.5rem] leading-none text-ink-950" convertedClassName="mt-2 font-sans" />
              <ListingFacts l={l} className="text-[0.9375rem]" />
            </div>

            <section aria-labelledby="about" className="mt-10">
              <h2 id="about" className="t-display-sm text-ink-950">About this property</h2>
              <p className="mt-2 text-sm text-ink-600">{l.title}</p>
              <div className="prose-therizo mt-5">
                {l.description.map((para) => (
                  <p key={para.slice(0, 30)}>{para}</p>
                ))}
              </div>
            </section>

            <section aria-labelledby="facts" className="mt-12">
              <h2 id="facts" className="t-display-sm text-ink-950">Key facts</h2>
              <dl className="mt-5 grid overflow-hidden rounded-[var(--radius-card)] border hairline sm:grid-cols-2">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b hairline bg-white px-5 py-3.5 text-[0.9375rem] sm:odd:border-r">
                    <dt className="text-ink-600">{k}</dt>
                    <dd className="text-right font-semibold text-ink-950 first-letter:uppercase">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="features" className="mt-12">
              <h2 id="features" className="t-display-sm text-ink-950">Features</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {l.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[0.9375rem] text-ink-800">
                    <Check className="mt-0.5 size-4.5 shrink-0 text-verified-700" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </section>

            {l.videoUrl && (
              <section aria-labelledby="tour" className="mt-12">
                <h2 id="tour" className="t-display-sm text-ink-950">Video tour</h2>
                <a href={l.videoUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 font-semibold text-verified-700">
                  <Play className="size-4" aria-hidden /> Watch the video tour
                </a>
              </section>
            )}

            <div className="mt-12">
              <VerificationReport l={l} />
            </div>

            <section aria-labelledby="location" className="mt-12">
              <h2 id="location" className="t-display-sm text-ink-950">Location</h2>
              <p className="mt-2 text-sm text-ink-600">Pin shows the approximate location. The exact address is shared when you book an inspection.</p>
              <LazyMap className="mt-5 h-80 overflow-hidden rounded-[var(--radius-card)] ring-1 ring-stone-200" zoom={14} pins={[{ id: l.id, lat: l.lat, lng: l.lng, label: formatNgnCompact(l.priceNgn), title: l.title }]} />
              <p className="mt-4 text-sm">
                <Link href={areaPath(city.slug, area.slug)} className="font-semibold text-verified-700 underline underline-offset-4">Read the {area.name} area guide</Link>
              </p>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Contact about this property">
            <div id="enquire" className="scroll-mt-24 rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-stone-200">
              <a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer" className="mb-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-verified-700 font-semibold text-white hover:bg-verified-800">
                <WhatsAppIcon className="size-5" /> Chat on WhatsApp
              </a>
              <ListingContactForms listingId={l.id} minDate={isoDateFromNow(1)} defaultMessage={`Hello, I'm interested in this ${TYPE_LABEL[l.type].toLowerCase()} in ${area.name} (ref ${l.id.toUpperCase()}). Is it still available?`} />
            </div>
            <div className="rounded-[var(--radius-card)] border hairline bg-white p-6">
              <p className="t-eyebrow text-ink-600">Listed by</p>
              <p className="mt-2 font-semibold text-ink-950">{l.lister.name}</p>
              <p className="text-sm text-ink-600 first-letter:uppercase">{l.lister.type === "therizo" ? "Therizo-owned property" : `${l.lister.type} · identity verified`}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-ink-700">
                <li>Verified lister since {formatDate(l.lister.verifiedSince)}</li>
                {l.lister.registration && <li>{l.lister.registration}</li>}
                <li>{l.lister.listingsCount} verified {l.lister.listingsCount === 1 ? "listing" : "listings"}</li>
              </ul>
              <div className="mt-5 border-t hairline pt-4">
                <ReportListingButton listingId={l.id} />
              </div>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="similar" className="mt-20 border-t hairline pt-14">
            <h2 id="similar" className="t-display-sm text-ink-950">Similar verified properties</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((s) => (
                <ListingCard key={s.id} l={s} />
              ))}
            </div>
          </section>
        )}
      </Container>

      {/* Contact bar on mobile: sticks to the bottom of the screen, then scrolls away before the footer. */}
      <div className="sticky bottom-0 z-30 border-t hairline bg-paper/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg gap-2">
          <a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-verified-700 font-semibold text-white">
            <WhatsAppIcon className="size-5" /> WhatsApp
          </a>
          <a href="#enquire" className="inline-flex h-12 flex-1 items-center justify-center rounded-[var(--radius-control)] bg-ink-950 font-semibold text-paper">
            Enquire
          </a>
          <a href={`tel:${SITE.phoneE164}`} className="inline-flex size-12 items-center justify-center rounded-[var(--radius-control)] border border-stone-300" aria-label={`Call ${SITE.phone}`}>
            <Phone className="size-5" />
          </a>
        </div>
      </div>
    </>
  );
}
