import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck, ScanSearch, UserCheck } from "lucide-react";
import { HeroSearch } from "@/components/home/hero-search";
import { ListingCard, ListingGrid } from "@/components/listing/listing-card";
import { Container, Section, SectionHeader } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { OwnedBadge } from "@/components/ui/badge";
import { VERIFICATION_STEPS } from "@/content/verification";
import { GUIDES } from "@/content/guides";
import { AREAS, CITIES } from "@/data/places";
import { PHOTO_LIBRARY } from "@/data/sample-listings";
import { getAllListings, getFeatured, getTherizoOwned, computeAreaStats } from "@/lib/listings";
import { areaPath, cityPath, guidePath } from "@/lib/urls";
import { formatNgnCompact } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Therizo · Verified property in Abuja, Lagos and Port Harcourt",
  description: SITE.description,
  path: "/",
  image: "/og/og-home.jpg",
});

export default async function HomePage() {
  const [featured, owned, all] = await Promise.all([getFeatured(6), getTherizoOwned(), getAllListings()]);
  const abujaAreas = AREAS.filter((a) => a.city === "abuja")
    .map((a) => ({ area: a, stats: computeAreaStats(all.filter((l) => l.city === "abuja" && l.area === a.slug)) }))
    .sort((x, y) => y.stats.count - x.stats.count)
    .slice(0, 8);
  const hero = PHOTO_LIBRARY.e7;
  const guides = ["title-verification", "verify-land-in-abuja", "abuja-diaspora-starter-kit"].map((s) => GUIDES.find((g) => g.slug === s)!);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink-950">
        <Image src={hero.src} alt="" fill preload fetchPriority="high" sizes="100vw" className="-z-10 object-cover object-[50%_55%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(10_22_34/0.30)_0%,rgb(10_22_34/0.15)_35%,rgb(10_22_34/0.85)_100%)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(10_22_34/0.78)_0%,rgb(10_22_34/0.45)_45%,rgb(10_22_34/0)_75%)]" />
        <Container className="flex min-h-[640px] flex-col justify-end pb-14 pt-28 sm:min-h-[720px] sm:pb-20">
          <p className="t-eyebrow mb-5 flex items-center gap-2 text-paper/85 animate-rise">
            <ShieldCheck className="size-4 text-[#7fc8a4]" aria-hidden /> Verified-only · Abuja first
          </p>
          <h1 className="t-display-xl max-w-4xl text-paper animate-rise [animation-delay:80ms]">
            Every property here was verified <em className="text-[#cfe6d9]">before</em> you saw it.
          </h1>
          <p className="t-lead mt-6 max-w-2xl text-paper/85 animate-rise [animation-delay:160ms]">
            Title searched at the registry, inspected in person, and matched to its lister. No fake titles, no ghost listings, no fees to view.
          </p>
          <div className="mt-10 animate-rise [animation-delay:240ms]">
            <HeroSearch places={CITIES.map((c) => ({ slug: c.slug, name: c.name, preview: c.status !== "live", areas: AREAS.filter((a) => a.city === c.slug).map((a) => ({ slug: a.slug, name: a.name })) }))} />
          </div>
        </Container>
      </section>

      {/* ── How we verify strip ─────────────────────────────── */}
      <section aria-labelledby="verify-strip" className="border-b hairline bg-white">
        <Container className="py-14 sm:py-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="t-eyebrow text-verified-700">How we verify</p>
              <h2 id="verify-strip" className="t-display-sm mt-3 max-w-xl text-ink-950">Six checks before any listing goes live.</h2>
            </div>
            <Link href="/how-we-verify" className="inline-flex items-center gap-1.5 text-sm font-semibold text-verified-700 hover:underline hover:underline-offset-4">
              See the full standard <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ol className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-6">
            {VERIFICATION_STEPS.map((s, i) => (
              <li key={s.key} className="relative border-t-2 border-ink-950 pt-4 lg:border-t">
                <span className="font-display text-2xl leading-none text-verified-700 sm:text-3xl">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-[0.9375rem] font-bold text-ink-950">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{s.short}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ── Featured verified listings ───────────────────────── */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="Featured in Abuja"
            title="Verified this month"
            intro="Hand-picked listings that passed every check. Each shows its verification report: what was checked, by whom, and when."
            action={<ButtonLink href="/properties?city=abuja" variant="secondary">View all Abuja listings <ArrowRight className="size-4" aria-hidden /></ButtonLink>}
          />
          <ListingGrid listings={featured} />
        </Container>
      </Section>

      {/* ── Therizo Owned ────────────────────────────────────── */}
      <Section tone="ink">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div>
              <OwnedBadge onDark />
              <h2 className="t-display-md mt-5 text-paper">Homes we bought, renovated and stand behind.</h2>
              <p className="t-lead mt-5 text-ink-200">
                Therizo Owned properties come through our Sell to Therizo programme. We buy, fix what needs fixing, re-verify the title and sell with the renovation record attached.
              </p>
              <ul className="mt-8 space-y-3 text-[0.9375rem] text-ink-200">
                {["Title re-checked after purchase", "Renovation scope and receipts available", "Bought and sold by Therizo directly"].map((t) => (
                  <li key={t} className="flex gap-3">
                    <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-brass-500" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap gap-3">
                <ButtonLink href="/therizo-owned" variant="inverse">See Therizo Owned</ButtonLink>
                <ButtonLink href="/sell-to-therizo" variant="ghost" className="text-paper hover:bg-white/10">Sell to Therizo <ArrowRight className="size-4" aria-hidden /></ButtonLink>
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {owned.slice(0, 2).map((l) => (
                <ListingCard key={l.id} l={l} />
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ── Areas ────────────────────────────────────────────── */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="Explore Abuja"
            title="Start with an area"
            intro="Prices below come from our own verified listings, so they reflect what is actually on the market today."
            action={<ButtonLink href="/areas" variant="secondary">All area guides</ButtonLink>}
          />
          <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-stone-200 ring-1 ring-stone-200 sm:grid-cols-2 lg:grid-cols-4">
            {abujaAreas.map(({ area, stats }) => (
              <li key={area.slug} className="bg-paper">
                <Link href={areaPath("abuja", area.slug)} className="group flex h-full flex-col gap-2 p-6 transition-colors hover:bg-white">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-2xl text-ink-950">{area.name}</span>
                    <ArrowRight className="size-4 -translate-x-1 text-ink-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                  </span>
                  <span className="text-sm text-ink-600">{area.character}</span>
                  <span className="mt-auto pt-4 text-xs font-semibold text-ink-700">
                    {stats.count} verified {stats.count === 1 ? "listing" : "listings"}
                    {stats.saleMedian ? ` · median ${formatNgnCompact(stats.saleMedian)}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-3 text-sm text-ink-600">
            <span className="font-semibold text-ink-900">Other cities:</span>
            {CITIES.filter((c) => c.slug !== "abuja").map((c) => (
              <Link key={c.slug} href={cityPath(c.slug)} className="rounded-full border border-stone-300 px-3.5 py-1.5 font-medium text-ink-800 hover:border-ink-950">
                {c.name} <span className="text-ink-600">· opening soon</span>
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Sell to Therizo CTA ─────────────────────────────── */}
      <Section tone="stone">
        <Container>
          <div className="grid overflow-hidden rounded-[20px] bg-white shadow-[var(--shadow-card)] ring-1 ring-stone-200 lg:grid-cols-2">
            <div className="relative min-h-72 lg:min-h-full">
              <Image src={PHOTO_LIBRARY.e8.src} alt="" fill sizes="(min-width: 1024px) 620px, 100vw" className="object-cover" />
            </div>
            <div className="p-8 sm:p-12 lg:p-14">
              <p className="t-eyebrow text-brass-700">Sell to Therizo</p>
              <h2 className="t-display-md mt-4 text-ink-950">Need to sell quickly? We buy properties directly.</h2>
              <p className="t-lead mt-5 text-ink-600">
                Relocating, settling an estate, clearing a debt, or facing repairs you can&apos;t fund? Tell us about the property. We review every submission, check the title and, where it fits, make a written offer.
              </p>
              <ul className="mt-6 grid gap-2 text-[0.9375rem] text-ink-800 sm:grid-cols-2">
                {["No listing fees", "Any condition considered", "Clear written offer", "You choose the timeline"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-brass-500" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/sell-to-therizo" className="mt-9" size="lg">Tell us about your property <ArrowRight className="size-4" aria-hidden /></ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* ── Diaspora ─────────────────────────────────────────── */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="t-eyebrow text-verified-700">Buying from the UK, US or Canada</p>
              <h2 className="t-display-md mt-4 text-ink-950">Buy at home without flying home for every step.</h2>
              <p className="t-lead mt-5 text-ink-600">
                The biggest fear for diaspora buyers is a fake title or a relative-turned-middleman. Therizo removes the first, and our guides show you how to handle the second.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {[
                  { href: "/diaspora/uk", label: "From the UK" },
                  { href: "/diaspora/usa", label: "From the US" },
                  { href: "/diaspora/canada", label: "From Canada" },
                ].map((c) => (
                  <ButtonLink key={c.href} href={c.href} variant="secondary" size="sm">{c.label}</ButtonLink>
                ))}
              </div>
            </div>
            <ul className="grid gap-5">
              {[
                { icon: ScanSearch, title: "Registry-checked before you see it", text: "Every listing's title is searched at AGIS or the state registry, so you aren't paying a lawyer to rule out fakes." },
                { icon: UserCheck, title: "Lister identity matched", text: "We confirm the person selling is the title holder or holds their written mandate." },
                { icon: ShieldCheck, title: "Prices in your currency", text: "See naira prices with an indicative GBP, USD or CAD figure. Pick a currency at the top of any page." },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4 rounded-[var(--radius-card)] border hairline bg-white p-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-verified-50 text-verified-700">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold text-ink-950">{title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-ink-600">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      {/* ── Guides ───────────────────────────────────────────── */}
      <Section tone="white" className="border-t hairline">
        <Container>
          <SectionHeader eyebrow="Buyer guides" title="Know what to check" action={<ButtonLink href="/guides" variant="secondary">All guides</ButtonLink>} />
          <ul className="grid gap-6 md:grid-cols-3">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={guidePath(g.slug)} className="group flex h-full flex-col rounded-[var(--radius-card)] border hairline bg-paper p-6 transition-colors hover:border-ink-950">
                  <span className="t-eyebrow text-ink-600">{g.category}</span>
                  <span className="mt-4 font-display text-[1.6rem] leading-tight text-ink-950">{g.title}</span>
                  <span className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-600">{g.shortAnswer}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-verified-700">
                    Read the guide <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
    </>
  );
}
