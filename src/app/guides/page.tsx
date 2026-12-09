import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { GUIDES } from "@/content/guides";
import { guidePath } from "@/lib/urls";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Buyer guides: titles, verification and buying safely in Nigeria",
  description: "Clear answers on Nigerian property titles, verifying land in Abuja, buying from abroad, avoiding scams and buying distressed property.",
  path: "/guides",
  image: "/og/og-buyer-guide.jpg",
});

export default function GuidesPage() {
  const categories = [...new Set(GUIDES.map((g) => g.category))];
  return (
    <>
      <PageHero eyebrow="Buyer guides" title="Straight answers before you buy." intro="Written by our verification team. Each guide starts with the short answer, then the detail.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }]} />
      </PageHero>
      <Section>
        <Container className="space-y-16">
          {categories.map((cat) => (
            <section key={cat} aria-labelledby={`cat-${cat}`}>
              <h2 id={`cat-${cat}`} className="t-eyebrow mb-6 text-verified-700">{cat}</h2>
              <ul className="grid gap-5 md:grid-cols-2">
                {GUIDES.filter((g) => g.category === cat).map((g) => (
                  <li key={g.slug}>
                    <Link href={guidePath(g.slug)} className="group flex h-full flex-col rounded-[var(--radius-card)] border hairline bg-white p-7 transition-colors hover:border-ink-950">
                      <span className="font-display text-[1.75rem] leading-tight text-ink-950">{g.title}</span>
                      <span className="mt-3 line-clamp-3 text-[0.9375rem] leading-relaxed text-ink-600">{g.shortAnswer}</span>
                      <span className="mt-auto flex items-center justify-between pt-6 text-xs text-ink-600">
                        <span>{g.readingMinutes} min read · Updated {formatDate(g.updated)}</span>
                        <ArrowRight className="size-4 text-verified-700 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Container>
      </Section>
    </>
  );
}
