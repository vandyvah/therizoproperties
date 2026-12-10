import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { updateInboxItem } from "@/app/command-center/sonar-actions";
import { INBOX_KIND, INBOX_STATUS, REPORT_REASON } from "@/lib/sonar-labels";

export const metadata = pageMetadata({ title: "Inbox item", description: "Staff.", path: "/command-center/inbox", noindex: true });

export default async function InboxItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: i } = await sb.from("inbox_items").select("*, listings(id, title, status, short_id)").eq("id", id).maybeSingle();
  if (!i) notFound();
  const listing = (Array.isArray(i.listings) ? i.listings[0] : i.listings) as { id: string; title: string; status: string } | null;
  const isReport = i.kind === "listing_report" || i.kind === "fraud_report";
  const details = Object.entries((i.details ?? {}) as Record<string, unknown>).filter(([k]) => k !== "listingShortId");
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <article>
        <p className="text-sm"><Link className="text-verified-700 underline underline-offset-4" href={`/command-center/inbox?kind=${i.kind}`}>← {INBOX_KIND[i.kind]}</Link></p>
        <h1 className="mt-2 font-display text-3xl text-ink-950">{INBOX_KIND[i.kind]?.replace(/s$/, "")} {i.ref}</h1>
        <p className="mt-1 text-sm text-ink-600">Received {new Date(i.created_at).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} · {INBOX_STATUS[i.status]}{i.is_sample ? " · SAMPLE" : ""}</p>
        {listing && <p className="mt-4 text-ink-800">About: <Link className="font-semibold underline underline-offset-4" href={`/command-center/verification/${listing.id}`}>{listing.title}</Link> ({listing.status})</p>}
        {i.topic && <p className="mt-2 text-ink-800">{isReport ? "Reason" : "Topic"}: {REPORT_REASON[i.topic] ?? i.topic}</p>}
        <blockquote className="mt-5 whitespace-pre-wrap rounded-[var(--radius-card)] border border-stone-200 bg-white p-5 text-ink-900">{i.body}</blockquote>
        {details.length > 0 && (
          <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
            {details.map(([k, v]) => <div key={k}><dt className="text-ink-600">{k}</dt><dd className="text-ink-900">{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}
          </dl>
        )}
        <h2 className="mt-8 font-display text-xl text-ink-950">From</h2>
        <p className="mt-2 text-ink-800">{[i.name, i.email, i.phone].filter(Boolean).join(" · ") || "Anonymous"}</p>
        {i.email && <p className="mt-1 text-sm"><a className="text-verified-700 underline underline-offset-4" href={`mailto:${i.email}?subject=${encodeURIComponent(`Re: your message to Therizo (${i.ref})`)}`}>Reply by email</a></p>}
        {isReport && listing && <p className="mt-6 rounded-[9px] bg-stone-100 p-4 text-sm text-ink-800">If the report holds up, open the listing&apos;s verification page and reject or re-verify it there; then close this report saying what you did.</p>}
      </article>
      <aside className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
        <h2 className="font-display text-xl text-ink-950">Handle it</h2>
        <StaffForm action={updateInboxItem.bind(null, i.id)} submitLabel="Save" className="mt-4">
          <Field label="Status" htmlFor="ib-status">
            <Select id="ib-status" name="status" defaultValue={i.status}>
              {Object.entries(INBOX_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </Select>
          </Field>
          <Field label={isReport ? "Decision (required to close)" : "Note"} htmlFor="ib-res" optional={!isReport}>
            <Textarea id="ib-res" name="resolution" rows={4} defaultValue={i.resolution ?? ""} />
          </Field>
        </StaffForm>
      </aside>
    </div>
  );
}
