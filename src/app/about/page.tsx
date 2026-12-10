import { Container, PageHero, Section, SectionHeader } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SITE, addressLine } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About Therizo",
  description: "Therizo is Nigeria's verified-only property platform, run by Therizo Property Development Ltd from Abuja.",
  path: "/about",
  image: "/og/og-team.jpg",
});

// Leadership confirmed by the owner (2026-12-10); the rest carried over from the previous site's Team page.
const TEAM = [
  { name: SITE.founder.name, role: SITE.founder.role, bio: "Viktor founded Therizo and leads its strategy, capital deployment and key relationships. His background spans cybersecurity, real estate, law, and oil and gas, and he personally oversees high-value transactions and development opportunities." },
  { name: SITE.ceo.name, role: SITE.ceo.role, bio: "A mathematician and accounting professional, Adebayo runs Therizo day to day: operations, finance and administration. He makes sure every transaction meets high standards of accountability and transparency." },
  { name: "Kelly Amiwero", role: "Vice President, Operations", bio: "Kelly oversees operations across the FCT and the Northern Region, coordinating deal execution and operational standards, with deep knowledge of the Abuja property landscape." },
  { name: "Aisha Collins A.", role: "Vice President, Emerging Markets and High-Volume Properties", bio: "Aisha leads expansion into Nigeria's growth corridors across the FCT, the Middle Belt, Ibadan and Port Harcourt, across residential, commercial and agricultural property." },
];

const initials = (n: string) => n.split(" ").slice(0, 2).map((p) => p[0]).join("");

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About Therizo" title="We built the property site we wished existed." intro={SITE.description}>
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "About", path: "/about" }]} />
      </PageHero>
      <Section>
        <Container className="grid gap-12 lg:grid-cols-2">
          <div className="prose-therizo">
            <h2 className="mt-0!">Why verified-only</h2>
            <p>Every Nigerian buyer knows someone who paid for land that turned out to belong to someone else, or a house sold twice. For diaspora buyers the fear is sharper: you can&apos;t easily check from London or Houston.</p>
            <p>So we flipped the usual model. Instead of listing everything and leaving buyers to sort out the fakes, we check every property first: the title at the registry, the survey, the lister&apos;s identity and the property itself. Only then does it go live.</p>
            <h2>How Therizo makes money</h2>
            <p>Listers pay for verification and listing plans. We also buy some properties through Sell to Therizo, renovate them and resell them as Therizo Owned. Buyers never pay us, and purchase money always goes directly between buyer and seller.</p>
          </div>
          <div className="self-start rounded-[var(--radius-card)] bg-ink-950 p-8 text-ink-200 sm:p-10">
            <p className="t-eyebrow text-brass-500">The company</p>
            <dl className="mt-6 space-y-5 text-[0.9375rem]">
              <div><dt className="text-ink-400">Legal name</dt><dd className="mt-1 text-paper">{SITE.legalName}</dd></div>
              <div><dt className="text-ink-400">Registration</dt><dd className="mt-1 text-paper">RC {SITE.rcNumber} (Corporate Affairs Commission), incorporated 12 January 2026</dd></div>
              <div><dt className="text-ink-400">Head office</dt><dd className="mt-1 text-paper">{addressLine()}</dd></div>
              <div><dt className="text-ink-400">Coverage</dt><dd className="mt-1 text-paper">Abuja (live), then Lagos and Port Harcourt</dd></div>
              <div><dt className="text-ink-400">Contact</dt><dd className="mt-1 text-paper">{SITE.phone} · {SITE.email}</dd></div>
            </dl>
          </div>
        </Container>
      </Section>
      <Section tone="stone" id="team">
        <Container>
          <SectionHeader eyebrow="Leadership" title="The team" />
          <ul className="grid gap-6 sm:grid-cols-2">
            {TEAM.map((p) => (
              <li key={p.name} className="flex gap-5 rounded-[var(--radius-card)] bg-white p-7 ring-1 ring-stone-200">
                <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink-950 font-display text-xl text-paper">{initials(p.name)}</span>
                <div>
                  <h3 className="text-lg font-bold text-ink-950">{p.name}</h3>
                  <p className="text-sm font-medium text-verified-700">{p.role}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-700">{p.bio}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href="/contact">Contact us</ButtonLink>
            <ButtonLink href="/press" variant="secondary">Press</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
