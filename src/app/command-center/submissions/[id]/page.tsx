import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { convertSubmission, setSubmissionStatus } from "@/app/command-center/deal-actions";
import { supabaseServer } from "@/lib/supabase/server";
import { formatDate, formatNgn } from "@/lib/format";
import { CONDITION_LABEL, DOCUMENT_LABEL, REASON_LABEL, SUBMISSION_STATUS, TIMELINE_LABEL } from "@/lib/deals";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Sell submission", description: "Staff.", path: "/command-center/submissions", noindex: true });

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: s } = await sb.from("sell_submissions").select("*, sell_submission_photos(id, path)").eq("id", id).maybeSingle();
  if (!s) notFound();
  // Seller photos are private: short-lived signed links (5 minutes), generated per view.
  const photos = await Promise.all((s.sell_submission_photos as { id: string; path: string }[]).map(async (p) => ({
    ...p, url: (await sb.storage.from("sell-photos").createSignedUrl(p.path, 300)).data?.signedUrl,
  })));
  const facts: [string, string][] = [
    ["Property", s.property_type],
    ["Where", `${s.address} (${s.city})`],
    ["Condition", CONDITION_LABEL[s.condition] ?? s.condition],
    ["Reason for selling", REASON_LABEL[s.reason] ?? s.reason],
    ["Asking price", s.asking_price_ngn ? formatNgn(s.asking_price_ngn) : "Wants an offer"],
    ["Needs to sell", TIMELINE_LABEL[s.timeline] ?? s.timeline],
    ["Documents they say they have", (s.documents as string[]).map((d) => DOCUMENT_LABEL[d] ?? d).join(", ") || "None given"],
  ];

  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_360px]">
      <div className="flex min-w-0 flex-col gap-8">
        <div>
          <Link href="/command-center/submissions" className="text-sm text-ink-600 hover:underline">← Submissions</Link>
          <h1 className="mt-3 font-display text-3xl text-ink-950">{s.property_type}, {s.address}</h1>
          <p className="mt-1 text-sm text-ink-600">{s.ref} · received {formatDate(s.created_at)} · {SUBMISSION_STATUS[s.status]}{s.is_sample ? " · SAMPLE DATA" : ""}</p>
        </div>
        <dl className="grid gap-x-8 gap-y-4 rounded-[var(--radius-card)] border border-stone-200 bg-white p-6 sm:grid-cols-2">
          {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-ink-600">{k}</dt><dd className="mt-0.5 font-medium text-ink-950">{v}</dd></div>)}
        </dl>
        {s.notes && (
          <section><h2 className="font-display text-2xl text-ink-950">In their words</h2><p className="mt-2 whitespace-pre-line text-ink-800">{s.notes}</p></section>
        )}
        <section>
          <h2 className="font-display text-2xl text-ink-950">Seller&apos;s photos</h2>
          {!photos.length ? <p className="mt-2 text-ink-700">No photos sent.</p> : (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((p, i) => p.url && (
                <li key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-stone-100">
                  <a href={p.url} target="_blank" rel="noreferrer"><Image src={p.url} alt={`Seller photo ${i + 1}`} fill unoptimized className="object-cover" sizes="(min-width: 640px) 33vw, 50vw" /></a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-ink-600">Links last five minutes. These photos are for review only and never go on the site.</p>
        </section>
        <section className="text-sm text-ink-700">
          <h2 className="font-display text-2xl text-ink-950">Consent</h2>
          <p className="mt-2">Agreed {new Date(s.consent_at).toUTCString().slice(0, 22)} UTC to: &ldquo;{s.consent_text}&rdquo;</p>
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-ink-950">Seller</h2>
          <p className="mt-2 text-ink-900">{s.name}</p>
          <p className="text-sm"><a className="text-ink-800 underline" href={`tel:${s.phone}`}>{s.phone}</a></p>
          <p className="text-sm"><a className="text-ink-800 underline" href={`mailto:${s.email}`}>{s.email}</a></p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          {s.acquisition_id ? (
            <p className="text-sm text-ink-800">A deal is open for this property. <Link className="font-semibold underline" href={`/command-center/deals/${s.acquisition_id}`}>Open the deal</Link></p>
          ) : (
            <>
              <h2 className="font-semibold text-ink-950">Worth pursuing?</h2>
              <p className="mt-1 text-sm text-ink-700">Opens a deal in the pipeline with the seller&apos;s details.</p>
              <StaffForm className="mt-3" action={async () => { "use server"; return convertSubmission(id); }} submitLabel="Open a deal" />
            </>
          )}
        </div>
        {!s.acquisition_id && (
          <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-ink-950">Status</h2>
            <StaffForm className="mt-3" action={setSubmissionStatus.bind(null, id)} submitLabel="Save" variant="secondary">
              <Field label="Status" htmlFor="sub-status">
                <Select id="sub-status" name="status" defaultValue={s.status}>
                  <option value="new">New</option><option value="reviewing">Reviewing</option>
                  <option value="declined">Declined</option><option value="spam">Spam</option>
                </Select>
              </Field>
              <Field label="Staff note" htmlFor="sub-note" hint="Required when declining. Declined and spam submissions are deleted after 24 months.">
                <Textarea id="sub-note" name="staff_note" rows={3} defaultValue={s.staff_note ?? ""} />
              </Field>
            </StaffForm>
          </div>
        )}
      </aside>
    </div>
  );
}
