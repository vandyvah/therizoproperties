import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { DIASPORA } from "@/content/diaspora";
import { getGuide } from "@/content/guides";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Buying property in Nigeria from abroad",
  description: "How diaspora Nigerians in the UK, US, Canada and beyond can buy verified property in Abuja safely, without flying home for every step.",
  path: "/diaspora",
});

export default function DiasporaPage() {
  const kit = getGuide("abuja-diaspora-starter-kit")!;
  return (
    <>
      <PageHero eyebrow="Diaspora buyers" title="Buy at home, safely, from wherever you live." intro="Fake titles and unreliable middlemen are the two biggest risks for diaspora buyers. Verified listings remove the first; the steps below handle the second.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Buying from abroad", path: "/diaspora" }]} />
      </PageHero>
      <Section>
        <Container className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="t-display-sm text-ink-950">{kit.title}</h2>
            <p className="t-lead mt-4 text-ink-700">{kit.shortAnswer}</p>
            <ol className="mt-8 space-y-4">
              {kit.steps!.map((s, i) => (
                <li key={s.name} className="flex gap-4">
                  <span className="font-display text-2xl leading-none text-verified-700">{i + 1}</span>
                  <span><strong className="text-ink-950">{s.name}.</strong> <span className="text-ink-700">{s.text}</span></span>
                </li>
              ))}
            </ol>
            <ButtonLink href="/guides/abuja-diaspora-starter-kit" variant="secondary" className="mt-8">Read the full starter kit <ArrowRight className="size-4" aria-hidden /></ButtonLink>
          </div>
          <nav aria-label="Guides by country" className="self-start rounded-[var(--radius-card)] border hairline bg-white p-7">
            <h2 className="font-bold text-ink-950">Guidance for where you live</h2>
            <ul className="mt-4 divide-y divide-stone-200">
              {DIASPORA.map((d) => (
                <li key={d.slug}>
                  <Link href={`/diaspora/${d.slug}`} className="flex items-center justify-between py-3 text-[0.9375rem] font-medium text-ink-900 hover:text-verified-700">
                    Buying from {d.country.replace(/^the /, "the ")}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </Section>
    </>
  );
}
