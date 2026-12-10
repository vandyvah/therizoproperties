import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { CITIES } from "@/data/places";
import { reportPath } from "@/lib/price-report";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Property price reports from verified listings",
  description: "Asking prices of verified homes for sale and rent in Nigerian cities, by area and bedrooms, from Therizo's own listings. Method published, monthly editions archived.",
  path: "/reports",
});

export default function ReportsIndex() {
  const live = CITIES.filter((c) => c.status === "live");
  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Reports", path: "/reports" }]} />
      <header className="mt-6 max-w-3xl">
        <p className="t-eyebrow text-verified-700">Reports</p>
        <h1 className="t-display-lg mt-3 text-ink-950">Property price reports</h1>
        <p className="t-lead mt-5 text-ink-700">
          Prices from listings Therizo has verified, not from unchecked adverts. Each report publishes its method and keeps a dated
          monthly archive.
        </p>
      </header>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {live.map((c) => (
          <li key={c.slug}>
            <Link href={reportPath(c.slug)} className="flex items-center justify-between rounded-[var(--radius-card)] border hairline bg-white p-6 hover:border-verified-600">
              <span>
                <span className="block font-display text-2xl text-ink-950">{c.name} property price report</span>
                <span className="mt-1 block text-sm text-ink-600">Homes for sale, rent and land, by area and bedrooms</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-verified-700" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-ink-600">
        Lagos and Port Harcourt reports start when verified listings open there.
      </p>
    </Container>
  );
}
