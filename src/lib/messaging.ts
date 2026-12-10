import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toTermiiNumber } from "./messaging-format";

export { toTermiiNumber };

/**
 * Email (Resend) and SMS (Termii) behind one small interface. Without API keys
 * (local work, previews) nothing is sent: the message is written to the server log
 * and to notifications_log with status "logged", so tests and demos never reach
 * a real person.
 */
export interface OutboundEmail { to: string; subject: string; text: string; template: string; relatedId?: string; headers?: Record<string, string> }
export interface OutboundSms { to: string; text: string; template: string; relatedId?: string }

const FROM = process.env.EMAIL_FROM ?? "Therizo <hello@therizoproperties.com>";

async function log(db: SupabaseClient | null, row: Record<string, unknown>) {
  if (db) await db.from("notifications_log").insert(row).then(() => undefined, () => undefined);
}

export async function sendEmail(db: SupabaseClient | null, m: OutboundEmail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email not sent: no RESEND_API_KEY] to=${m.to} subject="${m.subject}"\n${m.text}`);
    await log(db, { channel: "email", recipient: m.to, template: m.template, status: "logged", related_id: m.relatedId ?? null });
    return true;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [m.to], subject: m.subject, text: m.text, ...(m.headers ? { headers: m.headers } : {}) }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    await log(db, { channel: "email", recipient: m.to, template: m.template, status: res.ok ? "sent" : "failed", provider_id: body.id ?? null, error: res.ok ? null : body.message ?? String(res.status), related_id: m.relatedId ?? null });
    return res.ok;
  } catch (e) {
    await log(db, { channel: "email", recipient: m.to, template: m.template, status: "failed", error: String(e), related_id: m.relatedId ?? null });
    return false;
  }
}

export async function sendSms(db: SupabaseClient | null, m: OutboundSms): Promise<boolean> {
  const key = process.env.TERMII_API_KEY;
  const to = toTermiiNumber(m.to);
  if (!to) return false;
  if (!key) {
    console.info(`[sms not sent: no TERMII_API_KEY] to=${to} "${m.text}"`);
    await log(db, { channel: "sms", recipient: to, template: m.template, status: "logged", related_id: m.relatedId ?? null });
    return true;
  }
  try {
    // Each Termii account has its own API address (dashboard → Overview → Base URL).
    const base = (process.env.TERMII_BASE_URL || "https://v4.api.termii.com").replace(/\/+$/, "");
    const res = await fetch(`${base}/api/sms/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: key, to, from: process.env.TERMII_SENDER_ID || "Therizo", sms: m.text, type: "plain", channel: process.env.TERMII_CHANNEL ?? "dnd" }),
    });
    const body = (await res.json().catch(() => ({}))) as { code?: string; message_id?: string; message?: string };
    const ok = res.ok && (!body.code || body.code === "ok");
    await log(db, { channel: "sms", recipient: to, template: m.template, status: ok ? "sent" : "failed", provider_id: body.message_id ?? null, error: ok ? null : body.message ?? String(res.status), related_id: m.relatedId ?? null });
    return ok;
  } catch (e) {
    await log(db, { channel: "sms", recipient: to, template: m.template, status: "failed", error: String(e), related_id: m.relatedId ?? null });
    return false;
  }
}
