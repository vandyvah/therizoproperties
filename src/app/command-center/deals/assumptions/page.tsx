import Link from "next/link";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Input } from "@/components/ui/form";
import { saveAssumptions } from "@/app/command-center/deal-actions";
import { supabaseServer } from "@/lib/supabase/server";
import { ASSUMPTION_LABELS, readAssumptions, type Assumptions } from "@/lib/offer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Offer assumptions", description: "Staff.", path: "/command-center/deals/assumptions", noindex: true });

export default async function AssumptionsPage() {
  const sb = await supabaseServer();
  const { data } = await sb.from("settings").select("value").eq("key", "offer_assumptions").maybeSingle();
  const a = readAssumptions(data?.value);
  return (
    <div className="max-w-3xl">
      <Link href="/command-center/deals" className="text-sm text-ink-600 hover:underline">← Deals</Link>
      <h1 className="mt-3 font-display text-4xl text-ink-950">Offer calculator assumptions</h1>
      <p className="mt-2 text-ink-700">The starting figures for every new offer calculation. Staff can still change them on a single deal.</p>
      {a.isSample && (
        <p className="mt-4 rounded-xl bg-brass-100 p-4 text-sm text-brass-900">These are <strong>sample figures</strong>. Check them with Therizo&apos;s lawyer and accountant, then save to make them yours.</p>
      )}
      <StaffForm className="mt-8" action={saveAssumptions} submitLabel="Save assumptions">
        <div className="grid gap-5 sm:grid-cols-2">
          {(Object.keys(ASSUMPTION_LABELS) as (keyof Assumptions)[]).map((k) => {
            const l = ASSUMPTION_LABELS[k];
            return (
              <Field key={k} label={`${l.label} (${l.unit})`} htmlFor={`as-${k}`} hint={l.hint}>
                <Input id={`as-${k}`} name={k} inputMode="decimal" defaultValue={String(a[k])} />
              </Field>
            );
          })}
        </div>
      </StaffForm>
    </div>
  );
}
