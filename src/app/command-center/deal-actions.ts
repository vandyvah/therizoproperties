"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { notifyStaffOwnedListing } from "@/lib/notify";
import { assumptionsSchema, calculateOffer, offerInputSchema } from "@/lib/offer";
import { STAGES, type Stage } from "@/lib/deals";
import { zodErrors, type FormState } from "@/lib/forms";

/**
 * Distressed-program actions. They run as the signed-in staff member, so the database
 * applies is_staff(), the stage rules and the audit log itself.
 */
const fail = (e: { message: string } | null): FormState => ({ ok: false, message: e?.message ?? "Something went wrong." });
const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim() || null;
const naira = (fd: FormData, k: string): number | null => {
  const v = String(fd.get(k) ?? "").replace(/[^\d]/g, "");
  return v ? Number(v) : null;
};
const int = (fd: FormData, k: string): number | null => {
  const v = String(fd.get(k) ?? "").trim();
  return v === "" ? null : Math.trunc(Number(v));
};
const dealPath = (id: string) => `/command-center/deals/${id}`;

// ---------------------------------------------------------------- submissions
export async function convertSubmission(submissionId: string): Promise<FormState> {
  await requireStaff();
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("convert_submission", { _submission: submissionId });
  if (error) return fail(error);
  revalidatePath("/command-center/submissions");
  redirect(dealPath(String(data)));
}

export async function setSubmissionStatus(submissionId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const status = String(fd.get("status") ?? "");
  if (!["new", "reviewing", "declined", "spam"].includes(status)) return { ok: false, message: "Choose a status." };
  const note = text(fd, "staff_note");
  if (status === "declined" && !note) return { ok: false, message: "Note why it was declined (the seller may ask)." };
  const sb = await supabaseServer();
  const { error } = await sb.from("sell_submissions").update({ status, staff_note: note }).eq("id", submissionId);
  if (error) return fail(error);
  revalidatePath(`/command-center/submissions/${submissionId}`);
  revalidatePath("/command-center/submissions");
  return { ok: true, message: "Saved" };
}

// ---------------------------------------------------------------- deals
export async function createDeal(fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const title = text(fd, "title");
  if (!title || title.length < 3) return { ok: false, message: "Give the deal a short name, e.g. “3-bed bungalow, Kubwa”." };
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("acquisitions")
    .insert({ title, city_slug: text(fd, "city_slug"), asking_price_ngn: naira(fd, "asking_price_ngn"), source: "staff", created_by: user.id })
    .select("id")
    .single();
  if (error || !data) return fail(error);
  redirect(dealPath(data.id));
}

export async function moveDeal(dealId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const stage = String(fd.get("stage") ?? "") as Stage;
  if (!STAGES.some((s) => s.key === stage)) return { ok: false, message: "Unknown stage." };
  const patch: Record<string, unknown> = { stage };
  const reason = text(fd, "dropped_reason");
  if (stage === "dropped") patch.dropped_reason = reason;
  const sale = naira(fd, "sale_price_ngn");
  if (stage === "sold" && sale) patch.sale_price_ngn = sale;
  const sb = await supabaseServer();
  const { data: before } = await sb.from("acquisitions").select("listing_id").eq("id", dealId).single();
  const { data, error } = await sb.from("acquisitions").update(patch).eq("id", dealId).select("ref, listing_id, listing_title").single();
  if (error || !data) return fail(error);
  if (stage === "listed" && data.listing_id && !before?.listing_id) {
    await notifyStaffOwnedListing(sb, { ref: data.ref, listingId: data.listing_id, title: data.listing_title ?? data.ref });
  }
  revalidatePath(dealPath(dealId));
  revalidatePath("/command-center/deals");
  const label = STAGES.find((s) => s.key === stage)!.label;
  return {
    ok: true,
    message: stage === "listed" && data.listing_id
      ? `Moved to ${label}. Its Therizo Owned listing is in the verification queue and is not public until it passes.`
      : `Moved to ${label}.`,
  };
}

