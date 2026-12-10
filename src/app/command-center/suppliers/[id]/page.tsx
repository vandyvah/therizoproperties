import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { DISTRIBUTOR_LABEL, LEAD_STAGE, scoreTone } from "@/lib/sonar-labels";
import { landedCost, type SubScore } from "@/lib/sonar-score";
import { StaffForm } from "@/components/command-center/staff-form";
import { OutreachComposer } from "@/components/command-center/outreach-composer";
import { OutreachLog, RepliesLog } from "@/components/command-center/outreach-log";
import { Field, Select } from "@/components/ui/form";
import { setLeadStage } from "@/app/command-center/sonar-actions";

export const metadata = pageMetadata({ title: "Supplier", description: "Staff.", path: "/command-center/suppliers", noindex: true });

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: s } = await sb.from("supplier_leads").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const [{ data: rate }, { data: messages }, { data: replies }] = await Promise.all([
    sb.from("duty_rates").select("duty_pct, vat_pct, levies_pct, clearing_pct, is_sample").eq("category", s.category).maybeSingle(),
    sb.from("outreach_messages").select("id, channel, recipient, subject, body, status, drafted_by, sent_at, created_at, error").eq("supplier_lead_id", id).order("created_at", { ascending: false }),
    sb.from("outreach_replies").select("id, channel, from_contact, body, classification, received_at").eq("supplier_lead_id", id).order("received_at", { ascending: false }),
  ]);
  const lc = s.fob_price_usd && rate ? landedCost(Number(s.fob_price_usd), Number(s.freight_usd ?? 0), rate) : null;
  const subs = (s.subscores ?? []) as SubScore[];
  return (
    <div>
      <p className="text-sm"><Link className="text-verified-700 underline underline-offset-4" href="/command-center/suppliers">← Supplier opportunities</Link></p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink-950 sm:text-4xl">{s.maker}</h1>
          <p className="mt-1 text-sm text-ink-600">{s.ref} · {s.category}{s.country ? ` · ${s.country}` : ""} · {LEAD_STAGE[s.stage]}{s.is_sample ? " · SAMPLE" : ""}</p>
        </div>
        <span className={cn("rounded-full border px-4 py-1.5 font-display text-2xl", scoreTone(s.score))}>{s.score}</span>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-8">
          <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 className="font-display text-xl text-ink-950">Evidence</h2>
            <p className="mt-2 text-sm text-ink-800">{DISTRIBUTOR_LABEL[s.distributor_status]}. {s.products}</p>
            {s.website && <p className="mt-2 text-sm"><a className="text-verified-700 underline" href={s.website} target="_blank" rel="noopener noreferrer nofollow">{s.website}</a></p>}
            <ul className="mt-2 list-disc pl-5 text-sm">{(s.evidence_urls as string[]).map((u) => <li key={u}><a className="break-all underline" href={u} target="_blank" rel="noopener noreferrer nofollow">{u}</a></li>)}</ul>
            <table className="mt-4 w-full text-left text-sm"><tbody className="divide-y divide-stone-200">
              {subs.map((x) => <tr key={x.key}><th scope="row" className="py-2 pr-3 font-semibold">{x.label}</th><td className="py-2 pr-3 tabular-nums">{x.points}/{x.max}</td><td className="py-2 text-ink-700">{x.reason}</td></tr>)}
            </tbody></table>
          </section>
          {lc && (
            <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
              <h2 className="font-display text-xl text-ink-950">Landed cost (estimate)</h2>
              <dl className="mt-3 grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
                {([["Factory (FOB)", Number(s.fob_price_usd)], ["Freight", Number(s.freight_usd ?? 0)], ["CIF", lc.cif], ["Duty", lc.duty], ["Levies", lc.levies], ["VAT", lc.vat], ["Clearing", lc.clearing], ["Total", lc.total]] as const).map(([k, v]) => (
                  <div key={k}><dt className="text-ink-600">{k}</dt><dd className="font-medium tabular-nums">${v.toLocaleString("en-US")}</dd></div>
                ))}
              </dl>
              {rate?.is_sample && <p className="mt-2 text-xs text-danger-700">Uses SAMPLE duty rates: check the tariff first.</p>}
            </section>
          )}
          <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 className="font-display text-xl text-ink-950">Write to them</h2>
            <p className="mt-1 text-sm text-ink-700">Only to the address on their own site{s.contact_source_url ? <> (<a className="underline" href={s.contact_source_url} target="_blank" rel="noopener noreferrer nofollow">source</a>)</> : null}.</p>
            <div className="mt-4">{s.stage === "opted_out" ? <p className="text-sm text-ink-700">Opted out; no more messages.</p> : <OutreachComposer kind="supplier" leadId={s.id} channels={s.contact_email ? ["email"] : []} aiReady={false} />}</div>
            <OutreachLog kind="supplier" leadId={s.id} messages={messages ?? []} />
          </section>
          <RepliesLog kind="supplier" leadId={s.id} replies={replies ?? []} channels={s.contact_email ? ["email"] : []} defaultFrom={s.contact_email ?? ""} />
        </div>
        <aside className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5 self-start">
          <h2 className="font-display text-xl text-ink-950">Stage</h2>
          {s.stage !== "opted_out" && (
            <StaffForm action={setLeadStage.bind(null, "supplier", s.id)} submitLabel="Save" variant="secondary" className="mt-3">
              <Field label="Set to" htmlFor="ss"><Select id="ss" name="stage" defaultValue={["new", "reviewing", "rejected"].includes(s.stage) ? s.stage : "reviewing"}><option value="new">New</option><option value="reviewing">Reviewing</option><option value="rejected">Rejected</option></Select></Field>
              <input type="hidden" name="reason" value="Not a fit" />
            </StaffForm>
          )}
        </aside>
      </div>
    </div>
  );
}
