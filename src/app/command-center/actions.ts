"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { notifyVerificationOutcome } from "@/lib/notify";
import { refreshPublicListings } from "@/lib/public-refresh";
import type { FormState } from "@/lib/forms";

/**
 * Staff actions run as the signed-in staff member (not the service role), so the
 * database checks is_staff() itself and every change lands in the audit log.
 */
const done = (path: string, message?: string): FormState => {
  revalidatePath(path);
  return { ok: true, message };
};
const fail = (e: { message: string } | null): FormState => ({ ok: false, message: e?.message ?? "Something went wrong." });

export async function startVerification(listingId: string, waiveNote: string | null): Promise<FormState> {
  await requireStaff();
  const sb = await supabaseServer();
  const { error } = await sb.rpc("start_verification", { _listing: listingId, _waive_note: waiveNote || null });
  return error ? fail(error) : done(`/command-center/verification/${listingId}`);
}

export async function saveCheck(listingId: string, checkId: string, fd: FormData): Promise<FormState> {
  const user = await requireStaff();
  const result = String(fd.get("result") ?? "pending");
  if (!["pending", "passed", "noted", "failed", "not_applicable"].includes(result)) return { ok: false, message: "Unknown result" };
  const sb = await supabaseServer();
  const { error } = await sb.from("verification_checks").update({
    result,
    reference: String(fd.get("reference") ?? "").trim() || null,
    public_detail: String(fd.get("public_detail") ?? "").trim() || null,
    notes: String(fd.get("notes") ?? "").trim() || null,
    checked_by: user.id,
    checked_at: new Date().toISOString(),
  }).eq("id", checkId);
  return error ? fail(error) : done(`/command-center/verification/${listingId}`, "Saved");
}

export async function decideVerification(listingId: string, verificationId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const outcome = String(fd.get("outcome") ?? "") as "approved" | "rejected" | "needs_info";
  if (!["approved", "rejected", "needs_info"].includes(outcome)) return { ok: false, message: "Choose an outcome." };
  const reason = String(fd.get("reason") ?? "").trim() || null;
  const label = String(fd.get("reviewer_label") ?? "").trim();
  if (outcome !== "approved" && !reason) return { ok: false, message: "Tell the lister why." };
  if (!label) return { ok: false, message: "Add your public reviewer label (role and initials)." };
  const sb = await supabaseServer();
  const { data: status, error } = await sb.rpc("decide_verification", { _verification: verificationId, _outcome: outcome, _reason: reason, _reviewer_label: label });
  if (error) return fail(error);
  await refreshPublicListings([listingId], { announce: status === "live" });

  const admin = supabaseAdmin();
  const { data: l } = await admin.from("listings").select("id, title, lister_id").eq("id", listingId).single();
  if (l?.lister_id) {
    const { data: p } = await admin.from("profiles").select("email, full_name").eq("user_id", l.lister_id).single();
    if (p) await notifyVerificationOutcome(admin, { email: p.email, name: p.full_name }, l, outcome, reason, status === "live");
  }
  return done(`/command-center/verification/${listingId}`, `Recorded. Listing is now ${String(status).replace("_", " ")}.`);
}

export async function sponsorListing(listingId: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const days = Number(fd.get("days"));
  const note = String(fd.get("note") ?? "").trim();
  if (!note) return { ok: false, message: "Say why it is sponsored." };
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("grant_sponsored", { _listing: listingId, _days: days, _note: note });
  if (!error) await refreshPublicListings([listingId], { announce: data === "live" });
  return error ? fail(error) : done(`/command-center/verification/${listingId}`, `Sponsored for ${days} days. Listing is now ${data}.`);
}

export async function savePlan(code: string, fd: FormData): Promise<FormState> {
  await requireStaff();
  const price = Number(String(fd.get("price_ngn") ?? "").replace(/[^\d]/g, ""));
  if (!Number.isFinite(price) || price < 0) return { ok: false, message: "Enter a price in naira." };
  const sb = await supabaseServer();
  const { error } = await sb.from("plans").update({ price_ngn: price, active: fd.get("active") === "on", name: String(fd.get("name") ?? "").trim() || undefined }).eq("code", code);
  return error ? fail(error) : done("/command-center/plans", "Saved");
}

export async function setPricesFinal(final: boolean): Promise<FormState> {
  await requireStaff();
  const sb = await supabaseServer();
  const { error } = await sb.from("settings").upsert({ key: "prices_are_sample", value: !final });
  return error ? fail(error) : done("/command-center/plans");
}

/** Inspector photos taken during verification (origin "staff"). */
export async function registerStaffPhoto(listingId: string, path: string): Promise<{ ok: boolean }> {
  const user = await requireStaff();
  if (!path.startsWith(`${listingId}/`)) return { ok: false };
  const sb = await supabaseServer();
  const { count } = await sb.from("listing_media").select("id", { count: "exact", head: true }).eq("listing_id", listingId);
  const { error } = await sb.from("listing_media").insert({ listing_id: listingId, path, alt: "Therizo inspection photo", position: count ?? 0, origin: "staff", uploaded_by: user.id });
  revalidatePath(`/command-center/verification/${listingId}`);
  if (!error) await refreshPublicListings();
  return { ok: !error };
}
