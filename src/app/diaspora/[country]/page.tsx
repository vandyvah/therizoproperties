import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { ListingGrid } from "@/components/listing/listing-card";
import { DIASPORA, getDiaspora } from "@/content/diaspora";
import { getFeatured } from "@/lib/listings";
import { faqSchema, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ country: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return DIASPORA.map((d) => ({ country: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDiaspora((await params).country);
  if (!d) return {};
  return pageMetadata({
    title: `Buying property in Nigeria from ${d.country}`,
    description: `A ${d.demonym} buyer's guide to buying verified property in Abuja: lawyers, power of attorney, payments and tax pointers.`,
    path: `/diaspora/${d.slug}`,
  });
}

export default async function DiasporaCountryPage({ params }: Props) {
  const d = getDiaspora((await params).country);
  if (!d) notFound();
  const listings = await getFeatured(3);
  const q = `How can I buy property in Nigeria from ${d.country}?`;
  return (
    <>
      <JsonLd data={faqSchema([{ q, a: d.shortAnswer }])} />
      <PageHero eyebrow={`Diaspora · ${d.country.replace(/^the /, "")}`} title={q}>
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Buying from abroad", path: "/diaspora" }, { name: d.country.replace(/^the /, ""), path: `/diaspora/${d.slug}` }]} />
      </PageHero>
      <Section>
        <Container size="narrow">
          <section aria-label="Short answer" className="rounded-[var(--radius-card)] border-l-4 border-verified-700 bg-verified-50 p-6 sm:p-7">
            <p className="t-eyebrow text-verified-800">Short answer</p>
            <p className="mt-3 text-lg leading-relaxed text-ink-950">{d.shortAnswer}</p>
          </section>
          <dl className="mt-10 space-y-8">
            {d.points.map((p) => (
              <div key={p.title}>
                <dt className="text-xl font-bold text-ink-950">{p.title}</dt>
                <dd className="mt-2 leading-relaxed text-ink-700">{p.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 flex items-start gap-3 rounded-[var(--radius-control)] bg-stone-100 p-5 text-sm text-ink-700">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> {d.timezone} Choose {d.currency === "GBP" || d.currency === "USD" || d.currency === "CAD" ? d.currency : "a currency"} at the top of any page to see indicative prices.
          </p>
          <p className="mt-6 text-sm text-ink-600">
            General information, not tax or legal advice. Read the full <Link href="/guides/abuja-diaspora-starter-kit" className="font-semibold text-verified-700 underline underline-offset-2">Abuja diaspora starter kit</Link>.
          </p>
        </Container>
      </Section>
      <Section tone="stone">
        <Container>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="t-display-sm text-ink-950">Verified in Abuja this month</h2>
            <ButtonLink href="/properties?city=abuja" variant="secondary" size="sm">See all</ButtonLink>
          </div>
          <ListingGrid listings={listings} />
        </Container>
      </Section>
    </>
  );
}
