"use server";

import { safeNext } from "@/lib/urls";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { formDataToObject, isBot, zodErrors, type FormState } from "@/lib/forms";
import { listingSchema, signInSchema, signUpSchema, DOC_TYPES } from "@/lib/listing-form";
import { getProfile, requireUser } from "@/lib/auth";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { refreshPublicListings } from "@/lib/public-refresh";
import { supabaseConfigured } from "@/lib/supabase/config";
import { turnstileOk } from "@/lib/turnstile";
import { sendSms, toTermiiNumber } from "@/lib/messaging";
import { hashOtp, newOtp, otpMatches, OTP_MAX_ATTEMPTS, OTP_MAX_PER_HOUR, OTP_TTL_MINUTES } from "@/lib/otp";
import { newReference, validateCart, type PlanRow } from "@/lib/billing";
import { paystack } from "@/lib/payments/paystack";
import { notifyStaffSubmitted } from "@/lib/notify";
import { absoluteUrl } from "@/lib/site";
import { slugify } from "@/lib/urls";

const NOT_READY: FormState = { ok: false, message: "Accounts are not switched on in this preview build yet." };

// ---------------------------------------------------------------- sign up / in / out
export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured()) return NOT_READY;
  if (isBot(fd)) return { ok: true, message: "Check your email to confirm your account." };
  const h = await headers();
  if (!(await turnstileOk(fd.get("cf-turnstile-response"), h.get("x-forwarded-for")))) {
    return { ok: false, message: "Please complete the spam check and try again." };
  }
  const parsed = signUpSchema.safeParse(formDataToObject(fd));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const v = parsed.data;
  const sb = await supabaseServer();
  const { error } = await sb.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      emailRedirectTo: absoluteUrl(`/auth/confirm${safeNext(fd.get("next")) !== "/account" ? `?next=${encodeURIComponent(safeNext(fd.get("next")))}` : ""}`),
      data: { full_name: v.full_name, phone: toTermiiNumber(v.phone), account_type: v.account_type, company: v.company ?? "" },
    },
  });
  if (error) {
    const msg = /registered|exists/i.test(error.message) ? "An account with this email already exists. Sign in instead." : "We couldn't create the account. Please try again.";
    return { ok: false, message: msg };
  }
  return { ok: true, message: `Almost there. We've sent a confirmation link to ${v.email}. Open it to finish setting up your account.` };
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured()) return NOT_READY;
  const parsed = signInSchema.safeParse(formDataToObject(fd));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword(parsed.data);
  if (error) {
    return { ok: false, message: /confirm/i.test(error.message) ? "Please confirm your email first: open the link we sent you." : "That email and password don't match." };
  }
  redirect(safeNext(fd.get("next")));
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/");
}

// ---------------------------------------------------------------- phone verification
export async function sendPhoneCode(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/account/verify-phone");
  const profile = await getProfile();
  const phoneInput = String(fd.get("phone") ?? profile?.phone ?? "");
  const phone = toTermiiNumber(phoneInput);
  if (!phone) return { ok: false, errors: { phone: "Enter a Nigerian mobile number" }, message: "Please check the number." };

  const admin = supabaseAdmin();
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await admin.from("phone_otps").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= OTP_MAX_PER_HOUR) return { ok: false, message: "Too many codes requested. Please wait an hour and try again." };

  if (profile?.phone !== phone) {
    // A new number must be verified again.
    await admin.from("profiles").update({ phone, phone_verified_at: null }).eq("user_id", user.id);
  }
  const code = newOtp();
  await admin.from("phone_otps").insert({
    user_id: user.id,
    phone,
    code_hash: hashOtp(code, user.id),
    expires_at: new Date(Date.now() + OTP_TTL_MINUTES * 60_000).toISOString(),
  });
  const sent = await sendSms(admin, { to: phone, template: "phone_otp", text: `Your Therizo code is ${code}. It expires in ${OTP_TTL_MINUTES} minutes. Never share it.` });
  if (!sent) return { ok: false, message: "We couldn't send the SMS. Check the number and try again." };
  const next = safeNext(fd.get("next"));
  redirect(`/account/verify-phone?sent=1${next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`);
}

