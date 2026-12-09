import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { StatusPill } from "@/components/account/status-pill";
import { Uploader } from "@/components/account/uploader";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { decideVerification, saveCheck, sponsorListing, startVerification } from "@/app/command-center/actions";
import { supabaseServer } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/config";
import { formatNgn } from "@/lib/format";
import { DOC_TYPES } from "@/lib/listing-form";
import { VERIFICATION_STEPS } from "@/content/verification";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Verify listing", description: "Staff.", path: "/command-center/verification", noindex: true });

const RESULTS = [
  ["pending", "Not checked yet"],
  ["passed", "Passed"],
  ["noted", "Passed with a note (shown publicly)"],
  ["failed", "Failed"],
  ["not_applicable", "Not applicable"],
] as const;

export default async function VerifyListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: l } = await sb
    .from("listings")
    .select("*, areas(name), listing_media(id, path, origin, position), listing_documents(id, doc_type, file_name, path, created_at), entitlements(kind, plan_code, used_at, source, ends_at, note)")
    .eq("id", id)
    .maybeSingle();
  if (!l) notFound();

  const [{ data: lister }, { data: verifs }, { data: events }] = await Promise.all([
    l.lister_id ? sb.from("profiles").select("full_name, email, phone, phone_verified_at, account_type, company, agent_reg_body, agent_reg_number").eq("user_id", l.lister_id).maybeSingle() : Promise.resolve({ data: null }),
    sb.from("verifications").select("id, cycle, outcome, reason, reviewer_label, decided_at, reverify_due, verification_checks(id, check_key, result, reference, public_detail, notes, checked_at)").eq("listing_id", id).order("cycle", { ascending: false }),
    sb.from("verification_events").select("kind, details, created_at").eq("listing_id", id).order("created_at", { ascending: false }).limit(20),
  ]);

  // Private documents: short-lived signed links (5 minutes), generated per view.
  const docs = l.listing_documents as { id: string; doc_type: keyof typeof DOC_TYPES; file_name: string; path: string }[];
  const signed = await Promise.all(docs.map(async (d) => ({ ...d, url: (await sb.storage.from("listing-documents").createSignedUrl(d.path, 300)).data?.signedUrl })));
  const media = [...(l.listing_media as { id: string; path: string; origin: string; position: number }[])].sort((a, b) => a.position - b.position);
  const ents = l.entitlements as { kind: string; plan_code: string; used_at: string | null; source: string; note: string | null; ends_at: string | null }[];
  const feePaid = ents.some((e) => e.kind === "verification" && !e.used_at);
  const current = verifs?.[0];
  const open = current && current.outcome === "pending";
  const checks = (current?.verification_checks ?? []) as { id: string; check_key: string; result: string; reference: string | null; public_detail: string | null; notes: string | null }[];
  const stepTitle = (k: string) => VERIFICATION_STEPS.find((s) => s.key === k)?.title ?? k;

  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_380px]">
      <div className="flex min-w-0 flex-col gap-10">
        <div>
          <Link href="/command-center/verification" className="text-sm text-ink-600 hover:underline">← Queue</Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl text-ink-950">{l.title}</h1>
            <StatusPill status={l.status} />
          </div>
          <p className="mt-2 text-ink-700">{(l.areas as { name: string }).name} · {formatNgn(l.price_ngn)}{l.price_period === "per-year" ? " a year" : ""} · {l.title_type}</p>
          <p className="mt-1 text-sm text-ink-700"><strong>Address (private):</strong> {l.address_line ?? "—"}</p>
        </div>

        {!current || current.outcome !== "pending" ? (
          ["submitted", "approved", "expired", "live"].includes(l.status) && (
            <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
              <h2 className="font-display text-2xl text-ink-950">{current ? "Start a new verification cycle" : "Start verification"}</h2>
              <p className="mt-1 text-sm text-ink-700">{feePaid ? "Fee paid." : "The fee has not been paid. To verify anyway, give the reason (it is recorded)."}</p>
              <StaffForm className="mt-4" action={async (fd) => { "use server"; return startVerification(id, String(fd.get("waive") ?? "")); }} submitLabel="Open the six checks">
                {!feePaid && <Field label="Reason for waiving the fee" htmlFor="waive"><Input id="waive" name="waive" /></Field>}
              </StaffForm>
            </section>
          )
        ) : null}

        {open && (
          <section aria-labelledby="checks">
            <h2 id="checks" className="font-display text-2xl text-ink-950">Cycle {current.cycle}: the six checks</h2>
            <p className="mt-1 text-sm text-ink-700">References and notes stay private. &quot;Public note&quot; is what the verification report shows buyers.</p>
            <ol className="mt-5 flex flex-col gap-4">
              {checks.sort((a, b) => VERIFICATION_STEPS.findIndex((s) => s.key === a.check_key) - VERIFICATION_STEPS.findIndex((s) => s.key === b.check_key)).map((c, i) => (
                <li key={c.id} className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-4">
                  <p className="font-semibold text-ink-950">{i + 1}. {stepTitle(c.check_key)}</p>
                  <StaffForm className="mt-3" action={saveCheck.bind(null, id, c.id)} submitLabel="Save check" variant="secondary">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Result" htmlFor={`r-${c.id}`}>
                        <Select id={`r-${c.id}`} name="result" defaultValue={c.result}>{RESULTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Select>
                      </Field>
                      <Field label="Reference (private)" htmlFor={`ref-${c.id}`} hint="Title number, AGIS file number, inspection date…">
                        <Input id={`ref-${c.id}`} name="reference" defaultValue={c.reference ?? ""} />
                      </Field>
                      <Field label="Public note" htmlFor={`pub-${c.id}`} className="sm:col-span-2">
                        <Input id={`pub-${c.id}`} name="public_detail" defaultValue={c.public_detail ?? ""} />
                      </Field>
                      <Field label="Staff notes (private)" htmlFor={`n-${c.id}`} className="sm:col-span-2">
                        <Textarea id={`n-${c.id}`} name="notes" rows={2} defaultValue={c.notes ?? ""} className="min-h-16" />
                      </Field>
                    </div>
                  </StaffForm>
                </li>
              ))}
            </ol>

            <div className="mt-6 rounded-[var(--radius-card)] border border-ink-950 bg-white p-5">
              <h3 className="font-display text-xl text-ink-950">Decision</h3>
              <StaffForm className="mt-3" action={decideVerification.bind(null, id, current.id)} submitLabel="Record decision" variant="verified">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Outcome" htmlFor="outcome">
                    <Select id="outcome" name="outcome" defaultValue="">
                      <option value="" disabled>Choose</option>
                      <option value="approved">Approve (all checks passed or noted)</option>
                      <option value="needs_info">Needs more information</option>
                      <option value="rejected">Reject</option>
                    </Select>
                  </Field>
                  <Field label="Public reviewer label" htmlFor="label" hint='Role and initials, e.g. "Verification officer, A.A."'>
                    <Input id="label" name="reviewer_label" />
                  </Field>
                  <Field label="Reason (sent to the lister)" htmlFor="reason" className="sm:col-span-2" hint="Required unless approving.">
                    <Textarea id="reason" name="reason" rows={2} className="min-h-16" />
                  </Field>
                </div>
              </StaffForm>
            </div>
          </section>
        )}

        <section aria-labelledby="docs">
          <h2 id="docs" className="font-display text-2xl text-ink-950">Documents</h2>
          <p className="mt-1 text-sm text-ink-700">Links last 5 minutes. Reload the page for fresh ones.</p>
          <ul className="mt-4 flex flex-col gap-2">
            {signed.length ? signed.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-sm">
                <FileText className="size-4 text-ink-600" aria-hidden />
                <span className="font-semibold text-ink-900">{DOC_TYPES[d.doc_type] ?? d.doc_type}</span>
                {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="truncate text-verified-700 underline">{d.file_name}</a> : <span className="text-ink-600">{d.file_name}</span>}
              </li>
            )) : <li className="text-sm text-ink-600">None uploaded.</li>}
          </ul>
        </section>

        <section aria-labelledby="photos">
          <h2 id="photos" className="font-display text-2xl text-ink-950">Photos</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {media.map((m) => (
              <li key={m.id} className="relative aspect-[4/3] overflow-hidden rounded-[9px] bg-stone-100">
                <Image src={mediaUrl(m.path)} alt="" fill sizes="200px" className="object-cover" unoptimized />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-paper/90 px-2 py-0.5 text-xs font-semibold text-ink-900">{m.origin === "staff" ? "Inspection" : "Lister"}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4"><Uploader listingId={id} kind="media" staff /></div>
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5 text-sm">
          <h2 className="font-display text-xl text-ink-950">Lister</h2>
          {lister ? (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-ink-800">
              <dt className="text-ink-600">Name</dt><dd>{lister.full_name}</dd>
              <dt className="text-ink-600">Type</dt><dd className="capitalize">{lister.account_type ?? "—"}{lister.company ? `, ${lister.company}` : ""}</dd>
              <dt className="text-ink-600">Email</dt><dd className="break-all">{lister.email}</dd>
              <dt className="text-ink-600">Phone</dt><dd>{lister.phone ?? "—"} {lister.phone_verified_at ? "(confirmed)" : "(not confirmed)"}</dd>
              {lister.agent_reg_number && <><dt className="text-ink-600">Registration</dt><dd>{lister.agent_reg_body} {lister.agent_reg_number}</dd></>}
            </dl>
          ) : <p className="mt-2 text-ink-600">Therizo-owned or no lister.</p>}
        </section>

        <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5 text-sm">
          <h2 className="font-display text-xl text-ink-950">Payments and periods</h2>
          <ul className="mt-3 flex flex-col gap-1.5 text-ink-800">
            {ents.length ? ents.map((e, i) => (
              <li key={i}>{e.plan_code} <span className="text-ink-600">({e.source}{e.kind === "verification" ? (e.used_at ? ", used" : ", unused") : ""}{e.ends_at ? `, until ${new Date(e.ends_at).toLocaleDateString("en-GB")}` : ""})</span></li>
            )) : <li className="text-ink-600">Nothing paid yet.</li>}
          </ul>
          {["approved", "expired", "live"].includes(l.status) && (
            <StaffForm className="mt-4 border-t border-stone-200 pt-4" action={sponsorListing.bind(null, id)} submitLabel="Sponsor (no payment)" variant="secondary">
              <div className="grid grid-cols-[90px_1fr] gap-2">
                <Field label="Days" htmlFor="days"><Input id="days" name="days" inputMode="numeric" defaultValue="30" /></Field>
                <Field label="Why" htmlFor="note"><Input id="note" name="note" placeholder="e.g. launch partner" /></Field>
              </div>
            </StaffForm>
          )}
        </section>

        <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5 text-sm">
          <h2 className="font-display text-xl text-ink-950">History</h2>
          <ul className="mt-3 flex flex-col gap-2 text-ink-800">
            {(events ?? []).map((e, i) => (
              <li key={i}><span className="text-ink-600">{new Date(e.created_at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</span> {e.kind}{(e.details as { outcome?: string })?.outcome ? `: ${(e.details as { outcome?: string }).outcome}` : ""}</li>
            ))}
            {!events?.length && <li className="text-ink-600">No activity yet.</li>}
          </ul>
        </section>
      </aside>
    </div>
  );
}
