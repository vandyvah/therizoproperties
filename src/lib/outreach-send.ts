import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail, sendSms } from "@/lib/messaging";
import { normaliseContact, unsubscribeSignature, type Channel } from "@/lib/outreach";
import { supabaseAdmin } from "@/lib/supabase/server";
import { unsubscribeSecret } from "@/lib/suppression";
import { SITE, absoluteUrl } from "@/lib/site";

/**
 * Sends outreach. Two callers:
 *  - the scheduled job (service role): obeys the pause switch, the per-channel auto-send switch,
 *    quiet hours and the daily cap;
 *  - "Send now" by staff (their own session): obeys the pause switch and the daily cap.
 * The database re-checks every rule when the row is marked sent (guard_outreach), and the
 * suppression list is checked again right before each send.
 */
export interface OutreachRow { id: string; channel: Channel; recipient: string; subject: string | null; body: string; property_lead_id: string | null; supplier_lead_id: string | null }

/** A channel can only really send once its provider is connected; otherwise nothing leaves. */
export function channelReady(channel: Channel): string | null {
  if (!unsubscribeSecret()) return "UNSUBSCRIBE_SECRET is not set, so unsubscribe links can't be signed";
  if (channel === "email" && !process.env.RESEND_API_KEY) return "Email isn't connected (RESEND_API_KEY)";
  if (channel === "sms" && !process.env.TERMII_API_KEY) return "SMS isn't connected (TERMII_API_KEY)";
  if (channel === "whatsapp") return "WhatsApp needs an approved message template first";
  return null;
}

export const blockReason = async (channel: Channel, byJob: boolean): Promise<string | null> => {
  const { data, error } = await supabaseAdmin().rpc("outreach_block_reason", { _channel: channel, _by_job: byJob });
  if (error) return error.message;
  return (data as string | null) ?? null;
};

async function deliver(m: OutreachRow): Promise<boolean> {
  const db = supabaseAdmin();
  if (m.channel === "email") {
    const c = Buffer.from(normaliseContact(m.recipient), "utf8").toString("base64url");
    const oneClick = absoluteUrl(`/api/unsubscribe?c=${c}&s=${unsubscribeSignature(m.recipient, unsubscribeSecret())}`);
    return sendEmail(db, {
      to: m.recipient, subject: m.subject || "A note from Therizo", text: m.body, template: "outreach", relatedId: m.id,
      headers: { "List-Unsubscribe": `<${oneClick}>, <mailto:${SITE.email}?subject=Unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
  }
  return sendSms(db, { to: m.recipient, text: m.body, template: "outreach", relatedId: m.id });
}

async function stillAllowed(recipient: string): Promise<boolean> {
  const { data } = await supabaseAdmin().rpc("is_suppressed", { _contact: recipient });
  return data === false;
}

/** Marks the lead as contacted after its first message goes out. */
async function markContacted(db: SupabaseClient, m: OutreachRow) {
  if (m.property_lead_id) await db.from("property_leads").update({ stage: "contacted" }).eq("id", m.property_lead_id).in("stage", ["new", "reviewing"]);
  if (m.supplier_lead_id) await db.from("supplier_leads").update({ stage: "contacted" }).eq("id", m.supplier_lead_id).in("stage", ["new", "reviewing"]);
}

/** Staff "Send now": `asStaff` is the staff member's own client, so the database applies staff rules and the audit log. */
export async function sendOneNow(asStaff: SupabaseClient, m: OutreachRow): Promise<{ ok: boolean; message: string }> {
  const notReady = channelReady(m.channel);
  if (notReady) return { ok: false, message: `Not sent: ${notReady}.` };
  const why = await blockReason(m.channel, false);
  if (why) return { ok: false, message: `Not sent: ${why}.` };
  if (!(await stillAllowed(m.recipient))) {
    await supabaseAdmin().from("outreach_messages").update({ status: "cancelled", error: "Contact opted out" }).eq("id", m.id);
    return { ok: false, message: "Not sent: this contact has opted out." };
  }
  const ok = await deliver(m);
  if (!ok) {
    await asStaff.from("outreach_messages").update({ status: "failed", error: "The provider refused it; see the message log" }).eq("id", m.id);
    return { ok: false, message: "The provider didn't accept it. It's marked failed; check the address or number." };
  }
  const { error } = await asStaff.from("outreach_messages").update({ status: "sent" }).eq("id", m.id);
  if (error) return { ok: false, message: `Sent, but not recorded: ${error.message}` };
  await markContacted(asStaff, m);
  return { ok: true, message: "Sent." };
}

/** The scheduled job: send what is queued, oldest first, within the limits. */
export async function sendQueued(limit = 25): Promise<{ sent: number; failed: number; held: Record<string, string> }> {
  const db = supabaseAdmin();
  const held: Record<string, string> = {};
  let sent = 0;
  let failed = 0;
  const { data: queue } = await db.from("outreach_messages")
    .select("id, channel, recipient, subject, body, property_lead_id, supplier_lead_id")
    .eq("status", "queued").order("queued_at", { ascending: true }).limit(limit);
  for (const m of (queue ?? []) as OutreachRow[]) {
    if (held[m.channel]) continue;
    const why = channelReady(m.channel) ?? (await blockReason(m.channel, true));
    if (why) { held[m.channel] = why; continue; }
    if (!(await stillAllowed(m.recipient))) {
      await db.from("outreach_messages").update({ status: "cancelled", error: "Contact opted out" }).eq("id", m.id);
      continue;
    }
    if (await deliver(m)) {
      const { error } = await db.from("outreach_messages").update({ status: "sent" }).eq("id", m.id);
      if (error) { held[m.channel] = error.message; continue; }
      await markContacted(db, m);
      sent++;
    } else {
      await db.from("outreach_messages").update({ status: "failed", error: "The provider refused it; see the message log" }).eq("id", m.id);
      failed++;
    }
  }
  return { sent, failed, held };
}
