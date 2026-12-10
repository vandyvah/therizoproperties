"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { loadResearch, parseResearch } from "@/lib/sonar-load";
import { writeWithAi } from "@/lib/llm";
import { leadSummaryPrompt, outreachDraftPrompt, parseReplyClass, replyClassificationPrompt, splitEmailDraft, type LeadFacts } from "@/lib/llm-prompts";
import { CHANNELS, complianceProblems, unsubscribeUrl, withOptOut, type Channel } from "@/lib/outreach";
import { sendOneNow, type OutreachRow } from "@/lib/outreach-send";
import { suppress, unsubscribeSecret } from "@/lib/suppression";
import { CONSENT_LINK_DAYS } from "@/lib/consent";
import { absoluteUrl } from "@/lib/site";
import type { FormState } from "@/lib/forms";

/**
 * Sonar and outreach actions. Reads and writes run as the signed-in staff member, so the
 * database applies is_staff(), the outreach guard and the audit log. Only research loading
 * and AI logging use the service role, after requireStaff().
 */
export type LeadKind = "property" | "supplier";
const table = (k: LeadKind) => (k === "property" ? "property_leads" : "supplier_leads");
const leadPath = (k: LeadKind, id: string) => (k === "property" ? `/command-center/sonar/${id}` : `/command-center/suppliers/${id}`);
const fail = (e: { message: string } | null | undefined): FormState => ({ ok: false, message: e?.message ?? "Something went wrong." });
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// ---------------------------------------------------------------- research loader
export async function loadResearchAction(fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const parsed = parseResearch(str(fd, "json"));
  if (!parsed.ok) return { ok: false, message: parsed.message };
  try {
    const r = await loadResearch(parsed.batch, user.id);
    revalidatePath("/command-center/sonar");
    const errs = r.errors.length ? ` ${r.errors.length} problem${r.errors.length === 1 ? "" : "s"}: ${r.errors.slice(0, 3).join("; ")}` : "";
    return { ok: r.errors.length === 0, message: `Loaded: ${r.created} new lead${r.created === 1 ? "" : "s"} from ${r.found} find${r.found === 1 ? "" : "s"}, ${r.duplicates} duplicate${r.duplicates === 1 ? "" : "s"} skipped.${errs}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

// ---------------------------------------------------------------- lead stage
export async function setLeadStage(kind: LeadKind, id: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const stage = str(fd, "stage");
  if (!["new", "reviewing", "rejected"].includes(stage)) return { ok: false, message: "Choose a stage." };
  const reason = str(fd, "reason") || null;
  if (stage === "rejected" && !reason) return { ok: false, message: "Say why it's rejected, so nobody re-adds it." };
  const sb = await supabaseServer();
  const patch = kind === "property" ? { stage, rejected_reason: stage === "rejected" ? reason : null } : { stage };
  const { error } = await sb.from(table(kind)).update(patch).eq("id", id);
  if (error) return fail(error);
  revalidatePath(leadPath(kind, id));
  return { ok: true, message: "Saved" };
}

export async function moveLeadToDeals(id: string): Promise<FormState> {
  const user = await requireStaff();
  const sb = await supabaseServer();
  const { data: l } = await sb.from("property_leads").select("ref, title, city_slug, area_id, kind, bedrooms, title_type, price_ngn, source_url, acquisition_id").eq("id", id).single();
  if (!l) return { ok: false, message: "Lead not found." };
  if (l.acquisition_id) redirect(`/command-center/deals/${l.acquisition_id}`);
  const { data: deal, error } = await sb.from("acquisitions").insert({
    title: l.title.slice(0, 140), source: "sonar", city_slug: l.city_slug, area_id: l.area_id, title_type: l.title_type,
    asking_price_ngn: l.price_ngn, created_by: user.id,
  }).select("id").single();
  if (error || !deal) return fail(error);
  await sb.from("acquisition_notes").insert({ acquisition_id: deal.id, body: `From sonar lead ${l.ref}: ${l.source_url}`, author_id: user.id }).then(() => undefined, () => undefined);
  await sb.from("property_leads").update({ stage: "moved_to_deals", acquisition_id: deal.id }).eq("id", id);
  redirect(`/command-center/deals/${deal.id}`);
}

// ---------------------------------------------------------------- AI writer (writes only)
async function leadFacts(kind: LeadKind, id: string): Promise<(LeadFacts & { description?: string | null }) | null> {
  const sb = await supabaseServer();
  if (kind === "property") {
    const { data: l } = await sb.from("property_leads").select("title, description, city_slug, kind, bedrooms, purpose, price_ngn, title_type, signals, source_url, found_at, contact_name, areas(name)").eq("id", id).single();
    if (!l) return null;
    const area = (Array.isArray(l.areas) ? l.areas[0] : l.areas) as { name: string } | null;
    return { title: l.title, description: l.description, area: area?.name, city: l.city_slug, kind: l.kind, bedrooms: l.bedrooms, purpose: l.purpose,
      price_ngn: l.price_ngn, title_type: l.title_type, signals: l.signals, source_url: l.source_url, found_at: l.found_at, contact_first_name: l.contact_name?.split(/\s+/)[0] ?? null };
  }
  const { data: s } = await sb.from("supplier_leads").select("maker, category, products, country, website, evidence_urls, found_at, contact_name").eq("id", id).single();
  if (!s) return null;
  return { title: `${s.maker} (${s.category})`, description: s.products, city: s.country, source_url: s.website ?? s.evidence_urls?.[0] ?? "", found_at: s.found_at, contact_first_name: s.contact_name?.split(/\s+/)[0] ?? null };
}

export type DraftState = FormState & { subject?: string | null; body?: string };

export async function draftWithAi(kind: LeadKind, id: string, channel: Channel): Promise<DraftState> {
  const user = await requireStaff();
  if (kind === "supplier") return { ok: false, message: "Supplier messages are written by hand for now (the AI prompt covers property owners)." };
  const facts = await leadFacts(kind, id);
  if (!facts) return { ok: false, message: "Lead not found." };
  const r = await writeWithAi("outreach_draft", outreachDraftPrompt(facts, channel), { relatedId: id, userId: user.id });
  if (!r.ok) return { ok: false, message: r.message };
  const d = channel === "email" ? splitEmailDraft(r.text) : { subject: null, body: r.text.trim() };
  return { ok: true, message: "Drafted. Read it, edit it, then save or send.", ...d };
}

export async function summariseLead(kind: LeadKind, id: string): Promise<FormState> {
  const user = await requireStaff();
  const facts = await leadFacts(kind, id);
  if (!facts) return { ok: false, message: "Lead not found." };
  const r = await writeWithAi("lead_summary", leadSummaryPrompt(facts), { relatedId: id, userId: user.id });
  if (!r.ok) return { ok: false, message: r.message };
  const sb = await supabaseServer();
  const { error } = await sb.from(table(kind)).update({ summary: r.text.trim().slice(0, 1200) }).eq("id", id);
  if (error) return fail(error);
  revalidatePath(leadPath(kind, id));
  return { ok: true, message: "Summary written." };
}

// ---------------------------------------------------------------- outreach composer
export async function saveOutreach(kind: LeadKind, id: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const channel = str(fd, "channel") as Channel;
  if (!CHANNELS.includes(channel)) return { ok: false, message: "Choose a channel." };
  const intent = str(fd, "intent");
  if (!["draft", "queue", "send"].includes(intent)) return { ok: false, message: "Choose what to do with it." };
  if (!unsubscribeSecret()) return { ok: false, message: "UNSUBSCRIBE_SECRET isn't set, so the opt-out link can't be made. Ask the admin to add it in Vercel." };

  const sb = await supabaseServer();
  const { data: lead } = kind === "property"
    ? await sb.from("property_leads").select("contact_email, contact_phone, stage").eq("id", id).single()
    : await sb.from("supplier_leads").select("contact_email, stage").eq("id", id).single();
  if (!lead) return { ok: false, message: "Lead not found." };
  if (lead.stage === "opted_out") return { ok: false, message: "This contact opted out. Therizo never contacts them again." };
  // Only the contact details published for this sale; never anything else.
  const published = channel === "email" ? lead.contact_email : (lead as { contact_phone?: string | null }).contact_phone;
  if (!published) return { ok: false, message: `This lead has no published ${channel === "email" ? "email address" : "phone number"}.` };

  const subject = channel === "email" ? str(fd, "subject").slice(0, 120) || null : null;
  if (channel === "email" && !subject) return { ok: false, message: "Add a subject." };
  const body = withOptOut(channel, str(fd, "body"), unsubscribeUrl(absoluteUrl("/"), published, unsubscribeSecret()));
  const problems = complianceProblems(channel, body);
  if (problems.length) return { ok: false, message: problems.join(" ") };

  const { data: row, error } = await sb.from("outreach_messages").insert({
    [kind === "property" ? "property_lead_id" : "supplier_lead_id"]: id,
    channel, recipient: published.trim(), subject, body,
    status: intent === "queue" ? "queued" : "draft", drafted_by: str(fd, "drafted_by") === "ai" ? "ai" : "staff",
    approved_by: intent === "draft" ? null : user.id, created_by: user.id,
  }).select("id, channel, recipient, subject, body, property_lead_id, supplier_lead_id").single();
  if (error || !row) return fail(error);
  revalidatePath(leadPath(kind, id));
  if (intent === "send") {
    const r = await sendOneNow(sb, row as OutreachRow);
    revalidatePath(leadPath(kind, id));
    return { ok: r.ok, message: r.ok ? "Sent." : `${r.message} It's saved as a draft.` };
  }
  return { ok: true, message: intent === "queue" ? "Queued: the sending job sends it within the limits in Settings." : "Saved as a draft." };
}

export async function outreachAction(kind: LeadKind, leadId: string, messageId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const what = str(fd, "do");
  const sb = await supabaseServer();
  const { data: m } = await sb.from("outreach_messages").select("id, channel, recipient, subject, body, status, property_lead_id, supplier_lead_id").eq("id", messageId).single();
  if (!m) return { ok: false, message: "Message not found." };
  let res: FormState;
  if (what === "send" && ["draft", "queued", "failed"].includes(m.status)) {
    const r = await sendOneNow(sb, m as OutreachRow);
    res = { ok: r.ok, message: r.message };
  } else if (what === "queue" && ["draft", "failed"].includes(m.status)) {
    const { error } = await sb.from("outreach_messages").update({ status: "queued", queued_at: new Date().toISOString() }).eq("id", messageId);
    res = error ? fail(error) : { ok: true, message: "Queued." };
  } else if (what === "cancel" && ["draft", "queued", "failed"].includes(m.status)) {
    const { error } = await sb.from("outreach_messages").update({ status: "cancelled" }).eq("id", messageId);
    res = error ? fail(error) : { ok: true, message: "Cancelled." };
  } else res = { ok: false, message: "That can't be done to this message." };
  revalidatePath(leadPath(kind, leadId));
  return res;
}

// ---------------------------------------------------------------- replies
export async function logReply(kind: LeadKind, id: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const channel = str(fd, "channel") as Channel;
  const from = str(fd, "from_contact");
  const body = str(fd, "body");
  if (!CHANNELS.includes(channel) || !from || !body) return { ok: false, message: "Channel, who it's from and what they said are all needed." };
  let classification = str(fd, "classification") || null;
  if (classification === "ai") {
    const r = await writeWithAi("reply_classification", replyClassificationPrompt(body), { relatedId: id, userId: user.id });
    classification = r.ok ? parseReplyClass(r.text) : null;
    if (!r.ok) return { ok: false, message: `${r.message} Choose the type yourself.` };
  }
  if (classification && !["interested", "not_interested", "opt_out", "question", "other"].includes(classification)) classification = null;
  const sb = await supabaseServer();
  const { error } = await sb.from("outreach_replies").insert({
    [kind === "property" ? "property_lead_id" : "supplier_lead_id"]: id, channel, from_contact: from, body: body.slice(0, 5000), classification, logged_by: user.id,
  });
  if (error) return fail(error);
  revalidatePath(leadPath(kind, id));
  return { ok: true, message: classification === "opt_out" ? "Logged. They are on the suppression list and will never be contacted again." : `Logged${classification ? ` as ${classification.replace("_", " ")}` : ""}.` };
}

// ---------------------------------------------------------------- consent links
export type ConsentLinkState = FormState & { url?: string };

export async function createConsentLink(leadId: string): Promise<ConsentLinkState> {
  const user = await requireStaff();
  const sb = await supabaseServer();
  const { data: lead } = await sb.from("property_leads").select("stage, contact_email, contact_phone").eq("id", leadId).single();
  if (!lead) return { ok: false, message: "Lead not found." };
  if (lead.stage === "opted_out" || lead.stage === "rejected") return { ok: false, message: "Not for a lead that opted out or was rejected." };
  const token = randomBytes(24).toString("base64url");
  const { error } = await sb.from("consent_requests").insert({
    token_hash: createHash("sha256").update(token, "utf8").digest("hex"), property_lead_id: leadId,
    recipient: lead.contact_email ?? lead.contact_phone ?? null, expires_at: new Date(Date.now() + CONSENT_LINK_DAYS * 86_400_000).toISOString(), created_by: user.id,
  });
  if (error) return fail(error);
  if (!["consented", "moved_to_deals"].includes(lead.stage)) await sb.from("property_leads").update({ stage: "consent_sent" }).eq("id", leadId);
  revalidatePath(`/command-center/sonar/${leadId}`);
  return { ok: true, message: `Link made. It works for ${CONSENT_LINK_DAYS} days and is shown only now: copy it into your message.`, url: absoluteUrl(`/consent/${token}`) };
}

export async function revokeConsentLink(leadId: string, requestId: string): Promise<FormState> {
  await requireStaff();
  const sb = await supabaseServer();
  const { error } = await sb.from("consent_requests").update({ revoked_at: new Date().toISOString() }).eq("id", requestId).is("completed_at", null);
  if (error) return fail(error);
  revalidatePath(`/command-center/sonar/${leadId}`);
  return { ok: true, message: "Withdrawn." };
}

// ---------------------------------------------------------------- sources
export async function updateSource(key: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const enabled = fd.get("enabled") === "on";
  const note = str(fd, "terms_note") || null;
  const reviewed = str(fd, "terms_reviewed_at") || null;
  if (enabled && !reviewed) return { ok: false, message: "Record when the site's terms and robots.txt were reviewed before enabling it." };
  const sb = await supabaseServer();
  const { error } = await sb.from("sonar_sources").update({ enabled, terms_note: note, terms_reviewed_at: reviewed }).eq("key", key);
  if (error) return fail(error);
  revalidatePath("/command-center/sonar/sources");
  return { ok: true, message: "Saved" };
}

// ---------------------------------------------------------------- suppression and settings
export async function addSuppression(fd: FormData): Promise<FormState> {
  await requireStaff();
  const contact = str(fd, "contact");
  if (!contact) return { ok: false, message: "Enter an email or phone number." };
  const ok = await suppress(contact, "staff", str(fd, "reason") || "Added by staff");
  revalidatePath("/command-center/settings");
  return ok ? { ok: true, message: "Added. They will never be contacted again." } : { ok: false, message: "Couldn't add it." };
}

export async function saveOutreachSettings(fd: FormData): Promise<FormState> {
  await requireStaff();
  const n = (k: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.trunc(Number(fd.get(k) ?? 0) || 0)));
  const rows = [
    { key: "outreach_paused", value: fd.get("paused") === "on" },
    { key: "outreach_auto_send", value: { email: fd.get("auto_email") === "on", sms: fd.get("auto_sms") === "on", whatsapp: fd.get("auto_whatsapp") === "on" } },
    { key: "outreach_daily_cap", value: { email: n("cap_email", 0, 500), sms: n("cap_sms", 0, 500), whatsapp: n("cap_whatsapp", 0, 500) } },
    { key: "outreach_quiet_hours", value: { start: n("quiet_start", 0, 23), end: n("quiet_end", 0, 23) } },
    { key: "llm_daily_cap_usd", value: Math.min(50, Math.max(0, Number(fd.get("llm_cap") ?? 1) || 0)) },
    { key: "sonar_score_threshold", value: n("threshold", 0, 100) },
    { key: "inbox_retention_months", value: n("retention", 6, 84) },
  ];
  const sb = await supabaseServer();
  const { error } = await sb.from("settings").upsert(rows);
  if (error) return fail(error);
  revalidatePath("/command-center/settings");
  return { ok: true, message: "Saved" };
}

/** One click stops all sending, whatever else is switched on. */
export async function setOutreachPaused(paused: boolean): Promise<FormState> {
  await requireStaff();
  const sb = await supabaseServer();
  const { error } = await sb.from("settings").upsert({ key: "outreach_paused", value: paused });
  if (error) return fail(error);
  revalidatePath("/command-center", "layout");
  return { ok: true, message: paused ? "All outreach is paused." : "Outreach resumed (within the switches and caps)." };
}

// ---------------------------------------------------------------- inbox
export async function updateInboxItem(id: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const status = str(fd, "status");
  if (!["new", "in_progress", "closed"].includes(status)) return { ok: false, message: "Choose a status." };
  const sb = await supabaseServer();
  const { error } = await sb.from("inbox_items").update({
    status, resolution: str(fd, "resolution") || null, assigned_to: status === "in_progress" ? user.id : undefined,
  }).eq("id", id);
  if (error) return fail(error);
  revalidatePath(`/command-center/inbox/${id}`);
  revalidatePath("/command-center/inbox");
  return { ok: true, message: "Saved" };
}
