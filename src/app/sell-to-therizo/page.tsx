import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { SellForm } from "@/components/forms/sell-form";
import { faqSchema, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sell to Therizo: we buy properties directly",
  description: "Need to sell quickly because of relocation, debt, inheritance or repairs? Therizo buys properties directly in Abuja. Tell us about yours for a written offer.",
  path: "/sell-to-therizo",
});

const STEPS = [
  { t: "Tell us about the property", d: "Takes five minutes. Add photos if you have them; no documents needed yet." },
  { t: "We review it", d: "We look at the location, condition and paperwork, and call you if it fits." },
  { t: "Title check and inspection", d: "With your permission we search the title and visit the property." },
  { t: "Written offer", d: "A clear offer with the timeline. You decide; there's no obligation." },
];

const FAQS = [
  { q: "What kinds of property does Therizo buy?", a: "Houses, flats and land in Abuja first, in any condition, where the title can be verified. We also consider uncompleted buildings." },
  { q: "Do I pay any fees to sell to Therizo?", a: "No. There are no listing or agency fees when you sell to Therizo. Each side pays its own legal costs unless agreed otherwise." },
  { q: "How is the offer worked out?", a: "We estimate the resale value after renovation, then deduct repair costs, legal and title fees, holding costs and a margin. We explain the main numbers with the offer." },
];

export default function SellToTherizoPage() {
  return (
    <>
      <JsonLd data={faqSchema(FAQS)} />
      <PageHero
        eyebrow="Sell to Therizo"
        title="Sell your property directly to us."
        intro="Relocating, settling an estate, clearing a debt or facing repairs you can't fund? We buy properties in any condition, renovate them and resell them verified."
      >
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Sell to Therizo", path: "/sell-to-therizo" }]} />
      </PageHero>
      <Container className="grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-12">
          <ol className="space-y-7">
            {STEPS.map((s, i) => (
              <li key={s.t} className="flex gap-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brass-100 font-display text-xl text-brass-700">{i + 1}</span>
                <div>
                  <h2 className="font-bold text-ink-950">{s.t}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-600">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
          <dl className="space-y-6 border-t hairline pt-10">
            {FAQS.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold text-ink-950">{f.q}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-ink-700">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-stone-200 sm:p-10">
          <SellForm />
        </div>
      </Container>
    </>
  );
}
