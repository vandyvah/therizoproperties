import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { DISTRIBUTOR_LABEL, LEAD_STAGE, scoreTone } from "@/lib/sonar-labels";
import { landedCost } from "@/lib/sonar-score";
import { buttonClass } from "@/components/ui/button";

export const metadata = pageMetadata({ title: "Supplier opportunities", description: "Staff.", path: "/command-center/suppliers", noindex: true });

export default async function SuppliersPage() {
  const sb = await supabaseServer();
  const [{ data }, { data: rates }] = await Promise.all([
    sb.from("supplier_leads").select("id, ref, maker, country, category, distributor_status, score, stage, fob_price_usd, freight_usd, is_sample").order("score", { ascending: false }).limit(300),
    sb.from("duty_rates").select("category, duty_pct, vat_pct, levies_pct, clearing_pct, is_sample"),
  ]);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink-950">Supplier opportunities</h1>
          <p className="mt-1 max-w-2xl text-ink-700">Building-technology makers with no (or a weak) Nigerian distributor, from their own “where to buy” pages. Separate from the property pipeline.</p>
        </div>
        <Link href="/command-center/sonar/load" className={buttonClass("secondary", "sm")}>Load research</Link>
      </div>
      {!data?.length ? <p className="mt-8 text-ink-700">None yet.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr>
              <th className="p-3 font-semibold">Score</th><th className="p-3 font-semibold">Maker</th><th className="p-3 font-semibold">Distributor</th><th className="p-3 font-semibold">Landed (est.)</th><th className="p-3 font-semibold">Stage</th>
            </tr></thead>
            <tbody className="divide-y divide-stone-200">
              {data.map((s) => {
                const r = rates?.find((x) => x.category === s.category);
                const lc = s.fob_price_usd && r ? landedCost(Number(s.fob_price_usd), Number(s.freight_usd ?? 0), r) : null;
                return (
                  <tr key={s.id} className="hover:bg-stone-100/60">
                    <td className="p-3"><span className={cn("inline-block min-w-10 rounded-full border px-2 py-0.5 text-center font-semibold", scoreTone(s.score))}>{s.score}</span></td>
                    <td className="p-3"><Link href={`/command-center/suppliers/${s.id}`} className="font-semibold text-ink-950 hover:underline">{s.maker}</Link><span className="block text-xs text-ink-600">{s.ref} · {s.category}{s.country ? ` · ${s.country}` : ""}{s.is_sample ? " · SAMPLE" : ""}</span></td>
                    <td className="p-3 text-ink-800">{DISTRIBUTOR_LABEL[s.distributor_status]}</td>
                    <td className="p-3 text-ink-800">{lc ? `$${lc.total.toLocaleString("en-US")} (${lc.multiple}×)${r?.is_sample ? " · sample duty" : ""}` : "—"}</td>
                    <td className="p-3 text-ink-800">{LEAD_STAGE[s.stage]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <h2 className="mt-12 font-display text-2xl text-ink-950">Duty rates used</h2>
      <p className="mt-1 text-sm text-ink-700">Rates marked sample must be checked against the current Nigeria Customs tariff before any price is quoted.</p>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {(rates ?? []).map((r) => <li key={r.category} className="rounded-[9px] border border-stone-200 bg-white px-3 py-2">{r.category}: duty {r.duty_pct}%, levies {r.levies_pct}%, VAT {r.vat_pct}%, clearing {r.clearing_pct}%{r.is_sample ? " · SAMPLE" : ""}</li>)}
      </ul>
    </div>
  );
}