export async function verifyPhoneCode(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/account/verify-phone");
  const code = String(fd.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { ok: false, errors: { code: "Enter the 6-digit code" } };
  const admin = supabaseAdmin();
  const { data: otp } = await admin.from("phone_otps").select("*").eq("user_id", user.id).is("consumed_at", null)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!otp || new Date(otp.expires_at) < new Date()) return { ok: false, message: "That code has expired. Send a new one." };
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, message: "Too many wrong tries. Send a new code." };
  if (!otpMatches(code, user.id, otp.code_hash)) {
    await admin.from("phone_otps").update({ attempts: otp.attempts + 1 }).eq("id", otp.id);
    return { ok: false, errors: { code: "That code isn't right" } };
  }
  await admin.from("phone_otps").update({ consumed_at: new Date().toISOString() }).eq("id", otp.id);
  await admin.from("profiles").update({ phone: otp.phone, phone_verified_at: new Date().toISOString() }).eq("user_id", user.id);
  redirect(safeNext(fd.get("next")));
}

// ---------------------------------------------------------------- listings
async function areaId(city: string, area: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("areas").select("id").eq("city_slug", city).eq("slug", area).maybeSingle();
  return data?.id as string | undefined;
}

export async function saveListing(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/account/listings/new");
  const parsed = listingSchema.safeParse(formDataToObject(fd, ["features"]));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Please check the highlighted fields." };
  const { area_slug, ...v } = parsed.data;
  const area = await areaId(v.city_slug, area_slug);
  if (!area) return { ok: false, errors: { area_slug: "Choose an area from the list" } };

  const row = {
    ...v,
    area_id: area,
    slug: slugify(v.title),
    price_period: v.purpose === "rent" ? "per-year" : "total",
    bedrooms: v.kind === "land" ? null : v.bedrooms ?? null,
    bathrooms: v.kind === "land" ? null : v.bathrooms ?? null,
    size_sqm: v.size_sqm ?? null,
    plot_sqm: v.plot_sqm ?? null,
    parking: v.parking ?? null,
    furnishing: v.furnishing ?? null,
    completion: v.completion ?? null,
  };
  const sb = await supabaseServer();
  const id = fd.get("id");
  if (typeof id === "string" && id) {
    const { error } = await sb.from("listings").update(row).eq("id", id).eq("lister_id", user.id);
    if (error) return { ok: false, message: error.message.includes("Verified details") ? error.message : "We couldn't save your changes. Please try again." };
    await refreshPublicListings(); // a live listing's description or features may have changed
    redirect(`/account/listings/${id}?saved=1`);
  }
  const { data, error } = await sb.from("listings").insert({ ...row, lister_id: user.id }).select("id").single();
  if (error || !data) return { ok: false, message: "We couldn't save the listing. Please try again." };
  redirect(`/account/listings/${data.id}?created=1`);
}

export async function submitForVerification(listingId: string): Promise<FormState> {
  const user = await requireUser();
  const profile = await getProfile();
  if (!profile?.phone_verified_at) redirect(`/account/verify-phone?next=/account/listings/${listingId}`);
  const sb = await supabaseServer();
  const { data: l } = await sb.from("listings").select("id, title, status, listing_media(count), listing_documents(doc_type)").eq("id", listingId).eq("lister_id", user.id).single();
  if (!l) return { ok: false, message: "Listing not found." };
  const media = (l.listing_media as { count: number }[])[0]?.count ?? 0;
  const docs = (l.listing_documents as { doc_type: string }[]).map((d) => d.doc_type);
  const missing = [
    media < 3 && "at least 3 photos",
    !docs.includes("title") && `a copy of the ${DOC_TYPES.title.toLowerCase()}`,
    !docs.includes("id") && "your government ID",
    profile.account_type === "agent" && !docs.includes("mandate") && "the owner's written mandate",
  ].filter(Boolean);
  if (missing.length) return { ok: false, message: `Before submitting, add ${missing.join(", ")}.` };
  const { error } = await sb.from("listings").update({ status: "submitted" }).eq("id", listingId);
  if (error) return { ok: false, message: "We couldn't submit the listing. Please try again." };
  await notifyStaffSubmitted(supabaseAdmin(), { id: l.id, title: l.title });
  revalidatePath(`/account/listings/${listingId}`);
  return { ok: true, message: "Submitted. Pay the verification fee and we'll start checking it." };
}

