import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { INBOX_KIND, INBOX_STATUS, REPORT_REASON } from "@/lib/sonar-labels";

export const metadata = pageMetadata({ title: "Inbox", description: "Staff.", path: "/command-center/inbox", noindex: true });

const KINDS = ["all", "enquiry", "inspection", "listing_report", "fraud_report", "contact", "materials"] as const;

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ kind?: string; show?: string }> }) {
  const { kind = "all", show = "open" } = await searchParams;
  const sb = await supabaseServer();
  let q = sb.from("inbox_items").select("id, ref, kind, name, email, topic, body, status, created_at, is_sample, listings(title)");
  if (kind !== "all") q = q.eq("kind", kind);
  q = show === "closed" ? q.eq("status", "closed") : q.neq("status", "closed");
  const { data } = await q.order("created_at", { ascending: show !== "closed" }).limit(300);
  const { data: counts } = await sb.from("inbox_items").select("kind").neq("status", "closed").limit(5000);
  const open = (k: string) => (counts ?? []).filter((c) => k === "all" || c.kind === k).length;
  const link = (p: Record<string, string>) => `?${new URLSearchParams({ kind, show, ...p })}`;
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Inbox</h1>
      <p className="mt-1 text-ink-700">Everything people send through the site. Oldest open item first. Reports need a written decision before they close.</p>
      <nav aria-label="Type" className="mt-6 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Link key={k} href={link({ kind: k })} aria-current={kind === k ? "page" : undefined}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", kind === k ? "border-ink-950 bg-ink-950 text-paper" : "border-stone-300 text-ink-800 hover:bg-stone-100")}>
            {k === "all" ? "All" : INBOX_KIND[k]} <span className="opacity-70">({open(k)})</span>
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-sm"><Link className="text-verified-700 underline underline-offset-4" href={link({ show: show === "closed" ? "open" : "closed" })}>{show === "closed" ? "Show open items" : "Show closed items"}</Link></p>
      {!data?.length ? <p className="mt-8 text-ink-700">Nothing here.</p> : (
        <ul className="mt-6 divide-y divide-stone-200 rounded-[var(--radius-card)] border border-stone-200 bg-white">
          {data.map((i) => {
            const listing = (Array.isArray(i.listings) ? i.listings[0] : i.listings) as { title: string } | null;
            const d = daysSince(i.created_at);
            return (
              <li key={i.id} className="p-4 hover:bg-stone-100/60">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/command-center/inbox/${i.id}`} className="font-semibold text-ink-950 hover:underline">
                    {INBOX_KIND[i.kind]?.replace(/s$/, "")}{listing ? `: ${listing.title}` : i.kind === "listing_report" && i.topic ? `: ${REPORT_REASON[i.topic] ?? i.topic}` : ""}
                  </Link>
                  <span className="text-xs text-ink-600">{i.ref} · {INBOX_STATUS[i.status]} · {d === 0 ? "today" : `${d} day${d === 1 ? "" : "s"} ago`}{i.is_sample ? " · SAMPLE" : ""}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-ink-800">{i.name ? `${i.name}: ` : ""}{i.body}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
