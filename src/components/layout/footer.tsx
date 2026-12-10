import Link from "next/link";
import { SITE, addressLine, whatsappLink } from "@/lib/site";
import { CITIES } from "@/data/places";
import { cityPath } from "@/lib/urls";
import { Logo } from "./header";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Find a property",
    links: [
      { href: "/properties", label: "All verified properties" },
      ...CITIES.map((c) => ({ href: cityPath(c.slug), label: `${c.name}${c.status === "coming-soon" ? " (soon)" : ""}` })),
      { href: "/therizo-owned", label: "Therizo Owned" },
      { href: "/areas", label: "Area guides" },
    ],
  },
  {
    title: "Sell or list",
    links: [
      { href: "/list-your-property", label: "List your property" },
      { href: "/sell-to-therizo", label: "Sell to Therizo" },
      { href: "/how-we-verify", label: "How we verify" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/guides", label: "Buyer guides" },
      { href: "/reports", label: "Price reports" },
      { href: "/diaspora", label: "Buying from abroad" },
      { href: "/tools/roi-calculator", label: "ROI calculator" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Therizo",
    links: [
      { href: "/about", label: "About" },
      { href: "/press", label: "Press" },
      { href: "/contact", label: "Contact" },
      { href: "/report-fraud", label: "Report fraud" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-ink-950 text-ink-200">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo onDark />
            <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-ink-200">{SITE.tagline} Title-checked, inspected and identity-matched before any listing goes live.</p>
            {/* NAP block: must match the Google Business Profile exactly. */}
            <address className="mt-7 space-y-1.5 text-sm not-italic leading-relaxed">
              <p className="font-semibold text-paper">{SITE.legalName}</p>
              <p>{addressLine()}</p>
              <p>
                <a href={`tel:${SITE.phoneE164}`} className="hover:text-paper">{SITE.phone}</a>
                {" · "}
                <a href={`mailto:${SITE.email}`} className="hover:text-paper">{SITE.email}</a>
              </p>
              <p>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-paper">WhatsApp {SITE.phone}</a>
              </p>
            </address>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="t-eyebrow mb-4 text-brass-500">{col.title}</h2>
                <ul className="space-y-2.5 text-[0.9375rem]">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="transition-colors hover:text-paper">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs leading-relaxed text-ink-400 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl">
            Therizo charges listers for verification and listing plans and sells properties it owns. Purchases are agreed and paid offline between buyer and seller; Therizo never holds purchase money. See our <Link href="/terms" className="underline underline-offset-2 hover:text-paper">Terms</Link>.
          </p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-paper">Privacy</Link>
            <Link href="/terms" className="hover:text-paper">Terms</Link>
            <span>© {new Date().getFullYear()} {SITE.legalName} · RC {SITE.rcNumber}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
