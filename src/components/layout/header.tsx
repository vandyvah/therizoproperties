import Link from "next/link";
import { MAIN_NAV, whatsappLink } from "@/lib/site";
import { TherizoMark, WhatsAppIcon } from "@/components/icons";
import { CurrencySwitcher } from "@/components/currency";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3" aria-label="Therizo Properties, home">
      <TherizoMark onDark={onDark} className="h-10 w-auto shrink-0 sm:h-11" />
      <span aria-hidden className="h-9 w-px bg-brass-500/70 sm:h-10" />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[1.55rem] tracking-[0.09em] sm:text-[1.7rem] ${onDark ? "text-paper" : "text-ink-950"}`}>THERIZO</span>
        <span className={`mt-1 text-[0.55rem] font-semibold tracking-[0.5em] ${onDark ? "text-brass-500" : "text-brass-700"}`}>PROPERTIES</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-paper/88 backdrop-blur-md supports-[backdrop-filter]:bg-paper/75">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-md focus:bg-ink-950 focus:px-3 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5 sm:h-[72px] sm:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <CurrencySwitcher className="hidden sm:inline-flex" />
          <Link href="/account" className="hidden h-9 items-center rounded-full px-3 text-xs font-semibold text-ink-900 transition-colors hover:bg-stone-100 md:inline-flex">
            Sign in
          </Link>
          <a
            href={whatsappLink("Hello Therizo, I have a question about a property.")}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-9 items-center gap-2 rounded-full bg-verified-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-verified-800 md:inline-flex"
          >
            <WhatsAppIcon className="size-4" />
            WhatsApp
          </a>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
