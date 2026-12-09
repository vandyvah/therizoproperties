import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { MaterialsForm } from "@/components/forms/simple-forms";
import { faqSchema, pageMetadata } from "@/lib/seo";

// Kept from the previous site at its original URL; deliberately not in the main navigation.
export const metadata = pageMetadata({
  title: "Building materials supply in Abuja, Lagos and Port Harcourt",
  description: "Request a quote for cement, sand, gravel, rebar, blocks and finishing materials, delivered to your site in Abuja, Lagos or Port Harcourt.",
  path: "/materials-supply",
  image: "/og/og-materials-supply.jpg",
});

const FAQS = [
  { q: "Do you deliver to site?", a: "Yes. We deliver to your construction site with delivery documents, scheduled around your project timeline and site access." },
  { q: "Can I send a bill of quantities?", a: "Yes. Mention it in your request and we'll ask for the file, then quote every item on it." },
  { q: "Which locations do you cover?", a: "Construction sites in Abuja, Lagos and Port Harcourt. For other locations, send a request and we'll confirm coverage and logistics." },
  { q: "Do you handle bulk supply?", a: "Yes, including cement, sand, gravel and rebar in volume. Large orders may qualify for better pricing." },
  { q: "What do you need for an accurate quote?", a: "The grade or specification, exact quantities with units, the delivery location and your timeline." },
];

export default function MaterialsSupplyPage() {
  return (
    <>
      <JsonLd data={faqSchema(FAQS)} />
      <PageHero eyebrow="Materials supply" title="Building materials, delivered to site." intro="For developers, contractors and owners building in Abuja, Lagos and Port Harcourt. Tell us what you need and we'll confirm availability and price.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Materials supply", path: "/materials-supply" }]} />
      </PageHero>
      <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.5fr]">
        <dl className="space-y-6 self-start">
          {FAQS.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-ink-950">{f.q}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-ink-700">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-stone-200 sm:p-10">
          <MaterialsForm />
        </div>
      </Container>
    </>
  );
}
