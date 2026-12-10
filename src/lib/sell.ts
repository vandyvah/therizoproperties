import "server-only";
import { createHash } from "node:crypto";
import type { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { notifySellSubmission } from "@/lib/notify";
import { SELL_CONSENT, SELL_PHOTOS, photoKind, type sellSchema } from "@/lib/forms";

const PER_HOUR = 3;

/** Salted hash of the visitor's IP: enough to rate-limit, not enough to identify anyone. */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.RATE_LIMIT_SALT ?? process.env.JOBS_SECRET ?? "therizo";
  return createHash("sha256").update(`${salt}:${ip.split(",")[0]!.trim()}`).digest("hex").slice(0, 32);
}

export type PhotoCheck = { ok: true; files: { bytes: Uint8Array; ext: string }[] } | { ok: false; message: string };

export async function readPhotos(entries: FormDataEntryValue[]): Promise<PhotoCheck> {
  const files = entries.filter((e): e is File => typeof e !== "string" && e.size > 0);
  if (files.length > SELL_PHOTOS.max) return { ok: false, message: `Please send ${SELL_PHOTOS.max} photos or fewer.` };
  const out: { bytes: Uint8Array; ext: string }[] = [];
  for (const f of files) {
    if (f.size > SELL_PHOTOS.maxBytes) return { ok: false, message: `"${f.name}" is larger than 10 MB.` };
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = photoKind(bytes);
    if (!kind) return { ok: false, message: `"${f.name}" isn't a JPEG, PNG or WebP photo.` };
    out.push({ bytes, ext: kind });
  }
  return { ok: true, files: out };
}

/**
 * Stores a validated submission with its photos (service role: the table has no public
 * insert policy), then emails the seller and staff. Returns the reference, or an error
 * message the seller can act on.
 */
export async function storeSellSubmission(
  data: z.infer<typeof sellSchema>,
  photos: { bytes: Uint8Array; ext: string }[],
  ip: string | null,
): Promise<{ ok: true; ref: string } | { ok: false; message: string }> {
  const db = supabaseAdmin();
  const ipHash = hashIp(ip);
  if (ipHash) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from("sell_submissions").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
    if ((count ?? 0) >= PER_HOUR) return { ok: false, message: "We've received several properties from you in the last hour. Please try again later, or call us." };
  }
  const { data: row, error } = await db
    .from("sell_submissions")
    .insert({
      name: data.name,
      email: data.email,
      phone: data.phone,
      city: data.city,
      address: data.address,
      property_type: data.type,
      condition: data.condition,
      reason: data.reason,
      asking_price_ngn: data.askingPrice ?? null,
      timeline: data.timeline,
      documents: data.documents,
      notes: data.notes || null,
      consent_text: SELL_CONSENT,
      consent_at: new Date().toISOString(),
      ip_hash: ipHash,
    })
    .select("id, ref")
    .single();
  if (error || !row) {
    console.error("sell submission insert failed", error?.message);
    return { ok: false, message: "Sorry, we couldn't save that. Please try again, or call us." };
  }
  let stored = 0;
  for (const [i, p] of photos.entries()) {
    const path = `${row.id}/${i + 1}.${p.ext}`;
    const { error: upErr } = await db.storage.from("sell-photos").upload(path, p.bytes, { contentType: `image/${p.ext === "jpg" ? "jpeg" : p.ext}` });
    if (upErr) continue;
    await db.from("sell_submission_photos").insert({ submission_id: row.id, path });
    stored++;
  }
  await notifySellSubmission(db, {
    id: row.id, ref: row.ref, name: data.name, email: data.email, property_type: data.type, address: data.address,
    city: data.city, reason: data.reason, asking_price_ngn: data.askingPrice ?? null, photos: stored,
  });
  return { ok: true, ref: row.ref };
}
