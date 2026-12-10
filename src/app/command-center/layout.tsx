import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/layout";
import { requireStaff } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/config";

const NAV = [
  { href: "/command-center", label: "Overview" },
  { href: "/command-center/verification", label: "Verification queue" },
  { href: "/command-center/submissions", label: "Sell submissions" },
  { href: "/command-center/deals", label: "Deals" },
  { href: "/command-center/plans", label: "Plans and prices" },
];

/** Staff only: every page and action below also checks is_staff() in the database. */
export default async function CommandCenterLayout({ children }: { children: ReactNode }) {
  if (!supabaseConfigured()) {
    return <Container className="py-14" size="narrow"><h1 className="font-display text-4xl text-ink-950">Command Center</h1><p className="mt-3 text-ink-700">Not connected to the database in this preview build.</p></Container>;
  }
  await requireStaff();
  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <p className="font-display text-2xl text-ink-950">Command Center</p>
        <nav aria-label="Command Center" className="flex gap-1 overflow-x-auto">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-[9px] px-3 py-2 text-sm font-medium text-ink-800 hover:bg-stone-100">{n.label}</Link>)}
        </nav>
      </div>
      <div className="pt-8">{children}</div>
    </Container>
  );
}
