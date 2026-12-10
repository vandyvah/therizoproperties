import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
import { isoDaysAgo, lagosDate } from "@/lib/format";
import { StaffForm } from "@/components/command-center/staff-form";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { addSuppression, saveOutreachSettings, setOutreachPaused } from "@/app/command-center/sonar-actions";
import { channelReady } from "@/lib/outreach-send";
import { aiConfigured } from "@/lib/llm";
import { CHANNELS, CHANNEL_LABEL } from "@/lib/outreach";

export const metadata = pageMetadata({ title: "Settings", description: "Staff.", path: "/command-center/settings", noindex: true });

export default async function SettingsPage() {
  const sb = await supabaseServer();
  const keys = ["outreach_paused", "outreach_auto_send", "outreach_daily_cap", "outreach_quiet_hours", "llm_daily_cap_usd", "sonar_score_threshold", "inbox_retention_months"];
  const [{ data: rows }, { count: suppressed }, { data: calls }] = await Promise.all([
    sb.from("settings").select("key, value").in("key", keys),
    sb.from("suppression_list").select("contact_hash", { count: "exact", head: true }),
    sb.from("llm_calls").select("cost_usd, created_at").gte("created_at", isoDaysAgo(30)).limit(5000),
  ]);
  const v = Object.fromEntries((rows ?? []).map((r) => [r.key, r.value])) as Record<string, unknown>;
  const paused = v.outreach_paused === true;
  const auto = (v.outreach_auto_send ?? {}) as Record<string, boolean>;
  const cap = (v.outreach_daily_cap ?? {}) as Record<string, number>;
  const quiet = (v.outreach_quiet_hours ?? { start: 20, end: 8 }) as { start: number; end: number };
  const lagosToday = lagosDate();
  const spendToday = (calls ?? []).filter((c) => lagosDate(c.created_at) === lagosToday).reduce((t, c) => t + Number(c.cost_usd), 0);
  const spend30 = (calls ?? []).reduce((t, c) => t + Number(c.cost_usd), 0);

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <h1 className="font-display text-4xl text-ink-950">Settings</h1>

      <section aria-labelledby="stop" className={paused ? "rounded-[var(--radius-card)] border border-danger-100 bg-danger-50 p-5" : "rounded-[var(--radius-card)] border border-stone-200 bg-white p-5"}>
        <h2 id="stop" className="font-display text-2xl text-ink-950">{paused ? "Outreach is paused" : "Outreach is running"}</h2>
        <p className="mt-1 text-sm text-ink-800">{paused ? "Nothing is sent, by the job or by staff, until you resume." : "One click stops every message, whatever else is switched on."}</p>
        <StaffForm action={setOutreachPaused.bind(null, !paused)} submitLabel={paused ? "Resume outreach" : "Pause all outreach"} variant={paused ? "verified" : "primary"} className="mt-3" />
      </section>

      <section aria-labelledby="out" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
        <h2 id="out" className="font-display text-2xl text-ink-950">Outreach limits</h2>
        <p className="mt-1 text-sm text-ink-700">Queued messages go out every 15 minutes when a channel&apos;s automatic sending is on, outside quiet hours (Lagos time) and under its daily cap. “Send now” by staff obeys the pause and the cap. The suppression list always applies.</p>
        <ul className="mt-3 grid gap-1 text-sm">
          {CHANNELS.map((c) => { const why = channelReady(c); return <li key={c}><span className="font-semibold">{CHANNEL_LABEL[c]}:</span> {why ? <span className="text-danger-700">{why}</span> : <span className="text-verified-800">connected</span>}</li>; })}
        </ul>
        <StaffForm action={saveOutreachSettings} submitLabel="Save limits" className="mt-5">
          <input type="hidden" name="paused" value={paused ? "on" : ""} />
          <fieldset className="grid gap-3 sm:grid-cols-3">
            <legend className="mb-2 text-sm font-semibold text-ink-900">Send automatically</legend>
            {CHANNELS.map((c) => <Checkbox key={c} name={`auto_${c}`} label={CHANNEL_LABEL[c]} defaultChecked={Boolean(auto[c])} />)}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-3">
            {CHANNELS.map((c) => <Field key={c} label={`${CHANNEL_LABEL[c]} per day`} htmlFor={`cap-${c}`}><Input id={`cap-${c}`} name={`cap_${c}`} type="number" min={0} max={500} defaultValue={cap[c] ?? 0} /></Field>)}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Quiet from (hour)" htmlFor="qs"><Input id="qs" name="quiet_start" type="number" min={0} max={23} defaultValue={quiet.start} /></Field>
            <Field label="Quiet until (hour)" htmlFor="qe"><Input id="qe" name="quiet_end" type="number" min={0} max={23} defaultValue={quiet.end} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="AI spend cap per day (US$)" htmlFor="llm" hint={`Today $${spendToday.toFixed(4)} · 30 days $${spend30.toFixed(2)}${aiConfigured() ? "" : " · AI not connected"}`}><Input id="llm" name="llm_cap" type="number" step="0.1" min={0} max={50} defaultValue={Number(v.llm_daily_cap_usd ?? 1)} /></Field>
            <Field label="Sonar: show leads scoring at least" htmlFor="thr"><Input id="thr" name="threshold" type="number" min={0} max={100} defaultValue={Number(v.sonar_score_threshold ?? 60)} /></Field>
            <Field label="Delete closed inbox items after (months)" htmlFor="ret"><Input id="ret" name="retention" type="number" min={6} max={84} defaultValue={Number(v.inbox_retention_months ?? 24)} /></Field>
          </div>
        </StaffForm>
      </section>

      <section aria-labelledby="sup" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
        <h2 id="sup" className="font-display text-2xl text-ink-950">Suppression list</h2>
        <p className="mt-1 text-sm text-ink-700">{suppressed ?? 0} contact{suppressed === 1 ? "" : "s"} will never be contacted again. Stored as one-way hashes, so the list itself holds no addresses. Entries can&apos;t be removed.</p>
        <StaffForm action={addSuppression} submitLabel="Add" variant="secondary" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email or phone" htmlFor="sp-c"><Input id="sp-c" name="contact" /></Field>
            <Field label="Why" htmlFor="sp-r" optional><Input id="sp-r" name="reason" placeholder="Asked by phone not to be contacted" /></Field>
          </div>
        </StaffForm>
      </section>
    </div>
  );
}
