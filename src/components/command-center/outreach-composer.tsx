"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { draftWithAi, saveOutreach, type LeadKind } from "@/app/command-center/sonar-actions";
import type { FormState } from "@/lib/forms";

type Channel = "email" | "sms" | "whatsapp";

/**
 * Write → (AI draft optional) → edit → save, queue or send. The opt-out line and the signed
 * unsubscribe link are added on save; the database refuses anything without them.
 */
export function OutreachComposer({ kind, leadId, channels, aiReady }: { kind: LeadKind; leadId: string; channels: Channel[]; aiReady: boolean }) {
  const [channel, setChannel] = useState<Channel>(channels[0] ?? "email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [draftedBy, setDraftedBy] = useState<"staff" | "ai">("staff");
  const [state, setState] = useState<FormState | null>(null);
  const [busy, start] = useTransition();
  if (!channels.length) return <p className="text-sm text-ink-700">No published email or phone number on this lead, so there&apos;s nobody to write to.</p>;

  const draft = () => start(async () => {
    const r = await draftWithAi(kind, leadId, channel);
    setState(r);
    if (r.ok) { setBody(r.body ?? ""); if (r.subject) setSubject(r.subject); setDraftedBy("ai"); }
  });
  const submit = (intent: "draft" | "queue" | "send") => start(async () => {
    const fd = new FormData();
    fd.set("channel", channel); fd.set("subject", subject); fd.set("body", body); fd.set("intent", intent); fd.set("drafted_by", draftedBy);
    const r = await saveOutreach(kind, leadId, fd);
    setState(r);
    if (r.ok) { setBody(""); setSubject(""); setDraftedBy("staff"); }
  });

  const limit = channel === "email" ? 4000 : 400;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Channel" htmlFor="oc-channel" className="w-40">
          <Select id="oc-channel" value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
            {channels.map((c) => <option key={c} value={c}>{c === "sms" ? "SMS" : c === "whatsapp" ? "WhatsApp" : "Email"}</option>)}
          </Select>
        </Field>
        {aiReady && kind === "property" && <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={draft}>{busy ? "Working…" : "Draft with AI"}</Button>}
      </div>
      {channel === "email" && (
        <Field label="Subject" htmlFor="oc-subject"><Input id="oc-subject" value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} /></Field>
      )}
      <Field label="Message" htmlFor="oc-body" hint={`Say it's from Therizo and why you're writing. The ${channel === "email" ? "unsubscribe link" : "“Reply STOP to opt out.” line"} is added for you. ${body.length}/${limit}`}>
        <Textarea id="oc-body" rows={channel === "email" ? 10 : 4} value={body} maxLength={limit} onChange={(e) => setBody(e.target.value)} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="secondary" disabled={busy || body.trim().length < 20} onClick={() => submit("draft")}>Save draft</Button>
        <Button type="button" size="sm" variant="secondary" disabled={busy || body.trim().length < 20} onClick={() => submit("queue")}>Queue for sending</Button>
        <Button type="button" size="sm" disabled={busy || body.trim().length < 20} onClick={() => submit("send")}>Send now</Button>
        {state?.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-verified-800" : "text-sm text-danger-700"}>{state.message}</p>}
      </div>
    </div>
  );
}
