import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { PriceReportView } from "@/components/reports/price-report-view";
import { MethodAndFaq } from "@/components/reports/method";
import { CITIES } from "@/data/places";
import { cityFromReportSlug, editionPath, headline, reportFaqs, reportPath, reportSlug } from "@/lib/price-report";
import { currentReport, listEditions } from "@/lib/price-report-store";
import { datasetSchema, faqSchema, pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";

type Props = { params: Promise<{ report: string }> };

export const revalidate = 3600;

export function generateStaticParams() {
  return CITIES.filter((c) => c.status === "live").map((c) => ({ report: reportSlug(c.slug) }));
}

async function load(slug: string) {
  const city = cityFromReportSlug(slug);
  if (!city) return null;
  return { city, report: await currentReport(city) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).report);
  if (!data) return {};
  const { report: r } = data;
  return pageMetadata({
    title: `${r.cityName} property price report: verified asking prices by area`,
    description: `Median and typical asking prices of verified homes for sale and rent in ${r.cityName}, by area and bedrooms, from Therizo's own listings. Updated continuously; monthly editions archived.`,
    path: reportPath(r.city),
    // Sample figures, or too few listings to publish anything, are kept out of search results.
    noindex: r.isSample || !r.homesForSale.median,
  });
}

export default async function PriceReportPage({ params }: Props) {
  const data = await load((await params).report);
  if (!data) notFound();
  const { city, report: r } = data;
  const when = formatDate(r.asOf);
  const editions = await listEditions(city);
  const faqs = reportFaqs(r, when);
  const path = reportPath(city);

  return (
    <>
      <JsonLd
        data={[
          datasetSchema({
            name: `${r.cityName} property price report (Therizo)`,
            description: headline(r, when),
            path,
            cityName: r.cityName,
            asOf: r.asOf,
            dateModified: r.asOf,
            variables: ["Median asking price, homes for sale (NGN)", "Median rent per year (NGN)", "Median asking price per square metre (NGN)", "Number of verified listings"],
            isSample: r.isSample,
          }),
          faqSchema(faqs),
        ]}
      />
      <Container className="py-10 sm:py-14">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Reports", path: "/reports" }, { name: `${r.cityName} price report`, path }]} />
        <header className="mt-6 max-w-3xl">
          <p className="t-eyebrow text-verified-700">Price report · {r.cityName}</p>
          <h1 className="t-display-lg mt-3 text-ink-950">{r.cityName} property price report</h1>
          <p className="t-lead mt-5 text-ink-700">{headline(r, when)}</p>
          <p className="mt-3 text-sm text-ink-600">
            Asking prices of verified, live listings, not completed sale prices. Updated as listings change; last computed {when}.
          </p>
        </header>

        <div className="mt-12">
          <PriceReportView report={r} />
        </div>

        <MethodAndFaq faqs={faqs} citation={`Therizo, "${r.cityName} property price report", ${when}, ${path}`} />

        <section aria-labelledby="archive" className="mt-16">
          <h2 id="archive" className="t-display-sm text-ink-950">Monthly editions</h2>
          {editions.length ? (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {editions.map((e) => (
                <li key={e.edition}>
                  <Link href={editionPath(city, e.edition)} className="block rounded-[var(--radius-card)] border hairline bg-white p-4 hover:border-verified-600">
                    <span className="font-semibold text-ink-950">{new Date(e.edition).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</span>
                    <span className="mt-1 block text-sm text-ink-600">{e.listingCount} verified listings</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-ink-600">The first monthly edition is frozen on the 1st of next month. Each edition stays online unchanged.</p>
          )}
        </section>

        <div className="mt-16 flex flex-wrap gap-3">
          <ButtonLink href={`/properties/${city}`}>See verified listings in {r.cityName}</ButtonLink>
          <ButtonLink href="/list-your-property" variant="secondary">List your property</ButtonLink>
        </div>
      </Container>
    </>
  );
}
