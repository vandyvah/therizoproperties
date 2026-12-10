import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export const metadata = pageMetadata({ title: "Audit log", description: "Staff.", path: "/command-center/audit", noindex: true });

const PAGE = 50;
const ENTITIES = ["listings", "verifications", "plans", "acquisitions", "sell_submissions", "property_leads", "supplier_leads", "outreach_messages", "suppression_list", "consent_requests", "inbox_items", "sonar_sources", "duty_rates", "settings"];

/** Every staff change, newest first. Written by database triggers, so it can't be skipped. */
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string; q?: string; page?: string }> }) {
  const { entity = "", q = "", page = "1" } = await searchParams;
  const p = Math.max(1, Number(page) || 1);
  const sb = await supabaseServer();
  let query = sb.from("audit_log").select("id, created_at, actor_user_id, action, entity, entity_id, details", { count: "exact" });
  if (entity) query = query.eq("entity", entity);
  if (q) query = query.ilike("action", `%${q.replace(/[%_]/g, "")}%`);
  const { data, count } = await query.order("created_at", { ascending: false }).range((p - 1) * PAGE, p * PAGE - 1);
  const actors = [...new Set((data ?? []).map((r) => r.actor_user_id).filter(Boolean))] as string[];
  const { data: people } = actors.length ? await sb.from("profiles").select("user_id, full_name").in("user_id", actors) : { data: [] };
  const name = (id: string | null) => people?.find((x) => x.user_id === id)?.full_name ?? (id ? id.slice(0, 8) : "system");
  const last = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (n: number) => `?${new URLSearchParams({ entity, q, page: String(n) })}`;
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Audit log</h1>
      <p className="mt-1 text-ink-700">Every change staff make is recorded by the database itself. {count ?? 0} entries.</p>
      <form className="mt-6 flex flex-wrap items-end gap-3" method="get">
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink-900">What
          <Select name="entity" defaultValue={entity} className="w-56"><option value="">Everything</option>{ENTITIES.map((e) => <option key={e} value={e}>{e.replaceAll("_", " ")}</option>)}</Select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink-900">Action contains
          <Input name="q" defaultValue={q} className="w-48" placeholder="update" />
        </label>
        <Button type="submit" size="sm" variant="secondary">Filter</Button>
      </form>
      {!data?.length ? <p className="mt-8 text-ink-700">Nothing recorded.</p> : (
        <ul className="mt-6 divide-y divide-stone-200 rounded-[var(--radius-card)] border border-stone-200 bg-white">
          {data.map((r) => {
            const d = (r.details ?? {}) as { new?: Record<string, unknown> | null; old?: Record<string, unknown> | null };
            const changed = d.new && d.old ? Object.keys(d.new).filter((k) => !["updated_at"].includes(k) && JSON.stringify(d.new![k]) !== JSON.stringify(d.old![k])) : [];
            return (
              <li key={r.id} className="p-3 text-sm">
                <p><span className="font-semibold text-ink-950">{name(r.actor_user_id)}</span> <span className="text-ink-800">{r.action}</span>{r.entity_id && <span className="text-ink-600"> · {r.entity_id.slice(0, 8)}</span>} <span className="text-ink-600">· {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })}</span></p>
                {changed.length > 0 && <p className="mt-0.5 text-xs text-ink-600">Changed: {changed.slice(0, 8).join(", ")}{changed.length > 8 ? "…" : ""}</p>}
              </li>
            );
          })}
        </ul>
      )}
      <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-sm">
        {p > 1 && <Link className="text-verified-700 underline" href={link(p - 1)}>Newer</Link>}
        <span className="text-ink-600">Page {p} of {last}</span>
        {p < last && <Link className="text-verified-700 underline" href={link(p + 1)}>Older</Link>}
      </nav>
    </div>
  );
}
