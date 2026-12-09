import Link from "next/link";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { AREAS, CITIES } from "@/data/places";
import { computeAreaStats, getAllListings } from "@/lib/listings";
import { areaPath, cityPath } from "@/lib/urls";
import { formatNgnCompact } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Area guides: Abuja, Lagos and Port Harcourt",
  description: "Guides to the areas we cover: what each is like, price ranges from our verified listings, and the title documents to expect.",
  path: "/areas",
});

export default async function AreasPage() {
  const all = await getAllListings();
  return (
    <>
      <PageHero eyebrow="Area guides" title="Know the area before you view." intro="Character, amenities, title notes and current asking prices from our own verified listings.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Area guides", path: "/areas" }]} />
      </PageHero>
      {CITIES.map((c) => (
        <Section key={c.slug} className="border-b hairline last:border-0">
          <Container>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="t-display-md text-ink-950">{c.name}</h2>
                <p className="mt-2 text-ink-600">{c.state}{c.status === "coming-soon" ? " · opening after Abuja" : " · live now"}</p>
              </div>
              <Link href={cityPath(c.slug)} className="text-sm font-semibold text-verified-700 underline underline-offset-4">All {c.name} listings</Link>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {AREAS.filter((a) => a.city === c.slug).map((a) => {
                const s = computeAreaStats(all.filter((l) => l.city === c.slug && l.area === a.slug));
                return (
                  <li key={a.slug}>
                    <Link href={areaPath(c.slug, a.slug)} className="flex h-full flex-col rounded-[var(--radius-card)] border hairline bg-white p-6 transition-colors hover:border-ink-950">
                      <span className="font-display text-2xl text-ink-950">{a.name}</span>
                      <span className="mt-2 text-sm leading-relaxed text-ink-600">{a.summary}</span>
                      <span className="mt-auto pt-5 text-xs font-semibold text-ink-700">
                        {s.count} verified {s.count === 1 ? "listing" : "listings"}
                        {s.saleMedian ? ` · median ${formatNgnCompact(s.saleMedian)}` : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Container>
        </Section>
      ))}
    </>
  );
}
