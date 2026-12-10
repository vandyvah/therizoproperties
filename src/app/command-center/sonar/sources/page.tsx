import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { StaffForm } from "@/components/command-center/staff-form";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { updateSource } from "@/app/command-center/sonar-actions";

export const metadata = pageMetadata({ title: "Sonar sources", description: "Staff.", path: "/command-center/sonar/sources", noindex: true });

export default async function SourcesPage() {
  const sb = await supabaseServer();
  const [{ data: sources }, { data: runs }] = await Promise.all([
    sb.from("sonar_sources").select("*").order("kind").order("key"),
    sb.from("sonar_runs").select("id, source_key, mode, started_at, finished_at, items_found, leads_created, duplicates, errors, cost_usd, note").order("started_at", { ascending: false }).limit(50),
  ]);
  return (
    <div>
      <p className="text-sm"><Link className="text-verified-700 underline underline-offset-4" href="/command-center/sonar">← Sonar</Link></p>
      <h1 className="mt-2 font-display text-4xl text-ink-950">Sources and runs</h1>
      <p className="mt-2 max-w-3xl text-ink-700">A source can be switched on only after its terms and robots.txt have been reviewed and the date recorded. Portals whose terms forbid automated collection stay off; staff capture or research in chat covers them.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {(sources ?? []).map((s) => (
          <section key={s.key} className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-ink-950">{s.name}</h2>
            <p className="text-xs text-ink-600">{s.key} · {s.kind} · {s.method}{s.schedule ? ` · ${s.schedule}` : ""} · {s.enabled ? "ON" : "off"}</p>
            <StaffForm action={updateSource.bind(null, s.key)} submitLabel="Save" variant="secondary" className="mt-3">
              <Checkbox name="enabled" label="Enabled" defaultChecked={s.enabled} />
              <Field label="Terms and robots.txt reviewed on" htmlFor={`tr-${s.key}`} optional><Input id={`tr-${s.key}`} name="terms_reviewed_at" type="date" defaultValue={s.terms_reviewed_at ?? ""} /></Field>
              <Field label="Note" htmlFor={`tn-${s.key}`} optional><Textarea id={`tn-${s.key}`} name="terms_note" rows={3} defaultValue={s.terms_note ?? ""} /></Field>
            </StaffForm>
          </section>
        ))}
      </div>
      <h2 className="mt-12 font-display text-2xl text-ink-950">Runs</h2>
      {!runs?.length ? <p className="mt-3 text-ink-700">No runs yet.</p> : (
        <div className="mt-4 overflow-x-auto rounded-[var(--radius-card)] border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-ink-700"><tr>
              <th className="p-3 font-semibold">When</th><th className="p-3 font-semibold">Source</th><th className="p-3 font-semibold">How</th>
              <th className="p-3 font-semibold">Found</th><th className="p-3 font-semibold">New leads</th><th className="p-3 font-semibold">Duplicates</th><th className="p-3 font-semibold">Errors</th><th className="p-3 font-semibold">Cost</th>
            </tr></thead>
            <tbody className="divide-y divide-stone-200">
              {runs.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 text-ink-800">{new Date(r.started_at).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })}{r.note && <span className="block text-xs text-ink-600">{r.note}</span>}</td>
                  <td className="p-3 text-ink-800">{r.source_key}</td>
                  <td className="p-3 text-ink-800">{r.mode.replaceAll("_", " ")}</td>
                  <td className="p-3 text-ink-800">{r.items_found}</td><td className="p-3 text-ink-800">{r.leads_created}</td><td className="p-3 text-ink-800">{r.duplicates}</td>
                  <td className="p-3 text-ink-800">{(r.errors as string[]).length ? <details><summary className="cursor-pointer">{(r.errors as string[]).length}</summary><ul className="mt-1 text-xs">{(r.errors as string[]).map((e) => <li key={e}>{e}</li>)}</ul></details> : 0}</td>
                  <td className="p-3 text-ink-800">${Number(r.cost_usd).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
