import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { PriceReportView } from "@/components/reports/price-report-view";
import { MethodAndFaq } from "@/components/reports/method";
import { cityFromReportSlug, editionPath, headline, reportFaqs, reportPath } from "@/lib/price-report";
import { getEdition } from "@/lib/price-report-store";
import { datasetSchema, faqSchema, pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";

type Props = { params: Promise<{ report: string; edition: string }> };

// Editions never change once published, so they are cached for a day.
export const revalidate = 86400;

const monthName = (edition: string) => new Date(edition).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

async function load(p: Awaited<Props["params"]>) {
  const city = cityFromReportSlug(p.report);
  if (!city || !/^\d{4}-\d{2}$/.test(p.edition)) return null;
  const e = await getEdition(city, `${p.edition}-01`);
  return e ? { city, ...e } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await load(await params);
  if (!e) return {};
  return pageMetadata({
    title: `${e.report.cityName} property price report, ${monthName(e.edition)} edition`,
    description: `Verified asking prices in ${e.report.cityName} as of ${formatDate(e.report.asOf)}: medians by area and bedrooms from Therizo's own listings. Archived edition.`,
    path: editionPath(e.city, e.edition),
    noindex: e.report.isSample || !e.report.homesForSale.median,
  });
}

export default async function PriceReportEdition({ params }: Props) {
  const e = await load(await params);
  if (!e) notFound();
  const r = e.report;
  const when = formatDate(r.asOf);
  const path = editionPath(e.city, e.edition);
  const faqs = reportFaqs(r, when);
  return (
    <>
      <JsonLd
        data={[
          datasetSchema({
            name: `${r.cityName} property price report, ${monthName(e.edition)} (Therizo)`,
            description: headline(r, when),
            path,
            cityName: r.cityName,
            asOf: r.asOf,
            dateModified: e.publishedAt.slice(0, 10),
            variables: ["Median asking price, homes for sale (NGN)", "Median rent per year (NGN)", "Median asking price per square metre (NGN)", "Number of verified listings"],
            isSample: r.isSample,
          }),
          faqSchema(faqs),
        ]}
      />
      <Container className="py-10 sm:py-14">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Reports", path: "/reports" }, { name: `${r.cityName} price report`, path: reportPath(e.city) }, { name: monthName(e.edition), path }]} />
        <header className="mt-6 max-w-3xl">
          <p className="t-eyebrow text-verified-700">Archived edition · {monthName(e.edition)}</p>
          <h1 className="t-display-lg mt-3 text-ink-950">{r.cityName} property price report, {monthName(e.edition)}</h1>
          <p className="t-lead mt-5 text-ink-700">{headline(r, when)}</p>
          <p className="mt-3 text-sm text-ink-600">
            Frozen on {formatDate(e.publishedAt)} and never edited since.{" "}
            <Link href={reportPath(e.city)} className="font-semibold text-verified-700 underline underline-offset-4">See the latest figures</Link>.
          </p>
        </header>
        <div className="mt-12">
          <PriceReportView report={r} />
        </div>
        <MethodAndFaq faqs={faqs} citation={`Therizo, "${r.cityName} property price report, ${monthName(e.edition)}", ${path}`} />
      </Container>
    </>
  );
}
