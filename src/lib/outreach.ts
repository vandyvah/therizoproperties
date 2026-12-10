import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { SITE, addressLine } from "@/lib/site";

/**
 * Outreach rules shared by the composer, the sending job and the unsubscribe page.
 * The database enforces the same rules (guard_outreach): these give staff the reason
 * before they press the button.
 */
export const CHANNELS = ["email", "sms", "whatsapp"] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_LABEL: Record<Channel, string> = { email: "Email", sms: "SMS", whatsapp: "WhatsApp" };

/** Same normalisation as public.contact_hash() in SQL: lower-case emails, 234… phone digits. */
export function normaliseContact(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (v.includes("@")) return v.toLowerCase();
  let d = v.replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 11) d = `234${d.slice(1)}`;
  return d;
}
export const contactHash = (value: string) => createHash("sha256").update(normaliseContact(value), "utf8").digest("hex");
export const contactKind = (value: string): "email" | "phone" => (value.includes("@") ? "email" : "phone");

/** Masks a contact for display on the public unsubscribe page: a***@example.com, +234 *** *** 0087. */
export function maskContact(value: string): string {
  const v = normaliseContact(value);
  if (v.includes("@")) {
    const [user, domain] = v.split("@") as [string, string];
    return `${user.slice(0, 1)}***@${domain}`;
  }
  return `+${v.slice(0, 3)} *** *** ${v.slice(-4)}`;
}

// ---------------------------------------------------------------- the lines every message carries
export const SMS_STOP_LINE = "Reply STOP to opt out.";
export const emailFooter = (unsubscribeUrl: string) =>
  `\n\n--\nTherizo (${SITE.legalName}, RC ${SITE.rcNumber}), ${addressLine()}.\nWe found your property in a public listing and wrote once to ask if you'd like to list it with us. To stop all messages from Therizo, unsubscribe here: ${unsubscribeUrl}`;

/** Adds the opt-out line if the draft lacks it, so a message is never sent without one. */
export function withOptOut(channel: Channel, body: string, unsubscribeUrl: string): string {
  const b = body.trim();
  if (channel === "email") return /unsubscribe/i.test(b) ? b : b + emailFooter(unsubscribeUrl);
  return b.includes("STOP") ? b : `${b} ${SMS_STOP_LINE}`;
}

/** Why a message can't go out as written, or an empty list. Mirrors guard_outreach(). */
export function complianceProblems(channel: Channel, body: string): string[] {
  const out: string[] = [];
  const b = body.trim();
  if (b.length < 20) out.push("The message is too short.");
  if (b.length > 5000) out.push("The message is too long.");
  if (!/therizo/i.test(b)) out.push("Say it is from Therizo.");
  if (channel === "email" && !/unsubscribe/i.test(b)) out.push("Include the unsubscribe line.");
  if (channel !== "email" && !b.includes("STOP")) out.push(`Include "${SMS_STOP_LINE}"`);
  if (channel === "sms" && b.length > 459) out.push("An SMS should stay under 3 parts (459 characters).");
  return out;
}

/** Quiet hours in Lagos time, start inclusive, end exclusive; start = end means none. */
export function inQuietHours(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  return start > end ? hour >= start || hour < end : hour >= start && hour < end;
}
export const lagosHour = (d = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Lagos" }).format(d));

// ---------------------------------------------------------------- signed unsubscribe links
/** HMAC so a link only unsubscribes the contact it was made for. */
export function unsubscribeSignature(contact: string, secret: string): string {
  return createHmac("sha256", secret).update(`unsubscribe:${normaliseContact(contact)}`).digest("base64url").slice(0, 32);
}
export function verifyUnsubscribe(contact: string, sig: string, secret: string): boolean {
  if (!secret || !sig) return false;
  const want = Buffer.from(unsubscribeSignature(contact, secret));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
export function unsubscribeUrl(base: string, contact: string, secret: string): string {
  const c = Buffer.from(normaliseContact(contact), "utf8").toString("base64url");
  return `${base.replace(/\/+$/, "")}/unsubscribe?c=${c}&s=${unsubscribeSignature(contact, secret)}`;
}
export const decodeContact = (c: string) => {
  try { return Buffer.from(c, "base64url").toString("utf8"); } catch { return ""; }
};
