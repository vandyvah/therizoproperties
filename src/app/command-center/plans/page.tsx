import { StaffForm } from "@/components/command-center/staff-form";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { savePlan, setPricesFinal } from "@/app/command-center/actions";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Plans and prices", description: "Staff.", path: "/command-center/plans", noindex: true });

export default async function PlansPage() {
  const sb = await supabaseServer();
  const [{ data: plans }, { data: sample }] = await Promise.all([
    sb.from("plans").select("code, kind, name, price_ngn, duration_days, active").order("sort"),
    sb.from("settings").select("value").eq("key", "prices_are_sample").maybeSingle(),
  ]);
  const isSample = sample?.value === true;
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl text-ink-950">Plans and prices</h1>
      <p className="mt-1 text-ink-700">Every price is read from here at checkout. Changes apply to new payments only.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] bg-stone-100 p-4 text-sm">
        <span className="flex-1">{isSample ? "Prices are marked as SAMPLE on the site." : "Prices are final (no sample label)."}</span>
        <StaffForm action={async () => { "use server"; return setPricesFinal(isSample); }} submitLabel={isSample ? "Mark prices as final" : "Mark as sample again"} variant="secondary" />
      </div>
      <ul className="mt-6 flex flex-col gap-4">
        {(plans ?? []).map((p) => (
          <li key={p.code} className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-600">{p.kind}{p.duration_days ? ` · ${p.duration_days} days` : ""} · {p.code}</p>
            <StaffForm className="mt-2" action={savePlan.bind(null, p.code)} submitLabel="Save" variant="secondary">
              <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                <Field label="Name" htmlFor={`n-${p.code}`}><Input id={`n-${p.code}`} name="name" defaultValue={p.name} /></Field>
                <Field label="Price (₦)" htmlFor={`p-${p.code}`}><Input id={`p-${p.code}`} name="price_ngn" inputMode="numeric" defaultValue={Number(p.price_ngn).toLocaleString("en-NG")} /></Field>
                <Checkbox name="active" label="On sale" defaultChecked={p.active} className="sm:pb-3" />
              </div>
            </StaffForm>
          </li>
        ))}
      </ul>
    </div>
  );
}
