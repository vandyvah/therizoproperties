"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { decodeContact, verifyUnsubscribe } from "@/lib/outreach";
import { suppress, unsubscribeSecret } from "@/lib/suppression";
import { supabaseConfigured } from "@/lib/supabase/config";
import { turnstileOk } from "@/lib/turnstile";
import { isBot, type FormState } from "@/lib/forms";

const DONE = "Done. Therizo will not contact you again at that address or number. If a message was already on its way, it has been cancelled.";

/** From a signed link in one of our messages: no typing needed. */
export async function unsubscribeSigned(_: FormState, fd: FormData): Promise<FormState> {
  const contact = decodeContact(String(fd.get("c") ?? ""));
  if (!contact || !verifyUnsubscribe(contact, String(fd.get("s") ?? ""), unsubscribeSecret())) {
    return { ok: false, message: "This link isn't valid. Enter your email or phone number below instead." };
  }
  if (!supabaseConfigured()) return { ok: true, message: DONE };
  return (await suppress(contact, "unsubscribe_page", "Signed unsubscribe link")) ? { ok: true, message: DONE } : { ok: false, message: "Sorry, that didn't work. Please email us and we'll do it by hand." };
}

const manual = z.object({
  contact: z.string().trim().min(5, "Enter your email address or phone number").max(200)
    .refine((v) => z.string().email().safeParse(v).success || /^[+\d][\d\s()-]{6,20}$/.test(v), "Enter a valid email address or phone number"),
});

/** Anyone may ask us to stop contacting an address or number; stopping is always safe. */
export async function unsubscribeManual(_: FormState, fd: FormData): Promise<FormState> {
  if (isBot(fd)) return { ok: true, message: DONE };
  const parsed = manual.safeParse({ contact: fd.get("contact") });
  if (!parsed.success) return { ok: false, errors: { contact: parsed.error.issues[0]!.message }, message: "Please check the highlighted field." };
  if (!supabaseConfigured()) return { ok: true, message: DONE };
  const h = await headers();
  if (!(await turnstileOk(fd.get("cf-turnstile-response"), h.get("x-forwarded-for")))) return { ok: false, message: "Please complete the security check and try again." };
  return (await suppress(parsed.data.contact, "unsubscribe_page", "Unsubscribe form")) ? { ok: true, message: DONE } : { ok: false, message: "Sorry, that didn't work. Please email us and we'll do it by hand." };
}
