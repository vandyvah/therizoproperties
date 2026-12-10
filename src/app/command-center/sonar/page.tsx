import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince, formatNgn } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { LEAD_STAGE, OPEN_LEAD_STAGES, scoreTone } from "@/lib/sonar-labels";
import { buttonClass } from "@/components/ui/button";

export const metadata = pageMetadata({ title: "Sonar", description: "Staff.", path: "/command-center/sonar", noindex: true });

const FILTERS = [["open", "Open"], ["new", "New"], ["contacted", "Contacted"], ["replied", "Replied"], ["consent_sent", "Consent sent"], ["consented", "Consented"], ["moved_to_deals", "Moved to deals"], ["rejected", "Rejected"], ["opted_out", "Opted out"]] as const;

export default async function SonarPage({ searchParams }: { searchParams: Promise<{ stage?: string; min?: string }> }) {
  const { stage = "open", min } = await searchParams;
  const sb = await supabaseServer();
  const { data: t } = await sb.from("settings").select("value").eq("key", "sonar_score_threshold").maybeSingle();
  const minScore = min !== undefined ? Number(min) || 0 : Number(t?.value ?? 60);
  let q = sb.from("property_leads").select("id, ref, title, city_slug, price_ngn, est_market_ngn, score, stage, found_at, source_url, contact_email, contact_phone, duplicate_of, is_sample, areas(name)");
  q = stage === "open" ? q.in("stage", OPEN_LEAD_STAGES) : q.eq("stage", stage);
  if (minScore > 0) q = q.gte("score", minScore);
  const { data } = await q.order("score", { ascending: false }).order("found_at", { ascending: false }).limit(300);
  const { data: runs } = await sb.from("sonar_runs").select("started_at, leads_created").order("started_at", { ascending: false }).limit(1);
  const link = (p: Record<string, string>) => `?${new URLSearchParams({ stage, min: String(minScore), ...p })}`;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink-950">Sonar: property leads</h1>
          <p className="mt-1 max-w-2xl text-ink-700">Distressed and below-market properties found in public sources, researched in chat and loaded here. Highest score first. Nothing is published without the owner&apos;s consent and full verification.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/command-center/sonar/load" className={buttonClass("primary", "sm")}>Load research</Link>
          <Link href="/command-center/sonar/sources" className={buttonClass("secondary", "sm")}>Sources and runs</Link>
        </div>
      </div>
      <nav aria-label="Stage" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={link({ stage: k })} aria-current={stage === k ? "page" : undefined}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", stage === k ? "border-ink-950 bg-ink-950 text-paper" : "border-stone-300 text-ink-800 hover:bg-stone-100")}>{l}</Link>
        ))}
      </nav>
      <p className="mt-3 text-sm text-ink-700">
        Showing score {minScore}+.{" "}
        {minScore > 0 ? <Link className="text-verified-700 underline underline-offset-4" href={link({ min: "0" })}>Show all scores</Link> : <Link className="text-verified-700 underline underline-offset-4" href={link({ min: String(t?.value ?? 60) })}>Use the threshold</Link>}
        {runs?.[0] && <> · Last load {new Date(runs[0].started_at).toLocaleDateString("en-GB")} ({runs[0].leads_created} new)</>}
      </p>
      {!data?.length ? <p className="mt-8 text-ink-700">No leads here yet. Research is done in chat and loaded with “Load research”.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr>
              <th className="p-3 font-semibold">Score</th><th className="p-3 font-semibold">Property</th><th className="p-3 font-semibold">Price</th>
              <th className="p-3 font-semibold">Contact</th><th className="p-3 font-semibold">Stage</th><th className="p-3 font-semibold">Found</th>
            </tr></thead>
            <tbody className="divide-y divide-stone-200">
              {data.map((l) => {
                const area = (Array.isArray(l.areas) ? l.areas[0] : l.areas) as { name: string } | null;
                const d = daysSince(l.found_at);
                const discount = l.price_ngn && l.est_market_ngn ? Math.round((1 - l.price_ngn / l.est_market_ngn) * 100) : null;
                return (
                  <tr key={l.id} className="hover:bg-stone-100/60">
                    <td className="p-3"><span className={cn("inline-block min-w-10 rounded-full border px-2 py-0.5 text-center font-semibold", scoreTone(l.score))}>{l.score}</span></td>
                    <td className="p-3">
                      <Link href={`/command-center/sonar/${l.id}`} className="font-semibold text-ink-950 hover:underline">{l.title}</Link>
                      <span className="block text-xs text-ink-600">{l.ref} · {[area?.name, l.city_slug].filter(Boolean).join(", ") || "Location unknown"}{l.duplicate_of ? " · same contact as another lead" : ""}{l.is_sample ? " · SAMPLE" : ""}</span>
                    </td>
                    <td className="p-3 text-ink-800">{l.price_ngn ? formatNgn(l.price_ngn) : "—"}{discount !== null && discount > 0 && <span className="block text-xs text-verified-800">{discount}% below estimate</span>}</td>
                    <td className="p-3 text-ink-800">{l.contact_email || l.contact_phone ? "Published" : "None"}</td>
                    <td className="p-3 text-ink-800">{LEAD_STAGE[l.stage]}</td>
                    <td className="p-3 text-ink-700">{d === 0 ? "Today" : `${d}d ago`}</td>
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
