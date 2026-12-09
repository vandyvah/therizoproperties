import { Check, Info } from "lucide-react";
import { Container, PageHero, Section, SectionHeader } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { BOOST, LISTING_PLANS, PLANS_ARE_SAMPLE, SUBSCRIPTIONS, VERIFICATION_FEE, type Plan } from "@/content/plans";
import { formatNgn } from "@/lib/format";
import { faqSchema, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

export const metadata = pageMetadata({
  title: "List your property: verification and listing plans",
  description: "Get your property verified and in front of serious buyers and diaspora investors. Plans for agents, developers and individual owners.",
  path: "/list-your-property",
});

const STEPS = [
  { t: "Create your account", d: "Register as an agent, developer or owner. We verify your email and phone." },
  { t: "Add the property", d: "Photos, details, video link, and your title documents, which go to private storage." },
  { t: "Pay verification and a plan", d: "Card, bank transfer or USSD through Paystack. You'll get an invoice." },
  { t: "We verify", d: "Registry search, survey check, identity match and a physical inspection." },
  { t: "Go live", d: "Your listing publishes with the Verified badge. Track views and enquiries." },
];

const FAQS = [
  { q: "How long does verification take?", a: "It depends mostly on the registry search. We aim to complete most Abuja verifications within 10 working days and keep you updated in your dashboard." },
  { q: "What if my property fails verification?", a: "We tell you why. If something can be fixed, such as a missing document, you can resubmit. The verification fee covers the work done and is not refunded on a failed check." },
  { q: "Do I pay commission to Therizo when my property sells?", a: "No. You pay for verification and your listing plan. The sale is agreed and paid between you and the buyer." },
  { q: "Can I list a property I'm selling on behalf of the owner?", a: "Yes, if you hold a written mandate from the title holder. We verify the mandate along with the owner's identity." },
];

function PlanCard({ plan, cta = "Choose plan" }: { plan: Plan; cta?: string }) {
  return (
    <div className={cn("relative flex flex-col rounded-[var(--radius-card)] bg-white p-7 ring-1", plan.highlight ? "ring-2 ring-ink-950" : "ring-stone-200")}>
      {plan.highlight && <span className="absolute -top-3 left-7 rounded-full bg-ink-950 px-3 py-1 text-xs font-semibold text-paper">Most popular</span>}
      <h3 className="text-lg font-bold text-ink-950">{plan.name}</h3>
      <p className="mt-1 text-sm text-ink-600">{plan.summary}</p>
      <p className="mt-6">
        <span className="font-display text-[2.5rem] leading-none text-ink-950">{formatNgn(plan.priceNgn)}</span>
        <span className="ml-1.5 text-sm text-ink-600">{plan.per}</span>
      </p>
      <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink-800">
        {plan.includes.map((i) => (
          <li key={i} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-verified-700" aria-hidden /> {i}</li>
        ))}
      </ul>
      <ButtonLink href="/sign-up" variant={plan.highlight ? "primary" : "secondary"} className="mt-8 w-full">{cta}</ButtonLink>
    </div>
  );
}

export default function ListYourPropertyPage() {
  return (
    <>
      <JsonLd data={faqSchema(FAQS)} />
      <PageHero
        eyebrow="For agents, developers and owners"
        title="List where buyers already trust what they see."
        intro="Buyers on Therizo know every property has been checked. Verified listings attract serious enquiries, including from diaspora buyers ready to move."
      >
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "List your property", path: "/list-your-property" }]} />
      </PageHero>

      <Section>
        <Container>
          <SectionHeader eyebrow="How it works" title="From sign-up to live in five steps" />
          <ol className="grid gap-6 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.t} className="border-t-2 border-ink-950 pt-4">
                <span className="font-display text-3xl text-verified-700">{i + 1}</span>
                <h3 className="mt-2 font-bold text-ink-950">{s.t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{s.d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section tone="stone" id="plans">
        <Container>
          <SectionHeader eyebrow="Plans" title="Simple, per-property pricing" intro="Every listing needs verification plus a listing plan. Agents and developers can subscribe instead." />
          {PLANS_ARE_SAMPLE && (
            <p className="mb-10 flex items-start gap-2 rounded-[var(--radius-control)] border border-dashed border-ink-400 bg-paper px-4 py-3 text-sm text-ink-700">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Sample prices for design review. Final prices and durations are set by Therizo in the Command Center.
            </p>
          )}
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <PlanCard plan={VERIFICATION_FEE} cta="Get verified" />
            <div className="grid gap-6 sm:grid-cols-3">
              {LISTING_PLANS.map((p) => (
                <PlanCard key={p.key} plan={p} />
              ))}
            </div>
          </div>
          <h3 className="mt-16 font-display text-3xl text-ink-950">Subscriptions for agents and developers</h3>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {SUBSCRIPTIONS.map((p) => (
              <PlanCard key={p.key} plan={p} cta="Talk to us" />
            ))}
            <PlanCard plan={BOOST} cta="Add a boost" />
          </div>
          <p className="mt-8 text-sm text-ink-600">Payments by card (Nigerian and international), bank transfer or USSD through Paystack. Prices include VAT where applicable.</p>
        </Container>
      </Section>

      <Section>
        <Container size="narrow">
          <h2 className="t-display-md text-ink-950">Questions from listers</h2>
          <dl className="mt-8 divide-y divide-stone-200 border-y hairline">
            {FAQS.map((f) => (
              <div key={f.q} className="py-6">
                <dt className="text-lg font-semibold text-ink-950">{f.q}</dt>
                <dd className="mt-2 leading-relaxed text-ink-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 rounded-[var(--radius-card)] bg-stone-100 p-6 text-[0.9375rem] leading-relaxed text-ink-800">
            Ready? <a href="/sign-up" className="font-semibold text-verified-700 underline underline-offset-4">Create your lister account</a>, add the property and its documents, and we start verifying as soon as the fee is paid. Questions first? <a href="/contact?topic=listing" className="font-semibold text-verified-700 underline underline-offset-4">Contact us</a>.
          </p>
        </Container>
      </Section>
    </>
  );
}