export async function saveDeal(dealId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const kind = text(fd, "kind");
  const patch = {
    title: text(fd, "title") ?? undefined,
    city_slug: text(fd, "city_slug"),
    area_id: text(fd, "area_id"),
    address_line: text(fd, "address_line"),
    kind,
    title_type: text(fd, "title_type"),
    bedrooms: int(fd, "bedrooms"),
    bathrooms: int(fd, "bathrooms"),
    size_sqm: int(fd, "size_sqm"),
    plot_sqm: int(fd, "plot_sqm"),
    owner_name: text(fd, "owner_name"),
    owner_email: text(fd, "owner_email"),
    owner_phone: text(fd, "owner_phone"),
    asking_price_ngn: naira(fd, "asking_price_ngn"),
    est_resale_ngn: naira(fd, "est_resale_ngn"),
    repair_budget_ngn: naira(fd, "repair_budget_ngn"),
    offer_ngn: naira(fd, "offer_ngn"),
    purchase_price_ngn: naira(fd, "purchase_price_ngn"),
    list_price_ngn: naira(fd, "list_price_ngn"),
    sale_price_ngn: naira(fd, "sale_price_ngn"),
    listing_title: text(fd, "listing_title"),
    listing_description: text(fd, "listing_description"),
  };
  if (patch.listing_title && (patch.listing_title.length < 10 || patch.listing_title.length > 120)) {
    return { ok: false, message: "The listing title needs 10 to 120 characters." };
  }
  const sb = await supabaseServer();
  const { error } = await sb.from("acquisitions").update(patch).eq("id", dealId);
  if (error) return fail(error);
  revalidatePath(dealPath(dealId));
  return { ok: true, message: "Saved" };
}

export async function addDealNote(dealId: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const body = text(fd, "body");
  if (!body) return { ok: false, message: "Write the note first." };
  const sb = await supabaseServer();
  const { error } = await sb.from("acquisition_notes").insert({ acquisition_id: dealId, author_id: user.id, body });
  if (error) return fail(error);
  revalidatePath(dealPath(dealId));
  return { ok: true, message: "Note added" };
}

export async function registerDealFile(dealId: string, path: string, fileName: string, kind: string): Promise<{ ok: boolean }> {
  const user = await requireStaff();
  if (!path.startsWith(`${dealId}/`)) return { ok: false };
  const sb = await supabaseServer();
  const { error } = await sb.from("acquisition_files").insert({ acquisition_id: dealId, path, file_name: fileName.slice(0, 200), kind, uploaded_by: user.id });
  if (!error) {
    await sb.from("acquisition_activity").insert({ acquisition_id: dealId, actor_id: user.id, kind: "file", details: { file_name: fileName, kind } });
  }
  revalidatePath(dealPath(dealId));
  return { ok: !error };
}

/** Recomputes the offer on the server (never trusts browser numbers) and saves it with its inputs. */
export async function saveOfferCalc(dealId: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).replace(/[^\d.]/g, "")]));
  const parsed = offerInputSchema.safeParse({ ...raw, askingNgn: raw.askingNgn || undefined });
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Check the numbers." };
  const results = calculateOffer(parsed.data);
  const sb = await supabaseServer();
  const { error } = await sb.from("offer_calcs").insert({
    acquisition_id: dealId, inputs: parsed.data, results, max_offer_ngn: results.maxOfferNgn, created_by: user.id,
  });
  if (error) return fail(error);
  await sb.from("acquisitions").update({ est_resale_ngn: parsed.data.resaleNgn, repair_budget_ngn: parsed.data.repairNgn }).eq("id", dealId);
  revalidatePath(dealPath(dealId));
  return { ok: true, message: results.works ? "Saved to the deal's history." : "Saved. At these numbers the deal doesn't work." };
}

export async function saveAssumptions(fd: FormData): Promise<FormState> {
  await requireStaff();
  const raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).replace(/[^\d.]/g, "")]));
  const parsed = assumptionsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Check the numbers." };
  const sb = await supabaseServer();
  const { error } = await sb.from("settings").upsert({ key: "offer_assumptions", value: { ...parsed.data, isSample: false } });
  if (error) return fail(error);
  revalidatePath("/command-center/deals/assumptions");
  return { ok: true, message: "Saved. New calculations use these figures." };
}
