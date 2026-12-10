"use server";

import type { z } from "zod";
import { headers } from "next/headers";
import { supabaseConfigured } from "@/lib/supabase/config";
import { turnstileOk } from "@/lib/turnstile";
import { readPhotos, storeSellSubmission } from "@/lib/sell";
import { storeInbox, type InboxInput } from "@/lib/inbox";
import {
  PHASE1_NOTICE,
  contactSchema,
  materialsSchema,
  enquirySchema,
  formDataToObject,
  inspectionSchema,
  isBot,
  reportFraudSchema,
  reportSchema,
  sellSchema,
  zodErrors,
  type FormState,
} from "@/lib/forms";

/** Preview builds without a database: validate and acknowledge, store nothing. */
function handle(schema: z.ZodType, fd: FormData, success: string, multi: string[] = []): FormState {
  if (isBot(fd)) return { ok: true, message: success }; // silently drop bots
  const parsed = schema.safeParse(formDataToObject(fd, multi));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  return { ok: true, message: `${success} ${PHASE1_NOTICE}` };
}

/**
 * Validate, check the bot challenge, then store in the staff inbox and notify (lib/inbox).
 * `toInbox` maps the validated form to what is stored.
 */
async function store<S extends z.ZodType>(
  schema: S, fd: FormData, success: (ref: string) => string, toInbox: (d: z.infer<S>) => InboxInput, multi: string[] = [],
): Promise<FormState> {
  const withoutRef = success("").replace(/ ?Your reference is \.?/, "");
  if (!supabaseConfigured()) return handle(schema, fd, withoutRef, multi);
  if (isBot(fd)) return { ok: true, message: withoutRef };
  const parsed = schema.safeParse(formDataToObject(fd, multi));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const h = await headers();
  const ip = h.get("x-forwarded-for") ?? h.get("x-real-ip");
  if (!(await turnstileOk(fd.get("cf-turnstile-response"), ip))) return { ok: false, message: "Please complete the security check and try again." };
  const saved = await storeInbox(toInbox(parsed.data), ip);
  if (!saved.ok) return { ok: false, message: saved.message };
  return { ok: true, message: success(saved.ref) };
}

export async function submitEnquiry(_: FormState, fd: FormData): Promise<FormState> {
  return store(enquirySchema, fd, (ref) => `Thanks, your enquiry is on its way to the lister. Your reference is ${ref}.`, (d) => ({
    kind: "enquiry", listingShortId: d.listingId, name: d.name, email: d.email, phone: d.phone || null, body: d.message,
  }));
}

export async function submitInspection(_: FormState, fd: FormData): Promise<FormState> {
  return store(inspectionSchema, fd, (ref) => `Thanks, we'll confirm an inspection slot with you. Your reference is ${ref}.`, (d) => ({
    kind: "inspection", listingShortId: d.listingId, name: d.name, email: d.email, phone: d.phone, topic: d.mode,
    body: `Would like ${d.mode === "video" ? "a video" : "an in-person"} inspection on ${d.preferredDate} (${d.timeOfDay}).`,
    details: { preferredDate: d.preferredDate, timeOfDay: d.timeOfDay, mode: d.mode },
  }));
}

export async function submitReport(_: FormState, fd: FormData): Promise<FormState> {
  return store(reportSchema, fd, (ref) => `Thank you. Our verification team reviews every report. Your reference is ${ref}.`, (d) => ({
    kind: "listing_report", listingShortId: d.listingId, email: d.email || null, topic: d.reason, body: d.details,
  }));
}

export async function submitMaterials(_: FormState, fd: FormData): Promise<FormState> {
  return store(materialsSchema, fd, (ref) => `Thanks. We'll confirm availability and send a quote within one working day. Your reference is ${ref}.`, (d) => ({
    kind: "materials", name: d.name, email: d.email, phone: d.phone, topic: d.timeline, body: d.items,
    details: { role: d.role, siteLocation: d.siteLocation, timeline: d.timeline, categories: d.categories },
  }), ["categories"]);
}

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  return store(contactSchema, fd, (ref) => `Thanks for getting in touch. We reply within one working day. Your reference is ${ref}.`, (d) => ({
    kind: "contact", name: d.name, email: d.email, phone: d.phone || null, topic: d.topic, body: d.message,
  }));
}

/** Sell to Therizo: stored with its consent record and photos, then acknowledged by email. */
export async function submitSell(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured()) {
    return handle(sellSchema, fd, "Thank you. We review every property and will contact you about next steps.", ["documents"]);
  }
  if (isBot(fd)) return { ok: true, message: "Thank you. We review every property and will contact you about next steps." };
  const h = await headers();
  const ip = h.get("x-forwarded-for") ?? h.get("x-real-ip");
  if (!(await turnstileOk(fd.get("cf-turnstile-response"), ip))) {
    return { ok: false, message: "Please complete the security check and try again." };
  }
  const parsed = sellSchema.safeParse(formDataToObject(fd, ["documents", "photos"]));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const photos = await readPhotos(fd.getAll("photos"));
  if (!photos.ok) return { ok: false, errors: { photos: photos.message }, message: photos.message };
  const saved = await storeSellSubmission(parsed.data, photos.files, ip);
  if (!saved.ok) return { ok: false, message: saved.message };
  return {
    ok: true,
    message: `Thank you. Your reference is ${saved.ref}. We review every property within two working days and have emailed you a copy of what happens next.`,
  };
}

export async function submitFraudReport(_: FormState, fd: FormData): Promise<FormState> {
  return store(reportFraudSchema, fd, (ref) => `Thank you for reporting this. It helps protect other buyers. Your reference is ${ref}.`, (d) => ({
    kind: "fraud_report", email: d.email || null, topic: d.where || null, body: d.what, details: { where: d.where ?? null },
  }));
}
