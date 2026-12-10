import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince, formatNgn } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { REASON_LABEL, SUBMISSION_STATUS } from "@/lib/deals";

export const metadata = pageMetadata({ title: "Sell submissions", description: "Staff.", path: "/command-center/submissions", noindex: true });

const FILTERS = [
  ["open", "To review"],
  ["converted", "Became deals"],
  ["declined", "Declined"],
  ["spam", "Spam"],
] as const;

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show = "open" } = await searchParams;
  const sb = await supabaseServer();
  let q = sb.from("sell_submissions").select("id, ref, name, city, address, property_type, reason, asking_price_ngn, timeline, status, created_at, is_sample, sell_submission_photos(count)");
  q = show === "open" ? q.in("status", ["new", "reviewing"]) : q.eq("status", show);
  const { data } = await q.order("created_at", { ascending: show !== "open" ? false : true }).limit(200);
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Sell to Therizo submissions</h1>
      <p className="mt-1 text-ink-700">Owners who want to sell to us. Oldest first. Seller details are private: only staff see them.</p>
      <nav aria-label="Filter" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={`?show=${k}`} aria-current={show === k ? "page" : undefined}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", show === k ? "border-ink-950 bg-ink-950 text-paper" : "border-stone-300 text-ink-800 hover:bg-stone-100")}>{l}</Link>
        ))}
      </nav>
      {!data?.length ? <p className="mt-8 text-ink-700">Nothing here.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr>
              <th className="p-3 font-semibold">Property</th><th className="p-3 font-semibold">Seller</th><th className="p-3 font-semibold">Reason</th>
              <th className="p-3 font-semibold">Asking</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold">Received</th>
            </tr></thead>
            <tbody className="divide-y divide-stone-200">
              {data.map((s) => {
                const photos = (s.sell_submission_photos as { count: number }[])[0]?.count ?? 0;
                const days = daysSince(s.created_at);
                return (
                  <tr key={s.id} className="hover:bg-stone-100/60">
                    <td className="p-3">
                      <Link href={`/command-center/submissions/${s.id}`} className="font-semibold text-ink-950 hover:underline">{s.property_type}</Link>
                      <span className="block text-xs text-ink-600">{s.ref} · {s.address} · {photos} photo{photos === 1 ? "" : "s"}{s.is_sample ? " · SAMPLE" : ""}</span>
                    </td>
                    <td className="p-3 text-ink-800">{s.name}</td>
                    <td className="p-3 text-ink-800">{REASON_LABEL[s.reason] ?? s.reason}</td>
                    <td className="p-3 text-ink-800">{s.asking_price_ngn ? formatNgn(s.asking_price_ngn) : "Wants an offer"}</td>
                    <td className="p-3 text-ink-800">{SUBMISSION_STATUS[s.status]}</td>
                    <td className="p-3 text-ink-700">{days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} ago`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
