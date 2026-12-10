import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNgn } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { aiConfigured } from "@/lib/llm";
import { LEAD_STAGE, scoreTone } from "@/lib/sonar-labels";
import type { SubScore } from "@/lib/sonar-score";
import { StaffForm } from "@/components/command-center/staff-form";
import { OutreachComposer } from "@/components/command-center/outreach-composer";
import { ConsentLinkMaker } from "@/components/command-center/consent-link";
import { OutreachLog, RepliesLog } from "@/components/command-center/outreach-log";
import { Field, Input, Select } from "@/components/ui/form";
import { moveLeadToDeals, revokeConsentLink, setLeadStage, summariseLead } from "@/app/command-center/sonar-actions";

export const metadata = pageMetadata({ title: "Sonar lead", description: "Staff.", path: "/command-center/sonar", noindex: true });

const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: l } = await sb.from("property_leads").select("*, areas(name, slug)").eq("id", id).maybeSingle();
  if (!l) notFound();
  const area = (Array.isArray(l.areas) ? l.areas[0] : l.areas) as { name: string } | null;
  const [{ data: messages }, { data: replies }, { data: consents }, { data: sameContact }, { data: similar }] = await Promise.all([
    sb.from("outreach_messages").select("id, channel, recipient, subject, body, status, drafted_by, sent_at, created_at, error").eq("property_lead_id", id).order("created_at", { ascending: false }),
    sb.from("outreach_replies").select("id, channel, from_contact, body, classification, received_at").eq("property_lead_id", id).order("received_at", { ascending: false }),
    sb.from("consent_requests").select("id, created_at, expires_at, opened_at, completed_at, revoked_at, signer_name, listing_id").eq("property_lead_id", id).order("created_at", { ascending: false }),
    l.duplicate_of ? sb.from("property_leads").select("id, ref, title").eq("id", l.duplicate_of) : Promise.resolve({ data: [] as { id: string; ref: string; title: string }[] }),
    l.area_id && l.price_ngn
      ? sb.from("listings").select("id, title, price_ngn, status").eq("area_id", l.area_id).gte("price_ngn", Math.round(l.price_ngn * 0.85)).lte("price_ngn", Math.round(l.price_ngn * 1.15)).limit(5)
      : Promise.resolve({ data: [] as { id: string; title: string; price_ngn: number; status: string }[] }),
  ]);
  const subs = (l.subscores ?? []) as SubScore[];
  const channels = [...(l.contact_email ? ["email" as const] : []), ...(l.contact_phone ? ["sms" as const, "whatsapp" as const] : [])];
  const closed = ["opted_out", "rejected", "moved_to_deals"].includes(l.stage);

  return (
    <div>
      <p className="text-sm"><Link className="text-verified-700 underline underline-offset-4" href="/command-center/sonar">← Sonar</Link></p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink-950 sm:text-4xl">{l.title}</h1>
          <p className="mt-1 text-sm text-ink-600">{l.ref} · {LEAD_STAGE[l.stage]} · found {when(l.found_at)}{l.is_sample ? " · SAMPLE" : ""}</p>
        </div>
        <span className={cn("rounded-full border px-4 py-1.5 font-display text-2xl", scoreTone(l.score))} aria-label={`Score ${l.score} out of 100`}>{l.score}</span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="facts" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="facts" className="font-display text-xl text-ink-950">What we found</h2>
            <dl className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
              <Row k="Where" v={[l.address_text, area?.name, l.city_slug].filter(Boolean).join(", ") || "Not stated"} />
              <Row k="Type" v={[l.kind, l.bedrooms != null ? `${l.bedrooms} bed` : null].filter(Boolean).join(", ") || "Not stated"} />
              <Row k="For" v={l.purpose === "rent" ? "Rent" : "Sale"} />
              <Row k="Price" v={l.price_ngn ? formatNgn(l.price_ngn) : "Not stated"} />
              <Row k="Market estimate" v={l.est_market_ngn ? formatNgn(l.est_market_ngn) : "None"} />
              <Row k="Title" v={l.title_type ?? "Not stated"} />
              <Row k="Signals" v={l.signals?.length ? l.signals.join(", ") : "None"} />
              <Row k="Source" v={l.source_key} />
            </dl>
            <p className="mt-3 text-sm">Seen at: <a className="break-all text-verified-700 underline underline-offset-4" href={l.source_url} target="_blank" rel="noopener noreferrer nofollow">{l.source_url}</a></p>
            {l.description && <p className="mt-3 whitespace-pre-wrap text-sm text-ink-800">{l.description}</p>}
            <p className="mt-3 text-xs text-ink-600">Photos from the advert are never kept or reused. The owner supplies their own after consent.</p>
          </section>

          <section aria-labelledby="score" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="score" className="font-display text-xl text-ink-950">Why it scores {l.score}</h2>
            <table className="mt-3 w-full text-left text-sm">
              <tbody className="divide-y divide-stone-200">
                {subs.map((s) => (
                  <tr key={s.key}><th scope="row" className="py-2 pr-3 font-semibold text-ink-900">{s.label}</th><td className="py-2 pr-3 tabular-nums text-ink-900">{s.points}/{s.max}</td><td className="py-2 text-ink-700">{s.reason}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="mt-5 border-t border-stone-200 pt-4">
              <h3 className="font-semibold text-ink-950">Summary</h3>
              <p className="mt-1 text-sm text-ink-800">{l.summary ?? "No summary yet."}</p>
              {aiConfigured() && <StaffForm action={summariseLead.bind(null, "property", l.id)} submitLabel={l.summary ? "Rewrite summary with AI" : "Summarise with AI"} variant="secondary" className="mt-3" />}
            </div>
          </section>

          {(sameContact?.length || similar?.length) ? (
            <section aria-labelledby="dupes" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
              <h2 id="dupes" className="font-display text-xl text-ink-950">Possible matches</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-ink-800">
                {sameContact?.map((d) => <li key={d.id}>Same contact as <Link className="underline" href={`/command-center/sonar/${d.id}`}>{d.ref}: {d.title}</Link></li>)}
                {similar?.map((s) => <li key={s.id}>Listing in the same area at a similar price: <Link className="underline" href={`/command-center/verification/${s.id}`}>{s.title}</Link> ({formatNgn(s.price_ngn)}, {s.status})</li>)}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="write" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="write" className="font-display text-xl text-ink-950">Write to them</h2>
            <p className="mt-1 text-sm text-ink-700">Only to the contact they published for this sale. Every message names Therizo, says where we saw the property and carries the opt-out.</p>
            <div className="mt-4">{closed ? <p className="text-sm text-ink-700">This lead is {(LEAD_STAGE[l.stage] ?? l.stage).toLowerCase()}; no more messages.</p> : <OutreachComposer kind="property" leadId={l.id} channels={channels} aiReady={aiConfigured()} />}</div>
            <OutreachLog kind="property" leadId={l.id} messages={messages ?? []} />
          </section>

          <RepliesLog kind="property" leadId={l.id} replies={replies ?? []} channels={channels} defaultFrom={l.contact_email ?? l.contact_phone ?? ""} />
        </div>

        <aside className="flex flex-col gap-6">
          <section aria-labelledby="contact" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="contact" className="font-display text-xl text-ink-950">Published contact</h2>
            {l.contact_email || l.contact_phone ? (
              <>
                <p className="mt-2 text-sm text-ink-900">{[l.contact_name, l.contact_email, l.contact_phone].filter(Boolean).join(" · ")}</p>
                <p className="mt-1 text-xs text-ink-600">Published at <a className="break-all underline" href={l.contact_source_url ?? l.source_url} target="_blank" rel="noopener noreferrer nofollow">{l.contact_source_url}</a></p>
              </>
            ) : <p className="mt-2 text-sm text-ink-700">None published.</p>}
          </section>

          <section aria-labelledby="stage" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="stage" className="font-display text-xl text-ink-950">Stage</h2>
            {l.rejected_reason && <p className="mt-1 text-sm text-ink-700">Rejected: {l.rejected_reason}</p>}
            {!["consented", "moved_to_deals", "opted_out"].includes(l.stage) && (
              <StaffForm action={setLeadStage.bind(null, "property", l.id)} submitLabel="Save" variant="secondary" className="mt-3">
                <Field label="Set to" htmlFor="ls"><Select id="ls" name="stage" defaultValue={["new", "reviewing", "rejected"].includes(l.stage) ? l.stage : "reviewing"}><option value="new">New</option><option value="reviewing">Reviewing</option><option value="rejected">Rejected</option></Select></Field>
                <Field label="Reason (if rejecting)" htmlFor="lr" optional><Input id="lr" name="reason" defaultValue={l.rejected_reason ?? ""} /></Field>
              </StaffForm>
            )}
            {l.acquisition_id ? <p className="mt-4 text-sm"><Link className="font-semibold text-verified-700 underline" href={`/command-center/deals/${l.acquisition_id}`}>Open the deal</Link></p>
              : l.stage !== "opted_out" && <div className="mt-4 border-t border-stone-200 pt-4"><p className="mb-2 text-sm text-ink-700">Would Therizo buy it? Start a deal (owner details stay here).</p><StaffForm action={moveLeadToDeals.bind(null, l.id)} submitLabel="Move to deals" variant="secondary" /></div>}
          </section>

          <section aria-labelledby="consent" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 id="consent" className="font-display text-xl text-ink-950">Owner consent</h2>
            <p className="mt-1 text-sm text-ink-700">The only way this property can be listed: the owner opens the link, signs in, agrees and adds their own photos. It then goes through verification like any listing.</p>
            {l.listing_id && <p className="mt-2 text-sm"><Link className="font-semibold text-verified-700 underline" href={`/command-center/verification/${l.listing_id}`}>Their draft listing</Link></p>}
            {!["opted_out", "rejected", "consented"].includes(l.stage) && <div className="mt-3"><ConsentLinkMaker leadId={l.id} /></div>}
            {consents?.length ? (
              <ul className="mt-4 divide-y divide-stone-200 text-sm">
                {consents.map((c) => (
                  <li key={c.id} className="py-2">
                    <p className="text-ink-900">Made {when(c.created_at)} · {c.completed_at ? `consented by ${c.signer_name} ${when(c.completed_at)}` : c.revoked_at ? "withdrawn" : new Date(c.expires_at) < new Date() ? "expired" : c.opened_at ? "opened, not yet agreed" : "not opened"}</p>
                    {!c.completed_at && !c.revoked_at && new Date(c.expires_at) > new Date() && <StaffForm action={revokeConsentLink.bind(null, l.id, c.id)} submitLabel="Withdraw link" variant="secondary" className="mt-1" />}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (<div className="flex justify-between gap-4 border-b border-stone-200 py-1.5"><dt className="text-ink-600">{k}</dt><dd className="text-right font-medium text-ink-950">{v}</dd></div>);
