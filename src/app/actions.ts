"use server";

import type { z } from "zod";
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

export async function submitSell(_: FormState, fd: FormData): Promise<FormState> {
  return handle(sellSchema, fd, "Thank you. We review every property and will contact you about next steps.", ["documents"]);
}

export async function submitFraudReport(_: FormState, fd: FormData): Promise<FormState> {
  return handle(reportFraudSchema, fd, "Thank you for reporting this. It helps protect other buyers.");
}
