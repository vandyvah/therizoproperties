import Link from "next/link";
import { DealBoard, type BoardDeal } from "@/components/command-center/deal-board";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Input, Select } from "@/components/ui/form";
import { createDeal } from "@/app/command-center/deal-actions";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince, formatDate, formatNgnCompact, one } from "@/lib/format";
import { BOARD_STAGES, type Stage } from "@/lib/deals";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Deals", description: "Staff.", path: "/command-center/deals", noindex: true });

export default async function DealsPage() {
  const sb = await supabaseServer();
  const [{ data }, { data: pipeline }, { data: dropped }] = await Promise.all([
    sb.from("acquisitions")
      .select("id, ref, title, stage, stage_changed_at, city_slug, is_sample, sale_price_ngn, list_price_ngn, est_resale_ngn, offer_ngn, asking_price_ngn, areas(name)")
      .neq("stage", "dropped").order("stage_changed_at", { ascending: true }),
    sb.from("acquisition_pipeline").select("stage, deals, value_ngn"),
    sb.from("acquisitions").select("id, ref, title, dropped_reason, stage_changed_at").eq("stage", "dropped").order("stage_changed_at", { ascending: false }).limit(20),
  ]);
  const deals: BoardDeal[] = (data ?? []).map((d) => ({
    id: d.id, ref: d.ref, title: d.title, stage: d.stage as Stage, is_sample: d.is_sample,
    place: one(d.areas as { name: string }[] | null)?.name ?? (d.city_slug ? d.city_slug.replace("-", " ") : null),
    days: daysSince(d.stage_changed_at),
    sale_price_ngn: d.sale_price_ngn, list_price_ngn: d.list_price_ngn, est_resale_ngn: d.est_resale_ngn, offer_ngn: d.offer_ngn, asking_price_ngn: d.asking_price_ngn,
  }));
  const open = (pipeline ?? []).filter((p) => !["sold", "dropped"].includes(p.stage));
  const openValue = open.reduce((t, p) => t + Number(p.value_ngn), 0);
  const openCount = open.reduce((t, p) => t + p.deals, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink-950">Deals</h1>
          <p className="mt-1 text-ink-700">
            {openCount} open deal{openCount === 1 ? "" : "s"} worth about {formatNgnCompact(openValue)}. Drag a card to move it; the rules for each stage are checked as you drop.
          </p>
        </div>
        <Link href="/command-center/deals/assumptions" className="text-sm font-medium text-ink-800 underline underline-offset-4">Offer calculator assumptions</Link>
      </div>
      <div className="mt-6"><DealBoard deals={deals} /></div>
      <p className="sr-only">Keyboard users: open a deal and use its Stage control to move it.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-ink-950">Add a deal by hand</h2>
          <p className="mt-1 text-sm text-ink-700">For a property found another way. Sell to Therizo submissions become deals from their own page.</p>
          <StaffForm className="mt-4" action={createDeal} submitLabel="Create deal">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Short name" htmlFor="nd-title" className="sm:col-span-3"><Input id="nd-title" name="title" placeholder="e.g. 3-bed bungalow, Kubwa" /></Field>
              <Field label="City" htmlFor="nd-city">
                <Select id="nd-city" name="city_slug" defaultValue="abuja">
                  <option value="abuja">Abuja</option><option value="lagos">Lagos</option><option value="port-harcourt">Port Harcourt</option>
                </Select>
              </Field>
              <Field label="Asking price (₦)" htmlFor="nd-asking" className="sm:col-span-2"><Input id="nd-asking" name="asking_price_ngn" inputMode="numeric" /></Field>
            </div>
          </StaffForm>
        </section>
        <section className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-ink-950">Recently dropped</h2>
          {!dropped?.length ? <p className="mt-2 text-sm text-ink-700">None.</p> : (
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {dropped.map((d) => (
                <li key={d.id} className="py-2">
                  <Link href={`/command-center/deals/${d.id}`} className="font-medium text-ink-950 hover:underline">{d.title}</Link>
                  <span className="text-ink-600"> · {d.ref} · {formatDate(d.stage_changed_at)}</span>
                  {d.dropped_reason && <span className="block text-ink-700">{d.dropped_reason}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="mt-6 text-xs text-ink-600">Stages: {BOARD_STAGES.map((s) => s.label).join(" → ")}. Dropped deals leave the board.</p>
    </div>
  );
}
