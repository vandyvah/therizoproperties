import Link from "next/link";
import { StatusPill } from "@/components/account/status-pill";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince, formatNgn, one } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Verification queue", description: "Staff.", path: "/command-center/verification", noindex: true });

export default async function QueuePage() {
  const sb = await supabaseServer();
  const { data } = await sb
    .from("listings")
    .select("id, title, status, price_ngn, submitted_at, areas(name), entitlements(kind, used_at)")
    .in("status", ["submitted", "in_verification", "approved"])
    .order("submitted_at", { ascending: true });
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Verification queue</h1>
      <p className="mt-1 text-ink-700">Oldest first. A listing can be verified once its fee is paid (or the fee is waived with a reason).</p>
      {!data?.length ? <p className="mt-8 text-ink-700">Nothing waiting.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr><th className="p-3 font-semibold">Listing</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold">Fee</th><th className="p-3 font-semibold">Waiting</th></tr></thead>
            <tbody className="divide-y divide-stone-200">
              {data.map((l) => {
                const ents = l.entitlements as { kind: string; used_at: string | null }[];
                const feePaid = ents.some((e) => e.kind === "verification");
                const days = daysSince(l.submitted_at);
                return (
                  <tr key={l.id} className="hover:bg-stone-100/60">
                    <td className="p-3"><Link href={`/command-center/verification/${l.id}`} className="font-semibold text-ink-950 hover:underline">{l.title}</Link><span className="block text-xs text-ink-600">{one(l.areas as { name: string }[] | null)?.name} · {formatNgn(l.price_ngn)}</span></td>
                    <td className="p-3"><StatusPill status={l.status} /></td>
                    <td className="p-3">{feePaid ? <span className="text-verified-800">Paid</span> : <span className="text-brass-700">Not paid</span>}</td>
                    <td className="p-3 text-ink-700">{days} day{days === 1 ? "" : "s"}</td>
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
