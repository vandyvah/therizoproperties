import Link from "next/link";
import { ArrowRight, Ban, ShieldCheck } from "lucide-react";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { VerifiedBadge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { REVERIFY_MONTHS, VERIFICATION_STEPS } from "@/content/verification";
import { faqSchema, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How Therizo verifies every property",
  description: "The six checks every Therizo listing passes before it goes live: title, registry search, survey, lister identity, physical inspection and dispute check.",
  path: "/how-we-verify",
  image: "/og/og-standard.jpg",
});

const FAQS = [
  { q: "What does the Therizo Verified badge mean?", a: `It means the listing passed all six checks: the title was sighted and searched at the official registry, the survey was checked, the lister's identity and authority were confirmed, a Therizo inspector visited, and no undisclosed mortgage, caveat or dispute was found. Listings are re-verified every ${REVERIFY_MONTHS} months.` },
  { q: "Does verification mean I don't need a lawyer?", a: "No. Verification removes fake and disputed listings before you see them, but you should still use your own lawyer to search the title again and prepare the transfer documents before you pay." },
  { q: "Who pays for verification?", a: "The lister pays a verification fee for each property. Buyers and renters never pay Therizo anything." },
  { q: "Can I see the title documents?", a: "The public report shows what was checked, by whom and when. Title documents are held privately and shared with a buyer's lawyer through the lister when a sale progresses." },
  { q: "What happens if a verified listing turns out to be wrong?", a: "Report it from the listing page. We review every report, can take a listing down while we check, and remove listers who misled us." },
];

export default function HowWeVerifyPage() {
  return (
    <>
      <JsonLd data={faqSchema(FAQS)} />
      <PageHero
        eyebrow="Our standard"
        title="Every listing is verified before you see it."
        intro="Fake titles, double sales and ghost listings are the biggest risks in Nigerian property. We check six things on every property, before it is published, and show you the result."
      >
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "How we verify", path: "/how-we-verify" }]} />
      </PageHero>

      <Section>
        <Container>
          <ol className="grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-stone-200 ring-1 ring-stone-200 md:grid-cols-2">
            {VERIFICATION_STEPS.map((s, i) => (
              <li key={s.key} id={s.key} className="bg-white p-8 sm:p-10">
                <span className="font-display text-5xl leading-none text-verified-700">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-5 text-xl font-bold text-ink-950">{s.title}</h2>
                <p className="mt-3 leading-relaxed text-ink-700">{s.detail}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section tone="stone">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="t-display-md text-ink-950">What you see on every listing</h2>
            <p className="t-lead mt-5 text-ink-600">
              Approved listings carry the Verified badge and a public verification report: each check, the result, the role of the person who checked it and the date. Private documents are never published.
            </p>
            <div className="mt-6"><VerifiedBadge /></div>
            <ul className="mt-8 space-y-4 text-ink-800">
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /> Re-verified every {REVERIFY_MONTHS} months, or sooner if anything changes.</li>
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /> A listing is public only when it is verified and its listing plan is paid and current. Expired listings disappear automatically.</li>
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /> Every step is logged with the staff member and time.</li>
            </ul>
          </div>
          <div className="rounded-[var(--radius-card)] bg-white p-8 ring-1 ring-stone-200 sm:p-10">
            <h2 className="t-display-sm text-ink-950">What we never do</h2>
            <ul className="mt-6 space-y-4 text-ink-800">
              {[
                "Publish a property before every check is complete.",
                "Charge buyers or renters, including 'inspection fees'.",
                "Hold your purchase money. Payments go between buyer and seller.",
                "Post a property without the owner's consent.",
                "Reuse photos from other websites.",
              ].map((t) => (
                <li key={t} className="flex gap-3"><Ban className="mt-0.5 size-5 shrink-0 text-danger-700" aria-hidden /> {t}</li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      <Section>
        <Container size="narrow">
          <h2 className="t-display-md text-ink-950">Questions about verification</h2>
          <dl className="mt-8 divide-y divide-stone-200 border-y hairline">
            {FAQS.map((f) => (
              <div key={f.q} className="py-6">
                <dt className="text-lg font-semibold text-ink-950">{f.q}</dt>
                <dd className="mt-2 leading-relaxed text-ink-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href="/properties">Browse verified properties <ArrowRight className="size-4" aria-hidden /></ButtonLink>
            <ButtonLink href="/list-your-property" variant="secondary">Get your property verified</ButtonLink>
          </div>
          <p className="mt-8 text-sm text-ink-600">
            Want to check a property yourself? Read <Link href="/guides/title-verification" className="font-semibold text-verified-700 underline underline-offset-4">how to verify a property title in Nigeria</Link>.
          </p>
        </Container>
      </Section>
    </>
  );
}
