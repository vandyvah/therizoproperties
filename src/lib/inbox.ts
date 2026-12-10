import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { hashIp } from "@/lib/sell";
import { notifyInbox } from "@/lib/notify";

/**
 * Stores a validated public form in the staff inbox (service role: the table has no public
 * insert policy), with a per-visitor hourly limit, then emails whoever needs to act: the
 * lister for an enquiry or inspection request about a real listing, staff for everything.
 */
export type InboxKind = "enquiry" | "inspection" | "listing_report" | "fraud_report" | "contact" | "materials";
export interface InboxInput {
  kind: InboxKind;
  listingShortId?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  topic?: string | null;
  body: string;
  details?: Record<string, unknown>;
}

const PER_HOUR: Record<InboxKind, number> = { enquiry: 6, inspection: 4, listing_report: 4, fraud_report: 3, contact: 4, materials: 3 };

export async function storeInbox(input: InboxInput, ip: string | null): Promise<{ ok: true; ref: string } | { ok: false; message: string }> {
  const db = supabaseAdmin();
  const ipHash = hashIp(ip);
  if (ipHash) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from("inbox_items").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).eq("kind", input.kind).gte("created_at", since);
    if ((count ?? 0) >= PER_HOUR[input.kind]) return { ok: false, message: "We've had several messages from you in the last hour. Please try again later, or call us." };
  }
  const { data: listing } = input.listingShortId
    ? await db.from("listings").select("id, title, lister_id, status").eq("short_id", input.listingShortId).maybeSingle()
    : { data: null };

  const { data: row, error } = await db.from("inbox_items").insert({
    kind: input.kind,
    listing_id: listing?.id ?? null,
    name: input.name || null,
    email: input.email || null,
    phone: input.phone || null,
    topic: input.topic ?? null,
    body: input.body,
    details: { ...input.details, ...(input.listingShortId ? { listingShortId: input.listingShortId } : {}) },
    ip_hash: ipHash,
  }).select("id, ref").single();
  if (error || !row) {
    console.error("inbox insert failed", error?.message);
    return { ok: false, message: "Sorry, that didn't go through. Please try again, or email us." };
  }

  let lister: { email: string; name: string } | null = null;
  if (listing?.lister_id && listing.status === "live" && (input.kind === "enquiry" || input.kind === "inspection")) {
    const { data: p } = await db.from("profiles").select("email, full_name").eq("user_id", listing.lister_id).maybeSingle();
    if (p) lister = { email: p.email, name: p.full_name };
  }
  await notifyInbox(db, { id: row.id, ref: row.ref, ...input, listingTitle: listing?.title ?? null }, lister).catch((e) => console.error("inbox notify failed", e));
  return { ok: true, ref: row.ref };
}
