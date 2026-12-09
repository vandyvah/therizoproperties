import type { Metadata } from "next";
import { ListingsBrowser } from "@/components/listing/listings-browser";
import { Container } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { hasActiveFilters, parseFilters } from "@/lib/listings";
import { pageMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  // Filtered and paginated variants canonicalise to the clean URL and are not indexed.
  return pageMetadata({
    title: "Verified properties for sale and rent in Nigeria",
    description: "Browse title-checked, inspected properties for sale and rent in Abuja, Lagos and Port Harcourt. Every listing shows its verification report.",
    path: "/properties",
    image: "/og/og-properties.jpg",
    noindex: hasActiveFilters(f) && !(f.city && !f.area && !f.q && f.page === 1),
  });
}

export default async function PropertiesPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Properties", path: "/properties" }]} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="t-display-lg text-ink-950">Verified properties</h1>
        <p className="t-lead mt-4 text-ink-600">Every property below passed our six-point check: title, registry search, survey, lister identity, physical inspection and dispute check.</p>
      </header>
      <ListingsBrowser filters={filters} basePath="/properties" />
    </Container>
  );
}
