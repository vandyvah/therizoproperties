"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { CONSENT_TEXT } from "@/lib/consent";
import { PROPERTY_TYPES } from "@/lib/constants";
import { TITLE_TYPES } from "@/lib/listing-form";
import { zodErrors, type FormState } from "@/lib/forms";

const schema = z.object({
  signer_name: z.string().trim().min(2, "Enter your full name").max(120),
  signer_role: z.enum(["owner", "agent"], { message: "Are you the owner or their agent?" }),
  title: z.string().trim().min(10, "Give the listing a title of 10 characters or more").max(120),
  kind: z.enum(PROPERTY_TYPES as [string, ...string[]], { message: "Choose the property type" }),
  purpose: z.enum(["buy", "rent"]),
  price_ngn: z.string().transform((v) => Number(v.replace(/[^\d]/g, ""))).pipe(z.number().int().positive("Enter the price")),
  title_type: z.enum(TITLE_TYPES as [string, ...string[]], { message: "Choose the title document" }),
  area_id: z.string().uuid("Choose the area"),
  bedrooms: z.string().optional().transform((v) => (v ? Number(v) : null)).pipe(z.number().int().min(0).max(30).nullable()),
  agree: z.literal("on", { message: "Tick the box to give your consent" }),
});

export async function giveConsent(token: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser(`/consent/${token}`);
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const d = parsed.data;
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("complete_consent", {
    _token: token, _signer_name: d.signer_name, _signer_role: d.signer_role, _consent_text: CONSENT_TEXT,
    _title: d.title, _kind: d.kind, _purpose: d.purpose, _price_ngn: d.price_ngn, _title_type: d.title_type, _area_id: d.area_id, _bedrooms: d.bedrooms,
  });
  if (error) return { ok: false, message: error.message };
  redirect(`/account/listings/${data}?consented=1`);
}
