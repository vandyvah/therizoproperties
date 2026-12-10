"use server";

import type { z } from "zod";
import { headers } from "next/headers";
import { supabaseConfigured } from "@/lib/supabase/config";
import { turnstileOk } from "@/lib/turnstile";
import { readPhotos, storeSellSubmission } from "@/lib/sell";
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

/**
 * Phase 1: validate on the server and acknowledge. Nothing is stored or sent.
 * Phase 2 wires each action to Supabase (RLS insert), Turnstile, rate limits
 * and email notifications.
 */
function handle(schema: z.ZodType, fd: FormData, success: string, multi: string[] = []): FormState {
  if (isBot(fd)) return { ok: true, message: success }; // silently drop bots
  const parsed = schema.safeParse(formDataToObject(fd, multi));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  return { ok: true, message: `${success} ${PHASE1_NOTICE}` };
}

export async function submitEnquiry(_: FormState, fd: FormData): Promise<FormState> {
  return handle(enquirySchema, fd, "Thanks, your enquiry is on its way to the lister.");
}

export async function submitInspection(_: FormState, fd: FormData): Promise<FormState> {
  return handle(inspectionSchema, fd, "Thanks, we'll confirm an inspection slot with you.");
}

export async function submitReport(_: FormState, fd: FormData): Promise<FormState> {
  return handle(reportSchema, fd, "Thank you. Our verification team reviews every report.");
}

export async function submitMaterials(_: FormState, fd: FormData): Promise<FormState> {
  return handle(materialsSchema, fd, "Thanks. We'll confirm availability and send a quote within one working day.", ["categories"]);
}

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  return handle(contactSchema, fd, "Thanks for getting in touch. We reply within one working day.");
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
  return handle(reportFraudSchema, fd, "Thank you for reporting this. It helps protect other buyers.");
}
