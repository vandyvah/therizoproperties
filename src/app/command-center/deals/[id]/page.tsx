import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { StatusPill } from "@/components/account/status-pill";
import { StaffForm } from "@/components/command-center/staff-form";
import { MoveDealForm } from "@/components/command-center/move-deal-form";
import { OfferCalculator } from "@/components/command-center/offer-calculator";
import { DEAL_FILE_KINDS, DealUploader } from "@/components/command-center/deal-uploader";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { addDealNote, moveDeal, saveDeal, saveOfferCalc } from "@/app/command-center/deal-actions";
import { supabaseServer } from "@/lib/supabase/server";
import { formatDate, formatNgn, one, TYPE_LABEL } from "@/lib/format";
import { TITLE_TYPES } from "@/lib/listing-form";
import { readAssumptions } from "@/lib/offer";
import { realisedProfit, stageLabel, type Stage } from "@/lib/deals";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Deal", description: "Staff.", path: "/command-center/deals", noindex: true });

type Activity = { id: number; kind: string; details: Record<string, string | null>; created_at: string; actor_id: string | null };

function describe(a: Activity): string {
  if (a.kind === "created") return a.details.source === "sell_form" ? "Deal opened from a Sell to Therizo submission" : "Deal created";
  if (a.kind === "stage") {
    const base = `Moved from ${stageLabel(String(a.details.from))} to ${stageLabel(String(a.details.to))}`;
    return a.details.reason ? `${base}: ${a.details.reason}` : base;
  }
  if (a.kind === "file") return `File added: ${a.details.file_name}`;
  return a.kind;
}

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: d } = await sb.from("acquisitions").select("*, areas(name)").eq("id", id).maybeSingle();
  if (!d) notFound();

  const [{ data: notes }, { data: files }, { data: activity }, { data: calcs }, { data: setting }, { data: areas }, { data: listing }, { data: submission }] = await Promise.all([
    sb.from("acquisition_notes").select("id, body, author_id, created_at").eq("acquisition_id", id).order("created_at", { ascending: false }),
    sb.from("acquisition_files").select("id, kind, path, file_name, created_at").eq("acquisition_id", id).order("created_at", { ascending: false }),
    sb.from("acquisition_activity").select("id, kind, details, created_at, actor_id").eq("acquisition_id", id).order("id", { ascending: false }).limit(50),
    sb.from("offer_calcs").select("id, max_offer_ngn, inputs, created_at").eq("acquisition_id", id).order("created_at", { ascending: false }).limit(5),
    sb.from("settings").select("value").eq("key", "offer_assumptions").maybeSingle(),
    sb.from("areas").select("id, name, city_slug").order("name"),
    d.listing_id ? sb.from("listings").select("id, status, title").eq("id", d.listing_id).maybeSingle() : Promise.resolve({ data: null }),
    d.submission_id ? sb.from("sell_submissions").select("id, ref, sell_submission_photos(id, path)").eq("id", d.submission_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  // Who wrote what: staff names, where the profile is readable.
  const people = new Map<string, string>();
  const ids = [...new Set([...(notes ?? []).map((n) => n.author_id), ...(activity ?? []).map((a) => a.actor_id)].filter(Boolean))] as string[];
  if (ids.length) {
    const { data: profiles } = await sb.from("profiles").select("user_id, full_name").in("user_id", ids);
    (profiles ?? []).forEach((p) => people.set(p.user_id, p.full_name));
  }
  const who = (uid: string | null) => (uid ? people.get(uid) ?? "Staff" : "System");

  // Private files and seller photos: five-minute signed links.
  const signedFiles = await Promise.all((files ?? []).map(async (f) => ({ ...f, url: (await sb.storage.from("acquisition-files").createSignedUrl(f.path, 300)).data?.signedUrl })));
  const sellerPhotos = await Promise.all(((submission?.sell_submission_photos ?? []) as { id: string; path: string }[]).map(async (p) => ({
    ...p, url: (await sb.storage.from("sell-photos").createSignedUrl(p.path, 300)).data?.signedUrl,
  })));

  const assumptions = readAssumptions(setting?.value);
  const { isSample, ...baseAssumptions } = assumptions;
  const profit = realisedProfit(d);
  const money: [string, number | null][] = [
    ["Asking", d.asking_price_ngn], ["Our offer", d.offer_ngn], ["Bought for", d.purchase_price_ngn], ["Repair budget", d.repair_budget_ngn],
    ["Resale estimate", d.est_resale_ngn], ["List price", d.list_price_ngn], ["Sold for", d.sale_price_ngn],
  ];
  const n = (v: number | null) => (v ? String(v) : "");

  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_360px]">
      <div className="flex min-w-0 flex-col gap-10">
        <div>
          <Link href="/command-center/deals" className="text-sm text-ink-600 hover:underline">← Deals</Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl text-ink-950">{d.title}</h1>
            <span className="rounded-full bg-ink-950 px-3 py-1 text-xs font-semibold text-paper">{stageLabel(d.stage)}</span>
            {d.is_sample && <span className="rounded bg-brass-100 px-2 py-1 text-xs font-semibold uppercase text-brass-800">Sample data</span>}
          </div>
          <p className="mt-1 text-sm text-ink-600">
            {d.ref} · {one(d.areas as { name: string }[] | null)?.name ?? d.city_slug ?? "Location not set"} · in this stage since {formatDate(d.stage_changed_at)}
            {submission && <> · from <Link className="underline" href={`/command-center/submissions/${submission.id}`}>submission {submission.ref}</Link></>}
          </p>
          {listing && (
            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-verified-50 p-3 text-sm text-verified-900">
              Therizo Owned listing: <StatusPill status={listing.status} />
              <Link className="font-semibold underline" href={`/command-center/verification/${listing.id}`}>Open its verification</Link>
            </p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {money.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-stone-200 bg-white p-3">
              <dt className="text-xs text-ink-600">{k}</dt><dd className="mt-0.5 font-semibold text-ink-950">{v ? formatNgn(v) : "—"}</dd>
            </div>
          ))}
          <div className="rounded-xl border border-stone-200 bg-white p-3">
            <dt className="text-xs text-ink-600">Profit (sale − purchase − repairs)</dt><dd className="mt-0.5 font-semibold text-ink-950">{profit === null ? "—" : formatNgn(profit)}</dd>
          </div>
        </dl>

        <section>
          <h2 className="font-display text-2xl text-ink-950">Offer calculator</h2>
          <p className="mt-1 text-sm text-ink-700">Suggested maximum offer from the resale value, repairs, fees, holding costs and target profit.</p>
          <div className="mt-4 rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <OfferCalculator action={saveOfferCalc.bind(null, id)} assumptions={baseAssumptions} sampleAssumptions={isSample}
              resale={d.est_resale_ngn} repairs={d.repair_budget_ngn} asking={d.asking_price_ngn} />
          </div>
          {!!calcs?.length && (
            <ul className="mt-3 text-sm text-ink-700">
              {calcs.map((c) => (
                <li key={c.id}>{formatDate(c.created_at)}: max offer {c.max_offer_ngn ? formatNgn(c.max_offer_ngn) : "doesn't work"} (resale {formatNgn(Number((c.inputs as { resaleNgn: number }).resaleNgn))})</li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink-950">Details</h2>
          <p className="mt-1 text-sm text-ink-700">The listing fields are what the public Therizo Owned listing will show once it is listed and verified. The address stays private.</p>
          <StaffForm className="mt-4 rounded-[var(--radius-card)] border border-stone-200 bg-white p-5" action={saveDeal.bind(null, id)} submitLabel="Save details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Deal name" htmlFor="d-title" className="sm:col-span-2"><Input id="d-title" name="title" defaultValue={d.title} /></Field>
              <Field label="City" htmlFor="d-city">
                <Select id="d-city" name="city_slug" defaultValue={d.city_slug ?? ""}>
                  <option value="">Not set</option><option value="abuja">Abuja</option><option value="lagos">Lagos</option><option value="port-harcourt">Port Harcourt</option>
                </Select>
              </Field>
              <Field label="Area" htmlFor="d-area">
                <Select id="d-area" name="area_id" defaultValue={d.area_id ?? ""}>
                  <option value="">Not set</option>
                  {(areas ?? []).filter((a) => !d.city_slug || a.city_slug === d.city_slug).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </Select>
              </Field>
              <Field label="Address (private)" htmlFor="d-address" className="sm:col-span-2"><Input id="d-address" name="address_line" defaultValue={d.address_line ?? ""} /></Field>
              <Field label="Property type" htmlFor="d-kind">
                <Select id="d-kind" name="kind" defaultValue={d.kind ?? ""}>
                  <option value="">Not set</option>
                  {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Title type" htmlFor="d-titletype">
                <Select id="d-titletype" name="title_type" defaultValue={d.title_type ?? ""}>
                  <option value="">Not set</option>
                  {TITLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
              <div className="grid grid-cols-4 gap-3 sm:col-span-2">
                <Field label="Beds" htmlFor="d-beds"><Input id="d-beds" name="bedrooms" inputMode="numeric" defaultValue={d.bedrooms ?? ""} /></Field>
                <Field label="Baths" htmlFor="d-baths"><Input id="d-baths" name="bathrooms" inputMode="numeric" defaultValue={d.bathrooms ?? ""} /></Field>
                <Field label="Floor m²" htmlFor="d-size"><Input id="d-size" name="size_sqm" inputMode="numeric" defaultValue={d.size_sqm ?? ""} /></Field>
                <Field label="Plot m²" htmlFor="d-plot"><Input id="d-plot" name="plot_sqm" inputMode="numeric" defaultValue={d.plot_sqm ?? ""} /></Field>
              </div>
            </div>
            <fieldset className="mt-2 grid gap-4 sm:grid-cols-3">
              <legend className="mb-2 text-sm font-semibold text-ink-950">Money (₦)</legend>
              <Field label="Asking" htmlFor="d-ask"><Input id="d-ask" name="asking_price_ngn" inputMode="numeric" defaultValue={n(d.asking_price_ngn)} /></Field>
              <Field label="Our offer" htmlFor="d-offer"><Input id="d-offer" name="offer_ngn" inputMode="numeric" defaultValue={n(d.offer_ngn)} /></Field>
              <Field label="Bought for" htmlFor="d-bought"><Input id="d-bought" name="purchase_price_ngn" inputMode="numeric" defaultValue={n(d.purchase_price_ngn)} /></Field>
              <Field label="Repair budget" htmlFor="d-repair"><Input id="d-repair" name="repair_budget_ngn" inputMode="numeric" defaultValue={n(d.repair_budget_ngn)} /></Field>
              <Field label="Resale estimate" htmlFor="d-resale"><Input id="d-resale" name="est_resale_ngn" inputMode="numeric" defaultValue={n(d.est_resale_ngn)} /></Field>
              <Field label="List price" htmlFor="d-list"><Input id="d-list" name="list_price_ngn" inputMode="numeric" defaultValue={n(d.list_price_ngn)} /></Field>
              <Field label="Sold for" htmlFor="d-sold"><Input id="d-sold" name="sale_price_ngn" inputMode="numeric" defaultValue={n(d.sale_price_ngn)} /></Field>
            </fieldset>
            <fieldset className="mt-2 grid gap-4">
              <legend className="mb-2 text-sm font-semibold text-ink-950">Public listing (used when the deal moves to Listed)</legend>
              <Field label="Listing title" htmlFor="d-ltitle" hint="10 to 120 characters, e.g. “Renovated 3-bed bungalow in Kubwa”."><Input id="d-ltitle" name="listing_title" defaultValue={d.listing_title ?? ""} /></Field>
              <Field label="Listing description" htmlFor="d-ldesc" hint="What was renovated and why it's good value. No private details."><Textarea id="d-ldesc" name="listing_description" rows={4} defaultValue={d.listing_description ?? ""} /></Field>
            </fieldset>
            <fieldset className="mt-2 grid gap-4 sm:grid-cols-3">
              <legend className="mb-2 text-sm font-semibold text-ink-950">Seller (private)</legend>
              <Field label="Name" htmlFor="d-oname"><Input id="d-oname" name="owner_name" defaultValue={d.owner_name ?? ""} /></Field>
              <Field label="Phone" htmlFor="d-ophone"><Input id="d-ophone" name="owner_phone" defaultValue={d.owner_phone ?? ""} /></Field>
              <Field label="Email" htmlFor="d-oemail"><Input id="d-oemail" name="owner_email" defaultValue={d.owner_email ?? ""} /></Field>
            </fieldset>
          </StaffForm>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink-950">Files</h2>
          <p className="mt-1 text-sm text-ink-700">Private to staff. Links last five minutes.</p>
          <div className="mt-4"><DealUploader dealId={id} /></div>
          {!!signedFiles.length && (
            <ul className="mt-4 divide-y divide-stone-200 rounded-[var(--radius-card)] border border-stone-200 bg-white text-sm">
              {signedFiles.map((f) => (
                <li key={f.id} className="flex items-center gap-3 p-3">
                  <FileText className="size-4 shrink-0 text-ink-600" aria-hidden />
                  {f.url ? <a href={f.url} target="_blank" rel="noreferrer" className="font-medium text-ink-950 underline">{f.file_name}</a> : <span>{f.file_name}</span>}
                  <span className="ml-auto text-xs text-ink-600">{DEAL_FILE_KINDS[f.kind as keyof typeof DEAL_FILE_KINDS] ?? f.kind} · {formatDate(f.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
          {!!sellerPhotos.length && (
            <>
              <h3 className="mt-6 font-semibold text-ink-950">Seller&apos;s photos</h3>
              <p className="text-xs text-ink-600">For review only. They never go on the site: the Therizo Owned listing uses photos Therizo takes.</p>
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {sellerPhotos.map((p, i) => p.url && (
                  <li key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-stone-100">
                    <a href={p.url} target="_blank" rel="noreferrer"><Image src={p.url} alt={`Seller photo ${i + 1}`} fill unoptimized className="object-cover" sizes="20vw" /></a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink-950">Notes</h2>
          <StaffForm className="mt-4" action={addDealNote.bind(null, id)} submitLabel="Add note" variant="secondary">
            <Textarea name="body" rows={3} aria-label="New note" placeholder="Calls, viewings, what the seller said, next steps." />
          </StaffForm>
          {!!notes?.length && (
            <ul className="mt-4 flex flex-col gap-3">
              {notes.map((note) => (
                <li key={note.id} className="rounded-xl border border-stone-200 bg-white p-4">
                  <p className="whitespace-pre-line text-ink-900">{note.body}</p>
                  <p className="mt-2 text-xs text-ink-600">{who(note.author_id)} · {new Date(note.created_at).toUTCString().slice(0, 22)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-ink-950">Stage</h2>
          <p className="mt-1 text-sm text-ink-700">Moving to <strong>Listed</strong> creates the Therizo Owned listing. It goes to the verification queue and is not public until it passes all six checks.</p>
          <div className="mt-4"><MoveDealForm action={moveDeal.bind(null, id)} current={d.stage as Stage} /></div>
        </div>
        {(d.owner_name || d.owner_phone || d.owner_email) && (
          <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-ink-950">Seller</h2>
            {d.owner_name && <p className="mt-2 text-ink-900">{d.owner_name}</p>}
            {d.owner_phone && <p className="text-sm"><a className="underline" href={`tel:${d.owner_phone}`}>{d.owner_phone}</a></p>}
            {d.owner_email && <p className="text-sm"><a className="underline" href={`mailto:${d.owner_email}`}>{d.owner_email}</a></p>}
          </div>
        )}
        <div className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-ink-950">History</h2>
          <ol className="mt-3 flex flex-col gap-3 text-sm">
            {(activity as Activity[] | null ?? []).map((a) => (
              <li key={a.id} className="border-l-2 border-brass-500 pl-3">
                <p className="text-ink-900">{describe(a)}</p>
                <p className="text-xs text-ink-600">{who(a.actor_id)} · {new Date(a.created_at).toUTCString().slice(5, 22)}</p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
