import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { GUIDES, getGuide } from "@/content/guides";
import { guidePath } from "@/lib/urls";
import { formatDate } from "@/lib/format";
import { articleSchema, faqSchema, howToSchema, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return pageMetadata({ title: g.metaTitle, description: g.description, path: guidePath(g.slug), type: "article" });
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const path = guidePath(g.slug);
  const related = g.related.map(getGuide).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const schema = [
    articleSchema({ title: g.title, description: g.description, path, author: g.author, datePublished: g.published, dateModified: g.updated }),
    faqSchema(g.faqs),
    ...(g.steps ? [howToSchema({ name: g.title, description: g.shortAnswer, steps: g.steps })] : []),
  ];

  return (
    <>
      <JsonLd data={schema} />
      <article>
        <header className="border-b hairline bg-stone-100/60">
          <Container size="narrow" className="py-12 sm:py-16">
            <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path: guidePath(g.slug) }]} className="mb-8" />
            <p className="t-eyebrow text-verified-700">{g.category}</p>
            <h1 className="t-display-lg mt-4 text-ink-950">{g.title}</h1>
            <p className="mt-6 text-sm text-ink-600">
              By <span className="font-semibold text-ink-900">{g.author}</span> · Updated <time dateTime={g.updated}>{formatDate(g.updated)}</time> · {g.readingMinutes} min read
            </p>
          </Container>
        </header>
        <Container size="narrow" className="py-12 sm:py-16">
          {/* The short answer: 40–60 words, quotable by search and answer engines. */}
          <section aria-label="Short answer" className="rounded-[var(--radius-card)] border-l-4 border-verified-700 bg-verified-50 p-6 sm:p-7">
            <p className="t-eyebrow text-verified-800">Short answer</p>
            <p className="mt-3 text-lg leading-relaxed text-ink-950">{g.shortAnswer}</p>
          </section>

          {g.definition && (
            <p className="mt-8 border-y hairline py-5 text-[0.9375rem] leading-relaxed text-ink-800">
              <dfn className="font-bold not-italic text-ink-950">{g.definition.term}</dfn>: {g.definition.text}
            </p>
          )}

          <div className="prose-therizo mt-10">
            {g.steps && (
              <>
                <h2 className="mt-0!">Step by step</h2>
                <ol>
                  {g.steps.map((s) => (
                    <li key={s.name}>
                      <strong>{s.name}.</strong> {s.text}
                    </li>
                  ))}
                </ol>
              </>
            )}
            {g.sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
                {s.list &&
                  (s.ordered ? (
                    <ol>{s.list.map((item, i) => <li key={i}>{item}</li>)}</ol>
                  ) : (
                    <ul>{s.list.map((item, i) => <li key={i}>{item}</li>)}</ul>
                  ))}
              </section>
            ))}
            <h2>Frequently asked questions</h2>
            {g.faqs.map((f) => (
              <section key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </section>
            ))}
          </div>

          <p className="mt-12 rounded-[var(--radius-control)] bg-stone-100 p-5 text-sm leading-relaxed text-ink-700">
            This guide is general information, not legal advice. Laws, fees and registry procedures change; take advice from a Nigerian lawyer for your transaction. Spotted something out of date? <Link href="/contact" className="font-semibold text-verified-700 underline underline-offset-2">Tell us</Link>.
          </p>

          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href="/properties">Browse verified properties</ButtonLink>
            <ButtonLink href="/how-we-verify" variant="secondary">How we verify</ButtonLink>
          </div>

          {related.length > 0 && (
            <nav aria-label="Related guides" className="mt-16 border-t hairline pt-10">
              <h2 className="t-eyebrow text-ink-600">Related guides</h2>
              <ul className="mt-5 space-y-4">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={guidePath(r.slug)} className="font-display text-2xl leading-snug text-ink-950 hover:text-verified-700">{r.title}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </Container>
      </article>
    </>
  );
}
