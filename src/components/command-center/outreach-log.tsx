import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { logReply, outreachAction, type LeadKind } from "@/app/command-center/sonar-actions";
import { OUTREACH_STATUS } from "@/lib/sonar-labels";

const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });

interface Message { id: string; channel: string; recipient: string; subject: string | null; body: string; status: string; drafted_by: string; sent_at: string | null; created_at: string; error: string | null }

/** Every message on a lead, newest first, with what can still be done to it. */
export function OutreachLog({ kind, leadId, messages }: { kind: LeadKind; leadId: string; messages: Message[] }) {
  if (!messages.length) return null;
  return (
    <div className="mt-6 border-t border-stone-200 pt-4">
      <h3 className="font-semibold text-ink-950">Messages</h3>
      <ul className="mt-2 divide-y divide-stone-200">
        {messages.map((m) => (
          <li key={m.id} className="py-3 text-sm">
            <p className="text-ink-600">
              <span className="font-semibold text-ink-900">{OUTREACH_STATUS[m.status]}</span> · {m.channel} to {m.recipient} · {m.sent_at ? `sent ${when(m.sent_at)}` : `written ${when(m.created_at)}`}{m.drafted_by === "ai" ? " · AI draft, edited by staff" : ""}
            </p>
            {m.error && <p className="text-danger-700">{m.error}</p>}
            <details className="mt-1">
              <summary className="cursor-pointer text-ink-800">{m.subject ?? m.body.slice(0, 80)}{!m.subject && m.body.length > 80 ? "…" : ""}</summary>
              <p className="mt-2 whitespace-pre-wrap rounded bg-stone-100 p-3 text-ink-900">{m.body}</p>
            </details>
            {["draft", "queued", "failed"].includes(m.status) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.status !== "queued" && <StaffForm action={outreachAction.bind(null, kind, leadId, m.id)} submitLabel="Queue" variant="secondary"><input type="hidden" name="do" value="queue" /></StaffForm>}
                <StaffForm action={outreachAction.bind(null, kind, leadId, m.id)} submitLabel="Send now" variant="secondary"><input type="hidden" name="do" value="send" /></StaffForm>
                <StaffForm action={outreachAction.bind(null, kind, leadId, m.id)} submitLabel="Cancel" variant="secondary"><input type="hidden" name="do" value="cancel" /></StaffForm>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Reply { id: string; channel: string; from_contact: string; body: string; classification: string | null; received_at: string }

/** Replies are logged by staff (email and SMS replies arrive in the shared inbox and phone). */
export function RepliesLog({ kind, leadId, replies, channels, defaultFrom }: { kind: LeadKind; leadId: string; replies: Reply[]; channels: string[]; defaultFrom: string }) {
  return (
    <section aria-labelledby="replies" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
      <h2 id="replies" className="font-display text-xl text-ink-950">Replies</h2>
      {replies.length ? (
        <ul className="mt-2 divide-y divide-stone-200 text-sm">
          {replies.map((r) => (
            <li key={r.id} className="py-2">
              <p className="text-ink-600">{when(r.received_at)} · {r.channel} from {r.from_contact}{r.classification ? ` · ${r.classification.replace("_", " ")}` : ""}</p>
              <p className="mt-1 whitespace-pre-wrap text-ink-900">{r.body}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-sm text-ink-700">None yet.</p>}
      {channels.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-verified-700">Log a reply</summary>
          <StaffForm action={logReply.bind(null, kind, leadId)} submitLabel="Log reply" className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Channel" htmlFor="rp-ch"><Select id="rp-ch" name="channel" defaultValue={channels[0]}>{channels.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
              <Field label="From" htmlFor="rp-from"><Input id="rp-from" name="from_contact" defaultValue={defaultFrom} /></Field>
            </div>
            <Field label="What they said" htmlFor="rp-body"><Textarea id="rp-body" name="body" rows={4} /></Field>
            <Field label="Type" htmlFor="rp-class" hint="“Opt out” puts them on the permanent suppression list.">
              <Select id="rp-class" name="classification" defaultValue="">
                <option value="">Not sure</option><option value="ai">Let the AI decide</option><option value="interested">Interested</option><option value="question">A question</option>
                <option value="not_interested">Not interested</option><option value="opt_out">Opt out (stop all contact)</option><option value="other">Other</option>
              </Select>
            </Field>
          </StaffForm>
        </details>
      )}
    </section>
  );
}
