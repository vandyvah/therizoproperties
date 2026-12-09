import Link from "next/link";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { faqSchema, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description: "Answers about Therizo: what verified means, who pays, how to list, selling to Therizo and buying from abroad.",
  path: "/faq",
});

const GROUPS: { title: string; faqs: { q: string; a: string }[] }[] = [
  {
    title: "About Therizo",
    faqs: [
      { q: "What is Therizo?", a: "Therizo is Nigeria's verified-only property platform. Every listing has its title searched at the official registry, its survey checked, its lister's identity confirmed and the property inspected before it goes live. We start in Abuja, then Lagos and Port Harcourt." },
      { q: "Who runs Therizo?", a: `Therizo is run by ${SITE.legalName}, based in Kubwa, Abuja.` },
      { q: "Do buyers pay Therizo?", a: "No. Buyers and renters never pay Therizo. Listers pay for verification and listing plans, and Therizo also sells properties it owns." },
      { q: "Does Therizo handle the purchase money?", a: "No. Purchases are agreed and paid directly between buyer and seller, through their lawyers. Therizo never holds purchase money." },
    ],
  },
  {
    title: "Verification",
    faqs: [
      { q: "What does 'verified' mean on Therizo?", a: "It means the listing passed six checks: title document, land registry search, survey plan, lister identity, physical inspection, and encumbrance and dispute check. The listing page shows a report of each check and the date." },
      { q: "How often are listings re-verified?", a: "Every six months, or sooner if something changes. Listings that are not re-verified are hidden automatically." },
      { q: "Should I still use a lawyer?", a: "Yes. Verification removes fake and disputed listings, but your own lawyer should search the title again and handle the transfer." },
    ],
  },
  {
    title: "Listing and selling",
    faqs: [
      { q: "How do I list my property?", a: "Create a lister account, add the property and its title documents, pay for verification and a listing plan, and we verify it. It goes live when it passes." },
      { q: "Can Therizo buy my property?", a: "Possibly. Submit it through Sell to Therizo. We review every submission and make a written offer when a property fits." },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      <JsonLd data={faqSchema(GROUPS.flatMap((g) => g.faqs))} />
      <PageHero eyebrow="FAQ" title="Frequently asked questions">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }]} />
      </PageHero>
      <Section>
        <Container size="narrow" className="space-y-14">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h2 className="t-display-sm text-ink-950">{g.title}</h2>
              <dl className="mt-6 divide-y divide-stone-200 border-y hairline">
                {g.faqs.map((f) => (
                  <div key={f.q} className="py-6">
                    <dt className="text-lg font-semibold text-ink-950">{f.q}</dt>
                    <dd className="mt-2 leading-relaxed text-ink-700">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <p className="text-ink-700">Still have a question? <Link href="/contact" className="font-semibold text-verified-700 underline underline-offset-4">Contact us</Link> or read our <Link href="/guides" className="font-semibold text-verified-700 underline underline-offset-4">buyer guides</Link>.</p>
        </Container>
      </Section>
    </>
  );
}
