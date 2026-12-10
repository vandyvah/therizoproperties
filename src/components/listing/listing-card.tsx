import Image from "next/image";
import Link from "next/link";
import { BedDouble, Bath, Ruler, MapPin } from "lucide-react";
import type { Listing } from "@/lib/types";
import { listingPath } from "@/lib/urls";
import { TYPE_LABEL, formatArea, formatDate, priceSuffix } from "@/lib/format";
import { getArea, getCity } from "@/data/places";
import { Price } from "@/components/currency";
import { OwnedBadge, SampleTag, VerifiedBadge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export function ListingFacts({ l, className }: { l: Listing; className?: string }) {
  const facts = [
    l.bedrooms ? { icon: BedDouble, label: `${l.bedrooms} bed`, sr: `${l.bedrooms} bedrooms` } : null,
    l.bathrooms ? { icon: Bath, label: `${l.bathrooms} bath`, sr: `${l.bathrooms} bathrooms` } : null,
    l.type === "land" && l.plotSqm
      ? { icon: Ruler, label: formatArea(l.plotSqm), sr: `Plot ${l.plotSqm} square metres` }
      : l.sizeSqm
        ? { icon: Ruler, label: formatArea(l.sizeSqm), sr: `${l.sizeSqm} square metres` }
        : null,
  ].filter(Boolean) as { icon: typeof BedDouble; label: string; sr: string }[];
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-ink-700", className)}>
      {facts.map(({ icon: Icon, label, sr }) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <Icon aria-hidden className="size-4 text-ink-400" strokeWidth={1.75} />
          <span aria-hidden>{label}</span>
          <span className="sr-only">{sr}</span>
        </li>
      ))}
    </ul>
  );
}

export function ListingCard({ l, priority = false, className }: { l: Listing; priority?: boolean; className?: string }) {
  const area = getArea(l.city, l.area);
  const city = getCity(l.city);
  // Live listings have photos (3 are needed to submit); the placeholder covers one whose photos were removed later.
  const photo = l.photos[0] ?? { src: "/placeholder.svg", alt: `No photo yet: ${l.title}` };
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-card)] ring-1 ring-stone-200/70 transition-shadow duration-300 hover:shadow-[var(--shadow-lift)]", className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 1240px) 400px, (min-width: 768px) 45vw, 92vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <VerifiedBadge size="sm" onDark />
            {l.therizoOwned && <OwnedBadge onDark className="py-1 text-[0.6875rem]" />}
          </div>
          {l.isSample && <SampleTag />}
        </div>
        {l.purpose === "rent" && (
          <span className="absolute bottom-3 left-3 rounded-full bg-ink-950/80 px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-paper backdrop-blur">For rent</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <Price amountNgn={l.priceNgn} suffix={priceSuffix(l)} compact className="font-display text-[1.75rem] leading-none text-ink-950" />
        </div>
        <h3 className="text-[0.9375rem] font-semibold leading-snug text-ink-950">
          <Link href={listingPath(l)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {l.bedrooms ? `${l.bedrooms}-bedroom ` : ""}
            {TYPE_LABEL[l.type].toLowerCase()}
            {l.type === "land" && l.plotSqm ? ` · ${formatArea(l.plotSqm)}` : ""}
          </Link>
        </h3>
        <p className="-mt-1.5 inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-600">
          <MapPin aria-hidden className="size-3.5" />
          {area?.name}, {city?.name}
        </p>
        <ListingFacts l={l} />
        <p className="mt-auto border-t hairline pt-3 text-xs text-ink-600">
          Verified {formatDate(l.verification.verifiedOn)} · {l.titleType.replace(/ \(.*\)$/, "")}
        </p>
      </div>
    </article>
  );
}

export function ListingGrid({ listings, className, priorityFirst = 0 }: { listings: Listing[]; className?: string; priorityFirst?: number }) {
  return (
    <div className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {listings.map((l, i) => (
        <ListingCard key={l.id} l={l} priority={i < priorityFirst} />
      ))}
    </div>
  );
}