export async function setListingStatus(listingId: string, status: "withdrawn" | "draft"): Promise<FormState> {
  const user = await requireUser();
  const sb = await supabaseServer();
  const { error } = await sb.from("listings").update({ status }).eq("id", listingId).eq("lister_id", user.id);
  revalidatePath(`/account/listings/${listingId}`);
  if (!error) await refreshPublicListings([listingId], { announce: true }); // a withdrawn listing leaves the site
  return error ? { ok: false, message: "That change isn't possible right now." } : { ok: true };
}

export async function deleteDraft(listingId: string) {
  const user = await requireUser();
  const sb = await supabaseServer();
  await sb.from("listings").delete().eq("id", listingId).eq("lister_id", user.id).eq("status", "draft");
  redirect("/account");
}

/** Records a photo or document the browser has just uploaded to Storage (storage policies checked the path). */
export async function registerUpload(input: { listingId: string; kind: "media" | "document"; path: string; fileName: string; docType?: string; alt?: string }) {
  const user = await requireUser();
  if (!input.path.startsWith(`${input.listingId}/`)) return { ok: false };
  const sb = await supabaseServer();
  if (input.kind === "media") {
    const { count } = await sb.from("listing_media").select("id", { count: "exact", head: true }).eq("listing_id", input.listingId);
    const { error } = await sb.from("listing_media").insert({ listing_id: input.listingId, path: input.path, alt: input.alt ?? "", position: count ?? 0, origin: "lister", uploaded_by: user.id });
    if (error) return { ok: false };
    await refreshPublicListings();
  } else {
    if (!input.docType || !(input.docType in DOC_TYPES)) return { ok: false };
    const { error } = await sb.from("listing_documents").insert({ listing_id: input.listingId, doc_type: input.docType, path: input.path, file_name: input.fileName.slice(0, 200), uploaded_by: user.id });
    if (error) return { ok: false };
  }
  revalidatePath(`/account/listings/${input.listingId}`);
  return { ok: true };
}

export async function removeMedia(listingId: string, mediaId: string) {
  await requireUser();
  const sb = await supabaseServer();
  const { data } = await sb.from("listing_media").delete().eq("id", mediaId).eq("listing_id", listingId).select("path").single();
  if (data?.path) await sb.storage.from("listing-media").remove([data.path]);
  revalidatePath(`/account/listings/${listingId}`);
  await refreshPublicListings();
}

// ---------------------------------------------------------------- checkout
export async function startCheckout(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const listingId = String(fd.get("listing_id") ?? "");
  const codes = fd.getAll("plan").map(String);
  const sb = await supabaseServer();
  const { data: listing } = await sb.from("listings").select("id, status").eq("id", listingId).eq("lister_id", user.id).single();
  if (!listing) return { ok: false, message: "Listing not found." };
  if (["draft", "withdrawn", "sold", "rejected"].includes(listing.status)) return { ok: false, message: "Submit the listing for verification first." };

  const { data: plans } = await sb.from("plans").select("*").eq("active", true);
  const cart = validateCart(codes, (plans ?? []) as PlanRow[]);
  if (!cart.ok) return { ok: false, message: cart.error };

  const admin = supabaseAdmin();
  const reference = newReference();
  const { data: order, error } = await admin.from("orders").insert({ user_id: user.id, listing_id: listingId, reference, amount_ngn: cart.total }).select("id").single();
  if (error || !order) return { ok: false, message: "We couldn't start the payment. Please try again." };
  await admin.from("order_lines").insert(cart.lines.map((p) => ({ order_id: order.id, plan_id: p.id, plan_code: p.code, plan_kind: p.kind, duration_days: p.duration_days, amount_ngn: p.price_ngn })));

  if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, message: "Payments are not switched on in this build yet (no Paystack key)." };
  let url: string;
  try {
    const init = await paystack().initialize({
      reference,
      amountKobo: cart.total * 100,
      email: user.email ?? "",
      callbackUrl: absoluteUrl(`/account/payments/${reference}`),
      metadata: { order_id: order.id, listing_id: listingId, plans: cart.lines.map((l) => l.code) },
    });
    url = init.authorizationUrl;
  } catch {
    return { ok: false, message: "Paystack didn't respond. Please try again in a minute." };
  }
  redirect(url);
}
