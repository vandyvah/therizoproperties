import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/layout";
import { getProfile, isStaff, requireUser } from "@/lib/auth";
import { signOut } from "@/app/account/actions";

const NAV = [
  { href: "/account", label: "My listings" },
  { href: "/account/listings/new", label: "Add a property" },
  { href: "/account/invoices", label: "Invoices" },
  { href: "/account/verify-phone", label: "Phone number" },
];

/** Every page in here needs a signed-in user; each page and action checks again itself. */
export default async function ListerLayout({ children }: { children: ReactNode }) {
  await requireUser();
  const [profile, staff] = await Promise.all([getProfile(), isStaff()]);
  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="lg:w-56 lg:shrink-0">
          <p className="text-sm text-ink-600">Signed in as</p>
          <p className="truncate font-semibold text-ink-950">{profile?.full_name ?? profile?.email}</p>
          <nav aria-label="Account" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-[9px] px-3 py-2 text-sm font-medium text-ink-800 hover:bg-stone-100">{n.label}</Link>
            ))}
            {staff && <Link href="/command-center" className="whitespace-nowrap rounded-[9px] px-3 py-2 text-sm font-medium text-verified-700 hover:bg-stone-100">Command Center</Link>}
          </nav>
          <form action={signOut} className="mt-3">
            <button className="px-3 text-sm text-ink-600 underline-offset-4 hover:underline">Sign out</button>
          </form>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </Container>
  );
}
