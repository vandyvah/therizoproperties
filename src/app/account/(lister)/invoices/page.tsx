import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNgn } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata({ title: "Invoices", description: "Your Therizo invoices.", path: "/account/invoices", noindex: true });

export default async function InvoicesPage() {
  const user = await requireUser("/account/invoices");
  const sb = await supabaseServer();
  const { data } = await sb.from("invoices").select("number, total_ngn, issued_at, orders(reference, listings(title), order_lines(plan_code))").eq("user_id", user.id).order("issued_at", { ascending: false });
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Invoices</h1>
      {!data?.length ? (
        <p className="mt-6 text-ink-700">No payments yet.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr><th className="p-3 font-semibold">Invoice</th><th className="p-3 font-semibold">Date</th><th className="p-3 font-semibold">For</th><th className="p-3 text-right font-semibold">Total</th></tr></thead>
            <tbody className="divide-y divide-stone-200">
              {data.map((i) => {
                const o = i.orders as unknown as { reference: string; listings: { title: string } | null; order_lines: { plan_code: string }[] };
                return (
                  <tr key={i.number}>
                    <td className="p-3 font-semibold text-ink-950">{i.number}</td>
                    <td className="p-3 text-ink-700">{new Date(i.issued_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="p-3 text-ink-700">{o.listings?.title ?? "—"}<span className="block text-xs text-ink-600">{o.order_lines.map((l) => l.plan_code).join(", ")}</span></td>
                    <td className="p-3 text-right font-semibold text-ink-950">{formatNgn(i.total_ngn)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-ink-600">{SITE.legalName}. Need a stamped copy for your records? Email hello@therizoproperties.com with the invoice number.</p>
    </div>
  );
}
