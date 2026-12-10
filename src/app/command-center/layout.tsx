import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/layout";
import { requireStaff } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

const NAV = [
  { href: "/command-center", label: "Overview" },
  { href: "/command-center/verification", label: "Verification" },
  { href: "/command-center/inbox", label: "Inbox" },
  { href: "/command-center/submissions", label: "Sell submissions" },
  { href: "/command-center/deals", label: "Deals" },
  { href: "/command-center/sonar", label: "Sonar" },
  { href: "/command-center/suppliers", label: "Suppliers" },
  { href: "/command-center/plans", label: "Plans" },
  { href: "/command-center/settings", label: "Settings" },
  { href: "/command-center/audit", label: "Audit log" },
];

/** Staff only: every page and action below also checks is_staff() in the database. */
export default async function CommandCenterLayout({ children }: { children: ReactNode }) {
  if (!supabaseConfigured()) {
    return <Container className="py-14" size="narrow"><h1 className="font-display text-4xl text-ink-950">Command Center</h1><p className="mt-3 text-ink-700">Not connected to the database in this preview build.</p></Container>;
  }
  await requireStaff();
  const sb = await supabaseServer();
  const { data: paused } = await sb.from("settings").select("value").eq("key", "outreach_paused").maybeSingle();
  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <p className="font-display text-2xl text-ink-950">Command Center</p>
        <nav aria-label="Command Center" className="flex gap-1 overflow-x-auto">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-[9px] px-3 py-2 text-sm font-medium text-ink-800 hover:bg-stone-100">{n.label}</Link>)}
        </nav>
      </div>
      {paused?.value === true && (
        <p role="status" className="mt-4 rounded-[9px] border border-danger-100 bg-danger-50 px-4 py-2 text-sm font-medium text-danger-700">
          All outreach is paused. Nothing is being sent. <Link href="/command-center/settings" className="underline underline-offset-4">Settings</Link>
        </p>
      )}
      <div className="pt-8">{children}</div>
    </Container>
  );
}
